import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { BranchScopeContext } from '../../../common/decorators/branch-scope.decorator';
import { assertOrgAndBranchAccess, isSameBranch } from '../../../common/utils/tenant-scope.util';
import {
  DEFAULT_CRM_TIMEZONE,
  formatDateKey,
  parseFlexibleRecordDate,
  zonedDateTimeToUtc,
} from '../../reporting/dashboard/utils/dashboard-date.util';

export const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value?: string | null): boolean {
  return Boolean(value && UUID_REGEX.test(String(value).trim()));
}

export function buildLeadLookupWhere(idOrNumber: string) {
  const clean = String(idOrNumber || '').trim();
  if (!clean) return null;
  if (isUuid(clean)) {
    return {
      deletedAt: null,
      OR: [{ id: clean }, { leadNumber: clean }],
    };
  }
  return {
    deletedAt: null,
    leadNumber: clean,
  };
}

export function getCallerRoleFlags(user: any, scope?: BranchScopeContext) {
  const isPlatformOwner = Boolean(scope?.isPlatformOwner || user?.isPlatformOwner);
  const isSuperAdmin = Boolean(!isPlatformOwner && (scope?.isSuperAdmin || user?.isSuperAdmin));
  const roleStr = `${user?.designation || ''} ${user?.permissionTemplate?.name || ''} ${user?.roleTemplate || ''} ${user?.role || ''}`.toLowerCase();
  const isTelecaller = !isPlatformOwner && !isSuperAdmin && roleStr.includes('telecall');
  const isCounselor = !isPlatformOwner && !isSuperAdmin && (roleStr.includes('counsel') || roleStr.includes('councel'));
  // Never infer Branch Admin blindly from scope.isBranchAdmin because CurrentBranchScope sets it for all branch-pinned staff
  const isBranchAdmin = Boolean(
    !isPlatformOwner &&
      !isSuperAdmin &&
      !isTelecaller &&
      !isCounselor &&
      (user?.isBranchAdmin === true ||
        roleStr.includes('branch admin') ||
        roleStr.includes('branch manager') ||
        roleStr.includes('branch_admin') ||
        roleStr.includes('branch_manager')),
  );
  const isScopedStaff = !isPlatformOwner && !isSuperAdmin && !isBranchAdmin;
  return {
    isPlatformOwner,
    isSuperAdmin,
    isBranchAdmin,
    isTelecaller,
    isCounselor,
    isScopedStaff,
    userId: String(user?.id || user?.sub || scope?.userId || ''),
    organizationId: user?.organizationId ? String(user.organizationId) : scope?.organizationId || null,
    branchId: scope?.userBranchId || scope?.effectiveBranchId || (user?.branchId ? String(user.branchId) : null),
  };
}

export async function getOrgTimeZone(
  prisma: PrismaService,
  organizationId?: string | null,
): Promise<string> {
  if (!organizationId) return DEFAULT_CRM_TIMEZONE;
  const org = await prisma.organization
    .findFirst({
      where: { id: organizationId, deletedAt: null },
      select: { timezone: true },
    })
    .catch(() => null);
  return org?.timezone || DEFAULT_CRM_TIMEZONE;
}

export function parseScheduledDateAndTime(
  dateInput?: string | Date | null,
  timeInput?: string | null,
  timezone = DEFAULT_CRM_TIMEZONE,
): { scheduledAt: Date; scheduledDate: string; scheduledTime: string } {
  const cleanTime = (timeInput || '10:00 AM').trim();
  if (dateInput instanceof Date && !isNaN(dateInput.getTime())) {
    return {
      scheduledAt: dateInput,
      scheduledDate: formatDateKey(dateInput, timezone),
      scheduledTime: cleanTime,
    };
  }

  const parsedDate = parseFlexibleRecordDate(dateInput || new Date(), timezone) || new Date();
  const dateKey = formatDateKey(parsedDate, timezone);
  const [yStr, mStr, dStr] = dateKey.split('-');
  let hour = 10;
  let minute = 0;
  const timeMatch = cleanTime.match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?/i);
  if (timeMatch) {
    hour = Number(timeMatch[1]);
    minute = Number(timeMatch[2]);
    const ampm = (timeMatch[3] || '').toUpperCase();
    if (ampm === 'PM' && hour < 12) hour += 12;
    if (ampm === 'AM' && hour === 12) hour = 0;
  }

  const scheduledAt = zonedDateTimeToUtc(
    Number(yStr),
    Number(mStr),
    Number(dStr),
    hour,
    minute,
    0,
    0,
    timezone,
  );
  return { scheduledAt, scheduledDate: dateKey, scheduledTime: cleanTime };
}

