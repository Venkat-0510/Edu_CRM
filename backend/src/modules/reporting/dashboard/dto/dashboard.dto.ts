import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  DASHBOARD_DATE_PRESETS,
  DASHBOARD_WIDGET_SIZES,
  DashboardDatePreset,
  DashboardWidgetSize,
} from '../dashboard-widget-registry';

export class DashboardLayoutItemDto {
  @ApiProperty({ example: 'leads.total' })
  @IsString()
  widgetKey!: string;

  @ApiProperty({ example: true })
  @IsBoolean()
  visible!: boolean;

  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(0)
  @Max(500)
  order!: number;

  @ApiPropertyOptional({ enum: DASHBOARD_WIDGET_SIZES, example: 'small' })
  @IsOptional()
  @IsIn(DASHBOARD_WIDGET_SIZES)
  size?: DashboardWidgetSize;
}

export class UpdateDashboardPreferencesDto {
  @ApiPropertyOptional({ type: [DashboardLayoutItemDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DashboardLayoutItemDto)
  layout?: DashboardLayoutItemDto[];

  @ApiPropertyOptional({ enum: DASHBOARD_DATE_PRESETS, example: 'this_month' })
  @IsOptional()
  @IsIn(DASHBOARD_DATE_PRESETS)
  defaultDateRange?: DashboardDatePreset;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  resetToDefault?: boolean;
}

export class DashboardDateQueryDto {
  @ApiPropertyOptional({ enum: DASHBOARD_DATE_PRESETS, example: 'this_month' })
  @IsOptional()
  @IsIn(DASHBOARD_DATE_PRESETS)
  dateRange?: DashboardDatePreset;

  @ApiPropertyOptional({ example: '2026-11-01' })
  @IsOptional()
  @IsString()
  startDate?: string;

  @ApiPropertyOptional({ example: '2026-11-30' })
  @IsOptional()
  @IsString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Optional branch filter (Super Admin / Platform Owner only)' })
  @IsOptional()
  @IsString()
  branchId?: string;

  @ApiPropertyOptional({ description: 'Optional branch name alias filter' })
  @IsOptional()
  @IsString()
  branch?: string;

  @ApiPropertyOptional({ description: 'Validated strictly against authenticated server-side organization' })
  @IsOptional()
  @IsString()
  organizationId?: string;

  @ApiPropertyOptional({ description: 'Validated strictly against authenticated server-side user scope' })
  @IsOptional()
  @IsString()
  userId?: string;

  @ApiPropertyOptional({ description: 'Validated strictly against authenticated server-side assignee scope' })
  @IsOptional()
  @IsString()
  assignedTo?: string;
}

export class DashboardFeedQueryDto extends DashboardDateQueryDto {
  @ApiPropertyOptional({ example: 15, minimum: 1, maximum: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;
}

