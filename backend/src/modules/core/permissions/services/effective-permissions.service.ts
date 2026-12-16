import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../database/prisma.service';
import { StatusEnum } from '@prisma/client';
import {
  CANONICAL_MODULE_IDS,
  CanonicalModuleId,
  SubscriptionEntitlementResult,
  parseExplicitCanonicalEntitlements,
  resolveCanonicalModuleId,
} from '../constants/canonical-modules';

export type ActionVerb =
  | 'view'
  | 'create'
  | 'edit'
  | 'delete'
  | 'assign'
  | 'approve'
  | 'export'
  | 'print';

export type PermissionResolutionSource =
  | 'SUPER_ADMIN'
  | 'BRANCH_ADMIN'
  | 'INHERITED'
  | 'CUSTOM_ALLOWED'
  | 'CUSTOM_DENIED'
  | 'NOT_GRANTED'
  | 'INACTIVE'
  | 'SUBSCRIPTION_RESTRICTED';

export interface CatalogPermissionItem {
  id: string;
  moduleId: string;
  moduleName: string;
  moduleKey: string;
  moduleStatus: StatusEnum;
  name: string;
  actionKey: string;
  description: string | null;
  isDefault: boolean;
  status: StatusEnum;
  verb: ActionVerb | null;
}

export interface EffectivePermissionEntry {
  id: string;
  moduleId: string;
  moduleName: string;
  moduleKey: string;
  name: string;
  actionKey: string;
  description: string | null;
  isDefault: boolean;
  allowed: boolean;
  templateAllowed: boolean;
  source: PermissionResolutionSource;
  verb: ActionVerb | null;
}

export interface EffectivePermissionResult {
  userId: string;
  isSuperAdmin: boolean;
  isPlatformOwner: boolean;
  isBranchAdmin: boolean;
  permissions: string[];
  sidebar: string[];
  dashboard: string[];
  moduleAccess: Record<string, boolean>;
  entries: EffectivePermissionEntry[];
  activeCatalogKeys: string[];
  inactiveCatalogKeys: string[];
  grantedSet: Set<string>;
  subscription: SubscriptionEntitlementResult;
}

type TriState = 'GRANTED' | 'DENIED' | 'UNSET';

const SIDEBAR_AND_META_BY_MODULE_KEY: Record<
  string,
  { permPrefix: string; sidebarKey: string; isDashboard?: boolean }
> = {
  dashboard: { permPrefix: 'dashboard', sidebarKey: 'dashboard', isDashboard: true },
  whatsapp: { permPrefix: 'whatsapp', sidebarKey: 'whatsapp' },
  communication: { permPrefix: 'communication', sidebarKey: 'whatsapp' },
  leads: { permPrefix: 'leads', sidebarKey: 'leads' },
  'follow-ups': { permPrefix: 'followups', sidebarKey: 'followups' },
  counseling: { permPrefix: 'counseling', sidebarKey: 'counseling' },
  meetings: { permPrefix: 'meetings', sidebarKey: 'meetings' },
  admissions: { permPrefix: 'admissions', sidebarKey: 'admissions' },
  students: { permPrefix: 'students', sidebarKey: 'students' },
  finance: { permPrefix: 'finance', sidebarKey: 'finance' },
  documents: { permPrefix: 'documents', sidebarKey: 'documents' },
  'tasks & calendar': { permPrefix: 'tasks', sidebarKey: 'tasks-calendar' },
  reports: { permPrefix: 'reports', sidebarKey: 'reports' },
  'user management': { permPrefix: 'users', sidebarKey: 'users' },
  'roles & permissions': { permPrefix: 'roles', sidebarKey: 'roles' },
  masters: { permPrefix: 'masters', sidebarKey: 'masters' },
  branches: { permPrefix: 'branches', sidebarKey: 'branches' },
  'branch settings': { permPrefix: 'settings', sidebarKey: 'branch-settings' },
  integrations: { permPrefix: 'integrations', sidebarKey: 'integrations' },
  workflow: { permPrefix: 'workflow', sidebarKey: 'workflow' },
  audit: { permPrefix: 'audit', sidebarKey: 'audit' },
};

