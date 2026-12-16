import { IsString, IsNotEmpty, IsOptional, IsEmail, MinLength, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class PublicCreateLeadDto {
  @ApiProperty({ description: 'First name of student', example: 'Rahul' })
  @IsString()
  @IsNotEmpty({ message: 'First name is required' })
  @MinLength(2, { message: 'First name must be at least 2 characters' })
  @MaxLength(100)
  firstName: string;

  @ApiPropertyOptional({ description: 'Last name of student', example: 'Kumar' })
  @IsString()
  @IsOptional()
  @MaxLength(100)
  lastName?: string;

  @ApiProperty({ description: 'Mobile contact number', example: '9876543210' })
  @IsString()
  @IsNotEmpty({ message: 'Mobile number is required' })
  @MinLength(10, { message: 'Mobile number must be at least 10 digits' })
  @MaxLength(20)
  mobile: string;

  @ApiPropertyOptional({ description: 'Student email address', example: 'rahul@gmail.com' })
  @IsOptional()
  @IsEmail({}, { message: 'Invalid email address' })
  @MaxLength(255)
  email?: string;

  @ApiPropertyOptional({ description: 'Interested course name', example: 'BCA' })
  @IsString()
  @IsOptional()
  @MaxLength(150)
  course?: string;

  @ApiPropertyOptional({ description: 'Interested course alias', example: 'BCA' })
  @IsString()
  @IsOptional()
  @MaxLength(150)
  interestedCourse?: string;

  @ApiPropertyOptional({ description: 'Enquiry message or remarks', example: 'Interested in admission' })
  @IsString()
  @IsOptional()
  @MaxLength(1000)
  message?: string;

  @ApiPropertyOptional({ description: 'Lead source', example: 'Website' })
  @IsString()
  @IsOptional()
  @MaxLength(50)
  source?: string;

  @ApiPropertyOptional({ description: 'Target branch code (e.g. BLR)', example: 'BLR' })
  @IsString()
  @IsOptional()
  @MaxLength(30)
  branchCode?: string;
}
