"use client";

import React, { useState } from "react";
import {
  BI_WIDGETS_DATA,
  RECENT_REPORTS_REGISTRY,
  ReportItem,
  BIWidget,
} from "@/mock/reports-mock";
import {
  BarChart3,
  Filter,
  Plus,
  Clock,
  Share2,
  Printer,
  Download,
  FileSpreadsheet,
  FileCode,
  FileText,
  RotateCcw,
  Sparkles,
  Search,
  ChevronDown,
  Layers,
  Award,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useSystemBranches } from "@/lib/use-system-branches";
import { useCRMStore } from "@/store/use-crm-store";
import { hasActionPermission } from "@/lib/use-permissions";
import { resolveBranchName, matchBranchFilter } from "@/lib/branch-filter-utils";
import {
  fetchAllAcademicMasters,
  getStoredCourses,
  getStoredAcademicBatchObjects,
  CourseMaster,
  AcademicBatchMaster,
} from "@/lib/academic-masters-utils";

// Tab Imports
import { ExecutiveSummaryTab } from "./tabs/executive-summary-tab";
import { LeadReportsTab } from "./tabs/lead-reports-tab";
import { FollowupReportsTab } from "./tabs/followup-reports-tab";
import { CounselingReportsTab } from "./tabs/counseling-reports-tab";
import { AdmissionReportsTab } from "./tabs/admission-reports-tab";
import { FinanceReportsTab } from "./tabs/finance-reports-tab";
import { StudentReportsTab } from "./tabs/student-reports-tab";
import { UserPerformanceTab } from "./tabs/user-performance-tab";
import { BranchAnalyticsTab } from "./tabs/branch-analytics-tab";
import { CustomReportBuilder } from "./tabs/custom-report-builder";
import { ReportsTable } from "./reports-table";

// Dialog Imports
import { ScheduleReportModal } from "./dialogs/schedule-report-modal";
import { ShareReportModal } from "./dialogs/share-report-modal";

export type ReportTab =
  | "dashboard"
  | "leads"
  | "followups"
  | "counseling"
  | "admissions"
  | "finance"
  | "students"
  | "performance"
  | "branches"
  | "custom"
  | "scheduled";

interface ReportsViewProps {
  initialTab?: ReportTab;
}

