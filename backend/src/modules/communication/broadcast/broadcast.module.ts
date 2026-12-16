import { Module, forwardRef } from '@nestjs/common';
import { BroadcastController } from './controllers/broadcast.controller';
import { BroadcastService } from './services/broadcast.service';
import { BroadcastAudienceService } from './services/broadcast-audience.service';
import { BroadcastQueueService } from './services/broadcast-queue.service';
import { WhatsAppModule } from '../whatsapp/whatsapp.module';

@Module({
  imports: [forwardRef(() => WhatsAppModule)],
  controllers: [BroadcastController],
  providers: [BroadcastService, BroadcastAudienceService, BroadcastQueueService],
  exports: [BroadcastService, BroadcastAudienceService, BroadcastQueueService],
})
export class BroadcastModule {}
