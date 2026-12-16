"use client";

import React, { useState } from "react";
import {
  ArrowLeft,
  User,
  GraduationCap,
  BookOpen,
  FileText,
  IndianRupee,
  Users,
  Paperclip,
  Clock,
  History,
  Phone,
  MessageSquare,
  Mail,
  Calendar,
  Gift,
  CheckCircle2,
  XCircle,
  Building,
  Check,
  ArrowRight,
  Video,
  ExternalLink,
  Copy
} from "lucide-react";
import { CounselingRecord } from "@/mock/counseling-mock";
import { toast } from "sonner";
import { openWhatsAppChat, openCrmWhatsApp, sendWhatsAppMeetingTemplateInvite, WhatsAppIcon } from "@/lib/whatsapp";
import { CRMLifecycleStepper } from "@/components/common/crm-lifecycle-stepper";
import { getCourseFeeFromMasters } from "@/lib/academic-masters-utils";
import { ensureAdmissionRecord } from "@/lib/admission-sync";
import { UserAvatar } from "@/components/common/user-avatar";
import { guessGenderFromName } from "@/modules/leads/components/lead-conversion-wizard-modal";
import { useCRMStore } from "@/store/use-crm-store";
import { hasActionPermission } from "@/lib/use-permissions";
import { fetchLeadTimelineApi, PersistedCounselingRecord, CRM_API_BASE } from "@/lib/crm-workflow-api";
import { apiFetch } from "@/lib/api-client";
export { ensureAdmissionRecord };

interface CounselingWorkspaceProps {
  counseling: CounselingRecord;
  onBack: () => void;
  onComplete: (counseling: CounselingRecord) => void;
  onReschedule?: (counseling: CounselingRecord) => void;
  onCancel?: (counseling: CounselingRecord) => void;
}