export async function resolveScopedLeadOrThrow(
  prisma: PrismaService,
  idOrNumber: string,
  scope: BranchScopeContext | undefined,
  user: any,
) {
  const where = buildLeadLookupWhere(idOrNumber);
  if (!where) {
    throw new BadRequestException('Lead identifier is required');
  }

  const lead = await prisma.lead.findFirst({
    where,
    include: {
      branch: { select: { id: true, branchName: true, branchCode: true } },
      assignedUser: { select: { id: true, firstName: true, lastName: true, email: true } },
      assignedTelecaller: { select: { id: true, firstName: true, lastName: true, email: true } },
      assignedCounselor: { select: { id: true, firstName: true, lastName: true, email: true } },
    },
  });

  if (!lead) {
    throw new NotFoundException(`Lead ${idOrNumber} not found`);
  }

  if (scope && !scope.isPlatformOwner) {
    await assertOrgAndBranchAccess(
      scope,
      lead.organizationId,
      lead.branchId || lead.preferredBranch,
      prisma,
    );
  }

  const caller = getCallerRoleFlags(user, scope);
  if (caller.isScopedStaff && caller.userId) {
    const allowedAssignees = [
      lead.assignedUserId,
      lead.assignedTelecallerId,
      lead.assignedCounselorId,
    ].filter(Boolean);
    if (allowedAssignees.length > 0 && !allowedAssignees.includes(caller.userId)) {
      throw new ForbiddenException(
        'Access denied: lead is assigned to another staff member',
      );
    }
  }

  return lead;
}

export async function validateAssigneeInOrganization(
  prisma: PrismaService,
  assigneeIdOrName: string | null | undefined,
  organizationId: string,
  branchId?: string | null,
  requireSameBranch = false,
): Promise<{ id: string; fullName: string; organizationId: string; branchId: string | null } | null> {
  const clean = String(assigneeIdOrName || '').trim();
  if (!clean || clean.toLowerCase() === 'unassigned' || clean === '-') return null;
  if (!(prisma as any)?.user?.findMany) return null;

  const orgUsers = await prisma.user.findMany({
    where: { deletedAt: null, status: 'ACTIVE' },
    select: {
      id: true,
      organizationId: true,
      branchId: true,
      firstName: true,
      lastName: true,
      email: true,
    },
  });

  let target: (typeof orgUsers)[number] | undefined;
  if (isUuid(clean)) {
    target = orgUsers.find((u) => u.id === clean);
    if (!target) {
      throw new NotFoundException(`Assigned staff user ${clean} not found`);
    }
    if (target.organizationId !== organizationId) {
      throw new ForbiddenException(
        'Access denied: cannot assign records to a user from another organization',
      );
    }
  } else {
    const lower = clean.toLowerCase();
    const sameOrgUsers = orgUsers.filter((u) => u.organizationId === organizationId);
    target =
      sameOrgUsers.find((u) => {
        if (u.email?.toLowerCase() === lower) return true;
        const full = `${u.firstName || ''} ${u.lastName || ''}`.trim().toLowerCase();
        return full === lower || (u.firstName && u.firstName.trim().toLowerCase() === lower);
      }) ||
      sameOrgUsers.find((u) => {
        const full = `${u.firstName || ''} ${u.lastName || ''}`.trim().toLowerCase();
        return full && (full.includes(lower) || lower.includes(full));
      });
    if (!target) {
      return null;
    }
  }

  if (requireSameBranch && branchId && target.branchId && !isSameBranch(target.branchId, branchId)) {
    throw new ForbiddenException(
      'Access denied: cannot assign records to a user in another branch',
    );
  }

  return {
    id: target.id,
    fullName: `${target.firstName || ''} ${target.lastName || ''}`.trim() || target.email,
    organizationId: target.organizationId,
    branchId: target.branchId,
  };
}

export async function createTimelineEvent(
  prisma: PrismaService,
  params: {
    organizationId: string;
    branchId: string;
    leadId: string;
    userId?: string | null;
    eventType: string;
    title: string;
    description?: string | null;
    actorName?: string | null;
    actorRole?: string | null;
    status?: string;
    metadata?: any;
  },
) {
  if (!(prisma as any)?.leadTimelineEvent?.create) return null;
  return prisma.leadTimelineEvent.create({
    data: {
      organizationId: params.organizationId,
      branchId: params.branchId,
      leadId: params.leadId,
      userId: isUuid(params.userId) ? params.userId : null,
      eventType: params.eventType,
      title: params.title,
      description: params.description || null,
      actorName: params.actorName || null,
      actorRole: params.actorRole || null,
      status: params.status || 'Completed',
      metadata: params.metadata || undefined,
    },
  });
}

export function formatStaffName(u?: { firstName?: string | null; lastName?: string | null; email?: string | null } | null): string {
  if (!u) return 'Unassigned';
  const full = `${u.firstName || ''} ${u.lastName || ''}`.trim();
  return full || u.email || 'Unassigned';
}
