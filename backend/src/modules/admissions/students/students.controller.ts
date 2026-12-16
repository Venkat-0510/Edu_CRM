import { Controller, Get, Post, Put, Body, Param, HttpCode, HttpStatus, UseGuards, Optional } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { StudentsService } from './students.service';
import { JwtAuthGuard } from '../../core/auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../core/auth/guards/permissions.guard';
import { RequirePermissions } from '../../../common/decorators/permissions.decorator';
import { CurrentBranchScope, BranchScopeContext } from '../../../common/decorators/branch-scope.decorator';
import { assertOrgAndBranchAccess, isRecordInScope } from '../../../common/utils/tenant-scope.util';
import { PrismaService } from '../../../database/prisma.service';

@ApiTags('Students')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('students')
export class StudentsController {
  constructor(
    private readonly studentsService: StudentsService,
    @Optional() private readonly prisma?: PrismaService,
  ) {}

  @RequirePermissions('students.view')
  @Get()
  @ApiOperation({ summary: 'Get all student records' })
  @ApiResponse({ status: 200, description: 'Student records retrieved successfully.' })
  async getStudents(@CurrentBranchScope() scope?: BranchScopeContext) {
    const all = await this.studentsService.getStudents();
    const data = scope
      ? all.filter((s) => isRecordInScope(scope, (s as any).organizationId, s.branch))
      : all;
    return {
      success: true,
      message: 'Students retrieved successfully',
      data,
    };
  }

  @RequirePermissions('students.view')
  @Get(':id')
  @ApiOperation({ summary: 'Get student profile by ID or Student Number' })
  async getStudentById(@Param('id') id: string, @CurrentBranchScope() scope?: BranchScopeContext) {
    const data = await this.studentsService.getStudentById(id);
    if (scope) {
      await assertOrgAndBranchAccess(scope, (data as any).organizationId, data.branch, this.prisma);
    }
    return {
      success: true,
      message: 'Student details retrieved',
      data,
    };
  }

  @RequirePermissions('students.create')
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Register a new student record' })
  async createStudent(@Body() body: any, @CurrentBranchScope() scope?: BranchScopeContext) {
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
    const data = await this.studentsService.createStudent(payload);
    return {
      success: true,
      message: 'Student record registered successfully',
      data,
    };
  }

  @RequirePermissions('students.edit')
  @Put(':id')
  @ApiOperation({ summary: 'Update student profile' })
  async updateStudent(
    @Param('id') id: string,
    @Body() body: any,
    @CurrentBranchScope() scope?: BranchScopeContext,
  ) {
    if (scope) {
      const existing = await this.studentsService.getStudentById(id);
      await assertOrgAndBranchAccess(scope, (existing as any).organizationId, existing.branch, this.prisma);
    }
    const payload = { ...body };
    if (scope && !scope.isPlatformOwner) {
      delete payload.organizationId;
      if (!scope.isSuperAdmin) {
        delete payload.branch;
      }
    }
    const data = await this.studentsService.updateStudent(id, payload);
    return {
      success: true,
      message: 'Student record updated successfully',
      data,
    };
  }
}
