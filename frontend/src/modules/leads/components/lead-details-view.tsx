"use client";

import React, { useState, useEffect, useMemo } from "react";
import { apiFetch } from "@/lib/api-client";
import {
  ArrowLeft,
  Edit3,
  Share2,
  Calendar,
  CheckCircle,
  Phone,
  MessageSquare,
  Clock,
  UserCheck,
  FileText,
  Video,
  FileCheck,
  Plus,
  Send,
  User,
  Mail,
  MapPin,
  Tag,
  Building2,
  BookOpen,
  DollarSign,
  Award,
  ChevronDown,
  TrendingUp,
  Flame,
  AlertCircle,
  X,
  Sparkles,
  CheckCircle2,
  ExternalLink,
  UserPlus,
  Headphones,
  PhoneCall,
  GraduationCap,
  Copy,
  Filter,
} from "lucide-react";
import { LeadRecord } from "@/mock/lead-mock";
import {
  addLeadTimelineNoteApi,
  BranchCounselorOption,
  CRM_API_BASE,
  fetchBranchCounselorsApi,
  fetchLeadCounselingApi,
  fetchLeadFollowupsApi,
  fetchLeadTimelineApi,
  scheduleCounselingSessionApi,
} from "@/lib/crm-workflow-api";
import { ScheduleFollowupModal } from "@/modules/followups/components/schedule-followup-modal";
import { toast } from "sonner";
import { ReassignCounselorModal } from "./reassign-counselor-modal";
import { getCourseFeeFromMasters } from "@/lib/academic-masters-utils";
import { LeadConversionWizardModal } from "./lead-conversion-wizard-modal";
import { hasModulePermission, hasActionPermission } from "@/lib/use-permissions";
import { useCRMStore } from "@/store/use-crm-store";
import { openWhatsAppChat, openCrmWhatsApp, sendWhatsAppMeetingTemplateInvite, WhatsAppIcon } from "@/lib/whatsapp";
import {
  getStoredAcademicBatches,
  getStoredAcademicBatchObjects,
  fetchAcademicBatchesList,
  isCourseMatching,
  AcademicBatchMaster,
} from "@/lib/academic-masters-utils";

interface LeadDetailsViewProps {
  lead?: LeadRecord | null;
  onBack: () => void;
  onEdit: (lead: LeadRecord) => void;
  onUpdateLead?: (updatedLead: LeadRecord) => void;
  onNavigateToAdmissions?: () => void;
  onNavigateToWhatsApp?: (lead: LeadRecord) => void;
}

