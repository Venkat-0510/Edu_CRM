export interface LeadRecord {
  id: string;
  leadId: string;
  studentName: string;
  email: string;
  mobile: string;
  leadSource: string;
  interestedCourse: string;
  assignedTo: string;
  followUpDate: string;
  status: "Open" | "Today" | "Follow-up" | "Hot / Interested" | "Closed / Lost" | "Completed" | "Counseling Scheduled" | "Converted" | "In Counseling";
  priority: "High" | "Medium" | "Low";
  branch: string;
  branchId?: string;
  organizationId?: string;
  createdDate: string;
  notes?: string;
  telecaller?: string;
  assignedTelecaller?: string;
  counselor?: string;
  counselingId?: string;
  counselingDate?: string;
  counselingMode?: string;
  counselingTime?: string;
  leadStatus?: string;
  followUpTime?: string;
  duplicateCount?: number;
  occurrences?: any[];
  firstSubmittedBy?: any;
  fatherName?: string;
  motherName?: string;
  parentName?: string;
  parentMobile?: string;
  dateOfBirth?: string;
  dob?: string;
  gender?: string;
  address?: string;
  specialization?: string;
}

export const mockLeads: LeadRecord[] = [];

export const leadStatsSummary = {
  totalLeads: 0,
  totalLeadsDelta: "0% vs last 30 days",
  todayFollowups: 0,
  pendingToday: 0,
  hotInterested: 0,
  hotInterestedDelta: "0% vs last 30 days",
  converted: 0,
  convertedDelta: "0% vs last 30 days",
  conversionRate: "0.0%",
  conversionRateDelta: "0% vs last 30 days",
  tabCounts: {
    allLeads: 0,
    open: 0,
    today: 0,
    followup: 0,
    hotInterested: 0,
    closedLost: 0,
    completed: 0
  }
};

