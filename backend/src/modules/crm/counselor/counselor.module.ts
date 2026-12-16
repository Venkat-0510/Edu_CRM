import { Module, forwardRef } from '@nestjs/common';
import { DatabaseModule } from '../../../database/database.module';
import { AdmissionsModule } from '../../admissions/admissions/admissions.module';
import { CounselingController } from './counseling.controller';
import { CounselingService } from './counseling.service';

@Module({
  imports: [DatabaseModule, forwardRef(() => AdmissionsModule)],
  controllers: [CounselingController],
  providers: [CounselingService],
  exports: [CounselingService],
})
export class CounselorModule {}
