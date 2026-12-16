import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../core/auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../core/auth/guards/permissions.guard';
import { RequireAnyPermission } from '../../../common/decorators/permissions.decorator';
import { BranchScopeContext, CurrentBranchScope } from '../../../common/decorators/branch-scope.decorator';
import { CounselingService } from './counseling.service';
import {
  CancelCounselingDto,
  CompleteCounselingDto,
  RescheduleCounselingDto,
  ScheduleCounselingDto,
} from './dto/counseling.dto';

@ApiTags('Counseling')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('counseling')
export class CounselingController {
  constructor(private readonly counselingService: CounselingService) {}

  @RequireAnyPermission('counseling.view', 'leads.view')
  @Get()
  @ApiOperation({ summary: 'List counseling sessions within tenant, branch, and assigned-user scope' })
  async findAll(
    @CurrentBranchScope() scope: BranchScopeContext,
    @Request() req: any,
    @Query('status') status?: string,
    @Query('branch') branch?: string,
    @Query('search') search?: string,
  ) {
    const data = await this.counselingService.findAll(scope, req.user, { status, branch, search });
    return { success: true, count: data.length, data };
  }

  @RequireAnyPermission('counseling.view', 'leads.view')
  @Get('lead/:leadId')
  @ApiOperation({ summary: 'Get persisted counseling sessions for a specific lead' })
  async findByLead(
    @Param('leadId') leadId: string,
    @CurrentBranchScope() scope: BranchScopeContext,
    @Request() req: any,
  ) {
    const data = await this.counselingService.findByLead(leadId, scope, req.user);
    return { success: true, count: data.length, data };
  }

  @RequireAnyPermission('counseling.create', 'counseling.edit', 'followups.edit')
  @Post('schedule')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Schedule a persistent counseling session' })
  async scheduleSession(
    @Body() dto: ScheduleCounselingDto,
    @CurrentBranchScope() scope: BranchScopeContext,
    @Request() req: any,
  ) {
    const data = await this.counselingService.scheduleSession(dto, scope, req.user);
    return { success: true, message: 'Counseling session scheduled successfully', data };
  }

  @RequireAnyPermission('counseling.edit', 'counseling.create')
  @Post(':id/reschedule')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reschedule a counseling session' })
  async rescheduleSession(
    @Param('id') id: string,
    @Body() dto: RescheduleCounselingDto,
    @CurrentBranchScope() scope: BranchScopeContext,
    @Request() req: any,
  ) {
    const data = await this.counselingService.rescheduleSession(id, dto, scope, req.user);
    return { success: true, message: 'Counseling session rescheduled', data };
  }

  @RequireAnyPermission('counseling.approve', 'counseling.edit')
  @Post(':id/complete')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Complete a counseling session and record outcome' })
  async completeSession(
    @Param('id') id: string,
    @Body() dto: CompleteCounselingDto,
    @CurrentBranchScope() scope: BranchScopeContext,
    @Request() req: any,
  ) {
    const data = await this.counselingService.completeSession(id, dto, scope, req.user);
    return { success: true, message: 'Counseling session completed', data };
  }

  @RequireAnyPermission('counseling.delete', 'counseling.edit')
  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancel a counseling session' })
  async cancelSession(
    @Param('id') id: string,
    @Body() dto: CancelCounselingDto,
    @CurrentBranchScope() scope: BranchScopeContext,
    @Request() req: any,
  ) {
    const data = await this.counselingService.cancelSession(id, dto, scope, req.user);
    return { success: true, message: 'Counseling session cancelled', data };
  }
}
