import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../database/prisma.service';
import { StatusEnum } from '@prisma/client';

@WebSocketGateway({
  cors: {
    origin: '*',
    credentials: true,
  },
  namespace: '/notifications',
})
export class NotificationGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(NotificationGateway.name);

  @WebSocketServer()
  server: Server;

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const authHeader = client.handshake.headers?.authorization;
      const token =
        client.handshake.auth?.token ||
        (authHeader && typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
          ? authHeader.split(' ')[1]
          : null) ||
        (client.handshake.query?.token as string);

      if (!token) {
        this.logger.debug(`Rejecting unauthenticated socket ${client.id}`);
        client.emit('error', { message: 'Authentication required' });
        client.disconnect(true);
        return;
      }

      let payload: any;
      try {
        const secret = this.configService.get<string>('jwt.secret') || 'super_secret_vtech_crm_key_2026';
        payload = await this.jwtService.verifyAsync(token, { secret });
      } catch (e: any) {
        this.logger.debug(`Socket token verification failed: ${e.message}`);
        client.emit('error', { message: 'Invalid authentication token' });
        client.disconnect(true);
        return;
      }

      const tokenUserId = payload?.sub || payload?.id;
      if (!tokenUserId) {
        client.disconnect(true);
        return;
      }

      const dbUser = await this.prisma.user.findFirst({
        where: { id: String(tokenUserId), deletedAt: null },
        select: {
          id: true,
          organizationId: true,
          branchId: true,
          designation: true,
          email: true,
          status: true,
          permissionTemplate: { select: { name: true } },
        },
      });
      if (!dbUser || dbUser.status !== StatusEnum.ACTIVE) {
        client.disconnect(true);
        return;
      }

      const userId = dbUser.id;
      const orgId = dbUser.organizationId;
      const branchId = dbUser.branchId;
      const desigLower = (dbUser.designation || '').toLowerCase();
      const tplLower = (dbUser.permissionTemplate?.name || '').toLowerCase();
      const isPlatformOwner =
        desigLower === 'crafzio_admin' || desigLower.includes('crafzio');
      const isSuperAdmin =
        !isPlatformOwner &&
        (desigLower.includes('super admin') ||
          desigLower.includes('superadmin') ||
          desigLower.includes('organization admin') ||
          desigLower.includes('org admin') ||
          tplLower.includes('super admin') ||
          dbUser.email === 'admin@vtech.com');

      client.data.userId = userId;
      client.data.orgId = orgId;
      client.data.branchId = branchId;
      client.data.isSuperAdmin = isSuperAdmin;
      client.data.isPlatformOwner = isPlatformOwner;

      client.join(`user:${userId}`);
      if (userId.toLowerCase() !== userId) {
        client.join(`user:${userId.toLowerCase()}`);
      }
      this.logger.log(`Client ${client.id} joined verified user room: user:${userId}`);

      if (orgId) {
        client.join(`org:${orgId}`);
        if (isSuperAdmin) {
          client.join(`org-admins:${orgId}`);
        }
      }
      if (branchId) {
        client.join(`branch:${branchId}`);
      }

      client.emit('connected', { status: 'ok', socketId: client.id, userId });
    } catch (err: any) {
      this.logger.error(`Error during socket connection: ${err.message}`);
      client.disconnect(true);
    }
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('join:user')
  handleJoinUserRoom(@ConnectedSocket() client: Socket, @MessageBody() data: { userId: string }) {
    // Only allow joining the authenticated socket user's own room
    const verifiedUserId = client.data?.userId as string | undefined;
    if (!verifiedUserId) return;
    if (data?.userId && data.userId.trim().toLowerCase() !== verifiedUserId.toLowerCase()) {
      return;
    }
    client.join(`user:${verifiedUserId}`);
    if (verifiedUserId.toLowerCase() !== verifiedUserId) {
      client.join(`user:${verifiedUserId.toLowerCase()}`);
    }
    return { event: 'joined', room: `user:${verifiedUserId}` };
  }

  @SubscribeMessage('join:branch')
  async handleJoinBranch(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { branchId: string },
  ) {
    if (!data?.branchId) return;
    const targetBranchId = String(data.branchId).trim();
    if (!targetBranchId || targetBranchId === 'all' || targetBranchId === 'branch-all' || targetBranchId === 'All Branches') {
      return;
    }

    const isSuperAdmin = Boolean(client.data?.isSuperAdmin || client.data?.isPlatformOwner);
    const clientBranchId = client.data?.branchId;

    // Normal staff can only join their assigned branch room
    if (!isSuperAdmin && clientBranchId && clientBranchId !== targetBranchId) {
      this.logger.debug(`Socket ${client.id} denied join to non-assigned branch ${targetBranchId}`);
      return { event: 'denied', room: `branch:${targetBranchId}` };
    }

    client.join(`branch:${targetBranchId}`);
    this.logger.log(`Socket ${client.id} joined branch room: branch:${targetBranchId}`);
    return { event: 'joined', room: `branch:${targetBranchId}` };
  }

  @SubscribeMessage('leave:branch')
  handleLeaveBranch(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { branchId: string },
  ) {
    if (!data?.branchId) return;
    client.leave(`branch:${data.branchId.trim()}`);
    return { event: 'left', room: `branch:${data.branchId.trim()}` };
  }

  sendCrmEvent(params: {
    event: string;
    entity: string;
    organizationId?: string | null;
    branchId?: string | null;
    userId?: string | null;
    data?: any;
  }) {
    if (!this.server) return;
    const payload = {
      event: params.event,
      entity: params.entity,
      organizationId: params.organizationId || null,
      branchId: params.branchId || null,
      userId: params.userId || null,
      data: params.data || null,
      timestamp: new Date().toISOString(),
    };

    const cleanBranchId =
      params.branchId &&
      params.branchId !== 'all' &&
      params.branchId !== 'branch-all' &&
      params.branchId !== 'All Branches'
        ? String(params.branchId).trim()
        : null;

    if (cleanBranchId && params.organizationId) {
      this.server.to(`branch:${cleanBranchId}`).emit('crm:event', payload);
      this.server.to(`org-admins:${params.organizationId}`).emit('crm:event', payload);
    } else if (cleanBranchId) {
      this.server.to(`branch:${cleanBranchId}`).emit('crm:event', payload);
    } else if (params.organizationId) {
      this.server.to(`org:${params.organizationId}`).emit('crm:event', payload);
    }
    if (params.userId) {
      this.server.to(`user:${params.userId}`).emit('crm:event', payload);
    }
  }

  sendToUser(userId: string, event: string, payload: any) {
    if (this.server && userId) {
      const cleanId = userId.trim();
      this.server.to(`user:${cleanId}`).emit(event, payload);
      if (cleanId.toLowerCase() !== cleanId) {
        this.server.to(`user:${cleanId.toLowerCase()}`).emit(event, payload);
      }
    }
  }

  sendToBranch(branchId: string, event: string, payload: any) {
    if (this.server) {
      this.server.to(`branch:${branchId}`).emit(event, payload);
    }
  }

  sendToOrg(orgId: string, event: string, payload: any) {
    if (this.server) {
      this.server.to(`org:${orgId}`).emit(event, payload);
    }
  }

  sendToOrgAdmins(orgId: string, event: string, payload: any) {
    if (this.server && orgId) {
      this.server.to(`org-admins:${orgId}`).emit(event, payload);
    }
  }

  broadcast(event: string, payload: any) {
    if (this.server) {
      this.server.emit(event, payload);
    }
  }
}
