import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../../database/database.module';
import { ApiKeyService } from './services/api-key.service';
import { LeadSourceService } from './services/lead-source.service';
import { IntegrationService } from './services/integration.service';
import { PublicLeadService } from './services/public-lead.service';
import { ApiKeyGuard } from './guards/api-key.guard';
import { PublicLeadController } from './controllers/public-lead.controller';
import { ApiKeyController } from './controllers/api-key.controller';
import { IntegrationController } from './controllers/integration.controller';
import { LeadSourceController } from './controllers/lead-source.controller';

@Module({
  imports: [DatabaseModule],
  controllers: [
    PublicLeadController,
    ApiKeyController,
    IntegrationController,
    LeadSourceController,
  ],
  providers: [
    ApiKeyService,
    LeadSourceService,
    IntegrationService,
    PublicLeadService,
    ApiKeyGuard,
  ],
  exports: [
    ApiKeyService,
    LeadSourceService,
    IntegrationService,
    PublicLeadService,
  ],
})
export class IntegrationsModule {}
