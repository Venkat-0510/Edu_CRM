import { IsArray, ValidateNested, IsOptional, IsBoolean } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CreateSingleLeadDto } from './create-single-lead.dto';

export class BulkLeadUploadDto {
  @ApiProperty({ type: [CreateSingleLeadDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateSingleLeadDto)
  items: CreateSingleLeadDto[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  confirm?: boolean;
}
