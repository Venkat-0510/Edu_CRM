import {
  ForbiddenException,
  Inject,
  Injectable,
  Optional,
  forwardRef,
} from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { isSameBranch } from '../../../common/utils/tenant-scope.util';
import { CanonicalModuleId } from '../../core/permissions/constants/canonical-modules';
import {
  EffectivePermissionResult,
  EffectivePermissionsService,
} from '../../core/permissions/services/effective-permissions.service';
import { AdmissionsService } from '../../admissions/admissions/admissions.service';
import { StudentsService } from '../../admissions/students/students.service';
import { FinanceService } from '../../finance/fees/finance.service';
import { DocumentsService } from '../../admissions/documents/documents.service';
import { WhatsAppService } from '../../communication/whatsapp/services/whatsapp.service';
import { LeadsController } from '../../crm/leads/leads.controller';
import { DashboardEventsService } from '../../../websocket/dashboard-events.service';
import {
  ConfiguredDashboardWidget,
  DashboardConfigPayload,
  DashboardConfigService,
  ResolvedDashboardType,
} from './dashboard-config.service';
import {
  DASHBOARD_ACTIVITY_SOURCES,
  DASHBOARD_QUICK_ACTIONS,
  DashboardDataScope,
  DashboardQuickActionDefinition,
  DashboardWidgetSize,
  DashboardWidgetType,
  DateFilterBehavior,
} from './dashboard-widget-registry';
import { DashboardDateQueryDto, DashboardFeedQueryDto } from './dto/dashboard.dto';
import {
  DEFAULT_CRM_TIMEZONE,
  ResolvedDateWindow,
  enumerateDateBuckets,
  formatDateKey,
  isDateWithinWindow,
  parseFlexibleRecordDate,
  resolveDashboardDateWindow,
} from './utils/dashboard-date.util';

export type DataSourceStatus = 'REAL' | 'PARTIAL' | 'UNAVAILABLE';

export interface WidgetChartPoint {
  label: string;
  key?: string;
  value?: number;
  secondaryValue?: number;
  series?: Record<string, number>;
}

export interface DashboardWidgetDataResult {
  key: string;
  title: string;
  module: CanonicalModuleId;
  type: DashboardWidgetType;
  chartType?: string;
  size: DashboardWidgetSize;
  available: boolean;
  dataSourceStatus: DataSourceStatus;
  dataSource: string;
  reason?: string;
  value: number | null;
  formattedValue?: string;
  valueFormat?: 'number' | 'currency' | 'percentage';
  dateFilterBehavior: DateFilterBehavior;
  supportedDateFilters: boolean;
  series?: WidgetChartPoint[];
  meta?: Record<string, any>;
  targetView?: string;
}

export interface DashboardActivityItem {
  id: string;
  module: CanonicalModuleId;
  type: string;
  title: string;
  description: string;
  timestamp: string;
  branch: string;
  actor?: string;
  targetView: string;
  entityId?: string;
}

export interface DashboardTaskItem {
  id: string;
  category: string;
  module: CanonicalModuleId;
  title: string;
  subtitle: string;
  priority: 'high' | 'medium' | 'low';
  dueDate?: string;
  status: string;
  branch?: string;
  targetView: string;
  entityId?: string;
}

export interface ResolvedDashboardDataScope {
  organizationId: string | null;
  timezone: string;
  isPlatformOwner: boolean;
  isSuperAdmin: boolean;
  isBranchAdmin: boolean;
  scopeType: DashboardDataScope;
  effectiveBranchId: string | null;
  effectiveBranchName: string | null;
  effectiveBranchIds: string[];
  orgBranches: Array<{ id: string; branchName: string; branchCode: string }>;
  assignedRole: 'telecaller' | 'counselor' | null;
  user: any;
}

interface CacheEntry<T> {
  value: T;
  epoch: string;
  expiresAt: number;
}

interface NormalizedLeadRecord {
  id: string;
  leadNumber: string;
  studentName: string;
  status: string;
  leadSource: string;
  organizationId: string | null;
  branchId: string | null;
  branchName: string;
  createdAt: Date | null;
  updatedAt: Date | null;
  assignedUserId: string | null;
  assignedTelecallerId: string | null;
  assignedCounselorId: string | null;
  telecaller: string;
  counselor: string;
  assignedTo: string;
  assignedToRole: string;
  remarks: string;
  followUpDate: Date | null;
  followUpStatus: string;
  counselingDate: Date | null;
  counselingStatus: string;
  isCounselingCompleted: boolean;
  counselingOutcome: string;
  completedAt: Date | null;
  fromDb: boolean;
}

@Injectable()
export class DashboardDataService {
  private readonly cache = new Map<string, CacheEntry<any>>();
  private readonly CACHE_TTL_MS = 30_000;
  private readonly MAX_CACHE_ENTRIES = 500;

  constructor(
    private readonly prisma: PrismaService,
    private readonly effectivePermissionsService: EffectivePermissionsService,
    private readonly dashboardConfigService: DashboardConfigService,
    @Inject(forwardRef(() => AdmissionsService))
    private readonly admissionsService: AdmissionsService,
    @Inject(forwardRef(() => StudentsService))
    private readonly studentsService: StudentsService,
    @Inject(forwardRef(() => FinanceService))
    private readonly financeService: FinanceService,
    @Inject(forwardRef(() => DocumentsService))
    private readonly documentsService: DocumentsService,
    @Optional() private readonly whatsAppService?: WhatsAppService,
    @Optional() private readonly dashboardEvents?: DashboardEventsService,
  ) {}

  clearCacheForTests(): void {
    this.cache.clear();
  }

  private async getCached<T>(
    key: string,
    organizationId: string | null,
    modules: readonly CanonicalModuleId[],
    compute: () => Promise<T>,
  ): Promise<T> {
    const epoch = this.dashboardEvents
      ? this.dashboardEvents.getCompositeEpoch(organizationId, modules)
      : '0';
    const existing = this.cache.get(key);
    const now = Date.now();
    if (existing && existing.epoch === epoch && existing.expiresAt > now) {
      return existing.value;
    }

    const value = await compute();
    if (this.cache.size >= this.MAX_CACHE_ENTRIES) {
      const oldestKey = this.cache.keys().next().value;
      if (oldestKey) this.cache.delete(oldestKey);
    }
    this.cache.set(key, {
      value,
      epoch,
      expiresAt: now + this.CACHE_TTL_MS,
    });
    return value;
  }

  /**
   * Resolves server-side organization, branch, and assigned-user scope from authenticated JWT identity.
   * Rejects any cross-organization, cross-branch, or cross-user parameter spoofing with ForbiddenException.
   */
  async resolveValidatedScope(
    user: any,
    effective: EffectivePermissionResult,
    query: DashboardDateQueryDto = {},
  ): Promise<ResolvedDashboardDataScope> {
    const isPlatformOwner = Boolean(effective.isPlatformOwner);
    const isSuperAdmin = Boolean(!isPlatformOwner && effective.isSuperAdmin);
    const isBranchAdmin = Boolean(!isPlatformOwner && !isSuperAdmin && effective.isBranchAdmin);

    let organizationId: string | null = user?.organizationId || null;
    if (query.organizationId) {
      if (!isPlatformOwner && organizationId && query.organizationId !== organizationId) {
        throw new ForbiddenException(
          'Access denied: cross-organization dashboard access is prohibited.',
        );
      }
      if (isPlatformOwner) {
        organizationId = query.organizationId;
      }
    }

    // Resolve organization branches and timezone from PostgreSQL safely
    let orgBranches: Array<{ id: string; branchName: string; branchCode: string }> = [];
    let timezone = DEFAULT_CRM_TIMEZONE;

    if (this.prisma && organizationId) {
      const orgDelegate = (this.prisma as any).organization;
      if (orgDelegate && typeof orgDelegate.findFirst === 'function') {
        const orgRow = await orgDelegate
          .findFirst({
            where: { id: organizationId, deletedAt: null },
            select: { timezone: true },
          })
          .catch(() => null);
        if (orgRow?.timezone) timezone = orgRow.timezone;
      }

      if (timezone === DEFAULT_CRM_TIMEZONE && (this.prisma as any).crafzioSetting?.findFirst) {
        const settingRow = await (this.prisma as any).crafzioSetting
          .findFirst({ select: { defaultTimezone: true } })
          .catch(() => null);
        if (settingRow?.defaultTimezone) timezone = settingRow.defaultTimezone;
      }

      const branchDelegate = (this.prisma as any).branch;
      if (branchDelegate && typeof branchDelegate.findMany === 'function') {
        const rows = await branchDelegate
          .findMany({
            where: { organizationId, deletedAt: null },
            select: { id: true, branchName: true, branchCode: true },
          })
          .catch(() => []);
        if (Array.isArray(rows)) orgBranches = rows;
      }
    }

    const userBranchId = user?.branchId ? String(user.branchId) : null;
    const userBranchName =
      user?.branchName ||
      user?.branch?.branchName ||
      orgBranches.find((b) => b.id === userBranchId)?.branchName ||
      null;

    const requestedBranchRaw = (query.branchId || query.branch || '').trim();
    const isWildcardBranch =
      !requestedBranchRaw ||
      requestedBranchRaw.toLowerCase() === 'all' ||
      requestedBranchRaw.toLowerCase() === 'branch-all' ||
      requestedBranchRaw.toLowerCase() === 'all branches';

    let effectiveBranchId: string | null = null;
    let effectiveBranchName: string | null = null;

    if (isPlatformOwner || isSuperAdmin) {
      if (!isWildcardBranch) {
        const matched = this.findBranchInOrg(orgBranches, requestedBranchRaw);
        if (orgBranches.length > 0 && !matched) {
          throw new ForbiddenException(
            'Access denied: requested branch does not belong to your organization.',
          );
        }
        effectiveBranchId = matched?.id || requestedBranchRaw;
        effectiveBranchName = matched?.branchName || requestedBranchRaw;
      }
    } else {
      // Non-SuperAdmin users are strictly locked to their DB-assigned branch
      if (!isWildcardBranch) {
        const matchesOwn =
          isSameBranch(requestedBranchRaw, userBranchId) ||
          isSameBranch(requestedBranchRaw, userBranchName);
        if (!matchesOwn) {
          throw new ForbiddenException(
            'Access denied: cross-branch dashboard access is prohibited.',
          );
        }
      }
      effectiveBranchId = userBranchId || userBranchName;
      effectiveBranchName = userBranchName || userBranchId;
    }

    // Determine assigned-user restriction (matching Leads & Follow-ups controller/UI rules)
    const roleDescriptor = `${user?.designation || ''} ${user?.permissionTemplate?.name || ''} ${user?.role || ''}`.toLowerCase();
    let assignedRole: 'telecaller' | 'counselor' | null = null;
    if (!isPlatformOwner && !isSuperAdmin && !isBranchAdmin) {
      if (roleDescriptor.includes('telecall')) {
        assignedRole = 'telecaller';
      } else if (roleDescriptor.includes('counsel') || roleDescriptor.includes('councel')) {
        assignedRole = 'counselor';
      }
    }

    // Reject cross-user spoofing attempts for non-admin staff
    if (!isPlatformOwner && !isSuperAdmin && !isBranchAdmin) {
      if (query.userId && query.userId !== user?.id) {
        throw new ForbiddenException(
          'Access denied: cannot inspect another user dashboard scope.',
        );
      }
      if (query.assignedTo && !this.matchesStaffIdentity(query.assignedTo, user)) {
        throw new ForbiddenException(
          'Access denied: cannot inspect another staff member dashboard scope.',
        );
      }
    }

    const effectiveBranchIds = effectiveBranchId
      ? [effectiveBranchId]
      : orgBranches.map((b) => b.id);

    const scopeType: DashboardDataScope = isPlatformOwner || isSuperAdmin
      ? effectiveBranchId
        ? 'branch'
        : 'organization'
      : assignedRole
        ? 'assigned'
        : 'branch';

    return {
      organizationId,
      timezone,
      isPlatformOwner,
      isSuperAdmin,
      isBranchAdmin,
      scopeType,
      effectiveBranchId,
      effectiveBranchName,
      effectiveBranchIds,
      orgBranches,
      assignedRole,
      user,
    };
  }

  private findBranchInOrg(
    orgBranches: Array<{ id: string; branchName: string; branchCode: string }>,
    candidate: string,
  ) {
    const clean = candidate.trim().toLowerCase();
    return orgBranches.find(
      (b) =>
        b.id.toLowerCase() === clean ||
        b.branchName.toLowerCase().trim() === clean ||
        (b.branchCode || '').toLowerCase().trim() === clean ||
        isSameBranch(b.branchName, candidate) ||
        isSameBranch(b.id, candidate),
    );
  }

