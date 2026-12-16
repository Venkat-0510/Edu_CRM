import { Module, forwardRef } from '@nestjs/common';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';
import { DashboardConfigService } from './dashboard-config.service';
import { DashboardDataService } from './dashboard-data.service';
import { AdmissionsModule } from '../../admissions/admissions/admissions.module';
import { StudentsModule } from '../../admissions/students/students.module';
import { FinanceModule } from '../../finance/fees/finance.module';
import { DocumentsModule } from '../../admissions/documents/documents.module';
import { WhatsAppModule } from '../../communication/whatsapp/whatsapp.module';

@Module({
  imports: [
    forwardRef(() => AdmissionsModule),
    forwardRef(() => StudentsModule),
    forwardRef(() => FinanceModule),
    forwardRef(() => DocumentsModule),
    forwardRef(() => WhatsAppModule),
  ],
  controllers: [DashboardController],
  providers: [DashboardService, DashboardConfigService, DashboardDataService],
  exports: [DashboardService, DashboardConfigService, DashboardDataService],
})
export class DashboardModule {}
