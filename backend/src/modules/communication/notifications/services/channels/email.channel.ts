import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NotificationChannel } from '@prisma/client';
import {
  INotificationChannelProvider,
  NotificationPayload,
  ChannelDeliveryResult,
} from '../../interfaces/channel-provider.interface';

/**
 * EmailChannelProvider
 * Foundation provider interface for SMTP / transactional email delivery.
 *
 * Current Status: Foundation ready.
 * Remaining Integration Prerequisites:
 *  - SMTP transport configuration (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, FROM_EMAIL)
 *    or transactional provider (SendGrid, AWS SES, Resend, or Postmark API keys).
 *  - Configured email templates matching Section 20 of the Notification & Automation Design Document.
 */
@Injectable()
export class EmailChannelProvider implements INotificationChannelProvider {
  private readonly logger = new Logger(EmailChannelProvider.name);
  readonly channel = NotificationChannel.EMAIL;

  constructor(private readonly configService: ConfigService) {}

  isAvailable(): boolean {
    const smtpHost = this.configService.get<string>('SMTP_HOST');
    return !!smtpHost;
  }

  async send(payload: NotificationPayload): Promise<ChannelDeliveryResult> {
    const toEmail = payload.recipientContact;
    if (!toEmail) {
      return {
        channel: this.channel,
        success: false,
        status: 'SKIPPED',
        error: 'Recipient email address is missing.',
      };
    }

    if (!this.isAvailable()) {
      this.logger.log(
        `[Email Notification Deferred] SMTP provider not configured in environment. To: ${toEmail}, Subject: "${payload.title}"`,
      );
      return {
        channel: this.channel,
        success: false,
        status: 'NOT_CONFIGURED',
        error: 'SMTP email provider is not configured. External email dispatch deferred.',
      };
    }

    // When SMTP credentials are provided, nodemailer/transporter can be used here.
    return {
      channel: this.channel,
      success: false,
      status: 'NOT_IMPLEMENTED',
      error: 'SMTP transport driver not active.',
    };
  }
}
