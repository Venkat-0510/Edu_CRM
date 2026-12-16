import { IsString, IsNotEmpty, IsOptional, IsUUID, IsObject } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateIntegrationDto {
  @ApiProperty({ description: 'Integration Name', example: 'Website Leads' })
  @IsString()
  @IsNotEmpty({ message: 'Name is required' })
  name: string;

  @ApiProperty({ description: 'Integration Type', example: 'WEBSITE' })
  @IsString()
  @IsNotEmpty({ message: 'Integration type is required' })
  integrationType: string;

  @ApiProperty({ description: 'Provider identifier', example: 'website' })
  @IsString()
  @IsNotEmpty({ message: 'Provider is required' })
  provider: string;

  @ApiPropertyOptional({ description: 'Branch UUID limit', example: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  branchId?: string;

  @ApiPropertyOptional({ description: 'Default Lead Source', example: 'Website' })
  @IsOptional()
  @IsString()
  defaultLeadSource?: string;

  @ApiPropertyOptional({ description: 'Integration configuration JSON' })
  @IsOptional()
  @IsObject()
  configuration?: Record<string, any>;
}
