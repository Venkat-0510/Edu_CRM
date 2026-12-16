import { IsOptional, IsString } from 'class-validator';

export class CreateFollowupDto {
  @IsString()
  leadId: string;

  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  followupType?: string;

  @IsOptional()
  @IsString()
  type?: string;

  @IsOptional()
  @IsString()
  priority?: string;

  @IsOptional()
  @IsString()
  scheduledDate?: string;

  @IsOptional()
  @IsString()
  followupDate?: string;

  @IsOptional()
  @IsString()
  scheduledTime?: string;

  @IsOptional()
  @IsString()
  followupTime?: string;

  @IsOptional()
  @IsString()
  assignedUserId?: string;

  @IsOptional()
  @IsString()
  assignedUser?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateFollowupDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  followupType?: string;

  @IsOptional()
  @IsString()
  type?: string;

  @IsOptional()
  @IsString()
  priority?: string;

  @IsOptional()
  @IsString()
  scheduledDate?: string;

  @IsOptional()
  @IsString()
  followupDate?: string;

  @IsOptional()
  @IsString()
  scheduledTime?: string;

  @IsOptional()
  @IsString()
  followupTime?: string;

  @IsOptional()
  @IsString()
  assignedUserId?: string;

  @IsOptional()
  @IsString()
  assignedUser?: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class RescheduleFollowupDto {
  @IsString()
  newDate: string;

  @IsOptional()
  @IsString()
  newTime?: string;

  @IsOptional()
  @IsString()
  reason?: string;
}

export class CompleteFollowupDto {
  @IsString()
  outcome: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsString()
  nextAction?: 'next_followup' | 'counseling' | 'convert' | 'close' | string;

  @IsOptional()
  @IsString()
  nextDate?: string;

  @IsOptional()
  @IsString()
  nextTime?: string;

  @IsOptional()
  @IsString()
  counselingMode?: string;

  @IsOptional()
  @IsString()
  counselor?: string;

  @IsOptional()
  @IsString()
  counselorId?: string;
}

export class CancelFollowupDto {
  @IsOptional()
  @IsString()
  reason?: string;
}

export class AddFollowupNoteDto {
  @IsString()
  content: string;
}
