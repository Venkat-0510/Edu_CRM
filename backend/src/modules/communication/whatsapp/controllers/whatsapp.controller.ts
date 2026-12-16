import { Controller, Get, Post, Patch, Delete, Body, Query, UseGuards, HttpCode, HttpStatus, ForbiddenException, Request, Req, Headers, Res, Param, BadRequestException, UseInterceptors, UploadedFile } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import * as fs from 'fs';
import * as path from 'path';
import { JwtAuthGuard } from '../../../core/auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../core/auth/guards/permissions.guard';
import { Public, RequirePermissions, RequireAnyPermission } from '../../../../common/decorators/permissions.decorator';
import { isSameBranch } from '../../../../common/utils/tenant-scope.util';
import { WhatsAppService } from '../services/whatsapp.service';

@ApiTags('WhatsApp')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('whatsapp')
export class WhatsAppController {
  constructor(private readonly whatsAppService: WhatsAppService) { }

  private resolveBranchId(req: any, queryBranchId?: string): string {
    const user = req.user || {};
    const canSelectAnyBranch = Boolean(user.isPlatformOwner || user.isSuperAdmin);
    const explicitBranch = queryBranchId;

    if (canSelectAnyBranch) {
      if (explicitBranch && explicitBranch !== 'all' && explicitBranch !== 'branch-all' && explicitBranch !== 'All Branches') {
        return explicitBranch;
      }
      const headerBranch = req.headers?.['x-branch-id'];
      if (headerBranch && headerBranch !== 'all' && headerBranch !== 'branch-all' && headerBranch !== 'All Branches') {
        return headerBranch;
      }
    } else if (
      explicitBranch &&
      explicitBranch !== 'all' &&
      explicitBranch !== 'branch-all' &&
      explicitBranch !== 'All Branches' &&
      explicitBranch !== 'b-main' &&
      explicitBranch !== 'branch-main' &&
      explicitBranch !== 'main' &&
      !isSameBranch(explicitBranch, user.branchId || user.branchName)
    ) {
      throw new ForbiddenException('Access denied: cannot access WhatsApp resources for a different branch');
    }

    if (user.branchId && user.branchId !== 'all' && user.branchId !== 'branch-all' && user.branchId !== 'All Branches') {
      return user.branchId;
    }

    if (user.effectiveBranchId && user.effectiveBranchId !== 'all' && user.effectiveBranchId !== 'branch-all' && user.effectiveBranchId !== 'All Branches') {
      return user.effectiveBranchId;
    }

    if (explicitBranch && explicitBranch !== 'all' && explicitBranch !== 'branch-all' && explicitBranch !== 'All Branches') {
      return explicitBranch;
    }

    return '';
  }

  private async resolveAuthorizedBranchId(req: any, queryBranchId?: string): Promise<string> {
    const rawBranchId = this.resolveBranchId(req, queryBranchId);
    if (!rawBranchId) return '';
    const organizationId = req.user?.isPlatformOwner ? undefined : req.user?.organizationId;
    const resolved = await this.whatsAppService.resolveDbBranchId(rawBranchId, organizationId);
    if (!resolved) {
      throw new ForbiddenException('Access denied: branch not found or does not belong to your organization');
    }
    return resolved;
  }

  @ApiBearerAuth()
  @RequireAnyPermission('whatsapp.view', 'whatsapp.manage_settings', 'integrations.view')
  @Get('integration')
  @ApiOperation({ summary: 'Get WhatsApp integration details for active branch' })
  async getIntegration(@Request() req: any, @Query('branchId') queryBranchId?: string) {
    const branchId = await this.resolveAuthorizedBranchId(req, queryBranchId);
    const organizationId = req.user?.organizationId;
    const data = await this.whatsAppService.getIntegration(branchId || undefined, organizationId);
    return { success: true, data };
  }

