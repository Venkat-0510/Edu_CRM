import { Controller, Get, Post, Body, Put, Patch, Param, Delete, Query, HttpCode, HttpStatus, Res, ForbiddenException, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBearerAuth } from '@nestjs/swagger';
import { Response } from 'express';
import * as ExcelJS from 'exceljs';
import { UsersService } from '../services/users.service';
import { CreateUserDto } from '../dto/create-user.dto';
import { UpdateUserDto } from '../dto/update-user.dto';
import { StatusEnum } from '@prisma/client';
import { CurrentBranchScope, BranchScopeContext } from '../../../../common/decorators/branch-scope.decorator';
import { JwtAuthGuard } from '../../../core/auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../core/auth/guards/permissions.guard';
import { RequirePermissions, RequireAnyPermission } from '../../../../common/decorators/permissions.decorator';
import { assertOrgAndBranchAccess } from '../../../../common/utils/tenant-scope.util';

const isCrafzioPlatformUser = (u: any) => {
  if (!u) return false;
  const email = (u.email || '').toLowerCase().trim();
  const desig = (u.designation || '').toLowerCase().trim();
  const emp = (u.employeeCode || u.employeeId || '').toUpperCase().trim();
  const tmpl = (u.permissionTemplate?.name || '').toLowerCase().trim();
  const name = `${u.firstName || ''} ${u.lastName || ''} ${u.name || ''}`.toLowerCase();
  return (
    email.includes('crafzio') ||
    desig.includes('crafzio') ||
    emp.includes('CRAFZIO') ||
    tmpl.includes('crafzio') ||
    name.includes('crafzio') ||
    email === 'admin@crafzio.com'
  );
};

