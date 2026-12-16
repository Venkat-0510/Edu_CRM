import { IsString, IsEmail, IsOptional, IsEnum } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { StatusEnum } from '@prisma/client';

export class CreateUserDto {
  @ApiPropertyOptional({ description: 'Organization UUID' })
  @IsOptional()
  @IsString()
  organizationId?: string;

  @ApiPropertyOptional({ description: 'Branch UUID or Code/Name' })
  @IsOptional()
  @IsString()
  branchId?: string;

  @ApiPropertyOptional({ description: 'Permission Template UUID' })
  @IsOptional()
  @IsString()
  permissionTemplateId?: string;

  @ApiPropertyOptional({ description: 'Custom Permissions JSON' })
  @IsOptional()
  customPermissions?: any;

  @ApiProperty({ description: 'Unique Employee Code' })
  @IsString()
  employeeCode: string;

  @ApiProperty({ description: 'First Name' })
  @IsString()
  firstName: string;

  @ApiProperty({ description: 'Last Name' })
  @IsString()
  lastName: string;

  @ApiProperty({ description: 'Mobile Contact number' })
  @IsString()
  mobile: string;

  @ApiProperty({ description: 'Unique Email Address' })
  @IsEmail()
  email: string;

  @ApiPropertyOptional({ description: 'Designation' })
  @IsOptional()
  @IsString()
  designation?: string;

  @ApiPropertyOptional({ description: 'Plain text password' })
  @IsOptional()
  @IsString()
  password?: string;

  @ApiPropertyOptional({ description: 'Joining Date' })
  @IsOptional()
  @IsString()
  joiningDate?: string;

  @ApiPropertyOptional({ description: 'Profile Photo URL' })
  @IsOptional()
  @IsString()
  profilePhoto?: string;

  @ApiPropertyOptional({ enum: StatusEnum, default: StatusEnum.ACTIVE })
  @IsOptional()
  @IsEnum(StatusEnum)
  status?: StatusEnum;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  username?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  role?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  roleTemplate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  branch?: string;

  @ApiPropertyOptional({ description: 'Institution Name for Lead Entry Users' })
  @IsOptional()
  @IsString()
  institutionName?: string;
}
