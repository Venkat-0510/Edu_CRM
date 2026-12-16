import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';

@Injectable()
export class LeadEntryGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;
    if (!user) {
      throw new ForbiddenException('User authentication session required');
    }
    
    const designation = (user.designation || user.role || '').toUpperCase();
    const isLeadEntryUser = designation === 'LEAD_ENTRY_USER' || designation.includes('LEAD ENTRY');
    const isSuperAdmin = designation.includes('SUPER ADMIN') || designation === 'SUPERADMIN';
    const isBranchAdmin = designation.includes('BRANCH ADMIN') || designation.includes('BRANCH MANAGER');

    if (!isLeadEntryUser && !isSuperAdmin && !isBranchAdmin) {
      throw new ForbiddenException('Access to Lead Entry Portal is restricted to authorized Lead Entry Users and Administrators.');
    }
    
    return true;
  }
}
