import { Controller, Post, Put, Patch, Get, Param, Body, Query, Delete, HttpCode, HttpStatus, ForbiddenException, NotFoundException, BadRequestException, UseGuards, Request, Inject, Optional, forwardRef } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import * as fs from 'fs';
import * as path from 'path';
import { CurrentBranchScope, BranchScopeContext } from '../../../common/decorators/branch-scope.decorator';
import { JwtAuthGuard } from '../../core/auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../core/auth/guards/permissions.guard';
import { RequirePermissions, RequireAnyPermission } from '../../../common/decorators/permissions.decorator';
import { assertOrgAndBranchAccess, assertBranchOrSuperAdmin } from '../../../common/utils/tenant-scope.util';
import { LeadEntryRepository } from '../lead-entry/lead-entry.repository';
import { PrismaService } from '../../../database/prisma.service';
import { NotificationsService } from '../../communication/notifications/services/notifications.service';
import { NotificationGateway } from '../../../websocket/notification.gateway';
import {
  DashboardEventsService,
  DashboardInvalidationEventType,
} from '../../../websocket/dashboard-events.service';
import { AdmissionsService } from '../../admissions/admissions/admissions.service';
import { FollowupsService } from '../followups/followups.service';
import { CounselingService } from '../counselor/counseling.service';
import {
  buildLeadLookupWhere,
  createTimelineEvent,
  formatStaffName,
  getCallerRoleFlags,
  getOrgTimeZone,
  isUuid,
  parseScheduledDateAndTime,
  resolveScopedLeadOrThrow,
  validateAssigneeInOrganization,
} from '../shared/crm-workflow.helper';

export interface BulkValidateItemDto {
  studentName: string;
  mobile: string;
  email?: string;
  interestedCourse?: string;
  leadSource?: string;
  branch?: string;
}

export function getCanonicalCounselingId(l: any): string {
  if (!l) return 'CNS-1001';
  const leadNum = l.leadNumber || l.leadId;
  if (leadNum) {
    const raw = String(leadNum)
      .replace(/^LEAD-(BULK-)?/i, '')
      .replace(/^LEAD-?/i, '')
      .replace(/^ld-?/i, '')
      .replace(/^cns-?/i, '')
      .trim();
    if (raw && !/^[0-9a-f]{8}-[0-9a-f]{4}/i.test(raw)) {
      return `CNS-${raw}`;
    }
  }
  if (l.counselingId && /^CNS-[A-Za-z0-9_-]+$/i.test(l.counselingId) && !l.counselingId.toLowerCase().includes('undefined')) {
    return l.counselingId;
  }
  const idStr = String(l.id || '1001')
    .replace(/^cns-?/i, '')
    .replace(/^lead-bulk-?/i, '')
    .replace(/^lead-?/i, '')
    .trim();
  if (idStr && !/^[0-9a-f]{8}-[0-9a-f]{4}/i.test(idStr)) {
    return `CNS-${idStr}`;
  }
  if (/^[0-9a-f]{8}-[0-9a-f]{4}/i.test(idStr)) {
    const parts = idStr.split('-');
    const last = parts[parts.length - 1];
    const digits = last.replace(/\D/g, '');
    return `CNS-${digits.slice(0, 4) || last.slice(0, 4).toUpperCase()}`;
  }
  return 'CNS-1001';
}

@ApiTags('Leads')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('leads')
export class LeadsController {
  constructor(
    private readonly leadEntryRepo: LeadEntryRepository,
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
    private readonly notificationGateway: NotificationGateway,
    @Inject(forwardRef(() => AdmissionsService))
    private readonly admissionsService: AdmissionsService,
    @Optional() private readonly dashboardEvents?: DashboardEventsService,
    @Optional()
    @Inject(forwardRef(() => FollowupsService))
    private readonly followupsService?: FollowupsService,
    @Optional()
    @Inject(forwardRef(() => CounselingService))
    private readonly counselingService?: CounselingService,
  ) {
    LeadsController.loadAssignmentsFromFile();
  }

  private emitLeadDashboardInvalidation(
    event: DashboardInvalidationEventType,
    scope?: BranchScopeContext,
    organizationId?: string | null,
    branchId?: string | null,
    assignedUserIds?: string[],
  ) {
    this.dashboardEvents?.emitInvalidation({
      event,
      organizationId: organizationId || scope?.organizationId || null,
      branchId: branchId || scope?.userBranchId || scope?.effectiveBranchId || null,
      assignedUserIds,
    });
  }

  private async verifyLeadScope(id: string, scope?: BranchScopeContext, user?: any): Promise<any> {
    if (!id) throw new BadRequestException('Lead identifier is required');
    const lookupWhere = buildLeadLookupWhere(id);
    const dbLead = lookupWhere
      ? await this.prisma.lead
        .findFirst({
          where: lookupWhere,
          select: {
            id: true,
            leadNumber: true,
            organizationId: true,
            branchId: true,
            preferredBranch: true,
            assignedUserId: true,
            assignedTelecallerId: true,
            assignedCounselorId: true,
          },
        })
        .catch(() => null)
      : null;

    if (dbLead) {
      if (scope && !scope.isPlatformOwner) {
        await assertOrgAndBranchAccess(
          scope,
          dbLead.organizationId,
          dbLead.branchId || dbLead.preferredBranch,
          this.prisma,
        );
        const caller = getCallerRoleFlags(user, scope);
        if (caller.isScopedStaff && caller.userId) {
          const allowed = [
            dbLead.assignedUserId,
            dbLead.assignedTelecallerId,
            dbLead.assignedCounselorId,
          ].filter(Boolean);
          if (allowed.length > 0 && !allowed.includes(caller.userId)) {
            throw new ForbiddenException('Access denied: lead is assigned to another staff member');
          }
        }
      }
      return dbLead;
    }

    const storeLead = LeadsController.importedLeadsStore.find(
      (l) => l.id === id || l.leadId === id || l.leadNumber === id,
    );
    if (storeLead) {
      if (scope && !scope.isPlatformOwner) {
        await assertOrgAndBranchAccess(
          scope,
          storeLead.organizationId || scope.organizationId,
          storeLead.branchId || storeLead.branch,
          this.prisma,
        );
        const caller = getCallerRoleFlags(user, scope);
        if (caller.isScopedStaff && caller.userId) {
          const allowed = [
            storeLead.assignedUserId,
            storeLead.assignedTelecallerId,
            storeLead.assignedCounselorId,
          ].filter(Boolean);
          if (allowed.length > 0 && !allowed.includes(caller.userId)) {
            throw new ForbiddenException('Access denied: lead is assigned to another staff member');
          }
        }
      }
      return storeLead;
    }

    if (scope && !scope.isPlatformOwner) {
      throw new NotFoundException(`Lead ${id} not found within your workspace`);
    }
    return null;
  }

  private static getAssignmentsFilePath(): string {
    const cwdFile = path.resolve(process.cwd(), 'leads_assignments.json');
    if (fs.existsSync(cwdFile)) return cwdFile;
    const backendCwd = path.resolve(process.cwd(), 'backend', 'leads_assignments.json');
    if (fs.existsSync(backendCwd)) return backendCwd;
    return cwdFile;
  }

  public static saveAssignmentsToFile() {
    try {
      const filePath = LeadsController.getAssignmentsFilePath();
      const obj = Object.fromEntries(LeadsController.assignmentsStore);
      fs.writeFileSync(filePath, JSON.stringify(obj, null, 2), 'utf-8');
    } catch (e) { }
  }

  public static loadAssignmentsFromFile() {
    try {
      const filePath = LeadsController.getAssignmentsFilePath();
      if (fs.existsSync(filePath)) {
        const raw = fs.readFileSync(filePath, 'utf-8');
        const obj = JSON.parse(raw);
        Object.entries(obj).forEach(([k, v]) => {
          LeadsController.assignmentsStore.set(k, v as any);
        });
      }
    } catch (e) { }
  }

  public static assignmentsStore = (() => {
    const map = new Map<string, {
      assignedTo: string;
      assignedToRole?: string;
      assignedAt: string;
      remarks?: string;
      telecaller?: string;
      assignedTelecaller?: string;
      counselor?: string;
      specialization?: string;
      program?: string;
      preferredBatch?: string;
      batch?: string;
      course?: string;
      interestedCourse?: string;
    }>();
    try {
      const p1 = path.resolve(process.cwd(), 'leads_assignments.json');
      const p2 = path.resolve(process.cwd(), 'backend', 'leads_assignments.json');
      const fp = fs.existsSync(p1) ? p1 : fs.existsSync(p2) ? p2 : null;
      if (fp) {
        const raw = fs.readFileSync(fp, 'utf-8');
        const obj = JSON.parse(raw);
        Object.entries(obj).forEach(([k, v]) => {
          map.set(k, v as any);
        });
      }
    } catch (e) { }
    return map;
  })();
  public static importedLeadsStore: any[] = (() => {
    try {
      const p1 = path.resolve(process.cwd(), 'leads_cache.json');
      const p2 = path.resolve(process.cwd(), 'backend', 'leads_cache.json');
      const fp = fs.existsSync(p1) ? p1 : fs.existsSync(p2) ? p2 : null;
      if (fp) {
        const raw = fs.readFileSync(fp, 'utf-8');
        return JSON.parse(raw);
      }
    } catch (e) { }
    return [];
  })();

  public static saveLeadsCacheToFile() {
    try {
      const p1 = path.resolve(process.cwd(), 'leads_cache.json');
      const p2 = path.resolve(process.cwd(), 'backend', 'leads_cache.json');
      const fp = fs.existsSync(p2) ? p2 : p1;
      fs.writeFileSync(fp, JSON.stringify(LeadsController.importedLeadsStore, null, 2), 'utf-8');
    } catch (e) { }
  }
  public static deletedLeadIds = new Set<string>(['LEAD-3773', '3773']);
  public static timelineStore = new Map<string, any[]>();