const ACTION_KEY_SYNONYMS: Record<string, string[]> = {
  'dashboard.view': ['dashboard.view', 'dashboard.analytics.view'],
  'lead.view': ['leads.view'],
  'leads.view': ['leads.view', 'lead.view'],
  'lead.create': ['leads.create'],
  'leads.create': ['leads.create', 'lead.create'],
  'lead.edit': ['leads.edit'],
  'leads.edit': ['leads.edit', 'lead.edit'],
  'lead.delete': ['leads.delete'],
  'leads.delete': ['leads.delete', 'lead.delete'],
  'lead.assign': ['leads.assign'],
  'leads.assign': ['leads.assign', 'lead.assign'],
  'lead.transfer': ['leads.transfer'],
  'leads.transfer': ['leads.transfer', 'lead.transfer'],
  'lead.import': ['leads.import'],
  'leads.import': ['leads.import', 'lead.import'],
  'lead.export': ['leads.export'],
  'leads.export': ['leads.export', 'lead.export'],
  'followup.view': ['followups.view'],
  'followups.view': ['followups.view', 'followup.view'],
  'followup.create': ['followups.create'],
  'followups.create': ['followups.create', 'followup.create'],
  'followup.edit': ['followups.edit'],
  'followups.edit': ['followups.edit', 'followup.edit'],
  'followup.delete': ['followups.delete'],
  'followups.delete': ['followups.delete', 'followup.delete'],
  'admission.view': ['admissions.view'],
  'admissions.view': ['admissions.view', 'admission.view'],
  'admission.create': ['admissions.create'],
  'admissions.create': ['admissions.create', 'admission.create'],
  'admission.edit': ['admissions.edit'],
  'admissions.edit': ['admissions.edit', 'admission.edit'],
  'admission.approve': ['admissions.approve'],
  'admissions.approve': ['admissions.approve', 'admission.approve'],
  'admission.cancel': ['admissions.cancel'],
  'admissions.cancel': ['admissions.cancel', 'admission.cancel'],
  'admission.delete': ['admissions.delete', 'admissions.cancel'],
  'admission.export': ['admissions.export'],
  'admission.print': ['admissions.print_form'],
  'admissions.print': ['admissions.print_form'],
  'student.view': ['students.view'],
  'students.view': ['students.view', 'student.view'],
  'student.create': ['students.create'],
  'students.create': ['students.create', 'student.create'],
  'student.edit': ['students.edit'],
  'students.edit': ['students.edit', 'student.edit'],
  'student.delete': ['students.delete'],
  'students.delete': ['students.delete', 'student.delete'],
  'student.export': ['students.export'],
  'students.export': ['students.export', 'student.export'],
  'student.print': ['students.print_id_card'],
  'finance.collect': ['finance.collect_fee', 'finance.collect'],
  'finance.collect_fee': ['finance.collect_fee', 'finance.collect'],
  'finance.edit': ['finance.edit_payment', 'finance.edit'],
  'finance.edit_payment': ['finance.edit_payment', 'finance.edit'],
  'finance.export': ['finance.export_reports', 'finance.export'],
  'finance.export_reports': ['finance.export_reports', 'finance.export'],
  'finance.print': ['finance.print_receipt', 'finance.print'],
  'finance.print_receipt': ['finance.print_receipt', 'finance.print'],
  'document.view': ['documents.view'],
  'documents.view': ['documents.view', 'document.view'],
  'document.upload': ['documents.upload', 'documents.create'],
  'documents.upload': ['documents.upload', 'documents.create', 'document.upload'],
  'documents.create': ['documents.create', 'documents.upload', 'document.upload'],
  'document.edit': ['documents.edit'],
  'documents.edit': ['documents.edit', 'document.edit'],
  'document.verify': ['documents.verify'],
  'documents.verify': ['documents.verify', 'document.verify'],
  'document.reject': ['documents.reject'],
  'documents.reject': ['documents.reject', 'document.reject'],
  'document.download': ['documents.download', 'documents.export'],
  'documents.download': ['documents.download', 'documents.export', 'document.download'],
  'document.delete': ['documents.delete'],
  'documents.delete': ['documents.delete', 'document.delete'],
  'document.export': ['documents.export'],
  'report.view': ['reports.view'],
  'reports.view': ['reports.view', 'report.view'],
  'report.export': ['reports.export_excel', 'reports.export_pdf', 'reports.export'],
  'reports.export': ['reports.export_excel', 'reports.export_pdf', 'reports.export'],
  'report.print': ['reports.print_reports'],
  'master.view': ['masters.view'],
  'master.create': ['masters.create'],
  'master.edit': ['masters.edit'],
  'master.delete': ['masters.delete'],
  'user.view': ['users.view'],
  'user.create': ['users.create'],
  'user.edit': ['users.edit'],
  'user.delete': ['users.delete'],
  'user.export': ['users.export'],
  'role.view': ['roles.view'],
  'role.create': ['roles.create'],
  'role.edit': ['roles.edit'],
  'role.delete': ['roles.delete'],
  'setting.view': ['settings.view'],
  'setting.edit': ['settings.edit'],
  'branch.view': ['branches.view'],
  'branch.create': ['branches.create'],
  'branch.edit': ['branches.edit'],
  'branch.delete': ['branches.delete'],
  'integration.view': ['integrations.view'],
  'integration.manage': ['integrations.manage'],
  'task.view': ['tasks.view'],
  'task.create': ['tasks.create'],
  'task.edit': ['tasks.edit'],
  'task.delete': ['tasks.delete'],
  'meeting.view': ['meetings.view'],
  'meeting.create': ['meetings.create'],
  'meeting.edit': ['meetings.edit'],
  'meeting.delete': ['meetings.delete'],
};