  private isRecordOwnedByOrgAndBranch(
    scope: ResolvedDashboardDataScope,
    recordOrgId?: string | null,
    recordBranch?: string | null,
  ): boolean {
    if (scope.isPlatformOwner) {
      if (scope.organizationId && recordOrgId && recordOrgId !== scope.organizationId) {
        return false;
      }
      if (scope.effectiveBranchId && recordBranch) {
        return (
          isSameBranch(recordBranch, scope.effectiveBranchId) ||
          isSameBranch(recordBranch, scope.effectiveBranchName)
        );
      }
      return true;
    }

    if (recordOrgId && scope.organizationId && recordOrgId !== scope.organizationId) {
      return false;
    }

    const branchStr = String(recordBranch || '').trim();
    const isBranchWildcard =
      !branchStr ||
      ['all', 'branch-all', 'all branches'].includes(branchStr.toLowerCase());

    if (!scope.isSuperAdmin) {
      if (isBranchWildcard) {
        // Require explicit match when org branches are known and record lacks orgId
        return Boolean(recordOrgId && recordOrgId === scope.organizationId);
      }
      return (
        isSameBranch(branchStr, scope.effectiveBranchId) ||
        isSameBranch(branchStr, scope.effectiveBranchName)
      );
    }

    // Super Admin: if a specific branch filter is chosen, verify branch match
    if (scope.effectiveBranchId) {
      if (isBranchWildcard) return false;
      return (
        isSameBranch(branchStr, scope.effectiveBranchId) ||
        isSameBranch(branchStr, scope.effectiveBranchName)
      );
    }

    // Super Admin org-wide: require either explicit matching organizationId or a branch belonging to this org
    if (!recordOrgId && scope.organizationId) {
      if (isBranchWildcard || scope.orgBranches.length === 0) {
        return false;
      }
      return Boolean(this.findBranchInOrg(scope.orgBranches, branchStr));
    }

    return true;
  }

  private matchesStaffIdentity(candidateAssignee: string | null | undefined, user: any): boolean {
    const cleanAssignee = String(candidateAssignee || '').toLowerCase().trim();
    if (!cleanAssignee || cleanAssignee === 'unassigned' || cleanAssignee === '-') {
      return false;
    }
    const fullName = `${user?.firstName || ''} ${user?.lastName || ''}`.trim().toLowerCase();
    const userNameField = String(user?.name || '').trim().toLowerCase();
    const firstName = String(user?.firstName || fullName.split(' ')[0] || '').trim().toLowerCase();
    const email = String(user?.email || '').trim().toLowerCase();
    const emailLocal = email.includes('@') ? email.split('@')[0] : '';
    const empCode = String(user?.employeeCode || '').trim().toLowerCase();
    const userId = String(user?.id || '').trim().toLowerCase();

    return Boolean(
      (fullName && (cleanAssignee === fullName || cleanAssignee.includes(fullName) || fullName.includes(cleanAssignee))) ||
        (userNameField && (cleanAssignee === userNameField || cleanAssignee.includes(userNameField) || userNameField.includes(cleanAssignee))) ||
        (firstName && firstName.length >= 3 && (cleanAssignee === firstName || cleanAssignee.startsWith(`${firstName} `))) ||
        (email && (cleanAssignee === email || (emailLocal.length >= 3 && cleanAssignee === emailLocal))) ||
        (empCode && cleanAssignee === empCode) ||
        (userId && cleanAssignee === userId),
    );
  }

  private matchesAssignedLeadScope(
    lead: NormalizedLeadRecord,
    scope: ResolvedDashboardDataScope,
  ): boolean {
    if (!scope.assignedRole) return true;
    const uid = scope.user?.id ? String(scope.user.id) : null;
    if (scope.assignedRole === 'telecaller') {
      if (uid && (lead.assignedTelecallerId === uid || (lead.assignedUserId === uid && !lead.assignedCounselorId))) {
        return true;
      }
      if (uid && lead.assignedTelecallerId && lead.assignedTelecallerId !== uid) {
        return false;
      }
      if (lead.telecaller && this.matchesStaffIdentity(lead.telecaller, scope.user)) {
        return true;
      }
      if (
        lead.assignedToRole.toLowerCase().includes('tele') &&
        this.matchesStaffIdentity(lead.assignedTo, scope.user)
      ) {
        return true;
      }
      return false;
    }

    // Counselor
    if (uid && (lead.assignedCounselorId === uid || (lead.assignedUserId === uid && !lead.assignedTelecallerId))) {
      return true;
    }
    if (uid && lead.assignedCounselorId && lead.assignedCounselorId !== uid) {
      return false;
    }
    if (lead.counselor && this.matchesStaffIdentity(lead.counselor, scope.user)) {
      return true;
    }
    if (
      lead.assignedToRole.toLowerCase().includes('counsel') &&
      this.matchesStaffIdentity(lead.assignedTo, scope.user)
    ) {
      return true;
    }
    return false;
  }

  private scopeKey(scope: ResolvedDashboardDataScope): string {
    return [
      scope.organizationId || 'all-orgs',
      scope.effectiveBranchId || 'all-branches',
      scope.assignedRole ? `${scope.assignedRole}:${scope.user?.id}` : scope.scopeType,
    ].join(':');
  }

  private formatCurrencyInr(amount: number): string {
    const val = Math.round((Number(amount) || 0) * 100) / 100;
    if (Math.abs(val) >= 10_000_000) {
      return `₹${(val / 10_000_000).toFixed(2)} Cr`;
    }
    if (Math.abs(val) >= 100_000) {
      return `₹${(val / 100_000).toFixed(2)} L`;
    }
    return `₹${val.toLocaleString('en-IN')}`;
  }

  private formatWidgetValue(value: number, format?: 'number' | 'currency' | 'percentage'): string {
    if (format === 'currency') return this.formatCurrencyInr(value);
    if (format === 'percentage') return `${value.toFixed(1)}%`;
    return value.toLocaleString('en-IN');
  }

