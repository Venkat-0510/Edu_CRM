import { Injectable, Logger } from '@nestjs/common';
import { NotificationChannel, NotificationPriority, NotificationType, NotificationStatus } from '@prisma/client';
import { PrismaService } from '../../../../../database/prisma.service';
import { NotificationGateway } from '../../../../../websocket/notification.gateway';
import {
  INotificationChannelProvider,
  NotificationPayload,
  ChannelDeliveryResult,
} from '../../interfaces/channel-provider.interface';
import { maskSensitiveData } from '../notification-template.service';

@Injectable()
export class InAppChannelProvider implements INotificationChannelProvider {
  private readonly logger = new Logger(InAppChannelProvider.name);
  readonly channel = NotificationChannel.IN_APP;

  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: NotificationGateway,
  ) {}

  isAvailable(): boolean {
    return true;
  }

  async send(payload: NotificationPayload): Promise<ChannelDeliveryResult> {
    try {
      const type = (payload.metadata?.notificationType as NotificationType) || NotificationType.INFO;
      const priority = (payload.priority as NotificationPriority) || NotificationPriority.MEDIUM;
      const safeTitle = maskSensitiveData(payload.title);
      const safeMessage = maskSensitiveData(payload.message);

      const notification = await this.prisma.notification.create({
        data: {
          organizationId: payload.organizationId,
          branchId: payload.branchId || null,
          userId: payload.recipientId,
          title: safeTitle,
          message: safeMessage,
          notificationType: type,
          priority: priority,
          channel: NotificationChannel.IN_APP,
          status: NotificationStatus.UNREAD,
          relatedEntity: payload.relatedEntity || null,
          entityId: payload.entityId || null,
          actionUrl: payload.actionUrl || null,
          metadata: payload.metadata || {},
          sentAt: new Date(),
        },
      });

      // Calculate new unread count
      const unreadCount = await this.prisma.notification.count({
        where: {
          userId: payload.recipientId,
          status: NotificationStatus.UNREAD,
        },
      });

      // Emit real-time notification to user's room
      this.gateway.sendToUser(payload.recipientId, 'notification:new', notification);
      this.gateway.sendToUser(payload.recipientId, 'notification:count', { count: unreadCount });

      this.logger.log(`In-app notification ${notification.id} delivered to user ${payload.recipientId}`);

      return {
        channel: this.channel,
        success: true,
        messageId: notification.id,
        status: 'DELIVERED',
        deliveredAt: new Date(),
      };
    } catch (error: any) {
      this.logger.error(`Failed to deliver in-app notification: ${error.message}`, error.stack);
      return {
        channel: this.channel,
        success: false,
        status: 'FAILED',
        error: error.message,
      };
    }
  }
}
