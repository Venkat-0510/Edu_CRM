import { Controller, Get, Post, Put, Delete, Body, Param, HttpCode, HttpStatus, UseGuards, Req, Optional, ForbiddenException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AdmissionsService } from './admissions.service';
import { JwtAuthGuard } from '../../core/auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../core/auth/guards/permissions.guard';
import { RequirePermissions, RequireAnyPermission } from '../../../common/decorators/permissions.decorator';
import { CurrentBranchScope, BranchScopeContext } from '../../../common/decorators/branch-scope.decorator';
import { assertOrgAndBranchAccess, isRecordInScope } from '../../../common/utils/tenant-scope.util';
import { PrismaService } from '../../../database/prisma.service';
import {
  DashboardEventsService,
  DashboardInvalidationEventType,
} from '../../../websocket/dashboard-events.service';

@ApiTags('Admissions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('admissions')
export class AdmissionsController {
  constructor(
    private readonly admissionsService: AdmissionsService,
    @Optional() private readonly prisma?: PrismaService,
    @Optional() private readonly dashboardEvents?: DashboardEventsService,
  ) {}

  private emitDashboardInvalidation(
    event: DashboardInvalidationEventType,
    scope?: BranchScopeContext,
    organizationId?: string | null,
    branchId?: string | null,
  ) {
    this.dashboardEvents?.emitInvalidation({
      event,
      organizationId: organizationId || scope?.organizationId || null,
      branchId: branchId || scope?.userBranchId || scope?.effectiveBranchId || null,
    });
  }

  @RequirePermissions('admissions.view')
  @Get()
  @ApiOperation({ summary: 'Get all admission records with calculated fee balances and masters course fee sync' })
  @ApiResponse({ status: 200, description: 'Admissions data retrieved successfully.' })
  async getAdmissions(@CurrentBranchScope() scope?: BranchScopeContext) {
    const all = await this.admissionsService.getAdmissions();
    const data = scope
      ? all.filter((adm) => isRecordInScope(scope, (adm as any).organizationId, adm.branch))
      : all;
    return {
      success: true,
      message: 'Admissions retrieved successfully',
      data,
    };
  }

  @RequirePermissions('admissions.view')
  @Get(':id')
  @ApiOperation({ summary: 'Get single admission record by ID' })
  async getAdmissionById(@Param('id') id: string, @CurrentBranchScope() scope?: BranchScopeContext) {
    const data = await this.admissionsService.getAdmissionById(id);
    if (scope) {
      await assertOrgAndBranchAccess(scope, (data as any).organizationId, data.branch, this.prisma);
    }
    return {
      success: true,
      message: 'Admission details retrieved',
      data,
    };
  }

  @RequirePermissions('admissions.create')
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new admission record' })
  async createAdmission(@Body() body: any, @CurrentBranchScope() scope?: BranchScopeContext) {
    const payload = { ...body };
    if (scope && !scope.isPlatformOwner) {
      if (payload.branch && !scope.isSuperAdmin) {
        await assertOrgAndBranchAccess(scope, scope.organizationId, payload.branch, this.prisma);
      }
      payload.organizationId = scope.organizationId;
      if (!payload.branch) {
        payload.branch = scope.userBranchName || scope.userBranchId;
      }
    }
    const data = await this.admissionsService.createAdmission(payload);
    this.emitDashboardInvalidation('admission.created', scope, (data as any)?.organizationId);
    return {
      success: true,
      message: 'Admission created successfully',
      data,
    };
  }

  @RequirePermissions('finance.collect_fee')
  @Post(':id/collect-fee')
  @ApiOperation({ summary: 'Collect fee payment for an admission' })
  async collectFee(
    @Param('id') id: string,
    @Body() body: any,
    @Req() req: any,
    @CurrentBranchScope() scope?: BranchScopeContext,
  ) {
    if (scope) {
      const existing = await this.admissionsService.getAdmissionById(id);
      await assertOrgAndBranchAccess(scope, (existing as any).organizationId, existing.branch, this.prisma);
    }
    const actingUser = req?.user?.name || body?.collectedBy || 'Branch Admin';
    const data = await this.admissionsService.collectFee(id, { ...body, collectedBy: actingUser });
    this.emitDashboardInvalidation('payment.collected', scope, (data as any)?.organizationId);
    return {
      success: true,
      message: 'Fee collected successfully',
      data,
    };
  }

  @RequirePermissions('admissions.edit')
  @Put(':id')
  @ApiOperation({ summary: 'Update an admission record' })
  async updateAdmission(
    @Param('id') id: string,
    @Body() body: any,
    @CurrentBranchScope() scope?: BranchScopeContext,
  ) {
    if (scope) {
      const existing = await this.admissionsService.getAdmissionById(id);
      await assertOrgAndBranchAccess(scope, (existing as any).organizationId, existing.branch, this.prisma);
    }
    const payload = { ...body };
    if (scope && !scope.isPlatformOwner) {
      delete payload.organizationId;
      if (!scope.isSuperAdmin) {
        delete payload.branch;
      }
    }
    const data = await this.admissionsService.updateAdmission(id, payload);
    this.emitDashboardInvalidation('admission.created', scope, (data as any)?.organizationId);
    return {
      success: true,
      message: 'Admission updated successfully',
      data,
    };
  }

  @RequirePermissions('admissions.approve')
  @Post(':id/approve')
  @ApiOperation({ summary: 'Approve admission' })
  async approveAdmission(
    @Param('id') id: string,
    @Req() req: any,
    @CurrentBranchScope() scope?: BranchScopeContext,
  ) {
    if (scope) {
      const existing = await this.admissionsService.getAdmissionById(id);
      await assertOrgAndBranchAccess(scope, (existing as any).organizationId, existing.branch, this.prisma);
    }
    const actingUser = req?.user?.name || 'Branch Admin';
    const data = await this.admissionsService.approveAdmission(id, actingUser);
    this.emitDashboardInvalidation('admission.created', scope, (data as any)?.organizationId);
    return {
      success: true,
      message: 'Admission approved successfully',
      data,
    };
  }

  @RequireAnyPermission('admissions.approve', 'students.create')
  @Post(':id/generate-student')
  @ApiOperation({ summary: 'Generate Student ID and activate Student profile (idempotent)' })
  async generateStudentId(
    @Param('id') id: string,
    @Req() req: any,
    @CurrentBranchScope() scope?: BranchScopeContext,
  ) {
    if (scope) {
      const existing = await this.admissionsService.getAdmissionById(id);
      await assertOrgAndBranchAccess(scope, (existing as any).organizationId, existing.branch, this.prisma);
    }
    const actingUser = req?.user?.name || 'System Admin';
    const data = await this.admissionsService.generateStudentId(id, actingUser);
    this.emitDashboardInvalidation('admission.created', scope, (data as any)?.organizationId);
    return {
      success: true,
      message: 'Student ID generated successfully',
      data,
    };
  }

  @RequirePermissions('admissions.approve')
  @Post(':id/complete')
  @ApiOperation({ summary: 'Complete admission after required documents verification' })
  async completeAdmission(
    @Param('id') id: string,
    @Req() req: any,
    @CurrentBranchScope() scope?: BranchScopeContext,
  ) {
    if (scope) {
      const existing = await this.admissionsService.getAdmissionById(id);
      await assertOrgAndBranchAccess(scope, (existing as any).organizationId, existing.branch, this.prisma);
    }
    const actingUser = req?.user?.name || 'Branch Admin';
    const data = await this.admissionsService.completeAdmission(id, actingUser);
    this.emitDashboardInvalidation('admission.created', scope, (data as any)?.organizationId);
    return {
      success: true,
      message: 'Admission completed successfully',
      data,
    };
  }

  @RequirePermissions('documents.verify')
  @Post(':id/verify-document')
  @ApiOperation({ summary: 'Verify a candidate document' })
  async verifyDocument(
    @Param('id') id: string,
    @Body() body: { docId: string },
    @Req() req: any,
    @CurrentBranchScope() scope?: BranchScopeContext,
  ) {
    if (scope) {
      const existing = await this.admissionsService.getAdmissionById(id);
      await assertOrgAndBranchAccess(scope, (existing as any).organizationId, existing.branch, this.prisma);
    }
    const actingUser = req?.user?.name || 'Branch Admin';
    const data = await this.admissionsService.verifyDocument(id, body.docId, actingUser);
    this.emitDashboardInvalidation('document.verified', scope, (data as any)?.organizationId);
    return {
      success: true,
      message: 'Document verified successfully',
      data,
    };
  }

  @RequirePermissions('documents.reject')
  @Post(':id/reject-document')
  @ApiOperation({ summary: 'Reject a candidate document with reason' })
  async rejectDocument(
    @Param('id') id: string,
    @Body() body: { docId: string; rejectionReason: string },
    @Req() req: any,
    @CurrentBranchScope() scope?: BranchScopeContext,
  ) {
    if (scope) {
      const existing = await this.admissionsService.getAdmissionById(id);
      await assertOrgAndBranchAccess(scope, (existing as any).organizationId, existing.branch, this.prisma);
    }
    const actingUser = req?.user?.name || 'Branch Admin';
    const data = await this.admissionsService.rejectDocument(id, body.docId, body.rejectionReason, actingUser);
    this.emitDashboardInvalidation('document.verified', scope, (data as any)?.organizationId);
    return {
      success: true,
      message: 'Document rejected successfully',
      data,
    };
  }

  @RequireAnyPermission('admissions.cancel', 'admissions.delete')
  @Post(':id/cancel')
  @ApiOperation({ summary: 'Cancel an admission record with reason' })
  async cancelAdmission(
    @Param('id') id: string,
    @Body() body: any,
    @Req() req: any,
    @CurrentBranchScope() scope?: BranchScopeContext,
  ) {
    if (scope) {
      const existing = await this.admissionsService.getAdmissionById(id);
      await assertOrgAndBranchAccess(scope, (existing as any).organizationId, existing.branch, this.prisma);
    }
    const actingUser = req?.user?.name || 'Branch Admin';
    const data = await this.admissionsService.cancelAdmission(id, body?.cancellationReason, actingUser);
    this.emitDashboardInvalidation('admission.created', scope, (data as any)?.organizationId);
    return {
      success: true,
      message: 'Admission cancelled successfully',
      data,
    };
  }

  @RequirePermissions('admissions.delete')
  @Delete(':id')
  @ApiOperation({ summary: 'Delete single admission record' })
  async deleteAdmission(@Param('id') id: string, @CurrentBranchScope() scope?: BranchScopeContext) {
    if (scope) {
      const existing = await this.admissionsService.getAdmissionById(id);
      await assertOrgAndBranchAccess(scope, (existing as any).organizationId, existing.branch, this.prisma);
    }
    const data = await this.admissionsService.deleteAdmission(id);
    if (data) this.emitDashboardInvalidation('admission.created', scope);
    return {
      success: true,
      message: 'Admission deleted successfully',
      data,
    };
  }

  @RequirePermissions('admissions.delete')
  @Delete()
  @ApiOperation({ summary: 'Clear all admission records' })
  async clearAllAdmissions(@CurrentBranchScope() scope?: BranchScopeContext) {
    if (scope && !scope.isSuperAdmin && !scope.isPlatformOwner) {
      throw new ForbiddenException('Only Super Admin can clear all admissions');
    }
    const data = await this.admissionsService.clearAllAdmissions();
    this.emitDashboardInvalidation('admission.created', scope);
    return {
      success: true,
      message: 'All admissions cleared successfully',
      data,
    };
  }
}