  @ApiBearerAuth()
  @RequireAnyPermission('whatsapp.manage_settings', 'integrations.manage')
  @Post('integration')
  @ApiOperation({ summary: 'Save/Update WhatsApp integration details for active branch' })
  async saveIntegration(@Request() req: any, @Body() body: any, @Query('branchId') queryBranchId?: string) {
    const branchId = await this.resolveAuthorizedBranchId(req, queryBranchId);
    const organizationId = req.user?.organizationId;
    const userId = req.user?.sub || req.user?.id;

    if (!organizationId) {
      throw new ForbiddenException('Organization context missing.');
    }
    if (!branchId) {
      throw new BadRequestException('Branch selection required. Please select a specific branch to save WhatsApp integration.');
    }

    // Security Verification: Require user password to save sensitive credentials
    const isPasswordValid = await this.whatsAppService.verifyUserPassword(userId, body?.confirmPassword);
    if (!isPasswordValid) {
      throw new BadRequestException('Security verification failed: Invalid user password.');
    }

    const data = await this.whatsAppService.saveIntegration(branchId, organizationId, body);
    return { success: true, message: 'WhatsApp integration credentials updated successfully.', data };
  }

  @ApiBearerAuth()
  @RequireAnyPermission('whatsapp.manage_settings', 'integrations.manage')
  @Post('test-connection')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Test active branch WhatsApp credentials with Meta API' })
  async testConnection(@Request() req: any, @Query('branchId') queryBranchId?: string) {
    const branchId = await this.resolveAuthorizedBranchId(req, queryBranchId);
    const organizationId = req.user?.organizationId;
    if (!branchId) {
      throw new BadRequestException('Branch selection required. Please select a specific branch.');
    }
    return this.whatsAppService.testConnection(branchId, organizationId);
  }

  @ApiBearerAuth()
  @RequirePermissions('whatsapp.send_message')
  @Post('send')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Send a WhatsApp message' })
  async sendMessage(
    @Request() req: any,
    @Body() body: { to: string; text?: string; media?: any; buttons?: any[]; senderName?: string },
    @Query('branchId') queryBranchId?: string,
  ) {
    const branchId = await this.resolveAuthorizedBranchId(req, queryBranchId);
    if (!branchId) {
      throw new BadRequestException('Branch selection required. Please select a specific branch.');
    }
    const senderName = body.senderName || req.user?.name || [req.user?.firstName, req.user?.lastName].filter(Boolean).join(' ').trim() || req.user?.firstName || undefined;
    return this.whatsAppService.sendMessage(branchId, body.to, body.text || '', body.media, body.buttons, senderName);
  }

  @ApiBearerAuth()
  @RequireAnyPermission('whatsapp.send_message', 'leads.edit', 'leads.create')
  @Post('send-group-invite')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Send WhatsApp Group Invitations to selected contacts and Excel leads' })
  async sendGroupInvite(
    @Request() req: any,
    @Body()
    body: {
      groupName: string;
      groupLink: string;
      message?: string;
      recipients: Array<{
        name: string;
        phone: string;
        course?: string;
        isExistingInCrm?: boolean;
        leadId?: string;
      }>;
      autoSaveNewLeads?: boolean;
      senderName?: string;
    },
    @Query('branchId') queryBranchId?: string,
  ) {
    const branchId = await this.resolveAuthorizedBranchId(req, queryBranchId);
    if (!branchId) {
      throw new BadRequestException('Branch selection required. Please select a specific branch.');
    }
    const organizationId = req.user?.organizationId;
    const senderName =
      body.senderName ||
      req.user?.name ||
      [req.user?.firstName, req.user?.lastName].filter(Boolean).join(' ').trim() ||
      req.user?.firstName ||
      undefined;

    return this.whatsAppService.sendGroupInvite(branchId, organizationId, {
      ...body,
      senderName,
    });
  }

  @ApiBearerAuth()
  @RequirePermissions('whatsapp.send_message')
  @Post('send-media')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({ summary: 'Send a media message (Document, Photo, Video) to WhatsApp' })
  async sendMediaMessage(
    @Request() req: any,
    @UploadedFile() file: any,
    @Body('to') to: string,
    @Body('caption') caption?: string,
    @Body('type') explicitType?: string,
    @Body('senderName') bodySenderName?: string,
    @Query('branchId') queryBranchId?: string,
  ) {
    if (!file) {
      throw new BadRequestException('No file provided');
    }
    if (!to) {
      throw new BadRequestException('Recipient phone number (to) is required');
    }
    const branchId = await this.resolveAuthorizedBranchId(req, queryBranchId);
    if (!branchId) {
      throw new BadRequestException('Branch selection required. Please select a specific branch.');
    }
    const senderName = bodySenderName || req.user?.name || [req.user?.firstName, req.user?.lastName].filter(Boolean).join(' ').trim() || req.user?.firstName || undefined;
    return this.whatsAppService.sendMedia(branchId, to, file, caption || '', explicitType, senderName);
  }

