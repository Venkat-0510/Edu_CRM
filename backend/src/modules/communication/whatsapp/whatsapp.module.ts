import { Module } from '@nestjs/common';
import { WhatsAppController } from './controllers/whatsapp.controller';
import { WhatsAppAutomationController } from './controllers/whatsapp-automation.controller';
import { WhatsAppService } from './services/whatsapp.service';
import { WhatsAppAutomationService } from './services/whatsapp-automation.service';
import { WebSocketModule } from '../../../websocket/websocket.module';

@Module({
  imports: [WebSocketModule],
  controllers: [WhatsAppController, WhatsAppAutomationController],
  providers: [WhatsAppService, WhatsAppAutomationService],
  exports: [WhatsAppService, WhatsAppAutomationService],
})
export class WhatsAppModule {}
