import { Controller, Get, Post, Put, Patch, Body, Param, Req, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../core/auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../core/auth/guards/permissions.guard';
import { RequireAnyPermission } from '../../../../common/decorators/permissions.decorator';
import { LeadSourceService } from '../services/lead-source.service';
import { CreateLeadSourceDto } from '../dto/create-lead-source.dto';
import { StatusEnum } from '@prisma/client';

@ApiTags('Lead Sources Management')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('lead-sources')
export class LeadSourceController {
  constructor(private readonly leadSourceService: LeadSourceService) {}

  @RequireAnyPermission('integrations.view', 'masters.view', 'leads.view')
  @Get()
  @ApiOperation({ summary: 'List all lead sources configured for organization' })
  async getLeadSources(@Req() req: any) {
    const data = await this.leadSourceService.getOrganizationLeadSources(req.user.organizationId);
    return {
      success: true,
      message: 'Lead sources retrieved successfully',
      data,
    };
  }

  @RequireAnyPermission('integrations.manage', 'masters.create')
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a custom lead source' })
  async createLeadSource(@Req() req: any, @Body() body: CreateLeadSourceDto) {
    const userId = req.user.sub || req.user.id;
    const data = await this.leadSourceService.createLeadSource(req.user.organizationId, userId, body);
    return {
      success: true,
      message: 'Lead source created successfully',
      data,
    };
  }

  @RequireAnyPermission('integrations.manage', 'masters.edit')
  @Put(':id')
  @ApiOperation({ summary: 'Update lead source details' })
  async updateLeadSource(@Req() req: any, @Param('id') id: string, @Body() body: Partial<CreateLeadSourceDto>) {
    const userId = req.user.sub || req.user.id;
    const data = await this.leadSourceService.updateLeadSource(req.user.organizationId, id, userId, body);
    return {
      success: true,
      message: 'Lead source updated successfully',
      data,
    };
  }

  @RequireAnyPermission('integrations.manage', 'masters.activate', 'masters.deactivate')
  @Patch(':id/status')
  @ApiOperation({ summary: 'Activate or Deactivate lead source' })
  async updateStatus(@Req() req: any, @Param('id') id: string, @Body() body: { status: StatusEnum }) {
    const userId = req.user.sub || req.user.id;
    const data = await this.leadSourceService.updateStatus(req.user.organizationId, id, userId, body.status);
    return {
      success: true,
      message: `Lead source status updated to ${body.status}`,
      data,
    };
  }
}
