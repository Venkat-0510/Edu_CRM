import { IsString, IsNotEmpty, IsOptional, IsBoolean, IsEnum } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { StatusEnum } from '@prisma/client';

export class CreateSystemModuleDto {
  @ApiProperty({ description: 'Name of the system module', example: 'Dashboard' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({ description: 'Description/subtext for the module', example: 'Dashboard access and overview permissions' })
  @IsString()
  @IsOptional()
  subText?: string;

  @ApiPropertyOptional({ description: 'Icon identifier', example: 'LayoutDashboard' })
  @IsString()
  @IsOptional()
  icon?: string;

  @ApiPropertyOptional({ description: 'Indicates if module is a core system module', default: false })
  @IsBoolean()
  @IsOptional()
  isSystem?: boolean;

  @ApiPropertyOptional({ enum: StatusEnum, default: StatusEnum.ACTIVE })
  @IsEnum(StatusEnum)
  @IsOptional()
  status?: StatusEnum;
}
