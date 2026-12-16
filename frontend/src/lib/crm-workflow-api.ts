import { apiFetch } from "@/lib/api-client";
import type {
  FollowupRecord,
  FollowupStatus,
  FollowupType,
  FollowupPriority,
} from "@/mock/followup-mock";
import type {
  CounselingRecord,
  CounselingStatus,
  SessionType,
} from "@/mock/counseling-mock";

export const CRM_API_BASE = `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}`;

export interface PersistedFollowupRecord extends FollowupRecord {
  leadUuid?: string;
  organizationId?: string;
  branchId?: string;
  assignedUserId?: string | null;
  dbStatus?: string;
  nextAction?: string;
  rescheduleCount?: number;
}

export interface PersistedCounselingRecord extends CounselingRecord {
  leadUuid?: string;
  organizationId?: string;
  branchId?: string;
  counselorId?: string | null;
  dbStatus?: string;
  meetingLink?: string;
}

export interface LeadTimelineEventItem {
  id: string;
  type: string;
  event: string;
  title?: string;
  description: string;
  timestamp: string;
  actor: string;
  actorRole: string;
  status: string;
}

function normalizeFollowupStatus(status?: string): FollowupStatus {
  const s = String(status || "").trim().toLowerCase();
  if (s === "completed") return "Completed";
  if (s === "overdue") return "Overdue";
  if (s === "missed" || s === "cancelled") return "Missed";
  if (s.includes("today")) return "Today's";
  return "Upcoming";
}

export interface BranchCounselorOption {
  id: string;
  employeeCode?: string;
  name: string;
  firstName?: string;
  lastName?: string;
  designation?: string;
  role: string;
  branchId?: string | null;
  branchName?: string | null;
}

export interface ApiActionResult<T> {
  data: T | null;
  error?: string;
}

function normalizeCounselingStatus(item: Record<string, unknown>): CounselingStatus {
  const dbStatus = String(item.dbStatus || item.status || "").toUpperCase();
  const nextAction = String(item.nextAction || "").toLowerCase();
  const leadStatus = String(item.leadStatus || "");

  if (dbStatus === "COMPLETED" || item.isCounselingCompleted === true) {
    if (leadStatus === "Admission Ready" || nextAction.includes("admission") || nextAction.includes("convert")) {
      return "Admission Ready";
    }
    return "Completed";
  }
  if (dbStatus === "CANCELLED") {
    return "Cancelled";
  }
  if (dbStatus === "RESCHEDULED") {
    return "Rescheduled";
  }
  if (dbStatus === "MISSED" || dbStatus === "NO_SHOW") {
    return "Missed";
  }
  if (nextAction.includes("follow")) return "Follow-up";
  if (String(item.status || "").toLowerCase().includes("today")) {
    return "Today's Sessions";
  }
  return "Upcoming";
}

function normalizeSessionType(mode?: string): SessionType {
  const m = String(mode || "").toLowerCase();
  if (m.includes("zoom")) return "Zoom";
  if (m.includes("online") || m.includes("meet")) return "Online (Google Meet)";
  if (m.includes("phone")) return "Phone Counseling";
  if (m.includes("offline")) return "Offline Counseling";
  return "Campus Visit";
}

