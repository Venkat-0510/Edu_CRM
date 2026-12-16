"use client";

import React, { useState, useEffect } from "react";
import { BRANCH_INFO, BRANCH_KPIS } from "@/mock/branch-reports-mock";
import { RECENT_REPORTS_REGISTRY, ReportItem } from "@/mock/reports-mock";
import { BranchSummaryTab } from "./tabs/branch-summary-tab";
import { BranchLeadReportsTab } from "./tabs/branch-lead-reports-tab";
import { BranchFollowupReportsTab } from "./tabs/branch-followup-reports-tab";
import { BranchCounselingReportsTab } from "./tabs/branch-counseling-reports-tab";
import { BranchAdmissionReportsTab } from "./tabs/branch-admission-reports-tab";
import { BranchFinanceReportsTab } from "./tabs/branch-finance-reports-tab";
import { BranchStudentReportsTab } from "./tabs/branch-student-reports-tab";
import { BranchStaffPerformanceTab } from "./tabs/branch-staff-performance-tab";
import { BranchCustomBuilderTab } from "./tabs/branch-custom-builder-tab";
import { ReportsTable } from "@/modules/reports/components/reports-table";
import { ScheduleReportModal } from "@/modules/reports/components/dialogs/schedule-report-modal";
import { ShareReportModal } from "@/modules/reports/components/dialogs/share-report-modal";
import {
  BarChart3,
  Building2,
  Filter,
  Download,
  Plus,
  ChevronDown,
  FileSpreadsheet,
  FileCode,
  FileText,
  Calendar,
  Sparkles,
  Award,
  RefreshCw,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  fetchAllAcademicMasters,
  getStoredCourses,
  CourseMaster,
} from "@/lib/academic-masters-utils";
import {
  fetchLiveReportsData,
  LiveBranchReportsData,
  DEFAULT_LIVE_REPORTS,
} from "@/lib/reports-live-data";

export type BranchReportTab =
  | "dashboard"
  | "leads"
  | "followups"
  | "counseling"
  | "admissions"
  | "finance"
  | "students"
  | "performance"
  | "custom"
  | "scheduled";

