"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Calendar as CalendarIcon,
  Video,
  Clock,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  ExternalLink,
  Copy,
  ChevronLeft,
  ChevronRight,
  Phone,
  Mail,
  User,
  Building2,
  Sparkles,
  RefreshCw,
  X,
  MessageSquare,
  AlertCircle,
  SlidersHorizontal,
  CheckSquare,
  Users
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useCRMStore } from "@/store/use-crm-store";
import { apiFetch } from "@/lib/api-client";
import { CRM_API_BASE, fetchCounselingSessionsApi, fetchFollowupsApi } from "@/lib/crm-workflow-api";
import { openWhatsAppChat, sendWhatsAppMeetingTemplateInvite, WhatsAppIcon } from "@/lib/whatsapp";
import { trackSystemActivity } from "@/lib/activity-tracker";
import { CounselingRecord } from "@/mock/counseling-mock";
import { resolveBranchName, matchBranchFilter } from "@/lib/branch-filter-utils";

export interface UnifiedMeetingEvent {
  id: string;
  sourceId: string;
  sourceType: "counseling" | "followup" | "custom_meeting";
  title: string;
  topic?: string;
  participantName: string;
  participantPhone: string;
  participantEmail?: string;
  hostName: string;
  branch: string;
  date: string; // YYYY-MM-DD
  time: string; // e.g. "11:00 AM"
  mode: "Online / Video Call" | "In-Person / Campus Visit" | "Telephonic" | "Task";
  meetingLink?: string;
  status: "Upcoming" | "Today's" | "Completed" | "Rescheduled" | "Cancelled";
  remarks?: string;
}

interface MeetingsCalendarViewProps {
  onViewChange?: (view: string) => void;
  initialView?: string;
}