@Injectable()
export class EffectivePermissionsService {
  constructor(private readonly prisma: PrismaService) {}

  normalizeModuleKey(rawName: string): string {
    if (!rawName) return '';
    const s = rawName.toLowerCase().trim();

    if (s === 'lead-sources' || s === 'lead sources' || s === 'api-keys' || s === 'api keys') return 'integrations';
    if (s === 'audit' || s === 'audit logs' || s.includes('audit')) return 'audit';
    if (s === 'workflow' || s === 'workflow automation' || s.includes('workflow')) return 'workflow';
    if (s === 'dashboard' || s.includes('dash')) return 'dashboard';
    if (s === 'whatsapp' || s.includes('whats')) return 'whatsapp';
    if (s === 'communication' || s.includes('communicat')) return 'communication';
    if (s === 'leads' || s === 'lead' || s === 'lead management' || s.includes('lead')) return 'leads';
    if (s === 'follow-ups' || s === 'followups' || s === 'followup' || s === 'follow-up' || s.includes('follow')) return 'follow-ups';
    if (s === 'counseling' || s === 'councelling' || s === 'counsel' || s.includes('counsel')) return 'counseling';
    if (s === 'meetings' || s === 'meeting' || s.includes('meet')) return 'meetings';
    if (s === 'admissions' || s === 'admission' || s.includes('admiss')) return 'admissions';
    if (s === 'students' || s === 'student' || s.includes('student')) return 'students';
    if (s === 'finance' || s.includes('finan') || s.includes('fee') || s === 'ledger') return 'finance';
    if (s === 'documents' || s === 'document' || s.includes('doc')) return 'documents';
    if (s === 'tasks & calendar' || s === 'tasks-calendar' || s === 'tasks' || s.includes('task') || s.includes('calendar')) return 'tasks & calendar';
    if (s === 'reports' || s === 'reports & analytics' || s === 'report' || s.includes('report')) return 'reports';
    if (s === 'masters' || s === 'academic masters' || s.includes('master')) return 'masters';
    if (s === 'user management' || s === 'users' || s === 'user' || s.includes('user management') || s.includes('staff')) return 'user management';
    if (s === 'roles & permissions' || s === 'roles' || s === 'permissions' || s.includes('role') || s.includes('permission')) return 'roles & permissions';
    if (s === 'integrations' || s.includes('integration')) return 'integrations';
    if (s === 'branch management' || s === 'branches' || s === 'branch') return 'branches';
    if (s === 'organization settings' || s === 'branch settings' || s === 'branch-settings' || s === 'settings' || s.includes('setting')) return 'branch settings';
    if (s === 'help' || s.includes('help')) return 'help';
    if (s === 'notification centre' || s === 'notifications' || s === 'notification-center' || s.includes('notif')) return 'notifications';
    return s;
  }

  deriveActionVerb(actionKey: string, name?: string): ActionVerb | null {
    const key = (actionKey || '').toLowerCase();
    const actionPart = key.includes('.') ? key.split('.').slice(1).join('.') : key;
    const permName = (name || '').toLowerCase();

    // Check explicit exact verbs on the action suffix first so custom keys don't falsely match unrelated verbs
    if (actionPart === 'view' || actionPart.startsWith('view_')) return 'view';
    if (actionPart === 'create' || actionPart.startsWith('create_') || actionPart === 'add_single' || actionPart === 'bulk_add' || actionPart === 'collect_fee' || actionPart === 'collect' || actionPart === 'upload' || actionPart === 'send_message' || actionPart === 'send_template_message') return 'create';
    if (actionPart === 'edit' || actionPart.startsWith('edit_') || actionPart === 'update' || actionPart.startsWith('update_') || actionPart === 'manage_contacts' || actionPart === 'manage_settings' || actionPart === 'manage' || actionPart === 'reset_password') return 'edit';
    if (actionPart === 'delete' || actionPart.startsWith('delete_') || actionPart === 'cancel' || actionPart === 'remove') return 'delete';
    if (actionPart === 'assign' || actionPart === 'transfer') return 'assign';
    if (actionPart === 'approve' || actionPart === 'reject' || actionPart === 'verify' || actionPart === 'refund' || actionPart === 'activate' || actionPart === 'deactivate') return 'approve';
    if (actionPart === 'export' || actionPart.startsWith('export_') || actionPart.startsWith('import_') || actionPart === 'import' || actionPart === 'download') return 'export';
    if (actionPart === 'print' || actionPart.startsWith('print_') || actionPart === 'generate_number') return 'print';

    // Secondary name fallback ONLY for legacy generic names
    if (!actionPart && permName) {
      if (permName.includes('view')) return 'view';
      if (permName.includes('create') || permName.includes('add') || permName.includes('collect')) return 'create';
      if (permName.includes('edit') || permName.includes('manage') || permName.includes('reset')) return 'edit';
      if (permName.includes('delete') || permName.includes('cancel')) return 'delete';
      if (permName.includes('assign') || permName.includes('transfer')) return 'assign';
      if (permName.includes('approve') || permName.includes('refund')) return 'approve';
      if (permName.includes('export') || permName.includes('import')) return 'export';
      if (permName.includes('print') || permName.includes('generate')) return 'print';
    }

    return null;
  }

