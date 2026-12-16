import { Module } from '@nestjs/common';
import { WebsiteLeadsController } from './website-leads.controller';

@Module({
  controllers: [WebsiteLeadsController],
})
export class WebsiteLeadsModule {}
