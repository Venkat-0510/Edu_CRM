import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';
export const REQUIRE_PERMISSIONS_KEY = 'requirePermissions';
export const REQUIRE_ANY_PERMISSION_KEY = 'requireAnyPermission';
export const REQUIRE_PLATFORM_OWNER_KEY = 'requirePlatformOwner';

/**
 * Mark an endpoint as publicly accessible (bypasses JwtAuthGuard and PermissionsGuard).
 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

/**
 * Require ALL specified permission actionKeys on an authenticated route.
 */
export const RequirePermissions = (...permissions: string[]) =>
  SetMetadata(REQUIRE_PERMISSIONS_KEY, permissions);

/**
 * Require AT LEAST ONE of the specified permission actionKeys on an authenticated route.
 */
export const RequireAnyPermission = (...permissions: string[]) =>
  SetMetadata(REQUIRE_ANY_PERMISSION_KEY, permissions);

/**
 * Restrict an endpoint exclusively to Crafzio SaaS platform owners (CRAFZIO_ADMIN).
 */
export const RequirePlatformOwner = () =>
  SetMetadata(REQUIRE_PLATFORM_OWNER_KEY, true);
