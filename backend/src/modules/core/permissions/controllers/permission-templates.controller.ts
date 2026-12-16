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
import { CreatePermissionTemplateDto } from '../dto/create-permission-template.dto';
import { UpdatePermissionTemplateDto } from '../dto/update-permission-template.dto';
import { PermissionTemplateQueryDto } from '../dto/permission-template-query.dto';
import { JwtAuthGuard } from '../../../core/auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../core/auth/guards/permissions.guard';
import { RequirePermissions, RequireAnyPermission } from '../../../../common/decorators/permissions.decorator';

@ApiTags('Permission Templates')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('permission-templates')
export class PermissionTemplatesController {
  constructor(private readonly permissionsService: PermissionsService) {}

  @RequirePermissions('roles.create')
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new permission template' })
  @ApiResponse({ status: 201, description: 'Template created successfully.' })
  @ApiResponse({ status: 409, description: 'Template name already exists.' })
  async createTemplate(@Body() dto: CreatePermissionTemplateDto) {
    const data = await this.permissionsService.createTemplate(dto);
    return {
      success: true,
      message: 'Permission template created successfully',
      data,
    };
  }

  @RequireAnyPermission('roles.view', 'users.view', 'users.create', 'users.edit')
  @Get()
  @ApiOperation({ summary: 'Retrieve all permission templates with filtering and pagination' })
  @ApiResponse({ status: 200, description: 'List of permission templates retrieved.' })
  async findAllTemplates(@Query() query: PermissionTemplateQueryDto) {
    const { items, total } = await this.permissionsService.findAllTemplates(query);
    return {
      success: true,
      message: 'Permission templates retrieved successfully',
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
  @ApiOperation({ summary: 'Get permission template by ID' })
  @ApiParam({ name: 'id', description: 'UUID of the permission template' })
  @ApiResponse({ status: 200, description: 'Template retrieved successfully.' })
  @ApiResponse({ status: 404, description: 'Template not found.' })
  async findTemplateById(@Param('id', ParseUUIDPipe) id: string) {
    const data = await this.permissionsService.findTemplateById(id);
    return {
      success: true,
      message: 'Permission template retrieved successfully',
      data,
    };
  }

  @RequirePermissions('roles.edit')
  @Put(':id')
  @ApiOperation({ summary: 'Update permission template details' })
  @ApiParam({ name: 'id', description: 'UUID of the permission template' })
  @ApiResponse({ status: 200, description: 'Template updated successfully.' })
  @ApiResponse({ status: 404, description: 'Template not found.' })
  async updateTemplate(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePermissionTemplateDto,
  ) {
    const data = await this.permissionsService.updateTemplate(id, dto);
    return {
      success: true,
      message: 'Permission template updated successfully',
      data,
    };
  }

  @RequirePermissions('roles.delete')
  @Delete(':id')
  @ApiOperation({ summary: 'Delete a permission template' })
  @ApiParam({ name: 'id', description: 'UUID of the permission template' })
  @ApiResponse({ status: 200, description: 'Template deleted successfully.' })
  @ApiResponse({ status: 404, description: 'Template not found.' })
  async removeTemplate(@Param('id', ParseUUIDPipe) id: string) {
    await this.permissionsService.removeTemplate(id);
    return {
      success: true,
      message: 'Permission template deleted successfully',
    };
  }

  @RequirePermissions('roles.create')
  @Post(':id/duplicate')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Duplicate an existing permission template' })
  @ApiParam({ name: 'id', description: 'UUID of the template to duplicate' })
  @ApiResponse({ status: 201, description: 'Template duplicated successfully.' })
  async duplicateTemplate(@Param('id', ParseUUIDPipe) id: string) {
    const data = await this.permissionsService.duplicateTemplate(id);
    return {
      success: true,
      message: 'Permission template duplicated successfully',
      data,
    };
  }
}