export function mapBackendFollowup(raw: Record<string, unknown>): PersistedFollowupRecord {
  const notesArr = Array.isArray(raw.notes)
    ? (raw.notes as FollowupRecord["notes"])
    : [];
  const flpId = String(raw.followupId || raw.followupCode || raw.id || "FLP");
  const leadNum = String(raw.leadId || raw.leadUuid || "");
  const schedDate = String(raw.followupDate || raw.scheduledDate || "");

  return {
    id: String(raw.id || ""),
    followupId: flpId,
    leadId: leadNum,
    leadUuid: raw.leadUuid ? String(raw.leadUuid) : undefined,
    organizationId: raw.organizationId ? String(raw.organizationId) : undefined,
    branchId: raw.branchId ? String(raw.branchId) : undefined,
    assignedUserId: raw.assignedUserId ? String(raw.assignedUserId) : null,
    studentName: String(raw.studentName || "Student"),
    photoUrl: "",
    mobile: String(raw.mobile || ""),
    whatsapp: String(raw.whatsapp || raw.mobile || ""),
    email: String(raw.email || ""),
    parentMobile: raw.parentMobile ? String(raw.parentMobile) : undefined,
    course: String(raw.course || "-"),
    specialization: raw.specialization ? String(raw.specialization) : undefined,
    branch: String(raw.branch || "V-TECH SOLUTIONS"),
    leadSource: String(raw.leadSource || "Website"),
    leadStatus: String(raw.leadStatus || "Follow-up"),
    assignedUser: String(raw.assignedUser || "Unassigned"),
    counselor: raw.counselor ? String(raw.counselor) : undefined,
    followupDate: schedDate,
    followupTime: String(raw.followupTime || raw.scheduledTime || "10:00 AM"),
    type: (raw.type as FollowupType) || "Phone Call",
    priority: (raw.priority as FollowupPriority) || "Medium",
    status: normalizeFollowupStatus(String(raw.status || "")),
    dbStatus: raw.dbStatus ? String(raw.dbStatus) : undefined,
    outcome: raw.outcome ? (String(raw.outcome) as FollowupRecord["outcome"]) : undefined,
    nextAction: raw.nextAction ? String(raw.nextAction) : undefined,
    rescheduleCount: typeof raw.rescheduleCount === "number" ? raw.rescheduleCount : 0,
    previousFollowups: Array.isArray(raw.previousFollowups)
      ? (raw.previousFollowups as FollowupRecord["previousFollowups"])
      : [],
    notes: notesArr,
    timeline: Array.isArray(raw.timeline)
      ? (raw.timeline as FollowupRecord["timeline"])
      : [
          {
            id: `tl-${raw.id || "init"}`,
            title: "Follow-up Scheduled",
            timestamp: schedDate || "Scheduled",
            completed: true,
            description: `${String(raw.title || "Follow-up")} (${schedDate})`,
          },
        ],
    activityLogs: Array.isArray(raw.activityLogs)
      ? (raw.activityLogs as FollowupRecord["activityLogs"])
      : [],
  };
}

