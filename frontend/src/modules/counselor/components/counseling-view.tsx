"use client";

import React, { useState, useEffect } from "react";
import {
  GraduationCap,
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
  Plus,
  Calendar,
  IndianRupee,
  Award,
  XCircle,
  Video,
  ExternalLink,
  Copy
} from "lucide-react";
import { openWhatsAppChat, sendWhatsAppMeetingTemplateInvite, WhatsAppIcon } from "@/lib/whatsapp";
import { CounselingRecord, CounselingStatus, SessionType } from "@/mock/counseling-mock";
import {
  completeCounselingSessionApi,
  createFollowupApi,
  fetchCounselingSessionsApi,
  PersistedCounselingRecord,
} from "@/lib/crm-workflow-api";
import { CounselingWorkspace } from "./counseling-workspace";
import { ensureAdmissionRecord, getCanonicalCounselingId } from "@/lib/admission-sync";
import { CompleteCounselingModal } from "./complete-counseling-modal";
import { ScheduleCounselingModal } from "./schedule-counseling-modal";
import { RescheduleCounselingModal } from "./reschedule-counseling-modal";
import { CancelCounselingModal } from "./cancel-counseling-modal";
import { CounselingReports } from "./counseling-reports";
import { useCRMStore } from "@/store/use-crm-store";
import { useSystemBranches } from "@/lib/use-system-branches";
import { getCourseFeeFromMasters, getStoredCourses, fetchAllAcademicMasters } from "@/lib/academic-masters-utils";
import { hasModulePermission, hasActionPermission } from "@/lib/use-permissions";
import { guessGenderFromName } from "@/modules/leads/components/lead-conversion-wizard-modal";
import { toast } from "sonner";
import { resolveBranchName, matchBranchFilter } from "@/lib/branch-filter-utils";

interface CounselingViewProps {
  onViewChange?: (view: string) => void;
}

const normalizeCounselingStatus = (item: any): CounselingStatus => {
  const currentStatus = String(item.status || item.counselingStatus || item.leadStatus || "").trim();
  const nextAction = String(item.nextAction || "").trim().toLowerCase();

  // If explicitly scheduled for counseling or in counseling pipeline, it is NOT completed yet!
  const isExplicitlyScheduled =
    item.leadStatus === "Counseling Scheduled" ||
    item.leadStatus === "In Counseling" ||
    item.status === "Counseling Scheduled" ||
    item.status === "Scheduled" ||
    item.counselingStatus === "Counseling Scheduled" ||
    item.counselingStatus === "Scheduled";

  // Check if counseling session is actually completed
  const isCompleted =
    !isExplicitlyScheduled &&
    (item.isCounselingCompleted === true ||
      item.status === "Completed" ||
      item.status === "Counseling Completed" ||
      item.counselingStatus === "Completed" ||
      item.counselingStatus === "Counseling Completed" ||
      item.status === "Admission Ready" ||
      item.leadStatus === "Counseling Completed");

  if (isCompleted) {
    return "Completed";
  }

  // Follow-up takes precedence if specifically rescheduled for follow-up
  if (currentStatus === "Follow-up" || nextAction.includes("follow") || nextAction.includes("parent")) {
    return "Follow-up";
  }

  if (currentStatus === "Rescheduled") return "Rescheduled";
  if (currentStatus === "Missed") return "Missed";

  const rawDate = item.sessionDate || item.followUpDate || item.counselingDate || "";
  if (!rawDate) return "Upcoming";

  const todayStr = new Date().toISOString().split("T")[0];
  const todayFormatted = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

  if (rawDate === todayStr || rawDate.includes(todayFormatted) || rawDate.includes(new Date().toLocaleDateString("en-GB"))) {
    return "Today's Sessions";
  }

  try {
    const d = new Date(rawDate);
    if (!isNaN(d.getTime())) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      d.setHours(0, 0, 0, 0);
      if (d.getTime() === today.getTime()) return "Today's Sessions";
      if (d.getTime() > today.getTime()) return "Upcoming";
      if (d.getTime() < today.getTime()) return "Missed";
    }
  } catch (e) {}

  return "Upcoming";
};

