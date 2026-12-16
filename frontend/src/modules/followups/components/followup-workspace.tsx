"use client";

import React, { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import {
  ArrowLeft,
  User,
  Phone,
  MessageSquare,
  Mail,
  Calendar,
  Clock,
  History,
  CheckCircle2,
  FileText,
  GraduationCap,
  Sparkles,
  PhoneCall,
  UserCheck,
  Building,
  Check
} from "lucide-react";
import { FollowupRecord } from "@/mock/followup-mock";
import {
  addFollowupNoteApi,
  completeFollowupApi,
  fetchLeadCounselingApi,
  fetchLeadTimelineApi,
  PersistedFollowupRecord,
} from "@/lib/crm-workflow-api";
import { apiFetch } from "@/lib/api-client";
import { toast } from "sonner";
import { openWhatsAppChat, openCrmWhatsApp, WhatsAppIcon } from "@/lib/whatsapp";

import { CRMLifecycleStepper } from "@/components/common/crm-lifecycle-stepper";
import { LeadConversionWizardModal } from "@/modules/leads/components/lead-conversion-wizard-modal";
import { useCRMStore } from "@/store/use-crm-store";
import { hasModulePermission, hasActionPermission } from "@/lib/use-permissions";
import { LeadRecord } from "@/mock/lead-mock";
import { UserAvatar } from "@/components/common/user-avatar";

interface FollowupWorkspaceProps {
  followup: FollowupRecord;
  onBack: () => void;
  onComplete: (followup: FollowupRecord, onBackToPrev?: () => void) => void;
  onReschedule: (followup: FollowupRecord) => void;
  onUpdateFollowup?: (followup: FollowupRecord) => void;
}

export function FollowupWorkspace({
  followup,
  onBack,
  onComplete,
  onReschedule,
  onUpdateFollowup,
}: FollowupWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<
    "overview" | "student" | "history" | "notes" | "timeline" | "logs"
  >("overview");

  const [newNoteContent, setNewNoteContent] = useState("");
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const user = useCRMStore((state) => state.user);
  const activePanel = useCRMStore((state) => state.activePanel);
  const pathname = typeof window !== "undefined" ? window.location.pathname : "";
  const isCounselor =
    activePanel === "COUNSELOR" ||
    pathname.includes("/counsilor") ||
    pathname.includes("/counselor") ||
    Boolean((user?.designation || user?.roleTemplate || user?.role || "").toLowerCase().includes("counsel"));

  const isTelecaller =
    !isCounselor &&
    (activePanel === "TELECALLER" ||
      pathname.includes("/telecaller") ||
      Boolean((user?.designation || user?.roleTemplate || user?.role || "").toLowerCase().includes("telecaller")));

  const [syncCount, setSyncCount] = useState(0);

  useEffect(() => {
    const handleSync = () => setSyncCount((prev) => prev + 1);
    window.addEventListener("followups_updated", handleSync);
    window.addEventListener("leads_updated", handleSync);
    window.addEventListener("counseling_updated", handleSync);
    window.addEventListener("storage", handleSync);
    return () => {
      window.removeEventListener("followups_updated", handleSync);
      window.removeEventListener("leads_updated", handleSync);
      window.removeEventListener("counseling_updated", handleSync);
      window.removeEventListener("storage", handleSync);
    };
  }, []);

  const [counselingSession, setCounselingSession] = useState<{
    date: string;
    time: string;
    counselor: string;
    mode: string;
    branch: string;
  } | null>(null);
  const [backendTimeline, setBackendTimeline] = useState<FollowupRecord["timeline"]>(followup.timeline || []);

  useEffect(() => {
    const leadRef = (followup as PersistedFollowupRecord).leadUuid || followup.leadId || followup.id;
    let active = true;
    const loadRelated = async () => {
      try {
        const [cnsRows, tlRows] = await Promise.all([
          fetchLeadCounselingApi(leadRef),
          fetchLeadTimelineApi(leadRef),
        ]);
        if (!active) return;
        if (cnsRows.length > 0) {
          const latest = cnsRows[0];
          setCounselingSession({
            date: latest.sessionDate || "Scheduled",
            time: latest.sessionTime || "",
            counselor: latest.counselor || "Counselor",
            mode: latest.sessionType || "In-Person",
            branch: latest.branch || followup.branch,
          });
        } else {
          setCounselingSession(null);
        }
        if (tlRows.length > 0) {
          setBackendTimeline(
            tlRows.map((ev) => ({
              id: ev.id,
              title: ev.event || ev.title || ev.type,
              timestamp: ev.timestamp,
              completed: true,
              description: ev.description,
            })),
          );
        }
      } catch (err) {
        console.warn("[FollowupWorkspace] Failed loading lead counseling/timeline:", err);
      }
    };
    void loadRelated();
    return () => {
      active = false;
    };
  }, [followup.id, followup.leadId, syncCount]);

  const getLeadRecord = (): LeadRecord => {
    const targetFlpLeadId = followup.leadId ? String(followup.leadId).trim() : "";
    const targetFlpId = followup.id ? String(followup.id).trim() : "";
    const cleanFlpNum = (targetFlpLeadId || targetFlpId).replace(/^LEAD-?/i, "").replace(/^FLP-?/i, "");
    const cleanMob = (followup.mobile || "").replace(/[^\d]/g, "");

    if (typeof window !== "undefined") {
      try {
        const storedLeads: any[] = JSON.parse(localStorage.getItem("system_leads_list") || "[]");
        const found = storedLeads.find((l) => {
          const lId = l.id ? String(l.id).trim() : "";
          const lLeadId = l.leadId ? String(l.leadId).trim() : "";
          const lLeadNum = l.leadNumber ? String(l.leadNumber).trim() : "";
          const lCleanNum = (lLeadId || lLeadNum || lId).replace(/^LEAD-?/i, "");
          const lMob = (l.mobile || "").replace(/[^\d]/g, "");

          if (targetFlpLeadId && (lId === targetFlpLeadId || lLeadId === targetFlpLeadId || lLeadNum === targetFlpLeadId)) return true;
          if (targetFlpId && (lId === targetFlpId || lLeadId === targetFlpId || lLeadNum === targetFlpId)) return true;
          if (cleanFlpNum && lCleanNum && cleanFlpNum === lCleanNum) return true;
          if (cleanMob && lMob && cleanMob.length >= 7 && cleanMob === lMob) return true;
          return false;
        });
        if (found) {
          return {
            ...found,
            studentName: found.studentName || followup.studentName,
            mobile: found.mobile || followup.mobile,
            interestedCourse: found.interestedCourse && found.interestedCourse !== "-" ? found.interestedCourse : (followup.course || found.interestedCourse),
            course: found.course && found.course !== "-" ? found.course : (followup.course || found.course),
            branch: found.branch || followup.branch,
          };
        }
      } catch (e) {}
    }

    return {
      id: followup.leadId || followup.id || `lead-${Date.now()}`,
      leadId: followup.leadId || `LEAD-${Date.now().toString().slice(-4)}`,
      studentName: followup.studentName,
      email: followup.email || "-",
      mobile: followup.mobile || "-",
      leadSource: (followup.leadSource as any) || "Website",
      interestedCourse: followup.course as any,
      assignedTo: followup.assignedUser || "Unassigned",
      followUpDate: followup.followupDate,
      status: "Follow-up",
      priority: followup.priority as any,
      branch: followup.branch || "V-TECH SOLUTIONS",
      createdDate: new Date().toLocaleDateString("en-GB")
    };
  };

  const leadRecord = getLeadRecord();
  const currentLeadStatus = String(leadRecord?.status || followup.leadStatus || followup.status || "");
  const isLeadLost = Boolean(
    currentLeadStatus &&
    (
      currentLeadStatus === "Closed / Lost" ||
      currentLeadStatus.toLowerCase().includes("lost") ||
      (currentLeadStatus.toLowerCase().includes("closed") &&
        !currentLeadStatus.toLowerCase().includes("converted") &&
        !currentLeadStatus.toLowerCase().includes("completed"))
    )
  );

  const leadStatusNormalized = currentLeadStatus.toLowerCase().trim();
  const isCounselingScheduled = Boolean(
    counselingSession ||
    leadStatusNormalized === "counseling scheduled" ||
    leadStatusNormalized === "in counseling" ||
    leadStatusNormalized.includes("counseling scheduled") ||
    leadStatusNormalized.includes("in counseling") ||
    String(followup.leadStatus || "").toLowerCase().includes("counsel") ||
    String(followup.status || "").toLowerCase().includes("counsel") ||
    (typeof window !== "undefined" && (() => {
      try {
        const statusMap = JSON.parse(localStorage.getItem("crm_reassigned_status_map") || "{}");
        const k1 = followup.leadId || "";
        const k2 = followup.id || "";
        const k3 = (k1 || k2).replace(/^LEAD-?/i, "");
        return (
          statusMap[k1] === "Counseling Scheduled" ||
          statusMap[k2] === "Counseling Scheduled" ||
          (k3 && (statusMap[`LEAD-${k3}`] === "Counseling Scheduled" || statusMap[k3] === "Counseling Scheduled"))
        );
      } catch (e) {
        return false;
      }
    })())
  );
  const isLeadConverted = leadStatusNormalized === "converted" || String(followup.status || "").toLowerCase() === "converted";

  const effectiveLeadStatus = isCounselingScheduled
    ? "Counseling Scheduled"
    : isLeadConverted
    ? "Converted"
    : isLeadLost
    ? "Closed / Lost"
    : leadRecord?.status || followup.leadStatus || "Follow-up";

  const isInvalid = (val?: string) => !val || val === "-" || val.trim() === "";
  const resolvedSpecialization = !isInvalid((followup as any).specialization)
    ? (followup as any).specialization
    : (!isInvalid((leadRecord as any)?.specialization)
      ? (leadRecord as any).specialization
      : "-");

  const handleConvertLeadSuccess = async (admissionData: any) => {
    const action = admissionData.action;
    const isConverted = admissionData.status === "Converted" || action === "CONVERT_ADMISSION";
    const isCounselingScheduledSuccess = admissionData.status === "Counseling Scheduled" || action === "SCHEDULE_COUNSELING";
    const nextLeadStatus = isConverted
      ? "Converted"
      : isCounselingScheduledSuccess
      ? "Counseling Scheduled"
      : admissionData.status || "Follow-up";

    const assignedCounselor =
      action === "SCHEDULE_FOLLOWUP"
        ? (admissionData.counselor || "Unassigned")
        : (admissionData.counselor || admissionData.assignedTo || "Ram s");

    const telecallerName =
      admissionData.telecaller && admissionData.telecaller !== "Unassigned"
        ? admissionData.telecaller
        : admissionData.assignedTelecaller && admissionData.assignedTelecaller !== "Unassigned"
        ? admissionData.assignedTelecaller
        : followup.assignedUser && followup.assignedUser !== "Unassigned"
        ? followup.assignedUser
        : "Unassigned";

    const selectedCourse = admissionData.courseInfo?.course || followup.course || "General Inquiry";
    const targetLeadId = followup.leadId || followup.id;
    const cleanLeadNum = (followup.leadId || "").replace(/^LEAD-?/i, "");
    const cleanMob = (followup.mobile || "").replace(/[^\d]/g, "");

    const updatedFollowupRecord: FollowupRecord = {
      ...followup,
      status: "Completed",
      leadStatus: nextLeadStatus,
      counselor: assignedCounselor,
      course: selectedCourse,
    };

    // Comprehensive update to lead payload
    let updatedLeadRecord: any = null;
    if (typeof window !== "undefined") {
      try {
        const storedLeads: any[] = JSON.parse(localStorage.getItem("system_leads_list") || "[]");
        let matched = false;

        const updatedLeads = storedLeads.map((l: any) => {
          const lId = l.id ? String(l.id).trim() : "";
          const lLeadId = l.leadId ? String(l.leadId).trim() : "";
          const lLeadNum = l.leadNumber ? String(l.leadNumber).trim() : "";
          const lCleanNum = (lLeadId || lLeadNum || lId).replace(/^LEAD-?/i, "");
          const lMob = (l.mobile || "").replace(/[^\d]/g, "");

          const isMatch =
            (targetLeadId && (lId === targetLeadId || lLeadId === targetLeadId || lLeadNum === targetLeadId)) ||
            (cleanLeadNum && lCleanNum && cleanLeadNum === lCleanNum) ||
            (cleanMob && lMob && cleanMob.length >= 7 && cleanMob === lMob);

          if (isMatch) {
            matched = true;
            const updated = {
              ...l,
              ...admissionData.basicInfo,
              ...admissionData.academicInfo,
              ...admissionData.courseInfo,
              studentName: admissionData.basicInfo?.studentName || l.studentName || followup.studentName,
              mobile: admissionData.basicInfo?.mobile || l.mobile || followup.mobile,
              email: admissionData.basicInfo?.email || l.email || followup.email,
              fatherName: admissionData.basicInfo?.parentName || (admissionData.basicInfo as any)?.fatherName || l.fatherName,
              parentName: admissionData.basicInfo?.parentName || l.parentName,
              parentMobile: admissionData.basicInfo?.parentMobile || l.parentMobile,
              gender: admissionData.basicInfo?.gender || l.gender,
              dateOfBirth: admissionData.basicInfo?.dateOfBirth || l.dateOfBirth,
              address: admissionData.basicInfo?.address || l.address,
              highestQualification: admissionData.academicInfo?.highestQualification || l.highestQualification,
              qualification: admissionData.academicInfo?.highestQualification || l.qualification,
              boardUniversity: admissionData.academicInfo?.boardUniversity || l.boardUniversity,
              passingYear: admissionData.academicInfo?.passingYear || l.passingYear,
              percentage: admissionData.academicInfo?.percentage || l.percentage,
              currentInstitution: admissionData.academicInfo?.currentInstitution || l.currentInstitution,
              interestedCourse: selectedCourse,
              course: selectedCourse,
              program: admissionData.courseInfo?.program || l.program,
              preferredMode: admissionData.courseInfo?.program || l.preferredMode,
              specialization: admissionData.courseInfo?.specialization || l.specialization,
              batch: admissionData.courseInfo?.batch || l.batch,
              preferredBatch: admissionData.courseInfo?.batch || l.preferredBatch,
              branch: admissionData.courseInfo?.branch || l.branch || followup.branch,
              status: nextLeadStatus,
              leadStatus: nextLeadStatus,
              counselingStatus: isCounselingScheduledSuccess ? "Counseling Scheduled" : l.counselingStatus,
              isCounselingCompleted: isCounselingScheduledSuccess ? false : l.isCounselingCompleted,
              counselingOutcome: isCounselingScheduledSuccess ? undefined : l.counselingOutcome,
              nextAction: isCounselingScheduledSuccess ? undefined : l.nextAction,
              assignedTo: isCounselingScheduledSuccess ? assignedCounselor : (action === "SCHEDULE_FOLLOWUP" ? telecallerName : assignedCounselor),
              counselor: assignedCounselor,
              telecaller: telecallerName,
              assignedTelecaller: telecallerName,
              followUpDate: admissionData.followUpDate || l.followUpDate,
              followUpTime: admissionData.followUpTime || l.followUpTime,
              counselingDate: admissionData.counselingDate || l.counselingDate,
              counselingMode: admissionData.counselingMode || l.counselingMode,
            };
            updatedLeadRecord = updated;
            return updated;
          }
          return l;
        });

        if (!matched) {
          const newLead = {
            id: followup.leadId || followup.id,
            leadId: followup.leadId || `LEAD-${cleanLeadNum}`,
            leadNumber: followup.leadId || `LEAD-${cleanLeadNum}`,
            studentName: admissionData.basicInfo?.studentName || followup.studentName,
            mobile: admissionData.basicInfo?.mobile || followup.mobile,
            email: admissionData.basicInfo?.email || followup.email,
            ...admissionData.basicInfo,
            ...admissionData.academicInfo,
            ...admissionData.courseInfo,
            fatherName: admissionData.basicInfo?.parentName || (admissionData.basicInfo as any)?.fatherName,
            parentName: admissionData.basicInfo?.parentName,
            parentMobile: admissionData.basicInfo?.parentMobile,
            highestQualification: admissionData.academicInfo?.highestQualification,
            qualification: admissionData.academicInfo?.highestQualification,
            boardUniversity: admissionData.academicInfo?.boardUniversity,
            passingYear: admissionData.academicInfo?.passingYear,
            percentage: admissionData.academicInfo?.percentage,
            currentInstitution: admissionData.academicInfo?.currentInstitution,
            interestedCourse: selectedCourse,
            course: selectedCourse,
            program: admissionData.courseInfo?.program,
            preferredMode: admissionData.courseInfo?.program,
            specialization: admissionData.courseInfo?.specialization,
            batch: admissionData.courseInfo?.batch,
            preferredBatch: admissionData.courseInfo?.batch,
            branch: admissionData.courseInfo?.branch || followup.branch,
            status: nextLeadStatus,
            leadStatus: nextLeadStatus,
            assignedTo: isCounselingScheduledSuccess ? assignedCounselor : telecallerName,
            counselor: assignedCounselor,
            telecaller: telecallerName,
            assignedTelecaller: telecallerName,
            counselingDate: admissionData.counselingDate,
            counselingMode: admissionData.counselingMode,
          };
          updatedLeadRecord = newLead;
          updatedLeads.unshift(newLead);
        }

        localStorage.setItem("system_leads_list", JSON.stringify(updatedLeads));

        // 3. Update maps
        const reassignedMap = JSON.parse(localStorage.getItem("crm_reassigned_leads_map") || "{}");
        if (targetLeadId) reassignedMap[targetLeadId] = assignedCounselor;
        if (cleanLeadNum) {
          reassignedMap[`LEAD-${cleanLeadNum}`] = assignedCounselor;
          reassignedMap[cleanLeadNum] = assignedCounselor;
        }
        localStorage.setItem("crm_reassigned_leads_map", JSON.stringify(reassignedMap));

        const statusMap = JSON.parse(localStorage.getItem("crm_reassigned_status_map") || "{}");
        if (targetLeadId) statusMap[targetLeadId] = nextLeadStatus;
        if (cleanLeadNum) {
          statusMap[`LEAD-${cleanLeadNum}`] = nextLeadStatus;
          statusMap[cleanLeadNum] = nextLeadStatus;
        }
        localStorage.setItem("crm_reassigned_status_map", JSON.stringify(statusMap));

        const telecallerMap = JSON.parse(localStorage.getItem("crm_telecaller_leads_map") || "{}");
        if (targetLeadId) telecallerMap[targetLeadId] = telecallerName;
        if (cleanLeadNum) {
          telecallerMap[`LEAD-${cleanLeadNum}`] = telecallerName;
          telecallerMap[cleanLeadNum] = telecallerName;
        }
        localStorage.setItem("crm_telecaller_leads_map", JSON.stringify(telecallerMap));

        // 4. Dispatch global events
        window.dispatchEvent(new Event("leads_updated"));
        window.dispatchEvent(new Event("followups_updated"));
        window.dispatchEvent(new Event("counseling_updated"));
        window.dispatchEvent(new Event("storage"));
      } catch (err) {
        console.error("Followup lead convert save error:", err);
      }
    }

    // 5. Update parent view state if handler provided
    if (onUpdateFollowup) {
      onUpdateFollowup(updatedFollowupRecord);
    }

    // 6. Sync to Backend API (await persistent endpoints cleanly)
    try {
      const { followUpDate: _omitDate, followUpTime: _omitTime, nextFollowUpDate: _omitNextDate, ...leadFieldsWithoutFollowupSync } =
        updatedLeadRecord || {};
      const leadUpdateRes = await apiFetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/leads/${encodeURIComponent(targetLeadId)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...leadFieldsWithoutFollowupSync,
          status: nextLeadStatus,
          syncFollowup: false,
          assignedTo: assignedCounselor,
          counselor: assignedCounselor,
          assignedToRole: isCounselingScheduledSuccess ? "Counselor" : "Telecaller",
          telecaller: telecallerName,
          assignedTelecaller: telecallerName,
          interestedCourse: selectedCourse,
          course: selectedCourse,
          branch: admissionData.courseInfo?.branch || followup.branch,
          counselingDate: admissionData.counselingDate,
          counselingMode: admissionData.counselingMode,
          remarks: admissionData.remarks || `Converted from follow-up ${followup.followupId}`,
        }),
      });
      if (!leadUpdateRes.ok) {
        console.warn("Lead update sync returned non-OK:", leadUpdateRes.status);
      }

      if (isCounselingScheduledSuccess) {
        const compRes = await completeFollowupApi(followup.id, {
          outcome: "Interested",
          notes: admissionData.remarks || `Scheduled from follow-up ${followup.followupId}`,
          nextAction: "counseling",
          nextDate: admissionData.counselingDate || new Date().toISOString().split("T")[0],
          nextTime: admissionData.counselingTime || "11:00 AM",
          counselingMode: admissionData.counselingMode || "In-Person Campus Visit",
          counselor: assignedCounselor,
        });
        if (compRes?.completedFollowup && onUpdateFollowup) {
          onUpdateFollowup(compRes.completedFollowup);
        }
      } else if (action === "SCHEDULE_FOLLOWUP") {
        const compRes = await completeFollowupApi(followup.id, {
          outcome: "Callback Later",
          notes: admissionData.remarks || "Follow-up rescheduled from workspace",
          nextAction: "next_followup",
          nextDate: admissionData.followUpDate || new Date(Date.now() + 86400000).toISOString().split("T")[0],
          nextTime: admissionData.followUpTime || "10:30 AM",
        });
        if (compRes?.completedFollowup && onUpdateFollowup) {
          onUpdateFollowup(compRes.completedFollowup);
        }
      }
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("followups_updated"));
        window.dispatchEvent(new Event("counseling_updated"));
        window.dispatchEvent(new Event("leads_updated"));
      }
    } catch (apiErr) {
      console.warn("Backend sync error:", apiErr);
    }

    // 7. Success toasts
    if (isConverted) {
      toast.success("Lead converted successfully to Admission!");
    } else if (isCounselingScheduledSuccess) {
      toast.success(`Counseling scheduled for ${admissionData.basicInfo?.studentName || followup.studentName} with counselor ${assignedCounselor}!`);
    } else if (action === "SCHEDULE_FOLLOWUP") {
      toast.success("Follow-up scheduled and student details updated successfully!");
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNoteContent.trim()) return;

    const updated = await addFollowupNoteApi(followup.id, newNoteContent.trim());
    if (!updated) {
      toast.error("Failed to save note to server");
      return;
    }

    if (onUpdateFollowup) {
      onUpdateFollowup(updated);
    } else {
      followup.notes = updated.notes;
    }
    setNewNoteContent("");
    toast.success("Note saved to follow-up record");
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <button
            onClick={onBack}
            className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-blue-600 transition-colors flex-shrink-0 cursor-pointer"
          >
            <ArrowLeft className="h-4.5 w-4.5" />
          </button>
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <UserAvatar
              src={followup.photoUrl}
              name={followup.studentName}
              shape="rounded"
              className="h-11 w-11 sm:h-12 sm:w-12 rounded-2xl object-cover ring-2 ring-blue-500/20 flex-shrink-0"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <h1 className="text-base sm:text-lg font-black text-slate-800 tracking-tight truncate">{followup.studentName}</h1>
                <span className="font-mono text-[10px] sm:text-xs font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-lg border border-blue-100 whitespace-nowrap">
                  {followup.followupId}
                </span>
                <span className="font-mono text-[10px] sm:text-xs font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-lg border border-slate-200 whitespace-nowrap">
                  {followup.leadId}
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500 font-medium mt-0.5 leading-relaxed">
                {followup.course}{resolvedSpecialization && resolvedSpecialization !== "-" ? ` (${resolvedSpecialization})` : ""} • {followup.branch} • Scheduled: {followup.followupDate} at {followup.followupTime}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1 sm:pt-0 border-t sm:border-t-0 border-slate-100 w-full sm:w-auto">
          {isCounselingScheduled ? (
            <span className="px-2.5 py-1 rounded-full text-[11px] sm:text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 whitespace-nowrap flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              Counseling Scheduled
            </span>
          ) : isLeadConverted ? (
            <span className="px-2.5 py-1 rounded-full text-[11px] sm:text-xs font-bold bg-indigo-100 text-indigo-800 border border-indigo-200 whitespace-nowrap flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5 text-indigo-600" />
              Converted
            </span>
          ) : (
            <span
              className={`px-2.5 py-1 rounded-full text-[11px] sm:text-xs font-bold whitespace-nowrap ${
                followup.status === "Completed"
                  ? "bg-emerald-100 text-emerald-800"
                  : followup.status === "Overdue"
                  ? "bg-rose-100 text-rose-800"
                  : "bg-blue-100 text-blue-800"
              }`}
            >
              Status: {followup.status}
            </span>
          )}
          <span className="px-2.5 py-1 rounded-full text-[11px] sm:text-xs font-bold bg-rose-50 text-rose-700 border border-rose-100 whitespace-nowrap">
            Priority: {followup.priority}
          </span>
        </div>
      </div>

      {/* Grid: 6 Workspace Tabs (Left 8 cols) & Quick Action Panel (Right 4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Main Content Area */}
        <div className="lg:col-span-8 space-y-4">
          {/* Navigation Tabs */}
          <div className="flex items-center gap-1 bg-white p-1.5 rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
            {[
              { id: "overview", label: "Overview", icon: User },
              { id: "student", label: "Student Details", icon: GraduationCap },
              { id: "history", label: "Previous Follow-ups", icon: PhoneCall },
              { id: "notes", label: "Notes", icon: FileText },
              { id: "timeline", label: "Timeline", icon: Clock },
              { id: "logs", label: "Activity Logs", icon: History },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                    isActive
                      ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/20"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Tab Content Panels */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs min-h-[420px]">
            {/* 1. OVERVIEW */}
            {activeTab === "overview" && (
              <div className="space-y-6">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-800">Follow-up General Overview</h3>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-6 text-xs">
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Follow-up ID</span>
                    <span className="font-mono font-bold text-blue-600 text-sm">{followup.followupId}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Lead ID</span>
                    <span className="font-mono font-bold text-slate-800 text-sm">{followup.leadId}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Student Name</span>
                    <span className="font-bold text-slate-800 text-sm">{followup.studentName}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Interested Course</span>
                    <span className="font-bold text-slate-800">{followup.course}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Specialization</span>
                    <span className="font-bold text-slate-800">{resolvedSpecialization}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Branch</span>
                    <span className="font-bold text-purple-600">{followup.branch}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Lead Status</span>
                    <span
                      className={cn(
                        "font-bold text-xs",
                        isCounselingScheduled
                          ? "text-emerald-600 font-extrabold"
                          : isLeadConverted
                          ? "text-indigo-600 font-extrabold"
                          : isLeadLost
                          ? "text-rose-600"
                          : "text-blue-600"
                      )}
                    >
                      {effectiveLeadStatus}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Assigned Executive</span>
                    <span className="font-bold text-slate-800">{followup.assignedUser}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Scheduled Date & Time</span>
                    <span className="font-bold text-slate-800">{followup.followupDate} at {followup.followupTime}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Interaction Type</span>
                    <span className="font-bold text-emerald-600">{followup.type}</span>
                  </div>
                </div>
              </div>
            )}

            {/* 2. STUDENT DETAILS */}
            {activeTab === "student" && (
              <div className="space-y-6">
                <div className="flex items-center gap-4 border-b border-slate-100 pb-4">
                  <UserAvatar
                    src={followup.photoUrl}
                    name={followup.studentName}
                    shape="rounded"
                    className="h-14 w-14 rounded-2xl object-cover ring-2 ring-blue-500/20"
                  />
                  <div>
                    <h3 className="text-base font-bold text-slate-800">{followup.studentName}</h3>
                    <p className="text-xs text-slate-500 font-medium">Lead ID: {followup.leadId} • Source: {followup.leadSource}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-6 text-xs">
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Mobile Number</span>
                    <span className="font-bold text-slate-800 flex items-center gap-1"><Phone className="h-3.5 w-3.5 text-blue-500" /> {followup.mobile}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">WhatsApp</span>
                    <span className="font-bold text-emerald-600">{followup.whatsapp}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Email Address</span>
                    <span className="font-bold text-slate-800 flex items-center gap-1"><Mail className="h-3.5 w-3.5 text-blue-500" /> {followup.email}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Parent Mobile</span>
                    <span className="font-bold text-slate-800">{followup.parentMobile || followup.mobile}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Target Course</span>
                    <span className="font-bold text-slate-800">{followup.course}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Specialization</span>
                    <span className="font-bold text-slate-800">{resolvedSpecialization}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Assigned Branch</span>
                    <span className="font-bold text-purple-600">{followup.branch}</span>
                  </div>
                </div>
              </div>
            )}

            {/* 3. PREVIOUS FOLLOW-UPS */}
            {activeTab === "history" && (
              <div className="space-y-6">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-800">Chronological Interaction History</h3>
                </div>

                <div className="space-y-3">
                  {followup.previousFollowups.map((hist) => (
                    <div key={hist.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs text-slate-800">{hist.type}</span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                            {hist.outcome}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400 font-medium">{hist.date} by {hist.user}</span>
                      </div>
                      <p className="text-xs text-slate-600 font-medium">{hist.notes}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 4. NOTES */}
            {activeTab === "notes" && (
              <div className="space-y-6">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-800">Counselor & Executive Notes</h3>
                </div>

                <form onSubmit={handleAddNote} className="space-y-2">
                  <textarea
                    rows={3}
                    value={newNoteContent}
                    onChange={(e) => setNewNoteContent(e.target.value)}
                    placeholder="Add a new counselor note..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs font-medium text-slate-800 focus:bg-white focus:border-indigo-500 focus:outline-none resize-none"
                  />
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 shadow-xs"
                    >
                      Add Note
                    </button>
                  </div>
                </form>

                <div className="space-y-3 pt-2">
                  {followup.notes.map((note) => (
                    <div key={note.id} className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50 space-y-1">
                      <div className="flex items-center justify-between text-[10px] text-slate-400 font-medium">
                        <span className="font-bold text-slate-700">{note.user}</span>
                        <span>{note.date} at {note.time}</span>
                      </div>
                      <p className="text-xs text-slate-700 font-medium">{note.content}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 5. TIMELINE */}
            {activeTab === "timeline" && (
              <div className="space-y-6">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-800">Lead Progression Lifecycle</h3>
                </div>

                <div className="space-y-4 relative pl-3 before:absolute before:left-5 before:top-2 before:bottom-2 before:w-0.5 before:bg-blue-100">
                  {backendTimeline.map((event) => (
                    <div key={event.id} className="flex items-start gap-4 relative z-10">
                      <div
                        className={`h-6 w-6 rounded-full flex items-center justify-center text-xs shrink-0 ring-4 ring-white ${
                          event.completed ? "bg-indigo-600 text-white" : "bg-slate-200 text-slate-400"
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" />
                      </div>
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex-1">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-bold text-slate-800">{event.title}</h4>
                          <span className="text-[10px] font-medium text-slate-400">{event.timestamp}</span>
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5">{event.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 6. ACTIVITY LOGS */}
            {activeTab === "logs" && (
              <div className="space-y-6">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-800">Audit & Change Logs</h3>
                </div>

                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                      <tr>
                        <th className="p-3">User</th>
                        <th className="p-3">Action Description</th>
                        <th className="p-3">Date & Time</th>
                        <th className="p-3">IP Address</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {followup.activityLogs.map((log) => (
                        <tr key={log.id} className="hover:bg-slate-50">
                          <td className="p-3 font-bold text-slate-800">{log.user}</td>
                          <td className="p-3 font-medium text-slate-700">{log.action}</td>
                          <td className="p-3 text-slate-500">{log.date} at {log.time}</td>
                          <td className="p-3 font-mono text-slate-400">{log.ipAddress}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Quick Action Controls (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 pb-2">
              Immediate Quick Actions
            </h3>

            <div className="space-y-2">
              {/* If Counseling is Scheduled: Show prominent Counseling Scheduled banner */}
              {isCounselingScheduled ? (
                <div className="w-full rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 p-3 text-white shadow-md shadow-emerald-500/20 text-center space-y-1">
                  <div className="flex items-center justify-center gap-1.5 font-black text-xs tracking-wide">
                    <CheckCircle2 className="h-4 w-4 text-white" />
                    <span>Counseling Scheduled</span>
                  </div>
                  {counselingSession ? (
                    <p className="text-[11px] text-emerald-100 font-medium">
                      {counselingSession.date} • {counselingSession.counselor}
                    </p>
                  ) : (
                    <p className="text-[11px] text-emerald-100 font-medium">
                      Assigned to Counseling Session
                    </p>
                  )}
                </div>
              ) : isLeadConverted ? (
                <div className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2.5 px-4 text-xs font-extrabold text-white shadow-md shadow-indigo-600/20">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Converted to Admission</span>
                </div>
              ) : (
                /* Lead conversion / counseling schedule button */
                (hasActionPermission(user, "counseling.create") ||
                  hasActionPermission(user, "admissions.create") ||
                  hasActionPermission(user, "counseling.approve")) &&
                !isLeadLost && (
                  <button
                    onClick={() => setIsWizardOpen(true)}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 py-2.5 px-4 text-xs font-bold text-white shadow-md shadow-indigo-600/25 hover:from-violet-700 hover:to-indigo-700 transition-all cursor-pointer transform hover:scale-[1.01]"
                  >
                    <Sparkles className="h-4 w-4 text-amber-300 fill-amber-300 animate-pulse" />
                    <span>Convert Lead</span>
                  </button>
                )
              )}

              {/* Complete & Reschedule Follow-up governed by followups.edit */}
              {hasActionPermission(user, "followups.edit") && (
                <>
                  <button
                    onClick={() => onComplete(followup)}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-purple-600 py-2.5 px-4 text-xs font-bold text-white shadow-md shadow-purple-600/20 hover:bg-purple-700 transition-all cursor-pointer transform hover:scale-[1.01]"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Complete Follow-up</span>
                  </button>

                  <button
                    onClick={() => onReschedule(followup)}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2.5 px-4 text-xs font-bold text-white shadow-md shadow-indigo-600/20 hover:bg-indigo-700 transition-all"
                  >
                    <Calendar className="h-4 w-4" />
                    <span>Reschedule Follow-up</span>
                  </button>
                </>
              )}

              <button
                onClick={() => toast.info(`Initiating Phone Call to ${followup.mobile}`)}
                className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 px-4 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-all"
              >
                <Phone className="h-4 w-4 text-blue-500" />
                <span>Call Student ({followup.mobile})</span>
              </button>

              <button
                onClick={() => {
                  const targetNumber = followup.whatsapp || followup.mobile;
                  openCrmWhatsApp({
                    phone: targetNumber,
                    name: followup.studentName,
                    course: followup.course,
                    branch: followup.branch,
                  });
                }}
                className="w-full flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 py-2.5 px-4 text-xs font-bold text-emerald-700 hover:bg-emerald-100 transition-all cursor-pointer shadow-2xs active:scale-[0.99]"
              >
                <WhatsAppIcon className="h-4 w-4 text-[#25D366]" />
                <span>Open CRM WhatsApp Chat</span>
              </button>
            </div>
          </div>
        </div>

      </div>

      {(isTelecaller || hasActionPermission(user, "followups.create")) && (
        <LeadConversionWizardModal
          isOpen={isWizardOpen}
          lead={getLeadRecord()}
          skipBackendFollowupCreate={true}
          onClose={() => setIsWizardOpen(false)}
          onSuccess={handleConvertLeadSuccess}
        />
      )}
    </div>
  );
}