@ApiTags('Users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @RequirePermissions('users.create')
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new user' })
  @ApiResponse({ status: 201, description: 'User successfully created.' })
  @ApiResponse({ status: 400, description: 'Bad Request.' })
  @ApiResponse({ status: 409, description: 'Conflict: Email or Employee Code already in use.' })
  async create(
    @CurrentBranchScope() scope: BranchScopeContext,
    @Body() createUserDto: CreateUserDto
  ) {
    // Allow branchId or branch from dto for Super Admin, pin Branch Admin to own branch
    const requestedBranchId = createUserDto.branchId || (createUserDto as any).branch || scope.userBranchId;
    const targetBranchId =
      scope.isSuperAdmin || scope.isPlatformOwner
        ? requestedBranchId
        : scope.userBranchId || requestedBranchId;
    const targetOrganizationId = scope.isPlatformOwner
      ? (createUserDto as any).organizationId || scope.organizationId
      : scope.organizationId;

    const data = await this.usersService.create({
      ...createUserDto,
      organizationId: targetOrganizationId,
      branchId: targetBranchId,
      joiningDate: createUserDto.joiningDate && !isNaN(Date.parse(createUserDto.joiningDate)) ? new Date(createUserDto.joiningDate) : undefined,
    });
    return {
      success: true,
      message: 'User created successfully',
      data,
    };
  }

  @RequireAnyPermission('users.view', 'leads.assign', 'counseling.assign', 'roles.view', 'settings.view', 'whatsapp.view')
  @Get()
  @ApiOperation({ summary: 'Retrieve all users with branch scoping and search' })
  @ApiResponse({ status: 200, description: 'List of users retrieved.' })
  async findAll(
    @CurrentBranchScope() scope: BranchScopeContext,
    @Req() req?: any,
    @Query('organizationId') organizationId?: string,
    @Query('branchId') branchId?: string,
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const parsedPage = page ? parseInt(page, 10) : 1;
    const parsedLimit = limit ? parseInt(limit, 10) : 20;

    const isPlatformOwner = req?.user?.isPlatformOwner || req?.user?.role === 'CRAFZIO_ADMIN';
    const effectiveOrgId = isPlatformOwner ? (organizationId || req?.user?.organizationId) : (req?.user?.organizationId || scope.organizationId);

    // Enforce branch scope: use passed branchId if provided, otherwise fallback to scope's user branch
    const effectiveBranch = branchId && branchId !== 'branch-all' && branchId !== 'All' && branchId !== 'All Branches'
      ? branchId
      : (scope.isSuperAdmin ? undefined : (scope.userBranchId && scope.userBranchId !== 'branch-all' ? scope.userBranchId : undefined));

    let { items, total } = await this.usersService.findAll({
      organizationId: effectiveOrgId,
      branchId: effectiveBranch,
      status: status && status !== 'All' ? (status.toUpperCase() as StatusEnum) : undefined,
      search,
      page: parsedPage,
      limit: parsedLimit,
    });

    // Strict isolation: Never expose Crafzio platform owner credentials to tenant staff/admins
    items = items.filter((u: any) => !isCrafzioPlatformUser(u));

    // Exclude Super Admin / Organization Admin users from staff user management listing
    items = items.filter((u: any) => {
      const designation = (u.designation || '').toLowerCase();
      const templateName = (u.permissionTemplate?.name || '').toLowerCase();
      return !designation.includes('super admin') && !designation.includes('superadmin') &&
             !templateName.includes('super admin') && !templateName.includes('superadmin');
    });

    // Exclude logged in Branch Admin user's details from user management listing for non-Super-Admins
    if (!scope.isSuperAdmin && req?.user) {
      const loggedInId = req.user.sub || req.user.id;
      const loggedInEmail = req.user.email?.toLowerCase();
      items = items.filter((u: any) =>
        u.id !== loggedInId &&
        (!loggedInEmail || !u.email || u.email.toLowerCase() !== loggedInEmail)
      );
    }
    total = items.length;

    return {
      success: true,
      message: 'Users retrieved successfully',
      branchScope: {
        isSuperAdmin: scope.isSuperAdmin,
        effectiveBranchId: effectiveBranch,
      },
      data: {
        items,
        total,
        page: parsedPage,
        limit: parsedLimit,
      },
    };
  }

  @RequireAnyPermission(
    'users.view',
    'leads.assign',
    'counseling.assign',
    'counseling.create',
    'counseling.edit',
    'followups.edit',
    'followups.create',
  )
  @Get('counselors')
  @ApiOperation({ summary: 'Retrieve authorized active counselors scoped to caller organization and branch' })
  @ApiResponse({ status: 200, description: 'List of scoped active counselors retrieved.' })
  async findCounselors(
    @CurrentBranchScope() scope: BranchScopeContext,
    @Req() req: any,
    @Query('organizationId') organizationId?: string,
    @Query('branchId') branchId?: string,
  ) {
    const isPlatformOwner = Boolean(
      scope?.isPlatformOwner || req?.user?.isPlatformOwner || req?.user?.role === 'CRAFZIO_ADMIN',
    );
    const isSuperAdmin = Boolean(scope?.isSuperAdmin || req?.effectivePermissions?.isSuperAdmin);
    const effectiveOrgId = isPlatformOwner
      ? organizationId || scope?.organizationId || req?.user?.organizationId
      : req?.user?.organizationId || scope?.organizationId;

    if (!isPlatformOwner && organizationId && effectiveOrgId && organizationId !== effectiveOrgId) {
      throw new ForbiddenException('Access denied: cannot query counselors for another organization');
    }

    const requestedBranch =
      branchId && branchId !== 'branch-all' && branchId !== 'All' && branchId !== 'All Branches'
        ? branchId
        : undefined;

    if (!isPlatformOwner && !isSuperAdmin && requestedBranch && scope?.userBranchId) {
      const sameId = requestedBranch.toLowerCase().trim() === scope.userBranchId.toLowerCase().trim();
      const sameName =
        scope.userBranchName &&
        requestedBranch.toLowerCase().trim() === scope.userBranchName.toLowerCase().trim();
      if (!sameId && !sameName) {
        throw new ForbiddenException('Access denied: cannot query counselors outside your assigned branch');
      }
    }

    const effectiveBranchId =
      isPlatformOwner || isSuperAdmin
        ? requestedBranch
        : scope?.userBranchId || req?.user?.branchId;

    const items = await this.usersService.findActiveCounselors({
      organizationId: effectiveOrgId,
      branchId: effectiveBranchId,
    });

    return {
      success: true,
      message: 'Authorized counselors retrieved successfully',
      data: {
        items,
        total: items.length,
      },
    };
  }

  @RequireAnyPermission('users.export', 'users.view', 'roles.view')
  @Get('export/excel')
  @ApiOperation({ summary: 'Export all users or filtered users to Excel' })
  @ApiResponse({ status: 200, description: 'Excel workbook stream returned.' })
  async exportExcel(
    @CurrentBranchScope() scope: BranchScopeContext,
    @Req() req: any,
    @Res() res: Response,
    @Query('organizationId') organizationId?: string,
    @Query('branchId') branchId?: string,
    @Query('status') status?: string,
    @Query('search') search?: string,
  ) {
    const effectiveOrgId = scope.isPlatformOwner
      ? organizationId || scope.organizationId
      : scope.organizationId;
    const effectiveBranch = branchId && branchId !== 'branch-all' && branchId !== 'All' && branchId !== 'All Branches'
      ? (scope.isSuperAdmin || scope.isPlatformOwner ? branchId : scope.userBranchId || branchId)
      : (scope.isSuperAdmin || scope.isPlatformOwner ? undefined : (scope.userBranchId && scope.userBranchId !== 'branch-all' ? scope.userBranchId : undefined));

    let { items } = await this.usersService.findAll({
      organizationId: effectiveOrgId,
      branchId: effectiveBranch,
      status: status && status !== 'All' ? (status.toUpperCase() as StatusEnum) : undefined,
      search,
      page: 1,
      limit: 100000,
    });

    // Strict isolation: Never export Crafzio platform owner credentials to tenant exports
    items = items.filter((u: any) => !isCrafzioPlatformUser(u));

    if (!scope.isSuperAdmin && req?.user) {
      const loggedInId = req.user.sub || req.user.id;
      const loggedInEmail = req.user.email?.toLowerCase();
      items = items.filter((u: any) =>
        u.id !== loggedInId &&
        (!loggedInEmail || !u.email || u.email.toLowerCase() !== loggedInEmail)
      );
    }

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('All Users');

    worksheet.columns = [
      { header: 'Employee ID', key: 'employeeCode', width: 16 },
      { header: 'First Name', key: 'firstName', width: 20 },
      { header: 'Last Name', key: 'lastName', width: 20 },
      { header: 'Email', key: 'email', width: 32 },
      { header: 'Mobile', key: 'mobile', width: 18 },
      { header: 'Branch', key: 'branch', width: 25 },
      { header: 'Role / Designation', key: 'designation', width: 22 },
      { header: 'Status', key: 'status', width: 15 },
      { header: 'Joining Date', key: 'joiningDate', width: 18 },
    ];

    // Style the header row
    const headerRow = worksheet.getRow(1);
    headerRow.height = 28;
    headerRow.eachCell((cell) => {
      cell.font = { bold: true, color: { argb: 'FFFFFF' }, name: 'Segoe UI', size: 10 };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: '1E3A8A' }, // Slate/Dark Blue theme
      };
      cell.alignment = { vertical: 'middle', horizontal: 'left' };
    });

    // Add records
    items.forEach((user) => {
      worksheet.addRow({
        employeeCode: user.employeeCode,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        mobile: user.mobile,
        branch: user.branch?.branchName || (user as any).branch || 'Not Assigned',
        designation: user.designation || (user as any).permissionTemplate?.name || 'Staff',
        status: user.status,
        joiningDate: user.joiningDate ? new Date(user.joiningDate).toISOString().split('T')[0] : '',
      });
    });

    // Apply alternate row styling & thin grid borders
    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber > 1) {
        row.height = 22;
        const isAlternate = rowNumber % 2 === 0;
        row.eachCell((cell) => {
          cell.font = { name: 'Segoe UI', size: 10 };
          cell.alignment = { vertical: 'middle', horizontal: 'left' };
          
          if (isAlternate) {
            cell.fill = {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: 'F8FAFC' }, // Light gray background for readability
            };
          }
          
          cell.border = {
            top: { style: 'thin', color: { argb: 'E2E8F0' } },
            left: { style: 'thin', color: { argb: 'E2E8F0' } },
            bottom: { style: 'thin', color: { argb: 'E2E8F0' } },
            right: { style: 'thin', color: { argb: 'E2E8F0' } },
          };
        });
      }
    });

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=users-export-${new Date().toISOString().split('T')[0]}.xlsx`,
    );

    await workbook.xlsx.write(res);
    res.end();
  }

  @RequireAnyPermission('users.view', 'settings.view', 'roles.view')
  @Get('activity/branch-logs')
  @ApiOperation({ summary: 'Get all branch activity logs' })
  async getBranchActivityLogs(
    @CurrentBranchScope() scope: BranchScopeContext,
    @Query('branchId') branchId?: string,
  ) {
    const targetBranchId = scope.isSuperAdmin || scope.isPlatformOwner ? branchId : scope.userBranchId || branchId;
    const data = await this.usersService.getAllActivityLogs(targetBranchId);
    return {
      success: true,
      message: 'Branch activity logs retrieved successfully',
      data,
    };
  }

  @Post('activity/record')
  @ApiOperation({ summary: 'Record a new activity log' })
  async recordActivity(
    @CurrentBranchScope() scope: BranchScopeContext,
    @Body() body: { action: string; details: string; ipAddress?: string; userId?: string }
  ) {
    const targetUserId = body.userId || scope.userId;
    if (targetUserId) {
      await this.usersService.createActivityLog({
        userId: targetUserId,
        action: body.action || 'Activity',
        details: body.details || 'CRM Action Recorded',
        ipAddress: body.ipAddress || '127.0.0.1',
      });
    }
    return {
      success: true,
      message: 'Activity recorded successfully',
    };
  }

  @RequireAnyPermission('users.view', 'roles.view')
  @Get(':id')
  @ApiOperation({ summary: 'Get a specific user by ID' })
  @ApiParam({ name: 'id', description: 'UUID or identifier of the user' })
  @ApiResponse({ status: 200, description: 'User details retrieved.' })
  @ApiResponse({ status: 404, description: 'User not found.' })
  async findOne(@Param('id') id: string, @CurrentBranchScope() scope?: BranchScopeContext) {
    const isUuid = (val: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);
    let data = isUuid(id) ? await this.usersService.findById(id) : null;
    if (!data) {
      const usersList = await this.usersService.findAll({
        organizationId: scope?.isPlatformOwner ? undefined : scope?.organizationId,
        limit: 100,
      });
      data = usersList.items.find((u: any) => u.id === id || u.email?.toLowerCase() === id.toLowerCase()) || null;
    }
    if (!data) {
      return {
        success: false,
        message: 'User not found',
        data: null,
      };
    }
    if (scope && !scope.isPlatformOwner) {
      if (isCrafzioPlatformUser(data)) {
        return {
          success: false,
          message: 'User not found',
          data: null,
        };
      }
      await assertOrgAndBranchAccess(scope, (data as any).organizationId, (data as any).branchId);
    }
    return {
      success: true,
      message: 'User retrieved successfully',
      data,
    };
  }

  @RequirePermissions('users.edit')
  @Put(':id')
  @Patch(':id')
  @ApiOperation({ summary: 'Update a user' })
  @ApiParam({ name: 'id', description: 'UUID of the user' })
  @ApiResponse({ status: 200, description: 'User successfully updated.' })
  @ApiResponse({ status: 404, description: 'User not found.' })
  async update(
    @Param('id') id: string,
    @Body() updateUserDto: UpdateUserDto,
    @CurrentBranchScope() scope?: BranchScopeContext,
  ) {
    if (scope && !scope.isPlatformOwner) {
      const existing: any = await this.usersService.findById(id);
      if (isCrafzioPlatformUser(existing)) {
        throw new ForbiddenException('Cannot modify platform owner credentials');
      }
      await assertOrgAndBranchAccess(scope, existing?.organizationId, existing?.branchId);
    }
    const sanitizedDto: any = { ...updateUserDto };
    if (scope && !scope.isPlatformOwner) {
      delete sanitizedDto.organizationId;
      if (!scope.isSuperAdmin) {
        delete sanitizedDto.branchId;
      }
    }
    const data = await this.usersService.update(id, {
      ...sanitizedDto,
      joiningDate: updateUserDto.joiningDate && !isNaN(Date.parse(updateUserDto.joiningDate)) ? new Date(updateUserDto.joiningDate) : undefined,
    });
    return {
      success: true,
      message: 'User updated successfully',
      data,
    };
  }

  @RequireAnyPermission('roles.edit', 'roles.approve', 'users.edit')
  @Put(':id/permissions')
  @ApiOperation({ summary: 'Update user custom permissions matrix' })
  @ApiParam({ name: 'id', description: 'UUID of the user' })
  @ApiResponse({ status: 200, description: 'User custom permissions updated.' })
  async updatePermissions(
    @Param('id') id: string,
    @Body() body: { permissions: any },
    @CurrentBranchScope() scope?: BranchScopeContext,
  ) {
    if (scope && !scope.isPlatformOwner) {
      const existing: any = await this.usersService.findById(id);
      if (isCrafzioPlatformUser(existing)) {
        throw new ForbiddenException('Cannot modify platform owner credentials');
      }
      await assertOrgAndBranchAccess(scope, existing?.organizationId, existing?.branchId);
    }
    const data = await this.usersService.updateUserPermissions(id, body.permissions);
    return {
      success: true,
      message: 'User permissions updated successfully',
      data,
    };
  }

  @RequireAnyPermission('roles.edit', 'roles.approve', 'users.edit')
  @Post(':id/reset-permissions')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reset user permissions back to template defaults' })
  @ApiParam({ name: 'id', description: 'UUID of the user' })
  @ApiResponse({ status: 200, description: 'User permissions reset to template.' })
  async resetPermissions(@Param('id') id: string, @CurrentBranchScope() scope?: BranchScopeContext) {
    if (scope && !scope.isPlatformOwner) {
      const existing: any = await this.usersService.findById(id);
      if (isCrafzioPlatformUser(existing)) {
        throw new ForbiddenException('Cannot modify platform owner credentials');
      }
      await assertOrgAndBranchAccess(scope, existing?.organizationId, existing?.branchId);
    }
    const data = await this.usersService.resetUserPermissions(id);
    return {
      success: true,
      message: 'User permissions reset to template successfully',
      data,
    };
  }

  @RequireAnyPermission('roles.edit', 'users.assign', 'users.edit')
  @Put(':id/assign-template')
  @ApiOperation({ summary: 'Assign permission template to user' })
  @ApiParam({ name: 'id', description: 'UUID of the user' })
  @ApiResponse({ status: 200, description: 'Permission template assigned.' })
  async assignTemplate(
    @Param('id') id: string,
    @Body() body: { templateId: string },
    @CurrentBranchScope() scope?: BranchScopeContext,
  ) {
    if (scope && !scope.isPlatformOwner) {
      const existing: any = await this.usersService.findById(id);
      if (isCrafzioPlatformUser(existing)) {
        throw new ForbiddenException('Cannot modify platform owner credentials');
      }
      await assertOrgAndBranchAccess(scope, existing?.organizationId, existing?.branchId);
    }
    const data = await this.usersService.assignTemplateToUser(id, body.templateId);
    return {
      success: true,
      message: 'Permission template assigned to user successfully',
      data,
    };
  }

  @RequirePermissions('users.view')
  @Get(':id/sessions')
  @ApiOperation({ summary: 'Get authenticated user sessions' })
  @ApiParam({ name: 'id', description: 'UUID of the user' })
  @ApiResponse({ status: 200, description: 'User sessions retrieved.' })
  async getSessions(@Param('id') id: string, @CurrentBranchScope() scope?: BranchScopeContext) {
    if (scope && !scope.isPlatformOwner) {
      const existing: any = await this.usersService.findById(id);
      if (isCrafzioPlatformUser(existing)) {
        throw new ForbiddenException('Cannot modify platform owner credentials');
      }
      await assertOrgAndBranchAccess(scope, existing?.organizationId, existing?.branchId);
    }
    const data = await this.usersService.getUserSessions(id);
    return {
      success: true,
      message: 'User sessions retrieved successfully',
      data,
    };
  }

  @RequirePermissions('users.view')
  @Get(':id/activity-logs')
  @ApiOperation({ summary: 'Get user audit activity logs' })
  @ApiParam({ name: 'id', description: 'UUID of the user' })
  @ApiResponse({ status: 200, description: 'User activity logs retrieved.' })
  async getActivityLogs(@Param('id') id: string, @CurrentBranchScope() scope?: BranchScopeContext) {
    if (scope && !scope.isPlatformOwner) {
      const existing: any = await this.usersService.findById(id);
      if (isCrafzioPlatformUser(existing)) {
        throw new ForbiddenException('Cannot modify platform owner credentials');
      }
      await assertOrgAndBranchAccess(scope, existing?.organizationId, existing?.branchId);
    }
    const data = await this.usersService.getUserActivityLogs(id);
    return {
      success: true,
      message: 'User activity logs retrieved successfully',
      data,
    };
  }

  @RequirePermissions('users.view')
  @Get(':id/documents')
  @ApiOperation({ summary: 'Get employee documents' })
  @ApiParam({ name: 'id', description: 'UUID of the user' })
  @ApiResponse({ status: 200, description: 'User documents retrieved.' })
  async getDocuments(@Param('id') id: string, @CurrentBranchScope() scope?: BranchScopeContext) {
    if (scope && !scope.isPlatformOwner) {
      const existing: any = await this.usersService.findById(id);
      if (isCrafzioPlatformUser(existing)) {
        throw new ForbiddenException('Cannot modify platform owner credentials');
      }
      await assertOrgAndBranchAccess(scope, existing?.organizationId, existing?.branchId);
    }
    const data = await this.usersService.getUserDocuments(id);
    return {
      success: true,
      message: 'User documents retrieved successfully',
      data,
    };
  }

  @RequirePermissions('users.view')
  @Get(':id/assigned-data')
  @ApiOperation({ summary: 'Get user assigned data counts' })
  @ApiParam({ name: 'id', description: 'UUID of the user' })
  @ApiResponse({ status: 200, description: 'User assigned data retrieved.' })
  async getAssignedData(@Param('id') id: string, @CurrentBranchScope() scope?: BranchScopeContext) {
    if (scope && !scope.isPlatformOwner) {
      const existing: any = await this.usersService.findById(id);
      if (isCrafzioPlatformUser(existing)) {
        throw new ForbiddenException('Cannot modify platform owner credentials');
      }
      await assertOrgAndBranchAccess(scope, existing?.organizationId, existing?.branchId);
    }
    const data = await this.usersService.getUserAssignedData(id);
    return {
      success: true,
      message: 'User assigned data retrieved successfully',
      data,
    };
  }

  @RequirePermissions('users.edit')
  @Post(':id/move-branch')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Super Admin move user to another branch' })
  @ApiParam({ name: 'id', description: 'UUID of the user' })
  async moveUserBranch(
    @CurrentBranchScope() scope: BranchScopeContext,
    @Param('id') id: string,
    @Body() body: { targetBranchId: string; remarks?: string }
  ) {
    if (!scope.isSuperAdmin && !scope.isPlatformOwner) {
      throw new ForbiddenException('Only Super Admin is authorized to move users between branches.');
    }
    if (!scope.isPlatformOwner) {
      const existing: any = await this.usersService.findById(id);
      await assertOrgAndBranchAccess(scope, existing?.organizationId, existing?.branchId);
    }

    const data = await this.usersService.update(id, { branchId: body.targetBranchId });
    return {
      success: true,
      message: `User ${id} successfully moved to target branch`,
      data,
    };
  }

  @RequirePermissions('users.delete')
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Soft delete a user' })
  @ApiParam({ name: 'id', description: 'UUID of the user' })
  @ApiResponse({ status: 200, description: 'User deleted successfully.' })
  @ApiResponse({ status: 404, description: 'User not found.' })
  async remove(@Param('id') id: string, @CurrentBranchScope() scope?: BranchScopeContext) {
    if (scope && !scope.isPlatformOwner) {
      const existing: any = await this.usersService.findById(id);
      if (isCrafzioPlatformUser(existing)) {
        throw new ForbiddenException('Cannot modify platform owner credentials');
      }
      await assertOrgAndBranchAccess(scope, existing?.organizationId, existing?.branchId);
    }
    await this.usersService.remove(id);
    return {
      success: true,
      message: 'User deleted successfully',
    };
  }
}
