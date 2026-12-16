export interface StudentDocumentItem {
  id: string; // e.g., admId_docId or doc-xxx
  admissionId: string;
  admissionNo: string;
  studentId?: string;
  studentName: string;
  fatherName?: string;
  mobile: string;
  email?: string;
  course: string;
  batch?: string;
  branch: string;
  documentType: string;
  documentName: string;
  fileName?: string;
  fileUrl?: string;
  fileSize?: string;
  fileType?: string; // 'pdf' | 'image' | 'doc' | 'other'
  required: boolean;
  uploadStatus: 'Uploaded' | 'Pending';
  verificationStatus: 'Pending' | 'Verified' | 'Rejected';
  uploadedAt?: string;
  verifiedBy?: string;
  verifiedAt?: string;
  rejectionReason?: string;
  notes?: string;
  source: 'ADMISSION' | 'STUDENT' | 'DIRECT';
}

export interface DocumentFilterDto {
  search?: string;
  status?: string; // 'All' | 'Pending' | 'Verified' | 'Rejected'
  uploadStatus?: string; // 'All' | 'Uploaded' | 'Pending'
  documentType?: string;
  branch?: string;
  studentId?: string;
  admissionId?: string;
  page?: number;
  limit?: number;
}

export interface UploadDocumentDto {
  admissionId?: string;
  studentId?: string;
  documentType: string;
  documentName: string;
  fileName: string;
  fileUrl: string;
  fileSize?: string;
  required?: boolean;
  notes?: string;
}

export interface DocumentStatsDto {
  total: number;
  uploaded: number;
  pendingUpload: number;
  pendingVerification: number;
  verified: number;
  rejected: number;
  verificationRate: number;
}

