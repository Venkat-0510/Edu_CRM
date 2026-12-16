import { Controller, Get, Post, Put, Patch, Body, Param, Req, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../core/auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../core/auth/guards/permissions.guard';
import { RequirePermissions } from '../../../../common/decorators/permissions.decorator';
import { IntegrationService } from '../services/integration.service';
import { CreateIntegrationDto } from '../dto/create-integration.dto';
import { StatusEnum } from '@prisma/client';

@ApiTags('Integrations Management')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('integrations')
export class IntegrationController {
  constructor(private readonly integrationService: IntegrationService) {}

  @RequirePermissions('integrations.view')
  @Get()
  @ApiOperation({ summary: 'List all integrations configured for organization' })
  async getIntegrations(@Req() req: any) {
    const data = await this.integrationService.getOrganizationIntegrations(req.user.organizationId);
    return {
      success: true,
      message: 'Integrations retrieved successfully',
      data,
    };
  }

  @RequirePermissions('integrations.manage')
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Configure a new integration' })
  async createIntegration(@Req() req: any, @Body() body: CreateIntegrationDto) {
    const userId = req.user.sub || req.user.id;
    const data = await this.integrationService.createIntegration(req.user.organizationId, userId, body);
    return {
      success: true,
      message: 'Integration created successfully',
      data,
    };
  }

  @RequirePermissions('integrations.manage')
  @Put(':id')
  @ApiOperation({ summary: 'Update existing integration configuration' })
  async updateIntegration(@Req() req: any, @Param('id') id: string, @Body() body: Partial<CreateIntegrationDto>) {
    const userId = req.user.sub || req.user.id;
    const data = await this.integrationService.updateIntegration(req.user.organizationId, id, userId, body);
    return {
      success: true,
      message: 'Integration updated successfully',
      data,
    };
  }

  @RequirePermissions('integrations.manage')
  @Patch(':id/status')
  @ApiOperation({ summary: 'Enable or Disable integration' })
  async updateStatus(@Req() req: any, @Param('id') id: string, @Body() body: { status: StatusEnum }) {
    const userId = req.user.sub || req.user.id;
    const data = await this.integrationService.updateStatus(req.user.organizationId, id, userId, body.status);
    return {
      success: true,
      message: `Integration status updated to ${body.status}`,
      data,
    };
  }

  @RequirePermissions('integrations.manage')
  @Post('test')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Test integration endpoint readiness & organization scope without creating real lead' })
  async testIntegration(@Req() req: any, @Body() body: { integrationId?: string }) {
    const data = await this.integrationService.testIntegration(req.user.organizationId, body?.integrationId);
    return data;
  }
}
