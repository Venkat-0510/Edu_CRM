import { Controller, Get, Post, Body, Put, Param, Delete, Query, HttpCode, HttpStatus, Res, Req, UseGuards, ForbiddenException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBearerAuth } from '@nestjs/swagger';
import { Response } from 'express';
import { BranchesService } from '../services/branches.service';
import { CreateBranchDto } from '../dto/create-branch.dto';
import { UpdateBranchDto } from '../dto/update-branch.dto';
import { BranchQueryDto } from '../dto/branch-query.dto';
import { JwtAuthGuard } from '../../../core/auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../core/auth/guards/permissions.guard';
import { RequirePermissions, RequireAnyPermission } from '../../../../common/decorators/permissions.decorator';
import { CurrentBranchScope, BranchScopeContext } from '../../../../common/decorators/branch-scope.decorator';
import { assertOrgAndBranchAccess } from '../../../../common/utils/tenant-scope.util';

@ApiTags('Branches')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('branches')
export class BranchesController {
  constructor(private readonly branchesService: BranchesService) {}

  @RequirePermissions('branches.create')
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new branch' })
  @ApiResponse({ status: 201, description: 'The branch has been successfully created.' })
  @ApiResponse({ status: 400, description: 'Bad Request.' })
  @ApiResponse({ status: 409, description: 'Branch code already exists.' })
  async create(@Body() createBranchDto: CreateBranchDto, @Req() req: any) {
    const user = req?.user;
    if (user?.organizationId && (!user?.isPlatformOwner || !createBranchDto.organizationId)) {
      createBranchDto.organizationId = user.organizationId;
    }
    const data = await this.branchesService.create(createBranchDto);
    return {
      success: true,
      message: 'Branch created successfully',
      data,
    };
  }

  @RequirePermissions('branches.export')
  @Get('export')
  @ApiOperation({ summary: 'Export all branches as Excel (.xlsx) file' })
  @ApiResponse({ status: 200, description: 'Excel file download.' })
  async exportExcel(@Res() res: Response, @CurrentBranchScope() scope?: BranchScopeContext) {
    const buffer = await this.branchesService.exportToExcel(
      scope?.isPlatformOwner ? undefined : scope?.organizationId,
    );
    const filename = `branches_${new Date().toISOString().split('T')[0]}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition');
    res.end(buffer);
  }

  @RequireAnyPermission('branches.view', 'settings.view', 'users.view', 'roles.view', 'integrations.view', 'masters.view')
  @Get()
  @ApiOperation({ summary: 'Retrieve all branches with filtering and pagination' })
  @ApiResponse({ status: 200, description: 'List of branches fetched successfully.' })
  async findAll(@Query() query: BranchQueryDto, @Req() req: any) {
    const user = req?.user;
    if (user?.organizationId) {
      if (!user?.isPlatformOwner && user?.role !== 'CRAFZIO_ADMIN') {
        query.organizationId = user.organizationId;
      } else if (!query.organizationId) {
        query.organizationId = user.organizationId;
      }
    }
    const { items, total } = await this.branchesService.findAll(query);
    return {
      success: true,
      message: 'Branches retrieved successfully',
      data: {
        items,
        total,
        page: query.page || 1,
        limit: query.limit || 20,
      },
    };
  }

  @RequireAnyPermission('branches.view', 'settings.view')
  @Get(':id')
  @ApiOperation({ summary: 'Get a specific branch by ID' })
  @ApiParam({ name: 'id', description: 'UUID of the branch' })
  @ApiResponse({ status: 200, description: 'Branch details retrieved.' })
  @ApiResponse({ status: 404, description: 'Branch not found.' })
  async findOne(@Param('id') id: string, @CurrentBranchScope() scope?: BranchScopeContext) {
    const data: any = await this.branchesService.findOne(id);
    if (scope?.organizationId && !scope.isPlatformOwner) {
      if (data?.organizationId && data.organizationId !== scope.organizationId) {
        throw new ForbiddenException('Access denied: branch belongs to a different organization');
      }
      if (!scope.isSuperAdmin) {
        await assertOrgAndBranchAccess(scope, data?.organizationId, data?.id || data?.branchName);
      }
    }
    return {
      success: true,
      message: 'Branch retrieved successfully',
      data,
    };
  }

  @RequireAnyPermission('branches.edit', 'settings.edit')
  @Put(':id')
  @ApiOperation({ summary: 'Update a branch' })
  @ApiParam({ name: 'id', description: 'UUID of the branch to update' })
  @ApiResponse({ status: 200, description: 'Branch successfully updated.' })
  @ApiResponse({ status: 404, description: 'Branch not found.' })
  @ApiResponse({ status: 409, description: 'Conflict: branch code is already in use.' })
  async update(
    @Param('id') id: string,
    @Body() updateBranchDto: UpdateBranchDto,
    @CurrentBranchScope() scope?: BranchScopeContext,
  ) {
    if (scope?.organizationId && !scope.isPlatformOwner) {
      const existing: any = await this.branchesService.findOne(id);
      if (existing?.organizationId && existing.organizationId !== scope.organizationId) {
        throw new ForbiddenException('Access denied: branch belongs to a different organization');
      }
      if (!scope.isSuperAdmin) {
        await assertOrgAndBranchAccess(scope, existing?.organizationId, existing?.id || existing?.branchName);
      }
    }
    const data = await this.branchesService.update(id, updateBranchDto);
    return {
      success: true,
      message: 'Branch updated successfully',
      data,
    };
  }

  @RequirePermissions('branches.delete')
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Soft delete a branch' })
  @ApiParam({ name: 'id', description: 'UUID of the branch to delete' })
  @ApiResponse({ status: 200, description: 'Branch deleted successfully.' })
  @ApiResponse({ status: 404, description: 'Branch not found.' })
  async remove(@Param('id') id: string, @CurrentBranchScope() scope?: BranchScopeContext) {
    if (scope?.organizationId && !scope.isPlatformOwner) {
      if (!scope.isSuperAdmin) {
        throw new ForbiddenException('Only Super Admin is authorized to delete branches.');
      }
      const existing: any = await this.branchesService.findOne(id);
      if (existing?.organizationId && existing.organizationId !== scope.organizationId) {
        throw new ForbiddenException('Access denied: branch belongs to a different organization');
      }
    }
    await this.branchesService.remove(id);
    return {
      success: true,
      message: 'Branch deleted successfully',
    };
  }
}
