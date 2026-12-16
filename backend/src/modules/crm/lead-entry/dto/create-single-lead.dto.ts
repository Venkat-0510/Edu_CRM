import { IsString, IsNotEmpty, IsOptional, IsEmail } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateSingleLeadDto {
  @ApiProperty({ description: 'Student First Name' })
  @IsString()
  @IsNotEmpty({ message: 'First Name is required' })
  firstName: string;

  @ApiPropertyOptional({ description: 'Student Last Name' })
  @IsOptional()
  @IsString()
  lastName?: string;

  @ApiPropertyOptional({ description: 'Gender' })
  @IsOptional()
  @IsString()
  gender?: string;

  @ApiPropertyOptional({ description: 'Date of Birth' })
  @IsOptional()
  @IsString()
  dateOfBirth?: string;

  @ApiProperty({ description: 'Mobile Number' })
  @IsString()
  @IsNotEmpty({ message: 'Mobile number is required' })
  mobile: string;

  @ApiPropertyOptional({ description: 'WhatsApp Number' })
  @IsOptional()
  @IsString()
  whatsapp?: string;

  @ApiPropertyOptional({ description: 'Email Address' })
  @IsOptional()
  @IsEmail({}, { message: 'Invalid email format' })
  email?: string;

  @ApiPropertyOptional({ description: "Father's Name" })
  @IsOptional()
  @IsString()
  fatherName?: string;

  @ApiPropertyOptional({ description: "Mother's Name" })
  @IsOptional()
  @IsString()
  motherName?: string;

  @ApiPropertyOptional({ description: 'Guardian Mobile' })
  @IsOptional()
  @IsString()
  guardianMobile?: string;

  @ApiPropertyOptional({ description: 'Address' })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional({ description: 'City' })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional({ description: 'State' })
  @IsOptional()
  @IsString()
  state?: string;

  @ApiPropertyOptional({ description: 'Pincode' })
  @IsOptional()
  @IsString()
  pincode?: string;

  @ApiPropertyOptional({ description: 'Qualification' })
  @IsOptional()
  @IsString()
  qualification?: string;

  @ApiPropertyOptional({ description: 'Passing Year' })
  @IsOptional()
  @IsString()
  passingYear?: string;

  @ApiPropertyOptional({ description: 'Percentage' })
  @IsOptional()
  @IsString()
  percentage?: string;

  @ApiProperty({ description: 'Interested Course' })
  @IsString()
  @IsNotEmpty({ message: 'Interested Course is required' })
  interestedCourse: string;

  @ApiPropertyOptional({ description: 'Preferred Branch' })
  @IsOptional()
  @IsString()
  preferredBranch?: string;

  @ApiPropertyOptional({ description: 'Preferred Batch' })
  @IsOptional()
  @IsString()
  preferredBatch?: string;

  @ApiPropertyOptional({ description: 'Remarks' })
  @IsOptional()
  @IsString()
  remarks?: string;
}
