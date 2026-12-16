export interface StudentDocumentRecord {
  id: string;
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

export interface DocumentStats {
  total: number;
  uploaded: number;
  pendingUpload: number;
  pendingVerification: number;
  verified: number;
  rejected: number;
  verificationRate: number;
}

export const COMMON_DOCUMENT_TYPES = [
  "10th Standard Marks Card",
  "12th / PUC Marks Card",
  "Aadhaar Card / ID Proof",
  "Transfer Certificate (TC)",
  "Migration Certificate",
  "Passport Size Photograph",
  "Caste / Category Certificate",
  "Income Certificate",
  "Conduct / Character Certificate",
  "Entrance Exam Score Card",
  "Fee Receipt / Voucher",
  "Other / Miscellaneous",
];

