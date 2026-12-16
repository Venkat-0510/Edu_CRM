import { Controller, Get, Post, Put, Delete, Body, Param, Query, HttpCode, HttpStatus, UseGuards, Optional } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { MastersService } from '../services/masters.service';
import { JwtAuthGuard } from '../../../core/auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../core/auth/guards/permissions.guard';
import { RequirePermissions, RequireAnyPermission } from '../../../../common/decorators/permissions.decorator';
import { CurrentBranchScope, BranchScopeContext } from '../../../../common/decorators/branch-scope.decorator';
import { assertOrgAndBranchAccess } from '../../../../common/utils/tenant-scope.util';
import { PrismaService } from '../../../../database/prisma.service';

@ApiTags('Masters')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('masters')
export class MastersController {
  constructor(
    private readonly mastersService: MastersService,
    @Optional() private readonly prisma?: PrismaService,
  ) {}

  private async resolveScopedBranch(scope?: BranchScopeContext, requestedBranch?: string): Promise<string | undefined> {
    if (!scope || scope.isPlatformOwner || scope.isSuperAdmin) {
      return requestedBranch;
    }
    if (
      requestedBranch &&
      requestedBranch !== 'all' &&
      requestedBranch !== 'branch-all' &&
      requestedBranch !== 'All' &&
      requestedBranch !== 'All Branches'
    ) {
      await assertOrgAndBranchAccess(scope, scope.organizationId, requestedBranch, this.prisma);
    }
    return scope.userBranchName || scope.userBranchId || requestedBranch;
  }

  @RequireAnyPermission('masters.view', 'dashboard.view', 'finance.view', 'admissions.view', 'leads.view')
  @Get('overview')
  @ApiOperation({ summary: 'Get Masters module dashboard overview and metrics' })
  @ApiQuery({ name: 'branch', required: false })
  async getOverview(@Query('branch') branch?: string, @CurrentBranchScope() scope?: BranchScopeContext) {
    const effectiveBranch = await this.resolveScopedBranch(scope, branch);
    const data = await this.mastersService.getOverview(effectiveBranch);
    return {
      success: true,
      message: 'Masters overview retrieved successfully',
      data,
    };
  }

  @RequireAnyPermission('masters.view', 'leads.view', 'counseling.view', 'admissions.view', 'students.view', 'finance.view', 'dashboard.view')
  @Get('academic')
  @ApiOperation({ summary: 'Get all academic program masters, courses and specializations (legacy compatible)' })
  async getAcademicMasters() {
    const data = await this.mastersService.getAcademicMasters();
    return {
      success: true,
      message: 'Academic masters retrieved successfully',
      data,
    };
  }

  @RequireAnyPermission('masters.view', 'leads.view', 'counseling.view', 'admissions.view', 'students.view', 'finance.view', 'dashboard.view')
  @Get('courses-directory')
  @ApiOperation({ summary: 'Get enriched courses master directory with relationships and status' })
  @ApiQuery({ name: 'branch', required: false })
  async getCoursesDirectory(@Query('branch') branch?: string, @CurrentBranchScope() scope?: BranchScopeContext) {
    const effectiveBranch = await this.resolveScopedBranch(scope, branch);
    const data = await this.mastersService.getCoursesDirectory(effectiveBranch);
    return {
      success: true,
      message: 'Courses directory retrieved successfully',
      data,
    };
  }

  @RequireAnyPermission('masters.view', 'admissions.view', 'counseling.view', 'finance.view')
  @Get('courses/:id/details')
  @ApiOperation({ summary: 'Get full details, relationships, and checklist for a specific course' })
  @ApiQuery({ name: 'branch', required: false })
  async getCourseDetails(
    @Param('id') id: string,
    @Query('branch') branch?: string,
    @CurrentBranchScope() scope?: BranchScopeContext,
  ) {
    const effectiveBranch = await this.resolveScopedBranch(scope, branch);
    const data = await this.mastersService.getCourseDetails(id, effectiveBranch);
    return {
      success: true,
      message: 'Course details retrieved successfully',
      data,
    };
  }