  @ApiBearerAuth()
  @RequireAnyPermission('whatsapp.view_conversations', 'whatsapp.view')
  @Get('chats')
  @ApiOperation({ summary: 'Get branch active WhatsApp chats list' })
  async getChats(@Request() req: any, @Query('branchId') queryBranchId?: string) {
    const branchId = await this.resolveAuthorizedBranchId(req, queryBranchId);
    if (!branchId) {
      return { success: true, data: [], message: 'Branch selection required.' };
    }
    const organizationId = req.user?.organizationId;
    const data = await this.whatsAppService.getChats(branchId, organizationId);
    return { success: true, data };
  }

  @ApiBearerAuth()
  @RequireAnyPermission('whatsapp.view_conversation_history', 'whatsapp.view_conversations', 'whatsapp.view')
  @Get('chats/:phone')
  @ApiOperation({ summary: 'Get branch chat message history for a lead phone number' })
  async getChatHistory(
    @Request() req: any,
    @Param('phone') phone: string,
    @Query('branchId') queryBranchId?: string,
  ) {
    const branchId = await this.resolveAuthorizedBranchId(req, queryBranchId);
    if (!branchId) {
      return { success: true, data: [] };
    }
    const data = await this.whatsAppService.getChatHistory(branchId, phone);
    return { success: true, data };
  }

  @ApiBearerAuth()
  @RequireAnyPermission('whatsapp.view_conversations', 'whatsapp.send_message')
  @Post('chats/:phone/read')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark incoming messages for a phone as read' })
  async markChatAsRead(
    @Request() req: any,
    @Param('phone') phone: string,
    @Query('branchId') queryBranchId?: string,
  ) {
    const branchId = await this.resolveAuthorizedBranchId(req, queryBranchId);
    if (!branchId) {
      return { success: false, message: 'Branch selection required' };
    }
    const organizationId = req.user?.organizationId;
    return this.whatsAppService.markChatAsRead(branchId, phone, organizationId);
  }

  @ApiBearerAuth()
  @RequireAnyPermission('whatsapp.delete_template', 'whatsapp.manage_settings')
  @Delete('chats/:phone')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Clear or delete chat history for a phone number' })
  async clearChatHistory(
    @Request() req: any,
    @Param('phone') phone: string,
    @Query('branchId') queryBranchId?: string,
  ) {
    const branchId = await this.resolveAuthorizedBranchId(req, queryBranchId);
    if (!branchId) {
      throw new BadRequestException('Branch selection required');
    }
    return this.whatsAppService.clearChatHistory(branchId, phone);
  }

  @ApiBearerAuth()
  @RequireAnyPermission('whatsapp.view_conversations', 'leads.view', 'whatsapp.view')
  @Get('leads/search')
  @ApiOperation({ summary: 'Search CRM leads to associate with WhatsApp chat' })
  async searchLeads(
    @Request() req: any,
    @Query('q') query: string,
    @Query('branchId') queryBranchId?: string,
  ) {
    const branchId = await this.resolveAuthorizedBranchId(req, queryBranchId);
    if (!branchId) {
      return { success: true, data: [] };
    }
    const organizationId = req.user?.organizationId;
    const data = await this.whatsAppService.searchLeads(branchId, query, organizationId);
    return { success: true, data };
  }

  @ApiBearerAuth()
  @RequireAnyPermission('whatsapp.edit', 'leads.edit', 'whatsapp.view_conversations')
  @Post('chats/:phone/link-lead')
  @ApiOperation({ summary: 'Link WhatsApp chat phone to a CRM lead' })
  async linkChatToLead(
    @Request() req: any,
    @Param('phone') phone: string,
    @Body('leadId') leadId: string,
    @Query('branchId') queryBranchId?: string,
  ) {
    const branchId = await this.resolveAuthorizedBranchId(req, queryBranchId);
    if (!branchId) {
      throw new BadRequestException('Branch selection required');
    }
    const organizationId = req.user?.organizationId;
    return this.whatsAppService.linkChatToLead(branchId, phone, leadId, organizationId);
  }