  private parseJsonInput(input: any): any {
    if (typeof input === 'string') {
      try {
        return JSON.parse(input);
      } catch {
        return null;
      }
    }
    return input;
  }

  async loadCatalog(): Promise<{
    activePerms: CatalogPermissionItem[];
    inactiveKeys: Set<string>;
  }> {
    const modules = await this.prisma.systemModule.findMany({
      where: { deletedAt: null },
      include: {
        permissions: {
          where: { deletedAt: null },
          orderBy: { createdAt: 'asc' },
        },
      },
      orderBy: { name: 'asc' },
    });

    const activePerms: CatalogPermissionItem[] = [];
    const inactiveKeys = new Set<string>();

    for (const mod of modules) {
      const moduleKey = this.normalizeModuleKey(mod.name);
      for (const perm of mod.permissions || []) {
        const keyLower = (perm.actionKey || '').toLowerCase().trim();
        if (!keyLower) continue;

        if (mod.status === StatusEnum.ACTIVE && perm.status === StatusEnum.ACTIVE) {
          activePerms.push({
            id: perm.id,
            moduleId: mod.id,
            moduleName: mod.name,
            moduleKey,
            moduleStatus: mod.status,
            name: perm.name,
            actionKey: keyLower,
            description: perm.description,
            isDefault: perm.isDefault,
            status: perm.status,
            verb: this.deriveActionVerb(keyLower, perm.name),
          });
        } else {
          inactiveKeys.add(keyLower);
        }
      }
    }

    return { activePerms, inactiveKeys };
  }

  private indexSource(source: any): {
    explicitActionStates: Map<string, boolean>;
    moduleVerbStates: Map<string, Record<string, boolean>>;
  } {
    const explicitActionStates = new Map<string, boolean>();
    const moduleVerbStates = new Map<string, Record<string, boolean>>();

    const parsed = this.parseJsonInput(source);
    if (!parsed) return { explicitActionStates, moduleVerbStates };

    if (Array.isArray(parsed)) {
      for (const item of parsed) {
        if (typeof item === 'string') {
          const clean = item.toLowerCase().trim();
          if (!clean) continue;
          if (clean.includes('.')) {
            explicitActionStates.set(clean, true);
          } else {
            const modKey = this.normalizeModuleKey(clean);
            if (modKey) {
              const cur = moduleVerbStates.get(modKey) || {};
              cur.view = true;
              moduleVerbStates.set(modKey, cur);
            }
          }
          continue;
        }

        if (item && typeof item === 'object') {
          if (item.actionKey && typeof item.actionKey === 'string') {
            explicitActionStates.set(
              item.actionKey.toLowerCase().trim(),
              Boolean(item.allowed ?? item.granted ?? true),
            );
          }

          if (item.actionPermissions && typeof item.actionPermissions === 'object') {
            for (const [k, v] of Object.entries(item.actionPermissions)) {
              if (typeof v === 'boolean') {
                explicitActionStates.set(k.toLowerCase().trim(), v);
              }
            }
          }

          const rawMod = item.module || item.name || item.id || '';
          const modKey = this.normalizeModuleKey(rawMod);
          if (modKey && item.permissions && typeof item.permissions === 'object') {
            const verbs: Record<string, boolean> = { ...(moduleVerbStates.get(modKey) || {}) };
            for (const [k, v] of Object.entries(item.permissions)) {
              if (typeof v !== 'boolean') continue;
              const kLower = k.toLowerCase().trim();
              if (kLower.includes('.')) {
                explicitActionStates.set(kLower, v);
              } else {
                verbs[kLower] = v;
              }
            }
            moduleVerbStates.set(modKey, verbs);
          } else if (modKey && Array.isArray(item.allowedActions)) {
            const verbs: Record<string, boolean> = { ...(moduleVerbStates.get(modKey) || {}) };
            for (const act of item.allowedActions) {
              const actLower = String(act).toLowerCase().trim();
              if (actLower.includes('.')) {
                explicitActionStates.set(actLower, true);
              } else {
                verbs[actLower] = true;
              }
            }
            moduleVerbStates.set(modKey, verbs);
          }
        }
      }
    } else if (typeof parsed === 'object') {
      for (const [key, val] of Object.entries(parsed)) {
        const keyLower = key.toLowerCase().trim();
        if (typeof val === 'boolean' && keyLower.includes('.')) {
          explicitActionStates.set(keyLower, val);
          continue;
        }
        if (val && typeof val === 'object') {
          const modKey = this.normalizeModuleKey(keyLower);
          const verbs: Record<string, boolean> = { ...(moduleVerbStates.get(modKey) || {}) };
          for (const [subKey, subVal] of Object.entries(val as Record<string, any>)) {
            if (typeof subVal !== 'boolean') continue;
            const subLower = subKey.toLowerCase().trim();
            if (subLower.includes('.')) {
              explicitActionStates.set(subLower, subVal);
            } else {
              verbs[subLower] = subVal;
            }
          }
          if (modKey) moduleVerbStates.set(modKey, verbs);
        }
      }
    }

    return { explicitActionStates, moduleVerbStates };
  }