  @RequireAnyPermission('leads.import', 'leads.bulk_add')
  @Post('bulk-validate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Validate uploaded bulk leads and detect duplicates' })
  @ApiResponse({ status: 200, description: 'Bulk leads scanned and duplicates identified.' })
  async validateBulkLeads(
    @Request() req: any,
    @Body() body: { items: BulkValidateItemDto[] },
    @CurrentBranchScope() scope?: BranchScopeContext,
  ) {
    assertBranchOrSuperAdmin(req?.user, 'Only Branch Admin or Super Admin can validate bulk lead imports');
    const orgId = scope?.organizationId || req?.user?.organizationId;
    const items = body.items || [];
    const seenMobiles = new Set<string>();
    const seenEmails = new Set<string>();

    const dbExistingMobiles = new Set<string>();
    const dbExistingEmails = new Set<string>();

    try {
      const dbLeads = await this.leadEntryRepo
        .findAll({ organizationId: orgId, limit: 10000 })
        .catch(() => ({ items: [] }));
      const scopedCache = LeadsController.importedLeadsStore.filter(
        (l: any) => !orgId || l.organizationId === orgId,
      );
      const allDbItems = [...(dbLeads.items || []), ...scopedCache];
      allDbItems.forEach((l: any) => {
        const mobRaw = (l.mobile || l.phone || '').replace(/[^\d]/g, '');
        if (mobRaw) {
          dbExistingMobiles.add(mobRaw);
          if (mobRaw.length >= 7) dbExistingMobiles.add(mobRaw.slice(-10));
        }
        const email = (l.email || '').trim().toLowerCase();
        if (email && email.includes('@')) dbExistingEmails.add(email);
      });
    } catch (e) { }

    const validatedItems = items.map((item, idx) => {
      const rawMobile = (item.mobile || '').replace(/[^\d]/g, '');
      const cleanMobile = rawMobile.length >= 7 ? rawMobile.slice(-10) : rawMobile;
      const cleanEmail = (item.email || '').trim().toLowerCase();

      let isDuplicate = false;
      let duplicateType: 'DB_EXISTING' | 'FILE_DUPLICATE' | 'NONE' = 'NONE';
      let reason = 'Unique record';

      if (cleanMobile && (dbExistingMobiles.has(cleanMobile) || (rawMobile && dbExistingMobiles.has(rawMobile)))) {
        isDuplicate = true;
        duplicateType = 'DB_EXISTING';
        reason = `Mobile ${item.mobile} already exists in CRM database`;
      } else if (cleanMobile && seenMobiles.has(cleanMobile)) {
        isDuplicate = true;
        duplicateType = 'FILE_DUPLICATE';
        reason = `Duplicate mobile number ${item.mobile} within uploaded file`;
      }

      if (cleanMobile) seenMobiles.add(cleanMobile);
      if (cleanEmail && cleanEmail !== '-') seenEmails.add(cleanEmail);

      return {
        ...item,
        id: `row-${idx + 1}`,
        isDuplicate,
        duplicateType,
        reason,
        status: isDuplicate ? `Duplicate (${reason})` : 'Valid',
      };
    });

    const duplicateCount = validatedItems.filter((i) => i.isDuplicate).length;
    const validCount = validatedItems.filter((i) => !i.isDuplicate).length;

    return {
      success: true,
      message: `Bulk leads scanned: ${validCount} valid, ${duplicateCount} duplicates detected`,
      summary: {
        total: validatedItems.length,
        validCount,
        duplicateCount,
      },
      data: validatedItems,
    };
  }

  @RequireAnyPermission('leads.import', 'leads.bulk_add')
  @Post('bulk-import')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Save bulk imported leads to database' })
  @ApiResponse({ status: 201, description: 'Bulk leads successfully imported.' })
  async bulkImportLeads(
    @Request() req: any,
    @Body() body: { items: any[]; keepDuplicates?: boolean },
    @CurrentBranchScope() scope?: BranchScopeContext,
  ) {
    assertBranchOrSuperAdmin(req?.user, 'Only Branch Admin or Super Admin can import bulk leads');
    const items = body.items || [];
    if (items.length === 0) {
      return { success: true, message: 'No items provided', importedCount: 0, data: [] };
    }

    const userId = req.user?.sub || req.user?.id;
    const organizationId = scope?.organizationId || req.user?.organizationId;
    if (!organizationId || !userId) {
      throw new ForbiddenException('Authenticated organization context required for bulk lead import');
    }

    let branchId =
      scope && !scope.isPlatformOwner && !scope.isSuperAdmin
        ? scope.userBranchId
        : scope?.effectiveBranchId || req.user?.branchId;

    if (!branchId || branchId === 'all' || branchId === 'branch-all' || branchId === 'All Branches') {
      const firstBranch = await this.prisma.branch.findFirst({ where: { organizationId, deletedAt: null } });
      if (!firstBranch) {
        throw new BadRequestException('No active branch configured in organization');
      }
      branchId = firstBranch.id;
    }

    let createdPrimary = 0;
    let createdDuplicates = 0;
    const dbCreatedLeads: any[] = [];

    for (const item of items) {
      try {
        const rawName = (item.studentName || item.firstName || item.name || 'Student Lead').trim();
        const nameParts = rawName.split(' ');
        const firstName = nameParts[0] || 'Student';
        const lastName = nameParts.slice(1).join(' ') || item.lastName || '';
        const cleanMobile = (item.mobile || '').replace(/[^\d]/g, '');

        if (!cleanMobile) continue;

        let existingLead = await this.prisma.lead.findFirst({
          where: { organizationId, mobile: cleanMobile, deletedAt: null },
        });

        if (existingLead) {
          await this.prisma.leadOccurrence.create({
            data: {
              primaryLeadId: existingLead.id,
              organizationId,
              branchId,
              submittedBy: userId,
              mobile: cleanMobile,
              leadSource: item.leadSource || 'EXCEL_UPLOAD',
              submissionType: 'DUPLICATE',
            },
          });
          createdDuplicates++;
        } else {
          const count = await this.prisma.lead.count({ where: { organizationId } });
          const leadNumber = item.leadId || `LEAD-${1001 + count}`;

          const newLead = await this.prisma.lead.create({
            data: {
              organizationId,
              branchId,
              leadNumber,
              firstName,
              lastName: lastName || null,
              mobile: cleanMobile,
              email: item.email && item.email !== '-' ? item.email.toLowerCase().trim() : null,
              interestedCourse: item.interestedCourse || 'General Inquiry',
              leadSource: item.leadSource || 'EXCEL_UPLOAD',
              status: item.status || 'Open',
              createdBy: userId,
            },
          });

          await this.prisma.leadOccurrence.create({
            data: {
              primaryLeadId: newLead.id,
              organizationId,
              branchId,
              submittedBy: userId,
              mobile: cleanMobile,
              leadSource: item.leadSource || 'EXCEL_UPLOAD',
              submissionType: 'PRIMARY',
            },
          });

          createdPrimary++;
          dbCreatedLeads.push({
            id: newLead.id,
            leadId: newLead.leadNumber,
            studentName: `${newLead.firstName} ${newLead.lastName || ''}`.trim(),
            mobile: newLead.mobile,
            email: newLead.email || '-',
            interestedCourse: newLead.interestedCourse,
            leadSource: newLead.leadSource,
            status: newLead.status,
            branch: item.branch || 'Main Branch',
            createdDate: new Date(newLead.createdAt).toLocaleDateString('en-GB'),
          });
        }
      } catch (err) {
        console.error('[bulkImportLeads] Error creating lead in PostgreSQL DB:', err);
      }
    }

    LeadsController.importedLeadsStore.unshift(...items);
    this.emitLeadDashboardInvalidation('lead.created', undefined, organizationId, branchId);

    return {
      success: true,
      message: `Bulk import completed: ${createdPrimary} primary leads created in database, ${createdDuplicates} duplicates recorded.`,
      importedCount: createdPrimary,
      data: items,
      dbCreated: dbCreatedLeads,
    };
  }

  @RequirePermissions('counseling.create')
  @Post(':id/schedule-counseling')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Schedule a counseling session for lead' })
  async scheduleCounseling(
    @Param('id') id: string,
    @Body() body: any,
    @Request() req?: any,
    @CurrentBranchScope() scope?: BranchScopeContext,
  ) {
    await this.verifyLeadScope(id, scope, req?.user);
    if (this.counselingService) {
      const scheduled = await this.counselingService.scheduleSession(
        {
          leadId: id,
          date: body.date || body.scheduledDate || body.sessionDate,
          time: body.time || body.scheduledTime || body.sessionTime,
          mode: body.mode || body.sessionType,
          counselor: body.counselor,
          counselorId: body.counselorId,
          telecaller: body.telecaller || body.assignedTelecaller,
          course: body.course || body.interestedCourse,
          branch: body.branch,
          remarks: body.remarks || body.topic,
        },
        scope,
        req?.user,
      );
      return {
        success: true,
        message: `Counseling session scheduled with ${scheduled.counselor} for lead ${id}`,
        data: {
          leadId: scheduled.leadId || id,
          counselingId: scheduled.counselingId,
          id: scheduled.id,
          counselor: scheduled.counselor,
          telecaller: scheduled.assignedTelecaller || 'Unassigned',
          status: 'Counseling Scheduled',
          counselingDate: scheduled.sessionDate,
          counselingMode: scheduled.mode,
        },
      };
    }

    const counselorName = body?.counselor && body.counselor !== 'Unassigned' ? body.counselor : 'Unassigned';
    const lookupWhere = buildLeadLookupWhere(id);
    const dbLead = lookupWhere
      ? await this.prisma.lead.findFirst({ where: lookupWhere }).catch(() => null)
      : null;
    if (dbLead) {
      await this.prisma.lead
        .update({
          where: { id: dbLead.id },
          data: { status: 'Counseling Scheduled' },
        })
        .catch(() => null);
    }
    this.emitLeadDashboardInvalidation('lead.updated', scope, dbLead?.organizationId, dbLead?.branchId);
    return {
      success: true,
      message: `Counseling session scheduled with ${counselorName} for lead ${id}`,
      data: {
        leadId: id,
        counselor: counselorName,
        status: 'Counseling Scheduled',
        counselingDate: body?.date,
        counselingMode: body?.mode,
      },
    };
  }

  @RequireAnyPermission('counseling.approve', 'counseling.edit')
  @Post(':id/complete-counseling')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark counseling session as completed for lead' })
  async completeCounseling(
    @Param('id') id: string,
    @Body() body: any,
    @Request() req?: any,
    @CurrentBranchScope() scope?: BranchScopeContext,
  ) {
    await this.verifyLeadScope(id, scope, req?.user);
    if (this.counselingService) {
      const result = await this.counselingService.completeSession(id, body || {}, scope, req?.user);
      return {
        success: true,
        message: `Counseling marked as completed for lead ${id}.`,
        data: {
          leadId: result.leadId || id,
          counselingId: result.counselingId,
          leadStatus: result.leadStatus,
          counselingStatus: result.status,
          nextAction: result.nextAction,
          outcome: result.outcome,
          isCounselingCompleted: true,
          completedAt: result.completedAt,
          counselor: result.counselor,
          admissionRecord: result.admissionRecord,
          notes: body?.remarks || body?.notes || body?.counselorRemarks || '',
        },
      };
    }
    return {
      success: true,
      message: `Counseling marked as completed for lead ${id}.`,
      data: {
        leadId: id,
        leadStatus: body?.status || 'Admission Ready',
        counselingStatus: 'Completed',
        isCounselingCompleted: true,
        counselor: body?.counselor || 'Unassigned',
      },
    };
  }

  @RequireAnyPermission('admissions.create', 'counseling.approve')
  @Post('convert-admission')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Convert qualified lead into an official admission record' })
  async convertLeadToAdmission(
    @Body() body: any,
    @CurrentBranchScope() scope?: BranchScopeContext,
    @Request() req?: any,
  ) {
    await this.verifyLeadScope(body?.leadId || body?.id, scope, req?.user);
    return this.processConvertLeadToAdmission(body, scope);
  }

  @RequireAnyPermission('admissions.create', 'counseling.approve')
  @Post(':id/convert-admission')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Convert qualified lead into an official admission record with route param' })
  async convertLeadToAdmissionById(
    @Param('id') id: string,
    @Body() body: any,
    @CurrentBranchScope() scope?: BranchScopeContext,
    @Request() req?: any,
  ) {
    await this.verifyLeadScope(id, scope, req?.user);
    return this.processConvertLeadToAdmission({ ...(body || {}), leadId: id }, scope);
  }

  private async processConvertLeadToAdmission(body: any, scope?: BranchScopeContext) {
    const leadId = body.leadId || body.id;
    const studentName = body.basicInfo?.studentName || body.studentName || 'Student';
    const mobile = body.basicInfo?.mobile || body.mobile || '';
    const course = body.courseInfo?.course || body.course || body.interestedCourse;
    const branch = body.courseInfo?.branch || body.branch || 'V-TECH SOLUTIONS';
    const counselor = body.assignedCounselor || body.counselor || 'Ram s';
    const remarks = body.remarks || 'Lead successfully converted to admission';

    let convertedBranchId = scope?.userBranchId || scope?.effectiveBranchId || null;
    // 1. Update DB lead status to Converted
    if (leadId) {
      try {
        const where = buildLeadLookupWhere(leadId);
        const dbLead = where ? await this.prisma.lead.findFirst({ where }) : null;
        if (dbLead) {
          convertedBranchId = dbLead.branchId;
          await this.prisma.lead.update({
            where: { id: dbLead.id },
            data: { status: 'Converted', remarks },
          });
        }
      } catch (e) { }

      const idx = LeadsController.importedLeadsStore.findIndex(
        (l) => l.id === leadId || l.leadId === leadId
      );
      if (idx >= 0) {
        LeadsController.importedLeadsStore[idx].status = 'Converted';
        LeadsController.importedLeadsStore[idx].counselingStatus = 'Admission Ready';
        LeadsController.importedLeadsStore[idx].nextAction = 'Converted';
      }
    }

    // 2. Create admission in AdmissionsService
    const scopedBranch =
      scope && !scope.isPlatformOwner && !scope.isSuperAdmin
        ? scope.userBranchName || scope.userBranchId || branch
        : branch;
    const adm = await this.admissionsService.createAdmission({
      organizationId: scope?.organizationId,
      leadId,
      studentName,
      mobile,
      email: body.basicInfo?.email || body.email,
      course,
      branch: scopedBranch,
      batch: body.courseInfo?.batch || '2026-2030 (Morning Batch)',
      status: 'New',
      assignedCounselor: counselor,
      remarks,
      courseFee: body.feeInfo?.courseFee || body.courseFee,
      discount: body.feeInfo?.discount || body.discount,
      scholarship: body.feeInfo?.scholarship || body.scholarship,
    });

    this.emitLeadDashboardInvalidation('admission.created', scope, scope?.organizationId, convertedBranchId);

    return {
      success: true,
      message: `Lead successfully converted to Admission ${adm.admissionNo}`,
      data: adm,
    };
  }

  @RequireAnyPermission('leads.view', 'counseling.view', 'followups.view', 'meetings.view')
  @Get(':id')
  @ApiOperation({ summary: 'Fetch single lead details' })
  async getLeadDetails(
    @Param('id') id: string,
    @Request() req?: any,
    @CurrentBranchScope() scope?: BranchScopeContext,
  ) {
    await this.verifyLeadScope(id, scope, req?.user);
    const lookupWhere = buildLeadLookupWhere(id);
    try {
      const dbLead = lookupWhere
        ? await this.prisma.lead.findFirst({
          where: lookupWhere,
          include: {
            branch: true,
            assignedUser: { select: { id: true, firstName: true, lastName: true, email: true } },
            assignedTelecaller: { select: { id: true, firstName: true, lastName: true, email: true } },
            assignedCounselor: { select: { id: true, firstName: true, lastName: true, email: true } },
            followups: { where: { deletedAt: null }, orderBy: { scheduledAt: 'desc' }, take: 1 },
            counselingSessions: {
              where: { deletedAt: null },
              include: { counselor: { select: { id: true, firstName: true, lastName: true, email: true } } },
              orderBy: { scheduledAt: 'desc' },
              take: 1,
            },
          },
        })
        : null;
      if (dbLead) {
        const assignment = LeadsController.assignmentsStore.get(dbLead.id) || LeadsController.assignmentsStore.get(dbLead.leadNumber) || LeadsController.assignmentsStore.get(id);
        const importedMatch = LeadsController.importedLeadsStore.find(
          (il) => il.id === dbLead.id || il.leadId === dbLead.leadNumber || il.leadNumber === dbLead.leadNumber || il.id === id || il.leadId === id,
        );
        const latestCns = dbLead.counselingSessions?.[0];
        const latestFlp = dbLead.followups?.[0];
        const resolvedTelecaller = dbLead.assignedTelecaller
          ? formatStaffName(dbLead.assignedTelecaller)
          : assignment?.telecaller || (assignment?.assignedToRole === 'Telecaller' ? assignment.assignedTo : 'Unassigned');
        let resolvedCounselor = dbLead.assignedCounselor
          ? formatStaffName(dbLead.assignedCounselor)
          : latestCns?.counselor
            ? formatStaffName(latestCns.counselor)
            : assignment?.counselor || (assignment?.assignedToRole === 'Counselor' ? assignment.assignedTo : 'Unassigned');
        if (
          resolvedCounselor !== 'Unassigned' &&
          resolvedTelecaller !== 'Unassigned' &&
          resolvedCounselor.toLowerCase().trim() === resolvedTelecaller.toLowerCase().trim()
        ) {
          resolvedCounselor = 'Unassigned';
        }
        const resolvedAssigned = dbLead.assignedUser
          ? formatStaffName(dbLead.assignedUser)
          : resolvedCounselor !== 'Unassigned'
            ? resolvedCounselor
            : resolvedTelecaller;

        return {
          success: true,
          data: {
            id: dbLead.id,
            leadId: dbLead.leadNumber,
            organizationId: dbLead.organizationId,
            branchId: dbLead.branchId,
            studentName: `${dbLead.firstName} ${dbLead.lastName || ''}`.trim(),
            mobile: dbLead.mobile,
            email: dbLead.email || '-',
            fatherName: dbLead.fatherName || '',
            motherName: dbLead.motherName || '',
            parentName: dbLead.fatherName || '',
            gender: dbLead.gender || '',
            dateOfBirth: dbLead.dateOfBirth ? new Date(dbLead.dateOfBirth).toISOString().split('T')[0] : '',
            address: dbLead.address || '',
            city: dbLead.city || '',
            state: dbLead.state || '',
            pincode: dbLead.pincode || '',
            interestedCourse: dbLead.interestedCourse,
            course: dbLead.interestedCourse,
            preferredBranch: dbLead.preferredBranch || dbLead.branch?.branchName || 'Main Branch',
            branch: dbLead.branch?.branchName || dbLead.preferredBranch || 'Main Branch',
            preferredBatch: dbLead.preferredBatch || (assignment as any)?.preferredBatch || importedMatch?.preferredBatch || '',
            batch: dbLead.preferredBatch || (assignment as any)?.batch || (assignment as any)?.preferredBatch || importedMatch?.batch || importedMatch?.preferredBatch || '',
            specialization: (assignment as any)?.specialization || importedMatch?.specialization || (dbLead as any)?.specialization || '',
            program: (assignment as any)?.program || importedMatch?.program || (dbLead as any)?.program || '',
            qualification: dbLead.qualification || '',
            passingYear: dbLead.passingYear || '',
            percentage: dbLead.percentage || '',
            status: dbLead.status,
            leadSource: dbLead.leadSource || 'Direct',
            createdDate: new Date(dbLead.createdAt).toLocaleDateString('en-GB'),
            remarks: dbLead.remarks || '',
            notes: dbLead.remarks || '',
            assignedUserId: dbLead.assignedUserId,
            assignedTelecallerId: dbLead.assignedTelecallerId,
            assignedCounselorId: dbLead.assignedCounselorId,
            assignedTo: resolvedAssigned,
            counselor: resolvedCounselor,
            telecaller: resolvedTelecaller,
            assignedTelecaller: resolvedTelecaller,
            followUpDate: latestFlp?.scheduledDate || undefined,
            followUpStatus: latestFlp?.status || undefined,
            counselingId: latestCns?.counselingCode || getCanonicalCounselingId(dbLead),
            counselingDate: latestCns?.scheduledDate || undefined,
            counselingMode: latestCns?.mode || undefined,
            counselingStatus: latestCns?.status || undefined,
            isCounselingCompleted: latestCns?.status === 'COMPLETED',
            counselingOutcome: latestCns?.outcome || undefined,
          },
        };
      }
    } catch (e) { }

    return {
      success: true,
      data: null,
    };
  }

  @RequireAnyPermission('leads.view_timeline', 'leads.view', 'counseling.view', 'followups.view', 'meetings.view')
  @Get(':id/timeline')
  @ApiOperation({ summary: 'Fetch lead timeline events from PostgreSQL' })
  async getLeadTimeline(
    @Param('id') id: string,
    @Request() req?: any,
    @CurrentBranchScope() scope?: BranchScopeContext,
  ) {
    const dbLead = await resolveScopedLeadOrThrow(this.prisma, id, scope, req?.user);
    const dbEvents = await this.prisma.leadTimelineEvent.findMany({
      where: { leadId: dbLead.id },
      orderBy: { createdAt: 'desc' },
    });

    const formattedDbEvents = dbEvents.map((ev) => ({
      id: ev.id,
      type: ev.eventType,
      event: ev.title,
      description: ev.description || '',
      timestamp: new Date(ev.createdAt).toLocaleString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      actor: ev.actorName || 'System',
      actorRole: ev.actorRole || 'Staff',
      status: ev.status || 'Completed',
    }));

    return {
      success: true,
      data: formattedDbEvents,
    };
  }

  @RequireAnyPermission('leads.edit', 'followups.edit', 'followups.create', 'counseling.edit', 'meetings.edit')
  @Post(':id/timeline')
  @ApiOperation({ summary: 'Add a persistent timeline note or milestone for lead' })
  async addLeadTimelineEvent(
    @Param('id') id: string,
    @Body() body: { event?: string; description?: string; type?: string; actor?: string },
    @Request() req?: any,
    @CurrentBranchScope() scope?: BranchScopeContext,
  ) {
    const dbLead = await resolveScopedLeadOrThrow(this.prisma, id, scope, req?.user);
    const saved = await createTimelineEvent(this.prisma, {
      organizationId: dbLead.organizationId,
      branchId: dbLead.branchId,
      leadId: dbLead.id,
      userId: req?.user?.id || req?.user?.sub || null,
      eventType: body.type || 'NOTE',
      title: body.event || 'Activity Logged',
      description: body.description || 'Note recorded by staff',
      actorName: body.actor || formatStaffName(req?.user),
      actorRole: req?.user?.designation || 'Staff',
      status: 'Completed',
    });

    const formatted = {
      id: saved.id,
      event: saved.title,
      description: saved.description,
      type: saved.eventType,
      timestamp: new Date(saved.createdAt).toLocaleString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      actor: saved.actorName,
      actorRole: saved.actorRole,
      status: saved.status,
    };

    return {
      success: true,
      message: 'Timeline event recorded successfully',
      data: formatted,
    };
  }

  @RequireAnyPermission('followups.view', 'leads.view')
  @Get(':id/followups')
  @ApiOperation({ summary: 'Fetch persisted lead follow-ups' })
  async getLeadFollowups(
    @Param('id') id: string,
    @Request() req?: any,
    @CurrentBranchScope() scope?: BranchScopeContext,
  ) {
    await this.verifyLeadScope(id, scope, req?.user);
    const data = this.followupsService
      ? await this.followupsService.findByLead(id, scope, req?.user)
      : [];
    return {
      success: true,
      data,
    };
  }

  @RequireAnyPermission('counseling.view', 'leads.view')
  @Get(':id/counseling')
  @ApiOperation({ summary: 'Fetch persisted lead counseling sessions' })
  async getLeadCounseling(
    @Param('id') id: string,
    @Request() req?: any,
    @CurrentBranchScope() scope?: BranchScopeContext,
  ) {
    await this.verifyLeadScope(id, scope, req?.user);
    const data = this.counselingService
      ? await this.counselingService.findByLead(id, scope, req?.user)
      : [];
    return {
      success: true,
      data,
    };
  }

  @RequireAnyPermission('meetings.view', 'counseling.view', 'leads.view')
  @Get(':id/meetings')
  @ApiOperation({ summary: 'Fetch lead meetings' })
  async getLeadMeetings(
    @Param('id') id: string,
    @CurrentBranchScope() scope?: BranchScopeContext,
    @Request() req?: any,
  ) {
    await this.verifyLeadScope(id, scope, req?.user);
    return {
      success: true,
      data: [],
    };
  }

  @RequireAnyPermission('documents.view', 'leads.view', 'admissions.view')
  @Get(':id/documents')
  @ApiOperation({ summary: 'Fetch lead uploaded documents' })
  async getLeadDocuments(
    @Param('id') id: string,
    @CurrentBranchScope() scope?: BranchScopeContext,
    @Request() req?: any,
  ) {
    await this.verifyLeadScope(id, scope, req?.user);
    return {
      success: true,
      data: [],
    };
  }

  @RequireAnyPermission('leads.view_timeline', 'leads.view', 'counseling.view')
  @Get(':id/activity-logs')
  @ApiOperation({ summary: 'Fetch lead activity logs' })
  async getLeadActivityLogs(
    @Param('id') id: string,
    @CurrentBranchScope() scope?: BranchScopeContext,
    @Request() req?: any,
  ) {
    await this.verifyLeadScope(id, scope, req?.user);
    return {
      success: true,
      data: [
        { id: '1', action: 'Lead Created', details: 'Form submission received via website API', timestamp: 'Today' },
      ],
    };
  }

  @RequireAnyPermission('leads.view', 'counseling.view', 'followups.view', 'meetings.view', 'dashboard.view')
  @Get()
  @ApiOperation({ summary: 'Get list of leads with tenant, branch, and assigned-user scoping' })
  async getLeads(
    @CurrentBranchScope() scope: BranchScopeContext,
    @Request() req?: any,
    @Query('assignedTo') assignedTo?: string,
    @Query('search') search?: string,
    @Query('branch') branch?: string,
    @Query('status') status?: string,
  ) {
    const caller = getCallerRoleFlags(req?.user, scope);
    const orgId = scope?.organizationId || req?.user?.organizationId;
    if (!orgId && !scope?.isPlatformOwner) {
      throw new ForbiddenException('Organization scope is required to list leads');
    }

    const targetBranch =
      scope && !scope.isPlatformOwner && !scope.isSuperAdmin
        ? scope.userBranchId
        : scope?.effectiveBranchId || branch;

    let dbLeads: any[] = [];
    try {
      dbLeads = await this.leadEntryRepo.getLeadsWithOccurrences({
        organizationId: orgId || '',
        branchId: targetBranch || undefined,
        isSuperAdmin: scope?.isSuperAdmin || scope?.isPlatformOwner,
        search,
      });
    } catch (e) {
      console.warn('[LeadsController] Failed to fetch database leads:', e);
    }

    const scopedImported = LeadsController.importedLeadsStore.filter((l) => {
      if (!scope?.isPlatformOwner && orgId && l.organizationId && l.organizationId !== orgId) {
        return false;
      }
      if (targetBranch && targetBranch !== 'all' && targetBranch !== 'branch-all' && targetBranch !== 'All Branches') {
        const bIdMatch = l.branchId && l.branchId.toLowerCase() === targetBranch.toLowerCase();
        const bNameMatch = l.branch && l.branch.toLowerCase().trim() === targetBranch.toLowerCase().trim();
        return Boolean(bIdMatch || bNameMatch);
      }
      return true;
    });

    const mappedDbLeads = dbLeads.map((l: any) => {
      const assignment = LeadsController.assignmentsStore.get(l.id) || LeadsController.assignmentsStore.get(l.leadNumber);
      const importedMatch = scopedImported.find(
        (il) => il.id === l.id || il.leadId === l.leadNumber || il.leadNumber === l.leadNumber,
      );
      const latestFlp = Array.isArray(l.followups) ? l.followups[0] : null;
      const latestCns = Array.isArray(l.counselingSessions) ? l.counselingSessions[0] : null;

      let effectiveCounselor = l.assignedCounselor
        ? formatStaffName(l.assignedCounselor)
        : latestCns?.counselor
          ? formatStaffName(latestCns.counselor)
          : assignment?.counselor && assignment.counselor !== 'Unassigned'
            ? assignment.counselor
            : importedMatch?.counselor && importedMatch.counselor !== 'Unassigned'
              ? importedMatch.counselor
              : 'Unassigned';

      const effectiveTelecaller = l.assignedTelecaller
        ? formatStaffName(l.assignedTelecaller)
        : assignment?.telecaller && assignment.telecaller !== 'Unassigned'
          ? assignment.telecaller
          : importedMatch?.telecaller && importedMatch.telecaller !== 'Unassigned'
            ? importedMatch.telecaller
            : 'Unassigned';

      if (
        effectiveCounselor !== 'Unassigned' &&
        effectiveTelecaller !== 'Unassigned' &&
        effectiveCounselor.toLowerCase().trim() === effectiveTelecaller.toLowerCase().trim()
      ) {
        effectiveCounselor = 'Unassigned';
      }

      const effectiveAssigned = l.assignedUser
        ? formatStaffName(l.assignedUser)
        : effectiveCounselor !== 'Unassigned'
          ? effectiveCounselor
          : effectiveTelecaller !== 'Unassigned'
            ? effectiveTelecaller
            : 'Unassigned';

      const effectiveStatus = l.status || 'Open';
      const isAdmissionReady = effectiveStatus === 'Admission Ready' || effectiveStatus === 'Converted';

      return {
        id: l.id,
        leadId: l.leadNumber,
        organizationId: l.organizationId,
        branchId: l.branchId,
        studentName: `${l.firstName} ${l.lastName || ''}`.trim(),
        mobile: l.mobile,
        email: l.email || '-',
        interestedCourse: l.interestedCourse || '-',
        course: l.interestedCourse || '-',
        counselingId: latestCns?.counselingCode || getCanonicalCounselingId(l),
        leadSource: l.leadSource || '-',
        branch: l.branch?.branchName || l.preferredBranch || 'Main Branch',
        status: effectiveStatus,
        counselingStatus: latestCns?.status === 'COMPLETED' ? 'Completed' : latestCns?.status || (isAdmissionReady ? 'Completed' : undefined),
        isCounselingCompleted: latestCns?.status === 'COMPLETED' || isAdmissionReady,
        counselingOutcome: latestCns?.outcome || (isAdmissionReady ? 'Highly Interested' : undefined),
        counselorRecommendation: latestCns?.recommendation || (isAdmissionReady ? 'Strongly Recommend' : undefined),
        nextAction: latestCns?.nextAction || (isAdmissionReady ? (effectiveStatus === 'Converted' ? 'Converted' : 'Convert to Admission') : undefined),
        counselingDate: latestCns?.scheduledDate || undefined,
        counselingMode: latestCns?.mode || undefined,
        counselingNotes: latestCns?.counselingNotes || undefined,
        feeDiscussion: latestCns?.feeDiscussion || undefined,
        followUpDate: latestFlp?.scheduledDate || importedMatch?.followUpDate || undefined,
        followUpStatus: latestFlp?.status || importedMatch?.followUpStatus || undefined,
        createdDate: new Date(l.createdAt).toLocaleDateString('en-GB'),
        duplicateCount: l.duplicateCount,
        occurrences: l.occurrences,
        firstSubmittedBy: l.firstSubmittedBy,
        assignedUserId: l.assignedUserId || null,
        assignedTelecallerId: l.assignedTelecallerId || null,
        assignedCounselorId: l.assignedCounselorId || null,
        assignedTo: effectiveAssigned,
        counselor: effectiveCounselor,
        telecaller: effectiveTelecaller,
        assignedTelecaller: effectiveTelecaller,
        fatherName: l.fatherName || '',
        motherName: l.motherName || '',
        parentName: l.fatherName || '',
        parentMobile: l.guardianMobile || '',
        guardianMobile: l.guardianMobile || '',
        dateOfBirth: l.dateOfBirth ? new Date(l.dateOfBirth).toISOString().split('T')[0] : '',
        gender: l.gender || '',
        address: l.address || '',
        city: l.city || '',
        state: l.state || '',
        pincode: l.pincode || '',
        preferredBatch: l.preferredBatch || (assignment as any)?.preferredBatch || importedMatch?.preferredBatch || '-',
        batch: l.preferredBatch || (assignment as any)?.batch || (assignment as any)?.preferredBatch || importedMatch?.batch || importedMatch?.preferredBatch || '-',
        specialization: (assignment as any)?.specialization || importedMatch?.specialization || (l as any).specialization || '',
        program: (assignment as any)?.program || importedMatch?.program || (l as any).program || '',
        qualification: l.qualification || '',
        passingYear: l.passingYear || '',
        percentage: l.percentage || '',
        whatsapp: l.whatsapp || l.mobile || '',
      };
    });

    const isDeletedLead = (l: any) => {
      const id = l.id ? String(l.id).trim() : '';
      const leadId = l.leadId || l.leadNumber ? String(l.leadId || l.leadNumber).trim() : '';
      return Boolean((id && LeadsController.deletedLeadIds.has(id)) || (leadId && LeadsController.deletedLeadIds.has(leadId)));
    };

    const dbLeadIds = new Set(mappedDbLeads.map((l: any) => l.id).filter(Boolean));
    const dbLeadNumbers = new Set(mappedDbLeads.map((l: any) => l.leadId).filter(Boolean));

    const nonDuplicateImported = scopedImported.filter((l: any) => {
      if (l.id && dbLeadIds.has(l.id)) return false;
      const num = l.leadId || l.leadNumber;
      if (num && dbLeadNumbers.has(num)) return false;
      return true;
    });

    let combinedLeads = [...mappedDbLeads, ...nonDuplicateImported]
      .map((l) => ({
        ...l,
        counselingId: l.counselingId || getCanonicalCounselingId(l),
      }))
      .filter((l) => !isDeletedLead(l));

    // Strict assigned-user isolation for dedicated non-admin staff (Telecaller / Counselor)
    if (caller.isScopedStaff && caller.userId) {
      combinedLeads = combinedLeads.filter((l: any) => {
        const uidMatches =
          l.assignedUserId === caller.userId ||
          l.assignedTelecallerId === caller.userId ||
          l.assignedCounselorId === caller.userId;
        if (uidMatches) return true;
        if (l.assignedUserId || l.assignedTelecallerId || l.assignedCounselorId) {
          return false;
        }
        return false;
      });
    }

    if (status && status !== 'All') {
      const stLower = status.toLowerCase().trim();
      combinedLeads = combinedLeads.filter((l: any) => String(l.status || '').toLowerCase() === stLower);
    }

    const scopedAssignmentsObj: Record<string, any> = {};
    for (const l of combinedLeads) {
      if (l.assignedTo && l.assignedTo !== 'Unassigned') {
        const meta = {
          assignedTo: l.assignedTo,
          assignedToRole: l.counselor !== 'Unassigned' ? 'Counselor' : 'Telecaller',
          telecaller: l.telecaller,
          assignedTelecaller: l.telecaller,
          counselor: l.counselor,
          assignedUserId: l.assignedUserId,
          assignedTelecallerId: l.assignedTelecallerId,
          assignedCounselorId: l.assignedCounselorId,
        };
        if (l.id) scopedAssignmentsObj[l.id] = meta;
        if (l.leadId) scopedAssignmentsObj[l.leadId] = meta;
      }
    }

    const actualAssignedLeads = combinedLeads.filter((l: any) => {
      const a = (l.assignedTo || '').toLowerCase().trim();
      const t = (l.telecaller || '').toLowerCase().trim();
      if ((!a || a === 'unassigned') && (!t || t === 'unassigned')) return false;
      if (assignedTo && assignedTo !== 'All') {
        const q = assignedTo.toLowerCase().trim();
        return a.includes(q) || q.includes(a) || t.includes(q) || q.includes(t);
      }
      return true;
    });

    return {
      success: true,
      message: 'Leads retrieved successfully',
      branchScope: {
        isSuperAdmin: scope?.isSuperAdmin || false,
        effectiveBranchId: targetBranch || null,
      },
      data: {
        assignments: scopedAssignmentsObj,
        assignedLeads: actualAssignedLeads,
        importedLeads: combinedLeads,
        deletedLeadIds: [],
        count: combinedLeads.length,
      },
    };
  }

  @RequirePermissions('leads.transfer')
  @Post('transfer-branch')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Super Admin cross-branch lead transfer' })
  async transferLeadsBranch(
    @CurrentBranchScope() scope: BranchScopeContext,
    @Body() body: { leadIds: string[]; targetBranch: string; remarks?: string }
  ) {
    if (!scope.isSuperAdmin) {
      throw new ForbiddenException('Only Super Admin is authorized to transfer leads between branches.');
    }

    const { leadIds = [], targetBranch, remarks } = body;
    if (!targetBranch) {
      return { success: false, message: 'Target branch is required' };
    }

    LeadsController.importedLeadsStore = LeadsController.importedLeadsStore.map((l) => {
      if (leadIds.includes(l.id) || leadIds.includes(l.leadId)) {
        return {
          ...l,
          branch: targetBranch,
          transferredAt: new Date().toISOString(),
          transferRemarks: remarks || 'Transferred by Super Admin',
        };
      }
      return l;
    });

    this.emitLeadDashboardInvalidation('lead.updated', scope);

    return {
      success: true,
      message: `Successfully transferred ${leadIds.length} lead(s) to ${targetBranch}`,
      transferredIds: leadIds,
      targetBranch,
    };
  }

  @RequireAnyPermission('leads.view', 'counseling.view', 'followups.view')
  @Get('assigned-to/:userId')
  @ApiOperation({ summary: 'Get leads assigned to a specific counselor or telecaller within tenant scope' })
  async getLeadsAssignedToUser(
    @Param('userId') userId: string,
    @Request() req?: any,
    @CurrentBranchScope() scope?: BranchScopeContext,
  ) {
    const caller = getCallerRoleFlags(req?.user, scope);
    if (caller.isScopedStaff && caller.userId && userId !== caller.userId) {
      throw new ForbiddenException('Access denied: cannot view leads assigned to another user');
    }

    const where: any = { deletedAt: null };
    if (!caller.isPlatformOwner && caller.organizationId) {
      where.organizationId = caller.organizationId;
    }
    if (!caller.isPlatformOwner && !caller.isSuperAdmin && caller.branchId && isUuid(caller.branchId)) {
      where.branchId = caller.branchId;
    }

    if (isUuid(userId)) {
      const targetUser = await this.prisma.user.findFirst({
        where: { id: userId, deletedAt: null },
        select: { organizationId: true },
      });
      if (targetUser && !caller.isPlatformOwner && caller.organizationId && targetUser.organizationId !== caller.organizationId) {
        throw new ForbiddenException('Access denied: target user belongs to a different organization');
      }
      where.OR = [
        { assignedUserId: userId },
        { assignedTelecallerId: userId },
        { assignedCounselorId: userId },
      ];
    } else {
      const resolved = caller.organizationId
        ? await validateAssigneeInOrganization(this.prisma, userId, caller.organizationId)
        : null;
      if (!resolved) {
        return { success: true, user: userId, count: 0, data: [] };
      }
      where.OR = [
        { assignedUserId: resolved.id },
        { assignedTelecallerId: resolved.id },
        { assignedCounselorId: resolved.id },
      ];
    }

    const rows = await this.prisma.lead.findMany({
      where,
      include: {
        branch: { select: { branchName: true } },
        assignedUser: { select: { id: true, firstName: true, lastName: true, email: true } },
        assignedTelecaller: { select: { id: true, firstName: true, lastName: true, email: true } },
        assignedCounselor: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const data = rows.map((r) => ({
      leadId: r.leadNumber,
      id: r.id,
      studentName: `${r.firstName} ${r.lastName || ''}`.trim(),
      status: r.status,
      branch: r.branch?.branchName || 'Main Branch',
      assignedTo: formatStaffName(r.assignedUser),
      telecaller: formatStaffName(r.assignedTelecaller),
      counselor: formatStaffName(r.assignedCounselor),
      assignedAt: r.assignedAt,
    }));

    return {
      success: true,
      user: userId,
      count: data.length,
      data,
    };
  }

  @RequireAnyPermission('leads.edit', 'followups.edit', 'counseling.edit', 'meetings.edit')
  @Put(':id')
  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update an existing lead record' })
  async updateLead(
    @Param('id') id: string,
    @Body() body: any,
    @Request() req?: any,
    @CurrentBranchScope() scope?: BranchScopeContext,
  ) {
    await this.verifyLeadScope(id, scope, req?.user);
    const caller = getCallerRoleFlags(req?.user, scope);
    const lookupWhere = buildLeadLookupWhere(id);
    let dbLead: any = null;
    try {
      dbLead = lookupWhere
        ? await this.prisma.lead.findFirst({
          where: lookupWhere,
          include: { branch: true },
        })
        : null;

      if (dbLead) {
        const rawName = body.studentName || body.firstName;
        let firstName: string | undefined = undefined;
        let lastName: string | null | undefined = undefined;
        if (rawName) {
          const parts = rawName.trim().split(' ');
          firstName = parts[0];
          lastName = parts.slice(1).join(' ') || null;
        }

        let parsedDob: Date | undefined = undefined;
        if (body.dateOfBirth) {
          const d = new Date(body.dateOfBirth);
          if (!isNaN(d.getTime())) parsedDob = d;
        }

        // Resolve optional validated assignees within lead's organization
        const assigneeUpdate: any = {};
        if (body.assignedTo || body.counselor || body.telecaller || body.assignedTelecaller) {
          const roleHint = String(body.assignedToRole || '').toLowerCase();
          const teleCandidate =
            body.telecaller ||
            body.assignedTelecaller ||
            (roleHint.includes('tele') ? body.assignedTo : null);
          const counCandidate =
            body.counselor ||
            (!roleHint.includes('tele') && body.assignedTo ? body.assignedTo : null);

          if (teleCandidate && teleCandidate !== 'Unassigned') {
            const tele = await validateAssigneeInOrganization(
              this.prisma,
              teleCandidate,
              dbLead.organizationId,
              dbLead.branchId,
              caller.isBranchAdmin || caller.isScopedStaff,
            );
            if (tele) {
              assigneeUpdate.assignedTelecallerId = tele.id;
              assigneeUpdate.assignedUserId = dbLead.assignedCounselorId || tele.id;
              assigneeUpdate.assignedAt = new Date();
            }
          }
          if (counCandidate && counCandidate !== 'Unassigned') {
            const coun = await validateAssigneeInOrganization(
              this.prisma,
              counCandidate,
              dbLead.organizationId,
              dbLead.branchId,
              caller.isBranchAdmin || caller.isScopedStaff,
            );
            if (coun) {
              assigneeUpdate.assignedCounselorId = coun.id;
              assigneeUpdate.assignedUserId = coun.id;
              assigneeUpdate.assignedAt = new Date();
            }
          }
        }

        await this.prisma.lead.update({
          where: { id: dbLead.id },
          data: {
            ...(firstName ? { firstName } : {}),
            ...(lastName !== undefined ? { lastName } : {}),
            ...(body.mobile ? { mobile: body.mobile.replace(/[^\d]/g, '') } : {}),
            ...(body.email !== undefined ? { email: body.email } : {}),
            ...(body.fatherName || body.parentName ? { fatherName: body.fatherName || body.parentName } : {}),
            ...(body.motherName !== undefined ? { motherName: body.motherName } : {}),
            ...(body.guardianMobile || body.parentMobile ? { guardianMobile: body.guardianMobile || body.parentMobile } : {}),
            ...(body.whatsapp !== undefined ? { whatsapp: body.whatsapp } : {}),
            ...(body.gender !== undefined && body.gender !== '' && body.gender !== '-' ? { gender: body.gender } : {}),
            ...(parsedDob !== undefined ? { dateOfBirth: parsedDob } : {}),
            ...(body.address !== undefined ? { address: body.address } : {}),
            ...(body.city !== undefined ? { city: body.city } : {}),
            ...(body.state !== undefined ? { state: body.state } : {}),
            ...(body.pincode !== undefined ? { pincode: body.pincode } : {}),
            ...(body.interestedCourse || body.course ? { interestedCourse: body.interestedCourse || body.course } : {}),
            ...(body.branch || body.preferredBranch ? { preferredBranch: body.branch || body.preferredBranch } : {}),
            ...(body.preferredBatch || body.batch ? { preferredBatch: body.preferredBatch || body.batch } : {}),
            ...(body.qualification || body.highestQualification ? { qualification: body.qualification || body.highestQualification } : {}),
            ...(body.passingYear !== undefined ? { passingYear: String(body.passingYear) } : {}),
            ...(body.percentage !== undefined ? { percentage: String(body.percentage) } : {}),
            ...(body.leadSource ? { leadSource: body.leadSource } : {}),
            ...(body.status ? { status: body.status } : {}),
            ...(body.notes || body.remarks ? { remarks: body.notes || body.remarks } : {}),
            ...assigneeUpdate,
          },
        });

        // Persist follow-up only if followUpDate is passed and caller did not explicitly suppress sync
        if (
          body.syncFollowup !== false &&
          (body.followUpDate || body.nextFollowUpDate) &&
          this.followupsService
        ) {
          const rawDate = body.followUpDate || body.nextFollowUpDate;
          const rawTime = body.followUpTime || body.nextFollowUpTime;
          const existingFlp = await this.prisma.leadFollowup.findFirst({
            where: { leadId: dbLead.id, deletedAt: null, status: { in: ['PENDING', 'RESCHEDULED'] } },
            orderBy: { scheduledAt: 'desc' },
          });
          if (existingFlp) {
            const tz = await getOrgTimeZone(this.prisma, dbLead.organizationId);
            const parsed = parseScheduledDateAndTime(
              rawDate,
              rawTime || existingFlp.scheduledTime || '10:00 AM',
              tz,
            );
            const dateChanged = parsed.scheduledDate !== existingFlp.scheduledDate;
            const timeChanged = Boolean(
              rawTime && String(rawTime).trim() !== String(existingFlp.scheduledTime || '').trim(),
            );
            if (dateChanged || timeChanged) {
              await this.followupsService
                .reschedule(
                  existingFlp.id,
                  {
                    newDate: rawDate,
                    newTime: rawTime || existingFlp.scheduledTime || '10:00 AM',
                    reason: body.notes || body.remarks || 'Updated via lead profile',
                  },
                  scope,
                  req?.user,
                )
                .catch(() => null);
            }
          } else {
            await this.followupsService
              .create(
                {
                  leadId: dbLead.id,
                  scheduledDate: rawDate,
                  scheduledTime: rawTime || '10:00 AM',
                  priority: body.priority || 'Medium',
                  notes: body.notes || body.remarks,
                },
                scope,
                req?.user,
              )
              .catch(() => null);
          }
        }
      }
    } catch (err) {
      if (err instanceof ForbiddenException || err instanceof NotFoundException) throw err;
      console.warn('[updateLead] Database update error:', err);
    }

    // 2. Update assignmentsStore with staff assignment, course, program, specialization, and batch metadata
    const prevAssign: any = LeadsController.assignmentsStore.get(id) || (dbLead ? (LeadsController.assignmentsStore.get(dbLead.id) || LeadsController.assignmentsStore.get(dbLead.leadNumber)) : undefined);
    let isTeleRole = (body.assignedToRole || '').toLowerCase().includes('tele');
    if (!isTeleRole && body.assignedTo && body.assignedTo !== 'Unassigned') {
      const lowerName = body.assignedTo.toLowerCase().trim();
      if (lowerName.includes('arun') || lowerName.includes('tele') || lowerName.includes('vishnu')) {
        isTeleRole = true;
      }
    }

    const telecaller =
      body.telecaller ||
      body.assignedTelecaller ||
      (isTeleRole ? body.assignedTo : '') ||
      prevAssign?.telecaller ||
      prevAssign?.assignedTelecaller ||
      (prevAssign?.assignedToRole === 'Telecaller' ? prevAssign.assignedTo : '') ||
      'Unassigned';

    let counselor =
      body.counselor && body.counselor !== 'Unassigned'
        ? body.counselor
        : !isTeleRole && body.assignedTo && body.assignedTo !== 'Unassigned'
          ? body.assignedTo
          : prevAssign?.counselor || 'Unassigned';

    if (counselor && telecaller && counselor.toLowerCase().trim() === telecaller.toLowerCase().trim()) {
      counselor = 'Unassigned';
    }

    const assignedToFinal = counselor !== 'Unassigned' ? counselor : (body.assignedTo || telecaller || prevAssign?.assignedTo || 'Unassigned');
    const assignedRoleFinal = counselor !== 'Unassigned' ? 'Counselor' : (isTeleRole ? 'Telecaller' : (body.assignedToRole || prevAssign?.assignedToRole || 'Telecaller'));

    const assignObj: any = {
      ...prevAssign,
      assignedTo: assignedToFinal,
      assignedToRole: assignedRoleFinal,
      telecaller,
      assignedTelecaller: telecaller,
      counselor,
      assignedAt: new Date().toISOString(),
      remarks: body.remarks || prevAssign?.remarks || 'Assigned via Lead conversion/update',
      specialization: body.specialization !== undefined ? (body.specialization || '').trim() : (prevAssign?.specialization || ''),
      program: body.program !== undefined ? body.program : (prevAssign?.program || ''),
      preferredBatch: body.preferredBatch !== undefined ? body.preferredBatch : (body.batch !== undefined ? body.batch : (prevAssign?.preferredBatch || '')),
      batch: body.batch !== undefined ? body.batch : (body.preferredBatch !== undefined ? body.preferredBatch : (prevAssign?.batch || '')),
      course: body.course || body.interestedCourse || prevAssign?.course || prevAssign?.interestedCourse || '',
      interestedCourse: body.interestedCourse || body.course || prevAssign?.interestedCourse || prevAssign?.course || '',
    };

    LeadsController.assignmentsStore.set(id, assignObj);
    if (body.leadId) {
      LeadsController.assignmentsStore.set(body.leadId, assignObj);
    }
    if (dbLead) {
      LeadsController.assignmentsStore.set(dbLead.id, assignObj);
      LeadsController.assignmentsStore.set(dbLead.leadNumber, assignObj);
    }
    LeadsController.saveAssignmentsToFile();

    let resultLead: any;

    // 3. Update in-memory importedLeadsStore cache
    const matchesTarget = (l: any) =>
      l.id === id ||
      l.leadId === id ||
      l.leadNumber === id ||
      (body.leadId && (l.id === body.leadId || l.leadId === body.leadId || l.leadNumber === body.leadId)) ||
      (dbLead && (l.id === dbLead.id || l.leadId === dbLead.leadNumber || l.leadNumber === dbLead.leadNumber)) ||
      (body.mobile && l.mobile && String(l.mobile).replace(/\D/g, '') === String(body.mobile).replace(/\D/g, ''));

    let matchedAny = false;
    LeadsController.importedLeadsStore = LeadsController.importedLeadsStore.map((l) => {
      if (matchesTarget(l)) {
        matchedAny = true;
        const merged = {
          ...l,
          ...body,
          id: l.id || dbLead?.id || id,
          leadId: l.leadId || dbLead?.leadNumber || body.leadId || id,
          leadNumber: l.leadNumber || dbLead?.leadNumber || body.leadNumber || id,
          fatherName: body.fatherName || body.parentName || l.fatherName,
          motherName: body.motherName !== undefined ? body.motherName : l.motherName,
          parentName: body.fatherName || body.motherName || body.parentName || l.parentName,
          dateOfBirth: body.dateOfBirth || l.dateOfBirth,
          address: body.address || l.address,
          gender: body.gender || l.gender,
          preferredMode: body.preferredMode || body.mode || body.program || l.preferredMode,
          program: body.program || body.preferredMode || l.program,
          interestedCourse: (body.interestedCourse && body.interestedCourse !== '-') ? (body.interestedCourse || body.course) : (l.interestedCourse || body.course || '-'),
          course: (body.course && body.course !== '-') ? (body.course || body.interestedCourse) : (l.course || body.interestedCourse || '-'),
          preferredBatch: body.preferredBatch || body.batch || l.preferredBatch,
          batch: body.batch || body.preferredBatch || l.batch,
          specialization: body.specialization !== undefined ? body.specialization : (l.specialization || ''),
          academicYear: body.academicYear || l.academicYear || '',
          qualification: body.qualification || body.highestQualification || l.qualification || '',
          highestQualification: body.highestQualification || body.qualification || l.highestQualification || '',
          boardUniversity: body.boardUniversity || body.board || l.boardUniversity || '',
          passingYear: body.passingYear !== undefined ? body.passingYear : l.passingYear,
          percentage: body.percentage !== undefined ? body.percentage : l.percentage,
          status: body.status || l.status,
          assignedTo: body.counselor && body.counselor !== 'Unassigned' ? body.counselor : (body.assignedTo || l.assignedTo),
          counselor: body.counselor && body.counselor !== 'Unassigned' ? body.counselor : (l.counselor || 'Unassigned'),
          counselingId: body.counselingId || l.counselingId || getCanonicalCounselingId(l || body),
          telecaller: body.telecaller && body.telecaller !== 'Unassigned' ? body.telecaller : (l.telecaller || 'Unassigned'),
          assignedTelecaller: body.assignedTelecaller && body.assignedTelecaller !== 'Unassigned' ? body.assignedTelecaller : (l.assignedTelecaller || 'Unassigned'),
        };
        if (!resultLead) resultLead = merged;
        return merged;
      }
      return l;
    });

    if (!matchedAny) {
      resultLead = {
        id: dbLead?.id || id,
        leadId: body.leadId || dbLead?.leadNumber || id,
        leadNumber: dbLead?.leadNumber || body.leadNumber || id,
        counselingId: body.counselingId || getCanonicalCounselingId(dbLead || body || { id }),
        ...body,
        fatherName: body.fatherName || body.parentName || '',
        motherName: body.motherName || '',
        parentName: body.fatherName || body.motherName || body.parentName || '',
        dateOfBirth: body.dateOfBirth || '',
        address: body.address || '',
        gender: body.gender || '',
        preferredMode: body.preferredMode || body.mode || body.program || '',
        program: body.program || body.preferredMode || '',
        interestedCourse: body.interestedCourse && body.interestedCourse !== '-' ? (body.interestedCourse || body.course) : '-',
        course: body.course && body.course !== '-' ? (body.course || body.interestedCourse) : '-',
        preferredBatch: body.preferredBatch || body.batch || '',
        batch: body.batch || body.preferredBatch || '',
        specialization: body.specialization || '',
        academicYear: body.academicYear || '',
        qualification: body.qualification || body.highestQualification || '',
        highestQualification: body.highestQualification || body.qualification || '',
        boardUniversity: body.boardUniversity || body.board || '',
        passingYear: body.passingYear || '',
        percentage: body.percentage || '',
      };
      LeadsController.importedLeadsStore.unshift(resultLead);
    }
    LeadsController.saveLeadsCacheToFile();

    // 4. Trigger notification if assignedTo was updated to a valid staff member
    if (body.assignedTo && body.assignedTo !== 'Unassigned') {
      await this.triggerLeadAssignmentNotifications({
        leadIds: [id],
        assignedTo: body.assignedTo,
        assignedUserIds: body.assignedUserIds,
        assignedToRole: body.assignedToRole,
        remarks: body.remarks || 'Assigned via Lead update',
        leads: [resultLead],
        reqUser: req?.user,
        isReassignment: true,
      });
    }

    // 5. If status is Admission Ready or Converted, sync to AdmissionsService
    if (body.status === 'Admission Ready' || body.status === 'Converted') {
      try {
        await this.admissionsService.createAdmission({
          leadId: resultLead.leadId || id,
          studentName: resultLead.studentName || body.studentName,
          mobile: resultLead.mobile || body.mobile,
          email: resultLead.email || body.email,
          course: resultLead.interestedCourse || body.interestedCourse,
          branch: resultLead.branch || body.branch || 'V-TECH SOLUTIONS',
          assignedCounselor: resultLead.counselor || body.counselor || 'Ram s',
          remarks: body.remarks || 'Lead ready for admission enrollment',
          status: 'New',
        });
      } catch (e) { }
    }

    const followUpCompleted =
      String(body.followUpStatus || '').toLowerCase() === 'completed' ||
      String(body.outcome || '').toLowerCase().includes('completed');
    if (followUpCompleted) {
      this.emitLeadDashboardInvalidation(
        'followup.completed',
        scope,
        dbLead?.organizationId || resultLead?.organizationId,
        dbLead?.branchId || resultLead?.branchId,
        Array.isArray(body.assignedUserIds) ? body.assignedUserIds : undefined,
      );
    }
    this.emitLeadDashboardInvalidation(
      'lead.updated',
      scope,
      dbLead?.organizationId || resultLead?.organizationId,
      dbLead?.branchId || resultLead?.branchId,
      Array.isArray(body.assignedUserIds) ? body.assignedUserIds : undefined,
    );

    return {
      success: true,
      message: `Lead ${id} updated successfully`,
      data: resultLead,
    };
  }

  @RequireAnyPermission('leads.create', 'leads.add_single')
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a single new lead record' })
  async createLead(
    @Request() req: any,
    @Body() body: any,
    @CurrentBranchScope() scope?: BranchScopeContext,
  ) {
    if (scope && !scope.isPlatformOwner && !scope.isSuperAdmin && (body.branch || body.branchId)) {
      await assertOrgAndBranchAccess(scope, scope.organizationId, body.branchId || body.branch, this.prisma);
    }
    const rawName = (body.studentName || body.firstName || body.name || 'Student Lead').trim();
    const nameParts = rawName.split(' ');
    const firstName = nameParts[0] || 'Student';
    const lastName = nameParts.slice(1).join(' ') || body.lastName || '';
    const cleanMobile = (body.mobile || '').replace(/[^\d]/g, '');

    const userId = req.user?.sub || req.user?.id;
    const organizationId = scope?.organizationId || req.user?.organizationId;
    if (!organizationId || !userId) {
      throw new ForbiddenException('Authenticated organization context is required');
    }

    let branchId =
      scope && !scope.isPlatformOwner && !scope.isSuperAdmin
        ? scope.userBranchId
        : scope?.effectiveBranchId || req.user?.branchId;

    if (!branchId && body.branchId) {
      branchId = body.branchId;
    }

    if (!branchId && body.branch) {
      const allBranches = await this.prisma.branch.findMany({ where: { organizationId, deletedAt: null } });
      const rawBranchStr = body.branch.toLowerCase().trim();
      const matched = allBranches.find((b) => {
        if (b.id === body.branch) return true;
        const bName = b.branchName.toLowerCase().trim();
        const bCode = (b.branchCode || '').toLowerCase().trim();
        if (bName === rawBranchStr || bCode === rawBranchStr) return true;
        if (rawBranchStr.includes(bName) || bName.includes(rawBranchStr)) return true;
        if ((rawBranchStr.includes('v-tech') || rawBranchStr.includes('vtech') || rawBranchStr.includes('tech') || rawBranchStr.includes('solutions')) &&
          (bName.includes('v-tech') || bName.includes('vtech') || bCode === 'vg3')) return true;
        if ((rawBranchStr.includes('vvfgc') || rawBranchStr.includes('vg1')) && (bName.includes('vvfgc') || bCode === 'vg1')) return true;
        if ((rawBranchStr.includes('vsfgc') || rawBranchStr.includes('vg2')) && (bName.includes('vsfgc') || bCode === 'vg2')) return true;
        return false;
      });
      if (matched) {
        branchId = matched.id;
      }
    }

    if (!branchId) {
      const defaultBranch = await this.prisma.branch.findFirst({ where: { organizationId, deletedAt: null } });
      if (!defaultBranch) {
        throw new BadRequestException('No active branch configured in organization');
      }
      branchId = defaultBranch.id;
    }

    const branchRecord = branchId ? await this.prisma.branch.findUnique({ where: { id: branchId } }) : null;
    const resolvedBranchName = branchRecord?.branchName || body.branch || 'V-TECH SOLUTIONS';

    let createdDbLead: any = null;

    const caller = getCallerRoleFlags(req?.user, scope);
    const isTelecallerRole = (body.assignedToRole || '').toLowerCase().includes('tele');
    const isCounselorRole = (body.assignedToRole || '').toLowerCase().includes('counsel');
    const initialAssigned = body.assignedTo && body.assignedTo !== 'Unassigned' ? body.assignedTo : 'Unassigned';

    const initialTele =
      body.telecaller && body.telecaller !== 'Unassigned'
        ? body.telecaller
        : body.assignedTelecaller && body.assignedTelecaller !== 'Unassigned'
          ? body.assignedTelecaller
          : isTelecallerRole && initialAssigned !== 'Unassigned'
            ? initialAssigned
            : 'Unassigned';

    const initialCoun =
      body.counselor && body.counselor !== 'Unassigned'
        ? body.counselor
        : isCounselorRole && initialAssigned !== 'Unassigned'
          ? initialAssigned
          : 'Unassigned';

    const teleAssignee =
      initialTele !== 'Unassigned'
        ? await validateAssigneeInOrganization(
          this.prisma,
          initialTele,
          organizationId,
          branchId,
          caller.isBranchAdmin || caller.isScopedStaff,
        )
        : null;
    const counAssignee =
      initialCoun !== 'Unassigned'
        ? await validateAssigneeInOrganization(
          this.prisma,
          initialCoun,
          organizationId,
          branchId,
          caller.isBranchAdmin || caller.isScopedStaff,
        )
        : null;
    const primaryAssigneeId = counAssignee?.id || teleAssignee?.id || null;

    if (cleanMobile && userId) {
      try {
        let existingLead = await this.prisma.lead.findFirst({
          where: { organizationId, mobile: cleanMobile, deletedAt: null },
        });

        if (existingLead) {
          if ((this.prisma as any)?.leadOccurrence?.create) {
            await this.prisma.leadOccurrence.create({
              data: {
                primaryLeadId: existingLead.id,
                organizationId,
                branchId,
                submittedBy: userId,
                mobile: cleanMobile,
                leadSource: body.leadSource && body.leadSource.trim() !== '' ? body.leadSource : '-',
                submissionType: 'DUPLICATE',
              },
            });
          }
          createdDbLead = existingLead;
        } else {
          const count = await this.prisma.lead.count({ where: { organizationId } });
          const leadNumber = body.leadId || `LEAD-${1001 + count}`;

          let parsedDob: Date | null = null;
          if (body.dateOfBirth) {
            const d = new Date(body.dateOfBirth);
            if (!isNaN(d.getTime())) parsedDob = d;
          }

          createdDbLead = await this.prisma.lead.create({
            data: {
              organizationId,
              branchId,
              leadNumber,
              firstName,
              lastName: lastName || null,
              mobile: cleanMobile,
              email: body.email && body.email !== '-' ? body.email.toLowerCase().trim() : null,
              fatherName: body.fatherName || body.parentName || null,
              motherName: body.motherName || null,
              whatsapp: body.whatsapp || null,
              gender: body.gender || null,
              dateOfBirth: parsedDob,
              address: body.address || null,
              interestedCourse: body.interestedCourse && body.interestedCourse.trim() !== '' ? body.interestedCourse : '-',
              leadSource: body.leadSource && body.leadSource.trim() !== '' ? body.leadSource : '-',
              status: body.status || 'Open',
              remarks: body.notes || body.remarks || null,
              createdBy: userId,
              assignedUserId: primaryAssigneeId,
              assignedTelecallerId: teleAssignee?.id || null,
              assignedCounselorId: counAssignee?.id || null,
              assignedAt: primaryAssigneeId ? new Date() : null,
            },
          });

          if ((this.prisma as any)?.leadOccurrence?.create) {
            await this.prisma.leadOccurrence.create({
              data: {
                primaryLeadId: createdDbLead.id,
                organizationId,
                branchId,
                submittedBy: userId,
                mobile: cleanMobile,
                leadSource: body.leadSource && body.leadSource.trim() !== '' ? body.leadSource : '-',
                submissionType: 'PRIMARY',
              },
            });
          }

          await createTimelineEvent(this.prisma, {
            organizationId,
            branchId,
            leadId: createdDbLead.id,
            userId,
            eventType: 'CREATED',
            title: 'Lead Created in System',
            description: `Lead created for ${createdDbLead.interestedCourse} at ${resolvedBranchName}.`,
            actorName: formatStaffName(req?.user),
            actorRole: req?.user?.designation || 'Staff',
          });

          if ((body.followUpDate || body.nextFollowUpDate) && this.followupsService) {
            await this.followupsService
              .create(
                {
                  leadId: createdDbLead.id,
                  scheduledDate: body.followUpDate || body.nextFollowUpDate,
                  scheduledTime: body.followUpTime || '10:00 AM',
                  priority: body.priority || 'Medium',
                  assignedUserId: teleAssignee?.id || primaryAssigneeId || undefined,
                  notes: body.notes || body.remarks,
                },
                scope,
                req?.user,
              )
              .catch(() => null);
          }
        }
      } catch (err) {
        if (err instanceof ForbiddenException || err instanceof NotFoundException) throw err;
        console.error('[createLead] Failed to persist lead in PostgreSQL database:', err);
      }
    }

    const cleanCourse = body.interestedCourse && body.interestedCourse.trim() !== '' ? body.interestedCourse.trim() : (body.course && body.course.trim() !== '' ? body.course.trim() : '-');
    const cleanSpecialization = (body.specialization || '').trim();
    const cleanProgram = (body.program || body.preferredMode || '').trim();
    const cleanBatch = (body.preferredBatch || body.batch || '').trim();

    const responseLead = {
      ...body,
      studentName: rawName,
      mobile: cleanMobile || body.mobile,
      email: body.email || '-',
      fatherName: body.fatherName || body.parentName || '',
      motherName: body.motherName || '',
      parentName: body.fatherName || body.motherName || body.parentName || '',
      whatsapp: body.whatsapp || '',
      gender: body.gender || '',
      address: body.address || '',
      interestedCourse: cleanCourse,
      course: cleanCourse,
      specialization: cleanSpecialization,
      program: cleanProgram,
      preferredBatch: cleanBatch,
      batch: cleanBatch,
      leadSource: body.leadSource && body.leadSource.trim() !== '' ? body.leadSource : '-',
      assignedTo: initialAssigned,
      telecaller: initialTele,
      assignedTelecaller: initialTele,
      counselor: initialCoun,
      status: body.status || 'Open',
      priority: body.priority || 'Medium',
      createdDate: new Date().toLocaleDateString('en-GB'),
      notes: body.notes || '',
      id: createdDbLead?.id || body.id || `lead-${Date.now()}`,
      leadId: createdDbLead?.leadNumber || body.leadId || `LEAD-${Math.floor(1000 + Math.random() * 9000)}`,
      branch: resolvedBranchName,
      branchId,
      organizationId,
    };

    const assignMeta: any = {
      assignedTo: initialAssigned,
      assignedToRole: body.assignedToRole || (isTelecallerRole ? 'Telecaller' : 'Counselor'),
      telecaller: initialTele,
      assignedTelecaller: initialTele,
      counselor: initialCoun,
      assignedAt: new Date().toISOString(),
      remarks: initialAssigned !== 'Unassigned' ? 'Assigned on lead creation' : 'Created lead',
      specialization: cleanSpecialization,
      program: cleanProgram,
      preferredBatch: cleanBatch,
      batch: cleanBatch,
      course: cleanCourse,
      interestedCourse: cleanCourse,
    };

    LeadsController.assignmentsStore.set(responseLead.id, assignMeta);
    if (responseLead.leadId) {
      LeadsController.assignmentsStore.set(responseLead.leadId, assignMeta);
    }
    if (createdDbLead?.id) {
      LeadsController.assignmentsStore.set(createdDbLead.id, assignMeta);
    }
    if (createdDbLead?.leadNumber) {
      LeadsController.assignmentsStore.set(createdDbLead.leadNumber, assignMeta);
    }
    LeadsController.saveAssignmentsToFile();

    LeadsController.importedLeadsStore.unshift(responseLead);

    // Trigger notification if assignedTo was set on creation
    if (body.assignedTo && body.assignedTo !== 'Unassigned') {
      await this.triggerLeadAssignmentNotifications({
        leadIds: [createdDbLead?.id || responseLead.id],
        assignedTo: body.assignedTo,
        assignedUserIds: body.assignedUserIds,
        assignedToRole: body.assignedToRole,
        remarks: 'Assigned on lead creation',
        leads: [responseLead],
        reqUser: req?.user,
        isReassignment: false,
      });
    }

    this.emitLeadDashboardInvalidation(
      'lead.created',
      scope,
      organizationId,
      branchId,
      Array.isArray(body.assignedUserIds) ? body.assignedUserIds : undefined,
    );

    return {
      success: true,
      message: 'Lead created successfully',
      data: responseLead,
    };
  }

  @RequirePermissions('leads.delete')
  @Delete('clear-all')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Remove all leads from all panels and database' })
  async clearAllLeads(@CurrentBranchScope() scope?: BranchScopeContext) {
    if (scope && !scope.isSuperAdmin && !scope.isPlatformOwner) {
      throw new ForbiddenException('Only Super Admin can clear all leads.');
    }
    LeadsController.importedLeadsStore = [];
    LeadsController.assignmentsStore.clear();
    LeadsController.deletedLeadIds.clear();

    try {
      await this.leadEntryRepo.deleteAllLeads();
    } catch (e) {
      console.warn('[LeadsController] DB deleteAllLeads failed:', e);
    }

    this.emitLeadDashboardInvalidation('lead.updated', scope);

    return {
      success: true,
      message: 'All leads have been removed from all panels and database.',
    };
  }

  @RequirePermissions('leads.delete')
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a lead by ID' })
  async deleteLead(
    @Param('id') id: string,
    @CurrentBranchScope() scope?: BranchScopeContext,
    @Request() req?: any,
  ) {
    await this.verifyLeadScope(id, scope, req?.user);
    const registerId = (val: string) => {
      if (!val) return;
      const s = String(val).trim();
      LeadsController.deletedLeadIds.add(s);
      LeadsController.assignmentsStore.delete(s);
      const rawNum = s.replace(/^LEAD-?/i, '');
      if (rawNum) {
        LeadsController.deletedLeadIds.add(rawNum);
        LeadsController.deletedLeadIds.add(`LEAD-${rawNum}`);
      }
    };

    registerId(id);

    const foundInImported = LeadsController.importedLeadsStore.find(
      (l) => l.id === id || l.leadId === id || (id && (l.id?.includes(id) || l.leadId?.includes(id)))
    );
    if (foundInImported) {
      if (foundInImported.id) registerId(foundInImported.id);
      if (foundInImported.leadId) registerId(foundInImported.leadId);
    }

    LeadsController.importedLeadsStore = LeadsController.importedLeadsStore.filter(
      (l) => l.id !== id && l.leadId !== id,
    );

    try {
      const lookupWhere = buildLeadLookupWhere(id);
      const dbLead = lookupWhere
        ? await this.prisma.lead.findFirst({ where: lookupWhere })
        : null;
      if (dbLead) {
        registerId(dbLead.id);
        if (dbLead.leadNumber) registerId(dbLead.leadNumber);
      }
      await this.leadEntryRepo.deleteLead(id, scope?.organizationId || undefined);
    } catch (e) {
      console.warn('[LeadsController] DB delete lead failed:', e);
    }

    this.emitLeadDashboardInvalidation('lead.updated', scope);

    return {
      success: true,
      message: `Lead ${id} deleted successfully`,
      data: { id, deletedLeadIds: Array.from(LeadsController.deletedLeadIds) },
    };
  }

  @RequirePermissions('leads.delete')
  @Delete()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Bulk delete leads by IDs' })
  async bulkDeleteLeads(
    @Body() body: { leadIds: string[] },
    @CurrentBranchScope() scope?: BranchScopeContext,
    @Request() req?: any,
  ) {
    const ids = body.leadIds || [];
    for (const id of ids) {
      await this.verifyLeadScope(id, scope, req?.user);
    }
    const registerId = (val: string) => {
      if (!val) return;
      const s = String(val).trim();
      LeadsController.deletedLeadIds.add(s);
      LeadsController.assignmentsStore.delete(s);
      const rawNum = s.replace(/^LEAD-?/i, '');
      if (rawNum) {
        LeadsController.deletedLeadIds.add(rawNum);
        LeadsController.deletedLeadIds.add(`LEAD-${rawNum}`);
      }
    };

    for (const id of ids) {
      registerId(id);

      const foundInImported = LeadsController.importedLeadsStore.find(
        (l) => l.id === id || l.leadId === id
      );
      if (foundInImported) {
        if (foundInImported.id) registerId(foundInImported.id);
        if (foundInImported.leadId) registerId(foundInImported.leadId);
      }

      try {
        const lookupWhere = buildLeadLookupWhere(id);
        const dbLead = lookupWhere
          ? await this.prisma.lead.findFirst({ where: lookupWhere })
          : null;
        if (dbLead) {
          registerId(dbLead.id);
          if (dbLead.leadNumber) registerId(dbLead.leadNumber);
        }
      } catch (e) { }
    }

    LeadsController.importedLeadsStore = LeadsController.importedLeadsStore.filter(
      (l) => !ids.includes(l.id) && !ids.includes(l.leadId),
    );

    await Promise.all(
      ids.map((id) => this.leadEntryRepo.deleteLead(id, scope?.organizationId || undefined).catch(() => null))
    );

    this.emitLeadDashboardInvalidation('lead.updated', scope);

    return {
      success: true,
      message: `Successfully deleted ${ids.length} leads`,
      deletedIds: ids,
      deletedLeadIds: Array.from(LeadsController.deletedLeadIds),
    };
  }

  private async triggerLeadAssignmentNotifications(params: {
    leadIds: string[];
    assignedTo: string;
    assignedUserIds?: string[];
    assignedToRole?: string;
    remarks?: string;
    leads?: any[];
    reqUser?: any;
    isReassignment?: boolean;
  }) {
    if (!params.assignedTo || params.assignedTo === 'Unassigned') return;

    try {
      const targetNames = params.assignedTo.split(',').map((s) => s.trim()).filter(Boolean);
      const allUsers = await this.prisma.user.findMany({
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          organizationId: true,
          branchId: true,
        },
      });

      const resolvedUsers: Array<{ id: string; organizationId: string; branchId?: string | null; name: string }> = [];

      // Check explicit IDs
      if (params.assignedUserIds && Array.isArray(params.assignedUserIds)) {
        for (const uid of params.assignedUserIds) {
          const u = allUsers.find((x) => x.id === uid);
          if (u && !resolvedUsers.some((ru) => ru.id === u.id)) {
            resolvedUsers.push({
              id: u.id,
              organizationId: u.organizationId,
              branchId: u.branchId,
              name: `${u.firstName || ''} ${u.lastName || ''}`.trim(),
            });
          }
        }
      }

      // Check name / email matching
      for (const name of targetNames) {
        const lower = name.toLowerCase().trim();
        const matched = allUsers.find((u) => {
          if (u.id === name) return true;
          if (u.email && u.email.toLowerCase() === lower) return true;
          const fullName = `${u.firstName || ''} ${u.lastName || ''}`.trim().toLowerCase();
          const reverseName = `${u.lastName || ''} ${u.firstName || ''}`.trim().toLowerCase();
          return (
            fullName === lower ||
            reverseName === lower ||
            (u.firstName && u.firstName.toLowerCase() === lower) ||
            (fullName && (fullName.startsWith(lower) || lower.startsWith(fullName))) ||
            (fullName && (fullName.includes(lower) || lower.includes(fullName)))
          );
        });

        if (matched && !resolvedUsers.some((ru) => ru.id === matched.id)) {
          resolvedUsers.push({
            id: matched.id,
            organizationId: matched.organizationId,
            branchId: matched.branchId,
            name: `${matched.firstName || ''} ${matched.lastName || ''}`.trim(),
          });
        }
      }

      if (resolvedUsers.length === 0) {
        console.warn(`[triggerLeadAssignmentNotifications] Could not resolve user for: ${params.assignedTo}`);
        return;
      }

      const assignedBy = params.reqUser?.firstName
        ? `${params.reqUser.firstName} ${params.reqUser.lastName || ''}`.trim()
        : 'Branch Admin';

      for (const targetUser of resolvedUsers) {
        if (params.leadIds.length > 3) {
          const firstId = params.leadIds[0];
          const firstLookup = buildLeadLookupWhere(firstId);
          const firstDbLead = firstLookup
            ? await this.prisma.lead.findFirst({
              where: {
                ...firstLookup,
                organizationId: targetUser.organizationId,
              },
            })
            : null;
          // Batch summary notification
          await this.notificationsService.notifyLeadAssignment({
            targetUserId: targetUser.id,
            organizationId: targetUser.organizationId,
            branchId: targetUser.branchId,
            leadId: firstDbLead?.id && isUuid(firstDbLead.id) ? firstDbLead.id : isUuid(firstId) ? firstId : undefined,
            leadNumber: firstDbLead?.leadNumber || firstId,
            studentName: `${params.leadIds.length} leads`,
            batchCount: params.leadIds.length,
            assignedBy,
            isReassignment: params.isReassignment,
          });
        } else {
          // Specific notification per lead
          for (const id of params.leadIds) {
            const lookupWhere = buildLeadLookupWhere(id);
            const dbLead = lookupWhere
              ? await this.prisma.lead.findFirst({
                where: {
                  ...lookupWhere,
                  organizationId: targetUser.organizationId,
                },
              })
              : null;
            const storeLead =
              LeadsController.importedLeadsStore.find((l) => l.id === id || l.leadId === id) ||
              (params.leads && Array.isArray(params.leads)
                ? params.leads.find((l: any) => l.id === id || l.leadId === id)
                : null);

            const leadNumber = dbLead?.leadNumber || storeLead?.leadId || storeLead?.leadNumber || id;
            const resolvedLeadUuid =
              dbLead?.id && isUuid(dbLead.id)
                ? dbLead.id
                : isUuid(id)
                  ? id
                  : undefined;
            const studentName = dbLead?.firstName
              ? `${dbLead.firstName} ${dbLead.lastName || ''}`.trim()
              : (storeLead?.studentName || storeLead?.firstName || 'Student Lead');
            const courseName =
              dbLead?.interestedCourse || storeLead?.interestedCourse || storeLead?.course || 'Selected Course';
            const organizationId = dbLead?.organizationId || targetUser.organizationId;
            const branchId = dbLead?.branchId || targetUser.branchId;

            await this.notificationsService.notifyLeadAssignment({
              targetUserId: targetUser.id,
              organizationId,
              branchId,
              leadId: resolvedLeadUuid,
              leadNumber,
              studentName,
              courseName,
              assignedBy,
              isReassignment: params.isReassignment,
            });
          }
        }
      }
    } catch (err: any) {
      console.error('[triggerLeadAssignmentNotifications] Error dispatching notifications:', err);
    }
  }

  private async persistLeadAssignmentsInDb(params: {
    leadIds: string[];
    assignedTo: string;
    assignedUserIds?: string[];
    assignedToRole?: string;
    remarks: string;
    isReassignment: boolean;
    reqUser: any;
    scope?: BranchScopeContext;
  }) {
    const caller = getCallerRoleFlags(params.reqUser, params.scope);
    const orgId = params.scope?.organizationId || params.reqUser?.organizationId;
    if (!orgId) {
      throw new ForbiddenException('Organization context is required to assign leads');
    }

    for (const id of params.leadIds) {
      await this.verifyLeadScope(id, params.scope, params.reqUser);
    }

    const assigneeSpec =
      Array.isArray(params.assignedUserIds) && params.assignedUserIds.length > 0
        ? params.assignedUserIds[0]
        : params.assignedTo;

    const validatedAssignee = await validateAssigneeInOrganization(
      this.prisma,
      assigneeSpec,
      orgId,
      caller.isBranchAdmin || caller.isScopedStaff ? caller.branchId : null,
      caller.isBranchAdmin || caller.isScopedStaff,
    );

    let isTeleRole = (params.assignedToRole || '').toLowerCase().includes('tele');
    if (!isTeleRole && params.assignedTo && params.assignedTo !== 'Unassigned') {
      const lower = params.assignedTo.toLowerCase().trim();
      if (lower.includes('arun') || lower.includes('tele') || lower.includes('vishnu')) {
        isTeleRole = true;
      }
    }
    const assignedRole = isTeleRole ? 'Telecaller' : 'Counselor';
    const assigneeName = validatedAssignee?.fullName || params.assignedTo || 'Staff Member';
    const assignedAt = new Date();
    const scopedAssignmentsOut: Record<string, any> = {};

    for (const id of params.leadIds) {
      const lookupWhere = buildLeadLookupWhere(id);
      const dbLead = lookupWhere
        ? await this.prisma.lead.findFirst({ where: lookupWhere })
        : null;
      if (!dbLead) continue;

      const updateData: any = {
        assignedAt,
        remarks: `Assigned to ${assigneeName}`,
      };
      if (validatedAssignee) {
        updateData.assignedUserId = validatedAssignee.id;
        if (isTeleRole) {
          updateData.assignedTelecallerId = validatedAssignee.id;
          if (dbLead.assignedCounselorId === validatedAssignee.id) {
            updateData.assignedCounselorId = null;
          }
        } else {
          updateData.assignedCounselorId = validatedAssignee.id;
        }
      }

      await this.prisma.lead.update({
        where: { id: dbLead.id },
        data: updateData,
      });

      await createTimelineEvent(this.prisma, {
        organizationId: dbLead.organizationId,
        branchId: dbLead.branchId,
        leadId: dbLead.id,
        userId: validatedAssignee?.id || caller.userId || null,
        eventType: isTeleRole ? 'ASSIGNED_TELECALLER' : 'ASSIGNED_COUNSELOR',
        title: `Lead ${params.isReassignment ? 'Reassigned' : 'Assigned'} to ${assignedRole}`,
        description: `${params.remarks} (${assigneeName})`,
        actorName: formatStaffName(params.reqUser),
        actorRole: params.reqUser?.designation || 'Admin',
      });

      const meta = {
        assignedTo: assigneeName,
        assignedToRole: assignedRole,
        assignedUserId: validatedAssignee?.id || null,
        telecaller: isTeleRole ? assigneeName : undefined,
        counselor: !isTeleRole ? assigneeName : undefined,
        assignedAt: assignedAt.toISOString(),
        remarks: params.remarks,
      };
      scopedAssignmentsOut[dbLead.id] = meta;
      scopedAssignmentsOut[dbLead.leadNumber] = meta;
      LeadsController.assignmentsStore.set(dbLead.id, meta as any);
      LeadsController.assignmentsStore.set(dbLead.leadNumber, meta as any);
    }

    return {
      assignedRole,
      assigneeName,
      assignedAt: assignedAt.toISOString(),
      validatedUserId: validatedAssignee?.id || null,
      scopedAssignmentsOut,
    };
  }

  @RequireAnyPermission('leads.assign', 'counseling.assign')
  @Post('assign')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Assign or reassign leads to a staff member (Counselor or Telecaller)' })
  async assignLeads(
    @Request() req: any,
    @Body() body: {
      leadIds?: string[];
      leadId?: string;
      assignedTo: string;
      assignedUserIds?: string[];
      assignedToRole?: string;
      remarks?: string;
      leads?: any[];
    },
    @CurrentBranchScope() scope?: BranchScopeContext,
  ) {
    const leadIds = body.leadIds || (body.leadId ? [body.leadId] : []);
    const res = await this.persistLeadAssignmentsInDb({
      leadIds,
      assignedTo: body.assignedTo || 'Staff Member',
      assignedUserIds: body.assignedUserIds,
      assignedToRole: body.assignedToRole,
      remarks: body.remarks || 'Lead assigned via console',
      isReassignment: false,
      reqUser: req?.user,
      scope,
    });

    await this.triggerLeadAssignmentNotifications({
      leadIds,
      assignedTo: res.assigneeName,
      assignedUserIds: res.validatedUserId ? [res.validatedUserId] : body.assignedUserIds,
      assignedToRole: res.assignedRole,
      remarks: body.remarks,
      leads: body.leads,
      reqUser: req?.user,
      isReassignment: false,
    });

    this.emitLeadDashboardInvalidation(
      'lead.updated',
      scope,
      scope?.organizationId,
      scope?.userBranchId || scope?.effectiveBranchId,
      res.validatedUserId ? [res.validatedUserId] : undefined,
    );

    return {
      success: true,
      message: `Successfully assigned ${leadIds.length || 1} lead(s) to ${res.assigneeName}`,
      data: {
        leadIds,
        assignedTo: res.assigneeName,
        assignedToRole: res.assignedRole,
        assignedAt: res.assignedAt,
        remarks: body.remarks || 'Lead assigned via console',
        assignments: res.scopedAssignmentsOut,
      },
    };
  }

  @RequireAnyPermission('leads.assign', 'counseling.assign')
  @Post('reassign')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reassign single or multiple leads' })
  async reassignLeads(
    @Request() req: any,
    @Body() body: {
      leadIds?: string[];
      leadId?: string;
      assignedTo: string;
      assignedUserIds?: string[];
      assignedToRole?: string;
      notes?: string;
      leads?: any[];
    },
    @CurrentBranchScope() scope?: BranchScopeContext,
  ) {
    const leadIds = body.leadIds || (body.leadId ? [body.leadId] : []);
    const res = await this.persistLeadAssignmentsInDb({
      leadIds,
      assignedTo: body.assignedTo || 'Staff Member',
      assignedUserIds: body.assignedUserIds,
      assignedToRole: body.assignedToRole,
      remarks: body.notes || 'Lead reassigned',
      isReassignment: true,
      reqUser: req?.user,
      scope,
    });

    await this.triggerLeadAssignmentNotifications({
      leadIds,
      assignedTo: res.assigneeName,
      assignedUserIds: res.validatedUserId ? [res.validatedUserId] : body.assignedUserIds,
      assignedToRole: res.assignedRole,
      remarks: body.notes,
      leads: body.leads,
      reqUser: req?.user,
      isReassignment: true,
    });

    this.emitLeadDashboardInvalidation(
      'lead.updated',
      scope,
      scope?.organizationId,
      scope?.userBranchId || scope?.effectiveBranchId,
      res.validatedUserId ? [res.validatedUserId] : undefined,
    );

    return {
      success: true,
      message: `Lead(s) reassigned to ${res.assigneeName}`,
      data: {
        leadIds,
        assignedTo: res.assigneeName,
        notes: body.notes || 'Lead reassigned',
        timestamp: res.assignedAt,
        assignments: res.scopedAssignmentsOut,
      },
    };
  }
}
