import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../core/auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../core/auth/guards/permissions.guard';
import { RequireAnyPermission } from '../../../../common/decorators/permissions.decorator';
import { isSameBranch } from '../../../../common/utils/tenant-scope.util';
import { BroadcastService } from '../services/broadcast.service';
import { BroadcastAudienceService } from '../services/broadcast-audience.service';
import { CreateBroadcastDto, UpdateBroadcastDto, ScheduleBroadcastDto } from '../dto/broadcast.dto';

@ApiTags('WhatsApp Broadcast')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('broadcasts')
export class BroadcastController {
  constructor(
    private readonly broadcastService: BroadcastService,
    private readonly audienceService: BroadcastAudienceService,
  ) {}

  private resolveBranchId(req: any, queryBranchId?: string, bodyBranchId?: string): string {
    const user = req.user || {};
    const canSelectAnyBranch = Boolean(user.isPlatformOwner || user.isSuperAdmin);
    const explicitBranch = queryBranchId || bodyBranchId;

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
      !isSameBranch(explicitBranch, user.branchId || user.branchName)
    ) {
      throw new ForbiddenException('Access denied: cannot access broadcast campaigns for a different branch');
    }

    if (user.branchId && user.branchId !== 'all' && user.branchId !== 'branch-all' && user.branchId !== 'All Branches') {
      return user.branchId;
    }

    if (user.effectiveBranchId && user.effectiveBranchId !== 'all' && user.effectiveBranchId !== 'branch-all' && user.effectiveBranchId !== 'All Branches') {
      return user.effectiveBranchId;
    }

