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
import { FollowupsService } from './followups.service';
import {
  AddFollowupNoteDto,
  CancelFollowupDto,
  CompleteFollowupDto,
  CreateFollowupDto,
  RescheduleFollowupDto,
  UpdateFollowupDto,
} from './dto/followups.dto';

@ApiTags('Followups')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('followups')
export class FollowupsController {
  constructor(private readonly followupsService: FollowupsService) {}

  @RequireAnyPermission('followups.view', 'leads.view')
  @Get()
  @ApiOperation({ summary: 'List follow-ups within tenant, branch, and assigned-user scope' })
  async findAll(
    @CurrentBranchScope() scope: BranchScopeContext,
    @Request() req: any,
    @Query('status') status?: string,
    @Query('branch') branch?: string,
    @Query('search') search?: string,
  ) {
    const data = await this.followupsService.findAll(scope, req.user, { status, branch, search });
    return { success: true, count: data.length, data };
  }

  @RequireAnyPermission('followups.view', 'leads.view')
  @Get('lead/:leadId')
  @ApiOperation({ summary: 'Get persisted follow-ups for a specific lead' })
  async findByLead(
    @Param('leadId') leadId: string,
    @CurrentBranchScope() scope: BranchScopeContext,
    @Request() req: any,
  ) {
    const data = await this.followupsService.findByLead(leadId, scope, req.user);
    return { success: true, count: data.length, data };
  }

  @RequireAnyPermission('followups.create', 'followups.edit', 'leads.edit')
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a persistent follow-up for a lead' })
  async create(
    @Body() dto: CreateFollowupDto,
    @CurrentBranchScope() scope: BranchScopeContext,
    @Request() req: any,
  ) {
    const data = await this.followupsService.create(dto, scope, req.user);
    return { success: true, message: 'Follow-up scheduled successfully', data };
  }

  @RequireAnyPermission('followups.edit', 'followups.create', 'leads.edit')
  @Put(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update a follow-up' })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateFollowupDto,
    @CurrentBranchScope() scope: BranchScopeContext,
    @Request() req: any,
  ) {
    const data = await this.followupsService.update(id, dto, scope, req.user);
    return { success: true, message: 'Follow-up updated successfully', data };
  }

  @RequireAnyPermission('followups.edit', 'followups.create', 'leads.edit')
  @Post(':id/reschedule')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reschedule a follow-up cleanly' })
  async reschedule(
    @Param('id') id: string,
    @Body() dto: RescheduleFollowupDto,
    @CurrentBranchScope() scope: BranchScopeContext,
    @Request() req: any,
  ) {
    const data = await this.followupsService.reschedule(id, dto, scope, req.user);
    return { success: true, message: 'Follow-up rescheduled successfully', data };
  }

  @RequireAnyPermission('followups.edit', 'followups.create', 'leads.edit')
  @Post(':id/complete')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Complete a follow-up and optionally chain next follow-up or counseling' })
  async complete(
    @Param('id') id: string,
    @Body() dto: CompleteFollowupDto,
    @CurrentBranchScope() scope: BranchScopeContext,
    @Request() req: any,
  ) {
    const data = await this.followupsService.complete(id, dto, scope, req.user);
    return { success: true, message: 'Follow-up completed successfully', data };
  }

  @RequireAnyPermission('followups.delete', 'followups.edit')
  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancel a scheduled follow-up' })
  async cancel(
    @Param('id') id: string,
    @Body() dto: CancelFollowupDto,
    @CurrentBranchScope() scope: BranchScopeContext,
    @Request() req: any,
  ) {
    const data = await this.followupsService.cancel(id, dto, scope, req.user);
    return { success: true, message: 'Follow-up cancelled successfully', data };
  }

  @RequireAnyPermission('followups.edit', 'followups.create', 'leads.edit')
  @Post(':id/notes')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Persist a note on a follow-up record' })
  async addNote(
    @Param('id') id: string,
    @Body() dto: AddFollowupNoteDto,
    @CurrentBranchScope() scope: BranchScopeContext,
    @Request() req: any,
  ) {
    const data = await this.followupsService.addNote(id, dto, scope, req.user);
    return { success: true, message: 'Note added to follow-up', data };
  }
}
