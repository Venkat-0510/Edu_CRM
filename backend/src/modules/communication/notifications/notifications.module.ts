import { Module } from '@nestjs/common';
import { NotificationsController } from './controllers/notifications.controller';
import { NotificationsService } from './services/notifications.service';
import { InAppChannelProvider } from './services/channels/in-app.channel';
import { WhatsAppChannelProvider } from './services/channels/whatsapp.channel';
import { EmailChannelProvider } from './services/channels/email.channel';
import { SmsChannelProvider } from './services/channels/sms.channel';
import { NotificationTemplateService } from './services/notification-template.service';
import { WhatsAppModule } from '../whatsapp/whatsapp.module';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';

@Module({
  imports: [
    WhatsAppModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('jwt.secret') || 'super_secret_vtech_crm_key_2026',
        signOptions: { expiresIn: '1d' },
      }),
    }),
  ],
  controllers: [NotificationsController],
  providers: [
    NotificationsService,
    InAppChannelProvider,
    WhatsAppChannelProvider,
    EmailChannelProvider,
    SmsChannelProvider,
    NotificationTemplateService,
  ],
  exports: [
    NotificationsService,
    InAppChannelProvider,
    WhatsAppChannelProvider,
    EmailChannelProvider,
    SmsChannelProvider,
    NotificationTemplateService,
  ],
})
export class NotificationsModule {}
