export type SessionType =
  | "Offline Counseling"
  | "Online (Google Meet)"
  | "Online / Video Call"
  | "In-Person / Campus Visit"
  | "Telephonic Counseling"
  | "Zoom"
  | "Phone Counseling"
  | "Campus Visit";

export type CounselingOutcome =
  | "Highly Interested"
  | "Interested"
  | "Needs Time"
  | "Parent Discussion Required"
  | "Not Interested"
  | "Wrong Course"
  | "Lost";

export type CounselorRecommendation = "Strongly Recommend" | "Recommend" | "Not Recommended";

export type CounselingNextAction =
  | "Schedule Follow-up"
  | "Schedule Parent Meeting"
  | "Convert to Admission"
  | "Close Lead";

export type CounselingStatus =
  | "Today's Sessions"
  | "Upcoming"
  | "Completed"
  | "Counseling Completed"
  | "Rescheduled"
  | "Cancelled"
  | "Missed"
  | "Interested"
  | "Admission Ready"
  | "Follow-up";

export interface AcademicProfile {
  qualification: string;
  boardOrUniversity: string;
  passingYear: string;
  percentageOrCGPA: string;
  currentCollege?: string;
  entranceExam?: string;
  skillsOrInterests?: string;
}

export interface CounselingNotesData {
  careerGoals: string;
  recommendedCourse: string;
  studentConcerns: string;
  parentQuestions: string;
  budgetDiscussion: string;
  scholarshipDiscussion: string;
  competitorColleges?: string;
  counselorRemarks: string;
}

export interface FeeDiscussionData {
  courseFee: number;
  registrationFee: number;
  scholarshipOffered: number;
  discount: number;
  installmentPlan: string;
  studentBudget: number;
  finalAgreedFee: number;
}

export interface ParentDiscussionData {
  parentAttended?: boolean;
  parentName?: string;
  fatherName?: string;
  motherName?: string;
  parentFeedback?: string;
  decisionMaker?: string;
  parentQuestions?: string;
}

export interface CounselingDocument {
  id: string;
  name: string;
  type: string;
  uploadDate: string;
  status: "Verified" | "Pending Verification";
  downloadUrl?: string;
}

export interface CounselingTimelineStage {
  id: string;
  title: string;
  timestamp: string;
  completed: boolean;
  description: string;
}

export interface CounselingActivityLog {
  id: string;
  user: string;
  action: string;
  date: string;
  time: string;
  ipAddress: string;
}

export interface CounselingRecord {
  id: string;
  counselingId: string;
  leadId: string;
  studentName: string;
  photoUrl: string;
  mobile: string;
  whatsapp: string;
  email: string;
  gender?: string;
  dob?: string;
  dateOfBirth?: string;
  fatherName?: string;
  motherName?: string;
  parentMobile?: string;
  address?: string;

  interestedCourse: string;
  specialization?: string;
  academicYear?: string;
  batch?: string;
  branch: string;
  leadSource: string;
  leadStatus: string;
  counselor: string;

  sessionDate: string;
  sessionTime: string;
  sessionType: SessionType;
  meetingLink?: string;
  status: CounselingStatus;
  outcome?: CounselingOutcome;
  recommendation?: CounselorRecommendation;
  nextAction?: CounselingNextAction;
  isCounselingCompleted?: boolean;

  academicProfile: AcademicProfile;
  counselingNotes: CounselingNotesData;
  feeDiscussion: FeeDiscussionData;
  parentDiscussion: ParentDiscussionData;
  documents: CounselingDocument[];
  timeline: CounselingTimelineStage[];
  activityLogs: CounselingActivityLog[];
}

export const mockCounselings: CounselingRecord[] = [];
