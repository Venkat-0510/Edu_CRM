import {
  Body,
  Controller,
  Get,
  Headers,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../core/auth/guards/jwt-auth.guard';
import { GoogleSheetsService, SyncModuleName } from './google-sheets.service';

@Controller('google-sheets')
export class GoogleSheetsController {
  constructor(private readonly googleSheetsService: GoogleSheetsService) {}

  @Get('config')
  @UseGuards(JwtAuthGuard)
  getConfig(@Req() req: any) {
    const orgId = req.user?.organizationId || 'default-org';
    return { success: true, data: this.googleSheetsService.getConfig(orgId) };
  }

  @Post('config')
  @UseGuards(JwtAuthGuard)
  saveConfig(@Req() req: any, @Body() body: any) {
    const orgId = req.user?.organizationId || 'default-org';
    return {
      success: true,
      data: this.googleSheetsService.saveConfig(orgId, body),
    };
  }

  @Post('sync-now')
  @UseGuards(JwtAuthGuard)
  async syncNow(@Req() req: any) {
    const orgId = req.user?.organizationId || 'default-org';
    const data = await this.googleSheetsService.syncAllModules(orgId);
    return { success: true, data };
  }

  @Get('apps-script')
  @UseGuards(JwtAuthGuard)
  getAppsScript(@Req() req: any) {
    const orgId = req.user?.organizationId || 'default-org';
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    return {
      success: true,
      data: {
        script: this.googleSheetsService.getAppsScriptTemplate(orgId, baseUrl),
      },
    };
  }

  @Post('webhook')
  async handleWebhook(
    @Headers('x-sheets-webhook-secret') secret: string,
    @Body()
    body: {
      organizationId: string;
      module: SyncModuleName;
      action: 'CREATE' | 'UPDATE' | 'DELETE';
      record: Record<string, any>;
    },
  ) {
    return this.googleSheetsService.handleSheetWebhook(secret, body);
  }
}