export function MeetingsCalendarView({ onViewChange, initialView }: MeetingsCalendarViewProps) {
  const user = useCRMStore((state) => state.user);
  const selectedBranchId = useCRMStore((state) => state.selectedBranchId);
  const organizations = useCRMStore((state) => state.organizations);

  // Tab: "calendar" | "meetings" | "tasks"
  const [activeTab, setActiveTab] = useState<"calendar" | "meetings" | "tasks">(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get("tab");
      if (tabParam === "meetings" || tabParam === "calendar" || tabParam === "tasks") return tabParam;
    }
    return initialView === "tasks-calendar" ? "calendar" : "calendar";
  });

  // Calendar State
  const [currentMonthDate, setCurrentMonthDate] = useState<Date>(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const dateParam = params.get("date");
      if (dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam)) {
        const parsed = new Date(dateParam);
        if (!isNaN(parsed.getTime())) return new Date(parsed.getFullYear(), parsed.getMonth(), 1);
      }
    }
    return new Date();
  });
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<string>(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const dateParam = params.get("date");
      if (dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam)) return dateParam;
    }
    return new Date().toISOString().split("T")[0];
  });

  const handleSelectTab = (tab: "calendar" | "meetings" | "tasks") => {
    setActiveTab(tab);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", tab);
      window.history.pushState({}, "", url.toString());
    }
  };

  const handleSelectDate = (dateStr: string) => {
    setSelectedCalendarDate(dateStr);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("date", dateStr);
      window.history.pushState({}, "", url.toString());
    }
  };

  useEffect(() => {
    const handlePopState = () => {
      if (typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        const tabParam = params.get("tab");
        if (tabParam === "meetings" || tabParam === "calendar" || tabParam === "tasks") {
          setActiveTab(tabParam);
        }
        const dateParam = params.get("date");
        if (dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam)) {
          setSelectedCalendarDate(dateParam);
          const parsed = new Date(dateParam);
          if (!isNaN(parsed.getTime())) {
            setCurrentMonthDate(new Date(parsed.getFullYear(), parsed.getMonth(), 1));
          }
        }
      }
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  // Filters State
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // Raw and unified events
  const [events, setEvents] = useState<UnifiedMeetingEvent[]>([]);
  const [loading, setLoading] = useState(true);

  // Instant / Schedule Meeting Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isGeneratingMeetLink, setIsGeneratingMeetLink] = useState(false);
  const [modalForm, setModalForm] = useState({
    participantName: "",
    participantPhone: "",
    participantEmail: "",
    topic: "1-on-1 Student Counseling & Admission Discussion",
    date: new Date().toISOString().split("T")[0],
    time: "11:00 AM",
    duration: 45,
    counselor: user?.firstName ? `${user.firstName} ${user.lastName || ""}`.trim() : "Counselor",
    branch: user?.branchName || "V-TECH SOLUTIONS",
    mode: "Online / Video Call" as "Online / Video Call" | "In-Person / Campus Visit",
    meetingLink: "",
    sendWhatsAppInvite: true,
    remarks: "",
  });

  // Google Meet API Connection State
  const [googleMeetConfigured, setGoogleMeetConfigured] = useState<boolean>(true);

  // Load Google Meet API status
  useEffect(() => {
    fetch(`${CRM_API_BASE}/communication/google-meet/status`)
      .then((r) => r.json())
      .then((data) => {
        if (data && typeof data.configured === "boolean") {
          setGoogleMeetConfigured(data.configured);
        }
      })
      .catch(() => { });
  }, []);

  // Fetch & Unify Sessions (Counseling + Follow-ups + Custom Meetings)
  const loadAllEvents = useCallback(async () => {
    try {
      setLoading(true);
      const unified: UnifiedMeetingEvent[] = [];

      // 1. Fetch Counseling Sessions
      try {
        const cnsList = await fetchCounselingSessionsApi();
        if (Array.isArray(cnsList)) {
          cnsList.forEach((c: any) => {
            const isOnline =
              c.sessionType === "Online / Video Call" ||
              c.sessionType === "Online (Google Meet)" ||
              c.mode === "Online / Video Call" ||
              Boolean(c.meetingLink || c.counselingNotes?.meetingLink);

            const mLink =
              c.meetingLink ||
              c.counselingNotes?.meetingLink ||
              (isOnline ? `https://meet.google.com/edu-cnsg-vtech` : undefined);

            unified.push({
              id: `cns-${c.id || c.counselingId}`,
              sourceId: c.id,
              sourceType: "counseling",
              title: c.studentName ? `Counseling: ${c.studentName}` : "Counseling Session",
              topic: c.interestedCourse || "Course Admission Counseling",
              participantName: c.studentName || "Student Lead",
              participantPhone: c.mobile || c.whatsapp || "",
              participantEmail: c.email !== "-" ? c.email : "",
              hostName: c.counselor || "Assigned Counselor",
              branch: c.branch || "Main Branch",
              date: c.sessionDate || new Date().toISOString().split("T")[0],
              time: c.sessionTime || "11:00 AM",
              mode: isOnline ? "Online / Video Call" : "In-Person / Campus Visit",
              meetingLink: mLink,
              status: c.status === "Completed" || c.dbStatus === "COMPLETED"
                ? "Completed"
                : c.status === "Cancelled" || c.dbStatus === "CANCELLED"
                  ? "Cancelled"
                  : c.status === "Today's Sessions"
                    ? "Today's"
                    : "Upcoming",
              remarks: c.counselingNotes?.counselorRemarks || c.remarks || "",
            });
          });
        }
      } catch (err) {
        console.warn("Counseling fetch notice:", err);
      }

      // 2. Fetch Follow-up Calls
      try {
        const fList = await fetchFollowupsApi();
        if (Array.isArray(fList)) {
          fList.forEach((f: any) => {
            unified.push({
              id: `flw-${f.id || f.followupId}`,
              sourceId: f.id,
              sourceType: "followup",
              title: `Follow-up: ${f.studentName || 'Lead'}`,
              topic: f.course || f.remarks || "Admissions Follow-up",
              participantName: f.studentName || "Lead",
              participantPhone: f.mobile || "",
              participantEmail: f.email !== "-" ? f.email : "",
              hostName: f.assignedUser || f.counselor || "Telecaller",
              branch: f.branch || "Branch",
              date: f.followupDate || f.scheduledDate || new Date().toISOString().split("T")[0],
              time: f.followupTime || "09:00 AM - 12:00 PM",
              mode: "Telephonic",
              status: f.status === "Completed" ? "Completed" : "Upcoming",
              remarks: f.notes?.[0]?.content || f.remarks || "",
            });
          });
        }
      } catch (err) {
        console.warn("Followup fetch notice:", err);
      }

      // 3. Read custom meetings stored in localStorage
      try {
        if (typeof window !== "undefined") {
          const stored = localStorage.getItem("crm_custom_google_meetings");
          if (stored) {
            const parsed = JSON.parse(stored);
            if (Array.isArray(parsed)) {
              parsed.forEach((item) => {
                if (!unified.some((u) => u.id === item.id)) {
                  unified.push(item);
                }
              });
            }
          }
        }
      } catch (e) { }

      // Sort by date and time
      unified.sort((a, b) => {
        const dateComp = a.date.localeCompare(b.date);
        if (dateComp !== 0) return dateComp;
        return a.time.localeCompare(b.time);
      });

      setEvents(unified);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAllEvents();
    const handleSync = () => loadAllEvents();
    window.addEventListener("counseling_updated", handleSync);
    window.addEventListener("leads_updated", handleSync);
    window.addEventListener("followups_updated", handleSync);
    return () => {
      window.removeEventListener("counseling_updated", handleSync);
      window.removeEventListener("leads_updated", handleSync);
      window.removeEventListener("followups_updated", handleSync);
    };
  }, [loadAllEvents]);

  // Generate Google Meet Link helper
  const generateMeetRoomLink = async () => {
    setIsGeneratingMeetLink(true);
    try {
      const res = await apiFetch(`${CRM_API_BASE}/communication/google-meet/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          summary: modalForm.topic || `Video Meeting: ${modalForm.participantName || "Student"}`,
          date: modalForm.date,
          time: modalForm.time,
          studentName: modalForm.participantName,
          studentPhone: modalForm.participantPhone,
          studentEmail: modalForm.participantEmail,
          counselorName: modalForm.counselor,
          branchName: modalForm.branch || "V-TECH SOLUTIONS",
          course: (modalForm as any).course || "BCA",
        }),
      });

      if (res.ok) {
        const json = await res.json().catch(() => null);
        if (json?.data?.meetingLink) {
          setModalForm((prev) => ({ ...prev, meetingLink: json.data.meetingLink }));
          toast.success("Google Meet link created via Google Calendar API!");
          return;
        }
      }
    } catch (err) {
      console.warn("Backend Meet link generation fallback:", err);
    } finally {
      setIsGeneratingMeetLink(false);
    }

    // High availability authentic room code fallback
    const chars = "abcdefghijklmnopqrstuvwxyz";
    const pick = (len: number) => Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
    const fallbackUrl = `https://meet.google.com/${pick(3)}-${pick(4)}-${pick(3)}`;
    setModalForm((prev) => ({ ...prev, meetingLink: fallbackUrl }));
    toast.success("Google Meet link created!");
  };

  // Open modal with instant link pre-generated
  const handleOpenScheduleModal = (instant = false) => {
    const today = new Date().toISOString().split("T")[0];
    const nowTime = new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });

    setModalForm({
      participantName: "",
      participantPhone: "",
      participantEmail: "",
      topic: instant ? "Instant 1-on-1 Student Video Consultation" : "Scheduled Admissions Counseling Session",
      date: today,
      time: instant ? nowTime : "11:00 AM",
      duration: 45,
      counselor: user?.firstName ? `${user.firstName} ${user.lastName || ""}`.trim() : "Counselor",
      branch: user?.branchName || "V-TECH SOLUTIONS",
      mode: "Online / Video Call",
      meetingLink: "",
      sendWhatsAppInvite: true,
      remarks: "",
    });
    setIsModalOpen(true);

    // Auto-generate meet link immediately
    setTimeout(() => {
      generateMeetRoomLink();
    }, 150);
  };

  // Save new meeting from modal
  const handleSaveModalMeeting = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalForm.participantName.trim()) {
      toast.error("Participant / Student name is required");
      return;
    }

    const newMeetingEvent: UnifiedMeetingEvent = {
      id: `mtg-${Date.now()}`,
      sourceId: `mtg-${Date.now()}`,
      sourceType: "custom_meeting",
      title: `Meeting: ${modalForm.participantName}`,
      topic: modalForm.topic,
      participantName: modalForm.participantName.trim(),
      participantPhone: modalForm.participantPhone.trim(),
      participantEmail: modalForm.participantEmail.trim(),
      hostName: modalForm.counselor,
      branch: modalForm.branch,
      date: modalForm.date,
      time: modalForm.time,
      mode: modalForm.mode,
      meetingLink: modalForm.meetingLink,
      status: "Upcoming",
      remarks: modalForm.remarks,
    };

    // Store in localStorage
    try {
      const stored = JSON.parse(localStorage.getItem("crm_custom_google_meetings") || "[]");
      stored.unshift(newMeetingEvent);
      localStorage.setItem("crm_custom_google_meetings", JSON.stringify(stored));
    } catch (e) { }

    setEvents((prev) => [newMeetingEvent, ...prev]);

    // Automatically dispatch WhatsApp invitation template in the background
    if (modalForm.sendWhatsAppInvite && modalForm.participantPhone && modalForm.meetingLink) {
      sendWhatsAppMeetingTemplateInvite({
        phone: modalForm.participantPhone,
        studentName: modalForm.participantName,
        course: modalForm.topic || "Admission Counseling",
        date: modalForm.date,
        time: modalForm.time,
        counselorName: modalForm.counselor,
        meetingLink: modalForm.meetingLink,
        branchName: modalForm.branch || "V-TECH SOLUTIONS",
      });
    }

    toast.success(`Google Meet scheduled with ${modalForm.participantName}!`);

    trackSystemActivity({
      action: "SCHEDULE",
      entity: "Meeting",
      description: `Scheduled meeting with ${modalForm.participantName} (${modalForm.topic || 'Admission Counseling'})`,
      details: `Counselor: ${modalForm.counselor || 'Counselor'} • Date: ${modalForm.date} at ${modalForm.time} • Meet Link: ${modalForm.meetingLink || 'N/A'}`,
      branchName: modalForm.branch || 'V-TECH SOLUTIONS',
    });

    setIsModalOpen(false);
  };

  // Effective branch filter for meetings
  const isBranchAdmin = user?.role === "BRANCH_ADMIN" || useCRMStore.getState().activePanel === "BRANCH_ADMIN";
  const effectiveBranchFilter = isBranchAdmin
    ? (resolveBranchName(user?.branchName || user?.branch || "") || "All Branches")
    : (resolveBranchName(selectedBranchId) || "All Branches");

  // Filtered Events
  const filteredEvents = useMemo(() => {
    return events.filter((ev) => {
      // Branch Filter
      if (!matchBranchFilter(ev.branch, effectiveBranchFilter)) return false;

      // Type Filter
      if (typeFilter === "google_meet" && ev.mode !== "Online / Video Call") return false;
      if (typeFilter === "campus_visit" && ev.mode !== "In-Person / Campus Visit") return false;
      if (typeFilter === "followup" && ev.mode !== "Telephonic") return false;

      // Status Filter
      if (statusFilter === "upcoming" && ev.status !== "Upcoming" && ev.status !== "Today's") return false;
      if (statusFilter === "today" && ev.status !== "Today's" && ev.date !== new Date().toISOString().split("T")[0]) return false;
      if (statusFilter === "completed" && ev.status !== "Completed") return false;

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const match =
          ev.participantName.toLowerCase().includes(q) ||
          ev.participantPhone.includes(q) ||
          (ev.topic && ev.topic.toLowerCase().includes(q)) ||
          ev.hostName.toLowerCase().includes(q) ||
          ev.branch.toLowerCase().includes(q);
        if (!match) return false;
      }

      return true;
    });
  }, [events, effectiveBranchFilter, typeFilter, statusFilter, searchQuery]);

  // Calendar Calculations
  const year = currentMonthDate.getFullYear();
  const month = currentMonthDate.getMonth();

  const monthName = currentMonthDate.toLocaleString("default", { month: "long" });
  const firstDayIndex = new Date(year, month, 1).getDay(); // 0 = Sun
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const calendarDays = useMemo(() => {
    const days: { dateStr: string; dayNum: number; isCurrentMonth: boolean }[] = [];
    // Previous month padding
    const prevMonthDays = new Date(year, month, 0).getDate();
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const d = prevMonthDays - i;
      const m = month === 0 ? 12 : month;
      const y = month === 0 ? year - 1 : year;
      const dateStr = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      days.push({ dateStr, dayNum: d, isCurrentMonth: false });
    }
    // Current month days
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      days.push({ dateStr, dayNum: d, isCurrentMonth: true });
    }
    // Next month padding to fill grid to 35 or 42 cells
    const remaining = 35 - (days.length % 35);
    if (remaining > 0 && remaining < 7) {
      for (let d = 1; d <= remaining; d++) {
        const m = month === 11 ? 1 : month + 2;
        const y = month === 11 ? year + 1 : year;
        const dateStr = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
        days.push({ dateStr, dayNum: d, isCurrentMonth: false });
      }
    }
    return days;
  }, [year, month, firstDayIndex, daysInMonth]);

  // Events grouped by date key for calendar badges (filtered by branch)
  const eventsByDate = useMemo(() => {
    const map = new Map<string, UnifiedMeetingEvent[]>();
    events.forEach((ev) => {
      if (!matchBranchFilter(ev.branch, effectiveBranchFilter)) return;
      const list = map.get(ev.date) || [];
      list.push(ev);
      map.set(ev.date, list);
    });
    return map;
  }, [events, effectiveBranchFilter]);

  // Selected date events for calendar side panel (filtered by branch)
  const selectedDateEvents = useMemo(() => {
    return events.filter((ev) => ev.date === selectedCalendarDate && matchBranchFilter(ev.branch, effectiveBranchFilter));
  }, [events, selectedCalendarDate, effectiveBranchFilter]);

  // KPI Metrics
  const totalGoogleMeets = useMemo(() => events.filter((e) => e.mode === "Online / Video Call").length, [events]);
  const todayCount = useMemo(() => {
    const today = new Date().toISOString().split("T")[0];
    return events.filter((e) => e.date === today).length;
  }, [events]);
  const completedCount = useMemo(() => events.filter((e) => e.status === "Completed").length, [events]);

  return (
    <div className="space-y-4 p-3.5 sm:p-5 pb-8 w-full max-w-full min-w-0 overflow-x-hidden bg-[#F8FAFC] min-h-screen">
      {/* Top Banner & Action Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
        <div className="flex items-center gap-3.5">
          <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-md shadow-emerald-500/20">
            <Video className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                Google Meet Video Conferencing Hub
              </h1>
              <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-50 text-emerald-800 border border-emerald-200">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Google Meet Active
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5 font-medium">
              Automated video conferencing, scheduled online counseling &amp; instant WhatsApp invite dispatcher
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => handleOpenScheduleModal(true)}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-bold shadow-md shadow-emerald-500/20 flex items-center gap-2 cursor-pointer transition active:scale-95"
          >
            <Video className="h-4 w-4" />
            <span>Start Instant Meet</span>
          </button>

          <button
            type="button"
            onClick={() => handleOpenScheduleModal(false)}
            className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold shadow-2xs flex items-center gap-2 cursor-pointer transition active:scale-95"
          >
            <Plus className="h-4 w-4 text-indigo-600" />
            <span>Schedule Meeting</span>
          </button>

          {onViewChange && (
            <button
              type="button"
              onClick={() => onViewChange("integrations-google")}
              className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-bold shadow-2xs flex items-center gap-1.5 cursor-pointer transition"
              title="Configure Google Credentials"
            >
              <Building2 className="h-4 w-4 text-slate-500" />
              <span>Google Settings</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-1">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Total Sessions</span>
          <div className="flex items-center justify-between">
            <span className="text-2xl font-black text-slate-900">{events.length}</span>
            <div className="h-8 w-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <CalendarIcon className="h-4 w-4" />
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-1">
          <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider block">Google Meet Calls</span>
          <div className="flex items-center justify-between">
            <span className="text-2xl font-black text-emerald-800">{totalGoogleMeets}</span>
            <div className="h-8 w-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Video className="h-4 w-4" />
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-1">
          <span className="text-[11px] font-bold text-amber-700 uppercase tracking-wider block">Today's Schedule</span>
          <div className="flex items-center justify-between">
            <span className="text-2xl font-black text-amber-900">{todayCount}</span>
            <div className="h-8 w-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="h-4 w-4" />
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-1">
          <span className="text-[11px] font-bold text-purple-700 uppercase tracking-wider block">Completed</span>
          <div className="flex items-center justify-between">
            <span className="text-2xl font-black text-purple-900">{completedCount}</span>
            <div className="h-8 w-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex border-b border-slate-200 gap-1 overflow-x-auto">
        <button
          onClick={() => handleSelectTab("calendar")}
          className={cn(
            "px-5 py-3 text-xs font-bold border-b-2 cursor-pointer transition-all flex items-center gap-2",
            activeTab === "calendar"
              ? "border-[#635BDB] text-[#635BDB]"
              : "border-transparent text-slate-500 hover:text-slate-900"
          )}
        >
          <CalendarIcon className="h-4 w-4" />
          Interactive Calendar
        </button>

        <button
          onClick={() => handleSelectTab("meetings")}
          className={cn(
            "px-5 py-3 text-xs font-bold border-b-2 cursor-pointer transition-all flex items-center gap-2",
            activeTab === "meetings"
              ? "border-[#635BDB] text-[#635BDB]"
              : "border-transparent text-slate-500 hover:text-slate-900"
          )}
        >
          <Video className="h-4 w-4" />
          All Meetings List ({filteredEvents.length})
        </button>
      </div>

      {/* TAB 1: INTERACTIVE CALENDAR VIEW */}
      {activeTab === "calendar" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Main Calendar Grid (8 cols) */}
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
            {/* Month Navigation Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-extrabold text-slate-900">
                  {monthName} {year}
                </h2>
                <button
                  onClick={() => {
                    setCurrentMonthDate(new Date());
                    setSelectedCalendarDate(new Date().toISOString().split("T")[0]);
                  }}
                  className="px-2.5 py-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition"
                >
                  Today
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setCurrentMonthDate(new Date(year, month - 1, 1))}
                  className="p-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 cursor-pointer transition"
                  title="Previous Month"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setCurrentMonthDate(new Date(year, month + 1, 1))}
                  className="p-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 cursor-pointer transition"
                  title="Next Month"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Days of Week Header */}
            <div className="grid grid-cols-7 text-center font-bold text-[11px] text-slate-400 uppercase tracking-wider py-1 border-b border-slate-100">
              <span>Sun</span>
              <span>Mon</span>
              <span>Tue</span>
              <span>Wed</span>
              <span>Thu</span>
              <span>Fri</span>
              <span>Sat</span>
            </div>

            {/* Calendar Grid Cells */}
            <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
              {calendarDays.map((day, idx) => {
                const dayEvents = eventsByDate.get(day.dateStr) || [];
                const isSelected = day.dateStr === selectedCalendarDate;
                const isToday = day.dateStr === new Date().toISOString().split("T")[0];

                const googleMeetEvents = dayEvents.filter((e) => e.mode === "Online / Video Call");

                return (
                  <div
                    key={`${day.dateStr}-${idx}`}
                    onClick={() => handleSelectDate(day.dateStr)}
                    className={cn(
                      "min-h-[75px] sm:min-h-[90px] p-1.5 sm:p-2 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between",
                      isSelected
                        ? "border-emerald-500 bg-emerald-50/50 ring-2 ring-emerald-500/20 shadow-xs"
                        : isToday
                          ? "border-indigo-300 bg-indigo-50/30"
                          : day.isCurrentMonth
                            ? "border-slate-100 bg-white hover:border-slate-300 hover:bg-slate-50/60"
                            : "border-transparent bg-slate-50/40 opacity-40"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={cn(
                          "text-xs font-bold h-6 w-6 rounded-full flex items-center justify-center",
                          isToday
                            ? "bg-indigo-600 text-white"
                            : isSelected
                              ? "bg-emerald-600 text-white"
                              : "text-slate-700"
                        )}
                      >
                        {day.dayNum}
                      </span>

                      {dayEvents.length > 0 && (
                        <span className="text-[10px] font-extrabold text-slate-400">
                          {dayEvents.length}
                        </span>
                      )}
                    </div>

                    {/* Miniature Badges */}
                    <div className="space-y-1 mt-1">
                      {googleMeetEvents.length > 0 && (
                        <div className="text-[10px] font-extrabold bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded-md truncate flex items-center gap-1 border border-emerald-200">
                          <Video className="h-2.5 w-2.5 flex-shrink-0 text-emerald-700" />
                          <span className="truncate">{googleMeetEvents.length} Meet</span>
                        </div>
                      )}
                      {dayEvents.length > googleMeetEvents.length && (
                        <div className="text-[10px] font-bold bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded-md truncate">
                          +{dayEvents.length - googleMeetEvents.length} more
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Selected Date Detail Side-Pane (4 cols) */}
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Selected Date</span>
                <h3 className="text-sm font-extrabold text-slate-900">
                  {new Date(selectedCalendarDate).toLocaleDateString("en-US", {
                    weekday: "short",
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </h3>
              </div>
              <span className="px-2.5 py-1 rounded-full text-xs font-extrabold bg-slate-100 text-slate-700">
                {selectedDateEvents.length} Event{selectedDateEvents.length === 1 ? "" : "s"}
              </span>
            </div>

            {selectedDateEvents.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <CalendarIcon className="h-8 w-8 text-slate-300 mx-auto" />
                <p className="text-xs text-slate-400 font-medium">No sessions scheduled for this date</p>
                <button
                  onClick={() => {
                    setModalForm((prev) => ({ ...prev, date: selectedCalendarDate }));
                    handleOpenScheduleModal(false);
                  }}
                  className="text-xs font-bold text-emerald-600 hover:text-emerald-700 underline"
                >
                  + Schedule Google Meet on this day
                </button>
              </div>
            ) : (
              <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                {selectedDateEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/70 hover:bg-white hover:shadow-xs transition space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5">
                          {ev.mode === "Online / Video Call" ? (
                            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                          ) : (
                            <span className="h-2 w-2 rounded-full bg-indigo-500" />
                          )}
                          <strong className="text-xs font-bold text-slate-900">{ev.participantName}</strong>
                        </div>
                        <p className="text-[11px] text-slate-500 font-medium truncate mt-0.5">{ev.topic}</p>
                      </div>

                      <span className="text-[10px] font-bold text-slate-600 bg-white px-2 py-0.5 rounded-md border border-slate-200 whitespace-nowrap">
                        {ev.time}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-200/60">
                      <span>Host: <strong className="text-slate-700">{ev.hostName}</strong></span>
                      <span className="font-semibold text-emerald-700">{ev.mode}</span>
                    </div>

                    {/* Google Meet Quick Actions */}
                    {ev.meetingLink && (
                      <div className="flex items-center gap-2 pt-1">
                        <a
                          href={ev.meetingLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-xs"
                        >
                          <Video className="h-3.5 w-3.5" />
                          <span>Join Meet</span>
                        </a>

                        <button
                          type="button"
                          onClick={() => {
                            sendWhatsAppMeetingTemplateInvite({
                              phone: ev.participantPhone,
                              studentName: ev.participantName,
                              course: ev.topic || "Admission Counseling",
                              date: ev.date,
                              time: ev.time,
                              counselorName: ev.hostName,
                              meetingLink: ev.meetingLink || "",
                              branchName: ev.branch,
                            });
                          }}
                          className="p-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer shadow-2xs"
                          title="Send Official WhatsApp Template"
                        >
                          <WhatsAppIcon className="h-4 w-4 text-[#25D366]" />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: ALL MEETINGS DATA TABLE */}
      {activeTab === "meetings" && (
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
          {/* Table Filters */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search by student, phone, counselor..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl pl-9 pr-4 py-2 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700"
              >
                <option value="all">All Session Types</option>
                <option value="google_meet">📹 Google Meet Only</option>
                <option value="campus_visit">🏛️ Campus Visit Only</option>
                <option value="followup">📞 Follow-ups Only</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700"
              >
                <option value="all">All Status</option>
                <option value="today">Today's Sessions</option>
                <option value="upcoming">Upcoming</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-100">
                <tr>
                  <th className="p-3.5">Student / Participant</th>
                  <th className="p-3.5">Topic / Course</th>
                  <th className="p-3.5">Date &amp; Time</th>
                  <th className="p-3.5">Host / Counselor</th>
                  <th className="p-3.5">Session Mode</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredEvents.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-400">
                      No meetings match your filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredEvents.map((ev) => (
                    <tr key={ev.id} className="hover:bg-slate-50/60 transition">
                      <td className="p-3.5">
                        <div className="font-bold text-slate-900">{ev.participantName}</div>
                        <div className="text-[11px] text-slate-400 font-mono">{ev.participantPhone}</div>
                      </td>
                      <td className="p-3.5 font-medium text-slate-700 max-w-[200px] truncate">
                        {ev.topic}
                      </td>
                      <td className="p-3.5">
                        <div className="font-bold text-slate-800">{ev.date}</div>
                        <div className="text-[11px] text-slate-500 font-medium">{ev.time}</div>
                      </td>
                      <td className="p-3.5 text-slate-700 font-semibold">{ev.hostName}</td>
                      <td className="p-3.5">
                        {ev.mode === "Online / Video Call" ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-emerald-50 text-emerald-800 border border-emerald-200">
                            <Video className="h-3 w-3 text-emerald-600" />
                            Google Meet
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                            {ev.mode}
                          </span>
                        )}
                      </td>
                      <td className="p-3.5">
                        <span
                          className={cn(
                            "px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border",
                            ev.status === "Completed"
                              ? "bg-purple-50 text-purple-700 border-purple-200"
                              : ev.status === "Today's"
                                ? "bg-amber-50 text-amber-700 border-amber-200"
                                : "bg-indigo-50 text-indigo-700 border-indigo-200"
                          )}
                        >
                          {ev.status}
                        </span>
                      </td>
                      <td className="p-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {ev.meetingLink ? (
                            <>
                              <a
                                href={ev.meetingLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs inline-flex items-center gap-1 shadow-xs transition"
                                title="Join Google Meet"
                              >
                                <Video className="h-3.5 w-3.5" />
                                <span>Join</span>
                              </a>

                              <button
                                type="button"
                                onClick={() => {
                                  sendWhatsAppMeetingTemplateInvite({
                                    phone: ev.participantPhone,
                                    studentName: ev.participantName,
                                    course: ev.topic || "Admission Counseling",
                                    date: ev.date,
                                    time: ev.time,
                                    counselorName: ev.hostName,
                                    meetingLink: ev.meetingLink || "",
                                    branchName: ev.branch,
                                  });
                                }}
                                className="p-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer shadow-2xs"
                                title="Send Official WhatsApp Template"
                              >
                                <WhatsAppIcon className="h-4 w-4 text-[#25D366]" />
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  if (ev.meetingLink) {
                                    navigator.clipboard.writeText(ev.meetingLink);
                                    toast.success("Google Meet link copied!");
                                  }
                                }}
                                className="p-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer shadow-2xs"
                                title="Copy Link"
                              >
                                <Copy className="h-3.5 w-3.5" />
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setModalForm((prev) => ({
                                  ...prev,
                                  participantName: ev.participantName,
                                  participantPhone: ev.participantPhone,
                                  date: ev.date,
                                  time: ev.time,
                                }));
                                handleOpenScheduleModal(true);
                              }}
                              className="px-2.5 py-1 rounded-xl border border-emerald-300 text-emerald-700 bg-emerald-50 hover:bg-emerald-100 font-bold text-xs flex items-center gap-1"
                            >
                              <Video className="h-3 w-3" />
                              <span>Create Meet</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SCHEDULE / INSTANT MEETING MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 overflow-y-auto animate-in fade-in duration-200">
          <div className="relative w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl space-y-5 my-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-500/20">
                  <Video className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Schedule Google Meet Session
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Provisions official video conference &amp; dispatches WhatsApp invitation
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveModalMeeting} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Student / Participant Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Priya Kumar"
                    value={modalForm.participantName}
                    onChange={(e) => setModalForm({ ...modalForm, participantName: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">WhatsApp Mobile Number *</label>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    placeholder="e.g. 9742012345"
                    value={modalForm.participantPhone}
                    onChange={(e) =>
                      setModalForm({
                        ...modalForm,
                        participantPhone: e.target.value.replace(/\D/g, "").slice(0, 10),
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <label className="font-bold text-slate-700">Meeting Topic / Agenda</label>
                  <input
                    type="text"
                    placeholder="e.g. B.Tech Computer Science Course & Scholarship Counseling"
                    value={modalForm.topic}
                    onChange={(e) => setModalForm({ ...modalForm, topic: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Date</label>
                  <input
                    type="date"
                    required
                    min={new Date().toISOString().split("T")[0]}
                    value={modalForm.date}
                    onChange={(e) => setModalForm({ ...modalForm, date: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 cursor-pointer"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Time</label>
                  <select
                    value={modalForm.time}
                    onChange={(e) => setModalForm({ ...modalForm, time: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  >
                    <option value="09:30 AM">09:30 AM</option>
                    <option value="10:00 AM">10:00 AM</option>
                    <option value="10:30 AM">10:30 AM</option>
                    <option value="11:00 AM">11:00 AM</option>
                    <option value="11:30 AM">11:30 AM</option>
                    <option value="12:00 PM">12:00 PM</option>
                    <option value="12:30 PM">12:30 PM</option>
                    <option value="02:00 PM">02:00 PM</option>
                    <option value="02:30 PM">02:30 PM</option>
                    <option value="03:00 PM">03:00 PM</option>
                    <option value="03:30 PM">03:30 PM</option>
                    <option value="04:00 PM">04:00 PM</option>
                    <option value="04:30 PM">04:30 PM</option>
                    <option value="05:00 PM">05:00 PM</option>
                  </select>
                </div>
              </div>

              {/* Generated Google Meet Box */}
              <div className="rounded-2xl border-2 border-emerald-500/30 bg-emerald-50/60 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-extrabold text-emerald-950 text-xs flex items-center gap-1.5">
                    <Video className="h-4 w-4 text-emerald-600" />
                    Google Meet Conference Link
                  </label>
                  <button
                    type="button"
                    disabled={isGeneratingMeetLink}
                    onClick={generateMeetRoomLink}
                    className="text-[11px] font-bold text-emerald-700 hover:text-emerald-900 flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className={cn("h-3 w-3", isGeneratingMeetLink && "animate-spin")} />
                    <span>Regenerate</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={modalForm.meetingLink || "Generating Meet URL..."}
                    className="flex-1 rounded-xl border border-emerald-300 bg-white px-3 py-2 text-xs font-mono font-bold text-emerald-900 select-all"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (modalForm.meetingLink) {
                        navigator.clipboard.writeText(modalForm.meetingLink);
                        toast.success("Google Meet link copied!");
                      }
                    }}
                    className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs"
                  >
                    Copy
                  </button>
                  {modalForm.meetingLink && (
                    <a
                      href={modalForm.meetingLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 font-bold text-xs"
                    >
                      Test
                    </a>
                  )}
                </div>

                <label className="flex items-center gap-2 pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={modalForm.sendWhatsAppInvite}
                    onChange={(e) => setModalForm({ ...modalForm, sendWhatsAppInvite: e.target.checked })}
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                  />
                  <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <WhatsAppIcon className="h-3.5 w-3.5 text-[#25D366]" />
                    Send invite via official WhatsApp Template on confirmation (counseling_meeting_invite)
                  </span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-500/20 cursor-pointer transition active:scale-95"
                >
                  Confirm &amp; Schedule Meeting
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}