  @RequireAnyPermission('masters.create', 'masters.edit')
  @Post('courses/setup-wizard')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Create or update course and all related academic masters in one guided workflow' })
  async saveCourseWizardSetup(@Body() body: any, @CurrentBranchScope() scope?: BranchScopeContext) {
    const payload = { ...body };
    if (scope && !scope.isPlatformOwner && !scope.isSuperAdmin) {
      if (payload.branch && payload.branch !== 'All Branches' && payload.branch !== 'All') {
        await assertOrgAndBranchAccess(scope, scope.organizationId, payload.branch, this.prisma);
      } else if (!payload.branch) {
        payload.branch = scope.userBranchName || scope.userBranchId;
      }
    }
    const data = await this.mastersService.saveCourseWizardSetup(payload);
    return {
      success: true,
      message: body.isDraft ? 'Course draft saved successfully' : 'Course setup published successfully',
      data,
    };
  }

  @RequireAnyPermission('masters.view', 'leads.view', 'counseling.view', 'admissions.view', 'students.view', 'finance.view', 'dashboard.view')
  @Get(':category')
  @ApiOperation({ summary: 'Get master items by category' })
  @ApiQuery({ name: 'branch', required: false })
  async getMasterItems(
    @Param('category') category: string,
    @Query('branch') branch?: string,
    @CurrentBranchScope() scope?: BranchScopeContext,
  ) {
    const effectiveBranch = await this.resolveScopedBranch(scope, branch);
    const data = await this.mastersService.getMasterItems(category, effectiveBranch);
    return {
      success: true,
      message: `Master category ${category} retrieved successfully`,
      data,
    };
  }

  @RequirePermissions('masters.create')
  @Post(':category')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new master item in a category' })
  async createMasterItem(
    @Param('category') category: string,
    @Body() body: any,
    @CurrentBranchScope() scope?: BranchScopeContext,
  ) {
    const payload = { ...body };
    if (scope && !scope.isPlatformOwner && !scope.isSuperAdmin) {
      if (payload.branch && payload.branch !== 'All Branches' && payload.branch !== 'All') {
        await assertOrgAndBranchAccess(scope, scope.organizationId, payload.branch, this.prisma);
      } else if (!payload.branch) {
        payload.branch = scope.userBranchName || scope.userBranchId;
      }
    }
    const data = await this.mastersService.createMasterItem(category, payload);
    return {
      success: true,
      message: `Master item created in ${category} successfully`,
      data,
    };
  }

  @RequireAnyPermission('masters.edit', 'masters.activate', 'masters.deactivate')
  @Put(':category/:id')
  @ApiOperation({ summary: 'Update an existing master item by category and id' })
  async updateMasterItem(
    @Param('category') category: string,
    @Param('id') id: string,
    @Body() body: any,
    @CurrentBranchScope() scope?: BranchScopeContext,
  ) {
    if (scope && !scope.isPlatformOwner && !scope.isSuperAdmin && body?.branch && body.branch !== 'All Branches' && body.branch !== 'All') {
      await assertOrgAndBranchAccess(scope, scope.organizationId, body.branch, this.prisma);
    }
    const data = await this.mastersService.updateMasterItem(category, id, body);
    return {
      success: true,
      message: `Master item updated in ${category} successfully`,
      data,
    };
  }

  @RequirePermissions('masters.delete')
  @Delete(':category/:id')
  @ApiOperation({ summary: 'Delete a master item by category and id' })
  async deleteMasterItem(@Param('category') category: string, @Param('id') id: string) {
    const data = await this.mastersService.deleteMasterItem(category, id);
    return {
      success: true,
      message: `Master item deleted from ${category} successfully`,
      data,
    };
  }
}
