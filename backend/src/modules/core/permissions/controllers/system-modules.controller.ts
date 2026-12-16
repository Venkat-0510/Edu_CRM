import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
  ParseUUIDPipe,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBearerAuth } from '@nestjs/swagger';
import { PermissionsService } from '../services/permissions.service';
import { CreateSystemModuleDto } from '../dto/create-system-module.dto';
import { UpdateSystemModuleDto } from '../dto/update-system-module.dto';
import { CreatePermissionDto } from '../dto/create-permission.dto';
import { SystemModuleQueryDto } from '../dto/system-module-query.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { RequirePermissions, RequireAnyPermission } from '../../../../common/decorators/permissions.decorator';

@ApiTags('System Modules')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('system-modules')
export class SystemModulesController {
  constructor(private readonly permissionsService: PermissionsService) {}

  @RequirePermissions('roles.create')
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new system module' })
  @ApiResponse({ status: 201, description: 'Module created successfully.' })
  @ApiResponse({ status: 409, description: 'Module name already exists.' })
  async createModule(@Body() dto: CreateSystemModuleDto) {
    const data = await this.permissionsService.createModule(dto);
    return {
      success: true,
      message: 'System module created successfully',
      data,
    };
  }

  @RequireAnyPermission('roles.view', 'users.view', 'users.create', 'users.edit')
  @Get()
  @ApiOperation({ summary: 'Retrieve all system modules with permissions and pagination' })
  @ApiResponse({ status: 200, description: 'List of system modules retrieved.' })
  async findAllModules(@Query() query: SystemModuleQueryDto) {
    const { items, total } = await this.permissionsService.findAllModules(query);
    return {
      success: true,
      message: 'System modules retrieved successfully',
      data: {
        items,
        total,
        page: query.page || 1,
        limit: query.limit || 50,
      },
    };
  }

  @RequireAnyPermission('roles.view', 'users.view', 'users.create', 'users.edit')
  @Get(':id')
  @ApiOperation({ summary: 'Get module by ID with permissions' })
  @ApiParam({ name: 'id', description: 'UUID of the module' })
  @ApiResponse({ status: 200, description: 'Module retrieved successfully.' })
  @ApiResponse({ status: 404, description: 'Module not found.' })
  async findModuleById(@Param('id', ParseUUIDPipe) id: string) {
    const data = await this.permissionsService.findModuleById(id);
    return {
      success: true,
      message: 'System module retrieved successfully',
      data,
    };
  }

  @RequirePermissions('roles.edit')
  @Put(':id')
  @ApiOperation({ summary: 'Update module details' })
  @ApiParam({ name: 'id', description: 'UUID of the module' })
  @ApiResponse({ status: 200, description: 'Module updated successfully.' })
  @ApiResponse({ status: 404, description: 'Module not found.' })
  async updateModule(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateSystemModuleDto,
  ) {
    const data = await this.permissionsService.updateModule(id, dto);
    return {
      success: true,
      message: 'System module updated successfully',
      data,
    };
  }

  @RequirePermissions('roles.delete')
  @Delete(':id')
  @ApiOperation({ summary: 'Delete a system module' })
  @ApiParam({ name: 'id', description: 'UUID of the module' })
  @ApiResponse({ status: 200, description: 'Module deleted successfully.' })
  @ApiResponse({ status: 404, description: 'Module not found.' })
  async removeModule(@Param('id', ParseUUIDPipe) id: string) {
    await this.permissionsService.removeModule(id);
    return {
      success: true,
      message: 'System module deleted successfully',
    };
  }

  @RequireAnyPermission('roles.create', 'roles.edit')
  @Post(':id/permissions')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add a new permission under a module' })
  @ApiParam({ name: 'id', description: 'UUID of the module' })
  @ApiResponse({ status: 201, description: 'Permission created successfully.' })
  async createPermission(
    @Param('id', ParseUUIDPipe) moduleId: string,
    @Body() dto: CreatePermissionDto,
  ) {
    const data = await this.permissionsService.createPermission(moduleId, dto);
    return {
      success: true,
      message: 'Permission created successfully',
      data,
    };
  }

  @RequireAnyPermission('roles.view', 'users.view', 'users.create', 'users.edit')
  @Get(':id/permissions')
  @ApiOperation({ summary: 'Get permissions list for a module' })
  @ApiParam({ name: 'id', description: 'UUID of the module' })
  async findPermissionsByModule(@Param('id', ParseUUIDPipe) moduleId: string) {
    const data = await this.permissionsService.findPermissionsByModule(moduleId);
    return {
      success: true,
      message: 'Module permissions retrieved successfully',
      data,
    };
  }
}