  @ApiBearerAuth()
  @RequireAnyPermission('whatsapp.view_conversations', 'whatsapp.view')
  @Get('opt-outs')
  @ApiOperation({ summary: 'List all WhatsApp opt-out / DNC entries' })
  async getOptOuts(@Request() req: any) {
    const organizationId = req.user?.organizationId;
    if (!organizationId) return { success: true, data: [] };
    const data = await this.whatsAppService.getOptOuts(organizationId);
    return { success: true, data };
  }

  @ApiBearerAuth()
  @RequireAnyPermission('whatsapp.edit', 'whatsapp.manage_settings')
  @Post('opt-outs')
  @ApiOperation({ summary: 'Manually add a phone number to WhatsApp opt-out / DNC list' })
  async addOptOut(
    @Request() req: any,
    @Body('phone') phone: string,
    @Body('reason') reason?: string,
  ) {
    const organizationId = req.user?.organizationId;
    if (!organizationId) throw new BadRequestException('Organization context required');
    const data = await this.whatsAppService.addOptOut(organizationId, phone, reason);
    return { success: true, message: 'Phone added to opt-out list', data };
  }

  @ApiBearerAuth()
  @RequireAnyPermission('whatsapp.edit', 'whatsapp.manage_settings')
  @Delete('opt-outs/:phone')
  @ApiOperation({ summary: 'Remove a phone number from WhatsApp opt-out / DNC list (re-subscribe)' })
  async removeOptOut(
    @Request() req: any,
    @Param('phone') phone: string,
  ) {
    const organizationId = req.user?.organizationId;
    if (!organizationId) throw new BadRequestException('Organization context required');
    return this.whatsAppService.removeOptOut(organizationId, phone);
  }

  @ApiBearerAuth()
  @RequireAnyPermission('whatsapp.view', 'whatsapp.send_template_message')
  @Get('templates')
  @ApiOperation({ summary: 'Get WhatsApp message templates for active branch' })
  async getTemplates(@Request() req: any, @Query('branchId') queryBranchId?: string) {
    const branchId = await this.resolveAuthorizedBranchId(req, queryBranchId);
    if (!branchId) {
      return { success: true, data: [] };
    }
    const organizationId = req.user?.organizationId;
    const data = await this.whatsAppService.getTemplates(branchId, organizationId);
    return { success: true, data };
  }

  @ApiBearerAuth()
  @RequirePermissions('whatsapp.create_template')
  @Post('templates/sync')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Sync WhatsApp templates from Meta Graph API' })
  async syncTemplates(@Request() req: any, @Query('branchId') queryBranchId?: string) {
    const branchId = await this.resolveAuthorizedBranchId(req, queryBranchId);
    const organizationId = req.user?.organizationId;
    if (!branchId) {
      throw new BadRequestException('Branch selection required. Please select a specific branch.');
    }
    return this.whatsAppService.syncTemplatesFromMeta(branchId, organizationId);
  }

  @ApiBearerAuth()
  @RequirePermissions('whatsapp.create_template')
  @Post('templates/media-upload')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({ summary: 'Upload media for WhatsApp template header' })
  async uploadTemplateMedia(
    @Request() req: any,
    @UploadedFile() file: any,
    @Query('branchId') queryBranchId?: string,
  ) {
    if (!file) {
      throw new BadRequestException('No file provided');
    }
    const branchId = await this.resolveAuthorizedBranchId(req, queryBranchId);
    if (!branchId) {
      throw new BadRequestException('Branch selection required. Please select a specific branch.');
    }
    const ext = path.extname(file.originalname || '') || '.png';
    const filename = `header-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;

    const targetDirs = [
      path.resolve(process.cwd(), 'uploads', 'whatsapp'),
      path.resolve(process.cwd(), 'backend', 'uploads', 'whatsapp'),
      path.resolve(__dirname, '../../../../uploads', 'whatsapp'),
    ];
    for (const dir of targetDirs) {
      try {
        if (!fs.existsSync(dir)) {
          fs.mkdirSync(dir, { recursive: true });
        }
        fs.writeFileSync(path.join(dir, filename), file.buffer);
      } catch (err) {}
    }

    const port = process.env.PORT || 3001;
    const url = `http://localhost:${port}/uploads/whatsapp/${filename}`;
    return {
      success: true,
      url,
      filename: file.originalname || filename,
      size: file.size,
      mimeType: file.mimetype,
    };
  }

