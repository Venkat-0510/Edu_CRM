import { NotificationChannel } from '@prisma/client';

export interface NotificationPayload {
  recipientId: string;
  recipientContact?: string; // phone or email
  title: string;
  message: string;
  organizationId: string;
  branchId?: string | null;
  relatedEntity?: string;
  entityId?: string;
  actionUrl?: string;
  metadata?: Record<string, any>;
  priority?: string;
}

export interface ChannelDeliveryResult {
  channel: NotificationChannel;
  success: boolean;
  messageId?: string;
  status: string;
  error?: string;
  deliveredAt?: Date;
}

export interface INotificationChannelProvider {
  readonly channel: NotificationChannel;
  isAvailable(scopeId?: string): Promise<boolean> | boolean;
  send(payload: NotificationPayload): Promise<ChannelDeliveryResult>;
}