export function LeadDetailsView({
  lead,
  onBack,
  onEdit,
  onUpdateLead,
  onNavigateToAdmissions,
  onNavigateToWhatsApp
}: LeadDetailsViewProps) {
  const [activeTab, setActiveTab] = useState<string>("Overview");
  const currentUser = useCRMStore((state) => state.user);
  const user = useCRMStore((state) => state.user);
  const activePanel = useCRMStore((state) => state.activePanel);

  const handleOpenWhatsApp = () => {
    const rawNumber = (currentLeadState as any).whatsapp || currentLeadState.mobile;
    if (!rawNumber || rawNumber === "-") {
      toast.error("No phone number available for this lead.");
      return;
    }
    if (onNavigateToWhatsApp) {
      onNavigateToWhatsApp(currentLeadState);
      return;
    }
    openCrmWhatsApp({
      lead: currentLeadState,
      phone: rawNumber,
    });
  };
  const isBranchAdmin = activePanel === "BRANCH_ADMIN";
  const isSuperAdmin = activePanel === "SUPER_ADMIN";
  const canAssignLeads = hasActionPermission(user, "leads.assign");
  const canEditLead = hasActionPermission(user, "leads.edit");
  const canCreateFollowup = hasActionPermission(user, "followups.create");
  const canScheduleCounseling = hasActionPermission(user, "counseling.create");
  const canConvertLead =
    hasActionPermission(user, "admissions.create") ||
    hasActionPermission(user, "counseling.create") ||
    hasActionPermission(user, "counseling.approve") ||
    hasActionPermission(user, "followups.create");
  const [currentLeadState, setCurrentLeadState] = useState<LeadRecord>(
    lead || {
      id: "",
      leadId: "",
      studentName: "",
      email: "",
      mobile: "",
      leadSource: "-",
      interestedCourse: "-",
      assignedTo: "Unassigned",
      followUpDate: "",
      status: "Open",
      priority: "Medium",
      branch: "",
      createdDate: "",
      notes: ""
    }
  );

  // Derived effective counselor: Telecaller must never be shown as Counselor!
  const effectiveCounselorName = useMemo(() => {
    const rawCoun = currentLeadState.counselor;
    const rawTele = currentLeadState.telecaller || (currentLeadState as any).assignedTelecaller;
    if (!rawCoun || rawCoun === "Unassigned") return "Unassigned";
    if (rawTele && rawTele !== "Unassigned" && rawCoun.toLowerCase().trim() === rawTele.toLowerCase().trim()) {
      return "Unassigned";
    }
    return rawCoun;
  }, [currentLeadState.counselor, currentLeadState.telecaller, (currentLeadState as any).assignedTelecaller]);

  // Counseling Completion State
  const [isCounselingCompleted, setIsCounselingCompleted] = useState<boolean>(
    (currentLeadState.status as string) === "Admission Ready" ||
    (currentLeadState.status as string) === "Counseling Completed" ||
    (currentLeadState.status as string) === "Hot / Interested" ||
    (currentLeadState.status as string) === "Converted"
  );

  // Check if lead is marked as Closed / Lost
  const isLeadLost = Boolean(
    currentLeadState?.status &&
    (
      currentLeadState.status === "Closed / Lost" ||
      currentLeadState.status.toLowerCase().includes("lost") ||
      (currentLeadState.status.toLowerCase().includes("closed") &&
        !currentLeadState.status.toLowerCase().includes("converted") &&
        !currentLeadState.status.toLowerCase().includes("completed"))
    )
  );

  // Check if lead has been converted by telecaller and scheduled for counseling
  const leadStatusNormalized = String(
    currentLeadState?.status || (currentLeadState as any)?.leadStatus || ""
  ).toLowerCase().trim();
  const isCounselingScheduled = Boolean(
    leadStatusNormalized === "counseling scheduled" ||
    leadStatusNormalized === "in counseling" ||
    leadStatusNormalized.includes("counseling scheduled") ||
    leadStatusNormalized.includes("in counseling")
  );

  // Check if an admission record already exists for this lead
  const hasExistingAdmission = useMemo(() => {
    if (typeof window === "undefined") return false;
    try {
      const admissions = JSON.parse(localStorage.getItem("system_admissions_list") || "[]");
      const currentLeadId = currentLeadState?.id;
      const currentCustomLeadId = currentLeadState?.leadId;
      const currentMobile = (currentLeadState?.mobile || "").replace(/[^\d]/g, "");

      return admissions.some((adm: any) => {
        const adLeadId = adm.leadId;
        const adCustomLeadId = adm.customLeadId || adm.leadCustomId;
        const adMobile = (adm.studentMobile || adm.mobile || adm.phone || "").replace(/[^\d]/g, "");

        if (currentLeadId && (adLeadId === currentLeadId || adCustomLeadId === currentLeadId)) return true;
        if (currentCustomLeadId && (adLeadId === currentCustomLeadId || adCustomLeadId === currentCustomLeadId)) return true;
        if (currentMobile && adMobile && currentMobile.length >= 10 && adMobile === currentMobile) return true;
        return false;
      });
    } catch {
      return false;
    }
  }, [currentLeadState?.id, currentLeadState?.leadId, currentLeadState?.mobile]);

  // Check if backend lead record marks counseling as completed or admission ready
  const isCounselingDoneInRecords = useMemo(() => {
    const ext = currentLeadState as unknown as {
      isCounselingCompleted?: boolean;
      counselingStatus?: string;
      counselingOutcome?: string;
      nextAction?: string;
    };
    const statusStr = String(ext?.counselingStatus || "").toLowerCase();
    const outcomeStr = String(ext?.counselingOutcome || "").toLowerCase();
    const nextActionStr = String(ext?.nextAction || "").toLowerCase();
    return Boolean(
      ext?.isCounselingCompleted === true ||
      statusStr === "completed" ||
      statusStr === "admission ready" ||
      outcomeStr.includes("admission") ||
      nextActionStr.includes("admission") ||
      nextActionStr.includes("convert"),
    );
  }, [currentLeadState]);

  // Check if lead has already completed counseling and is converted to admission or admission ready
  const isLeadAdmissionOrConverted = Boolean(
    (currentLeadState.status as string) === "Admission Ready" ||
    (currentLeadState.status as string) === "Converted" ||
    (currentLeadState.status as string) === "Counseling Completed" ||
    (currentLeadState.status as string) === "Admission" ||
    (currentLeadState.status as string) === "Enrolled" ||
    leadStatusNormalized === "admission ready" ||
    leadStatusNormalized === "converted" ||
    leadStatusNormalized === "counseling completed" ||
    leadStatusNormalized === "admission" ||
    leadStatusNormalized === "enrolled" ||
    leadStatusNormalized.includes("admission ready") ||
    leadStatusNormalized.includes("converted") ||
    leadStatusNormalized.includes("admission") ||
    leadStatusNormalized.includes("enrolled") ||
    Boolean((currentLeadState as any)?.admissionNo) ||
    Boolean((currentLeadState as any)?.admissionId) ||
    Boolean((currentLeadState as any)?.isCounselingCompleted) ||
    isCounselingDoneInRecords ||
    hasExistingAdmission
  );

  useEffect(() => {
    if (lead) {
      let mergedLead = { ...lead };
      try {
        const storedLeads = JSON.parse(localStorage.getItem("system_leads_list") || "[]");
        const match = storedLeads.find(
          (sl: any) =>
            (lead.id && (sl.id === lead.id || sl.leadId === lead.id)) ||
            (lead.leadId && (sl.id === lead.leadId || sl.leadId === lead.leadId)) ||
            (lead.mobile && (sl.mobile || "").replace(/[^\d]/g, "") === (lead.mobile || "").replace(/[^\d]/g, ""))
        );
        if (match) {
          mergedLead = {
            ...match,
            ...lead,
            fatherName: (lead as any).fatherName || (lead as any).parentName || match.fatherName || match.parentName || "",
            motherName: (lead as any).motherName || match.motherName || "",
            parentName: (lead as any).parentName || (lead as any).fatherName || match.parentName || match.fatherName || "",
            parentMobile: (lead as any).parentMobile || (lead as any).guardianMobile || match.parentMobile || match.guardianMobile || "",
            guardianMobile: (lead as any).guardianMobile || (lead as any).parentMobile || match.guardianMobile || match.parentMobile || "",
            dateOfBirth: (lead as any).dateOfBirth || match.dateOfBirth || "",
            gender: (lead as any).gender || match.gender || "",
            address: (lead as any).address || match.address || "",
            city: (lead as any).city || match.city || "",
            state: (lead as any).state || match.state || "",
            pincode: (lead as any).pincode || match.pincode || "",
            email: (lead.email && lead.email !== "-") ? lead.email : (match.email || lead.email),
            leadSource: lead.leadSource || match.leadSource || "-",
            interestedCourse: lead.interestedCourse || match.interestedCourse || "-",
            course: (lead as any).course || match.course || lead.interestedCourse || "-",
            preferredMode: (lead as any).preferredMode || (lead as any).mode || (lead as any).program || match.preferredMode || match.mode || match.program || "",
            mode: (lead as any).mode || (lead as any).preferredMode || (lead as any).program || match.mode || match.preferredMode || match.program || "",
            program: (lead as any).program || (lead as any).preferredMode || match.program || "",
            preferredBatch: (lead as any).preferredBatch || (lead as any).batch || match.preferredBatch || match.batch || "",
            batch: (lead as any).batch || (lead as any).preferredBatch || match.batch || match.preferredBatch || "",
            specialization: (lead as any).specialization || match.specialization || "",
            qualification: (lead as any).qualification || (lead as any).highestQualification || match.qualification || match.highestQualification || "",
            passingYear: (lead as any).passingYear || match.passingYear || "",
            percentage: (lead as any).percentage || match.percentage || "",
            telecaller: lead.telecaller || (lead as any).assignedTelecaller || match.telecaller || match.assignedTelecaller || "",
            assignedTelecaller: (lead as any).assignedTelecaller || lead.telecaller || match.assignedTelecaller || match.telecaller || "",
            counselor: (() => {
              const tele = lead.telecaller || (lead as any).assignedTelecaller || match.telecaller || match.assignedTelecaller || "";
              const coun = lead.counselor || match.counselor || "";
              if (coun && tele && coun.toLowerCase().trim() === tele.toLowerCase().trim()) return "Unassigned";
              return coun;
            })(),
            assignedTo: lead.assignedTo || match.assignedTo || "",
            status: lead.status || match.status || "Open",
            counselingDate: (lead as any).counselingDate || match.counselingDate,
            counselingMode: (lead as any).counselingMode || match.counselingMode,
          };
        }
      } catch (e) { }

      setCurrentLeadState(mergedLead);
      setIsCounselingCompleted(
        (mergedLead.status as string) === "Admission Ready" ||
        (mergedLead.status as string) === "Counseling Completed" ||
        (mergedLead.status as string) === "Hot / Interested" ||
        (mergedLead.status as string) === "Converted"
      );

      // Async fetch lead details from backend to ensure freshest data across panels
      const targetId = lead.id || lead.leadId;
      if (targetId) {
        apiFetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/leads/${targetId}`)
          .then((res) => (res.ok ? res.json() : null))
          .then((json) => {
            if (json && json.success && json.data) {
              const b = json.data;
              setCurrentLeadState((prev) => {
                const newTele = (b.telecaller && b.telecaller !== "Unassigned") ? b.telecaller : (prev.telecaller || "Unassigned");
                let newCoun = (b.counselor && b.counselor !== "Unassigned") ? b.counselor : (prev.counselor || "Unassigned");
                if (newCoun && newTele && newCoun.toLowerCase().trim() === newTele.toLowerCase().trim()) {
                  newCoun = "Unassigned";
                }
                return {
                  ...prev,
                  ...b,
                  specialization: b.specialization || (prev as any).specialization || "",
                  program: b.program || (prev as any).program || "",
                  fatherName: b.fatherName || b.parentName || (prev as any).fatherName || (prev as any).parentName || "",
                  motherName: b.motherName || (prev as any).motherName || "",
                  parentName: b.parentName || b.fatherName || (prev as any).parentName || (prev as any).fatherName || "",
                  dateOfBirth: b.dateOfBirth || (prev as any).dateOfBirth || "",
                  gender: b.gender || (prev as any).gender || "",
                  address: b.address || (prev as any).address || "",
                  email: (b.email && b.email !== "-") ? b.email : prev.email,
                  leadSource: b.leadSource || prev.leadSource || "-",
                  interestedCourse: b.interestedCourse || prev.interestedCourse || "-",
                  course: b.course || b.interestedCourse || (prev as any).course || prev.interestedCourse || "-",
                  preferredMode: b.preferredMode || b.mode || b.program || (prev as any).preferredMode || (prev as any).mode || (prev as any).program || "",
                  preferredBatch: b.preferredBatch || b.batch || (prev as any).preferredBatch || (prev as any).batch || "",
                  batch: b.batch || b.preferredBatch || (prev as any).batch || (prev as any).preferredBatch || "",
                  telecaller: newTele,
                  assignedTelecaller: newTele,
                  counselor: newCoun,
                  status: b.status || prev.status,
                };
              });
            }
          })
          .catch(() => null);
      }
    }
  }, [lead]);

  useEffect(() => {
    const handleSync = () => {
      if (!currentLeadState?.id && !currentLeadState?.leadId) return;
      try {
        const storedLeads = JSON.parse(localStorage.getItem("system_leads_list") || "[]");
        const match = storedLeads.find(
          (sl: any) =>
            (currentLeadState.id && (sl.id === currentLeadState.id || sl.leadId === currentLeadState.id)) ||
            (currentLeadState.leadId && (sl.id === currentLeadState.leadId || sl.leadId === currentLeadState.leadId)) ||
            (currentLeadState.mobile && (sl.mobile || "").replace(/[^\d]/g, "") === (currentLeadState.mobile || "").replace(/[^\d]/g, ""))
        );
        const statusMap = JSON.parse(localStorage.getItem("crm_reassigned_status_map") || "{}");
        const mappedStatus = (currentLeadState.id && statusMap[currentLeadState.id]) || (currentLeadState.leadId && statusMap[currentLeadState.leadId]) || (match ? statusMap[match.id] || statusMap[match.leadId] : null);

        if (match || mappedStatus) {
          setCurrentLeadState((prev) => {
            const syncTele = match?.telecaller || match?.assignedTelecaller || (prev as any)?.telecaller || "Unassigned";
            let syncCoun = match?.counselor || (prev as any)?.counselor || "Unassigned";
            if (syncCoun && syncTele && syncCoun !== "Unassigned" && syncTele !== "Unassigned" && syncCoun.toLowerCase().trim() === syncTele.toLowerCase().trim()) {
              syncCoun = "Unassigned";
            }
            return {
              ...prev,
              ...(match || {}),
              status: mappedStatus || match?.status || prev.status,
              telecaller: syncTele,
              assignedTelecaller: syncTele,
              counselor: syncCoun,
              fatherName: match?.fatherName || match?.parentName || (prev as any).fatherName || (prev as any).parentName || "",
              motherName: match?.motherName || (prev as any).motherName || "",
              parentName: match?.parentName || match?.fatherName || (prev as any).parentName || (prev as any).fatherName || "",
              dateOfBirth: match?.dateOfBirth || (prev as any).dateOfBirth || "",
              gender: match?.gender || (prev as any).gender || "",
              address: match?.address || (prev as any).address || "",
              email: (match?.email && match?.email !== "-") ? match.email : prev.email,
              leadSource: match?.leadSource || prev.leadSource || "-",
              interestedCourse: match?.interestedCourse || prev.interestedCourse || "-",
              course: match?.course || match?.interestedCourse || (prev as any).course || prev.interestedCourse || "-",
              preferredMode: match?.preferredMode || match?.mode || match?.program || (prev as any).preferredMode || (prev as any).mode || (prev as any).program || "",
              program: match?.program || (prev as any).program || "",
              specialization: match?.specialization || (prev as any).specialization || "",
              preferredBatch: match?.preferredBatch || match?.batch || (prev as any).preferredBatch || (prev as any).batch || "",
              batch: match?.batch || match?.preferredBatch || (prev as any).batch || (prev as any).preferredBatch || "",
            };
          });
        }

        const targetId = currentLeadState.id || currentLeadState.leadId;
        if (targetId) {
          apiFetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/leads/${targetId}`)
            .then((res) => (res.ok ? res.json() : null))
            .then((json) => {
              if (json && json.success && json.data) {
                const b = json.data;
                setCurrentLeadState((prev) => {
                  const newTele = (b.telecaller && b.telecaller !== "Unassigned") ? b.telecaller : (prev.telecaller || "Unassigned");
                  let newCoun = (b.counselor && b.counselor !== "Unassigned") ? b.counselor : (prev.counselor || "Unassigned");
                  if (newCoun && newTele && newCoun.toLowerCase().trim() === newTele.toLowerCase().trim()) {
                    newCoun = "Unassigned";
                  }
                  return {
                    ...prev,
                    ...b,
                    specialization: b.specialization || (prev as any).specialization || "",
                    program: b.program || (prev as any).program || "",
                    fatherName: b.fatherName || b.parentName || (prev as any).fatherName || (prev as any).parentName || "",
                    motherName: b.motherName || (prev as any).motherName || "",
                    parentName: b.parentName || b.fatherName || (prev as any).parentName || (prev as any).fatherName || "",
                    dateOfBirth: b.dateOfBirth || (prev as any).dateOfBirth || "",
                    gender: b.gender || (prev as any).gender || "",
                    address: b.address || (prev as any).address || "",
                    email: (b.email && b.email !== "-") ? b.email : prev.email,
                    leadSource: b.leadSource || prev.leadSource || "-",
                    interestedCourse: b.interestedCourse || prev.interestedCourse || "-",
                    course: b.course || b.interestedCourse || (prev as any).course || prev.interestedCourse || "-",
                    preferredMode: b.preferredMode || b.mode || b.program || (prev as any).preferredMode || (prev as any).mode || (prev as any).program || "",
                    preferredBatch: b.preferredBatch || b.batch || (prev as any).preferredBatch || (prev as any).batch || "",
                    batch: b.batch || b.preferredBatch || (prev as any).batch || (prev as any).preferredBatch || "",
                    telecaller: newTele,
                    assignedTelecaller: newTele,
                    counselor: newCoun,
                    status: b.status || prev.status,
                  };
                });
              }
            })
            .catch(() => null);
        }
      } catch (e) { }
    };
    window.addEventListener("leads_updated", handleSync);
    window.addEventListener("admissions_updated", handleSync);
    window.addEventListener("counseling_updated", handleSync);
    window.addEventListener("storage", handleSync);
    window.addEventListener("focus", handleSync);
    return () => {
      window.removeEventListener("leads_updated", handleSync);
      window.removeEventListener("admissions_updated", handleSync);
      window.removeEventListener("counseling_updated", handleSync);
      window.removeEventListener("storage", handleSync);
      window.removeEventListener("focus", handleSync);
    };
  }, [currentLeadState?.id, currentLeadState?.leadId]);

  // Modal Visibility States
  const [isTransferModalOpen, setIsTransferModalOpen] = useState<boolean>(false);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState<boolean>(false);
  const [isScheduleCounselingModalOpen, setIsScheduleCounselingModalOpen] = useState<boolean>(false);
  const [isWizardOpen, setIsWizardOpen] = useState<boolean>(false);

  // Form Inputs for Modals
  const [counselingDateInput, setCounselingDateInput] = useState<string>(() =>
    new Date(Date.now() + 86400000).toISOString().split("T")[0]
  );
  const [counselingTimeInput, setCounselingTimeInput] = useState<string>("11:00 AM");
  const [counselingModeInput, setCounselingModeInput] = useState<string>("In-Person Campus Visit");
  const [counselingNotesInput, setCounselingNotesInput] = useState<string>("");
  const [counselingCounselorInput, setCounselingCounselorInput] = useState<string>("");
  const [counselingCounselorIdInput, setCounselingCounselorIdInput] = useState<string>("");
  const [counselingBatchInput, setCounselingBatchInput] = useState<string>(
    (currentLeadState as any).preferredBatch || (currentLeadState as any).batch || ""
  );
  const [allMasterBatches, setAllMasterBatches] = useState<AcademicBatchMaster[]>(() =>
    getStoredAcademicBatchObjects()
  );
  const [counselorOptions, setCounselorOptions] = useState<BranchCounselorOption[]>([]);

  useEffect(() => {
    const handleUpdate = () => {
      setAllMasterBatches(getStoredAcademicBatchObjects());
    };
    window.addEventListener("crm_masters_updated", handleUpdate);
    return () => window.removeEventListener("crm_masters_updated", handleUpdate);
  }, []);

  const batchOptions = useMemo(() => {
    const course = (currentLeadState as any).interestedCourse || (currentLeadState as any).course;
    const activeBatches = allMasterBatches.filter(
      (b) => (b.status || "Active").toLowerCase() === "active"
    );
    if (activeBatches.length === 0) return [];
    const matched = activeBatches.filter((b) => isCourseMatching(b.course, course));
    const target = matched.length > 0 ? matched : activeBatches;
    return Array.from(new Set(target.map((b) => b.batchName || b.name || b.code).filter(Boolean) as string[]));
  }, [allMasterBatches, (currentLeadState as any)?.interestedCourse, (currentLeadState as any)?.course]);

  useEffect(() => {
    if (batchOptions.length > 0 && (!counselingBatchInput || !batchOptions.includes(counselingBatchInput))) {
      setCounselingBatchInput(batchOptions[0]);
    }
  }, [batchOptions]);

  useEffect(() => {
    const targetBranchArg = isSuperAdmin ? (currentLeadState as any).branchId || currentLeadState.branch : undefined;
    fetchBranchCounselorsApi(targetBranchArg)
      .then((counselors) => {
        if (counselors.length > 0) {
          setCounselorOptions(counselors);
          setCounselingCounselorIdInput((prev) => prev || counselors[0].id);
          setCounselingCounselorInput((prev) => prev || counselors[0].name);
        }
      })
      .catch(() => null);

    const fetchBatches = async () => {
      try {
        const fetched = await fetchAcademicBatchesList();
        if (fetched && Array.isArray(fetched) && fetched.length > 0) {
          setAllMasterBatches(fetched);
        } else {
          setAllMasterBatches(getStoredAcademicBatchObjects());
        }
      } catch (e) {
        console.warn("Failed fetching batches in lead details:", e);
        setAllMasterBatches(getStoredAcademicBatchObjects());
      }
    };
    fetchBatches();
  }, []);

  // Real backend tab data states
  const [timelineData, setTimelineData] = useState<any[]>([]);
  const [timelineFilter, setTimelineFilter] = useState<string>("ALL");
  const [newTimelineType, setNewTimelineType] = useState<string>("Call Log");
  const [newTimelineNote, setNewTimelineNote] = useState<string>("");
  const [followupsData, setFollowupsData] = useState<any[]>([]);
  const [counselingData, setCounselingData] = useState<any[]>([]);
  const [meetingsData, setMeetingsData] = useState<any[]>([]);
  const [documentsData, setDocumentsData] = useState<any[]>([]);
  const [activityLogsData, setActivityLogsData] = useState<any[]>([]);
  const [loadingTab, setLoadingTab] = useState<boolean>(false);

  // Fetch backend data for tabs when switching tabs and on real-time sync events
  useEffect(() => {
    const fetchTabBackendData = async () => {
      const leadId = currentLeadState.id || currentLeadState.leadId || "1";
      setLoadingTab(true);
      try {
        if (activeTab === "Timeline") {
          const events = await fetchLeadTimelineApi(leadId);
          setTimelineData(events);
        } else if (activeTab === "Follow-ups") {
          const flps = await fetchLeadFollowupsApi(leadId);
          setFollowupsData(flps);
        } else if (activeTab === "Counseling") {
          const sessions = await fetchLeadCounselingApi(leadId);
          setCounselingData(sessions);
        } else if (activeTab === "Meetings") {
          const res = await apiFetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/leads/${leadId}/meetings`).catch(() => null);
          if (res && res.ok) {
            const json = await res.json().catch(() => null);
            if (json && json.success) setMeetingsData(json.data || []);
          }
        } else if (activeTab === "Documents") {
          const res = await apiFetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/leads/${leadId}/documents`).catch(() => null);
          if (res && res.ok) {
            const json = await res.json().catch(() => null);
            if (json && json.success) setDocumentsData(json.data || []);
          }
        } else if (activeTab === "Activity Logs") {
          const res = await apiFetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/leads/${leadId}/activity-logs`).catch(() => null);
          if (res && res.ok) {
            const json = await res.json().catch(() => null);
            if (json && json.success) setActivityLogsData(json.data || []);
          }
        }
      } catch (err) {
        console.error("Backend fetch for lead tab failed:", err);
      } finally {
        setLoadingTab(false);
      }
    };

    fetchTabBackendData();

    const handleTabRefresh = () => {
      void fetchTabBackendData();
    };

    window.addEventListener("counseling_updated", handleTabRefresh);
    window.addEventListener("followups_updated", handleTabRefresh);
    window.addEventListener("leads_updated", handleTabRefresh);
    window.addEventListener("crm_activity_logged", handleTabRefresh);
    window.addEventListener("focus", handleTabRefresh);

    return () => {
      window.removeEventListener("counseling_updated", handleTabRefresh);
      window.removeEventListener("followups_updated", handleTabRefresh);
      window.removeEventListener("leads_updated", handleTabRefresh);
      window.removeEventListener("crm_activity_logged", handleTabRefresh);
      window.removeEventListener("focus", handleTabRefresh);
    };
  }, [activeTab, currentLeadState.id, currentLeadState.leadId]);

  // Action Handler 1: Transfer Counselor or Telecaller
  const handleConfirmReassign = (leadId: string, newCounselor: string, notes: string, targetRole?: "TELECALLER" | "COUNSELOR") => {
    const staffList = typeof window !== "undefined" ? JSON.parse(localStorage.getItem("system_users_list") || localStorage.getItem("crm_staff_members") || "[]") : [];
    const foundStaff = staffList.find((s: any) => s.name?.toLowerCase().trim() === newCounselor.toLowerCase().trim() || s.id === newCounselor);
    const roleStr = `${foundStaff?.role || ""} ${(foundStaff as any)?.designation || ""} ${(foundStaff as any)?.roleTemplate || ""} ${(foundStaff as any)?.permissionTemplate?.name || ""}`.toLowerCase();
    const isTele = targetRole === "TELECALLER" || (targetRole !== "COUNSELOR" && (roleStr.includes("tele") || newCounselor.toLowerCase().includes("arun") || newCounselor.toLowerCase().includes("vishnu")));
    const updated = {
      ...currentLeadState,
      assignedTo: newCounselor,
      ...(isTele
        ? {
          telecaller: newCounselor,
          assignedTelecaller: newCounselor,
          counselor: currentLeadState.counselor && currentLeadState.counselor.toLowerCase().trim() !== newCounselor.toLowerCase().trim() ? currentLeadState.counselor : "Unassigned",
        }
        : {
          counselor: newCounselor,
          telecaller: currentLeadState.telecaller || "Unassigned",
          assignedTelecaller: currentLeadState.assignedTelecaller || currentLeadState.telecaller || "Unassigned",
        }
      ),
    };
    setCurrentLeadState(updated);
    if (onUpdateLead) onUpdateLead(updated);
    toast.success(`Lead ${currentLeadState.leadId} assigned to ${newCounselor}!`);
  };

  // Action Handler 3: Schedule Counseling
  const handleConfirmScheduleCounseling = async () => {
    const sDate = counselingDateInput || new Date().toISOString().split("T")[0];
    const sMode = counselingModeInput || "In-Person Campus Visit";
    const sNotes = counselingNotesInput || "Course Counseling";
    const selectedCounObj = counselorOptions.find((c) => c.id === counselingCounselorIdInput) || counselorOptions[0];
    const counselorName = selectedCounObj?.name || counselingCounselorInput || "Ram s";
    const sBatch = counselingBatchInput || (currentLeadState as any).preferredBatch || (currentLeadState as any).batch || "";

    const updatedLead = {
      ...currentLeadState,
      status: "Counseling Scheduled" as any,
      assignedTo: counselorName,
      counselor: counselorName,
      batch: sBatch,
      preferredBatch: sBatch,
      followUpDate: sDate,
      counselingDate: sDate,
      counselingMode: sMode,
      notes: sNotes
    };

    // Persist counseling session to PostgreSQL backend
    if (typeof window !== "undefined") {
      try {
        const leadIdVal = currentLeadState.id || currentLeadState.leadId;
        await apiFetch(`${CRM_API_BASE}/leads/${encodeURIComponent(leadIdVal)}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: "Counseling Scheduled",
            syncFollowup: false,
            assignedTo: counselorName,
            counselor: counselorName,
            batch: sBatch,
            preferredBatch: sBatch,
            counselingDate: sDate,
            counselingMode: sMode,
            remarks: sNotes,
          }),
        }).catch(() => null);

        const scheduled = await scheduleCounselingSessionApi({
          leadId: leadIdVal,
          date: sDate,
          time: counselingTimeInput || "11:00 AM",
          mode: sMode,
          counselorId: selectedCounObj?.id,
          counselor: counselorName,
          interestedCourse: currentLeadState.interestedCourse,
          remarks: sNotes,
        });
        if (!scheduled) {
          toast.error("Failed to schedule counseling session on server");
          return;
        }
        setCounselingData((prev) => [scheduled, ...prev.filter((c: any) => c.id !== scheduled.id)]);

        if (sMode.toLowerCase().includes("online") || sMode.toLowerCase().includes("video")) {
          const mLink = (scheduled as any)?.counselingNotes?.meetingLink || `https://meet.google.com/${Math.random().toString(36).substring(2, 5)}-${Math.random().toString(36).substring(2, 6)}-${Math.random().toString(36).substring(2, 5)}`;
          const rawPhone = (currentLeadState as any).whatsapp || currentLeadState.mobile;
          if (rawPhone && rawPhone !== "-") {
            sendWhatsAppMeetingTemplateInvite({
              phone: rawPhone,
              studentName: currentLeadState.studentName || "Student",
              course: currentLeadState.interestedCourse || (currentLeadState as any).course || "BBA",
              date: sDate,
              time: counselingTimeInput || "11:00 AM",
              counselorName,
              meetingLink: mLink,
              branchName: (currentLeadState as any).branch || "V-TECH SOLUTIONS",
              branchId: (currentLeadState as any).branchId || (currentLeadState as any).branch || "7f258702-b58d-4e7c-b08f-710c359250aa",
            });
          }
        }

        window.dispatchEvent(new Event("counseling_updated"));
        window.dispatchEvent(new Event("leads_updated"));
      } catch (err) {
        console.error("Error saving scheduled counseling:", err);
        toast.error("Failed to schedule counseling session");
        return;
      }
    }

    setCurrentLeadState(updatedLead);
    if (onUpdateLead) onUpdateLead({ ...(updatedLead as any), _skipBackendUpdate: true });
    setIsScheduleCounselingModalOpen(false);
    toast.success(`Counseling scheduled for ${currentLeadState.studentName} with counselor ${counselorName} on ${sDate}!`);
  };

  // Action Handler 4: Complete Counseling (TOGGLE SELECT / UNSELECT)
  const handleCompleteCounseling = async () => {
    if (isCounselingCompleted) {
      // UNSELECT COUNSELING COMPLETED
      const updated = {
        ...currentLeadState,
        status: "Open" as any
      };
      setCurrentLeadState(updated);
      setIsCounselingCompleted(false);
      if (onUpdateLead) onUpdateLead(updated);
      toast.info("Counseling status unselected (reverted to Open/Pending).");
    } else {
      // SELECT COUNSELING COMPLETED
      try {
        await apiFetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/leads/${currentLeadState.id}/complete-counseling`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ notes: "Counseling session completed successfully." })
        });
      } catch (err) {
        console.error(err);
      }

      const updated = {
        ...currentLeadState,
        status: "Admission Ready" as any
      };
      setCurrentLeadState(updated);
      setIsCounselingCompleted(true);
      if (onUpdateLead) onUpdateLead(updated);

      toast.success("Counseling marked as Completed! Status updated to Admission Ready.");
    }
  };

  // Convert Lead Click Handler (Disabled if Lead is Lost, Counseling Scheduled, or Already Admission Ready / Converted)
  const handleConvertLeadClick = () => {
    if (isLeadLost) {
      toast.error(`Lead ${currentLeadState.leadId} is marked as Lost/Closed and cannot be converted.`);
      return;
    }

    if (isCounselingScheduled) {
      toast.info(`Lead ${currentLeadState.leadId} is already scheduled for counseling and cannot be converted yet.`);
      return;
    }

    if (isLeadAdmissionOrConverted) {
      toast.info(`Lead ${currentLeadState.leadId} has already completed counseling and is in admission stage.`);
      if (onNavigateToAdmissions) onNavigateToAdmissions();
      return;
    }

    setIsWizardOpen(true);
  };

  const handleAddTimelineNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTimelineNote.trim()) return;

    const leadId = currentLeadState.id || currentLeadState.leadId || "1";
    const timestampStr = new Date().toLocaleString("en-US", {
      month: "short",
      day: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

    const noteText = newTimelineNote.trim();
    const ok = await addLeadTimelineNoteApi(leadId, {
      type: newTimelineType === "Call Log" ? "FOLLOWUP" : "NOTE",
      event: newTimelineType,
      description: noteText,
    });

    if (!ok) {
      toast.error("Failed to save timeline activity to server");
      return;
    }

    setNewTimelineNote("");
    const refreshed = await fetchLeadTimelineApi(leadId);
    setTimelineData(refreshed);
    toast.success("Activity persisted to timeline!");
  };

  const getTimelineNodeStyle = (type?: string) => {
    switch (type) {
      case "CREATED":
        return {
          nodeBg: "bg-emerald-500 text-white",
          icon: <UserPlus className="h-3.5 w-3.5" />,
          badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
          label: "Ingestion",
        };
      case "ASSIGNED_TELECALLER":
        return {
          nodeBg: "bg-indigo-600 text-white",
          icon: <Headphones className="h-3.5 w-3.5" />,
          badge: "bg-blue-50 text-blue-700 border-blue-200",
          label: "Telecaller",
        };
      case "ASSIGNED_COUNSELOR":
        return {
          nodeBg: "bg-purple-600 text-white",
          icon: <GraduationCap className="h-3.5 w-3.5" />,
          badge: "bg-purple-50 text-purple-700 border-purple-200",
          label: "Counselor",
        };
      case "UNASSIGNED":
        return {
          nodeBg: "bg-amber-500 text-white",
          icon: <Clock className="h-3.5 w-3.5" />,
          badge: "bg-amber-50 text-amber-700 border-amber-200",
          label: "Pending",
        };
      case "COUNSELING_SCHEDULED":
        return {
          nodeBg: "bg-indigo-600 text-white",
          icon: <Calendar className="h-3.5 w-3.5" />,
          badge: "bg-indigo-50 text-indigo-700 border-indigo-200",
          label: "Counseling",
        };
      case "COUNSELING_COMPLETED":
        return {
          nodeBg: "bg-teal-600 text-white",
          icon: <CheckCircle2 className="h-3.5 w-3.5" />,
          badge: "bg-teal-50 text-teal-700 border-teal-200",
          label: "Outcome",
        };
      case "FOLLOWUP":
        return {
          nodeBg: "bg-sky-500 text-white",
          icon: <PhoneCall className="h-3.5 w-3.5" />,
          badge: "bg-sky-50 text-sky-700 border-sky-200",
          label: "Follow-up",
        };
      case "CONVERTED":
        return {
          nodeBg: "bg-emerald-600 text-white",
          icon: <Award className="h-3.5 w-3.5" />,
          badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
          label: "Admission",
        };
      case "DUPLICATE":
        return {
          nodeBg: "bg-orange-500 text-white",
          icon: <Copy className="h-3.5 w-3.5" />,
          badge: "bg-orange-50 text-orange-700 border-orange-200",
          label: "Duplicate",
        };
      default:
        return {
          nodeBg: "bg-indigo-500 text-white",
          icon: <MessageSquare className="h-3.5 w-3.5" />,
          badge: "bg-slate-100 text-slate-700 border-slate-200",
          label: "Activity",
        };
    }
  };

  const filteredTimeline = timelineData.filter((item) => {
    if (timelineFilter === "ALL") return true;
    if (timelineFilter === "ASSIGNMENT")
      return item.type === "ASSIGNED_TELECALLER" || item.type === "ASSIGNED_COUNSELOR" || item.type === "UNASSIGNED";
    if (timelineFilter === "COUNSELING")
      return item.type === "COUNSELING_SCHEDULED" || item.type === "COUNSELING_COMPLETED" || item.type === "CONVERTED";
    if (timelineFilter === "FOLLOWUP")
      return item.type === "FOLLOWUP";
    if (timelineFilter === "NOTE")
      return item.type === "NOTE" || !item.type;
    return true;
  });

  const tabs = [
    "Overview",
    "Timeline",
    "Follow-ups",
    "Counseling",
    "Meetings",
    "Documents",
    "Activity Logs"
  ];

  return (
    <div className="space-y-6 bg-[#f8f9fc] min-h-screen p-2 sm:p-4 w-full max-w-full min-w-0 overflow-x-hidden">

      {/* 1. TOP HEADER & BACK NAVIGATION */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl text-slate-700 transition shadow-2xs cursor-pointer flex items-center gap-1 text-xs font-semibold"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Leads
          </button>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              Lead Details (View)
            </h1>
          </div>
        </div>

        {/* Top Right Quick Status Pill */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500 font-semibold">Lead Status:</span>
          <span className={`px-3 py-1 rounded-full text-xs font-bold border ${(currentLeadState.status as string) === "Converted"
            ? "bg-purple-50 text-purple-700 border-purple-200"
            : isLeadLost
              ? "bg-red-50 text-red-700 border-red-200"
              : (currentLeadState.status as string) === "Admission Ready" || isCounselingCompleted
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-slate-100 text-slate-700 border-slate-200"
            }`}>
            {currentLeadState.status || "-"}
          </span>
        </div>
      </div>

      {/* 2. STUDENT PROFILE HEADER CARD */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          {/* Avatar & Student Info */}
          <div className="flex items-start gap-4">
            <div className="h-16 w-16 rounded-2xl bg-gradient-to-tr from-indigo-600 to-purple-600 text-white flex items-center justify-center font-extrabold text-2xl shadow-md flex-shrink-0">
              {(currentLeadState.studentName || "S").charAt(0).toUpperCase()}
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-xl font-extrabold text-slate-900">{currentLeadState.studentName || "-"}</h2>
                {(currentLeadState.status as string) && (currentLeadState.status as string) !== "-" && (
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${(currentLeadState.status as string) === "Converted"
                    ? "bg-purple-50 text-purple-600 border-purple-200"
                    : isLeadLost
                      ? "bg-red-50 text-red-600 border-red-200"
                      : "bg-emerald-50 text-emerald-600 border-emerald-200"
                    }`}>
                    {currentLeadState.status}
                  </span>
                )}
              </div>

              {/* Subline 1: Lead ID, Phone, Email */}
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 font-medium pt-0.5">
                <span className="font-mono text-indigo-600 font-bold bg-indigo-50 px-2 py-0.5 rounded">
                  {currentLeadState.leadId || "-"}
                </span>
                {currentLeadState.mobile && currentLeadState.mobile !== "-" && (
                  <span className="flex items-center gap-1">
                    <Phone className="h-3.5 w-3.5 text-slate-400" /> {currentLeadState.mobile}
                  </span>
                )}
                {currentLeadState.email && currentLeadState.email !== "-" && (
                  <>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Mail className="h-3.5 w-3.5 text-slate-400" /> {currentLeadState.email}
                    </span>
                  </>
                )}
              </div>

              {/* Subline 2: Course, Source, Branch, Telecaller */}
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-medium">
                {currentLeadState.interestedCourse && (currentLeadState.interestedCourse as string) !== "-" && (
                  <>
                    <span className="font-semibold text-slate-800">
                      {currentLeadState.interestedCourse}
                      {(currentLeadState as any).specialization && (currentLeadState as any).specialization !== "-" ? ` (${(currentLeadState as any).specialization})` : ""}
                    </span>
                    <span>•</span>
                  </>
                )}
                {currentLeadState.leadSource && (currentLeadState.leadSource as string) !== "-" && (
                  <>
                    <span>{currentLeadState.leadSource}</span>
                    <span>•</span>
                  </>
                )}
                {currentLeadState.branch && currentLeadState.branch !== "-" && (
                  <>
                    <span>{currentLeadState.branch}</span>
                    <span>•</span>
                  </>
                )}
                <div className="flex items-center gap-1">
                  <span className="text-slate-400">Telecaller:</span>
                  <span className={currentLeadState.telecaller && currentLeadState.telecaller !== "Unassigned" ? "text-blue-700 font-semibold" : "text-slate-500 font-normal"}>
                    {currentLeadState.telecaller && currentLeadState.telecaller !== "Unassigned" ? currentLeadState.telecaller : "Unassigned"}
                  </span>
                </div>
                <span>•</span>
                <div className="flex items-center gap-1">
                  <span className="text-slate-400">Counselor:</span>
                  <span className={effectiveCounselorName !== "Unassigned" ? "text-purple-700 font-semibold" : "text-slate-500 font-normal"}>
                    {effectiveCounselorName}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Top Right Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* 1. EDIT BUTTON */}
            {canEditLead && (
              <button
                type="button"
                onClick={() => onEdit(currentLeadState)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-2xs transition flex items-center gap-1.5 cursor-pointer"
              >
                <Edit3 className="h-3.5 w-3.5" /> Edit
              </button>
            )}

            {/* 2. TRANSFER BUTTON */}
            {canAssignLeads && (
              <button
                type="button"
                onClick={() => setIsTransferModalOpen(true)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-2xs transition flex items-center gap-1.5 cursor-pointer"
              >
                <Share2 className="h-3.5 w-3.5" /> Transfer
              </button>
            )}


            {/* 4. CONVERT LEAD BUTTON (HIDDEN IF LEAD IS LOST, COUNSELING SCHEDULED, OR ALREADY ADMISSION READY / CONVERTED) */}
            {canConvertLead && !isLeadLost && !isCounselingScheduled && !isLeadAdmissionOrConverted && (
              <button
                type="button"
                onClick={handleConvertLeadClick}
                className="px-4 py-2 rounded-xl text-white text-xs font-bold shadow-md transition flex items-center gap-1.5 cursor-pointer bg-[#635BDB] hover:bg-[#5249e0] shadow-indigo-500/20"
              >
                <CheckCircle className="h-4 w-4" /> Convert Lead
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 3. NAVIGATION TABS BAR */}
      <div className="border-b border-slate-200 overflow-x-auto scrollbar-none">
        <div className="flex items-center gap-8 min-w-max pb-0.5">
          {tabs.map((tab) => {
            const isActive = activeTab === tab;
            return (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`pb-3 pt-1 text-xs transition-all cursor-pointer font-bold border-b-2 ${isActive
                  ? "border-[#635BDB] text-[#635BDB]"
                  : "border-transparent text-slate-500 hover:text-slate-800"
                  }`}
              >
                {tab}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. CONTENT SECTIONS GRID (OVERVIEW TAB) */}
      {activeTab === "Overview" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">

          {/* CARD 1: BASIC INFORMATION */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
              <User className="h-4 w-4 text-indigo-600" /> Basic Information
            </h3>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between items-start">
                <span className="text-slate-500 font-medium">Full Name</span>
                <span className="font-bold text-slate-900 text-right">{currentLeadState.studentName || "-"}</span>
              </div>

              <div className="flex justify-between items-start">
                <span className="text-slate-500 font-medium">Father Name</span>
                <span className="font-semibold text-slate-800 text-right">{(currentLeadState as any).fatherName || (currentLeadState as any).parentName || "-"}</span>
              </div>

              <div className="flex justify-between items-start">
                <span className="text-slate-500 font-medium">Mother Name</span>
                <span className="font-semibold text-slate-800 text-right">{(currentLeadState as any).motherName || "-"}</span>
              </div>

              <div className="flex justify-between items-start">
                <span className="text-slate-500 font-medium">Mobile</span>
                <span className="font-mono font-semibold text-slate-800 text-right">{currentLeadState.mobile || "-"}</span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">WhatsApp</span>
                {(() => {
                  const waNumber = (currentLeadState as any).whatsapp || (currentLeadState.mobile && currentLeadState.mobile !== "-" ? currentLeadState.mobile : "-");
                  const hasValidNumber = waNumber && waNumber !== "-";
                  return hasValidNumber ? (
                    <button
                      type="button"
                      onClick={handleOpenWhatsApp}
                      className="font-mono font-semibold text-emerald-600 text-right hover:text-emerald-700 hover:underline flex items-center gap-1.5 cursor-pointer transition-colors group"
                      title="Click to open CRM WhatsApp chat"
                    >
                      <span>{waNumber}</span>
                      <WhatsAppIcon className="h-3.5 w-3.5 text-[#25D366] transition-transform group-hover:scale-110" />
                    </button>
                  ) : (
                    <span className="font-mono font-semibold text-slate-400 text-right">-</span>
                  );
                })()}
              </div>

              <div className="flex justify-between items-start">
                <span className="text-slate-500 font-medium">Email</span>
                <span className="font-semibold text-slate-800 text-right truncate max-w-[140px]">{currentLeadState.email || "-"}</span>
              </div>

              <div className="flex justify-between items-start">
                <span className="text-slate-500 font-medium">Date of Birth</span>
                <span className="font-semibold text-slate-800 text-right">{(currentLeadState as any).dateOfBirth || "-"}</span>
              </div>

              <div className="flex justify-between items-start">
                <span className="text-slate-500 font-medium">Gender</span>
                <span className="font-semibold text-slate-800 text-right">{(currentLeadState as any).gender || "-"}</span>
              </div>

              <div className="pt-2 border-t border-slate-100">
                <span className="text-slate-500 font-medium block mb-1">Address</span>
                <span className="text-slate-700 leading-normal block text-[11px] font-medium bg-slate-50 p-2 rounded-xl border border-slate-100">
                  {(currentLeadState as any).address || "-"}
                </span>
              </div>
            </div>
          </div>

          {/* CARD 2: COURSE INTEREST */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-indigo-600" /> Course Interest
            </h3>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between items-start">
                <span className="text-slate-500 font-medium">Interested Course</span>
                <span className="font-bold text-indigo-600 text-right">{currentLeadState.interestedCourse || "-"}</span>
              </div>

              <div className="flex justify-between items-start">
                <span className="text-slate-500 font-medium">Specialization</span>
                <span className="font-semibold text-slate-800 text-right">{(currentLeadState as any).specialization || "-"}</span>
              </div>

              <div className="flex justify-between items-start">
                <span className="text-slate-500 font-medium">Preferred Branch</span>
                <span className="font-semibold text-slate-800 text-right">{(currentLeadState as any).preferredBranch || currentLeadState.branch || "-"}</span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">Academic Batch</span>
                {(() => {
                  const batchVal = (currentLeadState as any).preferredBatch || (currentLeadState as any).batch;
                  return batchVal && batchVal !== "-" ? (
                    <span className="font-bold text-indigo-700 bg-indigo-50 border border-indigo-200/80 px-2 py-0.5 rounded-lg text-[11px]">
                      {batchVal}
                    </span>
                  ) : (
                    <span className="font-semibold text-slate-400 text-right">-</span>
                  );
                })()}
              </div>

              <div className="flex justify-between items-start">
                <span className="text-slate-500 font-medium">Preferred Mode</span>
                <span className="font-semibold text-slate-800 text-right">{(currentLeadState as any).preferredMode || (currentLeadState as any).mode || (currentLeadState as any).program || "-"}</span>
              </div>

              <div className="flex justify-between items-start">
                <span className="text-slate-500 font-medium">Budget Range</span>
                <span className="font-semibold text-slate-800 text-right">{(currentLeadState as any).budgetRange || "-"}</span>
              </div>

              <div className="flex justify-between items-start">
                <span className="text-slate-500 font-medium">Scholarship Required</span>
                <span className="font-semibold text-slate-800 text-right">
                  {(currentLeadState as any).scholarshipRequired ? "Yes" : "-"}
                </span>
              </div>
            </div>
          </div>

          {/* CARD 3: LEAD INFORMATION */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
              <Tag className="h-4 w-4 text-indigo-600" /> Lead Information
            </h3>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between items-start">
                <span className="text-slate-500 font-medium">Lead Source</span>
                <span className="font-bold text-slate-800 text-right">{currentLeadState.leadSource || "-"}</span>
              </div>

              <div className="flex justify-between items-start">
                <span className="text-slate-500 font-medium">Campaign</span>
                <span className="font-semibold text-slate-800 text-right">{(currentLeadState as any).campaign || "-"}</span>
              </div>

              <div className="flex justify-between items-start">
                <span className="text-slate-500 font-medium">Assigned Telecaller</span>
                <span className={`text-right font-medium ${currentLeadState.telecaller && currentLeadState.telecaller !== "Unassigned" ? "font-semibold text-blue-700" : "text-slate-500"}`}>
                  {currentLeadState.telecaller && currentLeadState.telecaller !== "Unassigned" ? currentLeadState.telecaller : "Unassigned"}
                </span>
              </div>

              <div className="flex justify-between items-start">
                <span className="text-slate-500 font-medium">Assigned Counselor</span>
                <span className={`text-right font-medium ${effectiveCounselorName !== "Unassigned" ? "font-semibold text-purple-700" : "text-slate-500"}`}>
                  {effectiveCounselorName}
                </span>
              </div>

              <div className="flex justify-between items-start">
                <span className="text-slate-500 font-medium">Lead Status</span>
                <span className="font-bold text-emerald-600 text-right">{currentLeadState.status || "-"}</span>
              </div>

              <div className="flex justify-between items-start">
                <span className="text-slate-500 font-medium">Priority</span>
                <span className="font-bold text-rose-500 text-right">{currentLeadState.priority || "-"}</span>
              </div>

              <div className="flex justify-between items-start">
                <span className="text-slate-500 font-medium">Lead Created</span>
                <span className="font-medium text-slate-700 text-right">{currentLeadState.createdDate || "-"}</span>
              </div>

              <div className="flex justify-between items-start">
                <span className="text-slate-500 font-medium">Last Contacted</span>
                <span className="font-medium text-slate-700 text-right">{(currentLeadState as any).lastContacted || "-"}</span>
              </div>

              <div className="flex justify-between items-start pt-1 border-t border-slate-100">
                <span className="text-slate-500 font-medium">Next Follow-up</span>
                <span className="font-mono font-bold text-indigo-600 text-right">{currentLeadState.followUpDate || "-"}</span>
              </div>
            </div>
          </div>

          {/* CARD 4: QUICK ACTIONS & COUNSELING BUTTONS */}
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs space-y-3">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Quick Actions</h3>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={handleOpenWhatsApp}
                  className="w-full py-2 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-2 cursor-pointer shadow-2xs active:scale-[0.99]"
                  title="Open chat in CRM WhatsApp"
                >
                  <WhatsAppIcon className="h-3.5 w-3.5 text-[#25D366]" />
                  <span>CRM WhatsApp</span>
                </button>

                {/* SCHEDULE FOLLOW-UP BUTTON */}
                {canCreateFollowup && !isLeadLost && !isLeadAdmissionOrConverted && (
                  <button
                    type="button"
                    onClick={() => setIsScheduleModalOpen(true)}
                    className="w-full py-2 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Clock className="h-3.5 w-3.5 text-indigo-600" /> Schedule Follow-up
                  </button>
                )}

                {/* SCHEDULE COUNSELING BUTTON */}
                {canScheduleCounseling && (
                  <button
                    type="button"
                    onClick={() => setIsScheduleCounselingModalOpen(true)}
                    className="w-full py-2 bg-purple-50 hover:bg-purple-100 border border-purple-200 text-purple-700 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Calendar className="h-3.5 w-3.5 text-purple-600" /> Schedule Counseling
                  </button>
                )}
              </div>
            </div>

            {/* Upcoming Follow-up Card */}
            <div className="bg-indigo-50/60 border border-indigo-200/80 rounded-2xl p-4 space-y-2">
              <div className="text-[11px] font-bold text-indigo-900 uppercase tracking-wider flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-indigo-600" /> Upcoming Follow-up
              </div>
              <div className="text-xs font-bold text-slate-800">{currentLeadState.followUpDate || "No scheduled follow-up"}</div>
              <p className="text-[11px] text-slate-500 font-medium">Assigned: {currentLeadState.assignedTo || "Unassigned"}</p>
            </div>
          </div>

        </div>
      )}

      {/* TABS 2-7: BACKEND DATA VIEWS */}
      {activeTab !== "Overview" && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs min-h-[300px]">
          <h3 className="text-sm font-bold text-slate-900 mb-4">{activeTab} Details</h3>

          {loadingTab ? (
            <div className="py-12 text-center text-slate-400 font-medium">Loading {activeTab} data...</div>
          ) : activeTab === "Timeline" ? (
            <div className="space-y-6">
              {/* TIMELINE TOP ACTION & QUICK LOG FORM */}
              <div className="p-4 bg-gradient-to-r from-slate-50 via-indigo-50/20 to-blue-50/20 rounded-2xl border border-slate-200/80 shadow-2xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                  <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-xl bg-indigo-600/10 text-indigo-600 flex items-center justify-center font-bold">
                      <Clock className="h-4 w-4 text-indigo-600" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">Lead Journey Timeline & History</h4>
                      <p className="text-[11px] text-slate-500">Chronological history of interactions, assignments, and status updates</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-indigo-100 text-indigo-700 border border-indigo-200">
                      {filteredTimeline.length} Event{filteredTimeline.length !== 1 ? "s" : ""}
                    </span>
                  </div>
                </div>

                {/* Quick Add Timeline Event Form */}
                <form onSubmit={handleAddTimelineNote} className="flex flex-col sm:flex-row gap-2">
                  <select
                    value={newTimelineType}
                    onChange={(e) => setNewTimelineType(e.target.value)}
                    className="sm:w-44 px-3 py-2 text-xs font-medium bg-white rounded-xl border border-slate-200 text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-2xs cursor-pointer"
                  >
                    <option value="Call Log">📞 Call Logged</option>
                    <option value="WhatsApp Note">💬 WhatsApp Note</option>
                    <option value="Follow-up Note">⏱️ Follow-up Note</option>
                    <option value="Campus Visit">🏫 Campus Visit</option>
                    <option value="General Remark">📝 General Remark</option>
                  </select>
                  <input
                    type="text"
                    value={newTimelineNote}
                    onChange={(e) => setNewTimelineNote(e.target.value)}
                    placeholder="Log a call remark, parent interaction, or milestone note..."
                    className="flex-1 px-3.5 py-2 text-xs bg-white rounded-xl border border-slate-200 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-2xs"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-sm transition flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Send className="h-3.5 w-3.5" /> Log Activity
                  </button>
                </form>

                {/* Filter Pills */}
                <div className="flex items-center gap-1.5 mt-3 pt-3 border-t border-slate-200/60 flex-wrap">
                  <span className="text-[11px] font-semibold text-slate-500 mr-1 flex items-center gap-1">
                    <Filter className="h-3 w-3" /> Filter:
                  </span>
                  {[
                    { key: "ALL", label: "All Events" },
                    { key: "ASSIGNMENT", label: "Assignments" },
                    { key: "COUNSELING", label: "Counseling" },
                    { key: "FOLLOWUP", label: "Follow-ups" },
                    { key: "NOTE", label: "Notes" },
                  ].map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => setTimelineFilter(f.key)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${timelineFilter === f.key
                        ? "bg-slate-900 text-white shadow-2xs"
                        : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80"
                        }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* VERTICAL TIMELINE TRACK */}
              {filteredTimeline.length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-xs">
                  <Clock className="h-8 w-8 text-slate-300 mx-auto mb-2" />
                  No events found for the selected filter.
                </div>
              ) : (
                <div className="relative pl-7 sm:pl-9 space-y-5 before:absolute before:left-3.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-gradient-to-b before:from-blue-500 before:via-indigo-300 before:to-slate-200">
                  {filteredTimeline.map((item, idx) => {
                    const nodeStyle = getTimelineNodeStyle(item.type);
                    return (
                      <div key={item.id || idx} className="relative group">
                        {/* Timeline Node Circle */}
                        <div
                          className={`absolute -left-7 sm:-left-9 top-1.5 h-7 w-7 rounded-full flex items-center justify-center border-2 border-white shadow-sm ring-2 ring-slate-100 transition-transform group-hover:scale-110 ${nodeStyle.nodeBg}`}
                        >
                          {nodeStyle.icon}
                        </div>

                        {/* Event Card */}
                        <div className="bg-slate-50/70 hover:bg-white rounded-2xl p-4 border border-slate-200/80 shadow-2xs hover:shadow-md transition-all space-y-2">
                          {/* Card Header */}
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h5 className="text-xs font-bold text-slate-900">{item.event}</h5>
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${nodeStyle.badge}`}>
                                {nodeStyle.label}
                              </span>
                              {item.status && (
                                <span
                                  className={`text-[10px] font-medium px-2 py-0.5 rounded ${item.status === "Completed"
                                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                    : item.status === "Scheduled"
                                      ? "bg-indigo-50 text-indigo-700 border border-indigo-200"
                                      : item.status === "Pending"
                                        ? "bg-amber-50 text-amber-700 border border-amber-200"
                                        : "bg-slate-100 text-slate-600"
                                    }`}
                                >
                                  {item.status}
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-slate-500 font-medium flex items-center gap-1 whitespace-nowrap">
                              <Clock className="h-3 w-3 text-slate-400" />
                              {item.timestamp}
                            </span>
                          </div>

                          {/* Card Description */}
                          {item.description && (
                            <p className="text-xs text-slate-600 leading-relaxed font-normal">
                              {item.description}
                            </p>
                          )}

                          {/* Card Footer / Actor Info */}
                          <div className="flex items-center gap-3 pt-2 border-t border-slate-100 text-[11px] text-slate-500 flex-wrap">
                            <span className="flex items-center gap-1 font-medium text-slate-700">
                              <User className="h-3 w-3 text-indigo-500" />
                              Actor: <strong className="font-semibold text-slate-800">{item.actor || "System"}</strong>
                            </span>
                            {item.actorRole && (
                              <span className="text-slate-400">
                                • {item.actorRole}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : activeTab === "Follow-ups" ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  {followupsData.length} follow-up record{followupsData.length === 1 ? "" : "s"}
                </span>
                {canCreateFollowup && !isLeadLost && !isLeadAdmissionOrConverted && (
                  <button
                    type="button"
                    onClick={() => setIsScheduleModalOpen(true)}
                    className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <Calendar className="h-3.5 w-3.5" /> Schedule Follow-up
                  </button>
                )}
              </div>
              {followupsData.length === 0 ? (
                <div className="py-8 text-center text-slate-400 text-xs">No follow-ups recorded.</div>
              ) : (
                followupsData.map((item, idx) => (
                  <div key={item.id || idx} className="p-3 bg-slate-50 border border-slate-100 rounded-xl flex justify-between items-center text-xs">
                    <div>
                      <span className="font-bold text-slate-800">{item.followupId || "FLP"} • {item.type || "Phone Call"}</span>
                      <span className="text-slate-500 block text-[11px]">
                        {item.followupDate} at {item.followupTime} • Assigned: {item.assignedUser || "Unassigned"}
                      </span>
                    </div>
                    <span className="font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">{item.status}</span>
                  </div>
                ))
              )}
            </div>
          ) : activeTab === "Counseling" ? (
            <div className="space-y-3">
              {counselingData.length === 0 ? (
                <div className="py-8 text-center text-slate-400 text-xs">No counseling notes logged.</div>
              ) : (
                counselingData.map((item, idx) => (
                  <div key={idx} className="p-3 bg-indigo-50/50 border border-indigo-100 rounded-xl text-xs space-y-1">
                    <span className="font-bold text-indigo-950 block">{item.topic}</span>
                    <p className="text-slate-600">{item.notes}</p>
                  </div>
                ))
              )}
            </div>
          ) : (
            <div className="py-12 text-center text-slate-400 text-xs font-medium">
              No {activeTab.toLowerCase()} records logged for this lead yet.
            </div>
          )}
        </div>
      )}

      {/* REASSIGN / TRANSFER COUNSELOR MODAL */}
      <ReassignCounselorModal
        isOpen={isTransferModalOpen}
        lead={currentLeadState}
        onClose={() => setIsTransferModalOpen(false)}
        onReassign={handleConfirmReassign}
      />

      {/* SCHEDULE FOLLOW-UP MODAL */}
      {isScheduleModalOpen && (
        <ScheduleFollowupModal
          lead={{
            id: currentLeadState.id || currentLeadState.leadId,
            leadId: currentLeadState.leadId,
            studentName: currentLeadState.studentName,
            mobile: currentLeadState.mobile,
            interestedCourse: currentLeadState.interestedCourse,
            status: currentLeadState.status,
          }}
          onClose={() => setIsScheduleModalOpen(false)}
          onSuccess={(created) => {
            setFollowupsData((prev) => [created, ...prev.filter((f) => f.id !== created.id)]);
            const updatedLead = {
              ...currentLeadState,
              followUpDate: created.followupDate,
              status: currentLeadState.status === "Open" ? ("Follow-up" as any) : currentLeadState.status,
            };
            setCurrentLeadState(updatedLead);
            if (onUpdateLead) {
              onUpdateLead({ ...(updatedLead as any), _skipBackendUpdate: true });
            }
            const targetId = currentLeadState.id || currentLeadState.leadId;
            if (targetId) {
              void fetchLeadTimelineApi(targetId).then(setTimelineData);
            }
          }}
        />
      )}

      {/* SCHEDULE COUNSELING MODAL */}
      {isScheduleCounselingModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-100 w-full max-w-md p-6 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Calendar className="h-4 w-4 text-purple-600" /> Schedule Counseling Session
              </h3>
              <button onClick={() => setIsScheduleCounselingModalOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Counseling Date</label>
              <input
                type="date"
                min={new Date().toISOString().split("T")[0]}
                value={counselingDateInput}
                onChange={(e) => setCounselingDateInput(e.target.value)}
                className="w-full rounded-xl border border-slate-200 p-2.5 text-xs text-slate-800 focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Counseling Time</label>
              <select
                value={counselingTimeInput}
                onChange={(e) => setCounselingTimeInput(e.target.value)}
                className="w-full rounded-xl border border-slate-200 p-2.5 text-xs text-slate-800 focus:outline-none focus:border-purple-500 bg-white"
              >
                <option value="09:30 AM">09:30 AM</option>
                <option value="10:00 AM">10:00 AM</option>
                <option value="10:30 AM">10:30 AM</option>
                <option value="11:00 AM">11:00 AM</option>
                <option value="11:30 AM">11:30 AM</option>
                <option value="12:00 PM">12:00 PM</option>
                <option value="12:30 PM">12:30 PM</option>
                <option value="01:30 PM">01:30 PM</option>
                <option value="02:00 PM">02:00 PM</option>
                <option value="02:30 PM">02:30 PM</option>
                <option value="03:00 PM">03:00 PM</option>
                <option value="03:30 PM">03:30 PM</option>
                <option value="04:00 PM">04:00 PM</option>
                <option value="04:30 PM">04:30 PM</option>
                <option value="05:00 PM">05:00 PM</option>
                <option value="05:30 PM">05:30 PM</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Assigned Counselor</label>
              <select
                value={counselingCounselorIdInput}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setCounselingCounselorIdInput(nextId);
                  const found = counselorOptions.find((c) => c.id === nextId);
                  if (found) setCounselingCounselorInput(found.name);
                }}
                className="w-full rounded-xl border border-slate-200 p-2.5 text-xs text-slate-800 focus:outline-none focus:border-purple-500 bg-white"
              >
                {counselorOptions.length > 0 ? (
                  counselorOptions.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.designation || c.role || "Counselor"})
                    </option>
                  ))
                ) : (
                  <option value="">No authorized counselors available</option>
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Academic Batch</label>
              <select
                value={counselingBatchInput}
                onChange={(e) => setCounselingBatchInput(e.target.value)}
                className="w-full rounded-xl border border-slate-200 p-2.5 text-xs text-slate-800 focus:outline-none focus:border-purple-500 bg-white"
              >
                <option value="">-- Select Academic Batch --</option>
                {batchOptions.map((bName: string) => (
                  <option key={bName} value={bName}>
                    {bName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Counseling Mode</label>
              <select
                value={counselingModeInput}
                onChange={(e) => setCounselingModeInput(e.target.value)}
                className="w-full rounded-xl border border-slate-200 p-2.5 text-xs text-slate-800 focus:outline-none focus:border-purple-500 bg-white"
              >
                <option value="In-Person Campus Visit">In-Person Campus Visit</option>
                <option value="Online Video Call / Zoom">Online Video Call / Zoom</option>
                <option value="Telephonic Counseling">Telephonic Counseling</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Counseling Agenda / Remarks</label>
              <textarea
                rows={3}
                placeholder="e.g. Discuss course curriculum, fee installments, and campus tour..."
                value={counselingNotesInput}
                onChange={(e) => setCounselingNotesInput(e.target.value)}
                className="w-full rounded-xl border border-slate-200 p-2.5 text-xs text-slate-800 focus:outline-none focus:border-purple-500"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsScheduleCounselingModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmScheduleCounseling}
                className="px-5 py-2 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-xl shadow-md cursor-pointer"
              >
                Schedule Counseling
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MULTI-STEP LEAD CONVERSION WIZARD MODAL */}
      <LeadConversionWizardModal
        isOpen={isWizardOpen}
        lead={currentLeadState}
        onClose={() => setIsWizardOpen(false)}
        onSuccess={(admissionData) => {
          const newStatus = admissionData.status || (admissionData.action === "SCHEDULE_COUNSELING" ? "Counseling Scheduled" : admissionData.action === "SCHEDULE_FOLLOWUP" ? "Follow-up" : "Converted");
          const assignedCounselor =
            admissionData.action === "SCHEDULE_FOLLOWUP"
              ? (admissionData.counselor || "Unassigned")
              : (admissionData.counselor || admissionData.assignedTo || currentLeadState.assignedTo || "Unassigned");

          const telecallerName =
            admissionData.telecaller && admissionData.telecaller !== "Unassigned"
              ? admissionData.telecaller
              : admissionData.assignedTelecaller && admissionData.assignedTelecaller !== "Unassigned"
                ? admissionData.assignedTelecaller
                : (currentLeadState as any).telecaller && (currentLeadState as any).telecaller !== "Unassigned"
                  ? (currentLeadState as any).telecaller
                  : (currentLeadState as any).assignedTelecaller && (currentLeadState as any).assignedTelecaller !== "Unassigned"
                    ? (currentLeadState as any).assignedTelecaller
                    : (currentLeadState.assignedTo && currentLeadState.assignedTo !== assignedCounselor && currentLeadState.assignedTo !== "Unassigned" ? currentLeadState.assignedTo : "Unassigned");

          const updated = {
            ...currentLeadState,
            ...admissionData.basicInfo,
            ...admissionData.academicInfo,
            ...admissionData.courseInfo,
            studentName: admissionData.basicInfo?.studentName || currentLeadState.studentName,
            mobile: admissionData.basicInfo?.mobile || currentLeadState.mobile,
            email: admissionData.basicInfo?.email || currentLeadState.email,
            fatherName: admissionData.basicInfo?.fatherName || admissionData.basicInfo?.parentName || (currentLeadState as any).fatherName,
            motherName: admissionData.basicInfo?.motherName || (currentLeadState as any).motherName,
            parentName: admissionData.basicInfo?.fatherName || admissionData.basicInfo?.motherName || admissionData.basicInfo?.parentName || (currentLeadState as any).parentName,
            parentMobile: admissionData.basicInfo?.parentMobile || (currentLeadState as any).parentMobile,
            gender: admissionData.basicInfo?.gender || (currentLeadState as any).gender,
            dateOfBirth: admissionData.basicInfo?.dateOfBirth || (currentLeadState as any).dateOfBirth,
            address: admissionData.basicInfo?.address || (currentLeadState as any).address,
            highestQualification: admissionData.academicInfo?.highestQualification || (currentLeadState as any).highestQualification,
            qualification: admissionData.academicInfo?.highestQualification || (currentLeadState as any).qualification,
            boardUniversity: admissionData.academicInfo?.boardUniversity || (currentLeadState as any).boardUniversity,
            passingYear: admissionData.academicInfo?.passingYear || (currentLeadState as any).passingYear,
            percentage: admissionData.academicInfo?.percentage || (currentLeadState as any).percentage,
            currentInstitution: admissionData.academicInfo?.currentInstitution || (currentLeadState as any).currentInstitution,
            interestedCourse: admissionData.courseInfo?.course || currentLeadState.interestedCourse,
            course: admissionData.courseInfo?.course || (currentLeadState as any).course,
            program: admissionData.courseInfo?.program || (currentLeadState as any).program,
            preferredMode: admissionData.courseInfo?.program || (currentLeadState as any).preferredMode,
            specialization: admissionData.courseInfo?.specialization || (currentLeadState as any).specialization,
            batch: admissionData.courseInfo?.batch || (currentLeadState as any).batch,
            preferredBatch: admissionData.courseInfo?.batch || (currentLeadState as any).preferredBatch,
            branch: admissionData.courseInfo?.branch || currentLeadState.branch,
            status: newStatus as any,
            assignedTo: admissionData.action === "SCHEDULE_FOLLOWUP" ? telecallerName : assignedCounselor,
            counselor: assignedCounselor,
            telecaller: telecallerName,
            assignedTelecaller: telecallerName,
            followUpDate: admissionData.followUpDate || currentLeadState.followUpDate,
            followUpTime: admissionData.followUpTime || (currentLeadState as any).followUpTime,
            counselingDate: admissionData.counselingDate || (currentLeadState as any).counselingDate,
            counselingMode: admissionData.counselingMode || (currentLeadState as any).counselingMode,
          };
          setCurrentLeadState(updated);
          if (onUpdateLead) onUpdateLead({ ...(updated as any), _skipBackendUpdate: true });
          const targetId = currentLeadState.id || currentLeadState.leadId;
          if (targetId) {
            void fetchLeadFollowupsApi(targetId).then(setFollowupsData);
            void fetchLeadTimelineApi(targetId).then(setTimelineData);
          }

          const currentUser = useCRMStore.getState().user;
          const canAccessAdmissions = hasModulePermission(currentUser, "Admissions");

          if (admissionData.action === "CONVERT_ADMISSION" || newStatus === "Converted") {
            if (canAccessAdmissions && onNavigateToAdmissions) {
              onNavigateToAdmissions();
            } else {
              toast.success(`Lead ${currentLeadState.studentName} converted to admission successfully! (Access to Admissions module is restricted for your role)`);
            }
          }
        }}
      />

    </div>
  );
}
