import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, IsObject, IsArray, IsEnum } from 'class-validator';

export enum CampaignCategoryEnum {
  MARKETING = 'MARKETING',
  UTILITY = 'UTILITY',
  AUTHENTICATION = 'AUTHENTICATION',
}

export class CreateBroadcastDto {
  @ApiProperty({ description: 'Name of the broadcast campaign', example: 'Admissions Open 2026 Batch' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({ description: 'Internal campaign notes or description' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ enum: CampaignCategoryEnum, default: CampaignCategoryEnum.MARKETING })
  @IsOptional()
  campaignCategory?: CampaignCategoryEnum;

  @ApiPropertyOptional({ description: 'Branch ID for branch isolation', example: '7f258702-b58d-4e7c-b08f-710c359250aa' })
  @IsString()
  @IsOptional()
  branchId?: string;

  @ApiProperty({ description: 'Approved Meta Template ID or Name', example: 'admission_welcome_letter' })
  @IsString()
  @IsNotEmpty()
  templateId: string;

  @ApiProperty({ description: 'Snapshot name of the template', example: 'admission_welcome_letter' })
  @IsString()
  @IsNotEmpty()
  templateNameSnapshot: string;

  @ApiPropertyOptional({ description: 'Template language code', default: 'en' })
  @IsString()
  @IsOptional()
  templateLanguage?: string;

  @ApiPropertyOptional({ description: 'Template category snapshot' })
  @IsString()
  @IsOptional()
  templateCategorySnapshot?: string;

  @ApiPropertyOptional({ description: 'Audience filter criteria (branches, status, course, uploaded contacts, etc.)' })
  @IsObject()
  @IsOptional()
  audienceFilter?: {
    sourceType?: 'CRM_LEADS' | 'EXCEL_UPLOAD';
    uploadedContacts?: Array<{
      recipientName?: string;
      phoneNumber: string;
      course?: string;
      email?: string;
      city?: string;
      leadNumber?: string;
      customAttributes?: Record<string, string>;
    }>;
    saveAsLeads?: boolean;
    branches?: string[];
    statuses?: string[];
    courses?: string[];
    leadSources?: string[];
    assignedTo?: string[];
    hasConsentOnly?: boolean;
    selectedContactIds?: string[];
    search?: string;
  };

  @ApiPropertyOptional({ description: 'Mapping of template variable position to contact field', example: { '1': 'firstName', '2': 'course' } })
  @IsObject()
  @IsOptional()
  parameterMapping?: Record<string, string>;
}

export class UpdateBroadcastDto {
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ enum: CampaignCategoryEnum })
  @IsOptional()
  campaignCategory?: CampaignCategoryEnum;

  @ApiPropertyOptional({ description: 'Branch ID for branch isolation' })
  @IsString()
  @IsOptional()
  branchId?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  templateId?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  templateNameSnapshot?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  templateLanguage?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  templateCategorySnapshot?: string;

  @ApiPropertyOptional()
  @IsObject()
  @IsOptional()
  audienceFilter?: any;

  @ApiPropertyOptional()
  @IsObject()
  @IsOptional()
  parameterMapping?: Record<string, string>;
}

export class ScheduleBroadcastDto {
  @ApiProperty({ description: 'Scheduled date and time in ISO format', example: '2026-11-15T10:00:00.000Z' })
  @IsString()
  @IsNotEmpty()
  scheduledAt: string;
}

