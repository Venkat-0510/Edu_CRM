export type FollowupType = "Phone Call" | "WhatsApp Follow-up" | "Email Follow-up" | "Meeting";

export type FollowupOutcome =
  | "Interested"
  | "Not Interested"
  | "Busy"
  | "No Answer"
  | "Wrong Number"
  | "Callback Later"
  | "Admission Confirmed";

export type FollowupStatus = "Today's" | "Upcoming" | "Overdue" | "Completed" | "Missed";

export type FollowupPriority = "High" | "Medium" | "Low";

export interface FollowupHistoryItem {
  id: string;
  date: string;
  type: FollowupType;
  user: string;
  outcome: FollowupOutcome;
  notes: string;
}

export interface FollowupNote {
  id: string;
  user: string;
  date: string;
  time: string;
  content: string;
}

export interface FollowupTimelineStage {
  id: string;
  title: string;
  timestamp: string;
  completed: boolean;
  description: string;
}

export interface FollowupActivityLog {
  id: string;
  user: string;
  action: string;
  date: string;
  time: string;
  ipAddress: string;
}

export interface FollowupRecord {
  id: string;
  followupId: string;
  leadId: string;
  admissionNo?: string;
  studentName: string;
  photoUrl: string;
  mobile: string;
  whatsapp: string;
  email: string;
  parentMobile?: string;
  course: string;
  specialization?: string;
  branch: string;
  leadSource: string;
  leadStatus: string;
  assignedUser: string;
  counselor?: string;

  // Follow-up Scheduling Info
  followupDate: string;
  followupTime: string;
  type: FollowupType;
  priority: FollowupPriority;
  status: FollowupStatus;
  outcome?: FollowupOutcome;

  // Workspace Data
  previousFollowups: FollowupHistoryItem[];
  notes: FollowupNote[];
  timeline: FollowupTimelineStage[];
  activityLogs: FollowupActivityLog[];
}

export const mockFollowups: FollowupRecord[] = [];
