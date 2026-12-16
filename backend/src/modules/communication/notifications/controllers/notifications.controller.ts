import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  Req,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../../modules/core/auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../../modules/core/auth/guards/permissions.guard';
import { NotificationsService } from '../services/notifications.service';
import { NotificationTemplateService } from '../services/notification-template.service';
import { CreateNotificationDto } from '../dto/create-notification.dto';
import { QueryNotificationsDto } from '../dto/query-notifications.dto';

@ApiTags('Notifications')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(
    private readonly notificationsService: NotificationsService,
    private readonly templateService: NotificationTemplateService,
  ) {}

  @Get('unread-count')
  @ApiOperation({ summary: 'Fetch unread notification count for the authenticated user' })
  @ApiResponse({ status: 200, description: 'Count fetched successfully.' })
  async getUnreadCount(@Req() req: any) {
    const data = await this.notificationsService.getUnreadCount(req?.user);
    return {
      success: true,
      data,
    };
  }

  @Get('templates')
  @ApiOperation({ summary: 'Fetch standard notification template definitions' })
  @ApiResponse({ status: 200, description: 'Templates fetched successfully.' })
  getTemplates() {
    return {
      success: true,
      data: this.templateService.getTemplates(),
    };
  }

  @Get('channel-matrix')
  @ApiOperation({ summary: 'Fetch standard channel matrix for CRM notification types (Section 2)' })
  @ApiResponse({ status: 200, description: 'Channel matrix fetched successfully.' })
  getChannelMatrix() {
    return {
      success: true,
      data: this.templateService.getChannelMatrix(),
    };
  }

  @Get('rules/role/:role')
  @ApiOperation({ summary: 'Fetch notification rules for a specific CRM role' })
  @ApiParam({ name: 'role', description: 'CRM Role name (e.g. Telecaller, Counselor, Accountant, etc.)' })
  @ApiResponse({ status: 200, description: 'Rules for role fetched successfully.' })
  getRulesForRole(@Param('role') role: string) {
    return {
      success: true,
      data: this.templateService.getRulesForRole(role),
    };
  }

  @Post('seed-sample')
  @ApiOperation({ summary: 'Seed initial sample notifications if user has 0 notifications' })
  @ApiResponse({ status: 200, description: 'Sample notifications seeded if needed.' })
  async seedSample(@Req() req: any) {
    const data = await this.notificationsService.seedInitialIfEmpty(req?.user);
    return {
      success: true,
      data,
    };
  }

  @Patch('read-all')
  @ApiOperation({ summary: 'Mark all unread notifications as read for authenticated user' })
  @ApiResponse({ status: 200, description: 'All notifications marked as read.' })
  async markAllAsRead(@Req() req: any) {
    const data = await this.notificationsService.markAllAsRead(req?.user);
    return {
      success: true,
      message: 'All notifications marked as read',
      data,
    };
  }

  @Get()
  @ApiOperation({ summary: 'List notifications for authenticated user with filters and pagination' })
  @ApiResponse({ status: 200, description: 'Notifications retrieved successfully.' })
  async findAll(@Query() query: QueryNotificationsDto, @Req() req: any) {
    const data = await this.notificationsService.findAll(req?.user, query);
    return {
      success: true,
      data,
    };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get single notification details by ID' })
  @ApiParam({ name: 'id', description: 'Notification UUID' })
  @ApiResponse({ status: 200, description: 'Notification details.' })
  @ApiResponse({ status: 404, description: 'Notification not found.' })
  async findById(@Param('id') id: string, @Req() req: any) {
    const data = await this.notificationsService.findById(req?.user, id);
    return {
      success: true,
      data,
    };
  }

  @Patch(':id/read')
  @ApiOperation({ summary: 'Mark a single notification as read' })
  @ApiParam({ name: 'id', description: 'Notification UUID' })
  @ApiResponse({ status: 200, description: 'Notification marked as read.' })
  async markAsRead(@Param('id') id: string, @Req() req: any) {
    const data = await this.notificationsService.markAsRead(req?.user, id);
    return {
      success: true,
      message: 'Notification marked as read',
      data,
    };
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a notification explicitly through authorized application action' })
  @ApiResponse({ status: 201, description: 'Notification created successfully.' })
  async create(@Body() dto: CreateNotificationDto, @Req() req: any) {
    const data = await this.notificationsService.create(req?.user, dto);
    return {
      success: true,
      message: 'Notification created successfully',
      data,
    };
  }

  @Delete('clear-all')
  @ApiOperation({ summary: 'Delete/clear all notifications for authenticated user' })
  @ApiResponse({ status: 200, description: 'All notifications cleared successfully.' })
  async clearAll(@Req() req: any) {
    const data = await this.notificationsService.clearAll(req?.user);
    return {
      success: true,
      ...data,
    };
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a notification' })
  @ApiParam({ name: 'id', description: 'Notification UUID' })
  @ApiResponse({ status: 200, description: 'Notification deleted successfully.' })
  async delete(@Param('id') id: string, @Req() req: any) {
    const data = await this.notificationsService.delete(req?.user, id);
    return {
      success: true,
      ...data,
    };
  }
}
