"use client";

import React, { useState, useEffect } from "react";
import {
  Calendar,
  Search,
  Filter,
  Download,
  Eye,
  Phone,
  MessageSquare,
  Mail,
  CheckCircle2,
  AlertCircle,
  Clock,
  UserCheck,
  TrendingUp,
  SlidersHorizontal,
  Building,
  Plus
} from "lucide-react";
import { FollowupRecord, FollowupStatus, FollowupType } from "@/mock/followup-mock";
import { fetchFollowupsApi, PersistedFollowupRecord } from "@/lib/crm-workflow-api";
import { FollowupWorkspace } from "./followup-workspace";
import { CompleteFollowupModal } from "./complete-followup-modal";
import { RescheduleModal } from "./reschedule-modal";
import { ScheduleFollowupModal } from "./schedule-followup-modal";
import { useCRMStore } from "@/store/use-crm-store";
import { useSystemBranches } from "@/lib/use-system-branches";
import { hasActionPermission } from "@/lib/use-permissions";
import { toast } from "sonner";
import { downloadCsv } from "@/lib/export-csv";
import {
  fetchAllAcademicMasters,
  getStoredCourses,
  CourseMaster,
} from "@/lib/academic-masters-utils";
import { resolveBranchName, matchBranchFilter } from "@/lib/branch-filter-utils";

interface FollowupsViewProps {
  onViewChange?: (view: string) => void;
}

