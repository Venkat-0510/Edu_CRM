import { Module, forwardRef } from '@nestjs/common';
import { FinanceController } from './finance.controller';
import { FinanceService } from './finance.service';
import { AdmissionsModule } from '../../admissions/admissions/admissions.module';

@Module({
  imports: [forwardRef(() => AdmissionsModule)],
  controllers: [FinanceController],
  providers: [FinanceService],
  exports: [FinanceService],
})
export class FinanceModule {}
