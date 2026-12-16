import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../../core/auth/guards/jwt-auth.guard';
import { WhatsAppAutomationService } from '../services/whatsapp-automation.service';

@Controller('whatsapp/automations')
@UseGuards(JwtAuthGuard)
export class WhatsAppAutomationController {
  constructor(private readonly automationService: WhatsAppAutomationService) {}

  @Get()
  list(
    @Req() req: any,
    @Query('category') category?: string,
    @Query('branchId') branchId?: string,
    @Query('status') status?: string,
  ) {
    const orgId = req.user?.organizationId || 'default-org';
    return this.automationService
      .listAutomations(orgId, { category, branchId, status })
      .then((data) => ({ success: true, data }));
  }

  @Get('executions/history')
  executions(@Req() req: any, @Query('automationId') automationId?: string) {
    const orgId = req.user?.organizationId || 'default-org';
    return this.automationService
      .listExecutions(orgId, automationId)
      .then((data) => ({ success: true, data }));
  }

  @Get(':id')
  getOne(@Req() req: any, @Param('id') id: string) {
    const orgId = req.user?.organizationId || 'default-org';
    return this.automationService
      .getAutomation(orgId, id)
      .then((data) => ({ success: true, data }));
  }

  @Post()
  create(@Req() req: any, @Body() body: any) {
    const orgId = req.user?.organizationId || 'default-org';
    const actorId = req.user?.id || req.user?.userId;
    return this.automationService
      .createAutomation(orgId, actorId, body)
      .then((data) => ({ success: true, data }));
  }

  @Patch(':id')
  update(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    const orgId = req.user?.organizationId || 'default-org';
    const actorId = req.user?.id || req.user?.userId;
    return this.automationService
      .updateAutomation(orgId, id, actorId, body)
      .then((data) => ({ success: true, data }));
  }

  @Post(':id/duplicate')
  duplicate(@Req() req: any, @Param('id') id: string) {
    const orgId = req.user?.organizationId || 'default-org';
    const actorId = req.user?.id || req.user?.userId;
    return this.automationService
      .duplicateAutomation(orgId, id, actorId)
      .then((data) => ({ success: true, data }));
  }

  @Post(':id/test-send')
  testSend(
    @Req() req: any,
    @Param('id') id: string,
    @Body() body: { phone: string; branchId?: string; variables?: Record<string, string> },
  ) {
    const orgId = req.user?.organizationId || 'default-org';
    return this.automationService
      .testSend(orgId, id, body)
      .then((data) => ({ success: true, data }));
  }

  @Post(':id/run-now')
  runNow(@Req() req: any, @Param('id') id: string) {
    const orgId = req.user?.organizationId || 'default-org';
    return this.automationService
      .runAutomationNow(orgId, id)
      .then((data) => ({ success: true, data }));
  }

  @Delete(':id')
  remove(@Req() req: any, @Param('id') id: string) {
    const orgId = req.user?.organizationId || 'default-org';
    return this.automationService
      .deleteAutomation(orgId, id)
      .then((data) => ({ success: true, data }));
  }
}