  @ApiBearerAuth()
  @RequirePermissions('whatsapp.create_template')
  @Post('templates')
  @ApiOperation({ summary: 'Create a new WhatsApp message template' })
  async createTemplate(@Request() req: any, @Body() body: any, @Query('branchId') queryBranchId?: string) {
    const branchId = await this.resolveAuthorizedBranchId(req, queryBranchId);
    if (!branchId) {
      throw new BadRequestException('Branch selection required. Please select a specific branch.');
    }
    const organizationId = req.user?.organizationId;
    const userId = req.user?.sub || req.user?.id;
    const data = await this.whatsAppService.createTemplate(branchId, body, organizationId, userId);
    return { success: true, message: 'WhatsApp template created successfully.', data };
  }

  @ApiBearerAuth()
  @RequirePermissions('whatsapp.edit_template')
  @Patch('templates/:id')
  @ApiOperation({ summary: 'Update an existing WhatsApp message template' })
  async updateTemplate(
    @Request() req: any,
    @Param('id') id: string,
    @Body() body: any,
    @Query('branchId') queryBranchId?: string,
  ) {
    const branchId = await this.resolveAuthorizedBranchId(req, queryBranchId);
    if (!branchId) {
      throw new BadRequestException('Branch selection required. Please select a specific branch.');
    }
    const organizationId = req.user?.organizationId;
    const data = await this.whatsAppService.updateTemplate(branchId, id, body, organizationId);
    return { success: true, message: 'WhatsApp template updated successfully.', data };
  }

  @ApiBearerAuth()
  @RequirePermissions('whatsapp.delete_template')
  @Delete('templates/:id')
  @ApiOperation({ summary: 'Delete a WhatsApp message template by ID' })
  async deleteTemplate(@Request() req: any, @Param('id') id: string, @Query('branchId') queryBranchId?: string) {
    const branchId = await this.resolveAuthorizedBranchId(req, queryBranchId);
    if (!branchId) {
      throw new BadRequestException('Branch selection required. Please select a specific branch.');
    }
    const organizationId = req.user?.organizationId;
    return this.whatsAppService.deleteTemplate(branchId, id, organizationId);
  }

  @ApiBearerAuth()
  @RequirePermissions('whatsapp.send_template_message')
  @Post('send-template')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Send a WhatsApp template message to a contact' })
  async sendTemplateMessage(
    @Request() req: any,
    @Body() body: { to: string; templateId?: string; templateName?: string; parameters?: Record<string, string>; senderName?: string },
    @Query('branchId') queryBranchId?: string,
  ) {
    const branchId = await this.resolveAuthorizedBranchId(req, queryBranchId);
    const organizationId = req.user?.organizationId;
    if (!branchId) {
      throw new BadRequestException('Branch selection required. Please select a specific branch.');
    }
    const targetTemplate = body.templateId || body.templateName;
    if (!targetTemplate) {
      throw new BadRequestException('templateId or templateName is required');
    }
    const senderName = body.senderName || req.user?.name || [req.user?.firstName, req.user?.lastName].filter(Boolean).join(' ').trim() || req.user?.firstName || undefined;
    return this.whatsAppService.sendTemplateMessage(branchId, body.to, targetTemplate, body.parameters, senderName, organizationId);
  }

  @Public()
  @Get('webhook')
  @ApiOperation({ summary: 'Verify WhatsApp Webhook challenge' })
  async verifyWebhook(
    @Query('hub.mode') mode: string,
    @Query('hub.verify_token') token: string,
    @Query('hub.challenge') challenge: string,
    @Res() res: any,
  ) {
    if (mode === 'subscribe' && token) {
      const isVerified = await this.whatsAppService.verifyWebhook(token);
      if (isVerified) {
        res.setHeader('Content-Type', 'text/plain');
        return res.status(HttpStatus.OK).send(challenge);
      }
    }
    throw new ForbiddenException('Webhook verification failed');
  }

  @Public()
  @Post('webhook')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Handle incoming WhatsApp webhook callbacks' })
  async handleWebhook(
    @Body() body: any,
    @Req() req: any,
    @Headers('x-hub-signature-256') signatureHeader?: string,
  ) {
    return this.whatsAppService.handleWebhookPayload(body, req?.rawBody, signatureHeader);
  }
}