  private evaluateIndexedSource(
    indexed: { explicitActionStates: Map<string, boolean>; moduleVerbStates: Map<string, Record<string, boolean>> },
    perm: CatalogPermissionItem,
  ): TriState {
    // 1. Exact actionKey match always wins (supports granular keys, custom permissions & explicit denies)
    if (indexed.explicitActionStates.has(perm.actionKey)) {
      return indexed.explicitActionStates.get(perm.actionKey) ? 'GRANTED' : 'DENIED';
    }

    // 2. Fallback to verb boolean stored on parent module entry in legacy templates/overrides
    if (perm.verb) {
      const modVerbs = indexed.moduleVerbStates.get(perm.moduleKey);
      if (modVerbs && typeof modVerbs[perm.verb] === 'boolean') {
        return modVerbs[perm.verb] ? 'GRANTED' : 'DENIED';
      }
    }

    return 'UNSET';
  }

  private evaluateLegacyDesignationFallback(designationLower: string, perm: CatalogPermissionItem): boolean {
    if (designationLower.includes('telecaller') || designationLower.includes('telecall')) {
      return ['leads.view', 'leads.create', 'leads.edit', 'leads.assign', 'leads.view_timeline', 'leads.add_single', 'followups.view', 'followups.create', 'followups.edit', 'dashboard.view', 'whatsapp.view'].includes(perm.actionKey);
    }
    if (designationLower.includes('counselor') || designationLower.includes('councellor') || designationLower.includes('counsel')) {
      return ['dashboard.view', 'leads.view', 'leads.create', 'leads.edit', 'leads.view_timeline', 'followups.view', 'followups.create', 'followups.edit', 'counseling.view', 'counseling.create', 'counseling.edit', 'counseling.assign', 'meetings.view', 'meetings.create', 'meetings.edit'].includes(perm.actionKey);
    }
    if (designationLower.includes('admission')) {
      return ['dashboard.view', 'admissions.view', 'admissions.create', 'admissions.edit', 'admissions.approve', 'admissions.print_form', 'admissions.generate_number', 'students.view', 'students.create', 'students.edit', 'finance.view', 'finance.collect_fee', 'documents.view', 'documents.create', 'documents.verify'].includes(perm.actionKey);
    }
    if (designationLower.includes('finance') || designationLower.includes('accountant')) {
      return ['dashboard.view', 'finance.view', 'finance.collect_fee', 'finance.edit_payment', 'finance.print_receipt', 'finance.export_reports', 'reports.view', 'documents.view'].includes(perm.actionKey);
    }
    if (designationLower.includes('marketing')) {
      return ['dashboard.view', 'leads.view', 'leads.view_timeline', 'reports.view'].includes(perm.actionKey);
    }
    return false;
  }

  hasPermission(grantedSet: Set<string>, requiredKey: string, inactiveKeys?: Set<string>): boolean {
    const clean = (requiredKey || '').toLowerCase().trim();
    if (!clean) return false;
    if (inactiveKeys && inactiveKeys.has(clean)) return false;
    if (grantedSet.has(clean)) return true;

    const synonyms = ACTION_KEY_SYNONYMS[clean];
    if (synonyms) {
      for (const alt of synonyms) {
        if (inactiveKeys && inactiveKeys.has(alt)) continue;
        if (grantedSet.has(alt)) return true;
      }
    }
    return false;
  }

