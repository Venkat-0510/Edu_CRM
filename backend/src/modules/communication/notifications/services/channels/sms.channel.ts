import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NotificationChannel } from '@prisma/client';
import {
  INotificationChannelProvider,
  NotificationPayload,
  ChannelDeliveryResult,
} from '../../interfaces/channel-provider.interface';

/**
 * SmsChannelProvider
 * Foundation provider interface for transactional SMS dispatch.
 *
 * Current Status: Foundation ready.
 * Remaining Integration Prerequisites:
 *  - Registered DLT Entity ID and approved Header / Sender ID (India regulatory compliance).
 *  - SMS Gateway credentials (e.g. MSG91, Textlocal, Twilio, or Fast2SMS API key).
 *  - DLT approved template IDs for transaction messages.
 */
@Injectable()
export class SmsChannelProvider implements INotificationChannelProvider {
  private readonly logger = new Logger(SmsChannelProvider.name);
  readonly channel = NotificationChannel.SMS;

  constructor(private readonly configService: ConfigService) {}

  isAvailable(): boolean {
    const smsApiKey = this.configService.get<string>('SMS_API_KEY');
    return !!smsApiKey;
  }

  async send(payload: NotificationPayload): Promise<ChannelDeliveryResult> {
    const toPhone = payload.recipientContact;
    if (!toPhone) {
      return {
        channel: this.channel,
        success: false,
        status: 'SKIPPED',
        error: 'Recipient phone number is missing for SMS dispatch.',
      };
    }

    if (!this.isAvailable()) {
      this.logger.log(
        `[SMS Notification Deferred] SMS gateway not configured. To: ${toPhone}, Message: "${payload.message}"`,
      );
      return {
        channel: this.channel,
        success: false,
        status: 'NOT_CONFIGURED',
        error: 'SMS gateway credentials not configured. External SMS dispatch deferred.',
      };
    }

    return {
      channel: this.channel,
      success: false,
      status: 'NOT_IMPLEMENTED',
      error: 'SMS gateway driver not active.',
    };
  }
}