    return '';
  }

  private getOrganizationId(req: any): string {
    const orgId = req.user?.organizationId;
    if (!orgId) {
      throw new ForbiddenException('Organization context missing.');
    }
    return orgId;
  }

  @RequireAnyPermission('whatsapp.view', 'whatsapp.manage_contacts')
  @Get('overview-stats')
  @ApiOperation({ summary: 'Get overall broadcast message delivery statistics' })
  async getOverviewStats(@Request() req: any, @Query('branchId') queryBranchId?: string) {
    const orgId = this.getOrganizationId(req);
    const branchId = this.resolveBranchId(req, queryBranchId);
    return this.broadcastService.getOverviewStats(orgId, branchId || null);
  }

  @RequireAnyPermission('whatsapp.view', 'whatsapp.manage_contacts')
  @Get('filter-options')
  @ApiOperation({ summary: 'Get available filter options for audience selection' })
  async getFilterOptions(
    @Request() req: any,
    @Query('branchId') queryBranchId?: string,
  ) {
    const orgId = this.getOrganizationId(req);
    const branchId = this.resolveBranchId(req, queryBranchId);
    const data = await this.audienceService.getFilterOptions(orgId, branchId || null);
    return {
      success: true,
      data,
    };
  }

  @RequireAnyPermission('whatsapp.view', 'whatsapp.manage_contacts')
  @Post('audience-preview')
  @ApiOperation({ summary: 'Calculate audience numbers from filters or uploaded contacts payload' })
  async postAudiencePreview(
    @Request() req: any,
    @Body() body: any,
    @Query('branchId') queryBranchId?: string,
  ) {
    const orgId = this.getOrganizationId(req);
    const branchId = this.resolveBranchId(req, queryBranchId || body?.branchId);
    const filter = body || {};

    const [result, filterOptions] = await Promise.all([
      this.audienceService.resolveAudience(orgId, branchId || null, filter),
      this.audienceService.getFilterOptions(orgId, branchId || null),
    ]);
    return {
      success: true,
      data: {
        totalMatched: result.totalMatched,
        totalMatches: result.totalMatched,
        eligibleCount: result.eligibleRecipients.length,
        excludedCount: result.excludedRecipients.length,
        duplicateCount: result.duplicatesRemoved,
        duplicatesRemoved: result.duplicatesRemoved,
        eligibleRecipients: result.eligibleRecipients,
        excludedRecipients: result.excludedRecipients,
        filterOptions,
        exclusionsBreakdown: {
          optedOut: result.excludedRecipients.filter((r) => r.reason === 'OPTED_OUT').length,
          invalidPhone: result.excludedRecipients.filter((r) => r.reason === 'INVALID_PHONE').length,
          duplicates: result.duplicatesRemoved,
        },
        sampleRecipients: result.eligibleRecipients.slice(0, 10).map((r) => ({
          id: r.contactId || '',
          name: r.recipientName,
          phone: r.phoneNumber,
          status: 'Eligible',
          course: r.course || '',
          branchId: r.branchId || '',
        })),
      },
    };
  }

  @RequireAnyPermission('whatsapp.view', 'whatsapp.manage_contacts')
  @Get('audience-preview')
  @ApiOperation({ summary: 'Calculate audience numbers, eligibility, and exclusions prior to creating campaign' })
  async getAudiencePreview(
    @Request() req: any,
    @Query('branchId') queryBranchId?: string,
    @Query('status') status?: string,
    @Query('leadStatus') leadStatus?: string,
    @Query('course') course?: string,
    @Query('courseInterest') courseInterest?: string,
    @Query('leadSource') leadSource?: string,
    @Query('assignedUserId') assignedUserId?: string,
    @Query('search') search?: string,
    @Query('requireConsent') requireConsent?: string,
  ) {
    const orgId = this.getOrganizationId(req);
    const branchId = this.resolveBranchId(req, queryBranchId);

    const filter: any = {};
    const effectiveStatus = status || leadStatus;
    if (effectiveStatus && effectiveStatus !== 'ALL') filter.statuses = [effectiveStatus];
    
    const effectiveCourse = course || courseInterest;
    if (effectiveCourse && effectiveCourse !== 'ALL') filter.courses = [effectiveCourse];

    if (leadSource && leadSource !== 'ALL') filter.leadSources = [leadSource];
    if (assignedUserId && assignedUserId !== 'ALL') filter.assignedUserId = assignedUserId;
    if (search && search.trim()) filter.search = search.trim();
    if (requireConsent !== undefined) filter.requireConsent = requireConsent !== 'false';

    const [result, filterOptions] = await Promise.all([
      this.audienceService.resolveAudience(orgId, branchId || null, filter),
      this.audienceService.getFilterOptions(orgId, branchId || null),
    ]);
    return {
      success: true,
      data: {
        totalMatched: result.totalMatched,
        totalMatches: result.totalMatched,
        eligibleCount: result.eligibleRecipients.length,
        excludedCount: result.excludedRecipients.length,
        duplicateCount: result.duplicatesRemoved,
        duplicatesRemoved: result.duplicatesRemoved,
        eligibleRecipients: result.eligibleRecipients,
        excludedRecipients: result.excludedRecipients,
        filterOptions,
        exclusionsBreakdown: {
          optedOut: result.excludedRecipients.filter((r) => r.reason === 'OPTED_OUT').length,
          invalidPhone: result.excludedRecipients.filter((r) => r.reason === 'INVALID_PHONE').length,
          duplicates: result.duplicatesRemoved,
        },
        sampleRecipients: result.eligibleRecipients.slice(0, 10).map((r) => ({
          id: r.contactId || '',
          name: r.recipientName,
          phone: r.phoneNumber,
          status: 'Eligible',
          course: r.course || '',
          branchId: r.branchId || '',
        })),
      },
    };
  }

  @RequireAnyPermission('whatsapp.view', 'whatsapp.manage_contacts')
  @Get()
  @ApiOperation({ summary: 'List all broadcast campaigns for active tenant and branch' })
  async getCampaigns(
    @Request() req: any,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('branchId') queryBranchId?: string,
  ) {
    const orgId = this.getOrganizationId(req);
    const branchId = this.resolveBranchId(req, queryBranchId);
    return this.broadcastService.getCampaigns(orgId, branchId || null, {
      page,
      limit,
      search,
      status,
      branchId,
    });
  }

  @RequireAnyPermission('whatsapp.view', 'whatsapp.manage_contacts')
  @Get(':id')
  @ApiOperation({ summary: 'Get details and statistics of a specific campaign' })
  async getCampaignById(
    @Request() req: any,
    @Param('id') id: string,
    @Query('branchId') queryBranchId?: string,
  ) {
    const orgId = this.getOrganizationId(req);
    const branchId = this.resolveBranchId(req, queryBranchId);
    return this.broadcastService.getCampaignById(id, orgId, branchId || null);
  }

  @RequireAnyPermission('whatsapp.create_template', 'whatsapp.send_template_message', 'whatsapp.send_message')
  @Post()
  @ApiOperation({ summary: 'Create a new draft broadcast campaign' })
  async createCampaign(
    @Request() req: any,
    @Body() dto: CreateBroadcastDto,
    @Query('branchId') queryBranchId?: string,
  ) {
    const orgId = this.getOrganizationId(req);
    const branchId = this.resolveBranchId(req, queryBranchId, dto.branchId);
    const userId = req.user.sub || req.user.id;
    return this.broadcastService.createCampaign(orgId, branchId || null, userId, dto);
  }

  @RequireAnyPermission('whatsapp.edit_template', 'whatsapp.send_template_message', 'whatsapp.manage_settings')
  @Patch(':id')
  @ApiOperation({ summary: 'Update an existing draft broadcast campaign' })
  async updateCampaign(
    @Request() req: any,
    @Param('id') id: string,
    @Body() dto: UpdateBroadcastDto,
    @Query('branchId') queryBranchId?: string,
  ) {
    const orgId = this.getOrganizationId(req);
    const branchId = this.resolveBranchId(req, queryBranchId, dto.branchId);
    return this.broadcastService.updateCampaign(id, orgId, branchId || null, dto);
  }

  @RequireAnyPermission('whatsapp.edit_template', 'whatsapp.send_template_message', 'whatsapp.manage_settings')
  @Post(':id/validate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Validate campaign credentials, templates, and audience before launching' })
  async validateCampaign(
    @Request() req: any,
    @Param('id') id: string,
    @Query('branchId') queryBranchId?: string,
  ) {
    const orgId = this.getOrganizationId(req);
    const branchId = this.resolveBranchId(req, queryBranchId);
    return this.broadcastService.validateCampaign(id, orgId, branchId || null);
  }

  @RequireAnyPermission('whatsapp.send_template_message', 'whatsapp.send_message')
  @Post(':id/send')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Launch campaign: snapshots recipients into queue and begins background delivery' })
  async launchCampaign(
    @Request() req: any,
    @Param('id') id: string,
    @Query('branchId') queryBranchId?: string,
  ) {
    const orgId = this.getOrganizationId(req);
    const branchId = this.resolveBranchId(req, queryBranchId);
    const userId = req.user.sub || req.user.id;
    return this.broadcastService.launchCampaign(id, orgId, branchId || null, userId);
  }

  @RequireAnyPermission('whatsapp.send_template_message', 'whatsapp.send_message')
  @Post(':id/schedule')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Schedule campaign for future delivery' })
  async scheduleCampaign(
    @Request() req: any,
    @Param('id') id: string,
    @Body() dto: ScheduleBroadcastDto,
    @Query('branchId') queryBranchId?: string,
  ) {
    const orgId = this.getOrganizationId(req);
    const branchId = this.resolveBranchId(req, queryBranchId);
    const userId = req.user.sub || req.user.id;
    return this.broadcastService.scheduleCampaign(id, dto.scheduledAt, orgId, branchId || null, userId);
  }

  @RequireAnyPermission('whatsapp.edit_template', 'whatsapp.send_template_message', 'whatsapp.manage_settings')
  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancel an active or queued campaign' })
  async cancelCampaign(
    @Request() req: any,
    @Param('id') id: string,
    @Query('branchId') queryBranchId?: string,
  ) {
    const orgId = this.getOrganizationId(req);
    const branchId = this.resolveBranchId(req, queryBranchId);
    return this.broadcastService.cancelCampaign(id, orgId, branchId || null);
  }

  @RequireAnyPermission('whatsapp.send_template_message', 'whatsapp.send_message', 'whatsapp.manage_settings')
  @Post(':id/pause')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Pause an active or queued campaign' })
  async pauseCampaign(
    @Request() req: any,
    @Param('id') id: string,
    @Query('branchId') queryBranchId?: string,
  ) {
    const orgId = this.getOrganizationId(req);
    const branchId = this.resolveBranchId(req, queryBranchId);
    return this.broadcastService.pauseCampaign(id, orgId, branchId || null);
  }

  @RequireAnyPermission('whatsapp.send_template_message', 'whatsapp.send_message', 'whatsapp.manage_settings')
  @Post(':id/resume')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Resume a paused campaign' })
  async resumeCampaign(
    @Request() req: any,
    @Param('id') id: string,
    @Query('branchId') queryBranchId?: string,
  ) {
    const orgId = this.getOrganizationId(req);
    const branchId = this.resolveBranchId(req, queryBranchId);
    return this.broadcastService.resumeCampaign(id, orgId, branchId || null);
  }

  @RequireAnyPermission('whatsapp.create_template', 'whatsapp.send_template_message', 'whatsapp.send_message')
  @Post(':id/duplicate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Duplicate an existing campaign as a new draft' })
  async duplicateCampaign(
    @Request() req: any,
    @Param('id') id: string,
    @Query('branchId') queryBranchId?: string,
  ) {
    const orgId = this.getOrganizationId(req);
    const branchId = this.resolveBranchId(req, queryBranchId);
    const userId = req.user.sub || req.user.id;
    return this.broadcastService.duplicateCampaign(id, orgId, branchId || null, userId);
  }

  @RequireAnyPermission('whatsapp.view', 'whatsapp.manage_contacts')
  @Get(':id/recipients')
  @ApiOperation({ summary: 'Get paginated recipient-level delivery report' })
  async getCampaignRecipients(
    @Request() req: any,
    @Param('id') id: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('branchId') queryBranchId?: string,
  ) {
    const orgId = this.getOrganizationId(req);
    const branchId = this.resolveBranchId(req, queryBranchId);
    return this.broadcastService.getCampaignRecipients(id, orgId, branchId || null, {
      page,
      limit,
      status,
      search,
    });
  }

  @RequireAnyPermission('whatsapp.view', 'whatsapp.manage_contacts')
  @Get(':id/statistics')
  @ApiOperation({ summary: 'Get real-time recipient counts and progress metrics' })
  async getCampaignStatistics(
    @Request() req: any,
    @Param('id') id: string,
    @Query('branchId') queryBranchId?: string,
  ) {
    const orgId = this.getOrganizationId(req);
    const branchId = this.resolveBranchId(req, queryBranchId);
    return this.broadcastService.getCampaignStatistics(id, orgId, branchId || null);
  }

  @RequireAnyPermission('whatsapp.send_template_message', 'whatsapp.send_message')
  @Post(':id/recipients/:recipientId/retry')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Retry an individual failed recipient message' })
  async retryRecipient(
    @Request() req: any,
    @Param('id') id: string,
    @Param('recipientId') recipientId: string,
    @Query('branchId') queryBranchId?: string,
  ) {
    const orgId = this.getOrganizationId(req);
    const branchId = this.resolveBranchId(req, queryBranchId);
    return this.broadcastService.retryRecipient(id, recipientId, orgId, branchId || null);
  }

  @RequireAnyPermission('whatsapp.send_template_message', 'whatsapp.send_message')
  @Post(':id/retry-failed')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Retry all eligible failed recipient messages in bulk' })
  async retryFailedRecipients(
    @Request() req: any,
    @Param('id') id: string,
    @Query('branchId') queryBranchId?: string,
  ) {
    const orgId = this.getOrganizationId(req);
    const branchId = this.resolveBranchId(req, queryBranchId);
    return this.broadcastService.retryFailedRecipients(id, orgId, branchId || null);
  }
}