  private buildFullSubscriptionEntitlement(
    mode: SubscriptionEntitlementResult['mode'],
    subscription?: { status?: string | null; planId?: string | null; plan?: { id?: string; name?: string } | null } | null,
  ): SubscriptionEntitlementResult {
    const entitledModules = [...CANONICAL_MODULE_IDS];
    return {
      mode,
      isRestricted: false,
      status: subscription?.status ?? null,
      planId: subscription?.plan?.id ?? subscription?.planId ?? null,
      planName: subscription?.plan?.name ?? null,
      entitledModules,
      restrictedModules: [],
      entitledSet: new Set<CanonicalModuleId>(entitledModules),
    };
  }

  /**
   * Resolves organization subscription module availability deterministically:
   * - Platform owners are exempt.
   * - Organizations without subscription rows or using legacy plans (`moduleEntitlements == null`)
   *   retain full existing module access (`LEGACY_PRESERVED` / `LEGACY_NO_SUBSCRIPTION`) without
   *   keyword matching on marketing feature labels.
   * - Plans defining explicit `moduleEntitlements` enforce ONLY those canonical modules.
   */
  async resolveOrganizationSubscriptionEntitlement(
    user: any,
    isPlatformOwner: boolean,
  ): Promise<SubscriptionEntitlementResult> {
    if (isPlatformOwner) {
      return this.buildFullSubscriptionEntitlement('PLATFORM_EXEMPT');
    }

    let subscription: any = user?.subscription || user?.organization?.subscription || null;
    const orgId = user?.organizationId;

    if (!subscription && orgId && this.prisma) {
      const subDelegate = (this.prisma as any).subscription;
      if (subDelegate && typeof subDelegate.findMany === 'function') {
        const subs = await subDelegate.findMany({
          where: { organizationId: orgId, deletedAt: null },
          include: { plan: true },
          orderBy: { createdAt: 'desc' },
          take: 10,
        });
        subscription =
          (Array.isArray(subs)
            ? subs.find((s: any) => s.status === 'ACTIVE' || s.status === 'TRIAL') || subs[0]
            : null) || null;
      } else if (subDelegate && typeof subDelegate.findFirst === 'function') {
        subscription = await subDelegate.findFirst({
          where: { organizationId: orgId, deletedAt: null },
          include: { plan: true },
          orderBy: { createdAt: 'desc' },
        });
      }
    }

    if (!subscription) {
      return this.buildFullSubscriptionEntitlement('LEGACY_NO_SUBSCRIPTION');
    }

    const normalizedSubStatus = String(subscription.status || 'ACTIVE').toUpperCase().trim();
    const plan = subscription.plan || null;
    const isPlanInactive =
      plan && (plan.deletedAt != null || (plan.status && plan.status !== StatusEnum.ACTIVE && plan.status !== 'ACTIVE'));
    const isSubActive = normalizedSubStatus === 'ACTIVE' || normalizedSubStatus === 'TRIAL';

    if (!isSubActive || isPlanInactive) {
      return {
        mode: 'SUBSCRIPTION_INACTIVE',
        isRestricted: true,
        status: normalizedSubStatus,
        planId: plan?.id ?? subscription.planId ?? null,
        planName: plan?.name ?? null,
        entitledModules: [],
        restrictedModules: [...CANONICAL_MODULE_IDS],
        entitledSet: new Set<CanonicalModuleId>(),
      };
    }

    const parsed = parseExplicitCanonicalEntitlements(plan?.moduleEntitlements);
    if (!parsed.provided) {
      // Legacy plan without canonical module_entitlements preserves existing module access
      return this.buildFullSubscriptionEntitlement('LEGACY_PRESERVED', subscription);
    }

    const entitledSet = new Set<CanonicalModuleId>(parsed.validModules);
    const entitledModules = CANONICAL_MODULE_IDS.filter((id) => entitledSet.has(id));
    const restrictedModules = CANONICAL_MODULE_IDS.filter((id) => !entitledSet.has(id));

    return {
      mode: 'EXPLICIT_ENTITLEMENTS',
      isRestricted: true,
      status: normalizedSubStatus,
      planId: plan?.id ?? subscription.planId ?? null,
      planName: plan?.name ?? null,
      entitledModules,
      restrictedModules,
      entitledSet,
    };
  }

  isModuleEnabledInSubscription(
    subscription: SubscriptionEntitlementResult | undefined,
    moduleId: CanonicalModuleId,
  ): boolean {
    if (!subscription || !subscription.isRestricted) return true;
    return subscription.entitledSet.has(moduleId);
  }

