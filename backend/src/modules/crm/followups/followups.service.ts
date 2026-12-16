import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  Optional,
  forwardRef,
} from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { BranchScopeContext } from '../../../common/decorators/branch-scope.decorator';
import { assertOrgAndBranchAccess, isSameBranch } from '../../../common/utils/tenant-scope.util';
import { DashboardEventsService } from '../../../websocket/dashboard-events.service';
import { formatDateKey } from '../../reporting/dashboard/utils/dashboard-date.util';
import { AdmissionsService } from '../../admissions/admissions/admissions.service';
import { CounselingService } from '../counselor/counseling.service';
import {
  formatStaffName,
  getCallerRoleFlags,
  getOrgTimeZone,
  isUuid,
  parseScheduledDateAndTime,
  resolveScopedLeadOrThrow,
  validateAssigneeInOrganization,
} from '../shared/crm-workflow.helper';
import {
  AddFollowupNoteDto,
  CancelFollowupDto,
  CompleteFollowupDto,
  CreateFollowupDto,
  RescheduleFollowupDto,
  UpdateFollowupDto,
} from './dto/followups.dto';

function resolveFollowupCode(leadNumber?: string | null): string {
  const raw = String(leadNumber || '')
    .replace(/^LEAD-(BULK-)?/i, '')
    .replace(/^LEAD-?/i, '')
    .trim();
  return raw && !isUuid(raw) ? `FLP-${raw}` : `FLP-${Math.floor(1000 + Math.random() * 9000)}`;
}

