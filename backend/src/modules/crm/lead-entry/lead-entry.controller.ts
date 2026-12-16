import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  UseGuards,
  Req,
  HttpCode,
  HttpStatus,
  Res,
  Optional,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { Response } from 'express';
import { JwtAuthGuard } from '../../core/auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../core/auth/guards/permissions.guard';
import { LeadEntryGuard } from './guards/lead-entry.guard';
import { LeadEntryService } from './lead-entry.service';
import { CreateSingleLeadDto } from './dto/create-single-lead.dto';
import { RequireAnyPermission } from '../../../common/decorators/permissions.decorator';
import { CurrentBranchScope, BranchScopeContext } from '../../../common/decorators/branch-scope.decorator';
import { assertOrgAndBranchAccess } from '../../../common/utils/tenant-scope.util';
import { PrismaService } from '../../../database/prisma.service';

@ApiTags('Lead Entry Portal')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard, LeadEntryGuard)
@Controller('lead-entry')
export class LeadEntryController {
  constructor(
    private readonly service: LeadEntryService,
    @Optional() private readonly prisma?: PrismaService,
  ) {}

  @RequireAnyPermission('leads.add_single', 'leads.create')
  @Post('single')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Submit a single student lead' })
  @ApiResponse({ status: 201, description: 'Lead submitted successfully' })
  async addSingleLead(@Req() req: any, @Body() dto: CreateSingleLeadDto) {
    const ipAddress = req.ip || req.headers['x-forwarded-for'] || '127.0.0.1';
    const userAgent = req.headers['user-agent'] || 'LeadEntryPanel/1.0';
    return this.service.addSingleLead(req.user, dto, ipAddress, userAgent);
  }

  @RequireAnyPermission('leads.bulk_add', 'leads.import', 'leads.create')
  @Post('bulk-preview')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Preview bulk excel/csv upload before committing' })
  async previewBulk(@Req() req: any, @Body() body: { items: any[] }) {
    return this.service.previewBulkLeads(req.user, body.items || []);
  }

  @RequireAnyPermission('leads.bulk_add', 'leads.import', 'leads.create')
  @Post('bulk')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Confirm and save bulk lead import' })
  async confirmBulk(@Req() req: any, @Body() body: { items: any[] }) {
    const ipAddress = req.ip || req.headers['x-forwarded-for'] || '127.0.0.1';
    const userAgent = req.headers['user-agent'] || 'LeadEntryPanel/1.0';
    return this.service.processBulkImport(req.user, body.items || [], ipAddress, userAgent);
  }

  @RequireAnyPermission('leads.add_single', 'leads.create', 'leads.view')
  @Post('check-mobile')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Check if mobile number exists in CRM database' })
  async checkMobile(@Req() req: any, @Body() body: { mobile: string }) {
    const organizationId = req.user.organizationId;
    return this.service.checkMobile(organizationId, body.mobile);
  }

  @RequireAnyPermission('leads.add_single', 'leads.bulk_add', 'leads.create', 'leads.view')
  @Get('dashboard-stats')
  @ApiOperation({ summary: 'Get total leads submitted by the logged-in user' })
  async getDashboardStats(@Req() req: any) {
    return this.service.getDashboardStats(req.user);
  }

  @RequireAnyPermission('leads.view_timeline', 'leads.view', 'leads.add_single')
  @Get('duplicate-timeline/:leadId')
  @ApiOperation({ summary: 'Fetch complete duplicate submission history for a lead' })
  async getDuplicateTimeline(
    @Param('leadId') leadId: string,
    @CurrentBranchScope() scope?: BranchScopeContext,
  ) {
    if (scope && this.prisma) {
      const lead = await this.prisma.lead.findUnique({
        where: { id: leadId },
        select: { organizationId: true, branchId: true, preferredBranch: true },
      });
      if (lead) {
        await assertOrgAndBranchAccess(scope, lead.organizationId, lead.branchId || lead.preferredBranch, this.prisma);
      }
    }
    return this.service.getDuplicateTimeline(leadId);
  }

  @RequireAnyPermission('leads.bulk_add', 'leads.import', 'leads.create', 'leads.view')
  @Get('sample-template')
  @ApiOperation({ summary: 'Download sample Excel/CSV template headers and example row' })
  async downloadSampleTemplate(@Res() res: Response) {
    const template = this.service.getSampleTemplateHeaders();
    const csvContent =
      template.headers.join(',') +
      '\n' +
      template.headers.map((h) => `"${(template.sampleRow as any)[h] || ''}"`).join(',');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="lead_entry_sample_template.csv"');
    res.status(200).send(csvContent);
  }
}