  async resolveForUser(user: any): Promise<EffectivePermissionResult> {
    const { activePerms, inactiveKeys } = await this.loadCatalog();
    const activeKeys = activePerms.map((p) => p.actionKey);

    if (!user || user.deletedAt !== null || (user.status && user.status !== StatusEnum.ACTIVE && user.status !== 'ACTIVE')) {
      return {
        userId: user?.id || '',
        isSuperAdmin: false,
        isPlatformOwner: false,
        isBranchAdmin: false,
        permissions: [],
        sidebar: [],
        dashboard: [],
        moduleAccess: {},
        entries: [],
        activeCatalogKeys: activeKeys,
        inactiveCatalogKeys: Array.from(inactiveKeys),
        grantedSet: new Set<string>(),
        subscription: {
          mode: 'SUBSCRIPTION_INACTIVE',
          isRestricted: true,
          status: null,
          planId: null,
          planName: null,
          entitledModules: [],
          restrictedModules: [...CANONICAL_MODULE_IDS],
          entitledSet: new Set<CanonicalModuleId>(),
        },
      };
    }

    const designationStr = (user.designation || '').toLowerCase();
    const roleStr = (user.role || '').toLowerCase();
    const tplNameStr = (user.permissionTemplate?.name || '').toLowerCase();

    const isPlatformOwner =
      designationStr === 'crafzio_admin' ||
      roleStr === 'crafzio_admin' ||
      designationStr.includes('crafzio') ||
      user.email === 'admin@vg.com' ||
      user.email === 'admin@vtech.com' ||
      user.email === 'admin@crafzio.com' ||
      user.email === 'crafzio@crafzio.com';

    const isSuperAdmin =
      !isPlatformOwner &&
      (designationStr.includes('super admin') ||
        designationStr.includes('superadmin') ||
        designationStr.includes('organization admin') ||
        designationStr.includes('org admin') ||
        roleStr.includes('super admin') ||
        roleStr.includes('superadmin') ||
        user.email === 'admin@vtech.com' ||
        user.email === 'admin@vg.com');

    const isBranchAdminRole =
      !isPlatformOwner &&
      !isSuperAdmin &&
      (designationStr.includes('branch admin') ||
        designationStr.includes('branch manager') ||
        tplNameStr.includes('branch admin') ||
        tplNameStr.includes('branch manager'));

    const subscriptionEntitlement = await this.resolveOrganizationSubscriptionEntitlement(
      user,
      isPlatformOwner,
    );

    const parsedCustom = this.parseJsonInput(user.customPermissions);
    const hasExplicitCustom = Boolean(
      (Array.isArray(parsedCustom) && parsedCustom.length > 0) ||
        (parsedCustom && !Array.isArray(parsedCustom) && typeof parsedCustom === 'object' && Object.keys(parsedCustom).length > 0),
    );

    const activeTemplate =
      user.permissionTemplate &&
      user.permissionTemplate.deletedAt === null &&
      user.permissionTemplate.status === StatusEnum.ACTIVE
        ? user.permissionTemplate
        : null;

    const isDefaultBranchAdminAccess =
      isBranchAdminRole &&
      (!user.permissionTemplate ||
        tplNameStr === 'branch admin' ||
        tplNameStr === 'branch manager');

    const templateIndexed = activeTemplate?.modules
      ? this.indexSource(activeTemplate.modules)
      : null;
    const customIndexed = hasExplicitCustom ? this.indexSource(parsedCustom) : null;

    const entries: EffectivePermissionEntry[] = [];
    const grantedSet = new Set<string>();
    const moduleAccess: Record<string, boolean> = {};

    for (const perm of activePerms) {
      const canonicalModId = resolveCanonicalModuleId(perm.moduleKey);
      const isModuleEntitled =
        !canonicalModId ||
        this.isModuleEnabledInSubscription(subscriptionEntitlement, canonicalModId);

      let templateAllowed = false;
      if (isPlatformOwner || isSuperAdmin || isDefaultBranchAdminAccess) {
        templateAllowed = true;
      } else if (templateIndexed) {
        templateAllowed = this.evaluateIndexedSource(templateIndexed, perm) === 'GRANTED';
      } else if (!user.permissionTemplateId && !user.permissionTemplate) {
        // Legacy role designation fallback ONLY when no template is attached
        templateAllowed = this.evaluateLegacyDesignationFallback(designationStr, perm);
      }

      let allowed = templateAllowed;
      let source: PermissionResolutionSource = templateAllowed ? 'INHERITED' : 'NOT_GRANTED';

      if (!isModuleEntitled) {
        allowed = false;
        source = 'SUBSCRIPTION_RESTRICTED';
      } else if (isPlatformOwner || isSuperAdmin) {
        if (customIndexed) {
          const cState = this.evaluateIndexedSource(customIndexed, perm);
          if (cState === 'DENIED') {
            allowed = false;
            source = 'CUSTOM_DENIED';
          } else {
            allowed = true;
            source = 'SUPER_ADMIN';
          }
        } else {
          allowed = true;
          source = 'SUPER_ADMIN';
        }
      } else if (customIndexed) {
        const customState = this.evaluateIndexedSource(customIndexed, perm);
        if (customState === 'GRANTED') {
          allowed = true;
          source = templateAllowed ? 'INHERITED' : 'CUSTOM_ALLOWED';
        } else if (customState === 'DENIED') {
          allowed = false;
          source = templateAllowed ? 'CUSTOM_DENIED' : 'NOT_GRANTED';
        } else {
          // UNSET custom key: preserve template inheritance
          allowed = templateAllowed;
          source = templateAllowed
            ? isDefaultBranchAdminAccess
              ? 'BRANCH_ADMIN'
              : 'INHERITED'
            : 'NOT_GRANTED';
        }
      } else if (isDefaultBranchAdminAccess) {
        allowed = true;
        source = 'BRANCH_ADMIN';
      }

      if (allowed) {
        grantedSet.add(perm.actionKey);
        if (perm.verb === 'view' || perm.actionKey.endsWith('.view')) {
          moduleAccess[perm.moduleKey] = true;
        }
      }

      entries.push({
        id: perm.id,
        moduleId: perm.moduleId,
        moduleName: perm.moduleName,
        moduleKey: perm.moduleKey,
        name: perm.name,
        actionKey: perm.actionKey,
        description: perm.description,
        isDefault: perm.isDefault,
        allowed,
        templateAllowed,
        source,
        verb: perm.verb,
      });
    }

    // Build sidebar & dashboard metadata aligned with existing UI contract
    const sidebarSet = new Set<string>(['help', 'notifications']);
    const isSidebarItemEntitled = (sidebarKey: string): boolean => {
      if (!subscriptionEntitlement.isRestricted) return true;
      const mappedCanonical = resolveCanonicalModuleId(sidebarKey);
      return !mappedCanonical || subscriptionEntitlement.entitledSet.has(mappedCanonical);
    };

    if (isPlatformOwner || isSuperAdmin) {
      [
        'dashboard', 'whatsapp', 'branches', 'users', 'roles', 'leads',
        'followups', 'counseling', 'admissions', 'students', 'finance',
        'documents', 'tasks-calendar', 'meetings', 'reports', 'masters',
        'branch-settings', 'workflow', 'integrations', 'settings',
      ].forEach((k) => {
        if (isSidebarItemEntitled(k)) sidebarSet.add(k);
      });
    } else if (isDefaultBranchAdminAccess && !hasExplicitCustom) {
      [
        'dashboard', 'whatsapp', 'users', 'leads', 'followups', 'counseling',
        'admissions', 'students', 'finance', 'documents', 'tasks-calendar',
        'meetings', 'reports', 'roles', 'masters', 'branch-settings', 'integrations',
      ].forEach((k) => {
        if (isSidebarItemEntitled(k)) sidebarSet.add(k);
      });
    } else {
      for (const [modKey, hasView] of Object.entries(moduleAccess)) {
        if (!hasView) continue;
        const meta = SIDEBAR_AND_META_BY_MODULE_KEY[modKey];
        if (meta && isSidebarItemEntitled(meta.sidebarKey)) {
          sidebarSet.add(meta.sidebarKey);
        }
      }
    }

    const isDashboardEntitled = this.isModuleEnabledInSubscription(subscriptionEntitlement, 'dashboard');
    const hasDashboard =
      isDashboardEntitled &&
      (grantedSet.has('dashboard.view') || isPlatformOwner || isSuperAdmin || (isDefaultBranchAdminAccess && !hasExplicitCustom));
    if (hasDashboard) {
      grantedSet.add('dashboard.view');
    }

    const dashboard = hasDashboard
      ? [
          'card-total-leads',
          'card-new-leads',
          'card-interested-leads',
          'card-admissions',
          'card-fee-collected',
          'card-pending-fees',
          'chart-leads-trend',
          'chart-funnel',
          'tasks-summary',
        ]
      : [];

    // Keep Help & Notifications always accessible to authenticated users
    moduleAccess['help'] = true;
    moduleAccess['notifications'] = true;

    return {
      userId: user.id,
      isSuperAdmin,
      isPlatformOwner,
      isBranchAdmin: isBranchAdminRole,
      permissions: Array.from(grantedSet),
      sidebar: Array.from(sidebarSet),
      dashboard,
      moduleAccess,
      entries,
      activeCatalogKeys: activeKeys,
      inactiveCatalogKeys: Array.from(inactiveKeys),
      grantedSet,
      subscription: subscriptionEntitlement,
    };
  }
}