export function mapBackendCounseling(raw: Record<string, unknown>): PersistedCounselingRecord {
  const cNotes = (raw.counselingNotes as Record<string, unknown> | undefined) || {};
  const fDisc = (raw.feeDiscussion as Record<string, unknown> | undefined) || {};
  const acad = (raw.academicProfile as Record<string, unknown> | undefined) || {};
  const parent = (raw.parentDiscussion as Record<string, unknown> | undefined) || {};

  const father = raw.fatherName ? String(raw.fatherName) : (parent.fatherName && parent.fatherName !== "-" ? String(parent.fatherName) : undefined);
  const mother = raw.motherName ? String(raw.motherName) : (parent.motherName && parent.motherName !== "-" ? String(parent.motherName) : undefined);
  const parentMob = raw.parentMobile ? String(raw.parentMobile) : (raw.guardianMobile ? String(raw.guardianMobile) : undefined);
  const addr = raw.address ? String(raw.address) : undefined;
  const dob = raw.dateOfBirth ? String(raw.dateOfBirth) : (raw.dob ? String(raw.dob) : undefined);

  return {
    id: String(raw.id || ""),
    counselingId: String(raw.counselingId || raw.counselingCode || raw.id || "CNS"),
    leadId: String(raw.leadId || raw.leadUuid || ""),
    leadUuid: raw.leadUuid ? String(raw.leadUuid) : undefined,
    organizationId: raw.organizationId ? String(raw.organizationId) : undefined,
    branchId: raw.branchId ? String(raw.branchId) : undefined,
    counselorId: raw.counselorId ? String(raw.counselorId) : null,
    studentName: String(raw.studentName || "Student Lead"),
    photoUrl: "",
    mobile: String(raw.mobile || ""),
    whatsapp: String(raw.whatsapp || raw.mobile || ""),
    email: String(raw.email || "-"),
    gender: raw.gender ? String(raw.gender) : undefined,
    dob,
    dateOfBirth: dob,
    fatherName: father,
    motherName: mother,
    parentMobile: parentMob,
    address: addr,
    interestedCourse: String(raw.interestedCourse || "-"),
    specialization: raw.specialization ? String(raw.specialization) : undefined,
    branch: String(raw.branch || "V-TECH SOLUTIONS"),
    leadSource: String(raw.leadSource || "Website"),
    leadStatus: String(raw.leadStatus || "Counseling Scheduled"),
    counselor: String(raw.counselor || "Unassigned"),
    sessionDate: String(raw.sessionDate || raw.scheduledDate || ""),
    sessionTime: String(raw.sessionTime || raw.scheduledTime || "11:00 AM"),
    sessionType: normalizeSessionType(String(raw.sessionType || raw.mode || "")),
    meetingLink: (raw.meetingLink as string) || (cNotes.meetingLink as string) || undefined,
    status: normalizeCounselingStatus(raw),
    dbStatus: raw.dbStatus ? String(raw.dbStatus) : undefined,
    outcome: raw.outcome ? (String(raw.outcome) as CounselingRecord["outcome"]) : undefined,
    recommendation: raw.recommendation
      ? (String(raw.recommendation) as CounselingRecord["recommendation"])
      : undefined,
    nextAction: raw.nextAction
      ? (String(raw.nextAction) as CounselingRecord["nextAction"])
      : undefined,
    isCounselingCompleted: Boolean(raw.isCounselingCompleted || raw.dbStatus === "COMPLETED"),
    academicProfile: {
      qualification: String(acad.qualification || "-"),
      boardOrUniversity: String(acad.boardOrUniversity || "-"),
      passingYear: String(acad.passingYear || "-"),
      percentageOrCGPA: String(acad.percentageOrCGPA || "-"),
    },
    counselingNotes: {
      careerGoals: String(cNotes.careerGoals || "-"),
      recommendedCourse: String(cNotes.recommendedCourse || raw.interestedCourse || "-"),
      studentConcerns: String(cNotes.studentConcerns || "-"),
      parentQuestions: String(cNotes.parentQuestions || "-"),
      budgetDiscussion: String(cNotes.budgetDiscussion || "-"),
      scholarshipDiscussion: String(cNotes.scholarshipDiscussion || "-"),
      counselorRemarks: String(cNotes.counselorRemarks || ""),
    },
    feeDiscussion: {
      courseFee: Number(fDisc.courseFee || 0),
      registrationFee: Number(fDisc.registrationFee || 0),
      scholarshipOffered: Number(fDisc.scholarshipOffered || 0),
      discount: Number(fDisc.discount || 0),
      installmentPlan: String(fDisc.installmentPlan || "-"),
      studentBudget: Number(fDisc.studentBudget || 0),
      finalAgreedFee: Number(fDisc.finalAgreedFee || 0),
    },
    parentDiscussion: {
      parentAttended: Boolean(parent.parentAttended),
      parentName: String(parent.parentName || father || mother || "-"),
      fatherName: String(parent.fatherName && parent.fatherName !== "-" ? parent.fatherName : (father || "-")),
      motherName: String(parent.motherName && parent.motherName !== "-" ? parent.motherName : (mother || "-")),
      parentFeedback: String(parent.parentFeedback || "-"),
      decisionMaker: String(parent.decisionMaker || "Parent"),
      parentQuestions: String(parent.parentQuestions || "-"),
    },
    documents: [],
    timeline: Array.isArray(raw.timeline)
      ? (raw.timeline as CounselingRecord["timeline"])
      : [
          {
            id: `tl-${raw.id || "cns"}`,
            title: raw.isCounselingCompleted ? "Counseling Completed" : "Counseling Scheduled",
            timestamp: String(raw.sessionDate || "Scheduled"),
            completed: true,
            description: `${String(raw.sessionType || raw.mode || "Counseling")} with ${String(raw.counselor || "Counselor")}`,
          },
        ],
    activityLogs: Array.isArray(raw.activityLogs)
      ? (raw.activityLogs as CounselingRecord["activityLogs"])
      : [],
  };
}

