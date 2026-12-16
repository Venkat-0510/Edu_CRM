export interface BranchRecord {
  id: string;
  code: string;
  name: string;
  type?: string;
  organization?: string;
  managerName: string;
  email?: string;
  mobile?: string;
  alternateMobile?: string;
  website?: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  district: string;
  state: string;
  country?: string;
  pincode: string;
  googleMapUrl?: string;
  status: "Active" | "Inactive" | "Deleted" | string;
  managerEmail?: string;
  managerMobile?: string;
  totalUsers: number;
  activeStudents: number;
  activeLeads: number;
  studentsCapacity?: number;
  createdDate?: string;
  coursesOffered: string[];
  workingHours: string;
  weeklyHolidays: string[];
}

export interface ActivityLog {
  id: string;
  branchId: string;
  branchName: string;
  action: string;
  user: string;
  role: string;
  timestamp: string;
  details: string;
}

export interface BranchUser {
  id: string;
  employeeCode: string;
  name: string;
  email: string;
  mobile: string;
  role: string;
  status: "Active" | "Inactive";
}

export interface BranchStudent {
  id: string;
  studentCode: string;
  name: string;
  email: string;
  mobile: string;
  course: string;
  batch: string;
  status: "Active" | "Completed" | "Suspended";
}

export interface BranchLead {
  id: string;
  leadNumber: string;
  name: string;
  mobile: string;
  course: string;
  status: "New" | "Interested" | "Application" | "Converted" | "Lost";
  priority: "High" | "Medium" | "Low";
}

export interface BranchPayment {
  id: string;
  receiptNumber: string;
  studentName: string;
  amount: number;
  method: "Cash" | "UPI" | "Card" | "Net Banking";
  date: string;
  status: "Paid" | "Refunded";
}

export const mockBranches: BranchRecord[] = [];

export const mockBranchActivityLogs: ActivityLog[] = [];

export const mockBranchUsers: Record<string, BranchUser[]> = {};

export const mockBranchStudents: Record<string, BranchStudent[]> = {};

export const mockBranchLeads: Record<string, BranchLead[]> = {};

export const mockBranchPayments: Record<string, BranchPayment[]> = {};
