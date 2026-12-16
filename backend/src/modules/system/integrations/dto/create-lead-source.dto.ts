import { IsString, IsNotEmpty, IsOptional, IsEnum } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { StatusEnum } from '@prisma/client';

export class CreateLeadSourceDto {
  @ApiProperty({ description: 'Lead Source Name', example: 'Education Fair' })
  @IsString()
  @IsNotEmpty({ message: 'Source name is required' })
  name: string;

  @ApiPropertyOptional({ description: 'Short code', example: 'ED_FAIR' })
  @IsOptional()
  @IsString()
  code?: string;

  @ApiPropertyOptional({ description: 'Type of lead source (SYSTEM or CUSTOM)', example: 'CUSTOM' })
  @IsOptional()
  @IsString()
  type?: string;

  @ApiPropertyOptional({ description: 'Description of source', example: 'Leads collected at education fair' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: 'Status (ACTIVE / INACTIVE)', enum: StatusEnum })
  @IsOptional()
  @IsEnum(StatusEnum)
  status?: StatusEnum;
}