@Injectable()
export class FollowupsService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly counselingService?: CounselingService,
    @Optional()
    @Inject(forwardRef(() => AdmissionsService))
    private readonly admissionsService?: AdmissionsService,
    @Optional() private readonly dashboardEvents?: DashboardEventsService,
  ) {}

  private mapFollowupRecord(row: any, timezone: string) {
    const lead = row.lead;
    const todayKey = formatDateKey(new Date(), timezone);
    const dbStatus = String(row.status || 'PENDING').toUpperCase();
    const sDateKey = row.scheduledDate || formatDateKey(row.scheduledAt, timezone);

    let uiStatus: string = 'Upcoming';
    if (dbStatus === 'COMPLETED') uiStatus = 'Completed';
    else if (dbStatus === 'CANCELLED') uiStatus = 'Cancelled';
    else if (dbStatus === 'MISSED') uiStatus = 'Missed';
    else if (sDateKey < todayKey) uiStatus = 'Overdue';
    else if (sDateKey === todayKey) uiStatus = "Today's";
    else uiStatus = 'Upcoming';

    const assignedName = formatStaffName(row.assignedUser || lead?.assignedTelecaller || lead?.assignedUser);
    const counselorName = formatStaffName(lead?.assignedCounselor);
    const studentName = lead
      ? `${lead.firstName || ''} ${lead.lastName || ''}`.trim() || 'Student'
      : 'Student';

    const notesLog = Array.isArray(row.notesLog) ? row.notesLog : [];
    const fallbackNoteList =
      notesLog.length > 0
        ? notesLog
        : row.notes
          ? [
              {
                id: `note-${row.id}`,
                user: assignedName,
                date: new Date(row.createdAt).toLocaleDateString('en-GB'),
                time: new Date(row.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                content: row.notes,
              },
            ]
          : [];

    return {
      id: row.id,
      followupId: row.followupCode || resolveFollowupCode(lead?.leadNumber),
      leadId: lead?.leadNumber || row.leadId,
      leadUuid: row.leadId,
      organizationId: row.organizationId,
      branchId: row.branchId,
      branch: row.branch?.branchName || lead?.preferredBranch || 'Main Branch',
      studentName,
      mobile: lead?.mobile || '',
      whatsapp: lead?.whatsapp || lead?.mobile || '',
      email: lead?.email || '',
      parentMobile: lead?.guardianMobile || '',
      course: lead?.interestedCourse || '-',
      specialization: (row as any)?.specialization || (lead as any)?.specialization || undefined,
      leadSource: lead?.leadSource || 'Website',
      leadStatus: lead?.status || 'Follow-up',
      assignedUserId: row.assignedUserId,
      assignedUser: assignedName,
      counselor: counselorName !== 'Unassigned' ? counselorName : undefined,
      title: row.title,
      followupDate: sDateKey,
      followupTime: row.scheduledTime || '10:00 AM',
      scheduledAt: row.scheduledAt,
      type: row.followupType || 'Phone Call',
      priority: row.priority || 'Medium',
      status: uiStatus,
      dbStatus,
      outcome: row.outcome || undefined,
      nextAction: row.nextAction || undefined,
      rescheduleCount: row.rescheduleCount || 0,
      rescheduledFromId: row.rescheduledFromId || undefined,
      notes: fallbackNoteList,
      rawNotes: row.notes || '',
      completedAt: row.completedAt,
      cancelledAt: row.cancelledAt,
      cancelReason: row.cancelReason || undefined,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  private async findScopedFollowupOrThrow(
    id: string,
    scope: BranchScopeContext | undefined,
    user: any,
  ) {
    const clean = String(id || '').trim();
    if (!clean) throw new BadRequestException('Follow-up ID is required');

    const whereClause: any = isUuid(clean)
      ? { deletedAt: null, id: clean }
      : { deletedAt: null, followupCode: clean };

    const row = await this.prisma.leadFollowup.findFirst({
      where: whereClause,
      include: {
        branch: { select: { id: true, branchName: true } },
        assignedUser: { select: { id: true, firstName: true, lastName: true, email: true } },
        lead: {
          include: {
            assignedUser: { select: { id: true, firstName: true, lastName: true, email: true } },
            assignedTelecaller: { select: { id: true, firstName: true, lastName: true, email: true } },
            assignedCounselor: { select: { id: true, firstName: true, lastName: true, email: true } },
          },
        },
      },
    });

    if (!row) {
      throw new NotFoundException(`Follow-up ${id} not found`);
    }

    if (scope && !scope.isPlatformOwner) {
      await assertOrgAndBranchAccess(scope, row.organizationId, row.branchId, this.prisma);
    }

    const caller = getCallerRoleFlags(user, scope);
    if (caller.isScopedStaff && caller.userId) {
      const ownsFollowup =
        row.assignedUserId === caller.userId ||
        row.lead?.assignedUserId === caller.userId ||
        row.lead?.assignedTelecallerId === caller.userId ||
        row.lead?.assignedCounselorId === caller.userId;
      if (!ownsFollowup) {
        throw new ForbiddenException(
          'Access denied: follow-up belongs to another staff member',
        );
      }
    }

    return row;
  }

  async findAll(
    scope: BranchScopeContext | undefined,
    user: any,
    query: { status?: string; branch?: string; search?: string } = {},
  ) {
    const caller = getCallerRoleFlags(user, scope);
    const where: any = { deletedAt: null };

    if (!caller.isPlatformOwner && caller.organizationId) {
      where.organizationId = caller.organizationId;
    }

    if (!caller.isPlatformOwner && !caller.isSuperAdmin && caller.branchId) {
      if (isUuid(caller.branchId)) {
        where.branchId = caller.branchId;
      }
    } else if (query.branch && query.branch !== 'All Branches' && query.branch !== 'all' && caller.organizationId) {
      if (isUuid(query.branch)) {
        where.branchId = query.branch;
      } else {
        const branches = await this.prisma.branch.findMany({
          where: { organizationId: caller.organizationId, deletedAt: null },
          select: { id: true, branchName: true },
        });
        const matched = branches.find((b) => isSameBranch(b.branchName, query.branch));
        if (matched) where.branchId = matched.id;
      }
    }

    if (caller.isScopedStaff && caller.userId) {
      where.OR = [
        { assignedUserId: caller.userId },
        {
          lead: {
            deletedAt: null,
            OR: [
              { assignedTelecallerId: caller.userId },
              { assignedCounselorId: caller.userId },
              { assignedUserId: caller.userId },
            ],
          },
        },
      ];
    }

    const rows = await this.prisma.leadFollowup.findMany({
      where,
      include: {
        branch: { select: { id: true, branchName: true } },
        assignedUser: { select: { id: true, firstName: true, lastName: true, email: true } },
        lead: {
          include: {
            assignedUser: { select: { id: true, firstName: true, lastName: true, email: true } },
            assignedTelecaller: { select: { id: true, firstName: true, lastName: true, email: true } },
            assignedCounselor: { select: { id: true, firstName: true, lastName: true, email: true } },
          },
        },
      },
      orderBy: [{ scheduledAt: 'asc' }, { createdAt: 'desc' }],
    });

    const tz = await getOrgTimeZone(this.prisma, caller.organizationId);
    let mapped = rows.map((r) => this.mapFollowupRecord(r, tz));

    if (query.status && query.status !== 'All') {
      const target = query.status.toLowerCase();
      mapped = mapped.filter(
        (m) => m.status.toLowerCase() === target || m.dbStatus.toLowerCase() === target,
      );
    }

    if (query.search) {
      const q = query.search.toLowerCase().trim();
      mapped = mapped.filter(
        (m) =>
          m.studentName.toLowerCase().includes(q) ||
          m.leadId.toLowerCase().includes(q) ||
          m.followupId.toLowerCase().includes(q) ||
          m.mobile.includes(q),
      );
    }

    return mapped;
  }

  async findByLead(
    leadIdOrNumber: string,
    scope: BranchScopeContext | undefined,
    user: any,
  ) {
    const lead = await resolveScopedLeadOrThrow(this.prisma, leadIdOrNumber, scope, user);
    const rows = await this.prisma.leadFollowup.findMany({
      where: { leadId: lead.id, deletedAt: null },
      include: {
        branch: { select: { id: true, branchName: true } },
        assignedUser: { select: { id: true, firstName: true, lastName: true, email: true } },
        lead: {
          include: {
            assignedUser: { select: { id: true, firstName: true, lastName: true, email: true } },
            assignedTelecaller: { select: { id: true, firstName: true, lastName: true, email: true } },
            assignedCounselor: { select: { id: true, firstName: true, lastName: true, email: true } },
          },
        },
      },
      orderBy: { scheduledAt: 'desc' },
    });
    const tz = await getOrgTimeZone(this.prisma, lead.organizationId);
    return rows.map((r) => this.mapFollowupRecord(r, tz));
  }

  async create(
    dto: CreateFollowupDto,
    scope: BranchScopeContext | undefined,
    user: any,
  ) {
    const lead = await resolveScopedLeadOrThrow(this.prisma, dto.leadId, scope, user);
    const caller = getCallerRoleFlags(user, scope);
    const tz = await getOrgTimeZone(this.prisma, lead.organizationId);
    const { scheduledAt, scheduledDate, scheduledTime } = parseScheduledDateAndTime(
      dto.scheduledDate || dto.followupDate,
      dto.scheduledTime || dto.followupTime || '10:00 AM',
      tz,
    );

    const assigneeSpec = dto.assignedUserId || dto.assignedUser;
    const validatedAssignee = assigneeSpec
      ? await validateAssigneeInOrganization(
          this.prisma,
          assigneeSpec,
          lead.organizationId,
          lead.branchId,
          caller.isBranchAdmin || caller.isScopedStaff,
        )
      : null;

    if (caller.isScopedStaff && validatedAssignee && validatedAssignee.id !== caller.userId) {
      throw new ForbiddenException(
        'Access denied: scoped staff cannot create follow-ups assigned to another user',
      );
    }

    const assignedUserId =
      validatedAssignee?.id ||
      lead.assignedTelecallerId ||
      lead.assignedUserId ||
      (isUuid(caller.userId) ? caller.userId : null);

    // Prevent accidental duplicate active follow-ups for the exact same lead, date, and time slot
    const existingSameSlot = await this.prisma.leadFollowup.findFirst({
      where: {
        leadId: lead.id,
        deletedAt: null,
        scheduledDate,
        scheduledTime,
        status: { in: ['PENDING', 'RESCHEDULED'] },
      },
      include: {
        branch: { select: { id: true, branchName: true } },
        assignedUser: { select: { id: true, firstName: true, lastName: true, email: true } },
        lead: {
          include: {
            assignedUser: { select: { id: true, firstName: true, lastName: true, email: true } },
            assignedTelecaller: { select: { id: true, firstName: true, lastName: true, email: true } },
            assignedCounselor: { select: { id: true, firstName: true, lastName: true, email: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    if (existingSameSlot) {
      return this.mapFollowupRecord(existingSameSlot, tz);
    }

    const initialNotesLog = dto.notes
      ? [
          {
            id: `note-${Date.now()}`,
            user: formatStaffName(user),
            date: new Date().toLocaleDateString('en-GB'),
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            content: dto.notes,
          },
        ]
      : [];

    const created = await this.prisma.$transaction(async (tx) => {
      const row = await tx.leadFollowup.create({
        data: {
          organizationId: lead.organizationId,
          branchId: lead.branchId,
          leadId: lead.id,
          assignedUserId,
          createdBy: isUuid(caller.userId) ? caller.userId : null,
          followupCode: resolveFollowupCode(lead.leadNumber),
          title: dto.title || 'Follow-up Call',
          followupType: dto.followupType || dto.type || 'Phone Call',
          priority: dto.priority || 'Medium',
          scheduledAt,
          scheduledDate,
          scheduledTime,
          status: 'PENDING',
          notes: dto.notes || null,
          notesLog: initialNotesLog,
        },
        include: {
          branch: { select: { id: true, branchName: true } },
          assignedUser: { select: { id: true, firstName: true, lastName: true, email: true } },
          lead: {
            include: {
              assignedUser: { select: { id: true, firstName: true, lastName: true, email: true } },
              assignedTelecaller: { select: { id: true, firstName: true, lastName: true, email: true } },
              assignedCounselor: { select: { id: true, firstName: true, lastName: true, email: true } },
            },
          },
        },
      });

      if (String(lead.status || '').toLowerCase() === 'open') {
        await tx.lead.update({
          where: { id: lead.id },
          data: { status: 'Follow-up' },
        });
      }

      await tx.leadTimelineEvent.create({
        data: {
          organizationId: lead.organizationId,
          branchId: lead.branchId,
          leadId: lead.id,
          userId: isUuid(caller.userId) ? caller.userId : null,
          eventType: 'FOLLOWUP_SCHEDULED',
          title: 'Follow-up Scheduled',
          description: `${row.followupType} scheduled for ${scheduledDate} at ${scheduledTime}.`,
          actorName: formatStaffName(user),
          actorRole: user?.designation || 'Staff',
          status: 'Scheduled',
        },
      });

      return row;
    });

    this.dashboardEvents?.emitInvalidation({
      event: 'lead.updated',
      organizationId: lead.organizationId,
      branchId: lead.branchId,
      assignedUserIds: [assignedUserId].filter(Boolean) as string[],
    });

    return this.mapFollowupRecord(created, tz);
  }

  async update(
    id: string,
    dto: UpdateFollowupDto,
    scope: BranchScopeContext | undefined,
    user: any,
  ) {
    const existing = await this.findScopedFollowupOrThrow(id, scope, user);
    const caller = getCallerRoleFlags(user, scope);
    const tz = await getOrgTimeZone(this.prisma, existing.organizationId);

    const validatedAssignee =
      dto.assignedUserId || dto.assignedUser
        ? await validateAssigneeInOrganization(
            this.prisma,
            dto.assignedUserId || dto.assignedUser,
            existing.organizationId,
            existing.branchId,
            caller.isBranchAdmin || caller.isScopedStaff,
          )
        : null;

    if (caller.isScopedStaff && validatedAssignee && validatedAssignee.id !== caller.userId) {
      throw new ForbiddenException('Access denied: cannot reassign follow-up to another user');
    }

    const updateData: any = {};
    if (dto.title) updateData.title = dto.title;
    if (dto.followupType || dto.type) updateData.followupType = dto.followupType || dto.type;
    if (dto.priority) updateData.priority = dto.priority;
    if (dto.notes !== undefined) updateData.notes = dto.notes;
    if (validatedAssignee) updateData.assignedUserId = validatedAssignee.id;

    if (dto.scheduledDate || dto.followupDate || dto.scheduledTime || dto.followupTime) {
      const parsed = parseScheduledDateAndTime(
        dto.scheduledDate || dto.followupDate || existing.scheduledDate,
        dto.scheduledTime || dto.followupTime || existing.scheduledTime,
        tz,
      );
      updateData.scheduledAt = parsed.scheduledAt;
      updateData.scheduledDate = parsed.scheduledDate;
      updateData.scheduledTime = parsed.scheduledTime;
    }

    const updated = await this.prisma.leadFollowup.update({
      where: { id: existing.id },
      data: updateData,
      include: {
        branch: { select: { id: true, branchName: true } },
        assignedUser: { select: { id: true, firstName: true, lastName: true, email: true } },
        lead: {
          include: {
            assignedUser: { select: { id: true, firstName: true, lastName: true, email: true } },
            assignedTelecaller: { select: { id: true, firstName: true, lastName: true, email: true } },
            assignedCounselor: { select: { id: true, firstName: true, lastName: true, email: true } },
          },
        },
      },
    });

    this.dashboardEvents?.emitInvalidation({
      event: 'lead.updated',
      organizationId: existing.organizationId,
      branchId: existing.branchId,
      assignedUserIds: [updated.assignedUserId].filter(Boolean) as string[],
    });

    return this.mapFollowupRecord(updated, tz);
  }

  async reschedule(
    id: string,
    dto: RescheduleFollowupDto,
    scope: BranchScopeContext | undefined,
    user: any,
  ) {
    const existing = await this.findScopedFollowupOrThrow(id, scope, user);
    const caller = getCallerRoleFlags(user, scope);
    const tz = await getOrgTimeZone(this.prisma, existing.organizationId);
    const { scheduledAt, scheduledDate, scheduledTime } = parseScheduledDateAndTime(
      dto.newDate,
      dto.newTime || existing.scheduledTime || '10:00 AM',
      tz,
    );

    const prevNotesLog = Array.isArray(existing.notesLog) ? existing.notesLog : [];
    const newLogEntry = {
      id: `note-${Date.now()}`,
      user: formatStaffName(user),
      date: new Date().toLocaleDateString('en-GB'),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      content: `Rescheduled from ${existing.scheduledDate} to ${scheduledDate} at ${scheduledTime}${dto.reason ? ` (${dto.reason})` : ''}`,
    };

    const updated = await this.prisma.$transaction(async (tx) => {
      const saved = await tx.leadFollowup.update({
        where: { id: existing.id },
        data: {
          scheduledAt,
          scheduledDate,
          scheduledTime,
          status: 'RESCHEDULED',
          rescheduleCount: (existing.rescheduleCount || 0) + 1,
          notesLog: [newLogEntry, ...prevNotesLog],
        },
        include: {
          branch: { select: { id: true, branchName: true } },
          assignedUser: { select: { id: true, firstName: true, lastName: true, email: true } },
          lead: {
            include: {
              assignedUser: { select: { id: true, firstName: true, lastName: true, email: true } },
              assignedTelecaller: { select: { id: true, firstName: true, lastName: true, email: true } },
              assignedCounselor: { select: { id: true, firstName: true, lastName: true, email: true } },
            },
          },
        },
      });

      await tx.leadTimelineEvent.create({
        data: {
          organizationId: existing.organizationId,
          branchId: existing.branchId,
          leadId: existing.leadId,
          userId: isUuid(caller.userId) ? caller.userId : null,
          eventType: 'FOLLOWUP_RESCHEDULED',
          title: 'Follow-up Rescheduled',
          description: newLogEntry.content,
          actorName: formatStaffName(user),
          actorRole: user?.designation || 'Staff',
          status: 'Scheduled',
        },
      });

      return saved;
    });

    this.dashboardEvents?.emitInvalidation({
      event: 'lead.updated',
      organizationId: existing.organizationId,
      branchId: existing.branchId,
      assignedUserIds: [existing.assignedUserId].filter(Boolean) as string[],
    });

    return this.mapFollowupRecord(updated, tz);
  }

  async complete(
    id: string,
    dto: CompleteFollowupDto,
    scope: BranchScopeContext | undefined,
    user: any,
  ) {
    const existing = await this.findScopedFollowupOrThrow(id, scope, user);
    const caller = getCallerRoleFlags(user, scope);
    const tz = await getOrgTimeZone(this.prisma, existing.organizationId);
    const prevNotesLog = Array.isArray(existing.notesLog) ? existing.notesLog : [];
    const completionNote = {
      id: `note-${Date.now()}`,
      user: formatStaffName(user),
      date: new Date().toLocaleDateString('en-GB'),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      content: `[Outcome: ${dto.outcome}] - ${dto.notes || 'Completed'}`,
    };

    const nextAction = dto.nextAction || 'close';
    const now = new Date();

    const result = await this.prisma.$transaction(async (tx) => {
      const completedRow = await tx.leadFollowup.update({
        where: { id: existing.id },
        data: {
          status: 'COMPLETED',
          outcome: dto.outcome,
          nextAction,
          notes: dto.notes || existing.notes,
          notesLog: [completionNote, ...prevNotesLog],
          completedAt: now,
          completedBy: isUuid(caller.userId) ? caller.userId : null,
        },
        include: {
          branch: { select: { id: true, branchName: true } },
          assignedUser: { select: { id: true, firstName: true, lastName: true, email: true } },
          lead: {
            include: {
              assignedUser: { select: { id: true, firstName: true, lastName: true, email: true } },
              assignedTelecaller: { select: { id: true, firstName: true, lastName: true, email: true } },
              assignedCounselor: { select: { id: true, firstName: true, lastName: true, email: true } },
            },
          },
        },
      });

      let nextFollowupRow: any = null;
      if (nextAction === 'next_followup') {
        const nextParsed = parseScheduledDateAndTime(
          dto.nextDate || new Date(Date.now() + 86400000),
          dto.nextTime || '10:30 AM',
          tz,
        );
        nextFollowupRow = await tx.leadFollowup.create({
          data: {
            organizationId: existing.organizationId,
            branchId: existing.branchId,
            leadId: existing.leadId,
            assignedUserId: existing.assignedUserId || (isUuid(caller.userId) ? caller.userId : null),
            createdBy: isUuid(caller.userId) ? caller.userId : null,
            followupCode: resolveFollowupCode(existing.lead?.leadNumber),
            title: 'Follow-up Callback',
            followupType: existing.followupType || 'Phone Call',
            priority: existing.priority || 'Medium',
            scheduledAt: nextParsed.scheduledAt,
            scheduledDate: nextParsed.scheduledDate,
            scheduledTime: nextParsed.scheduledTime,
            status: 'PENDING',
            notes: dto.notes || null,
            notesLog: [],
            rescheduledFromId: existing.id,
          },
          include: {
            branch: { select: { id: true, branchName: true } },
            assignedUser: { select: { id: true, firstName: true, lastName: true, email: true } },
            lead: {
              include: {
                assignedUser: { select: { id: true, firstName: true, lastName: true, email: true } },
                assignedTelecaller: { select: { id: true, firstName: true, lastName: true, email: true } },
                assignedCounselor: { select: { id: true, firstName: true, lastName: true, email: true } },
              },
            },
          },
        });
      } else if (nextAction === 'close') {
        await tx.lead.update({
          where: { id: existing.leadId },
          data: { status: 'Closed', remarks: dto.notes || existing.lead?.remarks },
        });
      } else if (nextAction === 'convert') {
        await tx.lead.update({
          where: { id: existing.leadId },
          data: { status: 'Admission Ready', remarks: dto.notes || existing.lead?.remarks },
        });
      }

      await tx.leadTimelineEvent.create({
        data: {
          organizationId: existing.organizationId,
          branchId: existing.branchId,
          leadId: existing.leadId,
          userId: isUuid(caller.userId) ? caller.userId : null,
          eventType: 'FOLLOWUP_COMPLETED',
          title: `Follow-up Completed (${dto.outcome})`,
          description: `${dto.notes || 'Completed'}. Next action: ${nextAction}.`,
          actorName: formatStaffName(user),
          actorRole: user?.designation || 'Staff',
          status: 'Completed',
        },
      });

      return { completedRow, nextFollowupRow };
    });

    let counselingRecord: any = null;
    if (nextAction === 'counseling' && this.counselingService) {
      counselingRecord = await this.counselingService.scheduleSession(
        {
          leadId: existing.leadId,
          date: dto.nextDate || new Date().toISOString().slice(0, 10),
          time: dto.nextTime || '10:30 AM',
          mode: dto.counselingMode || 'In-Person / Campus Visit',
          counselor: dto.counselor,
          counselorId: dto.counselorId,
          remarks: dto.notes || 'Counseling scheduled from follow-up completion',
        },
        scope,
        user,
      );
    }

    let admissionRecord: any = null;
    if (nextAction === 'convert' && this.admissionsService) {
      const lead = existing.lead;
      admissionRecord = await this.admissionsService.createAdmission({
        leadId: lead?.leadNumber || existing.leadId,
        studentName: `${lead?.firstName || ''} ${lead?.lastName || ''}`.trim() || 'Student',
        mobile: lead?.mobile,
        email: lead?.email || '-',
        course: lead?.interestedCourse,
        branch: existing.branch?.branchName || lead?.preferredBranch || 'V-TECH SOLUTIONS',
        organizationId: existing.organizationId,
        assignedCounselor: formatStaffName(user),
        remarks: dto.notes || 'Converted via follow-up completion',
        status: 'New',
      }).catch(() => null);
    }

    this.dashboardEvents?.emitInvalidation({
      event: 'followup.completed',
      organizationId: existing.organizationId,
      branchId: existing.branchId,
      assignedUserIds: [existing.assignedUserId].filter(Boolean) as string[],
    });
    if (nextAction !== 'next_followup') {
      this.dashboardEvents?.emitInvalidation({
        event: 'lead.updated',
        organizationId: existing.organizationId,
        branchId: existing.branchId,
        assignedUserIds: [existing.assignedUserId, counselingRecord?.counselorId].filter(Boolean) as string[],
      });
    }
    if (admissionRecord) {
      this.dashboardEvents?.emitInvalidation({
        event: 'admission.created',
        organizationId: existing.organizationId,
        branchId: existing.branchId,
      });
    }

    return {
      completedFollowup: this.mapFollowupRecord(result.completedRow, tz),
      nextFollowup: result.nextFollowupRow ? this.mapFollowupRecord(result.nextFollowupRow, tz) : null,
      counselingRecord,
      admissionRecord,
    };
  }

  async cancel(
    id: string,
    dto: CancelFollowupDto,
    scope: BranchScopeContext | undefined,
    user: any,
  ) {
    const existing = await this.findScopedFollowupOrThrow(id, scope, user);
    const caller = getCallerRoleFlags(user, scope);
    const tz = await getOrgTimeZone(this.prisma, existing.organizationId);

    const updated = await this.prisma.$transaction(async (tx) => {
      const saved = await tx.leadFollowup.update({
        where: { id: existing.id },
        data: {
          status: 'CANCELLED',
          cancelledAt: new Date(),
          cancelReason: dto.reason || 'Cancelled by staff',
        },
        include: {
          branch: { select: { id: true, branchName: true } },
          assignedUser: { select: { id: true, firstName: true, lastName: true, email: true } },
          lead: {
            include: {
              assignedUser: { select: { id: true, firstName: true, lastName: true, email: true } },
              assignedTelecaller: { select: { id: true, firstName: true, lastName: true, email: true } },
              assignedCounselor: { select: { id: true, firstName: true, lastName: true, email: true } },
            },
          },
        },
      });

      await tx.leadTimelineEvent.create({
        data: {
          organizationId: existing.organizationId,
          branchId: existing.branchId,
          leadId: existing.leadId,
          userId: isUuid(caller.userId) ? caller.userId : null,
          eventType: 'FOLLOWUP_CANCELLED',
          title: 'Follow-up Cancelled',
          description: dto.reason || 'Follow-up cancelled.',
          actorName: formatStaffName(user),
          actorRole: user?.designation || 'Staff',
          status: 'Cancelled',
        },
      });

      return saved;
    });

    this.dashboardEvents?.emitInvalidation({
      event: 'lead.updated',
      organizationId: existing.organizationId,
      branchId: existing.branchId,
      assignedUserIds: [existing.assignedUserId].filter(Boolean) as string[],
    });

    return this.mapFollowupRecord(updated, tz);
  }

  async addNote(
    id: string,
    dto: AddFollowupNoteDto,
    scope: BranchScopeContext | undefined,
    user: any,
  ) {
    if (!dto.content?.trim()) {
      throw new BadRequestException('Note content is required');
    }
    const existing = await this.findScopedFollowupOrThrow(id, scope, user);
    const caller = getCallerRoleFlags(user, scope);
    const tz = await getOrgTimeZone(this.prisma, existing.organizationId);
    const prevLog = Array.isArray(existing.notesLog) ? existing.notesLog : [];
    const newEntry = {
      id: `note-${Date.now()}`,
      user: formatStaffName(user),
      date: new Date().toLocaleDateString('en-GB'),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      content: dto.content.trim(),
    };

    const updated = await this.prisma.$transaction(async (tx) => {
      const saved = await tx.leadFollowup.update({
        where: { id: existing.id },
        data: {
          notesLog: [newEntry, ...prevLog],
        },
        include: {
          branch: { select: { id: true, branchName: true } },
          assignedUser: { select: { id: true, firstName: true, lastName: true, email: true } },
          lead: {
            include: {
              assignedUser: { select: { id: true, firstName: true, lastName: true, email: true } },
              assignedTelecaller: { select: { id: true, firstName: true, lastName: true, email: true } },
              assignedCounselor: { select: { id: true, firstName: true, lastName: true, email: true } },
            },
          },
        },
      });

      await tx.leadTimelineEvent.create({
        data: {
          organizationId: existing.organizationId,
          branchId: existing.branchId,
          leadId: existing.leadId,
          userId: isUuid(caller.userId) ? caller.userId : null,
          eventType: 'FOLLOWUP_NOTE',
          title: 'Follow-up Note Added',
          description: dto.content.trim(),
          actorName: formatStaffName(user),
          actorRole: user?.designation || 'Staff',
          status: 'Completed',
        },
      });

      return saved;
    });

    return this.mapFollowupRecord(updated, tz);
  }
}
