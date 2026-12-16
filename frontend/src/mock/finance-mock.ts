export type FeeType =
  | "Registration Fee"
  | "Admission Fee"
  | "Tuition Fee"
  | "Hostel Fee"
  | "Transport Fee"
  | "Exam Fee"
  | "Other Charges";

export type PaymentStatus = "Paid" | "Partial" | "Pending" | "Overdue" | "Refunded";
export type PaymentMode = "UPI" | "Cash" | "Credit/Debit Card" | "Net Banking" | "Cheque";

export interface FeeComponent {
  name: string;
  amount: number;
  paidAmount: number;
  pendingAmount: number;
  status: "Paid" | "Partial" | "Pending";
}

export interface FeeStructure {
  totalFee: number;
  registrationFee: number;
  admissionFee: number;
  tuitionFee: number;
  hostelFee: number;
  transportFee: number;
  examFee: number;
  otherCharges: number;
  scholarship: number;
  discount: number;
  netFee: number;
  paidAmount: number;
  pendingAmount: number;
  balance: number;
  components: FeeComponent[];
}

export interface InstallmentScheduleItem {
  id: string;
  installmentNo: number;
  dueDate: string;
  amount: number;
  paidAmount: number;
  pendingAmount: number;
  paidDate?: string;
  status: "Paid" | "Partial" | "Pending" | "Overdue";
}

export interface ReceiptRecord {
  id: string;
  receiptNo: string;
  receiptDate: string;
  feeType: FeeType;
  amount: number;
  paymentMode: PaymentMode;
  transactionId: string;
  referenceNo?: string;
  collectedBy: string;
  downloadUrl?: string;
}

export interface RefundRecord {
  id: string;
  refundId: string;
  reason: string;
  amount: number;
  approvedBy: string;
  status: "Approved" | "Pending Approval" | "Completed" | "Rejected";
  refundDate: string;
}

export interface FinanceTimelineStage {
  id: string;
  title: string;
  timestamp: string;
  completed: boolean;
  description: string;
}

export interface FinanceActivityLog {
  id: string;
  user: string;
  action: string;
  date: string;
  time: string;
  ipAddress: string;
}

export interface PaymentRecord {
  id: string;
  receiptNo: string;
  studentId: string;
  studentName: string;
  photoUrl: string;
  admissionNo: string;
  course: string;
  batch: string;
  branch: string;
  mobile: string;
  email: string;
  
  feeType: FeeType;
  totalFee: number;
  amount: number;
  paidAmount: number;
  pendingAmount: number;
  dueDate: string;
  paymentDate: string;
  paymentStatus: PaymentStatus;
  paymentMode: PaymentMode;
  transactionId: string;
  collectedBy: string;

  // Breakdown & Workspace Data
  feeStructure: FeeStructure;
  installments: InstallmentScheduleItem[];
  paymentHistory: ReceiptRecord[];
  receipts: ReceiptRecord[];
  refunds: RefundRecord[];
  timeline: FinanceTimelineStage[];
  activityLogs: FinanceActivityLog[];
}

export const mockPayments: PaymentRecord[] = [];
