export interface SingleLeadFormData {
  firstName: string;
  lastName?: string;
  gender?: string;
  dateOfBirth?: string;
  mobile: string;
  whatsapp?: string;
  email?: string;
  fatherName?: string;
  motherName?: string;
  guardianMobile?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  qualification?: string;
  passingYear?: string;
  percentage?: string;
  interestedCourse: string;
  preferredBranch?: string;
  preferredBatch?: string;
  remarks?: string;
}

export interface BulkPreviewRow {
  rowNumber: number;
  studentName: string;
  firstName: string;
  lastName?: string;
  mobile: string;
  email?: string;
  interestedCourse: string;
  gender?: string;
  dateOfBirth?: string;
  whatsapp?: string;
  fatherName?: string;
  motherName?: string;
  guardianMobile?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  qualification?: string;
  passingYear?: string;
  percentage?: string;
  preferredBranch?: string;
  preferredBatch?: string;
  remarks?: string;
  status: 'NEW' | 'DUPLICATE' | 'INVALID';
  reason: string;
  isValid: boolean;
}

export interface BulkPreviewSummary {
  totalRows: number;
  newLeads: number;
  duplicateLeads: number;
  invalidRows: number;
}

export interface LeadSubmissionResponse {
  success: boolean;
  message: string;
  data: {
    leadNumber?: string;
    primaryLeadNumber?: string;
    primaryLeadId?: string;
    status: 'PRIMARY' | 'DUPLICATE';
    isSameUser?: boolean;
    id?: string;
  };
  errors?: any;
}

export interface DuplicateOccurrence {
  occurrenceId: string;
  sequence: number;
  submissionType: 'PRIMARY' | 'DUPLICATE';
  submittedBy: string;
  institution: string;
  branch: string;
  role: string;
  submittedAt: string;
  mobile: string;
  leadSource: string;
}

export interface DuplicateTimelineData {
  primaryLead: {
    id: string;
    leadNumber: string;
    studentName: string;
    mobile: string;
    email?: string;
    interestedCourse: string;
    leadSource: string;
    status: string;
    submittedBy: string;
    institution: string;
    branch: string;
    role: string;
    submittedAt: string;
  };
  occurrences: DuplicateOccurrence[];
}
