import { IsString, IsNotEmpty, IsOptional, IsEnum, IsInt, IsArray } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { StatusEnum } from '@prisma/client';

export class CreatePermissionTemplateDto {
  @ApiProperty({ description: 'Template name', example: 'Branch Admin' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({ description: 'Template description', example: 'Full branch operations access' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ description: 'Theme color hex code', example: '#635BFF' })
  @IsString()
  @IsOptional()
  color?: string;

  @ApiPropertyOptional({ enum: StatusEnum, default: StatusEnum.ACTIVE })
  @IsEnum(StatusEnum)
  @IsOptional()
  status?: StatusEnum;

  @ApiPropertyOptional({ description: 'Number of users assigned to this template', default: 0 })
  @IsInt()
  @IsOptional()
  usersAssigned?: number;

  @ApiPropertyOptional({ description: 'User identifier who created the template', example: 'Super Admin' })
  @IsString()
  @IsOptional()
  createdBy?: string;

  @ApiProperty({ description: 'Array of module permission configurations', type: Array })
  @IsArray()
  @IsNotEmpty()
  modules: any[];
}
