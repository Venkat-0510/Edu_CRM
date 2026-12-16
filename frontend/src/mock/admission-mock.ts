export type AdmissionStatus =
  | "Draft"
  | "New"
  | "Registration Fee"
  | "In Progress"
  | "Documents Pending"
  | "Pending Approval"
  | "Approved"
  | "Completed"
  | "Cancelled"
  | "Rejected";

export type FeeStatus = "Not Configured" | "Paid" | "Partial" | "Pending" | "Overdue";
export type DocumentStatus = "No Documents Configured" | "Pending" | "Uploaded" | "Partially Verified" | "Verified" | "Rejected";
export type DocumentUploadStatus = "Pending" | "Uploaded";
export type DocumentVerificationStatus = "Pending" | "Verified" | "Rejected";

export interface InstallmentItem {
  id: string;
  installmentNo: number;
  dueDate: string;
  amount: number;
  paidAmount: number;
  pendingAmount: number;
  status: "Paid" | "Partial" | "Pending" | "Overdue";
}

export interface PaymentReceipt {
  id: string;
  receiptNo: string;
  date: string;
  amount: number;
  paymentMode: "UPI" | "Net Banking" | "Credit Card" | "Cash" | "Cheque";
  collectedBy: string;
  remarks?: string;
}

export interface DocumentChecklistItem {
  id: string;
  name: string;
  type: string;
  required: boolean;
  status: DocumentStatus;
  uploadStatus?: DocumentUploadStatus;
  verificationStatus?: DocumentVerificationStatus;
  fileName?: string;
  uploadedAt?: string;
  verifiedBy?: string;
  verifiedAt?: string;
  rejectionReason?: string;
  fileUrl?: string;
}

export function getDocumentUploadStatus(doc: DocumentChecklistItem): DocumentUploadStatus {
  if (doc.uploadStatus) return doc.uploadStatus;
  if (doc.fileUrl || doc.uploadedAt || doc.status === "Uploaded" || doc.status === "Verified") {
    return "Uploaded";
  }
  return "Pending";
}

export function getDocumentVerificationStatus(doc: DocumentChecklistItem): DocumentVerificationStatus {
  if (doc.verificationStatus) return doc.verificationStatus;
  if (doc.status === "Verified") return "Verified";
  if (doc.status === "Rejected") return "Rejected";
  return "Pending";
}

export interface TimelineEvent {
  id: string;
  stage: string;
  title: string;
  description: string;
  timestamp: string;
  completed: boolean;
  active?: boolean;
}

export interface AdmissionActivityLog {
  id: string;
  user: string;
  action: string;
  date: string;
  time: string;
  ipAddress: string;
}

export interface AdmissionRecord {
  id: string;
  admissionNo: string;
  leadId: string;
  studentName: string;
  fatherName: string;
  motherName: string;
  photoUrl?: string;
  mobile: string;
  whatsapp: string;
  email: string;
  gender: "Male" | "Female" | "Other";
  dob: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  
  // Academic
  qualification: string;
  board: string;
  passingYear: string;
  percentage: string;
  previousCollege?: string;
  entranceExam?: string;
  rank?: string;

  // Course & Batch
  course: string;
  specialization: string;
  programType?: string;
  batch: string;
  academicYear: string;
  medium: string;
  duration: string;
  joiningDate: string;
  classTiming: string;
  branch: string;

  // Overview info
  admissionDate: string;
  admissionType: "Regular" | "Lateral Entry" | "Transfer";
  leadSource: string;
  status: AdmissionStatus;
  assignedExecutive: string;
  assignedCounselor: string;
  priority: "High" | "Medium" | "Low";
  remarks: string;

  // Fee Details
  registrationFee: number;
  admissionFee: number;
  courseFee: number;
  hostelFee: number;
  transportFee: number;
  discount: number;
  scholarship: number;
  totalFee: number;
  paidAmount: number;
  pendingAmount: number;
  feeStatus: FeeStatus;
  installments: InstallmentItem[];
  paymentHistory: PaymentReceipt[];

  // Documents
  documentStatus: DocumentStatus;
  documentsChecklist: DocumentChecklistItem[];

  // Timeline & Activity
  currentStage: number; // 0 to 7 (Lead, Admission, Course, Fee, Documents, Verification, Approval, Student)
  timeline: TimelineEvent[];
  activityLogs: AdmissionActivityLog[];

  // Generated IDs
  studentId?: string;

  // Lifecycle Audit Info
  approvedAt?: string;
  approvedBy?: string;
  completedAt?: string;
  completedBy?: string;
  cancelledAt?: string;
  cancelledBy?: string;
  cancellationReason?: string;
  rejectedAt?: string;
  rejectedBy?: string;
  rejectionReason?: string;
}

export const mockAdmissions: AdmissionRecord[] = [];

