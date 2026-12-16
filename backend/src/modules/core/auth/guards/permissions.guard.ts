import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import {
  IS_PUBLIC_KEY,
  REQUIRE_ANY_PERMISSION_KEY,
  REQUIRE_PERMISSIONS_KEY,
  REQUIRE_PLATFORM_OWNER_KEY,
} from '../../../../common/decorators/permissions.decorator';
import {
  EffectivePermissionResult,
  EffectivePermissionsService,
} from '../../permissions/services/effective-permissions.service';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly effectivePermissionsService: EffectivePermissionsService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const requirePlatformOwner = this.reflector.getAllAndOverride<boolean>(
      REQUIRE_PLATFORM_OWNER_KEY,
      [context.getHandler(), context.getClass()],
    );
    const requiredAll = this.reflector.getAllAndOverride<string[]>(
      REQUIRE_PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );
    const requiredAny = this.reflector.getAllAndOverride<string[]>(
      REQUIRE_ANY_PERMISSION_KEY,
      [context.getHandler(), context.getClass()],
    );

    const request = context.switchToHttp().getRequest();
    const user = request.user;
    if (!user) {
      throw new UnauthorizedException('Authentication required');
    }

    // Resolve live effective permissions once per request and attach for controller/service reuse
    let effective: EffectivePermissionResult = request.effectivePermissions;
    if (!effective) {
      effective = await this.effectivePermissionsService.resolveForUser(user);
      request.effectivePermissions = effective;
    }

    if (requirePlatformOwner) {
      if (!effective.isPlatformOwner) {
        throw new ForbiddenException(
          'Access restricted to Crafzio SaaS Platform Administrators',
        );
      }
      return true;
    }

    // No explicit permission requirement beyond valid active session
    if (
      (!requiredAll || requiredAll.length === 0) &&
      (!requiredAny || requiredAny.length === 0)
    ) {
      return true;
    }

    const inactiveSet = new Set(effective.inactiveCatalogKeys || []);

    if (requiredAll && requiredAll.length > 0) {
      const missing = requiredAll.filter(
        (key) =>
          !this.effectivePermissionsService.hasPermission(
            effective.grantedSet,
            key,
            inactiveSet,
          ),
      );
      if (missing.length > 0) {
        throw new ForbiddenException(
          `Insufficient permissions. Required: ${missing.join(', ')}`,
        );
      }
    }

    if (requiredAny && requiredAny.length > 0) {
      const hasAtLeastOne = requiredAny.some((key) =>
        this.effectivePermissionsService.hasPermission(
          effective.grantedSet,
          key,
          inactiveSet,
        ),
      );
      if (!hasAtLeastOne) {
        throw new ForbiddenException(
          `Insufficient permissions. Required one of: ${requiredAny.join(', ')}`,
        );
      }
    }

    return true;
  }
}
