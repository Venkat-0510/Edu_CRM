import { Module, forwardRef } from '@nestjs/common';
import { AdmissionsController } from './admissions.controller';
import { AdmissionsService } from './admissions.service';
import { MastersModule } from '../../masters/masters/masters.module';
import { StudentsModule } from '../../admissions/students/students.module';
import { FinanceModule } from '../../finance/fees/finance.module';
import { DatabaseModule } from '../../../database/database.module';

@Module({
  imports: [
    DatabaseModule,
    MastersModule,
    forwardRef(() => StudentsModule),
    forwardRef(() => FinanceModule),
  ],
  controllers: [AdmissionsController],
  providers: [AdmissionsService],
  exports: [AdmissionsService],
})
export class AdmissionsModule {}