export async function fetchFollowupsApi(): Promise<PersistedFollowupRecord[]> {
  const res = await apiFetch(`${CRM_API_BASE}/followups`);
  if (!res.ok) return [];
  const json = (await res.json().catch(() => null)) as { success?: boolean; data?: Record<string, unknown>[] } | null;
  if (!json?.success || !Array.isArray(json.data)) return [];
  return json.data.map(mapBackendFollowup);
}

export async function fetchLeadFollowupsApi(leadId: string): Promise<PersistedFollowupRecord[]> {
  const res = await apiFetch(`${CRM_API_BASE}/followups/lead/${encodeURIComponent(leadId)}`);
  if (!res.ok) return [];
  const json = (await res.json().catch(() => null)) as { success?: boolean; data?: Record<string, unknown>[] } | null;
  if (!json?.success || !Array.isArray(json.data)) return [];
  return json.data.map(mapBackendFollowup);
}

export async function createFollowupApi(payload: {
  leadId: string;
  title?: string;
  followupType?: string;
  priority?: string;
  scheduledDate: string;
  scheduledTime?: string;
  assignedUserId?: string;
  notes?: string;
}): Promise<PersistedFollowupRecord | null> {
  const res = await apiFetch(`${CRM_API_BASE}/followups`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) return null;
  const json = (await res.json().catch(() => null)) as { data?: Record<string, unknown> } | null;
  return json?.data ? mapBackendFollowup(json.data) : null;
}

export async function rescheduleFollowupApi(
  followupId: string,
  payload: { newDate: string; newTime?: string; reason?: string },
): Promise<PersistedFollowupRecord | null> {
  const res = await apiFetch(`${CRM_API_BASE}/followups/${encodeURIComponent(followupId)}/reschedule`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) return null;
  const json = (await res.json().catch(() => null)) as { data?: Record<string, unknown> } | null;
  return json?.data ? mapBackendFollowup(json.data) : null;
}

export async function addFollowupNoteApi(
  followupId: string,
  content: string,
): Promise<PersistedFollowupRecord | null> {
  const res = await apiFetch(`${CRM_API_BASE}/followups/${encodeURIComponent(followupId)}/notes`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content }),
  });
  if (!res.ok) return null;
  const json = (await res.json().catch(() => null)) as { data?: Record<string, unknown> } | null;
  return json?.data ? mapBackendFollowup(json.data) : null;
}

export async function completeFollowupApi(
  followupId: string,
  payload: {
    outcome: string;
    notes: string;
    nextAction?: string;
    nextDate?: string;
    nextTime?: string;
    counselingMode?: string;
    counselorId?: string;
    counselor?: string;
  },
): Promise<{
  completedFollowup: PersistedFollowupRecord | null;
  nextFollowupRecord: PersistedFollowupRecord | null;
  counselingRecord: PersistedCounselingRecord | null;
} | null> {
  const res = await apiFetch(`${CRM_API_BASE}/followups/${encodeURIComponent(followupId)}/complete`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) return null;
  const json = (await res.json().catch(() => null)) as {
    data?: {
      completedFollowup?: Record<string, unknown>;
      nextFollowupRecord?: Record<string, unknown> | null;
      counselingRecord?: Record<string, unknown> | null;
    };
  } | null;
  if (!json?.data) return null;
  return {
    completedFollowup: json.data.completedFollowup ? mapBackendFollowup(json.data.completedFollowup) : null,
    nextFollowupRecord: json.data.nextFollowupRecord ? mapBackendFollowup(json.data.nextFollowupRecord) : null,
    counselingRecord: json.data.counselingRecord ? mapBackendCounseling(json.data.counselingRecord) : null,
  };
}

