import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export interface BranchScopeContext {
  isPlatformOwner: boolean;
  isSuperAdmin: boolean;
  isBranchAdmin: boolean;
  userId?: string;
  userBranchId?: string;
  userBranchName?: string;
  effectiveBranchId?: string | null; // null represents "All Branches"
  organizationId?: string;
}

export const CurrentBranchScope = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): BranchScopeContext => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user || {};
    const query = request.query || {};

    const designation = (user.designation || user.role || '').toLowerCase();
    const role = (user.role || '').toLowerCase();

    const isPlatformOwner =
      user.isPlatformOwner === true ||
      designation === 'crafzio_admin' ||
      role === 'crafzio_admin' ||
      designation.includes('crafzio');

    const isSuperAdmin =
      !isPlatformOwner &&
      (user.isSuperAdmin === true ||
        designation.includes('super admin') ||
        designation.includes('superadmin') ||
        designation.includes('organization admin') ||
        designation.includes('org admin') ||
        role.includes('super_admin') ||
        role.includes('super admin') ||
        role.includes('organization_admin'));

    const isBranchAdmin = !isPlatformOwner && !isSuperAdmin;

    const userBranchId = user.branchId || undefined;
    const userBranchName = user.branchName || undefined;

    // Never allow tenant users to spoof another organization via query params or headers
    const organizationId = isPlatformOwner
      ? query.organizationId || user.organizationId
      : user.organizationId;

    let effectiveBranchId: string | null = null;

    if (isPlatformOwner || isSuperAdmin) {
      const qBranch = query.branchId || query.branch;
      if (qBranch && qBranch !== 'all' && qBranch !== 'branch-all' && qBranch !== 'All Branches') {
        effectiveBranchId = String(qBranch);
      } else {
        effectiveBranchId = null; // Organization-wide view
      }
    } else {
      // Branch Admin & Staff are strictly pinned to their assigned branch from DB
      effectiveBranchId = userBranchId || userBranchName || null;
    }

    return {
      isPlatformOwner,
      isSuperAdmin,
      isBranchAdmin,
      userId: user.id || user.sub,
      userBranchId,
      userBranchName,
      effectiveBranchId,
      organizationId,
    };
  },
);
