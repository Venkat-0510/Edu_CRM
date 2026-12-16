import { Controller, Get, Post, Put, Delete, Body, Param, HttpCode, HttpStatus, UseGuards, Req, Optional } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { FinanceService } from './finance.service';
import { JwtAuthGuard } from '../../core/auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../core/auth/guards/permissions.guard';
import { RequirePermissions } from '../../../common/decorators/permissions.decorator';
import { CurrentBranchScope, BranchScopeContext } from '../../../common/decorators/branch-scope.decorator';
import { assertOrgAndBranchAccess, isRecordInScope } from '../../../common/utils/tenant-scope.util';
import { PrismaService } from '../../../database/prisma.service';
import { DashboardEventsService } from '../../../websocket/dashboard-events.service';

@ApiTags('Finance')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('finance')
export class FinanceController {
  constructor(
    private readonly financeService: FinanceService,
    @Optional() private readonly prisma?: PrismaService,
    @Optional() private readonly dashboardEvents?: DashboardEventsService,
  ) {}

  private emitPaymentInvalidation(scope?: BranchScopeContext, organizationId?: string | null, branchId?: string | null) {
    this.dashboardEvents?.emitInvalidation({
      event: 'payment.collected',
      organizationId: organizationId || scope?.organizationId || null,
      branchId: branchId || scope?.userBranchId || scope?.effectiveBranchId || null,
    });
  }

  @RequirePermissions('finance.view')
  @Get('payments')
  @ApiOperation({ summary: 'Get all student finance fee payments & receipts with student details' })
  @ApiResponse({ status: 200, description: 'Finance payments retrieved successfully.' })
  async getPayments(@CurrentBranchScope() scope?: BranchScopeContext) {
    const all = await this.financeService.getPayments();
    const data = scope
      ? all.filter((p) => isRecordInScope(scope, (p as any).organizationId, p.branch))
      : all;
    return {
      success: true,
      message: 'Finance fee payment records retrieved successfully',
      data,
    };
  }

  @RequirePermissions('finance.view')
  @Get('payments/:id')
  @ApiOperation({ summary: 'Get single student fee payment record by ID' })
  async getPaymentById(@Param('id') id: string, @CurrentBranchScope() scope?: BranchScopeContext) {
    const data = await this.financeService.getPaymentById(id);
    if (scope) {
      await assertOrgAndBranchAccess(scope, (data as any).organizationId, data.branch, this.prisma);
    }
    return {
      success: true,
      message: 'Payment record details retrieved',
      data,
    };
  }

  @RequirePermissions('finance.collect_fee')
  @Post('payments')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Record or sync student fee payment into Finance module' })
  async recordPayment(
    @Body() body: any,
    @Req() req: any,
    @CurrentBranchScope() scope?: BranchScopeContext,
  ) {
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
    if (!payload.collectedBy && req?.user?.name) {
      payload.collectedBy = req.user.name;
    }
    const data = await this.financeService.recordPayment(payload);
    this.emitPaymentInvalidation(scope, (data as any)?.organizationId);
    return {
      success: true,
      message: 'Student fee payment recorded in Finance module',
      data,
    };
  }

  @RequirePermissions('finance.edit_payment')
  @Put('payments/:id')
  @ApiOperation({ summary: 'Update a finance payment record' })
  async updatePayment(
    @Param('id') id: string,
    @Body() body: any,
    @Req() req: any,
    @CurrentBranchScope() scope?: BranchScopeContext,
  ) {
    if (scope) {
      const existing = await this.financeService.getPaymentById(id);
      await assertOrgAndBranchAccess(scope, (existing as any).organizationId, existing.branch, this.prisma);
    }
    const payload = { ...body };
    if (scope && !scope.isPlatformOwner) {
      delete payload.organizationId;
      if (!scope.isSuperAdmin) {
        delete payload.branch;
      }
    }
    const actingUser = req?.user?.name || req?.user?.email || 'Accountant';
    const data = await this.financeService.updatePayment(id, payload, actingUser);
    this.emitPaymentInvalidation(scope, (data as any)?.organizationId);
    return {
      success: true,
      message: 'Payment updated successfully',
      data,
    };
  }

  @RequirePermissions('finance.refund')
  @Post('payments/:id/refund')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Process a fee refund for a payment record' })
  async refundPayment(
    @Param('id') id: string,
    @Body() body: { amount: number; reason?: string; receiptNo?: string; refundMode?: string },
    @Req() req: any,
    @CurrentBranchScope() scope?: BranchScopeContext,
  ) {
    if (scope) {
      const existing = await this.financeService.getPaymentById(id);
      await assertOrgAndBranchAccess(scope, (existing as any).organizationId, existing.branch, this.prisma);
    }
    const actingUser = req?.user?.name || req?.user?.email || 'Accountant';
    const data = await this.financeService.refundPayment(id, body, actingUser);
    this.emitPaymentInvalidation(scope, (data as any)?.organizationId);
    return {
      success: true,
      message: 'Refund processed successfully',
      data,
    };
  }

  @RequirePermissions('finance.delete')
  @Delete('payments/:id')
  @ApiOperation({ summary: 'Delete a finance payment record by ID or admissionNo' })
  async deletePayment(@Param('id') id: string, @CurrentBranchScope() scope?: BranchScopeContext) {
    if (scope) {
      const existing = await this.financeService.getPaymentById(id);
      await assertOrgAndBranchAccess(scope, (existing as any).organizationId, existing.branch, this.prisma);
    }
    const success = await this.financeService.deletePayment(id);
    if (success) this.emitPaymentInvalidation(scope);
    return {
      success,
      message: success ? 'Payment deleted successfully' : 'Payment not found',
    };
  }
}