export function CounselingView({ onViewChange }: CounselingViewProps) {
  const activePanel = useCRMStore((state) => state.activePanel);
  const user = useCRMStore((state) => state.user);
  const isBranchAdmin = activePanel === "BRANCH_ADMIN";
  const { branchNames } = useSystemBranches();
  const isSuperAdmin = activePanel === "SUPER_ADMIN" || Boolean((user?.designation || user?.roleTemplate || "").toLowerCase().includes("super"));
  const isCounselor = activePanel === "COUNSELOR" || Boolean((user?.designation || user?.roleTemplate || "").toLowerCase().includes("counsel"));
  const canAccessAdmissions = activePanel !== "COUNSELOR" && hasModulePermission(user, "Admissions");

  const [counselingList, setCounselingList] = useState<PersistedCounselingRecord[]>([]);

  // Fetch persisted counseling sessions from PostgreSQL backend
  const fetchAndSyncCounselingData = React.useCallback(async () => {
    try {
      const records = await fetchCounselingSessionsApi();
      const enriched = records.map((c) => {
        const masterFee = getCourseFeeFromMasters(c.interestedCourse);
        if (masterFee > 0 && (!c.feeDiscussion?.courseFee || c.feeDiscussion.courseFee === 0)) {
          const scholarship = c.feeDiscussion?.scholarshipOffered || 0;
          const discount = c.feeDiscussion?.discount || 0;
          return {
            ...c,
            feeDiscussion: {
              ...c.feeDiscussion,
              courseFee: masterFee,
              installmentPlan: c.feeDiscussion?.installmentPlan === "-" ? "Standard" : (c.feeDiscussion?.installmentPlan || "Standard"),
              studentBudget: masterFee,
              finalAgreedFee: Math.max(0, masterFee - scholarship - discount),
            },
          };
        }
        return c;
      });
      setCounselingList(enriched);
      setSelectedCounselingForWorkspace((prev) => {
        if (!prev) return null;
        const found = enriched.find((c) => c.id === prev.id || c.counselingId === prev.counselingId);
        return found || prev;
      });
    } catch (err) {
      console.warn("[CounselingView] Backend sync error:", err);
    }
  }, []);

  React.useEffect(() => {
    void fetchAndSyncCounselingData();
    const handleSync = () => {
      void fetchAndSyncCounselingData();
    };
    window.addEventListener("counseling_updated", handleSync);
    window.addEventListener("leads_updated", handleSync);
    window.addEventListener("focus", handleSync);
    const pollTimer = setInterval(handleSync, 10000);
    return () => {
      window.removeEventListener("counseling_updated", handleSync);
      window.removeEventListener("leads_updated", handleSync);
      window.removeEventListener("focus", handleSync);
      clearInterval(pollTimer);
    };
  }, [fetchAndSyncCounselingData]);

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
  const [counselorFilter, setCounselorFilter] = useState<string>("All Counselors");
  const [sessionTypeFilter, setSessionTypeFilter] = useState<string>("All Session Types");
  const [courseFilter, setCourseFilter] = useState<string>("All Courses");
  const [masterCourses, setMasterCourses] = useState<any[]>(() => getStoredCourses());
  React.useEffect(() => {
    fetchAllAcademicMasters().then((d) => {
      if (d?.courses?.length) setMasterCourses(d.courses);
    });
  }, []);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  const availableCounselors = React.useMemo(() => {
    const set = new Set<string>();
    if (user?.name) set.add(user.name);
    counselingList.forEach((c) => {
      if (c.counselor && c.counselor !== "Unassigned" && c.counselor !== "Counselor") set.add(c.counselor);
    });
    return Array.from(set);
  }, [counselingList, user]);

  // Selection states for Workspace & Modals
  const [selectedCounselingForWorkspace, setSelectedCounselingForWorkspace] = useState<CounselingRecord | null>(null);
  const [completeCounselingTarget, setCompleteCounselingTarget] = useState<CounselingRecord | null>(null);
  const [rescheduleCounselingTarget, setRescheduleCounselingTarget] = useState<CounselingRecord | null>(null);
  const [cancelCounselingTarget, setCancelCounselingTarget] = useState<CounselingRecord | null>(null);
  const [showScheduleModal, setShowScheduleModal] = useState(false);

  // Branch Filter helper
  const matchBranch = (b1?: string, b2?: string, itemBranchId?: string) => {
    return matchBranchFilter(b1, b2, itemBranchId);
  };

  // 1. Scoped Counseling List (Role / Panel, Branch, Session Type, Counselor, Course & Search Query)
  const scopedCounselings = counselingList.filter((cns) => {
    // Role-Based Counselor Filtering
    const currentUser = useCRMStore.getState().user || user;
    const isCounselor = activePanel === "COUNSELOR" || Boolean((currentUser?.designation || currentUser?.roleTemplate || "").toLowerCase().includes("counsel"));
    const uName = (currentUser?.name || `${currentUser?.firstName || ''} ${currentUser?.lastName || ''}`).trim().toLowerCase();
    const uFirstName = (currentUser?.firstName || uName.split(' ')[0] || '').trim().toLowerCase();
    const uEmail = (currentUser?.email || '').toLowerCase().trim();
    const assignedCounselor = (cns.counselor || '').toLowerCase().trim();

    const isDirectlyAssignedToCurrentUser = Boolean(
      currentUser && (
        (currentUser.id && cns.counselorId && cns.counselorId === currentUser.id) ||
        (uName && (assignedCounselor.includes(uName) || uName.includes(assignedCounselor))) ||
        (uFirstName && (assignedCounselor.includes(uFirstName) || uFirstName.includes(assignedCounselor))) ||
        (uEmail && (assignedCounselor.includes(uEmail) || assignedCounselor.includes(uEmail.split('@')[0])))
      )
    );

    if (isCounselor) {
      if (currentUser && !isDirectlyAssignedToCurrentUser) {
        return false;
      }
    }

    // If directly assigned to current logged in counselor or is counselor viewing their branch, always allow it to show
    if (!isDirectlyAssignedToCurrentUser && !isCounselor && !matchBranch(cns.branch, branchFilter, cns.branchId)) return false;
    if (sessionTypeFilter !== "All Session Types" && cns.sessionType !== sessionTypeFilter) return false;
    if (counselorFilter !== "All Counselors" && cns.counselor !== counselorFilter) return false;
    if (courseFilter !== "All Courses" && cns.interestedCourse !== courseFilter) return false;

    const query = searchQuery.toLowerCase().trim();
    if (query) {
      const matchesSearch =
        cns.studentName.toLowerCase().includes(query) ||
        cns.leadId.toLowerCase().includes(query) ||
        cns.counselingId.toLowerCase().includes(query) ||
        cns.mobile.includes(query) ||
        cns.counselor.toLowerCase().includes(query);

      if (!matchesSearch) return false;
    }

    return true;
  });

  const isCnsCancelled = (c: CounselingRecord) =>
    c.status === "Cancelled" ||
    String((c as PersistedCounselingRecord).dbStatus || "").toUpperCase() === "CANCELLED";

  const isCnsCompleted = (c: CounselingRecord) =>
    !isCnsCancelled(c) &&
    (c.status === "Completed" ||
      (c.status as any) === "Counseling Completed" ||
      c.leadStatus === "Counseling Completed" ||
      c.isCounselingCompleted === true) &&
    c.status !== "Today's Sessions" &&
    c.status !== "Upcoming" &&
    c.status !== "Rescheduled" &&
    c.status !== "Missed" &&
    c.status !== "Follow-up";

  const isAdmReady = (c: CounselingRecord) =>
    isCnsCompleted(c) &&
    (c.status === "Admission Ready" ||
      Boolean(c.nextAction && (c.nextAction.toLowerCase().includes("admission") || c.nextAction.toLowerCase().includes("convert"))));

  // 2. Status Tab Counts based on Scoped Data
  const tabCounts = {
    "Today's Sessions": scopedCounselings.filter((c) => !isCnsCompleted(c) && !isCnsCancelled(c) && c.status === "Today's Sessions").length,
    Upcoming: scopedCounselings.filter((c) => !isCnsCompleted(c) && !isCnsCancelled(c) && c.status === "Upcoming").length,
    "Follow-up": scopedCounselings.filter((c) => !isCnsCancelled(c) && (c.status === "Follow-up" || (c.nextAction && c.nextAction.toLowerCase().includes("follow")))).length,
    Completed: scopedCounselings.filter((c) => isCnsCompleted(c)).length,
    Rescheduled: scopedCounselings.filter((c) => !isCnsCompleted(c) && !isCnsCancelled(c) && (c.status === "Rescheduled" || String((c as PersistedCounselingRecord).dbStatus || "").toUpperCase() === "RESCHEDULED")).length,
    Missed: scopedCounselings.filter((c) => !isCnsCompleted(c) && !isCnsCancelled(c) && c.status === "Missed").length,
    Cancelled: scopedCounselings.filter((c) => isCnsCancelled(c)).length,
    Interested: scopedCounselings.filter((c) => !isCnsCancelled(c) && (c.outcome === "Interested" || c.outcome === "Highly Interested")).length,
    "Admission Ready": scopedCounselings.filter((c) => isAdmReady(c)).length,
    All: scopedCounselings.length,
  };

  // 3. Filtered Counseling List for Table (Filtered by Status Tab)
  const filteredCounselings = scopedCounselings.filter((cns) => {
    if (selectedStatusTab !== "All") {
      if (selectedStatusTab === "Today's Sessions" && (isCnsCompleted(cns) || isCnsCancelled(cns) || cns.status !== "Today's Sessions")) return false;
      if (selectedStatusTab === "Upcoming" && (isCnsCompleted(cns) || isCnsCancelled(cns) || cns.status !== "Upcoming")) return false;
      if (selectedStatusTab === "Follow-up" && (isCnsCancelled(cns) || (cns.status !== "Follow-up" && !(cns.nextAction && cns.nextAction.toLowerCase().includes("follow"))))) return false;
      if (selectedStatusTab === "Completed" && !isCnsCompleted(cns)) return false;
      if (selectedStatusTab === "Admission Ready" && !isAdmReady(cns)) return false;
      if (selectedStatusTab === "Interested" && (isCnsCancelled(cns) || (cns.outcome !== "Interested" && cns.outcome !== "Highly Interested"))) return false;
      if (selectedStatusTab === "Rescheduled" && (isCnsCompleted(cns) || isCnsCancelled(cns) || (cns.status !== "Rescheduled" && String((cns as PersistedCounselingRecord).dbStatus || "").toUpperCase() !== "RESCHEDULED"))) return false;
      if (selectedStatusTab === "Missed" && (isCnsCompleted(cns) || isCnsCancelled(cns) || cns.status !== "Missed")) return false;
      if (selectedStatusTab === "Cancelled" && !isCnsCancelled(cns)) return false;
    }
    return true;
  });

  const handleCounselingRecordUpdated = (updated: PersistedCounselingRecord) => {
    setCounselingList((prev) => {
      const exists = prev.some((item) => item.id === updated.id);
      if (!exists) return [updated, ...prev];
      return prev.map((item) => (item.id === updated.id ? updated : item));
    });
    if (selectedCounselingForWorkspace?.id === updated.id) {
      setSelectedCounselingForWorkspace(updated);
    }
    void fetchAndSyncCounselingData();
  };

  const handleCounselingCompleteSuccess = async (updated: CounselingRecord) => {
    const persisted = await completeCounselingSessionApi(updated.id, {
      outcome: updated.outcome || "Highly Interested",
      recommendation: updated.recommendation || "Strongly Recommend",
      nextAction: updated.nextAction || "Convert to Admission",
      remarks: updated.counselingNotes?.counselorRemarks || "Counseling completed",
      counselor: updated.counselor,
      counselingNotes: updated.counselingNotes as unknown as Record<string, unknown>,
      feeDiscussion: updated.feeDiscussion as unknown as Record<string, unknown>,
      academicProfile: updated.academicProfile as unknown as Record<string, unknown>,
      parentDiscussion: updated.parentDiscussion as unknown as Record<string, unknown>,
    });

    if (!persisted) {
      toast.error("Failed to save counseling completion to server");
      return;
    }

    setCounselingList((prev) =>
      prev.map((item) => (item.id === persisted.id ? persisted : item)),
    );
    if (selectedCounselingForWorkspace?.id === persisted.id) {
      setSelectedCounselingForWorkspace(persisted);
    }

    if (
      persisted.status === "Admission Ready" ||
      persisted.nextAction === "Convert to Admission" ||
      persisted.outcome === "Highly Interested"
    ) {
      const admNo = ensureAdmissionRecord(persisted);
      toast.success(`Admission application ${admNo || "ADM-2026"} ready for ${persisted.studentName}!`);
    }

    const nextActionStr = String(persisted.nextAction || "");
    if (
      nextActionStr === "Schedule Follow-up" ||
      nextActionStr === "Schedule Follow-up Call" ||
      nextActionStr === "Schedule Parent Meeting" ||
      nextActionStr === "Schedule Parent Campus Meeting" ||
      nextActionStr.toLowerCase().includes("follow")
    ) {
      const isParentMeeting = nextActionStr.includes("Parent");
      const targetLeadId = (persisted as { leadUuid?: string }).leadUuid || persisted.leadId || persisted.id;
      const scheduledDate = new Date(Date.now() + 86400000).toISOString().split("T")[0];
      const scheduledTime = "11:00 AM";

      const createdFlp = await createFollowupApi({
        leadId: targetLeadId,
        title: isParentMeeting ? "Parent Campus Meeting Follow-up" : "Post-Counseling Follow-up Call",
        followupType: isParentMeeting ? "Meeting" : "Phone Call",
        priority: "High",
        scheduledDate,
        scheduledTime,
        notes: persisted.counselingNotes?.counselorRemarks || "Follow-up scheduled from counseling session.",
      });
      setSelectedStatusTab("Follow-up");
      toast.success(
        `Follow-up task ${createdFlp?.followupId || ""} persisted for ${persisted.studentName}!`,
      );
    }

    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("counseling_updated"));
      window.dispatchEvent(new Event("followups_updated"));
      window.dispatchEvent(new Event("leads_updated"));
    }
    void fetchAndSyncCounselingData();
  };

  // Synchronize URL search params with Counseling Workspace
  const handleOpenCounselingWorkspace = (cns: CounselingRecord) => {
    setSelectedCounselingForWorkspace(cns);
    if (typeof window !== "undefined") {
      const targetParam = cns.counselingId || cns.id || cns.leadId;
      const url = new URL(window.location.href);
      url.searchParams.set("id", targetParam);
      window.history.pushState({ counselingId: targetParam }, "", url.toString());
    }
  };

  const handleCloseCounselingWorkspace = () => {
    setSelectedCounselingForWorkspace(null);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.delete("id");
      url.searchParams.delete("counselingId");
      window.history.pushState({}, "", url.pathname);
    }
  };

  // Restore counseling workspace from URL search params on mount / page refresh
  useEffect(() => {
    if (typeof window === "undefined" || counselingList.length === 0) return;
    const searchParams = new URLSearchParams(window.location.search);
    const targetId = searchParams.get("id") || searchParams.get("counselingId");
    if (targetId && !selectedCounselingForWorkspace) {
      const match = counselingList.find(
        (c) =>
          c.id === targetId ||
          c.counselingId?.toLowerCase() === targetId.toLowerCase() ||
          c.leadId?.toLowerCase() === targetId.toLowerCase() ||
          c.mobile === targetId
      );
      if (match) {
        setSelectedCounselingForWorkspace(match);
      }
    }
  }, [counselingList, selectedCounselingForWorkspace]);

  // Handle browser Back/Forward navigation (popstate)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const handlePopState = () => {
      const searchParams = new URLSearchParams(window.location.search);
      const targetId = searchParams.get("id") || searchParams.get("counselingId");
      if (!targetId) {
        setSelectedCounselingForWorkspace(null);
      } else if (counselingList.length > 0) {
        const match = counselingList.find(
          (c) =>
            c.id === targetId ||
            c.counselingId?.toLowerCase() === targetId.toLowerCase() ||
            c.leadId?.toLowerCase() === targetId.toLowerCase() ||
            c.mobile === targetId
        );
        setSelectedCounselingForWorkspace(match || null);
      }
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [counselingList]);

  // If a row is clicked, render the 9-Tab Counseling Workspace!
  if (selectedCounselingForWorkspace) {
    return (
      <>
        <CounselingWorkspace
          counseling={selectedCounselingForWorkspace}
          onBack={handleCloseCounselingWorkspace}
          onComplete={(cns) => setCompleteCounselingTarget(cns)}
          onReschedule={(cns) => setRescheduleCounselingTarget(cns)}
          onCancel={(cns) => setCancelCounselingTarget(cns)}
        />
        {completeCounselingTarget && (
          <CompleteCounselingModal
            counseling={completeCounselingTarget}
            onClose={() => setCompleteCounselingTarget(null)}
            onSuccess={(updated) => handleCounselingCompleteSuccess(updated)}
          />
        )}
        {rescheduleCounselingTarget && (
          <RescheduleCounselingModal
            counseling={rescheduleCounselingTarget}
            onClose={() => setRescheduleCounselingTarget(null)}
            onSuccess={handleCounselingRecordUpdated}
          />
        )}
        {cancelCounselingTarget && (
          <CancelCounselingModal
            counseling={cancelCounselingTarget}
            onClose={() => setCancelCounselingTarget(null)}
            onSuccess={handleCounselingRecordUpdated}
          />
        )}
      </>
    );
  }

  return (
    <div className="h-full max-h-full flex flex-col space-y-3 p-3 sm:p-4 w-full max-w-full min-w-0 overflow-hidden bg-[#F8FAFC]">
      {/* Top Header */}
      <div className="shrink-0 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <h1 className="text-xl font-black text-slate-800 tracking-tight">Student Counseling Management</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Conduct online & offline counseling sessions, academic profiling, course recommendations, and fee discussions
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

          {hasActionPermission(user, "counseling.create") && (
            <button
              type="button"
              onClick={() => setShowScheduleModal(true)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#635BDB] hover:bg-[#5148C7] text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Schedule Counseling</span>
            </button>
          )}
        </div>
      </div>

      {/* 6 Dashboard KPI Cards */}
      {(() => {
        const todayCount = scopedCounselings.filter((c) => c.status === "Today's Sessions").length;
        const completedCount = scopedCounselings.filter((c) => c.status === "Completed").length;
        const upcomingCount = scopedCounselings.filter((c) => c.status === "Upcoming").length;
        const missedCount = scopedCounselings.filter((c) => c.status === "Missed").length;
        const admissionReadyCount = scopedCounselings.filter((c) => c.status === "Admission Ready").length;
        const total = scopedCounselings.length;
        const conversionRateVal = total > 0 ? `${(((completedCount + admissionReadyCount) / total) * 100).toFixed(1)}%` : "0%";

        const cards = [
          { title: "Today's Sessions", val: todayCount.toString(), sub: "Scheduled today", icon: Calendar, color: "text-purple-600", bg: "bg-purple-50" },
          { title: "Completed Today", val: completedCount.toString(), sub: "Counseling done", icon: CheckCircle2, color: "text-emerald-600", bg: "bg-emerald-50" },
          { title: "Upcoming Sessions", val: upcomingCount.toString(), sub: "Future appointments", icon: Clock, color: "text-blue-600", bg: "bg-blue-50" },
          { title: "Missed Sessions", val: missedCount.toString(), sub: "Unattended calls", icon: AlertCircle, color: "text-rose-600", bg: "bg-rose-50" },
          { title: "Admission Ready", val: admissionReadyCount.toString(), sub: "Ready to enroll", icon: Award, color: "text-teal-600", bg: "bg-teal-50" },
          { title: "Conversion Rate", val: conversionRateVal, sub: "Counseling success %", icon: TrendingUp, color: "text-amber-600", bg: "bg-amber-50" },
        ];

        return (
          <div className="shrink-0 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-2.5">
            {cards.map((card, i) => {
              const Icon = card.icon;
              return (
                <div key={i} className="bg-white rounded-xl px-3.5 py-2.5 border border-slate-200/80 shadow-2xs hover:shadow-xs transition-shadow flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[11px] font-semibold text-slate-500 truncate">{card.title}</span>
                    <div className={`h-6.5 w-6.5 rounded-lg ${card.bg} ${card.color} flex items-center justify-center shrink-0`}>
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                  </div>
                  <div>
                    <p className="text-lg sm:text-xl font-black text-slate-900 tracking-tight leading-none mb-1">{card.val}</p>
                    <span className="text-[10px] text-slate-400 font-medium truncate block">{card.sub}</span>
                  </div>
                </div>
              );
            })}
          </div>
        );
      })()}

      {/* Status Count Tabs */}
      <div className="shrink-0 flex items-center gap-1.5 bg-white p-1.5 sm:p-2 rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
        {[
          "All",
          "Today's Sessions",
          "Upcoming",
          "Follow-up",
          "Completed",
          "Rescheduled",
          "Missed",
          "Cancelled",
          "Interested",
          "Admission Ready",
        ].map((tab) => {
          const count = (tabCounts as any)[tab] || 0;
          const isActive = selectedStatusTab === tab;
          return (
            <button
              key={tab}
              onClick={() => setSelectedStatusTab(tab)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                isActive
                  ? "bg-[#635BDB] text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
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
      <div className="shrink-0 bg-white p-3 sm:p-3.5 rounded-2xl border border-slate-200/80 shadow-xs space-y-2.5">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* Search Bar */}
          <div className="relative w-full sm:max-w-md">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Student Name, Lead ID, Counseling ID, Counselor..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-xs text-slate-800 placeholder-slate-400 focus:bg-white focus:border-purple-500 focus:outline-none"
            />
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          </div>

          {/* Filter Controls */}
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <select
              value={sessionTypeFilter}
              onChange={(e) => setSessionTypeFilter(e.target.value)}
              className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
            >
              <option value="All Session Types">All Session Types</option>
              <option value="Campus Visit">Campus Visit</option>
              <option value="Offline Counseling">Offline Counseling</option>
              <option value="Online (Google Meet)">Online (Google Meet)</option>
              <option value="Zoom">Zoom</option>
              <option value="Phone Counseling">Phone Counseling</option>
            </select>

            {!isCounselor && (
              <select
                value={counselorFilter}
                onChange={(e) => setCounselorFilter(e.target.value)}
                className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
              >
                <option value="All Counselors">All Counselors</option>
                {availableCounselors.map((cName) => (
                  <option key={cName} value={cName}>
                    {cName}
                  </option>
                ))}
              </select>
            )}

            <button
              onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                showAdvancedFilters ? "bg-purple-50 border-purple-200 text-purple-600" : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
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
                className="w-full bg-white border border-slate-200 rounded-xl p-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
              >
                <option value="All Courses">All Courses</option>
                {masterCourses.map((c: any) => (
                  <option key={c.id || c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <button
                onClick={() => {
                  setSessionTypeFilter("All Session Types");
                  setCounselorFilter("All Counselors");
                  setCourseFilter("All Courses");
                }}
                className="w-full py-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-bold hover:bg-rose-100 transition-colors"
              >
                Reset Filters
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Counseling Table */}
      <div className="flex-1 min-h-0 bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs flex flex-col">
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-auto min-w-0">
          <table className="w-full text-left text-xs min-w-[950px]">
            <thead className="sticky top-0 z-10 bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-200 shadow-xs">
              <tr>
                <th className="p-4">Counseling ID</th>
                <th className="p-4">Student Name</th>
                <th className="p-4">Mobile</th>
                <th className="p-4">Lead ID</th>
                <th className="p-4">Interested Course</th>
                {!isCounselor && <th className="p-4">Counselor</th>}
                <th className="p-4">Date & Time</th>
                <th className="p-4">Session Type</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCounselings.map((cns, idx) => (
                <tr
                  key={`${cns.id || cns.counselingId || 'cns'}-${idx}`}
                  onClick={() => handleOpenCounselingWorkspace(cns)}
                  className="hover:bg-slate-50/80 cursor-pointer transition-colors group"
                >
                  <td className="p-4 font-mono font-bold text-purple-600 group-hover:underline">
                    {cns.counselingId || getCanonicalCounselingId(cns)}
                  </td>
                  <td className="p-4 font-bold text-slate-800">{cns.studentName || "Student"}</td>
                  <td className="p-4 font-mono text-slate-600">{cns.mobile || "-"}</td>
                  <td className="p-4 font-mono text-slate-500">{cns.leadId || "-"}</td>
                  <td className="p-4 font-medium text-slate-700">{cns.interestedCourse || "General Inquiry"}</td>
                  {!isCounselor && <td className="p-4 font-bold text-slate-800">{cns.counselor || "Ram s"}</td>}
                  <td className="p-4 text-slate-600 font-medium">
                    {cns.sessionDate ? (
                      <span>
                        {cns.sessionDate}
                        {cns.sessionTime ? ` at ${cns.sessionTime}` : ""}
                      </span>
                    ) : (
                      cns.sessionTime || "Scheduled"
                    )}
                  </td>
                  <td className="p-4">
                    {cns.sessionType === "Online / Video Call" || (cns as any).mode === "Online / Video Call" || (cns as any).meetingLink ? (
                      <div className="flex flex-col gap-1 items-start">
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200">
                          <Video className="h-3 w-3 text-emerald-600" />
                          Online (Google Meet)
                        </span>
                        {((cns as any).meetingLink || ((cns as any).counselingNotes as any)?.meetingLink) && (
                          <a
                            href={(cns as any).meetingLink || ((cns as any).counselingNotes as any)?.meetingLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="text-[10px] text-indigo-600 hover:text-indigo-800 underline font-semibold flex items-center gap-0.5"
                          >
                            <span>Join Meet</span>
                            <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                        )}
                      </div>
                    ) : (
                      <span className="font-bold text-slate-700">{cns.sessionType || "Campus Visit"}</span>
                    )}
                  </td>
                  <td className="p-4">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                        isCnsCancelled(cns)
                          ? "bg-rose-50 text-rose-800 border-rose-200/80"
                          : isCnsCompleted(cns) || cns.status === "Completed" || (cns.status as any) === "Counseling Completed"
                          ? "bg-emerald-50 text-emerald-800 border-emerald-200/80"
                          : cns.status === "Rescheduled"
                          ? "bg-indigo-50 text-indigo-800 border-indigo-200/80"
                          : cns.status === "Follow-up" || (cns.nextAction && cns.nextAction.toLowerCase().includes("follow"))
                          ? "bg-amber-50 text-amber-800 border-amber-200/80"
                          : "bg-purple-50 text-purple-800 border-purple-200/80"
                      }`}
                    >
                      {isCnsCancelled(cns)
                        ? "Cancelled"
                        : isCnsCompleted(cns) || cns.status === "Completed" || (cns.status as any) === "Counseling Completed"
                        ? "Counseling Completed"
                        : cns.status === "Rescheduled"
                        ? "Rescheduled"
                        : cns.status === "Follow-up" || (cns.nextAction && cns.nextAction.toLowerCase().includes("follow"))
                        ? "Follow-up"
                        : cns.status}
                    </span>
                  </td>
                  <td className="p-4 text-right" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => handleOpenCounselingWorkspace(cns)}
                        className="p-1.5 text-slate-400 hover:text-purple-600 hover:bg-slate-100 rounded-lg transition cursor-pointer"
                        title="View Workspace"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const phone = (cns.whatsapp || cns.mobile || "").replace(/\D/g, "");
                          if (typeof window !== "undefined") {
                            if (phone) {
                              localStorage.setItem("crm_whatsapp_target_phone", phone);
                              const url = new URL(window.location.href);
                              url.searchParams.set("phone", phone);
                              window.history.replaceState({}, "", url.toString());
                            }
                            if (onViewChange) {
                              onViewChange("whatsapp");
                            } else {
                              window.dispatchEvent(new CustomEvent("crm_view_change", { detail: "whatsapp" }));
                            }
                          }
                        }}
                        className="p-1.5 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition cursor-pointer"
                        title="Open in WhatsApp CRM"
                      >
                        <WhatsAppIcon className="h-4 w-4 text-[#25D366]" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Complete Counseling Modal */}
      {completeCounselingTarget && (
        <CompleteCounselingModal
          counseling={completeCounselingTarget}
          onClose={() => setCompleteCounselingTarget(null)}
          onSuccess={(updated) => handleCounselingCompleteSuccess(updated)}
        />
      )}

      {/* Schedule Counseling Modal */}
      {showScheduleModal && (
        <ScheduleCounselingModal
          onClose={() => setShowScheduleModal(false)}
          onSuccess={(newCounseling) => {
            setCounselingList((prev) => [newCounseling, ...prev.filter((item) => item.id !== newCounseling.id)]);
            void fetchAndSyncCounselingData();
          }}
        />
      )}

      {/* Reschedule Counseling Modal */}
      {rescheduleCounselingTarget && (
        <RescheduleCounselingModal
          counseling={rescheduleCounselingTarget}
          onClose={() => setRescheduleCounselingTarget(null)}
          onSuccess={handleCounselingRecordUpdated}
        />
      )}

      {/* Cancel Counseling Confirmation Modal */}
      {cancelCounselingTarget && (
        <CancelCounselingModal
          counseling={cancelCounselingTarget}
          onClose={() => setCancelCounselingTarget(null)}
          onSuccess={handleCounselingRecordUpdated}
        />
      )}
    </div>
  );
}
