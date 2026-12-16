import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  Patch,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { DashboardService } from './dashboard.service';
import { DashboardConfigService } from './dashboard-config.service';
import { DashboardDataService } from './dashboard-data.service';
import {
  DashboardDateQueryDto,
  DashboardFeedQueryDto,
  UpdateDashboardPreferencesDto,
} from './dto/dashboard.dto';
import { JwtAuthGuard } from '../../core/auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../core/auth/guards/permissions.guard';
import { RequirePermissions } from '../../../common/decorators/permissions.decorator';
import { CurrentBranchScope, BranchScopeContext } from '../../../common/decorators/branch-scope.decorator';

@ApiTags('Dashboard')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('dashboard')
export class DashboardController {
  constructor(
    private readonly dashboardService: DashboardService,
    private readonly dashboardConfigService: DashboardConfigService,
    private readonly dashboardDataService: DashboardDataService,
  ) {}

  private assertAdminDashboardAccess(req: any) {
    const effective = req?.effectivePermissions;
    const isAuthorizedAdmin = Boolean(
      effective?.isPlatformOwner || effective?.isSuperAdmin || effective?.isBranchAdmin,
    );
    if (!isAuthorizedAdmin) {
      throw new ForbiddenException(
        'Access restricted to authorized Super Admin, Organization Admin, or Branch Admin roles',
      );
    }
  }

  @Get('stats')
  @RequirePermissions('dashboard.view')
  @ApiOperation({ summary: 'Get real-time dashboard statistics with branch/data scoping (Admin only)' })
  @ApiResponse({ status: 200, description: 'Metrics, trends and funnel aggregates' })
  async getSuperAdminStats(@Req() req: any, @CurrentBranchScope() scope: BranchScopeContext) {
    this.assertAdminDashboardAccess(req);
    return this.dashboardService.getDashboardStats(scope);
  }

  @Get('branch-stats')
  @RequirePermissions('dashboard.view')
  @ApiOperation({ summary: 'Get real-time scoped dashboard statistics (Admin only)' })
  @ApiResponse({ status: 200, description: 'Role & Branch scoped metrics and task summary' })
  async getBranchAdminStats(@Req() req: any, @CurrentBranchScope() scope: BranchScopeContext) {
    this.assertAdminDashboardAccess(req);
    return this.dashboardService.getDashboardStats(scope);
  }

  @Get('config')
  @ApiOperation({
    summary: 'Resolve permission- and subscription-driven dashboard widget configuration',
  })
  @ApiResponse({
    status: 200,
    description: 'Returns dashboard type, authorized widgets, quick actions, and user layout preferences',
  })
  async getDashboardConfig(@Req() req: any) {
    const data = await this.dashboardConfigService.getDashboardConfig(
      req.user,
      req.effectivePermissions,
    );
    return {
      success: true,
      data,
    };
  }

  @Get('summary')
  @ApiOperation({
    summary: 'Aggregate authorized KPI and chart metrics for the logged-in user and date window',
  })
  @ApiResponse({
    status: 200,
    description: 'Returns strictly permission-, subscription-, and scope-filtered KPIs and charts',
  })
  async getDashboardSummary(@Req() req: any, @Query() query: DashboardDateQueryDto) {
    const data = await this.dashboardDataService.getSummary(
      req.user,
      query,
      req.effectivePermissions,
    );
    return {
      success: true,
      data,
    };
  }

  @Get('widgets/:widgetKey')
  @ApiOperation({
    summary: 'Get real-time authorized payload for a single registered dashboard widget',
  })
  @ApiResponse({
    status: 200,
    description: 'Authorized widget metric or chart series payload',
  })
  async getWidgetData(
    @Req() req: any,
    @Param('widgetKey') widgetKey: string,
    @Query() query: DashboardDateQueryDto,
  ) {
    const data = await this.dashboardDataService.getWidgetData(
      req.user,
      widgetKey,
      query,
      req.effectivePermissions,
    );
    return {
      success: true,
      data,
    };
  }

  @Get('activities')
  @ApiOperation({
    summary: 'Get recent activities strictly filtered by accessible modules, branch, org, and user scope',
  })
  @ApiResponse({
    status: 200,
    description: 'Recent authorized activities sorted chronologically descending',
  })
  async getDashboardActivities(@Req() req: any, @Query() query: DashboardFeedQueryDto) {
    const data = await this.dashboardDataService.getActivities(
      req.user,
      query,
      req.effectivePermissions,
    );
    return {
      success: true,
      data,
    };
  }

  @Get('tasks')
  @ApiOperation({
    summary: 'Get pending tasks and action queues permitted by effective module & action permissions',
  })
  @ApiResponse({
    status: 200,
    description: 'Authorized pending tasks across permitted CRM modules',
  })
  async getDashboardTasks(@Req() req: any, @Query() query: DashboardFeedQueryDto) {
    const data = await this.dashboardDataService.getTasks(
      req.user,
      query,
      req.effectivePermissions,
    );
    return {
      success: true,
      data,
    };
  }

  @Patch('preferences')
  @ApiOperation({
    summary: 'Save or reset user dashboard widget layout and default date range preferences',
  })
  @ApiResponse({
    status: 200,
    description: 'Updated dashboard configuration merged with persisted user preferences',
  })
  async updatePreferences(@Req() req: any, @Body() dto: UpdateDashboardPreferencesDto) {
    const data = await this.dashboardConfigService.updatePreferences(
      req.user,
      dto,
      req.effectivePermissions,
    );
    return {
      success: true,
      data,
    };
  }
}
