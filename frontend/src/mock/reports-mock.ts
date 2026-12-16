import { DEFAULT_LIVE_REPORTS } from "@/lib/reports-live-data";

export interface BIWidget {
  id: string;
  title: string;
  value: string;
  subtitle: string;
  badge: string;
  type: "source" | "course" | "counselor" | "telecaller" | "branch" | "revenue" | "time" | "ratio";
}

export interface KPICardData {
  title: string;
  value: string;
  change: string;
  isPositive: boolean;
  period: string;
  iconName: string;
}

export interface ReportItem {
  id: string;
  name: string;
  category: "Dashboard" | "Lead" | "Follow-up" | "Counseling" | "Admission" | "Finance" | "Student" | "User Performance" | "Branch Analytics" | "Custom";
  generatedOn: string;
  generatedBy: string;
  lastUpdated: string;
  isCustom?: boolean;
  isScheduled?: boolean;
  scheduleFrequency?: "Daily" | "Weekly" | "Monthly";
  scheduleDelivery?: string[];
  module?: string;
  recordsCount?: number;
}

export const BI_WIDGETS_DATA: BIWidget[] = [];

export const EXECUTIVE_KPIS: KPICardData[] = DEFAULT_LIVE_REPORTS.kpis;

export const MONTHLY_TREND_DATA: any[] = DEFAULT_LIVE_REPORTS.monthlyTrend;

export const LEAD_SOURCE_DISTRIBUTION: any[] = DEFAULT_LIVE_REPORTS.leadSources;

export const BRANCH_PERFORMANCE_DATA: any[] = [];

export const CAMPAIGN_PERFORMANCE_DATA: any[] = DEFAULT_LIVE_REPORTS.campaigns;

export const FOLLOWUP_USER_METRICS: any[] = DEFAULT_LIVE_REPORTS.telecallers;

export const COUNSELOR_PERFORMANCE_METRICS: any[] = DEFAULT_LIVE_REPORTS.counselors;

export const ADMISSION_FUNNEL_DATA: any[] = DEFAULT_LIVE_REPORTS.admissionFunnel;

export const STUDENT_DEMOGRAPHICS_DATA: any[] = [];

export const COURSE_DISTRIBUTION: any[] = DEFAULT_LIVE_REPORTS.courses;

export const RECENT_REPORTS_REGISTRY: ReportItem[] = [];