export function FollowupsView({ onViewChange }: FollowupsViewProps) {
  const user = useCRMStore((state) => state.user);
  const activePanel = useCRMStore((state) => state.activePanel);
  const isBranchAdmin = activePanel === "BRANCH_ADMIN";
  const { branchNames } = useSystemBranches();
  const isSuperAdmin = activePanel === "SUPER_ADMIN" || Boolean((user?.designation || user?.roleTemplate || "").toLowerCase().includes("super"));
  const pathname = typeof window !== "undefined" ? window.location.pathname : "";
  const isCounselor =
    activePanel === "COUNSELOR" ||
    pathname.includes("/counsilor") ||
    pathname.includes("/counselor") ||
    Boolean((user?.designation || user?.roleTemplate || user?.role || "").toLowerCase().includes("counsel"));

  const isTelecaller =
    !isCounselor &&
    (activePanel === "TELECALLER" ||
      Boolean(
        (user?.designation || user?.roleTemplate || user?.role || "")
          .toLowerCase()
          .includes("telecaller")
      ) ||
      pathname.includes("/telecaller"));

  const [masterCourses, setMasterCourses] = useState<CourseMaster[]>(() => getStoredCourses());

  React.useEffect(() => {
    const loadMasters = async () => {
      try {
        const data = await fetchAllAcademicMasters();
        if (data && data.courses?.length) {
          setMasterCourses(data.courses);
        }
      } catch (err) {
        console.warn("Failed fetching masters in followups view:", err);
      }
    };
    loadMasters();

    const handleUpdate = () => {
      setMasterCourses(getStoredCourses());
    };
    window.addEventListener("crm_masters_updated", handleUpdate);
    return () => window.removeEventListener("crm_masters_updated", handleUpdate);
  }, []);

  const [followupsList, setFollowupsList] = useState<PersistedFollowupRecord[]>([]);

  const fetchAndSyncFollowups = React.useCallback(async () => {
    try {
      const records = await fetchFollowupsApi();
      setFollowupsList(records);
      setSelectedFollowupForWorkspace((prev) => {
        if (!prev) return null;
        const found = records.find(
          (f) => f.id === prev.id || f.followupId === prev.followupId || (prev.leadId && f.leadId === prev.leadId)
        );
        return found || prev;
      });
    } catch (err) {
      console.warn("[FollowupsView] Failed to fetch persisted follow-ups:", err);
    }
  }, []);

  React.useEffect(() => {
    fetchAndSyncFollowups();
    const handleSync = () => {
      void fetchAndSyncFollowups();
    };
    window.addEventListener("followups_updated", handleSync);
    window.addEventListener("leads_updated", handleSync);
    window.addEventListener("counseling_updated", handleSync);
    window.addEventListener("focus", handleSync);
    const poll = setInterval(handleSync, 10000);
    return () => {
      window.removeEventListener("followups_updated", handleSync);
      window.removeEventListener("leads_updated", handleSync);
      window.removeEventListener("counseling_updated", handleSync);
      window.removeEventListener("focus", handleSync);
      clearInterval(poll);
    };
  }, [fetchAndSyncFollowups]);

  const [selectedStatusTab, setSelectedStatusTab] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");

  const selectedBranchId = useCRMStore((state) => state.selectedBranchId);
  const organizations = useCRMStore((state) => state.organizations);

  // Filters State
  const userBranchResolved = user?.branchName || user?.branch || user?.branchId || "";
  const defaultBranchFilter = isBranchAdmin ? (userBranchResolved || "All Branches") : "All Branches";
  const [branchFilter, setBranchFilter] = useState<string>(defaultBranchFilter);

  React.useEffect(() => {
    if (isBranchAdmin) {
      const bName = user?.branchName || user?.branch || user?.branchId || "";
      setBranchFilter(resolveBranchName(bName) || "All Branches");
      return;
    }
    if (!selectedBranchId || selectedBranchId === "branch-all" || selectedBranchId === "All Branches") {
      setBranchFilter("All Branches");
    } else {
      setBranchFilter(resolveBranchName(selectedBranchId));
    }
  }, [selectedBranchId, isBranchAdmin, user]);
  const [typeFilter, setTypeFilter] = useState<string>("All Types");
  const [assignedUserFilter, setAssignedUserFilter] = useState<string>("All Users");
  const [courseFilter, setCourseFilter] = useState<string>("All Courses");
  const [priorityFilter, setPriorityFilter] = useState<string>("All Priorities");
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  const availableAssignedUsers = React.useMemo(() => {
    const set = new Set<string>();
    followupsList.forEach((f) => {
      if (f.assignedUser && f.assignedUser !== "Unassigned") set.add(f.assignedUser);
    });
    return Array.from(set);
  }, [followupsList]);

  // Selection states for Workspace & Modals
  const [selectedFollowupForWorkspace, setSelectedFollowupForWorkspace] = useState<FollowupRecord | null>(null);
  const [completeFollowupTarget, setCompleteFollowupTarget] = useState<FollowupRecord | null>(null);
  const [onBackFromCompleteModal, setOnBackFromCompleteModal] = useState<(() => void) | null>(null);
  const [rescheduleFollowupTarget, setRescheduleFollowupTarget] = useState<FollowupRecord | null>(null);
  const [showScheduleFollowupModal, setShowScheduleFollowupModal] = useState<boolean>(false);

  const fallbackLeadOptions = React.useMemo(() => {
    const seen = new Map<string, { id: string; leadId?: string; studentName: string; mobile?: string }>();
    followupsList.forEach((f) => {
      const key = f.leadUuid || f.leadId;
      if (key && !seen.has(key)) {
        seen.set(key, {
          id: key,
          leadId: f.leadId,
          studentName: f.studentName,
          mobile: f.mobile,
        });
      }
    });
    return Array.from(seen.values());
  }, [followupsList]);

  // Branch Filter helper
  const matchBranch = (b1?: string, b2?: string, itemBranchId?: string) => {
    return matchBranchFilter(b1, b2, itemBranchId);
  };

  // 1. Scoped Follow-ups (Filtered by Role / Panel, Branch, Type, User, Course, Priority & Search Query)
  const scopedFollowups = followupsList.filter((flp) => {
    // Role-Based Counselor / Telecaller Filtering
    if (activePanel === "COUNSELOR" || activePanel === "TELECALLER" || isTelecaller || isCounselor) {
      const currentUser = useCRMStore.getState().user;
      if (currentUser) {
        const matchesById = Boolean(currentUser.id && flp.assignedUserId === currentUser.id);
        const uName = (currentUser.name || `${currentUser.firstName || ''} ${currentUser.lastName || ''}`).trim().toLowerCase();
        const uEmail = (currentUser.email || '').toLowerCase().trim();
        const assignedUser = (flp.assignedUser || flp.counselor || '').toLowerCase().trim();
        const counselorField = (flp.counselor || '').toLowerCase().trim();

        const matchesByText = Boolean(
          assignedUser && assignedUser !== "unassigned" && assignedUser !== "-" && (
            (uName && (assignedUser.includes(uName) || uName.includes(assignedUser) || counselorField.includes(uName) || uName.includes(counselorField))) ||
            (uEmail && (assignedUser.includes(uEmail) || assignedUser.includes(uEmail.split('@')[0])))
          )
        );

        if (!matchesById && !matchesByText) return false;
      }
    }

    if (!matchBranch(flp.branch, branchFilter, flp.branchId)) return false;
    if (typeFilter !== "All Types" && flp.type !== typeFilter) return false;
    if (assignedUserFilter !== "All Users" && flp.assignedUser !== assignedUserFilter) return false;
    if (courseFilter !== "All Courses" && flp.course !== courseFilter) return false;
    if (priorityFilter !== "All Priorities" && flp.priority !== priorityFilter) return false;

    const query = searchQuery.toLowerCase().trim();
    if (query) {
      const matchesSearch =
        flp.studentName.toLowerCase().includes(query) ||
        flp.leadId.toLowerCase().includes(query) ||
        flp.followupId.toLowerCase().includes(query) ||
        flp.mobile.includes(query) ||
        (flp.admissionNo && flp.admissionNo.toLowerCase().includes(query));

      if (!matchesSearch) return false;
    }

    return true;
  });

  // 2. Dynamic Status Tab Counts calculated on Scoped Data
  const tabCounts = {
    "Today's": scopedFollowups.filter((f) => f.status === "Today's").length,
    Upcoming: scopedFollowups.filter((f) => f.status === "Upcoming").length,
    Overdue: scopedFollowups.filter((f) => f.status === "Overdue").length,
    Completed: scopedFollowups.filter((f) => f.status === "Completed").length,
    Missed: scopedFollowups.filter((f) => f.status === "Missed").length,
    All: scopedFollowups.length,
  };

  // 3. Filtered Follow-ups List for Table (Filtered by Status Tab)
  const filteredFollowups = scopedFollowups.filter((flp) => {
    if (selectedStatusTab !== "All" && flp.status !== selectedStatusTab) {
      if (selectedStatusTab === "Today's" && flp.status !== "Today's") return false;
      if (selectedStatusTab === "Upcoming" && flp.status !== "Upcoming") return false;
      if (selectedStatusTab === "Overdue" && flp.status !== "Overdue") return false;
      if (selectedStatusTab === "Completed" && flp.status !== "Completed") return false;
      if (selectedStatusTab === "Missed" && flp.status !== "Missed") return false;
    }
    return true;
  });

  const handleUpdateFollowup = (updated: FollowupRecord) => {
    setFollowupsList((prev) =>
      prev.map((item) =>
        item.id === updated.id || item.followupId === updated.followupId
          ? { ...item, ...updated }
          : item
      )
    );
    if (selectedFollowupForWorkspace?.id === updated.id || selectedFollowupForWorkspace?.followupId === updated.followupId) {
      setSelectedFollowupForWorkspace((prev) => (prev ? { ...prev, ...updated } : updated));
    }

    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("followups_updated"));
      window.dispatchEvent(new Event("leads_updated"));
    }
    void fetchAndSyncFollowups();
  };

  // Synchronize URL search params with Follow-up Workspace
  const handleOpenFollowupWorkspace = (flp: FollowupRecord) => {
    setSelectedFollowupForWorkspace(flp);
    if (typeof window !== "undefined") {
      const targetParam = flp.followupId || flp.id || flp.leadId;
      const url = new URL(window.location.href);
      url.searchParams.set("id", targetParam);
      window.history.pushState({ followupId: targetParam }, "", url.toString());
    }
  };

  const handleCloseFollowupWorkspace = () => {
    setSelectedFollowupForWorkspace(null);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.delete("id");
      url.searchParams.delete("followupId");
      window.history.pushState({}, "", url.pathname);
    }
  };

  // Restore followup workspace from URL search params on mount / page refresh
  useEffect(() => {
    if (typeof window === "undefined" || followupsList.length === 0) return;
    const searchParams = new URLSearchParams(window.location.search);
    const targetId = searchParams.get("id") || searchParams.get("followupId");
    if (targetId && !selectedFollowupForWorkspace) {
      const match = followupsList.find(
        (f) =>
          f.id === targetId ||
          f.followupId?.toLowerCase() === targetId.toLowerCase() ||
          f.leadId?.toLowerCase() === targetId.toLowerCase() ||
          f.mobile === targetId
      );
      if (match) {
        setSelectedFollowupForWorkspace(match);
      }
    }
  }, [followupsList, selectedFollowupForWorkspace]);

  // Handle browser Back/Forward navigation (popstate)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const handlePopState = () => {
      const searchParams = new URLSearchParams(window.location.search);
      const targetId = searchParams.get("id") || searchParams.get("followupId");
      if (!targetId) {
        setSelectedFollowupForWorkspace(null);
      } else if (followupsList.length > 0) {
        const match = followupsList.find(
          (f) =>
            f.id === targetId ||
            f.followupId?.toLowerCase() === targetId.toLowerCase() ||
            f.leadId?.toLowerCase() === targetId.toLowerCase() ||
            f.mobile === targetId
        );
        setSelectedFollowupForWorkspace(match || null);
      }
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [followupsList]);

  // If a row is clicked, render the 6-Tab Follow-up Workspace!
  if (selectedFollowupForWorkspace) {
    return (
      <>
        <FollowupWorkspace
          followup={selectedFollowupForWorkspace}
          onBack={handleCloseFollowupWorkspace}
          onComplete={(flp, onBackToPrev) => {
            handleUpdateFollowup(flp);
            setCompleteFollowupTarget(flp);
            setOnBackFromCompleteModal(() => onBackToPrev || null);
          }}
          onReschedule={(flp) => setRescheduleFollowupTarget(flp)}
          onUpdateFollowup={handleUpdateFollowup}
        />

        {/* Complete Followup Modal */}
        {completeFollowupTarget && (
          <CompleteFollowupModal
            followup={completeFollowupTarget}
            onClose={() => {
              setCompleteFollowupTarget(null);
              setOnBackFromCompleteModal(null);
            }}
            onSuccess={(updated) => handleUpdateFollowup(updated)}
            onBack={() => {
              setCompleteFollowupTarget(null);
              if (onBackFromCompleteModal) {
                onBackFromCompleteModal();
                setOnBackFromCompleteModal(null);
              }
            }}
          />
        )}

        {/* Reschedule Modal */}
        {rescheduleFollowupTarget && (
          <RescheduleModal
            followup={rescheduleFollowupTarget}
            onClose={() => setRescheduleFollowupTarget(null)}
            onSuccess={(updated) => handleUpdateFollowup(updated)}
          />
        )}
      </>
    );
  }

  return (
    <div className="h-full max-h-full flex flex-col space-y-3 p-3 sm:p-4 w-full max-w-full min-w-0 overflow-hidden bg-[#F8FAFC]">
      {/* Top Header */}
      <div className="shrink-0 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-[#111827] tracking-tight">Scheduled Follow-ups</h1>
          <p className="text-xs text-[#64748B] font-medium mt-0.5">
            Manage scheduled calls, WhatsApp follow-ups, meetings, and call outcome logs
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Branch Filter Selector (Super Admin Only) */}
          {isSuperAdmin && (
            <select
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 cursor-pointer focus:outline-none"
            >
              <option value="All Branches">All Branches</option>
              {branchNames.map((bName) => (
                <option key={bName} value={bName}>
                  {bName}
                </option>
              ))}
            </select>
          )}

          {hasActionPermission(user, "followups.create") && (
            <button
              type="button"
              onClick={() => setShowScheduleFollowupModal(true)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#635BDB] hover:bg-[#5148C7] text-white text-xs font-bold shadow-sm shadow-[#635BDB]/20 transition-all cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Schedule Follow-up</span>
            </button>
          )}

          <button
            onClick={() => {
              if (filteredFollowups.length === 0) {
                toast.info("No follow-ups to export");
                return;
              }
              downloadCsv(
                `followups_schedule_${new Date().toISOString().split("T")[0]}.csv`,
                ["Lead Name", "Mobile", "Course", "Type", "Scheduled Date", "Scheduled Time", "Priority", "Status", "Assigned To", "Branch", "Notes"],
                filteredFollowups.map((f: any) => [
                  f.leadName || f.studentName,
                  f.mobile || f.phone,
                  f.course,
                  f.type || f.followupType,
                  f.scheduledDate || f.dueDate,
                  f.scheduledTime || f.dueTime,
                  f.priority,
                  f.status,
                  f.assignedTo || f.counselorName,
                  f.branch,
                  f.notes || f.remarks,
                ])
              );
              toast.success(`Exported ${filteredFollowups.length} follow-up(s) to CSV`);
            }}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <Download className="h-4 w-4 text-slate-500" />
            <span>Export Schedule</span>
          </button>
        </div>
      </div>

      {/* 6 Dashboard KPI Cards */}
      {(() => {
        const todaysCount = scopedFollowups.filter((f) => f.status === "Today's").length;
        const completedCount = scopedFollowups.filter((f) => f.status === "Completed").length;
        const overdueCount = scopedFollowups.filter((f) => f.status === "Overdue").length;
        const upcomingCount = scopedFollowups.filter((f) => f.status === "Upcoming").length;
        const total = scopedFollowups.length;
        const completionRateVal = total > 0 ? `${((completedCount / total) * 100).toFixed(1)}%` : "0%";

        const cards = [
          { title: "Today's Follow-ups", val: todaysCount.toString(), sub: "Scheduled today", icon: Calendar, color: "text-[#635BDB]", bg: "bg-[#F0EFFF]" },
          { title: "Completed Today", val: completedCount.toString(), sub: "Outcomes logged", icon: CheckCircle2, color: "text-emerald-600", bg: "bg-emerald-50" },
          { title: "Pending Today", val: todaysCount.toString(), sub: "Remaining calls", icon: Clock, color: "text-amber-600", bg: "bg-amber-50" },
          { title: "Overdue", val: overdueCount.toString(), sub: "Requires immediate call", icon: AlertCircle, color: "text-rose-600", bg: "bg-rose-50" },
          { title: "Upcoming", val: upcomingCount.toString(), sub: "Scheduled future", icon: UserCheck, color: "text-[#635BDB]", bg: "bg-[#F0EFFF]" },
          { title: "Completion Rate", val: completionRateVal, sub: "On-time execution", icon: TrendingUp, color: "text-emerald-600", bg: "bg-emerald-50" },
        ];

        return (
          <div className="shrink-0 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-2.5">
            {cards.map((card, i) => {
              const Icon = card.icon;
              return (
                <div key={i} className="bg-white rounded-xl px-3.5 py-3 border border-slate-200 shadow-xs hover:border-[#635BDB]/40 transition-colors flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[11px] font-semibold text-[#64748B] truncate">{card.title}</span>
                    <div className={`h-6.5 w-6.5 rounded-lg ${card.bg} ${card.color} flex items-center justify-center shrink-0`}>
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                  </div>
                  <div>
                    <p className="text-xl sm:text-2xl font-bold text-[#111827] tracking-tight leading-none mb-1">{card.val}</p>
                    <span className="text-[10px] text-[#64748B] font-medium truncate block">{card.sub}</span>
                  </div>
                </div>
              );
            })}
          </div>
        );
      })()}

      {/* 6 Status Count Tabs */}
      <div className="shrink-0 flex items-center gap-1.5 bg-white p-1.5 sm:p-2 rounded-2xl border border-slate-200 overflow-x-auto shadow-xs">
        {["All", "Today's", "Upcoming", "Overdue", "Completed", "Missed"].map((tab) => {
          const count = (tabCounts as any)[tab] || 0;
          const isActive = selectedStatusTab === tab;
          return (
            <button
              key={tab}
              onClick={() => setSelectedStatusTab(tab)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                isActive
                  ? "bg-[#635BDB] text-white shadow-sm shadow-[#635BDB]/20"
                  : "text-[#64748B] hover:bg-slate-100 hover:text-[#111827]"
              }`}
            >
              <span>{tab}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                  isActive ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search + Basic & Advanced Filters */}
      <div className="shrink-0 bg-white p-3 sm:p-3.5 rounded-2xl border border-slate-200 shadow-xs space-y-2.5">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* Search Bar */}
          <div className="relative w-full sm:max-w-md">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Student Name, Lead ID, Mobile, Admission No..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-xs text-[#111827] placeholder:text-[#64748B] focus:bg-white focus:border-[#635BDB] focus:ring-1 focus:ring-[#635BDB] focus:outline-none transition-all"
            />
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          </div>

          {/* Filter Controls */}
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none"
            >
              <option value="All Types">All Types</option>
              <option value="Phone Call">Phone Call</option>
              <option value="WhatsApp Follow-up">WhatsApp Follow-up</option>
              <option value="Email Follow-up">Email Follow-up</option>
              <option value="Meeting">Meeting</option>
            </select>

            <select
              value={assignedUserFilter}
              onChange={(e) => setAssignedUserFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none"
            >
              <option value="All Users">All Executive Users</option>
              {availableAssignedUsers.map((uName) => (
                <option key={uName} value={uName}>
                  {uName}
                </option>
              ))}
            </select>

            <button
              onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                showAdvancedFilters ? "bg-[#F0EFFF] border-[#E8E6FF] text-[#635BDB]" : "bg-slate-50 border-slate-200 text-slate-700"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Advanced</span>
            </button>
          </div>
        </div>

        {/* Advanced Filters Panel */}
        {showAdvancedFilters && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-100 animate-in fade-in duration-200">
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Course</label>
              <select
                value={courseFilter}
                onChange={(e) => setCourseFilter(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs font-semibold text-slate-700"
              >
                <option value="All Courses">All Courses</option>
                {masterCourses.map((c) => (
                  <option key={c.id || c.name} value={c.name}>
                    {c.name} {c.courseCode ? `(${c.courseCode})` : ""}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Priority</label>
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs font-semibold text-slate-700"
              >
                <option value="All Priorities">All Priorities</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>

            <div className="flex items-end">
              <button
                onClick={() => {
                  setTypeFilter("All Types");
                  setAssignedUserFilter("All Users");
                  setCourseFilter("All Courses");
                  setPriorityFilter("All Priorities");
                }}
                className="w-full py-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-bold hover:bg-rose-100 transition-colors"
              >
                Reset Filters
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Follow-up Table */}
      <div className="flex-1 min-h-0 bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs flex flex-col">
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-auto min-w-0">
          <table className="w-full text-left text-xs min-w-[950px]">
            <thead className="sticky top-0 z-10 bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-200 shadow-xs">
              <tr>
                <th className="p-4">Follow-up ID</th>
                <th className="p-4">Student Name</th>
                <th className="p-4">Mobile</th>
                <th className="p-4">Lead ID</th>
                <th className="p-4">Course</th>
                <th className="p-4">Assigned User</th>
                <th className="p-4">Date & Time</th>
                <th className="p-4">Type</th>
                <th className="p-4">Priority</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredFollowups.map((flp, idx) => (
                <tr
                  key={`${flp.id || 'flp'}-${idx}`}
                  onClick={() => handleOpenFollowupWorkspace(flp)}
                  className="hover:bg-[#F8FAFC] cursor-pointer transition-colors group"
                >
                  <td className="p-4 font-mono font-bold text-[#635BDB] group-hover:underline">
                    {flp.followupId}
                  </td>
                  <td className="p-4 font-bold text-slate-800">{flp.studentName}</td>
                  <td className="p-4 font-mono text-slate-600">{flp.mobile}</td>
                  <td className="p-4 font-mono text-slate-500">{flp.leadId}</td>
                  <td className="p-4 font-medium text-slate-700">{flp.course}</td>
                  <td className="p-4 text-slate-800 font-bold">{flp.assignedUser}</td>
                  <td className="p-4 text-slate-600 font-medium">
                    {flp.followupDate} at {flp.followupTime}
                  </td>
                  <td className="p-4 font-bold text-slate-800">{flp.type}</td>
                  <td className="p-4">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        flp.priority === "High"
                          ? "bg-rose-100 text-rose-800"
                          : flp.priority === "Medium"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {flp.priority}
                    </span>
                  </td>
                  <td className="p-4">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                        flp.status === "Completed"
                          ? "bg-emerald-50 text-emerald-800 border-emerald-200/80"
                          : flp.status === "Overdue"
                          ? "bg-rose-50 text-rose-800 border-rose-200/80"
                          : "bg-amber-50 text-amber-800 border-amber-200/80"
                      }`}
                    >
                      {flp.status}
                    </span>
                  </td>
                  <td className="p-4 text-right" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => handleOpenFollowupWorkspace(flp)}
                        className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-slate-100 rounded-lg"
                        title="View Workspace"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => toast.info(`Initiating Call to ${flp.mobile}`)}
                        className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-slate-100 rounded-lg"
                        title="Call Student"
                      >
                        <Phone className="h-4 w-4" />
                      </button>
                      {hasActionPermission(user, "followups.edit") && (
                        <>
                          <button
                            onClick={() => setRescheduleFollowupTarget(flp)}
                            className="p-1.5 text-slate-400 hover:text-purple-600 hover:bg-slate-100 rounded-lg"
                            title="Reschedule Follow-up"
                          >
                            <Calendar className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => setCompleteFollowupTarget(flp)}
                            className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-slate-100 rounded-lg"
                            title="Mark Complete"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Complete Followup Modal */}
      {completeFollowupTarget && (
        <CompleteFollowupModal
          followup={completeFollowupTarget}
          onClose={() => {
            setCompleteFollowupTarget(null);
            setOnBackFromCompleteModal(null);
          }}
          onSuccess={(updated) => handleUpdateFollowup(updated)}
          onBack={() => {
            setCompleteFollowupTarget(null);
            if (onBackFromCompleteModal) {
              onBackFromCompleteModal();
              setOnBackFromCompleteModal(null);
            }
          }}
        />
      )}

      {/* Reschedule Modal */}
      {rescheduleFollowupTarget && (
        <RescheduleModal
          followup={rescheduleFollowupTarget}
          onClose={() => setRescheduleFollowupTarget(null)}
          onSuccess={(updated) => handleUpdateFollowup(updated)}
        />
      )}

      {/* Schedule Follow-up Modal */}
      {showScheduleFollowupModal && (
        <ScheduleFollowupModal
          fallbackLeadOptions={fallbackLeadOptions}
          onClose={() => setShowScheduleFollowupModal(false)}
          onSuccess={(created) => {
            setFollowupsList((prev) => [created, ...prev.filter((item) => item.id !== created.id)]);
            void fetchAndSyncFollowups();
          }}
        />
      )}
    </div>
  );
}
