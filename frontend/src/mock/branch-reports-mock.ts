import { DEFAULT_LIVE_REPORTS } from "@/lib/reports-live-data";

export interface BranchKPICard {
  title: string;
  value: string;
  change: string;
  isPositive: boolean;
  period: string;
  iconName: string;
}

export const BRANCH_INFO = DEFAULT_LIVE_REPORTS.branchInfo;

export const BRANCH_KPIS: BranchKPICard[] = DEFAULT_LIVE_REPORTS.kpis;

export const BRANCH_MONTHLY_TREND: any[] = DEFAULT_LIVE_REPORTS.monthlyTrend;

export const BRANCH_LEAD_SOURCES: any[] = DEFAULT_LIVE_REPORTS.leadSources;

export const BRANCH_CAMPAIGNS: any[] = DEFAULT_LIVE_REPORTS.campaigns;

export const BRANCH_TELECALLERS: any[] = DEFAULT_LIVE_REPORTS.telecallers;

export const BRANCH_COUNSELORS: any[] = DEFAULT_LIVE_REPORTS.counselors;

export const BRANCH_ADMISSION_FUNNEL: any[] = DEFAULT_LIVE_REPORTS.admissionFunnel;

export const BRANCH_COURSES: any[] = DEFAULT_LIVE_REPORTS.courses;
