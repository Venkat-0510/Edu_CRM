export type StudentStatus = "Active" | "Fee Pending" | "On Leave" | "Graduated" | "Inactive";
export type StudentFeeStatus = "Paid" | "Partial" | "Overdue" | "Pending";

export interface StudentInstallment {
  id: string;
  installmentNo: number;
  dueDate: string;
  amount: number;
  paidAmount: number;
  pendingAmount: number;
  status: "Paid" | "Partial" | "Overdue" | "Pending";
}

export interface StudentDocument {
  id: string;
  name: string;
  type: string;
  status: "Verified" | "Uploaded" | "Pending" | "Rejected";
  uploadedAt: string;
  fileUrl?: string;
  verifiedBy?: string;
}

export interface StudentActivityLog {
  id: string;
  user: string;
  action: string;
  date: string;
  time: string;
  ipAddress?: string;
}

export interface StudentRecord {
  id: string;
  studentId: string;
  admissionNo: string;
  rollNo: string;
  name: string;
  fatherName: string;
  motherName: string;
  photoUrl: string;
  mobile: string;
  whatsapp: string;
  email: string;
  gender: "Male" | "Female" | "Other";
  dob: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  emergencyContact: string;

  // Course & Batch
  course: string;
  specialization: string;
  batch: string;
  academicYear: string;
  section: string;
  medium: string;
  joiningDate: string;
  branch: string; // Used for role-based branch filtering

  // Academic Performance & Attendance
  gpa?: string;
  attendancePct: number;
  status: StudentStatus;

  // Fee Details
  totalFee: number;
  paidAmount: number;
  pendingAmount: number;
  feeStatus: StudentFeeStatus;
  installments: StudentInstallment[];

  // Documents
  documents: StudentDocument[];

  // Activity Logs
  activityLogs: StudentActivityLog[];
}

export const mockStudents: StudentRecord[] = [];
