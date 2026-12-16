import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';
import { StatusEnum } from '@prisma/client';
import { PrismaService } from '../../../../database/prisma.service';
import { IS_PUBLIC_KEY } from '../../../../common/decorators/permissions.decorator';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector?.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    const token = this.extractTokenFromHeader(request);
    if (!token) {
      throw new UnauthorizedException('Authentication token is required');
    }

    let payload: any;
    try {
      const secret = this.configService.get<string>('jwt.secret') || 'super_secret_vtech_crm_key_2026';
      payload = await this.jwtService.verifyAsync(token, { secret });
    } catch {
      throw new UnauthorizedException('Invalid or expired authentication token');
    }

    const userId = payload?.sub || payload?.id;
    if (!userId) {
      throw new UnauthorizedException('Invalid authentication token payload');
    }

    const dbUser = await this.prisma.user.findFirst({
      where: { id: String(userId) },
      include: {
        organization: true,
        branch: true,
        permissionTemplate: true,
      },
    });

    if (!dbUser || dbUser.deletedAt !== null) {
      throw new UnauthorizedException('User account no longer exists');
    }

    if (dbUser.status !== StatusEnum.ACTIVE) {
      throw new UnauthorizedException('Your account is inactive or has been revoked');
    }

    let permissionTemplate = dbUser.permissionTemplate;
    if (!permissionTemplate && dbUser.designation) {
      const match = await this.prisma.permissionTemplate.findFirst({
        where: {
          name: { equals: dbUser.designation.trim(), mode: 'insensitive' },
          deletedAt: null,
        },
      });
      if (match) {
        permissionTemplate = match;
      }
    }

    const desigLower = (dbUser.designation || '').toLowerCase();
    const tplLower = (permissionTemplate?.name || '').toLowerCase();
    const isPlatformOwner =
      desigLower === 'crafzio_admin' ||
      desigLower.includes('crafzio') ||
      dbUser.email === 'admin@vg.com' ||
      dbUser.email === 'admin@vtech.com' ||
      dbUser.email === 'admin@crafzio.com' ||
      dbUser.email === 'crafzio@crafzio.com';
    const isSuperAdmin =
      !isPlatformOwner &&
      (desigLower.includes('super admin') ||
        desigLower.includes('superadmin') ||
        desigLower.includes('organization admin') ||
        desigLower.includes('org admin') ||
        tplLower.includes('super admin') ||
        dbUser.email === 'admin@vtech.com' ||
        dbUser.email === 'admin@vg.com');

    request['user'] = {
      sub: dbUser.id,
      id: dbUser.id,
      email: dbUser.email,
      firstName: dbUser.firstName,
      lastName: dbUser.lastName,
      name: `${dbUser.firstName || ''} ${dbUser.lastName || ''}`.trim() || dbUser.email,
      organizationId: dbUser.organizationId,
      branchId: dbUser.branchId,
      branchName: dbUser.branch?.branchName || null,
      designation: dbUser.designation,
      role: dbUser.designation || permissionTemplate?.name || 'Staff',
      permissionTemplateId: dbUser.permissionTemplateId || permissionTemplate?.id || null,
      permissionTemplate,
      customPermissions: dbUser.customPermissions,
      status: dbUser.status,
      deletedAt: dbUser.deletedAt,
      isPlatformOwner,
      isSuperAdmin,
    };

    return true;
  }

  private extractTokenFromHeader(request: Request): string | undefined {
    const authHeader = request.headers?.authorization;
    if (authHeader && typeof authHeader === 'string') {
      const [type, token] = authHeader.split(' ');
      if (type?.toLowerCase() === 'bearer' && token) return token.trim();
    }
    const queryToken = (request.query as any)?.token;
    if (queryToken && typeof queryToken === 'string') {
      return queryToken.trim();
    }
    return undefined;
  }
}