export function CounselingWorkspace({
  counseling,
  onBack,
  onComplete,
  onReschedule,
  onCancel,
}: CounselingWorkspaceProps) {
  const user = useCRMStore((state) => state.user);
  const canCompleteCounseling =
    hasActionPermission(user, "counseling.approve") ||
    hasActionPermission(user, "counseling.edit");
  const canRescheduleCounseling =
    hasActionPermission(user, "counseling.edit") ||
    hasActionPermission(user, "counseling.create");
  const canCancelCounseling =
    hasActionPermission(user, "counseling.delete") ||
    hasActionPermission(user, "counseling.edit");
  const [activeTab, setActiveTab] = useState<
    "overview" | "student" | "academic" | "notes" | "fee" | "parent" | "documents" | "timeline" | "logs"
  >("overview");
  const [backendTimeline, setBackendTimeline] = useState<CounselingRecord["timeline"]>(counseling.timeline || []);

  React.useEffect(() => {
    const leadRef = (counseling as PersistedCounselingRecord).leadUuid || counseling.leadId || counseling.id;
    let active = true;
    fetchLeadTimelineApi(leadRef).then((events) => {
      if (!active || events.length === 0) return;
      setBackendTimeline(
        events.map((ev) => ({
          id: ev.id,
          title: ev.event || ev.title || ev.type,
          timestamp: ev.timestamp,
          completed: true,
          description: ev.description,
        })),
      );
    }).catch(() => null);
    return () => {
      active = false;
    };
  }, [counseling.id, counseling.leadId]);

  const [apiLead, setApiLead] = React.useState<any>(null);

  React.useEffect(() => {
    const leadRef = (counseling as PersistedCounselingRecord).leadUuid || counseling.leadId;
    if (!leadRef) return;
    let active = true;
    apiFetch(`${CRM_API_BASE}/leads/${leadRef}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!active || !json?.data) return;
        setApiLead(json.data);
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, [counseling.id, counseling.leadId, (counseling as PersistedCounselingRecord).leadUuid]);

  const matchingLead = React.useMemo(() => {
    if (typeof window === "undefined") return null;
    try {
      const rawLeads = JSON.parse(localStorage.getItem("system_leads_list") || "[]");
      const cleanPhone = (counseling.mobile || "").replace(/[^0-9]/g, "").slice(-10);
      return (
        rawLeads.find(
          (l: any) =>
            (counseling.leadId && (
              String(l.id) === String(counseling.leadId) ||
              String(l.leadId) === String(counseling.leadId) ||
              String(l.leadNumber) === String(counseling.leadId)
            )) ||
            (cleanPhone && cleanPhone.length >= 7 && (l.phone || l.mobile || "").replace(/[^0-9]/g, "").slice(-10) === cleanPhone) ||
            (counseling.email && l.email && l.email.toLowerCase() === counseling.email.toLowerCase()) ||
            (counseling.studentName && (l.studentName || l.name || `${l.firstName || ""} ${l.lastName || ""}`).trim().toLowerCase() === counseling.studentName.trim().toLowerCase())
        ) || null
      );
    } catch (e) {
      return null;
    }
  }, [counseling.id, counseling.leadId, counseling.mobile, counseling.email, counseling.studentName]);

  const effectiveLead = matchingLead || apiLead;

  const matchingAdmission = React.useMemo(() => {
    if (typeof window === "undefined") return null;
    try {
      const rawAdmissions = JSON.parse(localStorage.getItem("system_admissions_list") || "[]");
      const cleanPhone = (counseling.mobile || "").replace(/[^0-9]/g, "").slice(-10);
      return (
        rawAdmissions.find(
          (a: any) =>
            (counseling.leadId && (String(a.leadId) === String(counseling.leadId) || String(a.customLeadId) === String(counseling.leadId))) ||
            (cleanPhone && cleanPhone.length >= 7 && (a.mobile || a.phone || a.studentMobile || "").replace(/[^0-9]/g, "").slice(-10) === cleanPhone) ||
            (counseling.email && a.email && a.email.toLowerCase() === counseling.email.toLowerCase()) ||
            (counseling.studentName && (a.studentName || a.name || "").trim().toLowerCase() === counseling.studentName.trim().toLowerCase())
        ) || null
      );
    } catch (e) {
      return null;
    }
  }, [counseling.id, counseling.leadId, counseling.mobile, counseling.email, counseling.studentName]);

  const isDummyName = (val?: string) => !val || val === "Father Name" || val === "Mother Name" || val === "-" || val.trim() === "";

  const resolvedFatherName = !isDummyName((counseling as any).fatherName)
    ? (counseling as any).fatherName
    : (!isDummyName((counseling.parentDiscussion as any)?.fatherName)
      ? (counseling.parentDiscussion as any).fatherName
      : (!isDummyName(counseling.parentDiscussion?.parentName)
        ? counseling.parentDiscussion.parentName
        : (!isDummyName((counseling as any).parentName)
          ? (counseling as any).parentName
          : (!isDummyName(effectiveLead?.fatherName)
            ? effectiveLead.fatherName
            : (!isDummyName(effectiveLead?.parentName)
              ? effectiveLead.parentName
              : (!isDummyName(matchingAdmission?.fatherName)
                ? matchingAdmission.fatherName
                : "-"))))));

  const resolvedMotherName = !isDummyName((counseling as any).motherName)
    ? (counseling as any).motherName
    : (!isDummyName((counseling.parentDiscussion as any)?.motherName)
      ? (counseling.parentDiscussion as any).motherName
      : (!isDummyName(effectiveLead?.motherName)
        ? effectiveLead.motherName
        : (!isDummyName(matchingAdmission?.motherName)
          ? matchingAdmission.motherName
          : "-")));

  const isInvalid = (val?: string) => !val || val === "-" || val.trim() === "";

  const resolvedAddress = !isInvalid(counseling.address)
    ? counseling.address
    : (!isInvalid(effectiveLead?.address)
      ? effectiveLead.address
      : (!isInvalid(effectiveLead?.residentialAddress)
        ? effectiveLead.residentialAddress
        : "-"));

  const resolvedQualification = !isInvalid(counseling.academicProfile?.qualification)
    ? counseling.academicProfile.qualification
    : (!isInvalid(effectiveLead?.qualification)
      ? effectiveLead.qualification
      : (!isInvalid(effectiveLead?.highestQualification)
        ? effectiveLead.highestQualification
        : "-"));

  const resolvedBoard = !isInvalid(counseling.academicProfile?.boardOrUniversity)
    ? counseling.academicProfile.boardOrUniversity
    : (!isInvalid(effectiveLead?.board)
      ? effectiveLead.board
      : (!isInvalid(effectiveLead?.boardUniversity)
        ? effectiveLead.boardUniversity
        : "-"));

  const resolvedPassingYear = !isInvalid(counseling.academicProfile?.passingYear)
    ? counseling.academicProfile.passingYear
    : (!isInvalid(effectiveLead?.passingYear)
      ? effectiveLead.passingYear
      : "-");

  const resolvedPercentage = !isInvalid(counseling.academicProfile?.percentageOrCGPA)
    ? counseling.academicProfile.percentageOrCGPA
    : (!isInvalid(effectiveLead?.percentage)
      ? effectiveLead.percentage
      : "-");

  const resolvedGender = !isInvalid((counseling as any).gender)
    ? (counseling as any).gender
    : (!isInvalid(effectiveLead?.gender)
      ? effectiveLead.gender
      : (!isInvalid(matchingAdmission?.gender)
        ? matchingAdmission.gender
        : guessGenderFromName(counseling.studentName || effectiveLead?.studentName || (matchingAdmission as any)?.studentName)));

  const resolvedDob = !isInvalid((counseling as any).dob)
    ? (counseling as any).dob
    : (!isInvalid((counseling as any).dateOfBirth)
      ? (counseling as any).dateOfBirth
      : (!isInvalid(effectiveLead?.dateOfBirth)
        ? effectiveLead.dateOfBirth
        : (!isInvalid(effectiveLead?.dob)
          ? effectiveLead.dob
          : (!isInvalid(matchingAdmission?.dob)
            ? matchingAdmission.dob
            : "-"))));

  const resolvedSpecialization = !isInvalid((counseling as any).specialization)
    ? (counseling as any).specialization
    : (!isInvalid(effectiveLead?.specialization)
      ? effectiveLead.specialization
      : (!isInvalid(matchingAdmission?.specialization)
        ? matchingAdmission.specialization
        : "-"));

  const statusStr = String(counseling.status || "");
  const isExplicitlyScheduled =
    counseling.leadStatus === "Counseling Scheduled" ||
    counseling.leadStatus === "In Counseling" ||
    statusStr === "Today's Sessions" ||
    statusStr === "Upcoming" ||
    statusStr === "Missed" ||
    statusStr === "Follow-up" ||
    statusStr === "Rescheduled";

  const isCancelled =
    statusStr === "Cancelled" ||
    String((counseling as PersistedCounselingRecord).dbStatus || "").toUpperCase() === "CANCELLED";

  const isCompletedOrAdmissionReady =
    !isExplicitlyScheduled &&
    !isCancelled &&
    Boolean(
      counseling.isCounselingCompleted === true ||
      statusStr === "Admission Ready" ||
      statusStr === "Completed" ||
      statusStr === "Counseling Completed" ||
      counseling.leadStatus === "Counseling Completed"
    );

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
              src={counseling.photoUrl}
              name={counseling.studentName}
              shape="rounded"
              className="h-11 w-11 sm:h-12 sm:w-12 rounded-2xl object-cover ring-2 ring-purple-500/20 flex-shrink-0"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <h1 className="text-base sm:text-lg font-black text-slate-800 tracking-tight truncate">{counseling.studentName}</h1>
                <span className="font-mono text-[10px] sm:text-xs font-bold text-purple-600 bg-purple-50 px-2 py-0.5 rounded-lg border border-purple-100 whitespace-nowrap">
                  {counseling.counselingId}
                </span>
                <span className="font-mono text-[10px] sm:text-xs font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-lg border border-slate-200 whitespace-nowrap">
                  {counseling.leadId}
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500 font-medium mt-0.5 leading-relaxed">
                {counseling.interestedCourse}{resolvedSpecialization && resolvedSpecialization !== "-" ? ` (${resolvedSpecialization})` : ""} • {counseling.branch} • {counseling.sessionType} ({counseling.sessionDate} at {counseling.sessionTime})
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1 sm:pt-0 border-t sm:border-t-0 border-slate-100 w-full sm:w-auto">
          <span
            className={`px-2.5 py-1 rounded-full text-[11px] sm:text-xs font-bold whitespace-nowrap ${
              isCompletedOrAdmissionReady || counseling.status === "Completed" || (counseling.status as any) === "Counseling Completed"
                ? "bg-purple-100 text-purple-800 border border-purple-200"
                : counseling.status === "Follow-up" || (counseling.nextAction && counseling.nextAction.toLowerCase().includes("follow"))
                ? "bg-amber-100 text-amber-800 border border-amber-200"
                : "bg-blue-100 text-blue-800"
            }`}
          >
            Status: {isCompletedOrAdmissionReady || counseling.status === "Completed" || (counseling.status as any) === "Counseling Completed"
              ? "Counseling Completed"
              : counseling.status === "Follow-up" || (counseling.nextAction && counseling.nextAction.toLowerCase().includes("follow"))
              ? "Follow-up"
              : counseling.status}
          </span>
        </div>
      </div>

      {/* Grid: 9 Workspace Tabs (Left 8 cols) & Quick Action Control Panel (Right 4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Main Content Area */}
        <div className="lg:col-span-8 space-y-4">
          {/* Navigation Tabs */}
          <div className="flex items-center gap-1 bg-white p-1.5 rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
            {[
              { id: "overview", label: "Overview", icon: User },
              { id: "student", label: "Student Info", icon: GraduationCap },
              { id: "academic", label: "Academic Profile", icon: BookOpen },
              { id: "notes", label: "Counseling Notes", icon: FileText },
              { id: "fee", label: "Fee Discussion", icon: IndianRupee },
              { id: "parent", label: "Parent Discussion", icon: Users },
              { id: "documents", label: "Documents", icon: Paperclip },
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
                      ? "bg-purple-600 text-white shadow-md shadow-purple-600/20"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Tab Content Cards */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs min-h-[440px]">
            {/* 1. OVERVIEW */}
            {activeTab === "overview" && (
              <div className="space-y-6">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-800">Counseling Session Summary</h3>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-6 text-xs">
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Counseling ID</span>
                    <span className="font-mono font-bold text-purple-600 text-sm">{counseling.counselingId}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Lead ID</span>
                    <span className="font-mono font-bold text-slate-800 text-sm">{counseling.leadId}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Student Name</span>
                    <span className="font-bold text-slate-800 text-sm">{counseling.studentName}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Lead Status</span>
                    <span className={`font-bold ${isCompletedOrAdmissionReady ? "text-purple-600" : "text-blue-600"}`}>
                      {isCompletedOrAdmissionReady ? "Counseling Completed" : (counseling.leadStatus || "Counseling Scheduled")}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Assigned Counselor</span>
                    <span className="font-bold text-slate-800">{counseling.counselor}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Session Type</span>
                    <span className="font-bold text-emerald-600">{counseling.sessionType}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Interested Course</span>
                    <span className="font-bold text-slate-800">{counseling.interestedCourse}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Specialization</span>
                    <span className="font-bold text-slate-800">{resolvedSpecialization}</span>
                  </div>
                  {((counseling as any).meetingLink || ((counseling as any).counselingNotes as any)?.meetingLink) && (
                    <div className="sm:col-span-2 p-3 rounded-xl border border-emerald-200 bg-emerald-50/60 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="h-7 w-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
                          <Video className="h-4 w-4" />
                        </div>
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 block">
                            Google Meet Video Conference
                          </span>
                          <code className="text-xs font-mono font-bold text-emerald-900">
                            {(counseling as any).meetingLink || ((counseling as any).counselingNotes as any)?.meetingLink}
                          </code>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const link = (counseling as any).meetingLink || ((counseling as any).counselingNotes as any)?.meetingLink;
                            navigator.clipboard.writeText(link);
                            toast.success("Google Meet link copied!");
                          }}
                          className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-bold text-slate-700 hover:bg-slate-50 cursor-pointer shadow-2xs flex items-center gap-1"
                        >
                          <Copy className="h-3 w-3" />
                          <span>Copy</span>
                        </button>
                        <a
                          href={(counseling as any).meetingLink || ((counseling as any).counselingNotes as any)?.meetingLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold hover:bg-emerald-700 cursor-pointer shadow-xs flex items-center gap-1"
                        >
                          <ExternalLink className="h-3 w-3" />
                          <span>Join Video</span>
                        </a>
                      </div>
                    </div>
                  )}
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Session Date & Time</span>
                    <span className="font-bold text-slate-800">{counseling.sessionDate} at {counseling.sessionTime}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Session Outcome</span>
                    <span className={`font-bold ${isCompletedOrAdmissionReady ? "text-purple-600" : "text-slate-500 font-mono"}`}>
                      {isCompletedOrAdmissionReady ? (counseling.outcome || "Completed") : (counseling.outcome || "-")}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Next Action</span>
                    <span className={`font-bold ${isCompletedOrAdmissionReady ? "text-amber-600" : "text-slate-500 font-mono"}`}>
                      {isCompletedOrAdmissionReady ? (counseling.nextAction || "Admission Ready") : (counseling.nextAction || "-")}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* 2. STUDENT INFORMATION */}
            {activeTab === "student" && (
              <div className="space-y-6">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-800">Complete Student Information</h3>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-6 text-xs">
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Student Name</span>
                    <span className="font-bold text-slate-800 text-sm">{counseling.studentName}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Gender</span>
                    <span className="font-bold text-slate-800">{resolvedGender}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Date of Birth</span>
                    <span className="font-bold text-slate-800">{resolvedDob}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Mobile Number</span>
                    <span className="font-bold text-slate-800 flex items-center gap-1"><Phone className="h-3.5 w-3.5 text-blue-500" /> {counseling.mobile}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">WhatsApp</span>
                    <span className="font-bold text-emerald-600">{counseling.whatsapp}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Email Address</span>
                    <span className="font-bold text-slate-800 flex items-center gap-1"><Mail className="h-3.5 w-3.5 text-blue-500" /> {counseling.email}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Father Name</span>
                    <span className="font-bold text-slate-800">
                      {resolvedFatherName}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Mother Name</span>
                    <span className="font-bold text-slate-800">
                      {resolvedMotherName}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Parent Mobile</span>
                    <span className="font-bold text-slate-800">{counseling.parentMobile || counseling.mobile}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Interested Course</span>
                    <span className="font-bold text-slate-800">{counseling.interestedCourse}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Specialization</span>
                    <span className="font-bold text-slate-800">{resolvedSpecialization}</span>
                  </div>
                  <div className="md:col-span-1">
                    <span className="text-slate-400 font-semibold block mb-1">Residential Address</span>
                    <span className="font-medium text-slate-700">{resolvedAddress}</span>
                  </div>
                </div>
              </div>
            )}

            {/* 3. ACADEMIC PROFILE */}
            {activeTab === "academic" && (
              <div className="space-y-6">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-800">Academic Background & Qualifications</h3>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-6 text-xs">
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Highest Qualification</span>
                    <span className="font-bold text-slate-800">{resolvedQualification}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Board / University</span>
                    <span className="font-bold text-slate-800">{resolvedBoard}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Passing Year</span>
                    <span className="font-bold text-slate-800">{resolvedPassingYear}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Percentage / CGPA</span>
                    <span className="font-bold text-emerald-600 text-sm">{resolvedPercentage}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Entrance Exam Score</span>
                    <span className="font-bold text-slate-800">{counseling.academicProfile?.entranceExam || "N/A"}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Skills & Interests</span>
                    <span className="font-bold text-purple-600">{counseling.academicProfile?.skillsOrInterests || "-"}</span>
                  </div>
                </div>
              </div>
            )}

            {/* 4. COUNSELING NOTES */}
            {activeTab === "notes" && (
              <div className="space-y-5">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-800">Detailed Counseling Discussion Notes</h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200">
                    <span className="text-[10px] font-bold uppercase text-purple-600 block mb-1">Student Career Goals</span>
                    <p className="font-medium text-slate-800">{counseling.counselingNotes?.careerGoals || "-"}</p>
                  </div>
                  <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200">
                    <span className="text-[10px] font-bold uppercase text-emerald-600 block mb-1">Recommended Course</span>
                    <p className="font-bold text-emerald-700">{counseling.counselingNotes?.recommendedCourse || "-"}</p>
                  </div>
                  <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200">
                    <span className="text-[10px] font-bold uppercase text-amber-600 block mb-1">Student Concerns</span>
                    <p className="font-medium text-slate-800">{counseling.counselingNotes?.studentConcerns || "-"}</p>
                  </div>
                  <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200">
                    <span className="text-[10px] font-bold uppercase text-blue-600 block mb-1">Parent Questions</span>
                    <p className="font-medium text-slate-800">{counseling.counselingNotes?.parentQuestions || "-"}</p>
                  </div>
                  <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 md:col-span-2">
                    <span className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Counselor Remarks & Assessment</span>
                    <p className="font-medium text-slate-800">{counseling.counselingNotes?.counselorRemarks || "-"}</p>
                  </div>
                </div>
              </div>
            )}

            {/* 5. FEE DISCUSSION */}
            {activeTab === "fee" && (() => {
              const masterFee = getCourseFeeFromMasters(counseling.interestedCourse);
              const courseFee = masterFee > 0
                ? masterFee
                : (counseling.feeDiscussion?.courseFee && counseling.feeDiscussion.courseFee !== 240000 && counseling.feeDiscussion.courseFee !== 200000
                    ? counseling.feeDiscussion.courseFee
                    : 0);
              const scholarshipOffered = courseFee > 0 ? (counseling.feeDiscussion?.scholarshipOffered || 0) : 0;
              const discount = courseFee > 0 ? (counseling.feeDiscussion?.discount || 0) : 0;
              const finalAgreedFee = Math.max(0, courseFee - scholarshipOffered - discount);
              const rawPlan = counseling.feeDiscussion?.installmentPlan;
              const installmentPlan = courseFee > 0
                ? (rawPlan && rawPlan !== "2 Installments" && rawPlan !== "Semester-wise" ? rawPlan : "Standard")
                : "-";

              return (
                <div className="space-y-6">
                  <div className="border-b border-slate-100 pb-3">
                    <h3 className="text-sm font-bold text-slate-800">Fee Structure & Scholarship Discussion</h3>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                      <span className="text-[10px] uppercase font-bold text-slate-400">Course Fee</span>
                      <p className="text-base font-black text-slate-800">
                        {courseFee > 0 ? `₹${courseFee.toLocaleString("en-IN")}` : "₹0"}
                      </p>
                    </div>
                    <div className="p-3 bg-amber-50 rounded-xl border border-amber-200">
                      <span className="text-[10px] uppercase font-bold text-amber-600">Scholarship Offered</span>
                      <p className="text-base font-black text-amber-700">₹{scholarshipOffered.toLocaleString("en-IN")}</p>
                    </div>
                    <div className="p-3 bg-purple-50 rounded-xl border border-purple-200">
                      <span className="text-[10px] uppercase font-bold text-purple-600">Installment Plan</span>
                      <p className="text-xs font-bold text-purple-800 mt-1">{installmentPlan}</p>
                    </div>
                    <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200">
                      <span className="text-[10px] uppercase font-bold text-emerald-600">Final Agreed Fee</span>
                      <p className="text-base font-black text-emerald-700">
                        {finalAgreedFee > 0 ? `₹${finalAgreedFee.toLocaleString("en-IN")}` : "₹0"}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* 6. PARENT DISCUSSION */}
            {activeTab === "parent" && (
              <div className="space-y-6">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-800">Parent Interaction & Feedback</h3>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-6 text-xs">
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Parent Attended Session</span>
                    <span className={`font-bold ${counseling.parentDiscussion?.parentAttended ? "text-emerald-600" : "text-rose-600"}`}>
                      {counseling.parentDiscussion?.parentAttended ? "Yes (Attended)" : "No"}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Father Name</span>
                    <span className="font-bold text-slate-800">
                      {resolvedFatherName}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Mother Name</span>
                    <span className="font-bold text-slate-800">
                      {resolvedMotherName}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Key Decision Maker</span>
                    <span className="font-bold text-purple-600">{counseling.parentDiscussion?.decisionMaker || "Parent"}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Parent Questions</span>
                    <span className="font-medium text-slate-700">{counseling.parentDiscussion?.parentQuestions || "-"}</span>
                  </div>
                  <div className="md:col-span-3">
                    <span className="text-slate-400 font-semibold block mb-1">Parent Feedback</span>
                    <p className="font-medium text-slate-700 p-3 bg-slate-50 rounded-xl border border-slate-200">
                      {counseling.parentDiscussion?.parentFeedback || "No parent feedback recorded."}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* 7. DOCUMENTS */}
            {activeTab === "documents" && (
              <div className="space-y-6">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-800">Pre-Admission Uploaded Documents</h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {(counseling.documents || []).map((doc) => (
                    <div key={doc.id} className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold text-xs">
                          DOC
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-800">{doc.name}</p>
                          <span className="text-[10px] text-slate-400">{doc.type} • Uploaded {doc.uploadDate}</span>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                        {doc.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 8. TIMELINE */}
            {activeTab === "timeline" && (
              <div className="space-y-6">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-800">Counseling & Admission Timeline</h3>
                </div>

                <div className="space-y-4 relative pl-3 before:absolute before:left-5 before:top-2 before:bottom-2 before:w-0.5 before:bg-purple-100">
                  {backendTimeline.map((event) => (
                    <div key={event.id} className="flex items-start gap-4 relative z-10">
                      <div
                        className={`h-6 w-6 rounded-full flex items-center justify-center text-xs shrink-0 ring-4 ring-white ${
                          event.completed ? "bg-purple-600 text-white" : "bg-slate-200 text-slate-400"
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

            {/* 9. ACTIVITY LOGS */}
            {activeTab === "logs" && (
              <div className="space-y-6">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-800">Counseling Audit Logs</h3>
                </div>

                <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                      <tr>
                        <th className="p-3">User</th>
                        <th className="p-3">Action Description</th>
                        <th className="p-3">Date & Time</th>
                        <th className="p-3">IP Address</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(counseling.activityLogs || []).map((log) => (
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

        {/* Right Quick Actions Control Panel (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 pb-2">
              Quick Actions Panel
            </h3>

            <div className="space-y-2">
              {isCancelled ? (
                <div className="w-full rounded-xl bg-rose-50 border border-rose-200 py-3 px-4 text-xs text-rose-800 space-y-1">
                  <div className="flex items-center justify-center gap-2 font-bold">
                    <XCircle className="h-4 w-4 text-rose-600 flex-shrink-0" />
                    <span>Session Cancelled</span>
                  </div>
                  {(counseling as any).cancelReason && (
                    <p className="text-[11px] text-center text-rose-700 font-medium">
                      Reason: {(counseling as any).cancelReason}
                    </p>
                  )}
                </div>
              ) : !isCompletedOrAdmissionReady ? (
                <>
                  {canCompleteCounseling && (
                    <button
                      type="button"
                      onClick={() => onComplete(counseling)}
                      className="w-full flex items-center justify-center gap-2 rounded-xl bg-purple-600 py-2.5 px-4 text-xs font-bold text-white shadow-md shadow-purple-600/20 hover:bg-purple-700 transition-all cursor-pointer transform hover:scale-[1.01]"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Complete Counseling</span>
                    </button>
                  )}

                  {canRescheduleCounseling && onReschedule && (
                    <button
                      type="button"
                      onClick={() => onReschedule(counseling)}
                      className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-50 border border-indigo-200 py-2.5 px-4 text-xs font-bold text-indigo-700 hover:bg-indigo-100 transition-all cursor-pointer"
                    >
                      <Calendar className="h-4 w-4 text-indigo-600" />
                      <span>Reschedule Session</span>
                    </button>
                  )}

                  {canCancelCounseling && onCancel && (
                    <button
                      type="button"
                      onClick={() => onCancel(counseling)}
                      className="w-full flex items-center justify-center gap-2 rounded-xl bg-rose-50 border border-rose-200 py-2.5 px-4 text-xs font-bold text-rose-700 hover:bg-rose-100 transition-all cursor-pointer"
                    >
                      <XCircle className="h-4 w-4 text-rose-600" />
                      <span>Cancel Session</span>
                    </button>
                  )}
                </>
              ) : (
                <div className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-50 border border-emerald-300 py-3 px-4 text-xs font-bold text-emerald-800 shadow-2xs">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0" />
                  <span>Admission Ready</span>
                </div>
              )}

              {/* Google Meet Quick Actions */}
              {((counseling as any).meetingLink || ((counseling as any).counselingNotes as any)?.meetingLink) && (
                <>
                  <a
                    href={(counseling as any).meetingLink || ((counseling as any).counselingNotes as any)?.meetingLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 py-3 px-4 text-xs font-bold text-white transition-all cursor-pointer shadow-md shadow-emerald-500/20 active:scale-[0.99]"
                  >
                    <Video className="h-4 w-4" />
                    <span>Join Google Meet Video Call</span>
                    <ExternalLink className="h-3.5 w-3.5 opacity-80" />
                  </a>

                  <button
                    onClick={() => {
                      const meetUrl = (counseling as any).meetingLink || ((counseling as any).counselingNotes as any)?.meetingLink || "https://meet.google.com";
                      sendWhatsAppMeetingTemplateInvite({
                        phone: counseling.whatsapp || counseling.mobile,
                        studentName: counseling.studentName,
                        course: counseling.interestedCourse || "BCA",
                        date: counseling.sessionDate,
                        time: counseling.sessionTime,
                        counselorName: counseling.counselor,
                        meetingLink: meetUrl,
                        branchName: counseling.branch || "V-TECH SOLUTIONS",
                      });
                    }}
                    className="w-full flex items-center justify-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50/80 hover:bg-emerald-100 py-2.5 px-4 text-xs font-bold text-emerald-800 transition-all cursor-pointer shadow-2xs"
                  >
                    <WhatsAppIcon className="h-4 w-4 text-[#25D366]" />
                    <span>Send Official WhatsApp Template</span>
                  </button>
                </>
              )}

              <button
                onClick={() => {
                  const targetNumber = counseling.whatsapp || counseling.mobile;
                  openCrmWhatsApp({
                    phone: targetNumber,
                    name: counseling.studentName,
                    course: counseling.interestedCourse,
                    branch: counseling.branch,
                  });
                }}
                className="w-full flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 py-2.5 px-4 text-xs font-bold text-emerald-700 hover:bg-emerald-100 transition-all cursor-pointer shadow-2xs active:scale-[0.99]"
              >
                <WhatsAppIcon className="h-4 w-4 text-[#25D366]" />
                <span>Open CRM WhatsApp Chat</span>
              </button>

              <button
                onClick={() => toast.info("Fee Calculator & Estimate Generated")}
                className="w-full flex items-center justify-center gap-2 rounded-xl border border-amber-200 bg-amber-50 py-2.5 px-4 text-xs font-bold text-amber-700 hover:bg-amber-100 transition-all"
              >
                <IndianRupee className="h-4 w-4 text-amber-600" />
                <span>Estimate Fee</span>
              </button>

              <button
                onClick={() => toast.success("Scholarship Offer Letter Created")}
                className="w-full flex items-center justify-center gap-2 rounded-xl border border-purple-200 bg-purple-50 py-2.5 px-4 text-xs font-bold text-purple-700 hover:bg-purple-100 transition-all"
              >
                <Gift className="h-4 w-4 text-purple-600" />
                <span>Offer Scholarship</span>
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
