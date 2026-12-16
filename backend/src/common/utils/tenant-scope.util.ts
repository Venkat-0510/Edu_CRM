import { ForbiddenException } from '@nestjs/common';
import { BranchScopeContext } from '../decorators/branch-scope.decorator';
import { PrismaService } from '../../database/prisma.service';

const BRANCH_ALIASES: Array<Set<string>> = [
  new Set([
    'v-tech solutions',
    'v-tech',
    'vtech',
    'vg3',
    'b-main',
    'branch-main',
    'main',
    '7f258702-b58d-4e7c-b08f-710c359250aa',
    '30cbc832-cff7-4e51-b566-2c4aa74aa0bc',
  ]),
  new Set([
    'vvfgc',
    'vg1',
    'branch-vvfgc',
    '7f97645c-3139-4f3d-b213-f7d2c4305305',
    '5ef73fc7-4c86-497a-a1db-e0b3574ec6c6',
  ]),
  new Set([
    'vsfgc',
    'vg2',
    'branch-vsfgc',
    'd4c55123-12d7-4823-84a0-62e4aef67a31',
    '9522bca4-e788-4dfb-bee9-932b37f62570',
    '90784d06-bc70-405b-8869-b3ccb462cab2',
  ]),
];

function cleanBranchStr(val?: string | null): string {
  return String(val || '')
    .split('(')[0]
    .replace(/\s+branch$/i, '')
    .trim()
    .toLowerCase();
}

export function isSameBranch(
  candidateA?: string | null,
  candidateB?: string | null,
): boolean {
  const aRaw = String(candidateA || '').trim().toLowerCase();
  const bRaw = String(candidateB || '').trim().toLowerCase();
  if (!aRaw || !bRaw) return false;
  if (aRaw === bRaw) return true;

  const aClean = cleanBranchStr(candidateA);
  const bClean = cleanBranchStr(candidateB);
  if (aClean && bClean && aClean === bClean) return true;

  for (const group of BRANCH_ALIASES) {
    if ((group.has(aRaw) || group.has(aClean)) && (group.has(bRaw) || group.has(bClean))) {
      return true;
    }
  }
  return false;
}

export async function assertOrgAndBranchAccess(
  scope: BranchScopeContext,
  recordOrgId?: string | null,
  recordBranch?: string | null,
  prisma?: PrismaService,
): Promise<void> {
  if (!scope || scope.isPlatformOwner) return;

  if (recordOrgId && scope.organizationId && recordOrgId !== scope.organizationId) {
    throw new ForbiddenException('Access denied: resource belongs to a different organization');
  }

  if (scope.isSuperAdmin) return;

  const targetBranch = String(recordBranch || '').trim();
  if (
    !targetBranch ||
    targetBranch.toLowerCase() === 'all' ||
    targetBranch.toLowerCase() === 'branch-all' ||
    targetBranch.toLowerCase() === 'all branches'
  ) {
    return;
  }

  if (
    isSameBranch(targetBranch, scope.userBranchId) ||
    isSameBranch(targetBranch, scope.userBranchName)
  ) {
    return;
  }

  // Fallback DB lookup if one side is UUID and the other is a dynamically created branchName
  if (prisma) {
    try {
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        targetBranch,
      );
      const branchRec = await prisma.branch.findFirst({
        where: isUuid
          ? { id: targetBranch, deletedAt: null }
          : {
              deletedAt: null,
              OR: [
                { branchName: { equals: targetBranch, mode: 'insensitive' } },
                { branchCode: { equals: targetBranch, mode: 'insensitive' } },
              ],
            },
        select: { id: true, branchName: true, branchCode: true, organizationId: true },
      });

      if (branchRec) {
        if (scope.organizationId && branchRec.organizationId !== scope.organizationId) {
          throw new ForbiddenException('Access denied: branch belongs to a different organization');
        }
        if (
          isSameBranch(branchRec.id, scope.userBranchId) ||
          isSameBranch(branchRec.branchName, scope.userBranchName) ||
          isSameBranch(branchRec.branchName, scope.userBranchId) ||
          isSameBranch(branchRec.id, scope.userBranchName)
        ) {
          return;
        }
      }
    } catch (e) {
      if (e instanceof ForbiddenException) throw e;
    }
  }

  throw new ForbiddenException('Access denied: resource belongs to a different branch');
}

export function isRecordInScope(
  scope: BranchScopeContext,
  recordOrgId?: string | null,
  recordBranch?: string | null,
): boolean {
  if (!scope || scope.isPlatformOwner) return true;
  if (recordOrgId && scope.organizationId && recordOrgId !== scope.organizationId) {
    return false;
  }
  if (scope.isSuperAdmin) return true;

  const targetBranch = String(recordBranch || '').trim();
  if (
    !targetBranch ||
    targetBranch.toLowerCase() === 'all' ||
    targetBranch.toLowerCase() === 'branch-all' ||
    targetBranch.toLowerCase() === 'all branches'
  ) {
    return true;
  }

  return (
    isSameBranch(targetBranch, scope.userBranchId) ||
    isSameBranch(targetBranch, scope.userBranchName)
  );
}

export function assertBranchOrSuperAdmin(
  user: any,
  message = 'Access denied: only Branch Admin or Super Admin can perform this action',
): void {
  if (!user) {
    throw new ForbiddenException(message);
  }
  const roleStr =
    `${user.designation || ''} ${user.role || ''} ${user.permissionTemplate?.name || ''}`.toLowerCase();
  const isTeleOrCounselor =
    roleStr.includes('telecaller') ||
    roleStr.includes('telecall') ||
    roleStr.includes('counselor') ||
    roleStr.includes('councellor');
  const isSuper = Boolean(
    user.isPlatformOwner ||
      user.isSuperAdmin ||
      roleStr.includes('super admin') ||
      roleStr.includes('superadmin') ||
      roleStr.includes('organization admin') ||
      roleStr.includes('org admin') ||
      roleStr.includes('crafzio'),
  );
  const isBranchAdmin =
    !isTeleOrCounselor &&
    (roleStr.includes('branch admin') || roleStr.includes('branch manager'));

  if (!isSuper && !isBranchAdmin) {
    throw new ForbiddenException(message);
  }
}