  /**
   * Loads normalized leads from PostgreSQL `Lead` table (minimal scalar projection filtered
   * by server-side org/branch) merged with `LeadsController` cache/assignments, enforcing strict
   * multi-tenant, branch, and assigned-staff boundaries.
   */
  private async getScopedLeadsDataset(
    scope: ResolvedDashboardDataScope,
  ): Promise<NormalizedLeadRecord[]> {
    const cacheKey = `leads-ds:${this.scopeKey(scope)}`;
    return this.getCached(cacheKey, scope.organizationId, ['leads', 'followups', 'counseling'], async () => {
      let dbLeads: any[] = [];
      const leadDelegate = (this.prisma as any)?.lead;

      if (leadDelegate && typeof leadDelegate.findMany === 'function') {
        const where: any = { deletedAt: null };
        if (!scope.isPlatformOwner && scope.organizationId) {
          where.organizationId = scope.organizationId;
        }
        if (scope.effectiveBranchId) {
          const matchedBranch = this.findBranchInOrg(scope.orgBranches, scope.effectiveBranchId);
          if (matchedBranch) {
            where.branchId = matchedBranch.id;
          } else if (/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(scope.effectiveBranchId)) {
            where.branchId = scope.effectiveBranchId;
          }
        }

        dbLeads = await leadDelegate
          .findMany({
            where,
            select: {
              id: true,
              leadNumber: true,
              firstName: true,
              lastName: true,
              status: true,
              leadSource: true,
              organizationId: true,
              branchId: true,
              preferredBranch: true,
              remarks: true,
              assignedUserId: true,
              assignedTelecallerId: true,
              assignedCounselorId: true,
              assignedAt: true,
              createdAt: true,
              updatedAt: true,
              branch: { select: { branchName: true } },
              assignedUser: { select: { id: true, firstName: true, lastName: true, email: true } },
              assignedTelecaller: { select: { id: true, firstName: true, lastName: true, email: true } },
              assignedCounselor: { select: { id: true, firstName: true, lastName: true, email: true } },
            },
            orderBy: { createdAt: 'desc' },
          })
          .catch(() => []);
      }

      const importedStore = Array.isArray(LeadsController.importedLeadsStore)
        ? LeadsController.importedLeadsStore
        : [];
      const deletedSet = LeadsController.deletedLeadIds || new Set<string>();
      const normalizedMap = new Map<string, NormalizedLeadRecord>();

      const resolveAssignMeta = (
        id: string,
        leadNum: string,
        remarks?: string | null,
        cacheEntry?: any,
        dbRow?: any,
      ) => {
        const formatUser = (u?: any) =>
          u ? `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.email || '' : '';
        const dbTele = formatUser(dbRow?.assignedTelecaller);
        const dbCoun = formatUser(dbRow?.assignedCounselor);
        const dbAssigned = formatUser(dbRow?.assignedUser);

        const storeEntry =
          LeadsController.assignmentsStore?.get(id) ||
          (leadNum ? LeadsController.assignmentsStore?.get(leadNum) : undefined);

        let remarksAssigned = '';
        if (remarks && typeof remarks === 'string' && remarks.startsWith('Assigned to ')) {
          remarksAssigned = remarks.replace('Assigned to ', '').trim();
        }

        const telecaller =
          dbTele ||
          (storeEntry?.telecaller && storeEntry.telecaller !== 'Unassigned'
            ? storeEntry.telecaller
            : storeEntry?.assignedTelecaller && storeEntry.assignedTelecaller !== 'Unassigned'
              ? storeEntry.assignedTelecaller
              : storeEntry?.assignedToRole === 'Telecaller'
                ? storeEntry.assignedTo
                : cacheEntry?.telecaller && cacheEntry.telecaller !== 'Unassigned'
                  ? cacheEntry.telecaller
                  : cacheEntry?.assignedTelecaller && cacheEntry.assignedTelecaller !== 'Unassigned'
                    ? cacheEntry.assignedTelecaller
                    : remarksAssigned) ||
          'Unassigned';

        const counselor =
          dbCoun ||
          (storeEntry?.counselor && storeEntry.counselor !== 'Unassigned'
            ? storeEntry.counselor
            : storeEntry?.assignedToRole === 'Counselor'
              ? storeEntry.assignedTo
              : cacheEntry?.counselor && cacheEntry.counselor !== 'Unassigned'
                ? cacheEntry.counselor
                : '') ||
          'Unassigned';

        const assignedTo =
          dbAssigned ||
          (counselor !== 'Unassigned'
            ? counselor
            : telecaller !== 'Unassigned'
              ? telecaller
              : storeEntry?.assignedTo || cacheEntry?.assignedTo || 'Unassigned');

        const assignedToRole =
          dbRow?.assignedCounselorId
            ? 'Counselor'
            : dbRow?.assignedTelecallerId
              ? 'Telecaller'
              : storeEntry?.assignedToRole ||
                (counselor !== 'Unassigned' ? 'Counselor' : telecaller !== 'Unassigned' ? 'Telecaller' : '');

        return { telecaller, counselor, assignedTo, assignedToRole };
      };

      const isDeleted = (id: string, num: string) => {
        const raw = (num || id || '').replace(/^LEAD-?/i, '');
        return deletedSet.has(id) || (num && deletedSet.has(num)) || (raw && (deletedSet.has(raw) || deletedSet.has(`LEAD-${raw}`)));
      };

      for (const l of dbLeads) {
        if (isDeleted(l.id, l.leadNumber)) continue;
        const branchName = l.branch?.branchName || l.preferredBranch || 'Main Branch';
        if (!this.isRecordOwnedByOrgAndBranch(scope, l.organizationId, l.branchId || branchName)) {
          continue;
        }

        const cacheMatch = importedStore.find(
          (il: any) => il.id === l.id || il.leadId === l.leadNumber || il.leadNumber === l.leadNumber,
        );
        const assignMeta = resolveAssignMeta(l.id, l.leadNumber, l.remarks, cacheMatch, l);

        const rec: NormalizedLeadRecord = {
          id: l.id,
          leadNumber: l.leadNumber,
          studentName: `${l.firstName || ''} ${l.lastName || ''}`.trim() || cacheMatch?.studentName || 'Lead',
          status: l.status || cacheMatch?.status || 'Open',
          leadSource: l.leadSource || cacheMatch?.leadSource || 'Direct',
          organizationId: l.organizationId || null,
          branchId: l.branchId || null,
          branchName,
          createdAt: parseFlexibleRecordDate(l.createdAt || cacheMatch?.createdDate, scope.timezone),
          updatedAt: parseFlexibleRecordDate(l.updatedAt || l.createdAt, scope.timezone),
          assignedUserId: l.assignedUserId || null,
          assignedTelecallerId: l.assignedTelecallerId || null,
          assignedCounselorId: l.assignedCounselorId || null,
          ...assignMeta,
          remarks: l.remarks || cacheMatch?.notes || '',
          followUpDate: parseFlexibleRecordDate(cacheMatch?.followUpDate || cacheMatch?.nextFollowUpDate, scope.timezone),
          followUpStatus: String(cacheMatch?.followUpStatus || ''),
          counselingDate: parseFlexibleRecordDate(cacheMatch?.counselingDate, scope.timezone),
          counselingStatus: String(cacheMatch?.counselingStatus || ''),
          isCounselingCompleted: Boolean(cacheMatch?.isCounselingCompleted),
          counselingOutcome: String(cacheMatch?.counselingOutcome || ''),
          completedAt: parseFlexibleRecordDate(cacheMatch?.completedAt, scope.timezone),
          fromDb: true,
        };

        if (this.matchesAssignedLeadScope(rec, scope)) {
          normalizedMap.set(l.id, rec);
        }
      }

      // Include non-duplicate cache-only entries (e.g. inbound WhatsApp leads persisted only in cache)
      const existingNums = new Set(Array.from(normalizedMap.values()).map((x) => x.leadNumber).filter(Boolean));
      const existingIds = new Set(Array.from(normalizedMap.keys()));

      for (const il of importedStore) {
        const lid = il.id || il.leadId;
        const lnum = il.leadId || il.leadNumber || lid;
        if (!lid || isDeleted(lid, lnum)) continue;
        if (existingIds.has(lid) || (lnum && existingNums.has(lnum))) continue;

        const branchName = il.branch || il.preferredBranch || '';
        if (!this.isRecordOwnedByOrgAndBranch(scope, il.organizationId, il.branchId || branchName)) {
          continue;
        }

        const assignMeta = resolveAssignMeta(lid, lnum, il.notes || il.remarks, il);
        const rec: NormalizedLeadRecord = {
          id: lid,
          leadNumber: lnum,
          studentName: il.studentName || `${il.firstName || ''} ${il.lastName || ''}`.trim() || 'Lead',
          status: il.status || 'Open',
          leadSource: il.leadSource || 'Direct',
          organizationId: il.organizationId || null,
          branchId: il.branchId || null,
          branchName: branchName || 'Main Branch',
          createdAt: parseFlexibleRecordDate(il.createdAt || il.createdDate, scope.timezone),
          updatedAt: parseFlexibleRecordDate(il.updatedAt || il.createdAt || il.createdDate, scope.timezone),
          assignedUserId: il.assignedUserId || null,
          assignedTelecallerId: il.assignedTelecallerId || null,
          assignedCounselorId: il.assignedCounselorId || null,
          ...assignMeta,
          remarks: il.notes || il.remarks || '',
          followUpDate: parseFlexibleRecordDate(il.followUpDate || il.nextFollowUpDate, scope.timezone),
          followUpStatus: String(il.followUpStatus || ''),
          counselingDate: parseFlexibleRecordDate(il.counselingDate, scope.timezone),
          counselingStatus: String(il.counselingStatus || ''),
          isCounselingCompleted: Boolean(il.isCounselingCompleted),
          counselingOutcome: String(il.counselingOutcome || ''),
          completedAt: parseFlexibleRecordDate(il.completedAt, scope.timezone),
          fromDb: false,
        };

        if (this.matchesAssignedLeadScope(rec, scope)) {
          normalizedMap.set(lid, rec);
        }
      }

      return Array.from(normalizedMap.values());
    });
  }

  /**
   * Computes fast PostgreSQL aggregate lead metrics when querying branch/org-wide leads
   * and overlays cache-only items or uses the assigned-scoped projection cleanly.
   */
  private async computeLeadsAggregates(
    scope: ResolvedDashboardDataScope,
    window: ResolvedDateWindow,
  ) {
    const leads = await this.getScopedLeadsDataset(scope);
    const cacheOnlyCount = leads.filter((l) => !l.fromDb).length;
    const leadDelegate = (this.prisma as any)?.lead;

    const isOpenStatus = (s: string) =>
      ['open', 'new', 'fresh lead'].includes((s || '').toLowerCase().trim());
    const isConvertedStatus = (s: string) =>
      ['converted', 'admitted'].includes((s || '').toLowerCase().trim());
    const isLostStatus = (s: string) =>
      ['lost', 'closed', 'closed / lost', 'dead', 'rejected'].includes((s || '').toLowerCase().trim());

    let dbRangeCount: number | null = null;
    let dbTodayCount: number | null = null;
    let dbStatusGroups: Array<{ status: string; count: number }> | null = null;

    // Run real PostgreSQL COUNT / GROUP BY queries whenever unsplit by staff-name lookup
    if (
      !scope.assignedRole &&
      leadDelegate &&
      typeof leadDelegate.count === 'function' &&
      typeof leadDelegate.groupBy === 'function' &&
      cacheOnlyCount === 0
    ) {
      const dbWhere: any = { deletedAt: null };
      const deletedList = Array.from(LeadsController.deletedLeadIds || []);
      if (deletedList.length > 0) {
        dbWhere.leadNumber = { notIn: deletedList };
      }
      if (!scope.isPlatformOwner && scope.organizationId) {
        dbWhere.organizationId = scope.organizationId;
      }
      if (scope.effectiveBranchId) {
        const matched = this.findBranchInOrg(scope.orgBranches, scope.effectiveBranchId);
        if (matched) dbWhere.branchId = matched.id;
        else if (/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(scope.effectiveBranchId)) {
          dbWhere.branchId = scope.effectiveBranchId;
        }
      }

      const [rangeCnt, todayCnt, groups] = await Promise.all([
        leadDelegate
          .count({
            where: {
              ...dbWhere,
              createdAt: { gte: window.start, lte: window.end },
            },
          })
          .catch(() => null),
        leadDelegate
          .count({
            where: {
              ...dbWhere,
              createdAt: { gte: window.todayStart, lte: window.todayEnd },
            },
          })
          .catch(() => null),
        leadDelegate
          .groupBy({
            by: ['status'],
            where: {
              ...dbWhere,
              createdAt: { gte: window.start, lte: window.end },
            },
            _count: { _all: true },
          })
          .catch(() => null),
      ]);

      if (typeof rangeCnt === 'number') dbRangeCount = rangeCnt;
      if (typeof todayCnt === 'number') dbTodayCount = todayCnt;
      if (Array.isArray(groups)) {
        dbStatusGroups = groups.map((g: any) => ({
          status: g.status || 'Open',
          count: g._count?._all ?? 0,
        }));
      }
    }

    const inRange = leads.filter((l) => isDateWithinWindow(l.createdAt, window.start, window.end));

    const total = dbRangeCount !== null ? dbRangeCount : inRange.length;
    const today =
      dbTodayCount !== null
        ? dbTodayCount
        : leads.filter((l) => isDateWithinWindow(l.createdAt, window.todayStart, window.todayEnd))
            .length;
    const open = leads.filter((l) => isOpenStatus(l.status)).length;
    const assigned = leads.filter(
      (l) =>
        (l.assignedTo && l.assignedTo !== 'Unassigned' && l.assignedTo !== '-') ||
        (l.telecaller && l.telecaller !== 'Unassigned' && l.telecaller !== '-') ||
        (l.counselor && l.counselor !== 'Unassigned' && l.counselor !== '-'),
    ).length;
    const converted = inRange.filter((l) => isConvertedStatus(l.status)).length;
    const lost = inRange.filter((l) => isLostStatus(l.status)).length;

    let statusDistribution: WidgetChartPoint[];
    if (dbStatusGroups !== null) {
      statusDistribution = dbStatusGroups.map((g) => ({
        label: g.status,
        value: g.count,
      }));
    } else {
      const counts = new Map<string, number>();
      for (const l of inRange) {
        const st = l.status || 'Open';
        counts.set(st, (counts.get(st) || 0) + 1);
      }
      statusDistribution = Array.from(counts.entries()).map(([label, value]) => ({
        label,
        value,
      }));
    }

    const buckets = enumerateDateBuckets(window);
    const bucketMap = new Map<string, { total: number; converted: number }>(
      buckets.map((b) => [b.key, { total: 0, converted: 0 }]),
    );
    for (const l of inRange) {
      if (!l.createdAt) continue;
      const fullKey = formatDateKey(l.createdAt, scope.timezone);
      const bKey = buckets[0]?.granularity === 'month' ? fullKey.slice(0, 7) : fullKey;
      const entry = bucketMap.get(bKey);
      if (entry) {
        entry.total += 1;
        if (isConvertedStatus(l.status)) entry.converted += 1;
      }
    }
    const conversionTrend: WidgetChartPoint[] = buckets.map((b) => {
      const counts = bucketMap.get(b.key) || { total: 0, converted: 0 };
      return {
        key: b.key,
        label: b.label,
        value: counts.total,
        secondaryValue: counts.converted,
        series: { total: counts.total, converted: counts.converted },
      };
    });

    return {
      total,
      today,
      open,
      assigned,
      converted,
      lost,
      statusDistribution,
      conversionTrend,
    };
  }

  private buildScopedFollowupWhere(scope: ResolvedDashboardDataScope): any {
    const where: any = { deletedAt: null };
    if (!scope.isPlatformOwner && scope.organizationId) {
      where.organizationId = scope.organizationId;
    }
    if (scope.effectiveBranchId) {
      const uuidBranches = scope.effectiveBranchIds.filter((b) => /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(b));
      if (uuidBranches.length > 0) {
        where.branchId = uuidBranches.length === 1 ? uuidBranches[0] : { in: uuidBranches };
      }
    }
    if (scope.assignedRole && scope.user?.id) {
      const uid = String(scope.user.id);
      where.OR = [
        { assignedUserId: uid },
        {
          lead: {
            deletedAt: null,
            OR: [{ assignedTelecallerId: uid }, { assignedCounselorId: uid }, { assignedUserId: uid }],
          },
        },
      ];
    }
    return where;
  }

  private buildScopedCounselingWhere(scope: ResolvedDashboardDataScope): any {
    const where: any = { deletedAt: null };
    if (!scope.isPlatformOwner && scope.organizationId) {
      where.organizationId = scope.organizationId;
    }
    if (scope.effectiveBranchId) {
      const uuidBranches = scope.effectiveBranchIds.filter((b) => /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(b));
      if (uuidBranches.length > 0) {
        where.branchId = uuidBranches.length === 1 ? uuidBranches[0] : { in: uuidBranches };
      }
    }
    if (scope.assignedRole && scope.user?.id) {
      const uid = String(scope.user.id);
      if (scope.assignedRole === 'telecaller') {
        where.lead = {
          deletedAt: null,
          OR: [{ assignedTelecallerId: uid }, { assignedUserId: uid }],
        };
      } else {
        where.OR = [
          { counselorId: uid },
          { lead: { deletedAt: null, assignedCounselorId: uid } },
        ];
      }
    }
    return where;
  }

  private async computeFollowupsAggregates(
    scope: ResolvedDashboardDataScope,
    window: ResolvedDateWindow,
  ) {
    const delegate = (this.prisma as any)?.leadFollowup;
    if (delegate && typeof delegate.findMany === 'function') {
      const rows = await delegate
        .findMany({
          where: this.buildScopedFollowupWhere(scope),
          select: {
            id: true,
            status: true,
            scheduledAt: true,
            completedAt: true,
            updatedAt: true,
            createdAt: true,
          },
        })
        .catch(() => null);

      if (Array.isArray(rows)) {
        const activeRows = rows.filter((r: any) => String(r.status || '').toUpperCase() !== 'CANCELLED');
        const isPending = (r: any) => ['PENDING', 'RESCHEDULED'].includes(String(r.status || '').toUpperCase());
        const isCompleted = (r: any) => String(r.status || '').toUpperCase() === 'COMPLETED';

        const today = activeRows.filter(
          (r: any) =>
            isPending(r) &&
            isDateWithinWindow(r.scheduledAt ? new Date(r.scheduledAt) : null, window.todayStart, window.todayEnd),
        ).length;

        const overdue = activeRows.filter((r: any) => {
          if (!isPending(r) || !r.scheduledAt) return false;
          return new Date(r.scheduledAt).getTime() < window.todayStart.getTime();
        }).length;

        const pending = activeRows.filter(isPending).length;
        const completed = activeRows.filter((r: any) => {
          if (!isCompleted(r)) return false;
          const ref = r.completedAt || r.updatedAt || r.scheduledAt || r.createdAt;
          return isDateWithinWindow(ref ? new Date(ref) : null, window.start, window.end);
        }).length;

        const buckets = enumerateDateBuckets(window);
        const bMap = new Map<string, { completed: number; pending: number }>(
          buckets.map((b) => [b.key, { completed: 0, pending: 0 }]),
        );
        for (const r of activeRows) {
          const refRaw = isCompleted(r)
            ? r.completedAt || r.updatedAt || r.scheduledAt || r.createdAt
            : r.scheduledAt || r.createdAt;
          const refDate = refRaw ? new Date(refRaw) : null;
          if (!isDateWithinWindow(refDate, window.start, window.end) || !refDate) continue;
          const fullKey = formatDateKey(refDate, scope.timezone);
          const bKey = buckets[0]?.granularity === 'month' ? fullKey.slice(0, 7) : fullKey;
          const item = bMap.get(bKey);
          if (item) {
            if (isCompleted(r)) item.completed += 1;
            else item.pending += 1;
          }
        }

        const completionTrend: WidgetChartPoint[] = buckets.map((b) => {
          const c = bMap.get(b.key) || { completed: 0, pending: 0 };
          return {
            key: b.key,
            label: b.label,
            value: c.completed,
            secondaryValue: c.pending,
            series: { completed: c.completed, pending: c.pending },
          };
        });

        return { today, pending, overdue, completed, completionTrend, fromDb: true };
      }
    }

    const leads = await this.getScopedLeadsDataset(scope);
    const followUpRecords = leads.filter(
      (l) =>
        Boolean(l.followUpDate) ||
        l.status.toLowerCase() === 'follow-up' ||
        l.status.toLowerCase() === 'contacted' ||
        l.followUpStatus !== '',
    );

    const isCompletedFollowup = (l: NormalizedLeadRecord) =>
      l.followUpStatus.toLowerCase() === 'completed' ||
      ['counseling scheduled', 'admission ready', 'converted'].includes(l.status.toLowerCase());

    const today = followUpRecords.filter(
      (l) =>
        !isCompletedFollowup(l) &&
        isDateWithinWindow(l.followUpDate, window.todayStart, window.todayEnd),
    ).length;

    const overdue = followUpRecords.filter(
      (l) =>
        !isCompletedFollowup(l) &&
        l.followUpDate !== null &&
        l.followUpDate.getTime() < window.todayStart.getTime(),
    ).length;

    const pending = followUpRecords.filter((l) => !isCompletedFollowup(l)).length;
    const completed = followUpRecords.filter(
      (l) =>
        isCompletedFollowup(l) &&
        isDateWithinWindow(l.followUpDate || l.updatedAt || l.createdAt, window.start, window.end),
    ).length;

    const buckets = enumerateDateBuckets(window);
    const bMap = new Map<string, { completed: number; pending: number }>(
      buckets.map((b) => [b.key, { completed: 0, pending: 0 }]),
    );
    for (const l of followUpRecords) {
      const refDate = l.followUpDate || l.updatedAt || l.createdAt;
      if (!isDateWithinWindow(refDate, window.start, window.end) || !refDate) continue;
      const fullKey = formatDateKey(refDate, scope.timezone);
      const bKey = buckets[0]?.granularity === 'month' ? fullKey.slice(0, 7) : fullKey;
      const item = bMap.get(bKey);
      if (item) {
        if (isCompletedFollowup(l)) item.completed += 1;
        else item.pending += 1;
      }
    }

    const completionTrend: WidgetChartPoint[] = buckets.map((b) => {
      const c = bMap.get(b.key) || { completed: 0, pending: 0 };
      return {
        key: b.key,
        label: b.label,
        value: c.completed,
        secondaryValue: c.pending,
        series: { completed: c.completed, pending: c.pending },
      };
    });

    return { today, pending, overdue, completed, completionTrend, fromDb: false };
  }

  private async computeCounselingAggregates(
    scope: ResolvedDashboardDataScope,
    window: ResolvedDateWindow,
  ) {
    const delegate = (this.prisma as any)?.counselingSession;
    if (delegate && typeof delegate.findMany === 'function') {
      const rows = await delegate
        .findMany({
          where: this.buildScopedCounselingWhere(scope),
          select: {
            id: true,
            status: true,
            scheduledAt: true,
            completedAt: true,
            updatedAt: true,
            createdAt: true,
          },
        })
        .catch(() => null);

      if (Array.isArray(rows)) {
        const activeRows = rows.filter((r: any) => String(r.status || '').toUpperCase() !== 'CANCELLED');
        const isPending = (r: any) =>
          ['SCHEDULED', 'IN_PROGRESS', 'RESCHEDULED'].includes(String(r.status || '').toUpperCase());
        const isCompleted = (r: any) => String(r.status || '').toUpperCase() === 'COMPLETED';

        const today = activeRows.filter(
          (r: any) =>
            isPending(r) &&
            isDateWithinWindow(r.scheduledAt ? new Date(r.scheduledAt) : null, window.todayStart, window.todayEnd),
        ).length;

        const upcoming = activeRows.filter(
          (r: any) =>
            isPending(r) &&
            r.scheduledAt &&
            new Date(r.scheduledAt).getTime() > window.todayEnd.getTime(),
        ).length;

        const pending = activeRows.filter(isPending).length;
        const completed = activeRows.filter((r: any) => {
          if (!isCompleted(r)) return false;
          const ref = r.completedAt || r.updatedAt || r.scheduledAt || r.createdAt;
          return isDateWithinWindow(ref ? new Date(ref) : null, window.start, window.end);
        }).length;

        const inWindow = activeRows.filter((r: any) => {
          const ref = isCompleted(r)
            ? r.completedAt || r.updatedAt || r.scheduledAt || r.createdAt
            : r.scheduledAt || r.createdAt;
          return isDateWithinWindow(ref ? new Date(ref) : null, window.start, window.end);
        });
        const scheduledCount = inWindow.filter(isPending).length;
        const completedCount = inWindow.filter(isCompleted).length;

        const performance: WidgetChartPoint[] = [
          { label: 'Scheduled / In Progress', value: scheduledCount },
          { label: 'Completed / Admission Ready', value: completedCount },
        ];

        return { today, upcoming, pending, completed, performance, fromDb: true };
      }
    }

    const leads = await this.getScopedLeadsDataset(scope);
    const counselingLeads = leads.filter(
      (l) =>
        Boolean(l.counselingDate) ||
        l.isCounselingCompleted ||
        ['counseling scheduled', 'in counseling', 'admission ready', 'converted'].includes(
          l.status.toLowerCase(),
        ),
    );

    const isCompleted = (l: NormalizedLeadRecord) =>
      l.isCounselingCompleted ||
      l.counselingStatus.toLowerCase() === 'completed' ||
      ['admission ready', 'converted'].includes(l.status.toLowerCase());

    const today = counselingLeads.filter(
      (l) =>
        !isCompleted(l) &&
        isDateWithinWindow(l.counselingDate, window.todayStart, window.todayEnd),
    ).length;

    const upcoming = counselingLeads.filter(
      (l) =>
        !isCompleted(l) &&
        l.counselingDate !== null &&
        l.counselingDate.getTime() > window.todayEnd.getTime(),
    ).length;

    const pending = counselingLeads.filter((l) => !isCompleted(l)).length;
    const completed = counselingLeads.filter(
      (l) =>
        isCompleted(l) &&
        isDateWithinWindow(
          l.completedAt || l.counselingDate || l.updatedAt || l.createdAt,
          window.start,
          window.end,
        ),
    ).length;

    const inWindow = counselingLeads.filter((l) =>
      isDateWithinWindow(
        l.completedAt || l.counselingDate || l.updatedAt || l.createdAt,
        window.start,
        window.end,
      ),
    );
    const scheduledCount = inWindow.filter((l) => !isCompleted(l)).length;
    const completedCount = inWindow.filter((l) => isCompleted(l)).length;

    const performance: WidgetChartPoint[] = [
      { label: 'Scheduled / In Progress', value: scheduledCount },
      { label: 'Completed / Admission Ready', value: completedCount },
    ];

    return { today, upcoming, pending, completed, performance, fromDb: false };
  }

  private async getScopedAdmissions(scope: ResolvedDashboardDataScope) {
    const cacheKey = `admissions-ds:${this.scopeKey(scope)}`;
    return this.getCached(cacheKey, scope.organizationId, ['admissions', 'finance', 'documents'], async () => {
      const all = await this.admissionsService.getAdmissions();
      return (Array.isArray(all) ? all : []).filter((a: any) =>
        this.isRecordOwnedByOrgAndBranch(scope, a.organizationId, a.branch),
      );
    });
  }

  private async computeAdmissionsAggregates(
    scope: ResolvedDashboardDataScope,
    window: ResolvedDateWindow,
  ) {
    const admissions = await this.getScopedAdmissions(scope);
    const active = admissions.filter((a: any) => (a.status || '').toLowerCase() !== 'cancelled');

    const withDates = active.map((a: any) => ({
      adm: a,
      created: parseFlexibleRecordDate(a.admissionDate || a.createdAt || a.joiningDate, scope.timezone),
      approved: parseFlexibleRecordDate(a.approvedAt || a.admissionDate, scope.timezone),
      isApproved: ['approved', 'completed'].includes((a.status || '').toLowerCase()),
      isPending: !['approved', 'completed', 'cancelled', 'rejected'].includes(
        (a.status || '').toLowerCase(),
      ),
    }));

    const total = withDates.filter((x) =>
      isDateWithinWindow(x.created, window.start, window.end),
    ).length;
    const today = withDates.filter((x) =>
      isDateWithinWindow(x.created, window.todayStart, window.todayEnd),
    ).length;
    const pending = withDates.filter((x) => x.isPending).length;
    const approved = withDates.filter(
      (x) => x.isApproved && isDateWithinWindow(x.approved, window.start, window.end),
    ).length;

    const buckets = enumerateDateBuckets(window);
    const bMap = new Map<string, { submitted: number; approved: number }>(
      buckets.map((b) => [b.key, { submitted: 0, approved: 0 }]),
    );
    for (const item of withDates) {
      if (item.created && isDateWithinWindow(item.created, window.start, window.end)) {
        const k = formatDateKey(item.created, scope.timezone);
        const bk = buckets[0]?.granularity === 'month' ? k.slice(0, 7) : k;
        const entry = bMap.get(bk);
        if (entry) {
          entry.submitted += 1;
          if (item.isApproved) entry.approved += 1;
        }
      }
    }

    const conversionTrend: WidgetChartPoint[] = buckets.map((b) => {
      const c = bMap.get(b.key) || { submitted: 0, approved: 0 };
      return {
        key: b.key,
        label: b.label,
        value: c.submitted,
        secondaryValue: c.approved,
        series: { submitted: c.submitted, approved: c.approved },
      };
    });

    return { total, today, pending, approved, conversionTrend };
  }

  private async computeStudentsAggregates(
    scope: ResolvedDashboardDataScope,
    window: ResolvedDateWindow,
  ) {
    const all = await this.studentsService.getStudents();
    const scoped = (Array.isArray(all) ? all : []).filter((s: any) =>
      this.isRecordOwnedByOrgAndBranch(scope, s.organizationId, s.branch),
    );

    const total = scoped.length;
    const active = scoped.filter((s: any) => (s.status || '').toLowerCase() === 'active').length;
    const newStudents = scoped.filter((s: any) => {
      const dt = parseFlexibleRecordDate(s.joiningDate || s.createdAt, scope.timezone);
      return isDateWithinWindow(dt, window.start, window.end);
    }).length;

    return { total, active, newStudents };
  }

  /**
   * Reconciles FinanceService payment ledgers with persisted AdmissionsService fee records
   * so runtime payments/refunds and persisted admission fee balances are represented accurately.
   */
  private async getReconciledFinanceRecords(scope: ResolvedDashboardDataScope) {
    const [rawPayments, scopedAdmissions] = await Promise.all([
      this.financeService.getPayments(),
      this.getScopedAdmissions(scope),
    ]);

    const scopedPayments = (Array.isArray(rawPayments) ? rawPayments : []).filter((p: any) =>
      this.isRecordOwnedByOrgAndBranch(scope, p.organizationId, p.branch),
    );

    const byAdmissionNo = new Map<string, any>();
    for (const p of scopedPayments) {
      const key = p.admissionNo || p.id;
      byAdmissionNo.set(key, {
        ...p,
        cancelled: false,
      });
    }

    for (const adm of scopedAdmissions) {
      const key = adm.admissionNo || adm.id;
      if (byAdmissionNo.has(key)) continue;
      byAdmissionNo.set(key, {
        id: `adm-fin-${adm.id}`,
        admissionNo: adm.admissionNo,
        studentName: adm.studentName,
        branch: adm.branch,
        organizationId: adm.organizationId,
        totalFee: Number(adm.totalFee || 0),
        paidAmount: Number(adm.paidAmount || 0),
        pendingAmount: Number(adm.pendingAmount || 0),
        paymentStatus: adm.feeStatus,
        paymentDate: adm.admissionDate,
        installments: adm.installments || [],
        receipts: (adm.paymentHistory || []).map((r: any) => ({
          id: r.id,
          receiptNo: r.receiptNo,
          receiptDate: r.date,
          amount: Number(r.amount || 0),
          collectedBy: r.collectedBy,
        })),
        refunds: [],
        cancelled: (adm.status || '').toLowerCase() === 'cancelled',
      });
    }

    return Array.from(byAdmissionNo.values());
  }

  private async computeFinanceAggregates(
    scope: ResolvedDashboardDataScope,
    window: ResolvedDateWindow,
  ) {
    const records = await this.getReconciledFinanceRecords(scope);

    let totalCollection = 0;
    let todayCollection = 0;
    let pendingFees = 0;
    let overdueFees = 0;
    let refunds = 0;

    const buckets = enumerateDateBuckets(window);
    const bucketCollected = new Map<string, number>(buckets.map((b) => [b.key, 0]));

    for (const rec of records) {
      if (!rec.cancelled) {
        pendingFees += Math.max(0, Number(rec.pendingAmount || 0));
        for (const inst of rec.installments || []) {
          const instPending = Math.max(0, Number(inst.pendingAmount || 0));
          if (instPending <= 0) continue;
          const due = parseFlexibleRecordDate(inst.dueDate, scope.timezone);
          if (
            String(inst.status || '').toLowerCase() === 'overdue' ||
            (due && due.getTime() < window.todayStart.getTime())
          ) {
            overdueFees += instPending;
          }
        }
      }

      const receipts = Array.isArray(rec.receipts) ? rec.receipts : [];
      if (receipts.length > 0) {
        for (const r of receipts) {
          const amt = Number(r.amount || 0);
          const dt = parseFlexibleRecordDate(r.receiptDate || r.date || rec.paymentDate, scope.timezone);
          if (amt > 0) {
            if (isDateWithinWindow(dt, window.start, window.end)) {
              totalCollection += amt;
              if (dt) {
                const k = formatDateKey(dt, scope.timezone);
                const bk = buckets[0]?.granularity === 'month' ? k.slice(0, 7) : k;
                if (bucketCollected.has(bk)) {
                  bucketCollected.set(bk, (bucketCollected.get(bk) || 0) + amt);
                }
              }
            }
            if (isDateWithinWindow(dt, window.todayStart, window.todayEnd)) {
              todayCollection += amt;
            }
          } else if (amt < 0) {
            if (isDateWithinWindow(dt, window.start, window.end)) {
              refunds += Math.abs(amt);
            }
          }
        }
      } else if (Number(rec.paidAmount || 0) > 0) {
        const dt = parseFlexibleRecordDate(rec.paymentDate, scope.timezone);
        const amt = Number(rec.paidAmount || 0);
        if (isDateWithinWindow(dt, window.start, window.end)) {
          totalCollection += amt;
          if (dt) {
            const k = formatDateKey(dt, scope.timezone);
            const bk = buckets[0]?.granularity === 'month' ? k.slice(0, 7) : k;
            if (bucketCollected.has(bk)) {
              bucketCollected.set(bk, (bucketCollected.get(bk) || 0) + amt);
            }
          }
        }
        if (isDateWithinWindow(dt, window.todayStart, window.todayEnd)) {
          todayCollection += amt;
        }
      }

      for (const ref of rec.refunds || []) {
        if (String(ref.status || '').toLowerCase() === 'rejected') continue;
        const dt = parseFlexibleRecordDate(ref.refundDate, scope.timezone);
        if (isDateWithinWindow(dt, window.start, window.end)) {
          refunds += Math.abs(Number(ref.amount || 0));
        }
      }
    }

    const collectionTrend: WidgetChartPoint[] = buckets.map((b) => ({
      key: b.key,
      label: b.label,
      value: bucketCollected.get(b.key) || 0,
    }));

    const pendingAnalysis: WidgetChartPoint[] = [
      { label: 'Collected in Period', value: totalCollection },
      { label: 'Pending Balance', value: pendingFees },
      { label: 'Overdue Installments', value: overdueFees },
    ];

    return {
      totalCollection,
      todayCollection,
      pendingFees,
      overdueFees,
      refunds,
      collectionTrend,
      pendingAnalysis,
    };
  }

  private async computeDocumentsAggregates(
    scope: ResolvedDashboardDataScope,
    window: ResolvedDateWindow,
  ) {
    const res = await this.documentsService.getAllDocuments({});
    const docs = (res?.items || []).filter((d: any) =>
      this.isRecordOwnedByOrgAndBranch(scope, d.organizationId, d.branch),
    );

    const total = docs.length;
    const uploaded = docs.filter((d: any) => {
      if (d.uploadStatus !== 'Uploaded') return false;
      const dt = parseFlexibleRecordDate(d.uploadedAt, scope.timezone);
      return dt ? isDateWithinWindow(dt, window.start, window.end) : true;
    }).length;
    const pendingVerification = docs.filter(
      (d: any) => d.uploadStatus === 'Uploaded' && d.verificationStatus === 'Pending',
    ).length;
    const verified = docs.filter((d: any) => {
      if (d.verificationStatus !== 'Verified') return false;
      const dt = parseFlexibleRecordDate(d.verifiedAt || d.uploadedAt, scope.timezone);
      return dt ? isDateWithinWindow(dt, window.start, window.end) : true;
    }).length;
    const rejected = docs.filter((d: any) => {
      if (d.verificationStatus !== 'Rejected') return false;
      const dt = parseFlexibleRecordDate(d.verifiedAt || d.uploadedAt, scope.timezone);
      return dt ? isDateWithinWindow(dt, window.start, window.end) : true;
    }).length;

    const awaitingUpload = docs.filter((d: any) => d.uploadStatus !== 'Uploaded').length;
    const verificationStatus: WidgetChartPoint[] = [
      { label: 'Verified', value: verified },
      { label: 'Pending Verification', value: pendingVerification },
      { label: 'Awaiting Upload', value: awaitingUpload },
      { label: 'Rejected', value: rejected },
    ];

    return {
      total,
      uploaded,
      pendingVerification,
      verified,
      rejected,
      verificationStatus,
    };
  }

  private async computeWhatsAppAggregates(
    scope: ResolvedDashboardDataScope,
    window: ResolvedDateWindow,
  ) {
    const msgDelegate = (this.prisma as any)?.whatsAppMessage;
    const recDelegate = (this.prisma as any)?.broadcastRecipient;

    const branchFilter: any =
      scope.effectiveBranchIds.length > 0
        ? { branchId: { in: scope.effectiveBranchIds } }
        : scope.organizationId
          ? { branch: { organizationId: scope.organizationId, deletedAt: null } }
          : {};

    let sentDirect = 0;
    let receivedDirect = 0;
    if (msgDelegate && typeof msgDelegate.groupBy === 'function') {
      const grouped = await msgDelegate
        .groupBy({
          by: ['sender'],
          where: {
            ...branchFilter,
            timestamp: { gte: window.start, lte: window.end },
          },
          _count: { _all: true },
        })
        .catch(() => []);
      for (const row of grouped || []) {
        if (row.sender === 'AGENT') sentDirect += row._count?._all ?? 0;
        if (row.sender === 'LEAD') receivedDirect += row._count?._all ?? 0;
      }
    }

    let broadcastDelivered = 0;
    let failedBroadcast = 0;
    if (recDelegate && typeof recDelegate.groupBy === 'function') {
      const recWhere: any = {
        createdAt: { gte: window.start, lte: window.end },
      };
      if (scope.organizationId && !scope.isPlatformOwner) {
        recWhere.organizationId = scope.organizationId;
      }
      if (scope.effectiveBranchId && scope.effectiveBranchIds.length > 0) {
        recWhere.branchId = { in: scope.effectiveBranchIds };
      }
      const bGrouped = await recDelegate
        .groupBy({
          by: ['status'],
          where: recWhere,
          _count: { _all: true },
        })
        .catch(() => []);
      for (const row of bGrouped || []) {
        const st = String(row.status || '').toUpperCase();
        if (['SENT', 'DELIVERED', 'READ'].includes(st)) {
          broadcastDelivered += row._count?._all ?? 0;
        } else if (st === 'FAILED') {
          failedBroadcast += row._count?._all ?? 0;
        }
      }
    }

    let pendingConversations = 0;
    if (this.whatsAppService && typeof this.whatsAppService.getChats === 'function') {
      const targetBranchIds =
        scope.effectiveBranchIds.length > 0
          ? scope.effectiveBranchIds
          : scope.effectiveBranchId
            ? [scope.effectiveBranchId]
            : [];
      for (const bId of targetBranchIds) {
        const chats = await this.whatsAppService.getChats(bId).catch(() => []);
        pendingConversations += (Array.isArray(chats) ? chats : []).filter(
          (c: any) => Number(c.unreadCount || 0) > 0,
        ).length;
      }
    } else if (msgDelegate && typeof msgDelegate.findMany === 'function') {
      const latestMsgs = await msgDelegate
        .findMany({
          where: branchFilter,
          select: { branchId: true, leadPhone: true, sender: true, timestamp: true },
          orderBy: { timestamp: 'desc' },
          take: 500,
        })
        .catch(() => []);
      const seenPhones = new Set<string>();
      for (const m of latestMsgs || []) {
        const k = `${m.branchId}:${String(m.leadPhone || '').slice(-10)}`;
        if (seenPhones.has(k)) continue;
        seenPhones.add(k);
        if (m.sender === 'LEAD') pendingConversations += 1;
      }
    }

    const messagesSent = sentDirect + broadcastDelivered;
    const messagesReceived = receivedDirect;
    const failedMessages = failedBroadcast;

    const messageStats: WidgetChartPoint[] = [
      { label: 'Messages Sent', value: messagesSent },
      { label: 'Messages Received', value: messagesReceived },
      { label: 'Failed Deliveries', value: failedMessages },
    ];

    return {
      messagesSent,
      messagesReceived,
      pendingConversations,
      failedMessages,
      messageStats,
    };
  }

  private async evaluateSingleWidgetPayload(
    widget: ConfiguredDashboardWidget | any,
    scope: ResolvedDashboardDataScope,
    window: ResolvedDateWindow,
    shared: {
      leads?: any;
      followups?: any;
      counseling?: any;
      admissions?: any;
      students?: any;
      finance?: any;
      documents?: any;
      whatsapp?: any;
      quickActions?: DashboardQuickActionDefinition[];
      allowedActivityModules?: Set<CanonicalModuleId>;
      tasksData?: any;
      effective?: EffectivePermissionResult;
      query?: DashboardDateQueryDto;
    },
  ): Promise<DashboardWidgetDataResult> {
    const base = {
      key: widget.key,
      title: widget.title,
      module: widget.module,
      type: widget.type,
      ...(widget.chartType ? { chartType: widget.chartType } : {}),
      size: widget.size,
      dateFilterBehavior: widget.dateFilterBehavior,
      supportedDateFilters: widget.supportedDateFilters,
      ...(widget.valueFormat ? { valueFormat: widget.valueFormat } : {}),
      ...(widget.targetView ? { targetView: widget.targetView } : {}),
    };

    const getLeads = async () =>
      (shared.leads ||= await this.computeLeadsAggregates(scope, window));
    const getFollowups = async () =>
      (shared.followups ||= await this.computeFollowupsAggregates(scope, window));
    const getCounseling = async () =>
      (shared.counseling ||= await this.computeCounselingAggregates(scope, window));
    const getAdmissions = async () =>
      (shared.admissions ||= await this.computeAdmissionsAggregates(scope, window));
    const getStudents = async () =>
      (shared.students ||= await this.computeStudentsAggregates(scope, window));
    const getFinance = async () =>
      (shared.finance ||= await this.computeFinanceAggregates(scope, window));
    const getDocuments = async () =>
      (shared.documents ||= await this.computeDocumentsAggregates(scope, window));
    const getWhatsApp = async () =>
      (shared.whatsapp ||= await this.computeWhatsAppAggregates(scope, window));

    switch (widget.key) {
      case 'leads.total': {
        const d = await getLeads();
        return { ...base, available: true, dataSourceStatus: 'REAL', dataSource: 'postgres.leads + leads_cache', value: d.total, formattedValue: this.formatWidgetValue(d.total, 'number') };
      }
      case 'leads.today': {
        const d = await getLeads();
        return { ...base, available: true, dataSourceStatus: 'REAL', dataSource: 'postgres.leads + leads_cache', value: d.today, formattedValue: this.formatWidgetValue(d.today, 'number') };
      }
      case 'leads.open': {
        const d = await getLeads();
        return { ...base, available: true, dataSourceStatus: 'REAL', dataSource: 'postgres.leads + leads_cache', value: d.open, formattedValue: this.formatWidgetValue(d.open, 'number') };
      }
      case 'leads.assigned': {
        const d = await getLeads();
        return { ...base, available: true, dataSourceStatus: 'REAL', dataSource: 'postgres.leads + leads_assignments', value: d.assigned, formattedValue: this.formatWidgetValue(d.assigned, 'number') };
      }
      case 'leads.converted': {
        const d = await getLeads();
        return { ...base, available: true, dataSourceStatus: 'REAL', dataSource: 'postgres.leads + leads_cache', value: d.converted, formattedValue: this.formatWidgetValue(d.converted, 'number') };
      }
      case 'leads.lost': {
        const d = await getLeads();
        return { ...base, available: true, dataSourceStatus: 'REAL', dataSource: 'postgres.leads + leads_cache', value: d.lost, formattedValue: this.formatWidgetValue(d.lost, 'number') };
      }
      case 'leads.status_distribution': {
        const d = await getLeads();
        return { ...base, available: true, dataSourceStatus: 'REAL', dataSource: 'postgres.leads.groupBy(status)', value: d.total, series: d.statusDistribution };
      }
      case 'leads.conversion_trend': {
        const d = await getLeads();
        return { ...base, available: true, dataSourceStatus: 'REAL', dataSource: 'postgres.leads + leads_cache', value: d.converted, series: d.conversionTrend };
      }

      case 'followups.today': {
        const d = await getFollowups();
        return { ...base, available: true, dataSourceStatus: d.fromDb ? 'REAL' : 'PARTIAL', dataSource: d.fromDb ? 'postgres.lead_followups' : 'leads.followUpDate / leads_cache', value: d.today, formattedValue: this.formatWidgetValue(d.today, 'number') };
      }
      case 'followups.pending': {
        const d = await getFollowups();
        return { ...base, available: true, dataSourceStatus: d.fromDb ? 'REAL' : 'PARTIAL', dataSource: d.fromDb ? 'postgres.lead_followups' : 'leads.followUpStatus / leads_cache', value: d.pending, formattedValue: this.formatWidgetValue(d.pending, 'number') };
      }
      case 'followups.overdue': {
        const d = await getFollowups();
        return { ...base, available: true, dataSourceStatus: d.fromDb ? 'REAL' : 'PARTIAL', dataSource: d.fromDb ? 'postgres.lead_followups' : 'leads.followUpDate / leads_cache', value: d.overdue, formattedValue: this.formatWidgetValue(d.overdue, 'number') };
      }
      case 'followups.completed': {
        const d = await getFollowups();
        return { ...base, available: true, dataSourceStatus: d.fromDb ? 'REAL' : 'PARTIAL', dataSource: d.fromDb ? 'postgres.lead_followups' : 'leads.followUpStatus / leads_cache', value: d.completed, formattedValue: this.formatWidgetValue(d.completed, 'number') };
      }
      case 'followups.completion_trend': {
        const d = await getFollowups();
        return { ...base, available: true, dataSourceStatus: d.fromDb ? 'REAL' : 'PARTIAL', dataSource: d.fromDb ? 'postgres.lead_followups' : 'leads.followUpDate / leads_cache', value: d.completed, series: d.completionTrend };
      }

      case 'counseling.today': {
        const d = await getCounseling();
        return { ...base, available: true, dataSourceStatus: 'REAL', dataSource: d.fromDb ? 'postgres.counseling_sessions' : 'postgres.leads + leads_cache.counselingDate', value: d.today, formattedValue: this.formatWidgetValue(d.today, 'number') };
      }
      case 'counseling.upcoming': {
        const d = await getCounseling();
        return { ...base, available: true, dataSourceStatus: 'REAL', dataSource: d.fromDb ? 'postgres.counseling_sessions' : 'postgres.leads + leads_cache.counselingDate', value: d.upcoming, formattedValue: this.formatWidgetValue(d.upcoming, 'number') };
      }
      case 'counseling.pending': {
        const d = await getCounseling();
        return { ...base, available: true, dataSourceStatus: 'REAL', dataSource: d.fromDb ? 'postgres.counseling_sessions' : 'postgres.leads + leads_cache.counselingStatus', value: d.pending, formattedValue: this.formatWidgetValue(d.pending, 'number') };
      }
      case 'counseling.completed': {
        const d = await getCounseling();
        return { ...base, available: true, dataSourceStatus: d.fromDb ? 'REAL' : 'PARTIAL', dataSource: d.fromDb ? 'postgres.counseling_sessions' : 'postgres.leads + leads_cache.isCounselingCompleted', value: d.completed, formattedValue: this.formatWidgetValue(d.completed, 'number') };
      }
      case 'counseling.performance': {
        const d = await getCounseling();
        return { ...base, available: true, dataSourceStatus: d.fromDb ? 'REAL' : 'PARTIAL', dataSource: d.fromDb ? 'postgres.counseling_sessions' : 'postgres.leads + leads_cache.counselingStatus', value: d.completed, series: d.performance };
      }

      case 'admissions.total': {
        const d = await getAdmissions();
        return { ...base, available: true, dataSourceStatus: 'REAL', dataSource: 'AdmissionsService', value: d.total, formattedValue: this.formatWidgetValue(d.total, 'number') };
      }
      case 'admissions.today': {
        const d = await getAdmissions();
        return { ...base, available: true, dataSourceStatus: 'REAL', dataSource: 'AdmissionsService', value: d.today, formattedValue: this.formatWidgetValue(d.today, 'number') };
      }
      case 'admissions.pending': {
        const d = await getAdmissions();
        return { ...base, available: true, dataSourceStatus: 'REAL', dataSource: 'AdmissionsService', value: d.pending, formattedValue: this.formatWidgetValue(d.pending, 'number') };
      }
      case 'admissions.approved': {
        const d = await getAdmissions();
        return { ...base, available: true, dataSourceStatus: 'REAL', dataSource: 'AdmissionsService', value: d.approved, formattedValue: this.formatWidgetValue(d.approved, 'number') };
      }
      case 'admissions.conversion_trend': {
        const d = await getAdmissions();
        return { ...base, available: true, dataSourceStatus: 'REAL', dataSource: 'AdmissionsService', value: d.approved, series: d.conversionTrend };
      }

      case 'students.total': {
        const d = await getStudents();
        return { ...base, available: true, dataSourceStatus: 'REAL', dataSource: 'StudentsService', value: d.total, formattedValue: this.formatWidgetValue(d.total, 'number') };
      }
      case 'students.active': {
        const d = await getStudents();
        return { ...base, available: true, dataSourceStatus: 'REAL', dataSource: 'StudentsService', value: d.active, formattedValue: this.formatWidgetValue(d.active, 'number') };
      }
      case 'students.new': {
        const d = await getStudents();
        return { ...base, available: true, dataSourceStatus: 'REAL', dataSource: 'StudentsService', value: d.newStudents, formattedValue: this.formatWidgetValue(d.newStudents, 'number') };
      }

      case 'finance.total_collection': {
        const d = await getFinance();
        return { ...base, available: true, dataSourceStatus: 'REAL', dataSource: 'FinanceService + AdmissionsService', value: d.totalCollection, formattedValue: this.formatCurrencyInr(d.totalCollection) };
      }
      case 'finance.today_collection': {
        const d = await getFinance();
        return { ...base, available: true, dataSourceStatus: 'REAL', dataSource: 'FinanceService + AdmissionsService', value: d.todayCollection, formattedValue: this.formatCurrencyInr(d.todayCollection) };
      }
      case 'finance.pending_fees': {
        const d = await getFinance();
        return { ...base, available: true, dataSourceStatus: 'REAL', dataSource: 'FinanceService + AdmissionsService', value: d.pendingFees, formattedValue: this.formatCurrencyInr(d.pendingFees) };
      }
      case 'finance.overdue_fees': {
        const d = await getFinance();
        return { ...base, available: true, dataSourceStatus: 'REAL', dataSource: 'FinanceService + AdmissionsService', value: d.overdueFees, formattedValue: this.formatCurrencyInr(d.overdueFees) };
      }
      case 'finance.refunds': {
        const d = await getFinance();
        return { ...base, available: true, dataSourceStatus: 'REAL', dataSource: 'FinanceService + AdmissionsService', value: d.refunds, formattedValue: this.formatCurrencyInr(d.refunds) };
      }
      case 'finance.collection_trend': {
        const d = await getFinance();
        return { ...base, available: true, dataSourceStatus: 'REAL', dataSource: 'FinanceService + AdmissionsService', value: d.totalCollection, formattedValue: this.formatCurrencyInr(d.totalCollection), series: d.collectionTrend };
      }
      case 'finance.pending_analysis': {
        const d = await getFinance();
        return { ...base, available: true, dataSourceStatus: 'REAL', dataSource: 'FinanceService + AdmissionsService', value: d.pendingFees, formattedValue: this.formatCurrencyInr(d.pendingFees), series: d.pendingAnalysis };
      }

      case 'documents.total': {
        const d = await getDocuments();
        return { ...base, available: true, dataSourceStatus: 'REAL', dataSource: 'DocumentsService', value: d.total, formattedValue: this.formatWidgetValue(d.total, 'number') };
      }
      case 'documents.uploaded': {
        const d = await getDocuments();
        return { ...base, available: true, dataSourceStatus: 'REAL', dataSource: 'DocumentsService', value: d.uploaded, formattedValue: this.formatWidgetValue(d.uploaded, 'number') };
      }
      case 'documents.pending_verification': {
        const d = await getDocuments();
        return { ...base, available: true, dataSourceStatus: 'REAL', dataSource: 'DocumentsService', value: d.pendingVerification, formattedValue: this.formatWidgetValue(d.pendingVerification, 'number') };
      }
      case 'documents.verified': {
        const d = await getDocuments();
        return { ...base, available: true, dataSourceStatus: 'REAL', dataSource: 'DocumentsService', value: d.verified, formattedValue: this.formatWidgetValue(d.verified, 'number') };
      }
      case 'documents.rejected': {
        const d = await getDocuments();
        return { ...base, available: true, dataSourceStatus: 'REAL', dataSource: 'DocumentsService', value: d.rejected, formattedValue: this.formatWidgetValue(d.rejected, 'number') };
      }
      case 'documents.verification_status': {
        const d = await getDocuments();
        return { ...base, available: true, dataSourceStatus: 'REAL', dataSource: 'DocumentsService', value: d.verified, series: d.verificationStatus };
      }

      case 'whatsapp.messages_sent': {
        const d = await getWhatsApp();
        return { ...base, available: true, dataSourceStatus: 'REAL', dataSource: 'postgres.whatsapp_messages + broadcast_recipients', value: d.messagesSent, formattedValue: this.formatWidgetValue(d.messagesSent, 'number') };
      }
      case 'whatsapp.messages_received': {
        const d = await getWhatsApp();
        return { ...base, available: true, dataSourceStatus: 'REAL', dataSource: 'postgres.whatsapp_messages', value: d.messagesReceived, formattedValue: this.formatWidgetValue(d.messagesReceived, 'number') };
      }
      case 'whatsapp.pending_conversations': {
        const d = await getWhatsApp();
        return { ...base, available: true, dataSourceStatus: 'REAL', dataSource: 'postgres.whatsapp_messages / WhatsAppService.getChats', value: d.pendingConversations, formattedValue: this.formatWidgetValue(d.pendingConversations, 'number') };
      }
      case 'whatsapp.failed_messages': {
        const d = await getWhatsApp();
        return { ...base, available: true, dataSourceStatus: 'REAL', dataSource: 'postgres.broadcast_recipients', value: d.failedMessages, formattedValue: this.formatWidgetValue(d.failedMessages, 'number') };
      }
      case 'whatsapp.message_stats': {
        const d = await getWhatsApp();
        return { ...base, available: true, dataSourceStatus: 'REAL', dataSource: 'postgres.whatsapp_messages + broadcast_recipients', value: d.messagesSent + d.messagesReceived, series: d.messageStats };
      }

      case 'meetings.today':
        return {
          ...base,
          available: false,
          dataSourceStatus: 'UNAVAILABLE',
          dataSource: 'none (meetings.module.ts has no repository)',
          reason: 'Meetings data source is not yet implemented on the backend.',
          value: null,
        };

      case 'tasks.pending':
        return {
          ...base,
          available: false,
          dataSourceStatus: 'UNAVAILABLE',
          dataSource: 'none (no tasks repository or database table)',
          reason: 'Tasks & Calendar data source is not yet implemented on the backend.',
          value: null,
        };

      case 'dashboard.recent_activities': {
        const act = await this.getAuthorizedActivitiesInternal(
          scope,
          window,
          shared.allowedActivityModules,
          10,
        );
        return {
          ...base,
          available: true,
          dataSourceStatus: 'REAL',
          dataSource: 'Aggregated authorized module streams',
          value: act.length,
          meta: { itemsCount: act.length, items: act },
        };
      }

      case 'dashboard.pending_tasks': {
        const tasksRes =
          shared.tasksData || (await this.getTasks(scope.user, shared.query || {}, shared.effective));
        const items = tasksRes?.items || [];
        return {
          ...base,
          available: true,
          dataSourceStatus: 'REAL',
          dataSource: 'Aggregated authorized action task queues',
          value: items.length,
          meta: {
            itemsCount: items.length,
            items,
            unavailableCategories: tasksRes?.unavailableCategories || [],
          },
        };
      }

      case 'dashboard.quick_actions': {
        const qa = shared.quickActions || [];
        return {
          ...base,
          available: true,
          dataSourceStatus: 'REAL',
          dataSource: 'EffectivePermissionsService + SubscriptionEntitlement',
          value: qa.length,
          meta: { quickActions: qa },
        };
      }

      default:
        return {
          ...base,
          available: false,
          dataSourceStatus: 'UNAVAILABLE',
          dataSource: 'unknown',
          reason: `Unsupported widget key '${widget.key}'.`,
          value: null,
        };
    }
  }

  /**
   * GET /api/v1/dashboard/summary
   * Computes authorized KPIs, charts, quick actions, and unavailable source notices for DYNAMIC users.
   */
  async getSummary(
    user: any,
    query: DashboardDateQueryDto = {},
    preResolvedEffective?: EffectivePermissionResult,
  ) {
    const effective =
      preResolvedEffective || (await this.effectivePermissionsService.resolveForUser(user));
    const scope = await this.resolveValidatedScope(user, effective, query);
    const config: DashboardConfigPayload =
      await this.dashboardConfigService.getDashboardConfig(user, effective);

    const effectivePreset = query.dateRange || config.defaultDateRange || 'this_month';
    const window = resolveDashboardDateWindow({
      dateRange: effectivePreset,
      startDate: query.startDate,
      endDate: query.endDate,
      timezone: scope.timezone,
    });

    if (!config.hasAnyModuleAccess) {
      return {
        dashboardType: config.dashboardType as ResolvedDashboardType,
        hasAnyModuleAccess: false,
        emptyState: config.emptyState,
        dateWindow: {
          preset: window.preset,
          timezone: window.timezone,
          startDate: window.startDateKey,
          endDate: window.endDateKey,
          todayDate: window.todayDateKey,
        },
        scope: {
          scopeType: scope.scopeType,
          branchId: scope.effectiveBranchId,
          branchName: scope.effectiveBranchName,
          assignedRole: scope.assignedRole,
        },
        authorizedModules: [],
        kpis: [],
        charts: [],
        widgetsByKey: {},
        quickActions: [],
      };
    }

    const cacheKey = [
      'summary',
      this.scopeKey(scope),
      `${window.preset}:${window.startDateKey}:${window.endDateKey}`,
      config.authorizedModules.join(','),
      config.quickActions.map((q) => q.key).join(','),
    ].join('|');

    return this.getCached(
      cacheKey,
      scope.organizationId,
      [...config.authorizedModules, 'dashboard'],
      async () => {
        const shared: Record<string, any> = { quickActions: config.quickActions };
        const dataWidgets = config.widgets.filter(
          (w) => w.type === 'kpi' || w.type === 'chart',
        );

        const evaluated = await Promise.all(
          dataWidgets.map((w) => this.evaluateSingleWidgetPayload(w, scope, window, shared)),
        );

        const widgetsByKey: Record<string, DashboardWidgetDataResult> = {};
        const kpis: DashboardWidgetDataResult[] = [];
        const charts: DashboardWidgetDataResult[] = [];

        for (const item of evaluated) {
          widgetsByKey[item.key] = item;
          if (item.type === 'kpi') kpis.push(item);
          if (item.type === 'chart') charts.push(item);
        }

        return {
          dashboardType: config.dashboardType,
          hasAnyModuleAccess: config.hasAnyModuleAccess,
          emptyState: config.emptyState,
          dateWindow: {
            preset: window.preset,
            timezone: window.timezone,
            startDate: window.startDateKey,
            endDate: window.endDateKey,
            todayDate: window.todayDateKey,
          },
          scope: {
            scopeType: scope.scopeType,
            branchId: scope.effectiveBranchId,
            branchName: scope.effectiveBranchName,
            assignedRole: scope.assignedRole,
          },
          authorizedModules: config.authorizedModules,
          kpis,
          charts,
          widgetsByKey,
          quickActions: config.quickActions,
        };
      },
    );
  }

  /**
   * GET /api/v1/dashboard/widgets/:widgetKey
   * Strictly checks widget existence, subscription entitlement, and required permission before
   * computing and caching just that single widget.
   */
  async getWidgetData(
    user: any,
    widgetKey: string,
    query: DashboardDateQueryDto = {},
    preResolvedEffective?: EffectivePermissionResult,
  ) {
    const { widget, effective } = await this.dashboardConfigService.assertAndResolveWidget(
      user,
      widgetKey,
      preResolvedEffective,
    );
    const scope = await this.resolveValidatedScope(user, effective, query);
    const window = resolveDashboardDateWindow({
      dateRange: query.dateRange || 'this_month',
      startDate: query.startDate,
      endDate: query.endDate,
      timezone: scope.timezone,
    });

    const inactiveSet = new Set(effective.inactiveCatalogKeys || []);
    const authorizedQuickActions = DASHBOARD_QUICK_ACTIONS.filter(
      (qa) =>
        this.effectivePermissionsService.isModuleEnabledInSubscription(
          effective.subscription,
          qa.module,
        ) &&
        this.effectivePermissionsService.hasPermission(
          effective.grantedSet,
          qa.requiredPermission,
          inactiveSet,
        ),
    );
    const allowedActivityModules = new Set<CanonicalModuleId>(
      DASHBOARD_ACTIVITY_SOURCES.filter(
        (src) =>
          this.effectivePermissionsService.isModuleEnabledInSubscription(
            effective.subscription,
            src.module,
          ) &&
          this.effectivePermissionsService.hasPermission(
            effective.grantedSet,
            src.requiredPermission,
            inactiveSet,
          ),
      ).map((src) => src.module),
    );

    const cacheKey = [
      'widget',
      widgetKey,
      this.scopeKey(scope),
      widget.supportedDateFilters
        ? `${window.preset}:${window.startDateKey}:${window.endDateKey}`
        : `today:${window.todayDateKey}`,
    ].join('|');

    const data = await this.getCached(
      cacheKey,
      scope.organizationId,
      [widget.module],
      async () =>
        this.evaluateSingleWidgetPayload(widget, scope, window, {
          quickActions: authorizedQuickActions,
          allowedActivityModules,
          effective,
          query,
        }),
    );

    return {
      widget: data,
      dateWindow: {
        preset: window.preset,
        timezone: window.timezone,
        startDate: window.startDateKey,
        endDate: window.endDateKey,
        todayDate: window.todayDateKey,
      },
      scope: {
        scopeType: scope.scopeType,
        branchId: scope.effectiveBranchId,
        branchName: scope.effectiveBranchName,
        assignedRole: scope.assignedRole,
      },
    };
  }

  private async getAuthorizedActivitiesInternal(
    scope: ResolvedDashboardDataScope,
    window: ResolvedDateWindow,
    allowedModules?: Set<CanonicalModuleId>,
    limit = 15,
  ): Promise<DashboardActivityItem[]> {
    const activities: DashboardActivityItem[] = [];
    const hasMod = (mod: CanonicalModuleId) => !allowedModules || allowedModules.has(mod);

    if (hasMod('followups') && (this.prisma as any)?.leadFollowup?.findMany) {
      const flpRows = await (this.prisma as any).leadFollowup
        .findMany({
          where: {
            ...this.buildScopedFollowupWhere(scope),
            updatedAt: { gte: window.start, lte: window.end },
          },
          include: {
            lead: { select: { id: true, leadNumber: true, firstName: true, lastName: true, leadSource: true } },
            branch: { select: { branchName: true } },
            assignedUser: { select: { firstName: true, lastName: true } },
          },
          orderBy: { updatedAt: 'desc' },
          take: limit,
        })
        .catch(() => []);
      for (const f of flpRows || []) {
        const sName = f.lead ? `${f.lead.firstName || ''} ${f.lead.lastName || ''}`.trim() : 'Student';
        const actor = f.assignedUser ? `${f.assignedUser.firstName || ''} ${f.assignedUser.lastName || ''}`.trim() : undefined;
        activities.push({
          id: `act-flp-${f.id}`,
          module: 'followups',
          type: String(f.status).toUpperCase() === 'COMPLETED' ? 'followup.completed' : 'followup.scheduled',
          title:
            String(f.status).toUpperCase() === 'COMPLETED'
              ? `Follow-up completed for ${sName}`
              : `Follow-up ${String(f.status).toLowerCase()} for ${sName}`,
          description: `${f.lead?.leadNumber || f.followupCode || ''} • ${f.followupType}`,
          timestamp: new Date(f.completedAt || f.updatedAt || f.createdAt).toISOString(),
          branch: f.branch?.branchName || 'Main Branch',
          actor,
          targetView: 'followups',
          entityId: f.id,
        });
      }
    }

    if (hasMod('counseling') && (this.prisma as any)?.counselingSession?.findMany) {
      const cnsRows = await (this.prisma as any).counselingSession
        .findMany({
          where: {
            ...this.buildScopedCounselingWhere(scope),
            updatedAt: { gte: window.start, lte: window.end },
          },
          include: {
            lead: { select: { id: true, leadNumber: true, firstName: true, lastName: true } },
            branch: { select: { branchName: true } },
            counselor: { select: { firstName: true, lastName: true } },
          },
          orderBy: { updatedAt: 'desc' },
          take: limit,
        })
        .catch(() => []);
      for (const c of cnsRows || []) {
        const sName = c.lead ? `${c.lead.firstName || ''} ${c.lead.lastName || ''}`.trim() : 'Student';
        const actor = c.counselor ? `${c.counselor.firstName || ''} ${c.counselor.lastName || ''}`.trim() : undefined;
        activities.push({
          id: `act-cns-${c.id}`,
          module: 'counseling',
          type: String(c.status).toUpperCase() === 'COMPLETED' ? 'counseling.completed' : 'counseling.scheduled',
          title:
            String(c.status).toUpperCase() === 'COMPLETED'
              ? `Counseling completed for ${sName}`
              : `Counseling ${String(c.status).toLowerCase()} for ${sName}`,
          description: `${c.lead?.leadNumber || c.counselingCode || ''} • ${c.mode}`,
          timestamp: new Date(c.completedAt || c.updatedAt || c.createdAt).toISOString(),
          branch: c.branch?.branchName || 'Main Branch',
          actor,
          targetView: 'counseling',
          entityId: c.id,
        });
      }
    }

    if (hasMod('leads')) {
      const leads = await this.getScopedLeadsDataset(scope);
      for (const l of leads.slice(0, 40)) {
        const refDate = l.updatedAt || l.createdAt;
        if (refDate && !isDateWithinWindow(refDate, window.start, window.end)) continue;

        activities.push({
          id: `act-lead-${l.id}`,
          module: 'leads',
          type: 'lead.created',
          title: `Lead ${l.studentName} (${l.status})`,
          description: `${l.leadNumber} • Source: ${l.leadSource}`,
          timestamp: (l.createdAt || new Date()).toISOString(),
          branch: l.branchName,
          actor: l.assignedTo !== 'Unassigned' ? l.assignedTo : undefined,
          targetView: 'leads',
          entityId: l.id,
        });
      }
    }

    if (hasMod('admissions')) {
      const adms = await this.getScopedAdmissions(scope);
      for (const adm of adms.slice(0, 20)) {
        const dt = parseFlexibleRecordDate(adm.approvedAt || adm.admissionDate, scope.timezone);
        if (dt && !isDateWithinWindow(dt, window.start, window.end)) continue;
        activities.push({
          id: `act-adm-${adm.id}`,
          module: 'admissions',
          type: 'admission.created',
          title: `Admission ${adm.status}: ${adm.studentName}`,
          description: `${adm.admissionNo} • ${adm.course || 'Program'}`,
          timestamp: (dt || new Date()).toISOString(),
          branch: adm.branch || 'Main Branch',
          actor: adm.approvedBy || adm.assignedCounselor || undefined,
          targetView: 'admissions',
          entityId: adm.id,
        });
      }
    }

    if (hasMod('students')) {
      const students = (await this.studentsService.getStudents()).filter((s: any) =>
        this.isRecordOwnedByOrgAndBranch(scope, s.organizationId, s.branch),
      );
      for (const st of students.slice(0, 15)) {
        const dt = parseFlexibleRecordDate(st.joiningDate, scope.timezone);
        if (dt && !isDateWithinWindow(dt, window.start, window.end)) continue;
        activities.push({
          id: `act-std-${st.id}`,
          module: 'students',
          type: 'student.enrolled',
          title: `Student enrolled: ${st.name}`,
          description: `${st.studentId} • ${st.course || 'Program'}`,
          timestamp: (dt || new Date()).toISOString(),
          branch: st.branch || 'Main Branch',
          targetView: 'students',
          entityId: st.id,
        });
      }
    }

    if (hasMod('finance')) {
      const finRecords = await this.getReconciledFinanceRecords(scope);
      for (const p of finRecords.slice(0, 20)) {
        for (const r of (p.receipts || []).slice(0, 2)) {
          const dt = parseFlexibleRecordDate(r.receiptDate || r.date || p.paymentDate, scope.timezone);
          if (dt && !isDateWithinWindow(dt, window.start, window.end)) continue;
          const amt = Number(r.amount || 0);
          activities.push({
            id: `act-fin-${p.id}-${r.id || r.receiptNo}`,
            module: 'finance',
            type: amt < 0 ? 'payment.refunded' : 'payment.collected',
            title:
              amt < 0
                ? `Refund ${this.formatCurrencyInr(Math.abs(amt))} (${p.studentName})`
                : `Collected ${this.formatCurrencyInr(amt)} from ${p.studentName}`,
            description: `Receipt ${r.receiptNo || p.receiptNo} • ${p.admissionNo || ''}`.trim(),
            timestamp: (dt || new Date()).toISOString(),
            branch: p.branch || 'Main Branch',
            actor: r.collectedBy || undefined,
            targetView: 'finance',
            entityId: p.id,
          });
        }
      }
    }

    if (hasMod('documents')) {
      const docRes = await this.documentsService.getAllDocuments({});
      const docs = (docRes?.items || [])
        .filter((d: any) => this.isRecordOwnedByOrgAndBranch(scope, d.organizationId, d.branch))
        .filter((d: any) => d.uploadStatus === 'Uploaded' || d.verificationStatus === 'Verified');
      for (const d of docs.slice(0, 15)) {
        const dt = parseFlexibleRecordDate(d.verifiedAt || d.uploadedAt, scope.timezone);
        if (dt && !isDateWithinWindow(dt, window.start, window.end)) continue;
        activities.push({
          id: `act-doc-${d.id}`,
          module: 'documents',
          type: 'document.verified',
          title: `Document ${d.verificationStatus}: ${d.documentName}`,
          description: `${d.studentName} (${d.admissionNo})`,
          timestamp: (dt || new Date()).toISOString(),
          branch: d.branch || 'Main Branch',
          actor: d.verifiedBy || undefined,
          targetView: 'documents',
          entityId: d.id,
        });
      }
    }

    if (hasMod('whatsapp') && (this.prisma as any)?.whatsAppMessage?.findMany) {
      const branchWhere: any =
        scope.effectiveBranchIds.length > 0
          ? { branchId: { in: scope.effectiveBranchIds } }
          : scope.organizationId
            ? { branch: { organizationId: scope.organizationId, deletedAt: null } }
            : {};
      const msgs = await (this.prisma as any).whatsAppMessage
        .findMany({
          where: {
            ...branchWhere,
            timestamp: { gte: window.start, lte: window.end },
          },
          select: {
            id: true,
            leadPhone: true,
            sender: true,
            timestamp: true,
            branch: { select: { branchName: true } },
          },
          orderBy: { timestamp: 'desc' },
          take: limit,
        })
        .catch(() => []);
      for (const m of msgs || []) {
        activities.push({
          id: `act-wa-${m.id}`,
          module: 'whatsapp',
          type: 'whatsapp.message',
          title:
            m.sender === 'LEAD'
              ? `Inbound WhatsApp inquiry (${m.leadPhone})`
              : `Outbound WhatsApp sent (${m.leadPhone})`,
          description: `Channel: WhatsApp Business`,
          timestamp: new Date(m.timestamp).toISOString(),
          branch: m.branch?.branchName || scope.effectiveBranchName || 'Branch',
          targetView: 'whatsapp',
          entityId: m.id,
        });
      }
    }

    activities.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    return activities.slice(0, limit);
  }

  /**
   * GET /api/v1/dashboard/activities
   * Combines strictly authorized module activity streams within org, branch, assigned, and date scope.
   */
  async getActivities(
    user: any,
    query: DashboardFeedQueryDto = {},
    preResolvedEffective?: EffectivePermissionResult,
  ) {
    const effective =
      preResolvedEffective || (await this.effectivePermissionsService.resolveForUser(user));
    const scope = await this.resolveValidatedScope(user, effective, query);
    const config = await this.dashboardConfigService.getDashboardConfig(user, effective);
    const window = resolveDashboardDateWindow({
      dateRange: query.dateRange || config.defaultDateRange || 'this_month',
      startDate: query.startDate,
      endDate: query.endDate,
      timezone: scope.timezone,
    });
    const limit = Math.min(Math.max(Number(query.limit) || 15, 1), 50);

    if (!config.hasAnyModuleAccess || config.authorizedActivitySources.length === 0) {
      return {
        items: [],
        authorizedSources: [],
        dateWindow: {
          preset: window.preset,
          timezone: window.timezone,
          startDate: window.startDateKey,
          endDate: window.endDateKey,
        },
      };
    }

    const allowedModules = new Set(config.authorizedActivitySources.map((s) => s.module));
    const cacheKey = [
      'activities',
      this.scopeKey(scope),
      `${window.preset}:${window.startDateKey}:${window.endDateKey}`,
      limit,
      Array.from(allowedModules).sort().join(','),
    ].join('|');

    const items = await this.getCached(
      cacheKey,
      scope.organizationId,
      Array.from(allowedModules),
      () => this.getAuthorizedActivitiesInternal(scope, window, allowedModules, limit),
    );

    return {
      items,
      authorizedSources: config.authorizedActivitySources,
      dateWindow: {
        preset: window.preset,
        timezone: window.timezone,
        startDate: window.startDateKey,
        endDate: window.endDateKey,
      },
    };
  }

  /**
   * GET /api/v1/dashboard/tasks
   * Returns pending actionable tasks strictly filtered by module + action permissions,
   * org/branch/assigned scope, and real backend availability.
   */
  async getTasks(
    user: any,
    query: DashboardFeedQueryDto = {},
    preResolvedEffective?: EffectivePermissionResult,
  ) {
    const effective =
      preResolvedEffective || (await this.effectivePermissionsService.resolveForUser(user));
    const scope = await this.resolveValidatedScope(user, effective, query);
    const config = await this.dashboardConfigService.getDashboardConfig(user, effective);
    const window = resolveDashboardDateWindow({
      dateRange: 'today',
      timezone: scope.timezone,
    });
    const limit = Math.min(Math.max(Number(query.limit) || 20, 1), 50);

    if (!config.hasAnyModuleAccess || config.authorizedTaskCategories.length === 0) {
      return {
        items: [],
        authorizedCategories: [],
        unavailableCategories: [],
      };
    }

    const allowedCategoryKeys = new Set(config.authorizedTaskCategories.map((t) => t.key));
    const involvedModules = Array.from(
      new Set(config.authorizedTaskCategories.map((t) => t.module)),
    );

    const cacheKey = [
      'tasks',
      this.scopeKey(scope),
      window.todayDateKey,
      limit,
      Array.from(allowedCategoryKeys).sort().join(','),
    ].join('|');

    return this.getCached(cacheKey, scope.organizationId, involvedModules, async () => {
      const items: DashboardTaskItem[] = [];
      const unavailableCategories: Array<{ key: string; label: string; status: 'UNAVAILABLE'; reason: string }> = [];

      if (
        allowedCategoryKeys.has('followups.due_today') ||
        allowedCategoryKeys.has('followups.overdue')
      ) {
        const flpDelegate = (this.prisma as any)?.leadFollowup;
        if (flpDelegate && typeof flpDelegate.findMany === 'function') {
          const dbFollowups = await flpDelegate
            .findMany({
              where: {
                ...this.buildScopedFollowupWhere(scope),
                status: { in: ['PENDING', 'RESCHEDULED'] },
              },
              include: {
                lead: { select: { leadNumber: true, firstName: true, lastName: true, leadSource: true } },
                branch: { select: { branchName: true } },
              },
              orderBy: { scheduledAt: 'asc' },
            })
            .catch(() => []);

          for (const f of dbFollowups || []) {
            const sched = f.scheduledAt ? new Date(f.scheduledAt) : null;
            if (!sched) continue;
            const sName = f.lead ? `${f.lead.firstName || ''} ${f.lead.lastName || ''}`.trim() : 'Student';
            if (allowedCategoryKeys.has('followups.overdue') && sched.getTime() < window.todayStart.getTime()) {
              items.push({
                id: `task-flp-od-${f.id}`,
                category: 'followups.overdue',
                module: 'followups',
                title: `Overdue follow-up: ${sName}`,
                subtitle: `${f.lead?.leadNumber || f.followupCode || ''} • Due ${formatDateKey(sched, scope.timezone)}`,
                priority: 'high',
                dueDate: formatDateKey(sched, scope.timezone),
                status: 'Overdue',
                branch: f.branch?.branchName || 'Main Branch',
                targetView: 'followups',
                entityId: f.id,
              });
            } else if (
              allowedCategoryKeys.has('followups.due_today') &&
              isDateWithinWindow(sched, window.todayStart, window.todayEnd)
            ) {
              items.push({
                id: `task-flp-today-${f.id}`,
                category: 'followups.due_today',
                module: 'followups',
                title: `Follow-up due today: ${sName}`,
                subtitle: `${f.lead?.leadNumber || f.followupCode || ''} • ${f.lead?.leadSource || ''}`,
                priority: 'medium',
                dueDate: formatDateKey(sched, scope.timezone),
                status: 'Due Today',
                branch: f.branch?.branchName || 'Main Branch',
                targetView: 'followups',
                entityId: f.id,
              });
            }
          }
        }
      }

      if (allowedCategoryKeys.has('counseling.upcoming')) {
        const cnsDelegate = (this.prisma as any)?.counselingSession;
        if (cnsDelegate && typeof cnsDelegate.findMany === 'function') {
          const dbSessions = await cnsDelegate
            .findMany({
              where: {
                ...this.buildScopedCounselingWhere(scope),
                status: { in: ['SCHEDULED', 'IN_PROGRESS', 'RESCHEDULED'] },
              },
              include: {
                lead: { select: { leadNumber: true, firstName: true, lastName: true } },
                branch: { select: { branchName: true } },
                counselor: { select: { firstName: true, lastName: true } },
              },
              orderBy: { scheduledAt: 'asc' },
            })
            .catch(() => []);

          for (const c of dbSessions || []) {
            const sName = c.lead ? `${c.lead.firstName || ''} ${c.lead.lastName || ''}`.trim() : 'Student';
            const cName = c.counselor ? `${c.counselor.firstName || ''} ${c.counselor.lastName || ''}`.trim() : 'Unassigned';
            const sched = c.scheduledAt ? new Date(c.scheduledAt) : null;
            items.push({
              id: `task-cns-${c.id}`,
              category: 'counseling.upcoming',
              module: 'counseling',
              title: `Counseling session: ${sName}`,
              subtitle: `${c.lead?.leadNumber || c.counselingCode || ''} • Counselor: ${cName}`,
              priority: 'medium',
              dueDate: sched ? formatDateKey(sched, scope.timezone) : undefined,
              status: 'Scheduled',
              branch: c.branch?.branchName || 'Main Branch',
              targetView: 'counseling',
              entityId: c.id,
            });
          }
        }
      }

      if (allowedCategoryKeys.has('admissions.pending_approval')) {
        const adms = await this.getScopedAdmissions(scope);
        for (const adm of adms) {
          const st = (adm.status || '').toLowerCase();
          if (['approved', 'completed', 'cancelled', 'rejected'].includes(st)) continue;
          items.push({
            id: `task-adm-${adm.id}`,
            category: 'admissions.pending_approval',
            module: 'admissions',
            title: `Approve admission: ${adm.studentName}`,
            subtitle: `${adm.admissionNo} • ${adm.course || 'Program'}`,
            priority: 'high',
            dueDate: adm.admissionDate,
            status: adm.status || 'New',
            branch: adm.branch,
            targetView: 'admissions',
            entityId: adm.id,
          });
        }
      }

      if (allowedCategoryKeys.has('finance.pending_collection')) {
        const fin = await this.getReconciledFinanceRecords(scope);
        for (const rec of fin) {
          if (rec.cancelled) continue;
          const pending = Number(rec.pendingAmount || 0);
          if (pending <= 0) continue;
          items.push({
            id: `task-fin-${rec.id}`,
            category: 'finance.pending_collection',
            module: 'finance',
            title: `Collect pending fee: ${rec.studentName}`,
            subtitle: `${rec.admissionNo} • Balance ${this.formatCurrencyInr(pending)}`,
            priority: 'high',
            status: rec.paymentStatus || 'Pending',
            branch: rec.branch,
            targetView: 'finance',
            entityId: rec.id,
          });
        }
      }

      if (allowedCategoryKeys.has('documents.pending_verification')) {
        const docRes = await this.documentsService.getAllDocuments({});
        const pendingDocs = (docRes?.items || []).filter(
          (d: any) =>
            this.isRecordOwnedByOrgAndBranch(scope, d.organizationId, d.branch) &&
            d.uploadStatus === 'Uploaded' &&
            d.verificationStatus === 'Pending',
        );
        for (const d of pendingDocs) {
          items.push({
            id: `task-doc-${d.id}`,
            category: 'documents.pending_verification',
            module: 'documents',
            title: `Verify ${d.documentName}: ${d.studentName}`,
            subtitle: `${d.admissionNo} • Uploaded ${d.fileName || ''}`.trim(),
            priority: 'medium',
            dueDate: d.uploadedAt,
            status: 'Pending Verification',
            branch: d.branch,
            targetView: 'documents',
            entityId: d.id,
          });
        }
      }

      if (allowedCategoryKeys.has('whatsapp.unread_conversations') && this.whatsAppService?.getChats) {
        for (const bId of scope.effectiveBranchIds) {
          const chats = await this.whatsAppService.getChats(bId).catch(() => []);
          for (const chat of (Array.isArray(chats) ? chats : []).filter(
            (c: any) => Number(c.unreadCount || 0) > 0,
          )) {
            items.push({
              id: `task-wa-${bId}-${chat.leadPhone}`,
              category: 'whatsapp.unread_conversations',
              module: 'whatsapp',
              title: `Reply to ${chat.leadName || chat.leadPhone}`,
              subtitle: `${chat.unreadCount} unread inbound message(s)`,
              priority: 'medium',
              dueDate: chat.timestamp ? new Date(chat.timestamp).toISOString() : undefined,
              status: 'Unread',
              targetView: 'whatsapp',
            });
          }
        }
      }

      if (allowedCategoryKeys.has('meetings.today')) {
        unavailableCategories.push({
          key: 'meetings.today',
          label: 'Scheduled Campus Visits Today',
          status: 'UNAVAILABLE',
          reason: 'No persistent Meetings backend repository exists yet.',
        });
      }

      if (allowedCategoryKeys.has('tasks.open')) {
        unavailableCategories.push({
          key: 'tasks.open',
          label: 'Open Calendar Tasks',
          status: 'UNAVAILABLE',
          reason: 'No persistent Tasks & Calendar backend repository exists yet.',
        });
      }

      return {
        items: items.slice(0, limit),
        authorizedCategories: config.authorizedTaskCategories,
        unavailableCategories,
      };
    });
  }
}
