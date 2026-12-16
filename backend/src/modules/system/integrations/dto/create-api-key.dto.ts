import { IsString, IsNotEmpty, IsOptional, IsArray, IsUUID } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateApiKeyDto {
  @ApiProperty({ description: 'API Key Friendly Name', example: 'Website Lead API Key' })
  @IsString()
  @IsNotEmpty({ message: 'Name is required' })
  name: string;

  @ApiPropertyOptional({ description: 'Branch UUID to restrict API key', example: 'uuid' })
  @IsOptional()
  @IsUUID('4', { message: 'Invalid branch ID format' })
  branchId?: string;

  @ApiPropertyOptional({ description: 'Integration UUID linked to key', example: 'uuid' })
  @IsOptional()
  @IsUUID('4', { message: 'Invalid integration ID format' })
  integrationId?: string;

  @ApiPropertyOptional({ description: 'Scopes granted to key', example: ['lead:create'] })
  @IsOptional()
  @IsArray()
  scopes?: string[];

  @ApiPropertyOptional({ description: 'Expiration date ISO string', example: '2027-12-31' })
  @IsOptional()
  @IsString()
  expiresAt?: string;
}
