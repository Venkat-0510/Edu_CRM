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
import { AdmissionsService } from '../../admissions/admissions/admissions.service';
import { formatDateKey } from '../../reporting/dashboard/utils/dashboard-date.util';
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
import {
  CancelCounselingDto,
  CompleteCounselingDto,
  RescheduleCounselingDto,
  ScheduleCounselingDto,
} from './dto/counseling.dto';

function resolveCounselingCode(leadNumber?: string | null): string {
  const raw = String(leadNumber || '')
    .replace(/^LEAD-(BULK-)?/i, '')
    .replace(/^LEAD-?/i, '')
    .trim();
  return raw && !isUuid(raw) ? `CNS-${raw}` : `CNS-${Math.floor(1000 + Math.random() * 9000)}`;
}

@Injectable()
export class CounselingService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional()
    @Inject(forwardRef(() => AdmissionsService))
    private readonly admissionsService?: AdmissionsService,
    @Optional() private readonly dashboardEvents?: DashboardEventsService,
  ) {}

  private mapSessionRecord(session: any, timezone: string) {
    const lead = session.lead;
    const todayKey = formatDateKey(new Date(), timezone);
    const dbStatus = String(session.status || 'SCHEDULED').toUpperCase();
    const sDateKey = session.scheduledDate || formatDateKey(session.scheduledAt, timezone);

    let uiStatus: string = 'Upcoming';
    if (dbStatus === 'COMPLETED') uiStatus = 'Completed';
    else if (dbStatus === 'CANCELLED') uiStatus = 'Cancelled';
    else if (dbStatus === 'RESCHEDULED') uiStatus = 'Rescheduled';
    else if (dbStatus === 'NO_SHOW') uiStatus = 'No Show';
    else if (sDateKey === todayKey) uiStatus = "Today's Sessions";
    else uiStatus = 'Upcoming';

    const counselorName = formatStaffName(session.counselor);
    const studentName = lead
      ? `${lead.firstName || ''} ${lead.lastName || ''}`.trim() || 'Student Lead'
      : 'Student Lead';

    const dobStr = lead?.dateOfBirth ? formatDateKey(lead.dateOfBirth, timezone) : undefined;
    const fatherName = lead?.fatherName || (session.parentDiscussion as any)?.fatherName || undefined;
    const motherName = lead?.motherName || (session.parentDiscussion as any)?.motherName || undefined;
    const parentMobile = lead?.guardianMobile || lead?.mobile || undefined;
    const address = lead?.address || undefined;

    return {
      id: session.id,
      counselingId: session.counselingCode || resolveCounselingCode(lead?.leadNumber),
      leadId: lead?.leadNumber || session.leadId,
      leadUuid: session.leadId,
      organizationId: session.organizationId,
      branchId: session.branchId,
      branch: session.branch?.branchName || lead?.preferredBranch || 'Main Branch',
      studentName,
      mobile: lead?.mobile || '',
      whatsapp: lead?.whatsapp || lead?.mobile || '',
      email: lead?.email || '-',
      gender: lead?.gender || '',
      dateOfBirth: dobStr,
      dob: dobStr,
      fatherName,
      motherName,
      parentName: fatherName || motherName || undefined,
      parentMobile,
      guardianMobile: lead?.guardianMobile || undefined,
      address,
      city: lead?.city || undefined,
      state: lead?.state || undefined,
      pincode: lead?.pincode || undefined,
      interestedCourse: session.interestedCourse || lead?.interestedCourse || '-',
      specialization: (session as any)?.specialization || (lead as any)?.specialization || undefined,
      leadSource: lead?.leadSource || 'Website',
      leadStatus: lead?.status || (dbStatus === 'COMPLETED' ? 'Admission Ready' : 'Counseling Scheduled'),
      counselorId: session.counselorId,
      counselor: counselorName,
      assignedTelecaller: formatStaffName(lead?.assignedTelecaller),
      sessionDate: sDateKey,
      sessionTime: session.scheduledTime || '11:00 AM',
      scheduledAt: session.scheduledAt,
      sessionType: session.mode || 'In-Person / Campus Visit',
      mode: session.mode || 'In-Person / Campus Visit',
      status: uiStatus,
      dbStatus,
      isCounselingCompleted: dbStatus === 'COMPLETED',
      outcome: session.outcome || undefined,
      recommendation: session.recommendation || undefined,
      nextAction: session.nextAction || undefined,
      meetingLink: (session.counselingNotes as any)?.meetingLink || undefined,
      counselingNotes: session.counselingNotes || {
        recommendedCourse: session.interestedCourse || lead?.interestedCourse || '-',
        counselorRemarks: lead?.remarks || '',
      },
      feeDiscussion: session.feeDiscussion || undefined,
      academicProfile: session.academicProfile || {
        qualification: lead?.qualification || '-',
        boardOrUniversity: (lead as any)?.boardUniversity || (lead as any)?.board || '-',
        passingYear: lead?.passingYear || '-',
        percentageOrCGPA: lead?.percentage || '-',
      },
      parentDiscussion: session.parentDiscussion || {
        parentAttended: false,
        parentName: fatherName || motherName || '-',
        fatherName: fatherName || '-',
        motherName: motherName || '-',
        parentMobile: parentMobile || '-',
        parentFeedback: '-',
        decisionMaker: 'Parent',
        parentQuestions: '-',
      },
      completedAt: session.completedAt,
      cancelledAt: session.cancelledAt,
      cancelReason: session.cancelReason || undefined,
      createdAt: session.createdAt,
      updatedAt: session.updatedAt,
    };
  }

  private async findScopedSessionOrThrow(
    id: string,
    scope: BranchScopeContext | undefined,
    user: any,
  ) {
    const clean = String(id || '').trim();
    if (!clean) throw new BadRequestException('Counseling session identifier is required');

    const whereClause: any = isUuid(clean)
      ? { deletedAt: null, OR: [{ id: clean }, { leadId: clean }] }
      : {
          deletedAt: null,
          OR: [{ counselingCode: clean }, { lead: { leadNumber: clean, deletedAt: null } }],
        };

    const session = await this.prisma.counselingSession.findFirst({
      where: whereClause,
      include: {
        branch: { select: { id: true, branchName: true } },
        counselor: { select: { id: true, firstName: true, lastName: true, email: true } },
        lead: {
          include: {
            assignedTelecaller: { select: { id: true, firstName: true, lastName: true, email: true } },
            assignedCounselor: { select: { id: true, firstName: true, lastName: true, email: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!session) {
      throw new NotFoundException(`Counseling session ${id} not found`);
    }

    if (scope && !scope.isPlatformOwner) {
      await assertOrgAndBranchAccess(scope, session.organizationId, session.branchId, this.prisma);
    }

    const caller = getCallerRoleFlags(user, scope);
    if (caller.isScopedStaff && caller.userId) {
      const ownsAsCounselor =
        session.counselorId === caller.userId ||
        session.lead?.assignedCounselorId === caller.userId;
      const ownsAsTelecaller =
        caller.isTelecaller && session.lead?.assignedTelecallerId === caller.userId;
      if (!ownsAsCounselor && !ownsAsTelecaller) {
        throw new ForbiddenException(
          'Access denied: counseling session is assigned to another staff member',
        );
      }
    }

    return session;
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
        const match = branches.find((b) => isSameBranch(b.branchName, query.branch));
        if (match) where.branchId = match.id;
      }
    }

    if (caller.isScopedStaff && caller.userId) {
      if (caller.isTelecaller) {
        where.lead = {
          deletedAt: null,
          OR: [{ assignedTelecallerId: caller.userId }, { assignedUserId: caller.userId }],
        };
      } else {
        where.OR = [
          { counselorId: caller.userId },
          { lead: { assignedCounselorId: caller.userId, deletedAt: null } },
        ];
      }
    }

    if (query.status && query.status !== 'All') {
      where.status = String(query.status).toUpperCase();
    }

    const sessions = await this.prisma.counselingSession.findMany({
      where,
      include: {
        branch: { select: { id: true, branchName: true } },
        counselor: { select: { id: true, firstName: true, lastName: true, email: true } },
        lead: {
          include: {
            assignedTelecaller: { select: { id: true, firstName: true, lastName: true, email: true } },
            assignedCounselor: { select: { id: true, firstName: true, lastName: true, email: true } },
          },
        },
      },
      orderBy: [{ scheduledAt: 'desc' }, { createdAt: 'desc' }],
    });

    const tz = await getOrgTimeZone(this.prisma, caller.organizationId);
    let mapped = sessions.map((s) => this.mapSessionRecord(s, tz));
    if (query.search) {
      const q = query.search.toLowerCase().trim();
      mapped = mapped.filter(
        (m) =>
          m.studentName.toLowerCase().includes(q) ||
          m.leadId.toLowerCase().includes(q) ||
          m.counselingId.toLowerCase().includes(q) ||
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
    const sessions = await this.prisma.counselingSession.findMany({
      where: { leadId: lead.id, deletedAt: null },
      include: {
        branch: { select: { id: true, branchName: true } },
        counselor: { select: { id: true, firstName: true, lastName: true, email: true } },
        lead: {
          include: {
            assignedTelecaller: { select: { id: true, firstName: true, lastName: true, email: true } },
            assignedCounselor: { select: { id: true, firstName: true, lastName: true, email: true } },
          },
        },
      },
      orderBy: { scheduledAt: 'desc' },
    });
    const tz = await getOrgTimeZone(this.prisma, lead.organizationId);
    return sessions.map((s) => this.mapSessionRecord(s, tz));
  }

  async scheduleSession(
    dto: ScheduleCounselingDto,
    scope: BranchScopeContext | undefined,
    user: any,
  ) {
    const caller = getCallerRoleFlags(user, scope);
    if (!caller.organizationId) {
      throw new ForbiddenException('Organization context is required to schedule counseling');
    }

    let lead: any = null;
    if (dto.leadId) {
      const where = buildLeadLookupWhere(dto.leadId);
      if (where) {
        lead = await this.prisma.lead.findFirst({ where, include: { branch: true } });
      }
      if (lead) {
        await resolveScopedLeadOrThrow(this.prisma, lead.id, scope, user);
      } else {
        throw new NotFoundException(`Lead ${dto.leadId} not found`);
      }
    } else {
      // Standalone "Schedule Counseling Session" inside Counseling modal creates a real Lead + CounselingSession transactionally!
      if (!dto.studentName?.trim() || !dto.mobile?.trim()) {
        throw new BadRequestException('Either leadId or studentName + mobile is required');
      }
      const cleanMobile = dto.mobile.replace(/\D/g, '');
      if (cleanMobile.length < 10) {
        throw new BadRequestException('Valid mobile number (>= 10 digits) is required');
      }
      const targetBranchId = await this.resolveTargetBranchId(
        caller.organizationId,
        dto.branchId || dto.branch,
        scope,
      );
      const count = await this.prisma.lead.count({ where: { organizationId: caller.organizationId } });
      const leadNumber = `LEAD-${1001 + count}`;
      const parts = dto.studentName.trim().split(/\s+/);
      lead = await this.prisma.lead.create({
        data: {
          organizationId: caller.organizationId,
          branchId: targetBranchId,
          leadNumber,
          firstName: parts[0] || 'Student',
          lastName: parts.slice(1).join(' ') || null,
          mobile: cleanMobile,
          email: dto.email || null,
          interestedCourse: dto.interestedCourse || dto.course || 'General Inquiry',
          leadSource: 'Direct Counseling Request',
          status: 'Counseling Scheduled',
          remarks: dto.remarks || dto.topic || null,
          createdBy: caller.userId,
        },
        include: { branch: true },
      });
      await this.prisma.leadOccurrence.create({
        data: {
          primaryLeadId: lead.id,
          organizationId: lead.organizationId,
          branchId: lead.branchId,
          submittedBy: caller.userId,
          mobile: cleanMobile,
          leadSource: 'Direct Counseling Request',
          submissionType: 'PRIMARY',
        },
      });
    }

    const counselorSpec = dto.counselorId || dto.counselor;
    let resolvedCounselor = counselorSpec
      ? await validateAssigneeInOrganization(
          this.prisma,
          counselorSpec,
          lead.organizationId,
          lead.branchId,
          caller.isBranchAdmin || caller.isScopedStaff,
        )
      : null;

    if (!resolvedCounselor && caller.isCounselor && caller.userId) {
      resolvedCounselor = {
        id: caller.userId,
        fullName: formatStaffName(user),
        organizationId: lead.organizationId,
        branchId: lead.branchId,
      };
    }

    const tz = await getOrgTimeZone(this.prisma, lead.organizationId);
    const { scheduledAt, scheduledDate, scheduledTime } = parseScheduledDateAndTime(
      dto.date || dto.scheduledDate || dto.sessionDate,
      dto.time || dto.scheduledTime || dto.sessionTime || '11:00 AM',
      tz,
    );
    const mode = dto.mode || dto.sessionType || 'In-Person / Campus Visit';
    const course = dto.interestedCourse || dto.course || lead.interestedCourse;
    const counselingCode = resolveCounselingCode(lead.leadNumber);

    const session = await this.prisma.$transaction(async (tx) => {
      const existingActive = await tx.counselingSession.findFirst({
        where: { leadId: lead.id, deletedAt: null, status: { in: ['SCHEDULED', 'IN_PROGRESS', 'RESCHEDULED'] } },
      });

      const meetingLink = dto.meetingLink;

      const saved = existingActive
        ? await tx.counselingSession.update({
            where: { id: existingActive.id },
            data: {
              counselorId: resolvedCounselor?.id ?? existingActive.counselorId,
              scheduledAt,
              scheduledDate,
              scheduledTime,
              mode,
              interestedCourse: course,
              status: 'SCHEDULED',
              counselingNotes: {
                ...((existingActive.counselingNotes as any) || {}),
                ...(dto.remarks ? { recommendedCourse: course, counselorRemarks: dto.remarks } : {}),
                ...(meetingLink ? { meetingLink } : {}),
              },
            },
          })
        : await tx.counselingSession.create({
            data: {
              counselingCode,
              organizationId: lead.organizationId,
              branchId: lead.branchId,
              leadId: lead.id,
              counselorId: resolvedCounselor?.id || lead.assignedCounselorId || null,
              createdBy: isUuid(caller.userId) ? caller.userId : null,
              scheduledAt,
              scheduledDate,
              scheduledTime,
              mode,
              interestedCourse: course,
              status: 'SCHEDULED',
              counselingNotes: {
                recommendedCourse: course,
                counselorRemarks: dto.remarks || dto.topic || 'Counseling scheduled',
                ...(meetingLink ? { meetingLink } : {}),
              },
              parentDiscussion: {
                parentAttended: false,
                parentName: dto.fatherName || lead.fatherName || dto.motherName || lead.motherName || '-',
                fatherName: dto.fatherName || lead.fatherName || '-',
                motherName: dto.motherName || lead.motherName || '-',
                parentMobile: dto.parentMobile || lead.guardianMobile || lead.mobile || '-',
                parentFeedback: '-',
                decisionMaker: 'Parent',
                parentQuestions: '-',
              },
            },
          });

      await tx.lead.update({
        where: { id: lead.id },
        data: {
          status: 'Counseling Scheduled',
          ...(course ? { interestedCourse: course } : {}),
          ...(dto.fatherName ? { fatherName: dto.fatherName } : {}),
          ...(dto.motherName ? { motherName: dto.motherName } : {}),
          ...(dto.parentMobile ? { guardianMobile: dto.parentMobile } : {}),
          ...(dto.address ? { address: dto.address } : {}),
          ...(dto.dateOfBirth && !isNaN(new Date(dto.dateOfBirth).getTime()) ? { dateOfBirth: new Date(dto.dateOfBirth) } : {}),
          ...(resolvedCounselor
            ? {
                assignedCounselorId: resolvedCounselor.id,
                assignedUserId: resolvedCounselor.id,
                assignedAt: new Date(),
              }
            : {}),
        },
      });

      await tx.leadTimelineEvent.create({
        data: {
          organizationId: lead.organizationId,
          branchId: lead.branchId,
          leadId: lead.id,
          userId: isUuid(caller.userId) ? caller.userId : null,
          eventType: 'COUNSELING_SCHEDULED',
          title: 'Counseling Session Scheduled',
          description: `Counseling scheduled on ${scheduledDate} at ${scheduledTime} (${mode})${resolvedCounselor ? ` with ${resolvedCounselor.fullName}` : ''}.`,
          actorName: formatStaffName(user),
          actorRole: user?.designation || 'Staff',
          status: 'Scheduled',
        },
      });

      return tx.counselingSession.findUnique({
        where: { id: saved.id },
        include: {
          branch: { select: { id: true, branchName: true } },
          counselor: { select: { id: true, firstName: true, lastName: true, email: true } },
          lead: {
            include: {
              assignedTelecaller: { select: { id: true, firstName: true, lastName: true, email: true } },
              assignedCounselor: { select: { id: true, firstName: true, lastName: true, email: true } },
            },
          },
        },
      });
    });

    this.dashboardEvents?.emitInvalidation({
      event: 'lead.updated',
      organizationId: lead.organizationId,
      branchId: lead.branchId,
      assignedUserIds: [resolvedCounselor?.id, lead.assignedTelecallerId].filter(Boolean),
    });

    return this.mapSessionRecord(session, tz);
  }

  async rescheduleSession(
    id: string,
    dto: RescheduleCounselingDto,
    scope: BranchScopeContext | undefined,
    user: any,
  ) {
    const existing = await this.findScopedSessionOrThrow(id, scope, user);
    const currentDbStatus = String(existing.status || '').toUpperCase();
    if (currentDbStatus === 'COMPLETED' || currentDbStatus === 'CANCELLED') {
      throw new BadRequestException(
        `Cannot reschedule a counseling session that is already ${currentDbStatus.toLowerCase()}`,
      );
    }
    const caller = getCallerRoleFlags(user, scope);
    const tz = await getOrgTimeZone(this.prisma, existing.organizationId);
    const { scheduledAt, scheduledDate, scheduledTime } = parseScheduledDateAndTime(
      dto.newDate,
      dto.newTime || existing.scheduledTime,
      tz,
    );

    const updated = await this.prisma.$transaction(async (tx) => {
      const saved = await tx.counselingSession.update({
        where: { id: existing.id },
        data: {
          scheduledAt,
          scheduledDate,
          scheduledTime,
          ...(dto.mode ? { mode: dto.mode } : {}),
          status: 'RESCHEDULED',
          ...(dto.meetingLink
            ? {
                counselingNotes: {
                  ...((existing.counselingNotes as any) || {}),
                  meetingLink: dto.meetingLink,
                },
              }
            : {}),
        },
        include: {
          branch: { select: { id: true, branchName: true } },
          counselor: { select: { id: true, firstName: true, lastName: true, email: true } },
          lead: {
            include: {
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
          eventType: 'COUNSELING_RESCHEDULED',
          title: 'Counseling Session Rescheduled',
          description: `Rescheduled to ${scheduledDate} at ${scheduledTime}${dto.reason ? ` (${dto.reason})` : ''}.`,
          actorName: formatStaffName(user),
          actorRole: user?.designation || 'Counselor',
          status: 'Scheduled',
        },
      });

      return saved;
    });

    this.dashboardEvents?.emitInvalidation({
      event: 'lead.updated',
      organizationId: existing.organizationId,
      branchId: existing.branchId,
      assignedUserIds: [existing.counselorId, existing.lead?.assignedTelecallerId].filter(Boolean),
    });

    return this.mapSessionRecord(updated, tz);
  }

  async completeSession(
    idOrLead: string,
    dto: CompleteCounselingDto,
    scope: BranchScopeContext | undefined,
    user: any,
  ) {
    const caller = getCallerRoleFlags(user, scope);
    let session = await this.findScopedSessionOrThrow(idOrLead, scope, user).catch(async (err) => {
      if (err instanceof NotFoundException) {
        // Allow completing directly by Lead UUID/leadNumber even if no prior session row existed
        const lead = await resolveScopedLeadOrThrow(this.prisma, idOrLead, scope, user);
        const tz = await getOrgTimeZone(this.prisma, lead.organizationId);
        const { scheduledAt, scheduledDate, scheduledTime } = parseScheduledDateAndTime(new Date(), '11:00 AM', tz);
        const created = await this.prisma.counselingSession.create({
          data: {
            counselingCode: resolveCounselingCode(lead.leadNumber),
            organizationId: lead.organizationId,
            branchId: lead.branchId,
            leadId: lead.id,
            counselorId: lead.assignedCounselorId || (caller.isCounselor ? caller.userId : null),
            createdBy: isUuid(caller.userId) ? caller.userId : null,
            scheduledAt,
            scheduledDate,
            scheduledTime,
            mode: 'In-Person / Campus Visit',
            interestedCourse: lead.interestedCourse,
            status: 'SCHEDULED',
          },
          include: {
            branch: { select: { id: true, branchName: true } },
            counselor: { select: { id: true, firstName: true, lastName: true, email: true } },
            lead: {
              include: {
                assignedTelecaller: { select: { id: true, firstName: true, lastName: true, email: true } },
                assignedCounselor: { select: { id: true, firstName: true, lastName: true, email: true } },
              },
            },
          },
        });
        return created;
      }
      throw err;
    });

    const tz = await getOrgTimeZone(this.prisma, session.organizationId);
    const resolvedCounselor =
      dto.counselorId || dto.counselor
        ? await validateAssigneeInOrganization(
            this.prisma,
            dto.counselorId || dto.counselor,
            session.organizationId,
            session.branchId,
            caller.isBranchAdmin || caller.isScopedStaff,
          )
        : null;

    const nextAction = dto.nextAction || 'Convert to Admission';
    const outcome = dto.outcome || 'Highly Interested';
    const recommendation = dto.recommendation || 'Strongly Recommend';
    const remarks =
      dto.remarks ||
      dto.notes ||
      dto.counselorRemarks ||
      'Counseling completed.';

    const isCloseLead =
      nextAction.toLowerCase().includes('close') ||
      String(dto.status || '').toLowerCase() === 'closed';
    const isNextFollowup =
      nextAction.toLowerCase().includes('follow') || nextAction.toLowerCase().includes('meeting');
    const newLeadStatus =
      dto.status ||
      (isCloseLead ? 'Closed' : isNextFollowup ? 'Follow-up' : 'Admission Ready');

    const now = new Date();
    const completed = await this.prisma.$transaction(async (tx) => {
      const saved = await tx.counselingSession.update({
        where: { id: session.id },
        data: {
          status: 'COMPLETED',
          outcome,
          recommendation,
          nextAction,
          counselorId: resolvedCounselor?.id ?? session.counselorId,
          completedBy: isUuid(caller.userId) ? caller.userId : null,
          completedAt: now,
          counselingNotes:
            dto.counselingNotes || {
              ...(typeof session.counselingNotes === 'object' && session.counselingNotes ? session.counselingNotes : {}),
              counselorRemarks: remarks,
            },
          ...(dto.feeDiscussion ? { feeDiscussion: dto.feeDiscussion } : {}),
          ...(dto.academicProfile ? { academicProfile: dto.academicProfile } : {}),
          ...(dto.parentDiscussion ? { parentDiscussion: dto.parentDiscussion } : {}),
        },
        include: {
          branch: { select: { id: true, branchName: true } },
          counselor: { select: { id: true, firstName: true, lastName: true, email: true } },
          lead: {
            include: {
              assignedTelecaller: { select: { id: true, firstName: true, lastName: true, email: true } },
              assignedCounselor: { select: { id: true, firstName: true, lastName: true, email: true } },
            },
          },
        },
      });

      await tx.lead.update({
        where: { id: session.leadId },
        data: {
          status: newLeadStatus,
          remarks,
          ...(resolvedCounselor
            ? { assignedCounselorId: resolvedCounselor.id, assignedUserId: resolvedCounselor.id }
            : {}),
        },
      });

      if (isNextFollowup && dto.nextDate) {
        const parsedNext = parseScheduledDateAndTime(dto.nextDate, dto.nextTime || '10:30 AM', tz);
        await tx.leadFollowup.create({
          data: {
            organizationId: session.organizationId,
            branchId: session.branchId,
            leadId: session.leadId,
            assignedUserId:
              session.lead?.assignedTelecallerId ||
              resolvedCounselor?.id ||
              session.counselorId ||
              (isUuid(caller.userId) ? caller.userId : null),
            createdBy: isUuid(caller.userId) ? caller.userId : null,
            title: `Post-Counseling ${nextAction}`,
            followupType: nextAction.toLowerCase().includes('meeting') ? 'Meeting' : 'Phone Call',
            priority: 'Medium',
            scheduledAt: parsedNext.scheduledAt,
            scheduledDate: parsedNext.scheduledDate,
            scheduledTime: parsedNext.scheduledTime,
            status: 'PENDING',
            notes: remarks,
            notesLog: [],
          },
        });
      }

      await tx.leadTimelineEvent.create({
        data: {
          organizationId: session.organizationId,
          branchId: session.branchId,
          leadId: session.leadId,
          userId: isUuid(caller.userId) ? caller.userId : null,
          eventType: 'COUNSELING_COMPLETED',
          title: 'Counseling Session Completed',
          description: `Outcome: ${outcome}. Recommendation: ${recommendation}. Next action: ${nextAction}.`,
          actorName: resolvedCounselor?.fullName || formatStaffName(saved.counselor) || formatStaffName(user),
          actorRole: 'Counselor',
          status: 'Completed',
        },
      });

      return saved;
    });

    let admissionRecord: any = null;
    if (
      this.admissionsService &&
      !isCloseLead &&
      !isNextFollowup &&
      (newLeadStatus === 'Admission Ready' || nextAction === 'Convert to Admission' || outcome === 'Highly Interested')
    ) {
      try {
        const mapped = this.mapSessionRecord(completed, tz);
        admissionRecord = await this.admissionsService.createAdmission({
          leadId: mapped.leadId,
          studentName: mapped.studentName,
          mobile: mapped.mobile,
          email: mapped.email,
          course: mapped.interestedCourse,
          branch: mapped.branch,
          organizationId: session.organizationId,
          assignedCounselor: mapped.counselor,
          remarks,
          status: 'New',
        });
      } catch (err) {
        console.warn('[CounselingService.completeSession] Admission creation warning:', err);
      }
    }

    this.dashboardEvents?.emitInvalidation({
      event: 'counseling.completed',
      organizationId: session.organizationId,
      branchId: session.branchId,
      assignedUserIds: [completed.counselorId, completed.lead?.assignedTelecallerId].filter(Boolean),
    });
    if (admissionRecord) {
      this.dashboardEvents?.emitInvalidation({
        event: 'admission.created',
        organizationId: session.organizationId,
        branchId: session.branchId,
      });
    }

    return {
      ...this.mapSessionRecord(completed, tz),
      admissionRecord,
    };
  }

  async cancelSession(
    id: string,
    dto: CancelCounselingDto,
    scope: BranchScopeContext | undefined,
    user: any,
  ) {
    const existing = await this.findScopedSessionOrThrow(id, scope, user);
    const currentDbStatus = String(existing.status || '').toUpperCase();
    if (currentDbStatus === 'COMPLETED' || currentDbStatus === 'CANCELLED') {
      throw new BadRequestException(
        `Cannot cancel a counseling session that is already ${currentDbStatus.toLowerCase()}`,
      );
    }
    const caller = getCallerRoleFlags(user, scope);
    const tz = await getOrgTimeZone(this.prisma, existing.organizationId);

    const updated = await this.prisma.$transaction(async (tx) => {
      const saved = await tx.counselingSession.update({
        where: { id: existing.id },
        data: {
          status: 'CANCELLED',
          cancelledAt: new Date(),
          cancelReason: dto.reason || 'Cancelled by staff',
        },
        include: {
          branch: { select: { id: true, branchName: true } },
          counselor: { select: { id: true, firstName: true, lastName: true, email: true } },
          lead: {
            include: {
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
          eventType: 'COUNSELING_CANCELLED',
          title: 'Counseling Session Cancelled',
          description: dto.reason || 'Counseling session cancelled.',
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
      assignedUserIds: [existing.counselorId, existing.lead?.assignedTelecallerId].filter(Boolean),
    });

    return this.mapSessionRecord(updated, tz);
  }

  private async resolveTargetBranchId(
    organizationId: string,
    requestedBranch: string | undefined,
    scope: BranchScopeContext | undefined,
  ): Promise<string> {
    if (scope && !scope.isPlatformOwner && !scope.isSuperAdmin && scope.userBranchId) {
      return scope.userBranchId;
    }
    const branches = await this.prisma.branch.findMany({
      where: { organizationId, deletedAt: null },
      select: { id: true, branchName: true, branchCode: true },
    });
    if (branches.length === 0) {
      throw new BadRequestException('No active branch configured in organization');
    }
    if (requestedBranch) {
      const matched = branches.find(
        (b) => isSameBranch(b.id, requestedBranch) || isSameBranch(b.branchName, requestedBranch),
      );
      if (!matched) {
        throw new ForbiddenException('Requested branch does not belong to organization');
      }
      return matched.id;
    }
    return branches[0].id;
  }
}
