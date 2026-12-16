import { Module, forwardRef } from '@nestjs/common';
import { DatabaseModule } from '../../../database/database.module';
import { AdmissionsModule } from '../../admissions/admissions/admissions.module';
import { CounselorModule } from '../counselor/counselor.module';
import { FollowupsController } from './followups.controller';
import { FollowupsService } from './followups.service';

@Module({
  imports: [
    DatabaseModule,
    forwardRef(() => CounselorModule),
    forwardRef(() => AdmissionsModule),
  ],
  controllers: [FollowupsController],
  providers: [FollowupsService],
  exports: [FollowupsService],
})
export class FollowupsModule {}
