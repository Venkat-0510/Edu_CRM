import { Injectable, Logger } from '@nestjs/common';
import { NotificationChannel } from '@prisma/client';
import { WhatsAppService } from '../../../whatsapp/services/whatsapp.service';
import {
  INotificationChannelProvider,
  NotificationPayload,
  ChannelDeliveryResult,
} from '../../interfaces/channel-provider.interface';

@Injectable()
export class WhatsAppChannelProvider implements INotificationChannelProvider {
  private readonly logger = new Logger(WhatsAppChannelProvider.name);
  readonly channel = NotificationChannel.WHATSAPP;

  constructor(private readonly whatsAppService: WhatsAppService) {}

  async isAvailable(branchId?: string): Promise<boolean> {
    if (!branchId) return false;
    try {
      const integration = await this.whatsAppService.getIntegration(branchId);
      return integration?.status === 'CONNECTED';
    } catch {
      return false;
    }
  }

  async send(payload: NotificationPayload): Promise<ChannelDeliveryResult> {
    const toPhone = payload.recipientContact;
    const branchId = payload.branchId;

    if (!toPhone) {
      return {
        channel: this.channel,
        success: false,
        status: 'SKIPPED',
        error: 'Recipient phone number is missing for WhatsApp delivery.',
      };
    }

    if (!branchId) {
      return {
        channel: this.channel,
        success: false,
        status: 'SKIPPED',
        error: 'Branch ID is missing for WhatsApp delivery configuration lookup.',
      };
    }

    try {
      // 1. DNC / Opt-Out Verification
      const isBlocked = await this.whatsAppService.isOptedOut(toPhone, payload.organizationId);
      if (isBlocked) {
        this.logger.warn(`WhatsApp notification skipped for ${toPhone}: recipient on Do Not Contact list.`);
        return {
          channel: this.channel,
          success: false,
          status: 'SKIPPED',
          error: 'Recipient has opted out of WhatsApp communications (DNC).',
        };
      }

      const isConfigured = await this.isAvailable(branchId);
      if (!isConfigured) {
        this.logger.warn(`WhatsApp is not connected for branch: ${branchId}`);
        return {
          channel: this.channel,
          success: false,
          status: 'UNAVAILABLE',
          error: 'WhatsApp Business API is not connected for this branch.',
        };
      }

      // 2. Meta Template Message delivery if templateName specified in metadata
      if (payload.metadata?.templateName) {
        const templateName = payload.metadata.templateName;
        const templateParams = payload.metadata.templateParams || {
          '1': payload.title || 'Notification',
          '2': payload.message,
        };

        const res = await this.whatsAppService.sendTemplateMessage(
          branchId,
          toPhone,
          templateName,
          templateParams,
          payload.metadata?.senderName,
          payload.organizationId,
        );

        return {
          channel: this.channel,
          success: true,
          messageId: res.messageId,
          status: 'SENT',
          deliveredAt: new Date(),
        };
      }

      // 3. Fallback to standard WhatsApp text message
      const text = payload.title ? `*${payload.title}*\n${payload.message}` : payload.message;
      const res = await this.whatsAppService.sendMessage(branchId, toPhone, text);

      return {
        channel: this.channel,
        success: true,
        messageId: res.messageId,
        status: 'SENT',
        deliveredAt: new Date(),
      };
    } catch (err: any) {
      this.logger.error(`WhatsApp notification failed: ${err.message}`);
      return {
        channel: this.channel,
        success: false,
        status: 'FAILED',
        error: err.message,
      };
    }
  }
}