export function ReportsView({ initialTab = "dashboard" }: ReportsViewProps) {
  const { branchNames } = useSystemBranches();
  const user = useCRMStore((state) => state.user);
  const activePanel = useCRMStore((state) => state.activePanel);
  const selectedBranchId = useCRMStore((state) => state.selectedBranchId);
  const userRole = (user?.roleTemplate || user?.designation || user?.role || "").toLowerCase();
  const isSuperAdmin = activePanel === "SUPER_ADMIN" || userRole.includes("super") || user?.email === "admin@vtech.com";
  const userBranchName = user?.branchName || user?.branch || "";
  const canExportExcel = hasActionPermission(user, "reports.export_excel");
  const canExportPdf = hasActionPermission(user, "reports.export_pdf");
  const canExportReports = canExportExcel || canExportPdf;

  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<ReportTab>(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get("tab");
      if (tabParam) return tabParam as ReportTab;
    }
    return initialTab;
  });
  const [reportsRegistry, setReportsRegistry] = useState<ReportItem[]>(RECENT_REPORTS_REGISTRY);

  const handleSelectTab = (tab: ReportTab) => {
    setActiveTab(tab);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", tab);
      window.history.pushState({}, "", url.toString());
    }
  };

  React.useEffect(() => {
    const handlePopState = () => {
      if (typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        const tabParam = params.get("tab");
        if (tabParam) setActiveTab(tabParam as ReportTab);
      }
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const [masterCourses, setMasterCourses] = useState<CourseMaster[]>(() => getStoredCourses());
  const [masterBatches, setMasterBatches] = useState<AcademicBatchMaster[]>(() => getStoredAcademicBatchObjects());

  React.useEffect(() => {
    const loadMasters = async () => {
      try {
        const data = await fetchAllAcademicMasters();
        if (data) {
          if (data.courses?.length) setMasterCourses(data.courses);
          if (data.batches?.length) setMasterBatches(data.batches);
        }
      } catch (err) {
        console.warn("Failed fetching masters in reports view:", err);
      }
    };
    loadMasters();

    const handleUpdate = () => {
      setMasterCourses(getStoredCourses());
      setMasterBatches(getStoredAcademicBatchObjects());
    };
    window.addEventListener("crm_masters_updated", handleUpdate);
    return () => window.removeEventListener("crm_masters_updated", handleUpdate);
  }, []);

  // Global Filters state
  const [showGlobalFilters, setShowGlobalFilters] = useState(false);
  const [filterBranch, setFilterBranch] = useState(() => (!isSuperAdmin && userBranchName ? resolveBranchName(userBranchName) : "All Branches"));

  React.useEffect(() => {
    if (!isSuperAdmin && userBranchName) {
      setFilterBranch(resolveBranchName(userBranchName) || "All Branches");
      return;
    }
    if (!selectedBranchId || selectedBranchId === "branch-all" || selectedBranchId === "All Branches") {
      setFilterBranch("All Branches");
    } else {
      setFilterBranch(resolveBranchName(selectedBranchId));
    }
  }, [isSuperAdmin, userBranchName, selectedBranchId]);
  const [filterAcademicYear, setFilterAcademicYear] = useState("AY 2026-2027");
  const [filterCourse, setFilterCourse] = useState("All Courses");
  const [filterBatch, setFilterBatch] = useState("All Batches");
  const [filterDateRange, setFilterDateRange] = useState("This Month");
  const [filterLeadSource, setFilterLeadSource] = useState("All Sources");
  const [filterCounselor, setFilterCounselor] = useState("All Counselors");
  const [filterTelecaller, setFilterTelecaller] = useState("All Telecallers");
  const [filterAdmissionExec, setFilterAdmissionExec] = useState("All Admission Execs");
  const [filterPaymentStatus, setFilterPaymentStatus] = useState("All Payment Statuses");
  const [filterStudentStatus, setFilterStudentStatus] = useState("All Student Statuses");

  // Modals state
  const [scheduleReportTarget, setScheduleReportTarget] = useState<ReportItem | null>(null);
  const [shareReportTarget, setShareReportTarget] = useState<ReportItem | null>(null);

  const activeFilterCount = [
    filterBranch !== "All Branches",
    filterAcademicYear !== "AY 2026-2027",
    filterCourse !== "All Courses",
    filterBatch !== "All Batches",
    filterDateRange !== "This Month",
    filterLeadSource !== "All Sources",
    filterCounselor !== "All Counselors",
    filterTelecaller !== "All Telecallers",
    filterAdmissionExec !== "All Admission Execs",
    filterPaymentStatus !== "All Payment Statuses",
    filterStudentStatus !== "All Student Statuses",
  ].filter(Boolean).length;

  const handleResetGlobalFilters = () => {
    setFilterBranch("All Branches");
    setFilterAcademicYear("AY 2026-2027");
    setFilterCourse("All Courses");
    setFilterBatch("All Batches");
    setFilterDateRange("This Month");
    setFilterLeadSource("All Sources");
    setFilterCounselor("All Counselors");
    setFilterTelecaller("All Telecallers");
    setFilterAdmissionExec("All Admission Execs");
    setFilterPaymentStatus("All Payment Statuses");
    setFilterStudentStatus("All Student Statuses");
    toast.info("Global filters reset to defaults");
  };

  const handleSaveCustomReport = (newReport: ReportItem) => {
    setReportsRegistry([newReport, ...reportsRegistry]);
    handleSelectTab("scheduled");
  };

  const handleDeleteCustomReport = (id: string) => {
    setReportsRegistry(reportsRegistry.filter((r) => r.id !== id));
    toast.success("Custom report deleted");
  };

  const handleSaveSchedule = (updatedReport: ReportItem) => {
    setReportsRegistry(
      reportsRegistry.map((r) => (r.id === updatedReport.id ? updatedReport : r))
    );
  };

  const handleGlobalExport = (format: "Excel" | "CSV" | "PDF") => {
    toast.success(`Exporting current report view as ${format}`, {
      description: "Generating structured data file..."
    });
  };

  if (!mounted) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto space-y-4 p-3 sm:p-4 pb-12 w-full max-w-full min-w-0 bg-[#F8FAFC]">
      {/* Top Hero Banner Header */}
      <div className="relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-indigo-500/20 p-6 lg:p-7 rounded-3xl shadow-xl shadow-indigo-950/20 min-w-0 w-full text-white">
        <div className="absolute -right-10 -bottom-10 h-48 w-48 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute right-1/3 -top-10 h-32 w-32 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 min-w-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="p-3 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg shadow-indigo-500/25 flex-shrink-0">
              <BarChart3 className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                  Reports & Analytics
                </h1>
                <span className="text-[10px] bg-indigo-500/20 text-blue-300 font-extrabold px-2.5 py-0.5 rounded-full border border-blue-400/30 uppercase tracking-wider backdrop-blur-md">
                  BI Suite v2.5
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1 truncate">
                Real-time executive health, custom query builder, automated delivery schedules, and branch benchmarking
              </p>
            </div>
          </div>
        </div>

        {/* Header Action Buttons */}
        <div className="relative z-10 flex flex-wrap items-center gap-2.5 flex-shrink-0">
          {/* Global Filter Toggle */}
          <button
            onClick={() => setShowGlobalFilters(!showGlobalFilters)}
            className={cn(
              "px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2 transition-all backdrop-blur-md border shadow-sm",
              showGlobalFilters || activeFilterCount > 0
                ? "bg-indigo-600 text-white border-blue-400 shadow-indigo-600/30 ring-2 ring-blue-400/40"
                : "bg-white/10 text-white border-white/15 hover:bg-white/20"
            )}
          >
            <Filter className="h-4 w-4" />
            <span>Global Filters</span>
            {activeFilterCount > 0 && (
              <span className="h-4.5 w-4.5 rounded-full bg-white text-indigo-600 font-black text-[10px] flex items-center justify-center shadow-sm">
                {activeFilterCount}
              </span>
            )}
          </button>

          {/* Custom Report Builder Launcher */}
          <button
            onClick={() => handleSelectTab("custom")}
            className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-bold text-xs flex items-center gap-2 transition-all shadow-lg shadow-violet-600/30 border border-violet-400/30 hover:scale-[1.02] active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" /> Build Custom Report
          </button>

          {/* Export Dropdown */}
          {canExportReports && (
            <div className="relative group/headexp">
              <button className="px-4 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white border border-white/15 text-xs font-bold flex items-center gap-2 transition-all backdrop-blur-md">
                <Download className="h-4 w-4 text-emerald-400" /> Export
                <ChevronDown className="h-3.5 w-3.5 text-slate-300" />
              </button>
              <div className="absolute right-0 top-full mt-2 hidden group-hover/headexp:flex flex-col bg-slate-900 border border-slate-700/60 rounded-2xl shadow-2xl z-30 py-2 min-w-[150px] text-left text-white backdrop-blur-xl">
                {canExportExcel && (
                  <>
                    <button
                      onClick={() => handleGlobalExport("Excel")}
                      className="px-4 py-2 text-xs font-semibold hover:bg-slate-800 flex items-center gap-2 text-slate-200 transition-colors"
                    >
                      <FileSpreadsheet className="h-4 w-4 text-emerald-400" /> Excel (.xlsx)
                    </button>
                    <button
                      onClick={() => handleGlobalExport("CSV")}
                      className="px-4 py-2 text-xs font-semibold hover:bg-slate-800 flex items-center gap-2 text-slate-200 transition-colors"
                    >
                      <FileCode className="h-4 w-4 text-blue-400" /> CSV Format
                    </button>
                  </>
                )}
                {canExportPdf && (
                  <button
                    onClick={() => handleGlobalExport("PDF")}
                    className="px-4 py-2 text-xs font-semibold hover:bg-slate-800 flex items-center gap-2 text-slate-200 transition-colors"
                  >
                    <FileText className="h-4 w-4 text-rose-400" /> PDF Document
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Expandable Global Filters Drawer */}
      {showGlobalFilters && (
        <div className="bg-card border border-blue-500/30 rounded-2xl p-5 shadow-lg space-y-4 animate-in fade-in slide-in-from-top-3 duration-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-indigo-500" />
              <h3 className="text-sm font-bold text-foreground">Global Filters Bar (Applies to all reports)</h3>
            </div>
            <button
              onClick={handleResetGlobalFilters}
              className="text-xs font-bold text-rose-500 hover:underline flex items-center gap-1"
            >
              <RotateCcw className="h-3 w-3" /> Reset Filters
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 text-xs">
            {/* Branch (Super Admin Only) */}
            {isSuperAdmin && (
              <div className="space-y-1">
                <label className="font-bold text-muted-foreground">Branch</label>
                <select
                  value={filterBranch}
                  onChange={(e) => setFilterBranch(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-xl border border-input bg-background text-foreground font-semibold focus:outline-none"
                >
                  <option value="All Branches">All Branches</option>
                  {branchNames.map((bName) => (
                    <option key={bName} value={bName}>
                      {bName}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Academic Year */}
            <div className="space-y-1">
              <label className="font-bold text-muted-foreground">Academic Year</label>
              <select
                value={filterAcademicYear}
                onChange={(e) => setFilterAcademicYear(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-xl border border-input bg-background text-foreground font-semibold focus:outline-none"
              >
                <option value="AY 2026-2027">AY 2026-2027</option>
                <option value="AY 2025-2026">AY 2025-2026</option>
                <option value="AY 2024-2025">AY 2024-2025</option>
              </select>
            </div>

            {/* Course */}
            <div className="space-y-1">
              <label className="font-bold text-muted-foreground">Course</label>
              <select
                value={filterCourse}
                onChange={(e) => setFilterCourse(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-xl border border-input bg-background text-foreground font-semibold focus:outline-none"
              >
                <option value="All Courses">All Courses</option>
                {masterCourses.map((c) => (
                  <option key={c.id || c.name} value={c.name}>
                    {c.name} {c.courseCode ? `(${c.courseCode})` : ""}
                  </option>
                ))}
              </select>
            </div>

            {/* Batch */}
            <div className="space-y-1">
              <label className="font-bold text-muted-foreground">Batch</label>
              <select
                value={filterBatch}
                onChange={(e) => setFilterBatch(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-xl border border-input bg-background text-foreground font-semibold focus:outline-none"
              >
                <option value="All Batches">All Batches</option>
                {masterBatches.map((b) => (
                  <option key={b.id || b.batchName} value={b.batchName}>
                    {b.batchName}
                  </option>
                ))}
              </select>
            </div>

            {/* Date Range */}
            <div className="space-y-1">
              <label className="font-bold text-muted-foreground">Date Range</label>
              <select
                value={filterDateRange}
                onChange={(e) => setFilterDateRange(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-xl border border-input bg-background text-foreground font-semibold focus:outline-none"
              >
                <option value="Today">Today</option>
                <option value="Yesterday">Yesterday</option>
                <option value="Last 7 Days">Last 7 Days</option>
                <option value="This Month">This Month</option>
                <option value="Last Month">Last Month</option>
                <option value="This Year">This Year</option>
              </select>
            </div>

            {/* Lead Source */}
            <div className="space-y-1">
              <label className="font-bold text-muted-foreground">Lead Source</label>
              <select
                value={filterLeadSource}
                onChange={(e) => setFilterLeadSource(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-xl border border-input bg-background text-foreground font-semibold focus:outline-none"
              >
                <option value="All Sources">All Sources</option>
                <option value="Facebook Ads">Facebook Ads</option>
                <option value="Google Search">Google Search</option>
                <option value="Walk-in Direct">Walk-in Direct</option>
                <option value="Student Referrals">Student Referrals</option>
              </select>
            </div>

            {/* Counselor */}
            <div className="space-y-1">
              <label className="font-bold text-muted-foreground">Counselor</label>
              <select
                value={filterCounselor}
                onChange={(e) => setFilterCounselor(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-xl border border-input bg-background text-foreground font-semibold focus:outline-none"
              >
                <option value="All Counselors">All Counselors</option>
                <option value="Ananya Sharma">Ananya Sharma</option>
                <option value="Vikram Malhotra">Vikram Malhotra</option>
                <option value="Deepika Singh">Deepika Singh</option>
              </select>
            </div>

            {/* Telecaller */}
            <div className="space-y-1">
              <label className="font-bold text-muted-foreground">Telecaller</label>
              <select
                value={filterTelecaller}
                onChange={(e) => setFilterTelecaller(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-xl border border-input bg-background text-foreground font-semibold focus:outline-none"
              >
                <option value="All Telecallers">All Telecallers</option>
                <option value="Rahul Verma">Rahul Verma</option>
                <option value="Priya Nair">Priya Nair</option>
                <option value="Karan Patel">Karan Patel</option>
              </select>
            </div>

            {/* Admission Exec */}
            <div className="space-y-1">
              <label className="font-bold text-muted-foreground">Admission Executive</label>
              <select
                value={filterAdmissionExec}
                onChange={(e) => setFilterAdmissionExec(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-xl border border-input bg-background text-foreground font-semibold focus:outline-none"
              >
                <option value="All Admission Execs">All Admission Execs</option>
                <option value="Suresh Kumar">Suresh Kumar</option>
                <option value="Meenakshi S.">Meenakshi S.</option>
              </select>
            </div>

            {/* Payment Status */}
            <div className="space-y-1">
              <label className="font-bold text-muted-foreground">Payment Status</label>
              <select
                value={filterPaymentStatus}
                onChange={(e) => setFilterPaymentStatus(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-xl border border-input bg-background text-foreground font-semibold focus:outline-none"
              >
                <option value="All Payment Statuses">All Payment Statuses</option>
                <option value="Fully Paid">Fully Paid</option>
                <option value="Partial / Pending">Partial / Pending</option>
                <option value="Overdue">Overdue</option>
              </select>
            </div>

            {/* Student Status */}
            <div className="space-y-1">
              <label className="font-bold text-muted-foreground">Student Status</label>
              <select
                value={filterStudentStatus}
                onChange={(e) => setFilterStudentStatus(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-xl border border-input bg-background text-foreground font-semibold focus:outline-none"
              >
                <option value="All Student Statuses">All Student Statuses</option>
                <option value="Active">Active</option>
                <option value="Graduated">Graduated</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Main Tab Navigation Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 pt-1 border-b border-border/80 scrollbar-thin w-full max-w-full min-w-0">
        {[
          { id: "dashboard", label: "Executive Dashboard" },
          { id: "leads", label: "Lead Reports" },
          { id: "followups", label: "Follow-up Reports" },
          { id: "counseling", label: "Counseling Reports" },
          { id: "admissions", label: "Admission Reports" },
          { id: "finance", label: "Finance Reports" },
          { id: "students", label: "Student Reports" },
          { id: "performance", label: "User Performance" },
          { id: "branches", label: "Branch Analytics" },
          { id: "custom", label: "Custom Builder" },
          { id: "scheduled", label: "Saved & Scheduled" },
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => handleSelectTab(tab.id as ReportTab)}
              className={cn(
                "px-4 py-2 rounded-2xl text-xs font-bold whitespace-nowrap transition-all duration-200 outline-none border flex items-center gap-1.5",
                isActive
                  ? "bg-[#635BDB] text-white border-[#635BDB] shadow-xs"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-slate-900"
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content Dispatcher */}
      <div>
        {activeTab === "dashboard" && <ExecutiveSummaryTab />}
        {activeTab === "leads" && <LeadReportsTab />}
        {activeTab === "followups" && <FollowupReportsTab />}
        {activeTab === "counseling" && <CounselingReportsTab />}
        {activeTab === "admissions" && <AdmissionReportsTab />}
        {activeTab === "finance" && <FinanceReportsTab />}
        {activeTab === "students" && <StudentReportsTab />}
        {activeTab === "performance" && <UserPerformanceTab />}
        {activeTab === "branches" && <BranchAnalyticsTab />}
        {activeTab === "custom" && (
          <CustomReportBuilder onSaveReport={handleSaveCustomReport} />
        )}
        {activeTab === "scheduled" && (
          <ReportsTable
            reports={reportsRegistry}
            onDeleteReport={handleDeleteCustomReport}
            onOpenSchedule={setScheduleReportTarget}
            onOpenShare={setShareReportTarget}
          />
        )}
      </div>

      {/* Always render Reports Registry Table below main tabs (except when viewing Saved & Scheduled tab to avoid duplicate) */}
      {activeTab !== "scheduled" && (
        <div className="pt-6 border-t border-border">
          <ReportsTable
            reports={reportsRegistry}
            onDeleteReport={handleDeleteCustomReport}
            onOpenSchedule={setScheduleReportTarget}
            onOpenShare={setShareReportTarget}
          />
        </div>
      )}

      {/* Modals */}
      {scheduleReportTarget && (
        <ScheduleReportModal
          report={scheduleReportTarget}
          onClose={() => setScheduleReportTarget(null)}
          onSaveSchedule={handleSaveSchedule}
        />
      )}

      {shareReportTarget && (
        <ShareReportModal
          report={shareReportTarget}
          onClose={() => setShareReportTarget(null)}
        />
      )}
    </div>
  );
}
