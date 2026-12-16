import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  Query,
  Req,
  UseGuards,
  Optional,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { DocumentsService } from './documents.service';
import { DocumentFilterDto, UploadDocumentDto } from './documents.types';
import { JwtAuthGuard } from '../../core/auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../core/auth/guards/permissions.guard';
import { RequirePermissions, RequireAnyPermission } from '../../../common/decorators/permissions.decorator';
import { CurrentBranchScope, BranchScopeContext } from '../../../common/decorators/branch-scope.decorator';
import { assertOrgAndBranchAccess, isRecordInScope } from '../../../common/utils/tenant-scope.util';
import { PrismaService } from '../../../database/prisma.service';
import { DashboardEventsService } from '../../../websocket/dashboard-events.service';

@ApiTags('Documents')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('documents')
export class DocumentsController {
  constructor(
    private readonly documentsService: DocumentsService,
    @Optional() private readonly prisma?: PrismaService,
    @Optional() private readonly dashboardEvents?: DashboardEventsService,
  ) {}

  private emitDocumentInvalidation(scope?: BranchScopeContext, organizationId?: string | null, branchId?: string | null) {
    this.dashboardEvents?.emitInvalidation({
      event: 'document.verified',
      organizationId: organizationId || scope?.organizationId || null,
      branchId: branchId || scope?.userBranchId || scope?.effectiveBranchId || null,
    });
  }

  @RequirePermissions('documents.view')
  @Get()
  @ApiOperation({ summary: 'List all candidate & student documents with search and verification filters' })
  async getAllDocuments(
    @Query() query: DocumentFilterDto,
    @CurrentBranchScope() scope?: BranchScopeContext,
  ) {
    const scopedQuery = { ...query };
    if (scope && !scope.isPlatformOwner && !scope.isSuperAdmin) {
      if (scopedQuery.branch && scopedQuery.branch !== 'all' && scopedQuery.branch !== 'All Branches') {
        await assertOrgAndBranchAccess(scope, scope.organizationId, scopedQuery.branch, this.prisma);
      }
      scopedQuery.branch = scope.userBranchName || scope.userBranchId || scopedQuery.branch;
    }
    const result = await this.documentsService.getAllDocuments(scopedQuery);
    const filteredItems = scope
      ? result.items.filter((d) => isRecordInScope(scope, (d as any).organizationId, d.branch))
      : result.items;
    return {
      success: true,
      message: 'Documents retrieved successfully',
      data: filteredItems,
      total: filteredItems.length,
      stats: result.stats,
    };
  }

  @RequirePermissions('documents.view')
  @Get('stats')
  @ApiOperation({ summary: 'Get document verification statistics' })
  async getStats(@Query('branch') branch?: string, @CurrentBranchScope() scope?: BranchScopeContext) {
    let effectiveBranch = branch;
    if (scope && !scope.isPlatformOwner && !scope.isSuperAdmin) {
      if (branch && branch !== 'all' && branch !== 'All Branches') {
        await assertOrgAndBranchAccess(scope, scope.organizationId, branch, this.prisma);
      }
      effectiveBranch = scope.userBranchName || scope.userBranchId || branch;
    }
    const stats = await this.documentsService.getStats(effectiveBranch);
    return {
      success: true,
      message: 'Document statistics retrieved successfully',
      data: stats,
    };
  }

  @RequirePermissions('documents.create')
  @Post()
  @ApiOperation({ summary: 'Upload or register a document for student/admission' })
  async uploadDocument(
    @Body() dto: UploadDocumentDto,
    @Req() req: any,
    @CurrentBranchScope() scope?: BranchScopeContext,
  ) {
    if (scope && !scope.isPlatformOwner && !scope.isSuperAdmin && (dto as any).branch) {
      await assertOrgAndBranchAccess(scope, scope.organizationId, (dto as any).branch, this.prisma);
    }
    const actingUser = req?.user?.name || req?.user?.email || 'Branch Admin';
    const data = await this.documentsService.uploadDocument(dto, actingUser);
    this.emitDocumentInvalidation(scope, (data as any)?.organizationId);
    return {
      success: true,
      message: 'Document uploaded successfully',
      data,
    };
  }

  @RequirePermissions('documents.verify')
  @Post(':id/verify')
  @ApiOperation({ summary: 'Verify a student or candidate document' })
  async verifyDocument(
    @Param('id') id: string,
    @Body() body: { notes?: string },
    @Req() req: any,
    @CurrentBranchScope() scope?: BranchScopeContext,
  ) {
    if (scope) {
      const meta = await this.documentsService.getDocumentScopeMeta(id);
      await assertOrgAndBranchAccess(scope, meta.organizationId, meta.branch, this.prisma);
    }
    const actingUser = req?.user?.name || req?.user?.email || 'Branch Admin';
    const data = await this.documentsService.verifyDocument(id, actingUser, body?.notes);
    this.emitDocumentInvalidation(scope, (data as any)?.organizationId);
    return {
      success: true,
      message: 'Document verified successfully',
      data,
    };
  }

  @RequirePermissions('documents.reject')
  @Post(':id/reject')
  @ApiOperation({ summary: 'Reject a student or candidate document with reason' })
  async rejectDocument(
    @Param('id') id: string,
    @Body() body: { rejectionReason: string },
    @Req() req: any,
    @CurrentBranchScope() scope?: BranchScopeContext,
  ) {
    if (scope) {
      const meta = await this.documentsService.getDocumentScopeMeta(id);
      await assertOrgAndBranchAccess(scope, meta.organizationId, meta.branch, this.prisma);
    }
    const actingUser = req?.user?.name || req?.user?.email || 'Branch Admin';
    const data = await this.documentsService.rejectDocument(id, body?.rejectionReason, actingUser);
    this.emitDocumentInvalidation(scope, (data as any)?.organizationId);
    return {
      success: true,
      message: 'Document rejected successfully',
      data,
    };
  }

  @RequireAnyPermission('documents.edit', 'documents.verify', 'documents.reject')
  @Post(':id/reset')
  @ApiOperation({ summary: 'Reset document verification status back to Pending' })
  async resetDocument(
    @Param('id') id: string,
    @Req() req: any,
    @CurrentBranchScope() scope?: BranchScopeContext,
  ) {
    if (scope) {
      const meta = await this.documentsService.getDocumentScopeMeta(id);
      await assertOrgAndBranchAccess(scope, meta.organizationId, meta.branch, this.prisma);
    }
    const actingUser = req?.user?.name || req?.user?.email || 'Branch Admin';
    const data = await this.documentsService.resetDocument(id, actingUser);
    this.emitDocumentInvalidation(scope, (data as any)?.organizationId);
    return {
      success: true,
      message: 'Document status reset to Pending',
      data,
    };
  }

  @RequirePermissions('documents.delete')
  @Delete(':id')
  @ApiOperation({ summary: 'Delete or remove document from checklist' })
  async deleteDocument(
    @Param('id') id: string,
    @Req() req: any,
    @CurrentBranchScope() scope?: BranchScopeContext,
  ) {
    if (scope) {
      const meta = await this.documentsService.getDocumentScopeMeta(id);
      await assertOrgAndBranchAccess(scope, meta.organizationId, meta.branch, this.prisma);
    }
    const actingUser = req?.user?.name || req?.user?.email || 'Branch Admin';
    const result = await this.documentsService.deleteDocument(id, actingUser);
    this.emitDocumentInvalidation(scope);
    return {
      success: true,
      message: result.message,
    };
  }
}

