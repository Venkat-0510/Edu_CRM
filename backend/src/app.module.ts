import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { CacheModule } from '@nestjs/cache-manager';
import { redisStore } from 'cache-manager-redis-yet';
import { DatabaseModule } from './database/database.module';
import { StorageModule } from './storage/storage.module';
import { BranchesModule } from './modules/core/branches/branches.module';
import { UsersModule } from './modules/core/users/users.module';
import { AuthModule } from './modules/core/auth/auth.module';
import { PermissionsModule } from './modules/core/permissions/permissions.module';
import { WebsiteLeadsModule } from './modules/crm/website-leads/website-leads.module';
import { LeadsModule } from './modules/crm/leads/leads.module';
import { FollowupsModule } from './modules/crm/followups/followups.module';
import { CounselorModule } from './modules/crm/counselor/counselor.module';
import { MastersModule } from './modules/masters/masters/masters.module';
import { DashboardModule } from './modules/reporting/dashboard/dashboard.module';
import { AdmissionsModule } from './modules/admissions/admissions/admissions.module';
import { DocumentsModule } from './modules/admissions/documents/documents.module';
import { StudentsModule } from './modules/admissions/students/students.module';
import { FinanceModule } from './modules/finance/fees/finance.module';
import { RazorpayModule } from './modules/finance/razorpay/razorpay.module';
import { WhatsAppModule } from './modules/communication/whatsapp/whatsapp.module';
import { BroadcastModule } from './modules/communication/broadcast/broadcast.module';
import { NotificationsModule } from './modules/communication/notifications/notifications.module';
import { WebSocketModule } from './websocket/websocket.module';
import { LeadEntryModule } from './modules/crm/lead-entry/lead-entry.module';
import { CrafzioModule } from './modules/crafzio/crafzio.module';
import { IntegrationsModule } from './modules/system/integrations/integrations.module';
import { GoogleSheetsModule } from './modules/system/google-sheets/google-sheets.module';
import { GoogleMeetModule } from './modules/communication/google-meet/google-meet.module';
import appConfig from './config/app.config';
import databaseConfig from './config/database.config';
import redisConfig from './config/redis.config';
import awsConfig from './config/aws.config';
import jwtConfig from './config/jwt.config';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig, databaseConfig, redisConfig, awsConfig, jwtConfig],
    }),
    CacheModule.registerAsync({
      isGlobal: true,
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: async (configService: ConfigService) => {
        const host = configService.get<string>('redis.host');
        const port = configService.get<number>('redis.port');
        const password = configService.get<string>('redis.password');
        const ttl = configService.get<number>('redis.ttl');

        try {
          const store = await redisStore({
            socket: {
              host,
              port,
            },
            password,
            ttl,
          });

          return { store };
        } catch (error) {
          // If Redis is not available locally, fall back to memory caching
          console.warn('Failed to connect to Redis, caching will run in-memory:', error.message);
          return {};
        }
      },
    }),
    DatabaseModule,
    StorageModule,
    BranchesModule,
    UsersModule,
    AuthModule,
    PermissionsModule,
    WebsiteLeadsModule,
    LeadsModule,
    FollowupsModule,
    CounselorModule,
    MastersModule,
    DashboardModule,
    AdmissionsModule,
    DocumentsModule,
    StudentsModule,
    FinanceModule,
    RazorpayModule,
    WhatsAppModule,
    BroadcastModule,
    NotificationsModule,
    WebSocketModule,
    LeadEntryModule,
    CrafzioModule,
    IntegrationsModule,
    GoogleSheetsModule,
    GoogleMeetModule,
  ],
})
export class AppModule { }