export function BranchReportsView() {
  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<BranchReportTab>(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get("tab");
      if (tabParam) return tabParam as BranchReportTab;
    }
    return "dashboard";
  });

  const handleSelectTab = (tab: BranchReportTab) => {
    setActiveTab(tab);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", tab);
      window.history.pushState({}, "", url.toString());
    }
  };

  useEffect(() => {
    const handlePopState = () => {
      if (typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        const tabParam = params.get("tab");
        if (tabParam) setActiveTab(tabParam as BranchReportTab);
      }
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);
  const [showGlobalFilters, setShowGlobalFilters] = useState(true);
  const [masterCourses, setMasterCourses] = useState<CourseMaster[]>(() => getStoredCourses());
  const [reportsData, setReportsData] = useState<LiveBranchReportsData>(DEFAULT_LIVE_REPORTS);
  const [loadingData, setLoadingData] = useState(false);

  useEffect(() => {
    fetchAllAcademicMasters().then((data) => {
      if (data?.courses?.length) setMasterCourses(data.courses);
    });
  }, []);

  // Filters State
  const [filterAcademicYear, setFilterAcademicYear] = useState("2026-2027");
  const [filterCourse, setFilterCourse] = useState("All Courses");
  const [filterDateRange, setFilterDateRange] = useState("This Month");

  useEffect(() => {
    let isCancelled = false;
    setLoadingData(true);
    fetchLiveReportsData({
      course: filterCourse,
      academicYear: filterAcademicYear,
      dateRange: filterDateRange,
    }).then((data) => {
      if (!isCancelled) {
        setReportsData(data);
        setLoadingData(false);
      }
    });

    const handleSync = () => {
      fetchLiveReportsData({
        course: filterCourse,
        academicYear: filterAcademicYear,
        dateRange: filterDateRange,
      }).then((data) => {
        if (!isCancelled) setReportsData(data);
      });
    };

    window.addEventListener("leads_updated", handleSync);
    window.addEventListener("admissions_updated", handleSync);
    window.addEventListener("students_updated", handleSync);

    return () => {
      isCancelled = true;
      window.removeEventListener("leads_updated", handleSync);
      window.removeEventListener("admissions_updated", handleSync);
      window.removeEventListener("students_updated", handleSync);
    };
  }, [filterCourse, filterAcademicYear, filterDateRange]);

  // Modal states
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [selectedReportForAction, setSelectedReportForAction] = useState<ReportItem | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleGlobalExport = (format: "Excel" | "CSV" | "PDF") => {
    toast.success(`Exporting ${reportsData.branchInfo.name} data as ${format}`, {
      description: "Filtered data file download started."
    });
  };

  const handleOpenSchedule = (report: ReportItem) => {
    setSelectedReportForAction(report);
    setScheduleModalOpen(true);
  };

  const handleOpenShare = (report: ReportItem) => {
    setSelectedReportForAction(report);
    setShareModalOpen(true);
  };

  if (!mounted) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12 w-full max-w-full min-w-0 overflow-x-hidden">
      {/* Clean User-Friendly Hero Header */}
      <div className="bg-card border border-border/80 p-6 rounded-3xl shadow-sm min-w-0 w-full flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="p-3.5 rounded-2xl bg-indigo-600/10 text-indigo-600 dark:text-blue-400 border border-blue-500/20 flex-shrink-0">
            <Building2 className="h-7 w-7" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-black text-foreground tracking-tight truncate">
                {reportsData.branchInfo.name} Reports
              </h1>
              <span className="text-xs bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-extrabold px-3 py-0.5 rounded-full border border-emerald-500/20">
                {reportsData.branchInfo.code} Active
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5 truncate">
              Simplified analytics & insights for branch operations, admissions, and revenue
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
          <button
            onClick={() => setShowGlobalFilters(!showGlobalFilters)}
            className={cn(
              "px-3.5 py-2 rounded-2xl text-xs font-bold flex items-center gap-1.5 transition-all border",
              showGlobalFilters
                ? "bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-600/20"
                : "bg-background text-foreground border-input hover:bg-muted"
            )}
          >
            <Filter className="h-4 w-4 text-indigo-500" />
            <span>Filter Data</span>
          </button>

          <button
            onClick={() => handleSelectTab("custom")}
            className="px-3.5 py-2 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-md shadow-purple-600/20"
          >
            <Plus className="h-4 w-4" /> Custom Builder
          </button>

          <div className="relative group/headexp">
            <button className="px-3.5 py-2 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-md shadow-emerald-600/20">
              <Download className="h-4 w-4" /> Export
              <ChevronDown className="h-3.5 w-3.5 text-white/80" />
            </button>
            <div className="absolute right-0 top-full mt-2 hidden group-hover/headexp:flex flex-col bg-popover border border-border rounded-2xl shadow-xl z-30 py-1.5 min-w-[150px] text-left text-foreground">
              <button
                onClick={() => handleGlobalExport("Excel")}
                className="px-3.5 py-2 text-xs font-semibold hover:bg-muted flex items-center gap-2"
              >
                <FileSpreadsheet className="h-4 w-4 text-emerald-500" /> Excel (.xlsx)
              </button>
              <button
                onClick={() => handleGlobalExport("CSV")}
                className="px-3.5 py-2 text-xs font-semibold hover:bg-muted flex items-center gap-2"
              >
                <FileCode className="h-4 w-4 text-indigo-500" /> CSV Format
              </button>
              <button
                onClick={() => handleGlobalExport("PDF")}
                className="px-3.5 py-2 text-xs font-semibold hover:bg-muted flex items-center gap-2"
              >
                <FileText className="h-4 w-4 text-rose-500" /> PDF Document
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Global Filter Drawer */}
      {showGlobalFilters && (
        <div className="bg-card border border-blue-500/30 rounded-3xl p-5 shadow-lg space-y-4 animate-in fade-in slide-in-from-top-3 duration-200">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
              <Filter className="h-4 w-4 text-indigo-500" /> Quick Branch Filters
            </h3>
            <button
              onClick={() => {
                setFilterAcademicYear("2026-2027");
                setFilterCourse("All Courses");
                setFilterDateRange("This Month");
                toast.info("Branch filters reset");
              }}
              className="text-xs text-indigo-600 dark:text-blue-400 hover:underline font-bold flex items-center gap-1"
            >
              <RefreshCw className="h-3 w-3" /> Reset Filters
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="space-y-1">
              <label className="font-bold text-muted-foreground">Academic Year</label>
              <select
                value={filterAcademicYear}
                onChange={(e) => setFilterAcademicYear(e.target.value)}
                className="w-full px-3.5 py-2 rounded-2xl border border-input bg-background font-semibold"
              >
                <option value="2026-2027">2026 - 2027</option>
                <option value="2025-2026">2025 - 2026</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-bold text-muted-foreground">Course</label>
              <select
                value={filterCourse}
                onChange={(e) => setFilterCourse(e.target.value)}
                className="w-full px-3.5 py-2 rounded-2xl border border-input bg-background font-semibold"
              >
                <option value="All Courses">All Courses</option>
                {masterCourses.map((c) => (
                  <option key={c.id || c.name} value={c.name}>
                    {c.name} {c.courseCode ? `(${c.courseCode})` : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-bold text-muted-foreground">Date Range</label>
              <select
                value={filterDateRange}
                onChange={(e) => setFilterDateRange(e.target.value)}
                className="w-full px-3.5 py-2 rounded-2xl border border-input bg-background font-semibold"
              >
                <option value="Today">Today</option>
                <option value="This Week">This Week</option>
                <option value="This Month">This Month</option>
                <option value="This Quarter">This Quarter</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Intuitive Clean Category Pills Navigation */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1.5 scrollbar-thin w-full max-w-full min-w-0">
        {[
          { id: "dashboard", label: "📊 Overview", desc: "Key KPIs & Charts" },
          { id: "leads", label: "🎯 Leads", desc: "Marketing & Campaigns" },
          { id: "followups", label: "📞 Follow-ups", desc: "Telecaller Productivity" },
          { id: "counseling", label: "💬 Counseling", desc: "Counselor Conversion" },
          { id: "admissions", label: "🎓 Admissions", desc: "Funnel & Enrollment" },
          { id: "finance", label: "💳 Finance", desc: "Collections & Pending" },
          { id: "students", label: "👥 Students", desc: "Enrolled Roster" },
          { id: "performance", label: "⭐ Staff Scorecard", desc: "Team Performance" },
          { id: "custom", label: "🛠️ Custom Builder", desc: "Create Queries" },
          { id: "scheduled", label: "📁 Saved Reports", desc: "Downloads & Email" },
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => handleSelectTab(tab.id as BranchReportTab)}
              className={cn(
                "px-4 py-2.5 rounded-2xl text-xs font-bold whitespace-nowrap transition-all duration-200 outline-none border flex flex-col items-start gap-0.5 min-w-[130px]",
                isActive
                  ? "bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-600/20"
                  : "bg-card text-foreground border-border/80 hover:bg-muted"
              )}
            >
              <span>{tab.label}</span>
              <span className={cn("text-[10px] font-medium opacity-80", isActive ? "text-white/90" : "text-muted-foreground")}>
                {tab.desc}
              </span>
            </button>
          );
        })}
      </div>

      {/* Tab Content Switching */}
      <div className="space-y-6">
        {activeTab === "dashboard" && <BranchSummaryTab data={reportsData} />}
        {activeTab === "leads" && <BranchLeadReportsTab data={reportsData} />}
        {activeTab === "followups" && <BranchFollowupReportsTab data={reportsData} />}
        {activeTab === "counseling" && <BranchCounselingReportsTab data={reportsData} />}
        {activeTab === "admissions" && <BranchAdmissionReportsTab data={reportsData} />}
        {activeTab === "finance" && <BranchFinanceReportsTab data={reportsData} />}
        {activeTab === "students" && <BranchStudentReportsTab data={reportsData} />}
        {activeTab === "performance" && <BranchStaffPerformanceTab data={reportsData} />}
        {activeTab === "custom" && <BranchCustomBuilderTab data={reportsData} />}

        {activeTab === "scheduled" && (
          <ReportsTable
            reports={RECENT_REPORTS_REGISTRY}
            onOpenSchedule={handleOpenSchedule}
            onOpenShare={handleOpenShare}
          />
        )}
      </div>

      {/* Modals */}
      {selectedReportForAction && scheduleModalOpen && (
        <ScheduleReportModal
          onClose={() => {
            setScheduleModalOpen(false);
            setSelectedReportForAction(null);
          }}
          report={selectedReportForAction}
          onSaveSchedule={() => {
            setScheduleModalOpen(false);
            setSelectedReportForAction(null);
          }}
        />
      )}

      {selectedReportForAction && shareModalOpen && (
        <ShareReportModal
          onClose={() => {
            setShareModalOpen(false);
            setSelectedReportForAction(null);
          }}
          report={selectedReportForAction}
        />
      )}
    </div>
  );
}