export async function fetchCounselingSessionsApi(): Promise<PersistedCounselingRecord[]> {
  const res = await apiFetch(`${CRM_API_BASE}/counseling`);
  if (!res.ok) return [];
  const json = (await res.json().catch(() => null)) as { success?: boolean; data?: Record<string, unknown>[] } | null;
  if (!json?.success || !Array.isArray(json.data)) return [];
  return json.data.map(mapBackendCounseling);
}

export async function fetchLeadCounselingApi(leadId: string): Promise<PersistedCounselingRecord[]> {
  const res = await apiFetch(`${CRM_API_BASE}/counseling/lead/${encodeURIComponent(leadId)}`);
  if (!res.ok) return [];
  const json = (await res.json().catch(() => null)) as { success?: boolean; data?: Record<string, unknown>[] } | null;
  if (!json?.success || !Array.isArray(json.data)) return [];
  return json.data.map(mapBackendCounseling);
}

export async function scheduleCounselingSessionApi(payload: {
  leadId: string;
  counselorId?: string;
  counselor?: string;
  date?: string;
  scheduledDate?: string;
  time?: string;
  scheduledTime?: string;
  mode?: string;
  interestedCourse?: string;
  remarks?: string;
  meetingLink?: string;
  fatherName?: string;
  motherName?: string;
  parentMobile?: string;
  dateOfBirth?: string;
  address?: string;
}): Promise<PersistedCounselingRecord | null> {
  const res = await apiFetch(`${CRM_API_BASE}/counseling/schedule`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) return null;
  const json = (await res.json().catch(() => null)) as { data?: Record<string, unknown> } | null;
  return json?.data ? mapBackendCounseling(json.data) : null;
}

export async function fetchBranchCounselorsApi(
  branchId?: string,
): Promise<BranchCounselorOption[]> {
  const query = branchId && branchId !== "branch-all" && branchId !== "All Branches"
    ? `?branchId=${encodeURIComponent(branchId)}`
    : "";
  const res = await apiFetch(`${CRM_API_BASE}/users/counselors${query}`).catch(() => null);
  if (!res || !res.ok) return [];
  const json = (await res.json().catch(() => null)) as {
    success?: boolean;
    data?: { items?: BranchCounselorOption[] };
  } | null;
  if (!json?.success || !Array.isArray(json.data?.items)) return [];
  return json.data.items.filter((u) => Boolean(u && u.id));
}

