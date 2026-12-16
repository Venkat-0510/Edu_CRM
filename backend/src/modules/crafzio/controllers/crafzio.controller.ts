import { Controller, Get, Post, Body, Put, Patch, Delete, Param, Query, HttpCode, HttpStatus, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { CrafzioService } from '../services/crafzio.service';
import { JwtAuthGuard } from '../../core/auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../core/auth/guards/permissions.guard';
import { RequirePlatformOwner } from '../../../common/decorators/permissions.decorator';

@ApiTags('Crafzio SaaS Admin')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@RequirePlatformOwner()
@Controller('crafzio')
export class CrafzioController {
  constructor(private readonly crafzioService: CrafzioService) {}

  @Get('dashboard')
  @ApiOperation({ summary: 'Get Crafzio SaaS Platform Dashboard Overview & KPIs' })
  async getDashboard() {
    const data = await this.crafzioService.getDashboardData();
    return {
      success: true,
      message: 'Crafzio Dashboard data retrieved successfully',
      data,
    };
  }

  @Get('organizations')
  @ApiOperation({ summary: 'List all onboarded organizations across Crafzio platform' })
  async getOrganizations() {
    const data = await this.crafzioService.getOrganizations();
    return {
      success: true,
      message: 'Organizations retrieved successfully',
      data,
    };
  }

  @Post('organizations/onboard')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Guided full organization onboarding (Org, Subscription, Admin, Branch)' })
  async onboardOrganization(@Body() body: any) {
    const data = await this.crafzioService.onboardOrganization(body);
    return {
      success: true,
      message: data.message,
      data,
    };
  }

  @Patch('organizations/:id/status')
  @ApiOperation({ summary: 'Activate, Inactivate, or Suspend an organization (PATCH)' })
  async updateOrganizationStatusPatch(@Param('id') id: string, @Body() body: { status: string }) {
    const data = await this.crafzioService.updateOrganizationStatus(id, body.status);
    return {
      success: true,
      message: `Organization status updated to ${body.status}`,
      data,
    };
  }

  @Put('organizations/:id/status')
  @ApiOperation({ summary: 'Activate, Inactivate, or Suspend an organization (PUT)' })
  async updateOrganizationStatusPut(@Param('id') id: string, @Body() body: { status: string }) {
    const data = await this.crafzioService.updateOrganizationStatus(id, body.status);
    return {
      success: true,
      message: `Organization status updated to ${body.status}`,
      data,
    };
  }

  @Get('organizations/:id')
  @ApiOperation({ summary: 'Get single organization details with active subscription' })
  async getOrganizationById(@Param('id') id: string) {
    const data = await this.crafzioService.getOrganizationById(id);
    return {
      success: true,
      message: 'Organization retrieved successfully',
      data,
    };
  }

  @Post('organizations')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new organization' })
  async createOrganization(@Body() body: any) {
    const data = await this.crafzioService.createOrganization(body);
    return {
      success: true,
      message: 'Organization created successfully',
      data,
    };
  }

  @Put('organizations/:id')
  @Patch('organizations/:id')
  @ApiOperation({ summary: 'Update organization information' })
  async updateOrganization(@Param('id') id: string, @Body() body: any) {
    const data = await this.crafzioService.updateOrganization(id, body);
    return {
      success: true,
      message: 'Organization updated successfully',
      data,
    };
  }

  @Put('organizations/:id/credentials')
  @Patch('organizations/:id/credentials')
  @ApiOperation({ summary: 'Update organization admin login credentials (email, name, password)' })
  async updateOrganizationCredentials(@Param('id') id: string, @Body() body: any) {
    const data = await this.crafzioService.updateOrganizationCredentials(id, body);
    return {
      success: true,
      message: data.message || 'Organization credentials updated successfully',
      data,
    };
  }

  @Delete('organizations/:id')
  @ApiOperation({ summary: 'Delete organization (soft delete)' })
  async deleteOrganization(@Param('id') id: string) {
    const data = await this.crafzioService.deleteOrganization(id);
    return {
      success: true,
      message: 'Organization deleted successfully',
      data,
    };
  }

  @Get('plans')
  @ApiOperation({ summary: 'List Crafzio SaaS subscription plans' })
  async getPlans() {
    const data = await this.crafzioService.getPlans();
    return {
      success: true,
      message: 'Subscription plans retrieved successfully',
      data,
    };
  }

  @Post('plans')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new subscription plan' })
  async createPlan(@Body() body: any) {
    const data = await this.crafzioService.createPlan(body);
    return {
      success: true,
      message: 'Subscription plan created successfully',
      data,
    };
  }

  @Put('plans/:id')
  @Patch('plans/:id')
  @ApiOperation({ summary: 'Update subscription plan' })
  async updatePlan(@Param('id') id: string, @Body() body: any) {
    const data = await this.crafzioService.updatePlan(id, body);
    return {
      success: true,
      message: 'Subscription plan updated successfully',
      data,
    };
  }

  @Delete('plans/:id')
  @ApiOperation({ summary: 'Delete subscription plan' })
  async deletePlan(@Param('id') id: string) {
    const data = await this.crafzioService.deletePlan(id);
    return {
      success: true,
      message: 'Subscription plan deleted successfully',
      data,
    };
  }


  @Get('subscriptions')
  @ApiOperation({ summary: 'List all subscriptions across organizations' })
  async getSubscriptions() {
    const data = await this.crafzioService.getSubscriptions();
    return {
      success: true,
      message: 'Subscriptions retrieved successfully',
      data,
    };
  }

  @Post('subscriptions')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Assign a subscription plan to an organization' })
  async createSubscription(@Body() body: any) {
    const data = await this.crafzioService.createOrUpdateSubscription(body);
    return {
      success: true,
      message: 'Subscription assigned successfully',
      data,
    };
  }

  @Put('subscriptions/:id')
  @Patch('subscriptions/:id')
  @ApiOperation({ summary: 'Update subscription status, renew, upgrade, or cancel' })
  async updateSubscription(@Param('id') id: string, @Body() body: any) {
    const data = await this.crafzioService.updateSubscription(id, body);
    return {
      success: true,
      message: 'Subscription updated successfully',
      data,
    };
  }

  @Get('admins')
  @ApiOperation({ summary: 'List platform organization administrators' })
  async getAdmins() {
    const data = await this.crafzioService.getAdmins();
    return {
      success: true,
      message: 'Organization administrators retrieved successfully',
      data,
    };
  }

  @Get('usage')
  @ApiOperation({ summary: 'Get per-organization platform usage & limit metrics' })
  async getUsageOverview() {
    const data = await this.crafzioService.getUsageOverview();
    return {
      success: true,
      message: 'Platform usage metrics retrieved successfully',
      data,
    };
  }

  @Get('audit-logs')
  @ApiOperation({ summary: 'Get platform-level audit logs' })
  async getAuditLogs() {
    const data = await this.crafzioService.getAuditLogs();
    return {
      success: true,
      message: 'Platform audit logs retrieved successfully',
      data,
    };
  }

  @Get('settings')
  @ApiOperation({ summary: 'Get Crafzio platform settings' })
  async getSettings() {
    const data = await this.crafzioService.getSettings();
    return {
      success: true,
      message: 'Platform settings retrieved successfully',
      data,
    };
  }

  @Put('settings')
  @Patch('settings')
  @ApiOperation({ summary: 'Update Crafzio platform settings' })
  async updateSettings(@Body() body: any) {
    const data = await this.crafzioService.updateSettings(body);
    return {
      success: true,
      message: 'Platform settings updated successfully',
      data,
    };
  }

  // ==========================================
  // External API Pull / Sync Connector Endpoints
  // ==========================================

  @Get('external-connectors')
  @ApiOperation({ summary: 'List all configured external API pull connectors' })
  async getExternalConnectors(@Query('organizationId') organizationId?: string) {
    const data = await this.crafzioService.getExternalConnectors(organizationId);
    return {
      success: true,
      message: 'External connectors retrieved successfully',
      data,
    };
  }

  @Post('external-connectors')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Create or update an external API pull connector' })
  async saveExternalConnector(@Body() body: any) {
    const data = await this.crafzioService.saveExternalConnector(body);
    return {
      success: true,
      message: 'External API connector saved successfully',
      data,
    };
  }

  @Post('external-connectors/test')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Test connectivity to an external API endpoint' })
  async testExternalConnector(@Body() body: any) {
    const data = await this.crafzioService.testExternalConnector(body);
    return {
      success: true,
      message: data.success ? 'External endpoint reachable' : 'External endpoint test failed',
      data,
    };
  }

  @Post('external-connectors/:id/sync')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Trigger an immediate sync on an external API connector' })
  async syncExternalConnector(@Param('id') id: string) {
    const data = await this.crafzioService.syncExternalConnector(id);
    return {
      success: true,
      message: `Sync completed: ${data.totalCreated} new leads imported, ${data.totalDuplicates} duplicates skipped`,
      data,
    };
  }

  @Delete('external-connectors/:id')
  @ApiOperation({ summary: 'Delete an external API pull connector' })
  async deleteExternalConnector(@Param('id') id: string) {
    const data = await this.crafzioService.deleteExternalConnector(id);
    return {
      success: true,
      message: data.message,
      data,
    };
  }
}
