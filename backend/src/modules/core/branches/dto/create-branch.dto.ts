import { IsUUID, IsNotEmpty, IsString, IsEmail, IsOptional, IsDecimal, MaxLength, IsArray, IsObject } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateBranchDto {
  @ApiPropertyOptional({ description: 'Organization ID that this branch belongs to' })
  @IsString()
  @IsOptional()
  organizationId?: string;

  @ApiPropertyOptional({ description: 'Unique code for the branch', maxLength: 30 })
  @IsString()
  @IsOptional()
  @MaxLength(30)
  branchCode?: string;

  @ApiPropertyOptional({ description: 'Name of the branch', maxLength: 255 })
  @IsString()
  @IsOptional()
  @MaxLength(255)
  branchName?: string;

  @ApiPropertyOptional({ description: 'Official email of the branch' })
  @IsEmail()
  @IsOptional()
  email?: string;

  @ApiPropertyOptional({ description: 'Contact mobile number of the branch', maxLength: 20 })
  @IsString()
  @IsOptional()
  @MaxLength(20)
  mobile?: string;

  @ApiPropertyOptional({ description: 'Primary address line' })
  @IsString()
  @IsOptional()
  addressLine1?: string;

  @ApiPropertyOptional({ description: 'Secondary address line' })
  @IsString()
  @IsOptional()
  addressLine2?: string;

  @ApiPropertyOptional({ description: 'City name', maxLength: 100 })
  @IsString()
  @IsOptional()
  @MaxLength(100)
  city?: string;

  @ApiPropertyOptional({ description: 'State name', maxLength: 100 })
  @IsString()
  @IsOptional()
  @MaxLength(100)
  state?: string;

  @ApiPropertyOptional({ description: 'Country name', maxLength: 100 })
  @IsString()
  @IsOptional()
  @MaxLength(100)
  country?: string;

  @ApiPropertyOptional({ description: 'Postal pincode', maxLength: 10 })
  @IsString()
  @IsOptional()
  @MaxLength(10)
  pincode?: string;

  @ApiPropertyOptional({ description: 'Latitude coordinate' })
  @IsDecimal()
  @IsOptional()
  latitude?: number;

  @ApiPropertyOptional({ description: 'Longitude coordinate' })
  @IsDecimal()
  @IsOptional()
  longitude?: number;

  @ApiPropertyOptional({ description: 'Manager name', maxLength: 150 })
  @IsString()
  @IsOptional()
  @MaxLength(150)
  managerName?: string;

  @ApiPropertyOptional({ description: 'Manager mobile contact', maxLength: 20 })
  @IsString()
  @IsOptional()
  @MaxLength(20)
  managerMobile?: string;

  @ApiPropertyOptional({ description: 'Status of the branch', default: 'ACTIVE' })
  @IsString()
  @IsOptional()
  status?: string;

  @ApiPropertyOptional({ description: 'Alternate mobile number', maxLength: 20 })
  @IsString()
  @IsOptional()
  @MaxLength(20)
  alternateMobile?: string;

  @ApiPropertyOptional({ description: 'Branch website URL', maxLength: 255 })
  @IsString()
  @IsOptional()
  @MaxLength(255)
  website?: string;

  @ApiPropertyOptional({ description: 'District name', maxLength: 100 })
  @IsString()
  @IsOptional()
  @MaxLength(100)
  district?: string;

  @ApiPropertyOptional({ description: 'Google Map URL location link' })
  @IsString()
  @IsOptional()
  googleMapUrl?: string;

  @ApiPropertyOptional({ description: 'Manager email address', maxLength: 255 })
  @IsEmail()
  @IsOptional()
  @MaxLength(255)
  managerEmail?: string;

  @ApiPropertyOptional({ description: 'Array of courses offered by this branch', type: [String] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  coursesOffered?: string[];

  @ApiPropertyOptional({ description: 'Working hours string (e.g. 09:00 AM - 06:00 PM)', maxLength: 100 })
  @IsString()
  @IsOptional()
  @MaxLength(100)
  workingHours?: string;

  @ApiPropertyOptional({ description: 'Weekly holidays array (e.g. ["Sunday"])', type: [String] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  weeklyHolidays?: string[];

  @ApiPropertyOptional({ description: 'JSON configuration settings for this branch' })
  @IsObject()
  @IsOptional()
  settings?: any;
}
