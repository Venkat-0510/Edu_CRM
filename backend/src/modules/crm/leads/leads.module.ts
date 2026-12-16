import { Module, forwardRef } from '@nestjs/common';
import { LeadsController } from './leads.controller';
import { DatabaseModule } from '../../../database/database.module';
import { LeadEntryModule } from '../lead-entry/lead-entry.module';
import { NotificationsModule } from '../../communication/notifications/notifications.module';
import { AdmissionsModule } from '../../admissions/admissions/admissions.module';
import { FollowupsModule } from '../followups/followups.module';
import { CounselorModule } from '../counselor/counselor.module';

@Module({
  imports: [
    DatabaseModule,
    LeadEntryModule,
    NotificationsModule,
    forwardRef(() => AdmissionsModule),
    forwardRef(() => FollowupsModule),
    forwardRef(() => CounselorModule),
  ],
  controllers: [LeadsController],
})
export class LeadsModule {}
