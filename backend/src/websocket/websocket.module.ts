import { Module, Global } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { NotificationGateway } from './notification.gateway';
import { DashboardEventsService } from './dashboard-events.service';

@Global()
@Module({
  imports: [
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('jwt.secret') || 'super_secret_vtech_crm_key_2026',
        signOptions: { expiresIn: '1d' },
      }),
    }),
  ],
  providers: [NotificationGateway, DashboardEventsService],
  exports: [NotificationGateway, DashboardEventsService],
})
export class WebSocketModule {}
