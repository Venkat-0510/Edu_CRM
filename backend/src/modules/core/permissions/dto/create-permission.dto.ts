import { IsString, IsNotEmpty, IsOptional, IsBoolean, IsEnum, IsUUID } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { StatusEnum } from '@prisma/client';

export class CreatePermissionDto {
  @ApiPropertyOptional({ description: 'ID of the system module', example: 'd3b07384-d113-4959-a5d2-fc39f7cf7f86' })
  @IsUUID()
  @IsOptional()
  moduleId?: string;

  @ApiProperty({ description: 'Permission name', example: 'View Dashboard' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({ description: 'Action key string (unique identifier)', example: 'dashboard.view' })
  @IsString()
  @IsOptional()
  actionKey?: string;

  @ApiPropertyOptional({ description: 'Permission description', example: 'Allows user to view dashboard' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ description: 'Whether this is a default permission', default: false })
  @IsBoolean()
  @IsOptional()
  isDefault?: boolean;

  @ApiPropertyOptional({ enum: StatusEnum, default: StatusEnum.ACTIVE })
  @IsEnum(StatusEnum)
  @IsOptional()
  status?: StatusEnum;
}
