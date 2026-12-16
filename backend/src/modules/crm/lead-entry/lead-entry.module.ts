import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../../database/database.module';
import { LeadEntryController } from './lead-entry.controller';
import { LeadEntryService } from './lead-entry.service';
import { LeadEntryRepository } from './lead-entry.repository';

@Module({
  imports: [DatabaseModule],
  controllers: [LeadEntryController],
  providers: [LeadEntryService, LeadEntryRepository],
  exports: [LeadEntryService, LeadEntryRepository],
})
export class LeadEntryModule {}