export async function rescheduleCounselingSessionApi(
  sessionId: string,
  payload: { newDate: string; newTime?: string; mode?: string; reason?: string },
): Promise<ApiActionResult<PersistedCounselingRecord>> {
  try {
    const res = await apiFetch(`${CRM_API_BASE}/counseling/${encodeURIComponent(sessionId)}/reschedule`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = (await res.json().catch(() => null)) as {
      data?: Record<string, unknown>;
      message?: string;
    } | null;
    if (!res.ok) {
      return { data: null, error: json?.message || `Failed to reschedule counseling (${res.status})` };
    }
    return { data: json?.data ? mapBackendCounseling(json.data) : null };
  } catch (err: unknown) {
    return { data: null, error: err instanceof Error ? err.message : "Network error while rescheduling" };
  }
}

export async function cancelCounselingSessionApi(
  sessionId: string,
  payload: { reason?: string },
): Promise<ApiActionResult<PersistedCounselingRecord>> {
  try {
    const res = await apiFetch(`${CRM_API_BASE}/counseling/${encodeURIComponent(sessionId)}/cancel`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = (await res.json().catch(() => null)) as {
      data?: Record<string, unknown>;
      message?: string;
    } | null;
    if (!res.ok) {
      return { data: null, error: json?.message || `Failed to cancel counseling (${res.status})` };
    }
    return { data: json?.data ? mapBackendCounseling(json.data) : null };
  } catch (err: unknown) {
    return { data: null, error: err instanceof Error ? err.message : "Network error while cancelling" };
  }
}

export async function completeCounselingSessionApi(
  sessionId: string,
  payload: {
    outcome?: string;
    recommendation?: string;
    nextAction?: string;
    remarks?: string;
    counselor?: string;
    counselingNotes?: Record<string, unknown>;
    feeDiscussion?: Record<string, unknown>;
    academicProfile?: Record<string, unknown>;
    parentDiscussion?: Record<string, unknown>;
  },
): Promise<PersistedCounselingRecord | null> {
  const res = await apiFetch(`${CRM_API_BASE}/counseling/${encodeURIComponent(sessionId)}/complete`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) return null;
  const json = (await res.json().catch(() => null)) as { data?: Record<string, unknown> } | null;
  return json?.data ? mapBackendCounseling(json.data) : null;
}

export async function fetchLeadTimelineApi(leadId: string): Promise<LeadTimelineEventItem[]> {
  const res = await apiFetch(`${CRM_API_BASE}/leads/${encodeURIComponent(leadId)}/timeline`);
  if (!res.ok) return [];
  const json = (await res.json().catch(() => null)) as { success?: boolean; data?: LeadTimelineEventItem[] } | null;
  return json?.success && Array.isArray(json.data) ? json.data : [];
}

export async function addLeadTimelineNoteApi(
  leadId: string,
  payload: { type: string; event: string; description: string },
): Promise<boolean> {
  const res = await apiFetch(`${CRM_API_BASE}/leads/${encodeURIComponent(leadId)}/timeline`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return res.ok;
}

export interface EligibleLeadOption {
  id: string;
  leadId?: string;
  studentName: string;
  mobile?: string;
  interestedCourse?: string;
  branch?: string;
  status?: string;
}

/** Fetches active (non-converted, non-lost) leads across array and envelope `/leads` payloads. */
export async function fetchEligibleLeadsForSchedulingApi(): Promise<EligibleLeadOption[]> {
  const res = await apiFetch(`${CRM_API_BASE}/leads?limit=500`).catch(() => null);
  if (!res || !res.ok) return [];
  const json = (await res.json().catch(() => null)) as {
    success?: boolean;
    data?:
      | Array<Record<string, unknown>>
      | {
          leads?: Array<Record<string, unknown>>;
          assignedLeads?: Array<Record<string, unknown>>;
          importedLeads?: Array<Record<string, unknown>>;
        };
  } | null;
  if (!json?.success || !json.data) return [];

  const rawLists: Array<Record<string, unknown>> = Array.isArray(json.data)
    ? json.data
    : [
        ...(Array.isArray(json.data.assignedLeads) ? json.data.assignedLeads : []),
        ...(Array.isArray(json.data.importedLeads) ? json.data.importedLeads : []),
        ...(Array.isArray(json.data.leads) ? json.data.leads : []),
      ];

  const seen = new Map<string, EligibleLeadOption>();
  for (const row of rawLists) {
    const id = String(row.id || row.leadId || "").trim();
    if (!id || seen.has(id)) continue;
    const statusLower = String(row.status || "").toLowerCase();
    if (statusLower === "converted" || statusLower.includes("lost")) continue;
    const fullName =
      row.studentName ||
      [row.firstName, row.lastName].filter(Boolean).join(" ").trim() ||
      "Student";
    seen.set(id, {
      id,
      leadId: row.leadId ? String(row.leadId) : undefined,
      studentName: String(fullName),
      mobile: row.mobile ? String(row.mobile) : "",
      interestedCourse: row.interestedCourse ? String(row.interestedCourse) : undefined,
      branch: row.branch ? String(row.branch) : undefined,
      status: row.status ? String(row.status) : undefined,
    });
  }
  return Array.from(seen.values());
}

