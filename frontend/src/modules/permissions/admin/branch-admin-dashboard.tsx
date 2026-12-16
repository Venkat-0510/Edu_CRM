"use client";

import React, { useState, useEffect } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  Users,
  UserPlus,
  Target,
  GraduationCap,
  IndianRupee,
  AlertCircle,
  Calendar,
  Filter,
  ChevronDown,
  TrendingUp,
  CheckCircle2,
  Clock,
  FileText,
  CreditCard,
  UserCheck,
  ArrowRight,
  Sparkles,
  PhoneCall,
  Award,
  Activity,
  PhoneForwarded,
} from "lucide-react";
import { toast } from "sonner";
import { useCRMStore } from "@/store/use-crm-store";

interface BranchAdminDashboardViewProps {
  onViewChange?: (view: string) => void;
}

export function BranchAdminDashboardView({ onViewChange }: BranchAdminDashboardViewProps = {}) {
  const [dateRange, setDateRange] = useState("This Month");
  const [dateDropdownOpen, setDateDropdownOpen] = useState(false);

  const user = useCRMStore((state) => state.user);
  const activePanel = useCRMStore((state) => state.activePanel);

  const explicitRoleLower = (user?.permissionTemplate?.name || user?.designation || user?.roleTemplate || user?.role || "").toLowerCase();
  const isTelecaller = explicitRoleLower ? (explicitRoleLower.includes("telecaller") || explicitRoleLower.includes("telecall")) : activePanel === "TELECALLER";
  const isCounselor = explicitRoleLower ? (explicitRoleLower.includes("counselor") || explicitRoleLower.includes("councellor") || explicitRoleLower.includes("counsel")) : activePanel === "COUNSELOR";

  const [liveCounts, setLiveCounts] = useState({
    totalLeads: 0,
    newLeads: 0,
    contactedLeads: 0,
    interestedLeads: 0,
    convertedLeads: 0,
    admissions: 0,
    feeCollected: 0,
    pendingFees: 0,
    pendingFollowups: 0,
    counselingScheduled: 0,
    meetingsToday: 0,
    documentsPending: 0,
    feeInstallmentsDue: 0,
    sources: {
      website: 0,
      walkin: 0,
      referral: 0,
      social: 0,
      other: 0,
    },
    trendData: (() => {
      const now = new Date();
      const currentYear = now.getFullYear();
      const currentMonth = now.getMonth();
      const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
      const monthShort = now.toLocaleString("en-US", { month: "short" });
      const sampleDays = [1, Math.min(5, daysInMonth), Math.min(10, daysInMonth), Math.min(15, daysInMonth), Math.min(20, daysInMonth), Math.min(25, daysInMonth), daysInMonth];
      return Array.from(new Set(sampleDays)).sort((a, b) => a - b).map((d) => ({
        date: `${String(d).padStart(2, "0")} ${monthShort}`,
        leads: 0,
      }));
    })(),
    recentActivities: [] as Array<{
      id: string;
      title: string;
      subtitle: string;
      time: string;
      icon: any;
      bgColor: string;
      textColor: string;
    }>,
    weeklyFees: [
      { week: "Week 1", val: 0 },
      { week: "Week 2", val: 0 },
      { week: "Week 3", val: 0 },
      { week: "Week 4", val: 0 },
      { week: "Week 5", val: 0 },
    ],
    weeklyCalls: [
      { week: "Week 1", val: 0 },
      { week: "Week 2", val: 0 },
      { week: "Week 3", val: 0 },
      { week: "Week 4", val: 0 },
      { week: "Week 5", val: 0 },
    ],
    feeTarget: 0,
  });

  const recalculateLiveCounts = async () => {
    try {
      const token = useCRMStore.getState().token || (typeof window !== "undefined" ? localStorage.getItem("token") : null);
      const authHeaders: Record<string, string> = { "Content-Type": "application/json" };
      if (token) authHeaders["Authorization"] = `Bearer ${token}`;

      // 1. Fetch backend dashboard aggregates
      let apiData: any = {};
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/dashboard/branch-stats`, { headers: authHeaders }).catch(() => null);
        if (res && res.ok) {
          const json = await res.json().catch(() => null);
          if (json && json.success && json.data) {
            apiData = json.data;
          }
        }
      } catch (err) {}

      // 2. Fetch backend leads list
      let backendLeadsList: any[] = [];
      try {
        const leadsRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/leads?limit=1000`, { headers: authHeaders }).catch(() => null);
        if (leadsRes && leadsRes.ok) {
          const lJson = await leadsRes.json().catch(() => null);
          if (lJson && lJson.success && lJson.data) {
            backendLeadsList = [
              ...(lJson.data.importedLeads || []),
              ...(lJson.data.assignedLeads || []),
              ...(lJson.data.items || []),
            ];
          }
        }
      } catch (err) {}

      // 3. Load local storage lists
      let storedLeads: any[] = [];
      let storedFollowups: any[] = [];
      let storedCounselings: any[] = [];
      let storedAdmissions: any[] = [];
      let storedStudents: any[] = [];
      const deletedSet = new Set<string>();

      if (typeof window !== "undefined") {
        try {
          storedLeads = JSON.parse(localStorage.getItem("system_leads_list") || "[]");
          storedFollowups = JSON.parse(localStorage.getItem("system_followups_list") || "[]");
          storedCounselings = JSON.parse(localStorage.getItem("system_counseling_list") || "[]");
          storedAdmissions = JSON.parse(localStorage.getItem("system_admissions_list") || "[]");
          storedStudents = JSON.parse(localStorage.getItem("system_students_list") || "[]");
          const dels = JSON.parse(localStorage.getItem("crm_deleted_leads_set") || "[]");
          if (Array.isArray(dels)) {
            dels.forEach((d: string) => deletedSet.add(d.toLowerCase()));
          }
        } catch (e) {
          console.error("Error parsing local storage", e);
        }
      }

      // If counselor, filter stored counselings to this counselor
      if (isCounselor && user) {
        const uName = (user.name || `${user.firstName || ''} ${user.lastName || ''}`).trim().toLowerCase();
        const uFirstName = (user.firstName || uName.split(' ')[0] || '').trim().toLowerCase();
        const uEmail = (user.email || '').toLowerCase().trim();
        storedCounselings = storedCounselings.filter((c: any) => {
          const cName = (c.counselor || '').toLowerCase().trim();
          if (!cName || cName === "unassigned") return true;
          return (
            (uName && (cName.includes(uName) || uName.includes(cName))) ||
            (uFirstName && (cName.includes(uFirstName) || uFirstName.includes(cName))) ||
            (uEmail && (cName.includes(uEmail) || cName.includes(uEmail.split('@')[0])))
          );
        });
      }

      // 4. Merge and deduplicate leads across backend and localStorage to eliminate ghost leads
      const allCandidates = [...backendLeadsList, ...storedLeads];
      const uniqueLeads: any[] = [];
      const seenIds = new Set<string>();
      const seenMobiles = new Set<string>();

      allCandidates.forEach((candidate: any) => {
        if (!candidate) return;
        const id = (candidate.id || "").toString().trim().toLowerCase();
        const leadId = (candidate.leadId || "").toString().trim().toLowerCase();
        const rawMobile = (candidate.mobile || candidate.phone || "").toString().replace(/\D/g, "");
        const mobile = rawMobile.length >= 10 ? rawMobile.slice(-10) : rawMobile;

        const rawNum = (leadId || id).replace(/^lead-?/i, "").replace(/^cns-?/i, "").replace(/^flp-?/i, "");

        // Skip deleted leads
        if (
          (id && deletedSet.has(id)) ||
          (leadId && deletedSet.has(leadId)) ||
          (rawNum && (deletedSet.has(rawNum) || deletedSet.has(`lead-${rawNum}`))) ||
          (candidate.status && candidate.status.toLowerCase() === "deleted")
        ) {
          return;
        }

        // For Telecaller or Counselor, scope strictly to ONLY leads assigned to this user
        if (isTelecaller || isCounselor) {
          const leadAssigned = (candidate.assignedTo || candidate.assigned || "").toLowerCase().trim();
          const leadTelecaller = (candidate.telecaller || candidate.assignedTelecaller || "").toLowerCase().trim();
          const leadCounselor = (candidate.counselor || candidate.assignedCounselor || "").toLowerCase().trim();

          const isAssignedToCurrentUser = Boolean(user && (() => {
            const uName = (user.name || `${user.firstName || ''} ${user.lastName || ''}`).trim().toLowerCase();
            const uFirstName = (user.firstName || uName.split(' ')[0] || '').trim().toLowerCase();
            const uEmail = (user.email || '').toLowerCase().trim();
            const uEmp = (user.employeeId || user.employeeCode || '').toLowerCase().trim();
            const uUsername = (user.username || '').toLowerCase().trim();
            const uId = (user.id || '').toLowerCase().trim();

            const checkMatch = (val: string) => {
              if (!val || val === "unassigned" || val === "-") return false;
              return (
                (uName && (val.includes(uName) || uName.includes(val))) ||
                (uFirstName && (val.includes(uFirstName) || uFirstName.includes(val))) ||
                (uUsername && (val.includes(uUsername) || uUsername.includes(val))) ||
                (uEmail && (val.includes(uEmail) || val.includes(uEmail.split('@')[0]))) ||
                (uEmp && (val.includes(uEmp) || uEmp.includes(val))) ||
                (uId && (val === uId || val.includes(uId)))
              );
            };

            if (isTelecaller) {
              return checkMatch(leadTelecaller) || checkMatch(leadAssigned);
            }
            if (isCounselor) {
              return checkMatch(leadCounselor) || checkMatch(leadAssigned);
            }
            return checkMatch(leadAssigned);
          })());

          if (!isAssignedToCurrentUser) return;
        }

        // Deduplicate
        const isDuplicate =
          (id && seenIds.has(id)) ||
          (leadId && seenIds.has(leadId)) ||
          (mobile && seenMobiles.has(mobile));

        if (isDuplicate) {
          // Merge newer properties onto the existing lead
          const existing = uniqueLeads.find((u) => {
            const uId = (u.id || "").toString().trim().toLowerCase();
            const uLeadId = (u.leadId || "").toString().trim().toLowerCase();
            const uMob = (u.mobile || u.phone || "").toString().replace(/\D/g, "");
            const uMob10 = uMob.length >= 10 ? uMob.slice(-10) : uMob;
            return (
              (id && uId === id) ||
              (leadId && uLeadId === leadId) ||
              (mobile && uMob10 === mobile)
            );
          });
          if (existing) {
            if (candidate.status) existing.status = candidate.status;
            if (candidate.leadSource || candidate.source) {
              existing.source = candidate.leadSource || candidate.source;
            }
            if (candidate.followUpDate) existing.followUpDate = candidate.followUpDate;
          }
          return;
        }

        if (id) seenIds.add(id);
        if (leadId) seenIds.add(leadId);
        if (mobile) seenMobiles.add(mobile);

        uniqueLeads.push({
          ...candidate,
          source: candidate.leadSource || candidate.source || "Website",
        });
      });

      let newCount = 0;
      let contactedCount = 0;
      let interestedCount = 0;
      let convertedCount = 0;
      let followupCount = 0;

      const sources = {
        website: 0,
        walkin: 0,
        referral: 0,
        social: 0,
        other: 0,
      };

      uniqueLeads.forEach((l: any) => {
        const status = (l.status || "").toLowerCase().trim();

        // Lead source counting
        const src = (l.source || l.leadSource || l.channel || "").toLowerCase();
        if (src.includes("web") || src.includes("site") || src.includes("online") || src.includes("google")) {
          sources.website++;
        } else if (src.includes("walk") || src.includes("visit") || src.includes("office") || src.includes("campus")) {
          sources.walkin++;
        } else if (src.includes("ref") || src.includes("friend") || src.includes("word") || src.includes("student")) {
          sources.referral++;
        } else if (
          src.includes("social") ||
          src.includes("insta") ||
          src.includes("fb") ||
          src.includes("facebook") ||
          src.includes("meta") ||
          src.includes("linkedin")
        ) {
          sources.social++;
        } else {
          sources.other++;
        }

        // Status classification: Every lead falls cleanly into exactly ONE pipeline stage
        if (
          status === "converted" ||
          status === "admission" ||
          status === "admitted" ||
          status === "enrolled" ||
          status === "completed" ||
          status === "admission ready"
        ) {
          convertedCount++;
        } else if (
          status.includes("interest") ||
          status.includes("hot") ||
          status.includes("counsel")
        ) {
          interestedCount++;
        } else if (
          status.includes("contact") ||
          status.includes("progress") ||
          status.includes("call") ||
          status.includes("attempt") ||
          status.includes("follow") ||
          status.includes("today") ||
          status.includes("lost") ||
          status.includes("close")
        ) {
          contactedCount++;
        } else {
          // Default: New / Open / Fresh
          newCount++;
        }

        // Follow-up condition
        if (
          status.includes("follow") ||
          status === "today" ||
          (l.followUpDate && l.followUpDate !== "-" && l.followUpDate !== "") ||
          (l.nextFollowUpDate && l.nextFollowUpDate !== "-" && l.nextFollowUpDate !== "")
        ) {
          followupCount++;
        }
      });

      // Total Leads strictly equals unique leads (newCount + contactedCount + interestedCount + convertedCount)
      const totalLeads = uniqueLeads.length;

      // Fees calculations for Branch Admin strictly from actual recorded admissions & students
      let feeColl = 0;
      let pendFee = 0;

      storedAdmissions.forEach((a: any) => {
        if (a.paidAmount) feeColl += Number(a.paidAmount) || 0;
        if (a.pendingAmount) pendFee += Number(a.pendingAmount) || 0;
      });

      storedStudents.forEach((s: any) => {
        if (s.paidAmount) feeColl += Number(s.paidAmount) || 0;
        if (s.pendingAmount) pendFee += Number(s.pendingAmount) || 0;
      });

      const admissions = storedAdmissions.length || convertedCount;

      // Scope follow-ups strictly to assigned leads for Telecaller or Counselor
      if (isTelecaller || isCounselor) {
        const myLeadIds = new Set(uniqueLeads.map((l) => (l.id || l.leadId || "").toLowerCase()));
        const myLeadMobiles = new Set(uniqueLeads.map((l) => (l.mobile || "").replace(/\D/g, "").slice(-10)));
        storedFollowups = storedFollowups.filter((f: any) => {
          const fLeadId = (f.leadId || f.id || "").toLowerCase();
          const fMobile = (f.mobile || "").replace(/\D/g, "").slice(-10);
          return (fLeadId && myLeadIds.has(fLeadId)) || (fMobile && myLeadMobiles.has(fMobile));
        });
      }

      // Follow-ups from storedFollowups
      let directFollowupPending = 0;
      storedFollowups.forEach((f: any) => {
        const fStat = (f.status || f.leadStatus || "").toLowerCase();
        if (!fStat.includes("complete") && !fStat.includes("cancel") && !fStat.includes("done")) {
          directFollowupPending++;
        }
      });

      // Tasks summary strictly derived from original scoped data
      const pendingFollowups = Math.max(followupCount, directFollowupPending);

      const counselingScheduled = isTelecaller
        ? uniqueLeads.filter((l) => ["counseling scheduled", "admission ready", "in counseling", "counseling completed"].includes((l.status || "").toLowerCase())).length
        : isCounselor
        ? (storedCounselings.length || uniqueLeads.filter((l) => ["counseling scheduled", "admission ready", "in counseling"].includes((l.status || "").toLowerCase())).length)
        : Math.max(storedCounselings.length, interestedCount);

      const meetingsToday = uniqueLeads.filter((l: any) => l.meetingDate || l.nextMeetingDate || l.status?.toLowerCase() === "today").length;
      const documentsPending = isTelecaller
        ? 0
        : storedStudents.filter((s: any) => s.pendingDocs || s.documentsStatus === "Pending").length;
      const feeInstallmentsDue = isTelecaller
        ? 0
        : storedAdmissions.filter((a: any) => Number(a.pendingAmount) > 0).length + storedStudents.filter((s: any) => Number(s.pendingAmount) > 0).length;

      // Trend data distribution: dynamically computed from uniqueLeads based on real dates
      const now = new Date();
      const currentYear = now.getFullYear();
      const currentMonth = now.getMonth();
      const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
      const monthShort = now.toLocaleString("en-US", { month: "short" });
      const trendDays = Array.from(new Set([1, Math.min(5, daysInMonth), Math.min(10, daysInMonth), Math.min(15, daysInMonth), Math.min(20, daysInMonth), Math.min(25, daysInMonth), daysInMonth])).sort((a, b) => a - b);

      const trendData = trendDays.map((day) => {
        const dayDate = new Date(currentYear, currentMonth, day, 23, 59, 59, 999);
        const dayLabel = `${String(day).padStart(2, "0")} ${monthShort}`;

        if (totalLeads === 0) {
          return { date: dayLabel, leads: 0, total: 0, new: 0, contacted: 0, interested: 0, converted: 0 };
        }

        const countUpToDate = uniqueLeads.filter((l: any) => {
          if (!l.createdAt && !l.createdDate) return true;
          const dt = new Date(l.createdAt || l.createdDate);
          return isNaN(dt.getTime()) || dt <= dayDate;
        }).length;

        return {
          date: dayLabel,
          leads: countUpToDate,
          total: countUpToDate,
          new: newCount,
          contacted: contactedCount,
          interested: interestedCount,
          converted: convertedCount,
        };
      });

      // Recent activities stream from actual user leads
      const recentActivities: any[] = [];
      uniqueLeads.slice(-4).reverse().forEach((l: any, idx: number) => {
        const leadName = l.studentName || l.name || `${l.firstName || ''} ${l.lastName || ''}`.trim() || "Lead";
        const leadTime = l.createdAt ? new Date(l.createdAt).toLocaleDateString("en-GB") : (l.createdDate || "Recently");
        recentActivities.push({
          id: `act-lead-${l.id || l.leadId || leadName}-${idx}`,
          title: `Lead: ${leadName}`,
          subtitle: `Status: ${l.status || "New"} • Course: ${l.interestedCourse || l.course || "General"}`,
          time: leadTime,
          icon: UserPlus,
          bgColor: "bg-blue-100",
          textColor: "text-blue-600",
        });
      });

      // Weekly calls based on actual contacted leads
      const weeklyCalls = [
        { week: "Week 1", val: 0 },
        { week: "Week 2", val: 0 },
        { week: "Week 3", val: 0 },
        { week: "Week 4", val: 0 },
        { week: "Week 5", val: 0 },
      ];
      if (contactedCount > 0) {
        const curWeekIdx = Math.min(4, Math.floor((now.getDate() - 1) / 7));
        weeklyCalls[curWeekIdx].val = Math.min(100, contactedCount * 20);
      }

      // Weekly fee collection based on actual payments
      const weeklyFees = [
        { week: "Week 1", val: 0 },
        { week: "Week 2", val: 0 },
        { week: "Week 3", val: 0 },
        { week: "Week 4", val: 0 },
        { week: "Week 5", val: 0 },
      ];
      if (feeColl > 0) {
        const curWeekIdx = Math.min(4, Math.floor((now.getDate() - 1) / 7));
        const totalTarget = feeColl + pendFee;
        weeklyFees[curWeekIdx].val = totalTarget > 0 ? Math.min(100, Math.round((feeColl / totalTarget) * 100)) : 100;
      }
      const feeTarget = feeColl + pendFee;

      setLiveCounts({
        totalLeads,
        newLeads: newCount,
        contactedLeads: contactedCount,
        interestedLeads: interestedCount,
        convertedLeads: convertedCount,
        admissions,
        feeCollected: feeColl,
        pendingFees: pendFee,
        pendingFollowups,
        counselingScheduled,
        meetingsToday,
        documentsPending,
        feeInstallmentsDue,
        sources,
        trendData,
        recentActivities: recentActivities.slice(0, 4),
        weeklyFees,
        weeklyCalls,
        feeTarget,
      });
    } catch (e) {
      console.error("Live branch dashboard calculation error:", e);
    }
  };

  useEffect(() => {
    recalculateLiveCounts();
    const interval = setInterval(recalculateLiveCounts, 8000);

    const handleSync = () => recalculateLiveCounts();
    window.addEventListener("leads_updated", handleSync);
    window.addEventListener("counseling_updated", handleSync);
    window.addEventListener("admissions_updated", handleSync);
    window.addEventListener("students_updated", handleSync);
    window.addEventListener("crm_lead_created", handleSync);

    return () => {
      clearInterval(interval);
      window.removeEventListener("leads_updated", handleSync);
      window.removeEventListener("counseling_updated", handleSync);
      window.removeEventListener("admissions_updated", handleSync);
      window.removeEventListener("students_updated", handleSync);
      window.removeEventListener("crm_lead_created", handleSync);
    };
  }, []);

  // 6 Metric Cards tailored to role
  const telecallerStatCards = [
    {
      id: "card-total-leads",
      title: "Total Leads",
      value: liveCounts.totalLeads.toLocaleString("en-IN"),
      change: liveCounts.totalLeads > 0 ? `${liveCounts.totalLeads}` : "0",
      isPositive: true,
      timeframe: "assigned",
      icon: Users,
      bgColor: "bg-blue-500",
      textColor: "text-blue-600",
      lightBg: "bg-blue-50",
      targetView: "leads",
    },
    {
      id: "card-new-leads",
      title: "New / Uncontacted",
      value: liveCounts.newLeads.toLocaleString("en-IN"),
      change: liveCounts.newLeads > 0 ? `${liveCounts.newLeads}` : "0",
      isPositive: true,
      timeframe: "waiting call",
      icon: UserPlus,
      bgColor: "bg-emerald-500",
      textColor: "text-emerald-600",
      lightBg: "bg-emerald-50",
      targetView: "leads",
    },
    {
      id: "card-contacted-leads",
      title: "Contacted Leads",
      value: liveCounts.contactedLeads.toLocaleString("en-IN"),
      change: liveCounts.contactedLeads > 0 ? `${liveCounts.contactedLeads}` : "0",
      isPositive: true,
      timeframe: "in discussion",
      icon: PhoneCall,
      bgColor: "bg-cyan-500",
      textColor: "text-cyan-600",
      lightBg: "bg-cyan-50",
      targetView: "leads",
    },
    {
      id: "card-followups-due",
      title: "Follow-ups Due",
      value: liveCounts.pendingFollowups.toLocaleString("en-IN"),
      change: liveCounts.pendingFollowups > 0 ? "Priority" : "None",
      isPositive: liveCounts.pendingFollowups === 0,
      timeframe: "scheduled",
      icon: Clock,
      bgColor: "bg-amber-500",
      textColor: "text-amber-600",
      lightBg: "bg-amber-50",
      targetView: "followups",
    },
    {
      id: "card-interested-leads",
      title: "Interested / Qualified",
      value: liveCounts.interestedLeads.toLocaleString("en-IN"),
      change: liveCounts.interestedLeads > 0 ? `${liveCounts.interestedLeads}` : "0",
      isPositive: true,
      timeframe: "ready counseling",
      icon: Target,
      bgColor: "bg-purple-500",
      textColor: "text-purple-600",
      lightBg: "bg-purple-50",
      targetView: "counseling",
    },
    {
      id: "card-converted-leads",
      title: "Converted to Admission",
      value: liveCounts.convertedLeads.toLocaleString("en-IN"),
      change: liveCounts.convertedLeads > 0 ? `${liveCounts.convertedLeads}` : "0",
      isPositive: true,
      timeframe: "successful",
      icon: GraduationCap,
      bgColor: "bg-indigo-500",
      textColor: "text-indigo-600",
      lightBg: "bg-indigo-50",
      targetView: "admissions",
    },
  ];

  const adminStatCards = [
    {
      id: "card-total-leads",
      title: "Total Leads",
      value: liveCounts.totalLeads.toLocaleString("en-IN"),
      change: liveCounts.totalLeads > 0 ? `${liveCounts.totalLeads}` : "0",
      isPositive: true,
      timeframe: "this month",
      icon: Users,
      bgColor: "bg-blue-500",
      textColor: "text-blue-600",
      lightBg: "bg-blue-50",
      targetView: "leads",
    },
    {
      id: "card-new-leads",
      title: "New Leads",
      value: liveCounts.newLeads.toLocaleString("en-IN"),
      change: liveCounts.newLeads > 0 ? `${liveCounts.newLeads}` : "0",
      isPositive: true,
      timeframe: "this month",
      icon: UserPlus,
      bgColor: "bg-emerald-500",
      textColor: "text-emerald-600",
      lightBg: "bg-emerald-50",
      targetView: "leads",
    },
    {
      id: "card-interested-leads",
      title: "Interested Leads",
      value: liveCounts.interestedLeads.toLocaleString("en-IN"),
      change: liveCounts.interestedLeads > 0 ? `${liveCounts.interestedLeads}` : "0",
      isPositive: true,
      timeframe: "this month",
      icon: Target,
      bgColor: "bg-amber-500",
      textColor: "text-amber-600",
      lightBg: "bg-amber-50",
      targetView: "counseling",
    },
    {
      id: "card-admissions",
      title: "Admissions",
      value: liveCounts.admissions.toLocaleString("en-IN"),
      change: liveCounts.admissions > 0 ? `${liveCounts.admissions}` : "0",
      isPositive: true,
      timeframe: "this month",
      icon: GraduationCap,
      bgColor: "bg-purple-500",
      textColor: "text-purple-600",
      lightBg: "bg-purple-50",
      targetView: "admissions",
    },
    {
      id: "card-fee-collected",
      title: "Fee Collected",
      value: `₹${liveCounts.feeCollected.toLocaleString("en-IN")}`,
      change: liveCounts.feeCollected > 0 ? "Collected" : "₹0",
      isPositive: true,
      timeframe: "this month",
      icon: IndianRupee,
      bgColor: "bg-teal-500",
      textColor: "text-teal-600",
      lightBg: "bg-teal-50",
      targetView: "finance",
    },
    {
      id: "card-pending-fees",
      title: "Pending Fees",
      value: `₹${liveCounts.pendingFees.toLocaleString("en-IN")}`,
      change: liveCounts.pendingFees > 0 ? "Outstanding" : "Cleared",
      isPositive: liveCounts.pendingFees === 0,
      timeframe: "this month",
      icon: AlertCircle,
      bgColor: "bg-rose-500",
      textColor: "text-rose-600",
      lightBg: "bg-rose-50",
      targetView: "finance",
    },
  ];

  const statCards = isTelecaller ? telecallerStatCards : adminStatCards;

  const maxLeadsVal = Math.max(...liveCounts.trendData.map((d) => d.leads), 0);
  const maxTrend = maxLeadsVal > 0 ? Math.max(maxLeadsVal, 4) : 4;
  const trendTicks = maxLeadsVal > 0
    ? [0, Math.round(maxTrend * 0.25), Math.round(maxTrend * 0.5), Math.round(maxTrend * 0.75), maxTrend]
    : [0, 1, 2, 3, 4];

  const handleCardClick = (targetView?: string) => {
    if (targetView && onViewChange) {
      onViewChange(targetView);
    }
  };

  return (
    <div className="min-h-full space-y-6 pb-12 animate-in fade-in duration-150">
      {/* Top Filter and Date Range Control Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          <span className="text-sm font-bold text-slate-800">Analytics Overview</span>
          <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-blue-600 border border-blue-100 capitalize">
            {user?.roleTemplate || user?.designation || user?.role || (isTelecaller ? "Telecaller" : "Workspace")}
          </span>
          {isTelecaller && (
            <span className="flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Calling Dashboard Active
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto relative">
          {/* Interactive Date Range Button */}
          <div className="relative">
            <button
              onClick={() => setDateDropdownOpen(!dateDropdownOpen)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <Calendar className="h-4 w-4 text-slate-500" />
              <span>{dateRange}</span>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
            </button>

            {dateDropdownOpen && (
              <div className="absolute right-0 mt-1.5 w-44 rounded-xl border border-slate-200 bg-white py-1 shadow-lg z-30 animate-in fade-in zoom-in-95">
                {["Today", "This Week", "This Month", "Last Month", "This Quarter", "This Year"].map((opt) => (
                  <button
                    key={opt}
                    onClick={() => {
                      setDateRange(opt);
                      setDateDropdownOpen(false);
                      recalculateLiveCounts();
                      toast.success(`Filter updated to ${opt}`);
                    }}
                    className={`w-full text-left px-3.5 py-1.5 text-xs font-medium hover:bg-indigo-50 hover:text-indigo-600 transition-colors ${
                      dateRange === opt ? "bg-indigo-50 font-bold text-indigo-600" : "text-slate-700"
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Filter button */}
          <button
            onClick={() => {
              recalculateLiveCounts();
              toast.info("Dashboard metrics refreshed");
            }}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <Filter className="h-3.5 w-3.5 text-blue-600" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Top Row: Complete 6 Metric Cards Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3">
        {statCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div
              key={idx}
              onClick={() => handleCardClick(card.targetView)}
              className="bg-white rounded-xl px-3.5 py-2.5 border border-slate-200/80 shadow-2xs hover:shadow-sm hover:border-slate-300 transition-all cursor-pointer flex flex-col justify-between group"
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-semibold text-slate-500 truncate group-hover:text-slate-800 transition-colors">
                  {card.title}
                </span>
                <div className={`h-6.5 w-6.5 rounded-lg ${card.lightBg} ${card.textColor} flex items-center justify-center shrink-0`}>
                  <Icon className="h-3.5 w-3.5" />
                </div>
              </div>

              <div className="space-y-0.5">
                <h3 className="text-lg font-black text-slate-900 tracking-tight leading-snug">
                  {card.value}
                </h3>
                <div className="flex items-center gap-1 text-[10px] font-medium leading-none">
                  <span
                    className={`flex items-center gap-0.5 font-bold ${
                      card.isPositive ? "text-emerald-600" : "text-rose-600"
                    }`}
                  >
                    {card.isPositive ? "▲" : "▼"} {card.change}
                  </span>
                  <span className="text-slate-400 capitalize truncate">{card.timeframe}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Grid Row 1: Leads Trend, Admission Funnel, Task Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Leads Trend & Acquisition */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between pb-1 flex-shrink-0">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-extrabold text-slate-900">Leads Trend</h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-0.5">
                  <TrendingUp className="h-3 w-3" /> {liveCounts.totalLeads > 0 ? `${liveCounts.totalLeads} Total` : "0.0%"}
                </span>
              </div>
              <p className="text-xs text-slate-400 font-medium mt-0.5">Daily acquisition & pipeline volume</p>
            </div>

            <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-600">
              {dateRange}
            </span>
          </div>

          {/* Smooth High-Contrast Area Chart */}
          <div className="w-full h-44 flex-shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={liveCounts.trendData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="branchLeadsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#635BDB" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#635BDB" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis
                  dataKey="date"
                  tickLine={false}
                  axisLine={false}
                  style={{ fontSize: 10, fill: "#94a3b8", fontWeight: "700" }}
                  dy={4}
                />
                <YAxis
                  domain={[0, maxTrend]}
                  ticks={trendTicks}
                  tickLine={false}
                  axisLine={false}
                  style={{ fontSize: 10, fill: "#94a3b8", fontWeight: "700" }}
                />
                <Tooltip
                  contentStyle={{
                    background: "#0f172a",
                    border: "none",
                    borderRadius: 10,
                    color: "#ffffff",
                    fontSize: 11,
                    fontWeight: "bold",
                    boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.3)",
                  }}
                  formatter={(val: any) => [`${val} Leads`, "Volume"]}
                />
                <Area
                  type="monotone"
                  dataKey="leads"
                  stroke="#635BDB"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#branchLeadsGrad)"
                  dot={{ stroke: "#635BDB", strokeWidth: 2, r: 3, fill: "#ffffff" }}
                  activeDot={{ stroke: "#635BDB", strokeWidth: 3, r: 5.5, fill: "#ffffff" }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Accurate Metrics Breakdown summing up to total leads */}
          <div className="grid grid-cols-5 gap-1.5 border-t border-slate-100 pt-3 flex-shrink-0">
            <div className="text-left space-y-0.5">
              <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block">Total</span>
              <p className="text-sm font-black text-slate-900">{liveCounts.totalLeads.toLocaleString("en-IN")}</p>
            </div>
            <div className="text-left space-y-0.5 border-l border-slate-100 pl-2">
              <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block">New</span>
              <p className="text-sm font-black text-slate-900">{liveCounts.newLeads.toLocaleString("en-IN")}</p>
            </div>
            <div className="text-left space-y-0.5 border-l border-slate-100 pl-2">
              <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block">Contacted</span>
              <p className="text-sm font-black text-slate-900">{liveCounts.contactedLeads.toLocaleString("en-IN")}</p>
            </div>
            <div className="text-left space-y-0.5 border-l border-slate-100 pl-2">
              <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block">Interested</span>
              <p className="text-sm font-black text-slate-900">{liveCounts.interestedLeads.toLocaleString("en-IN")}</p>
            </div>
            <div className="text-left space-y-0.5 border-l border-slate-100 pl-2">
              <span className="text-[10px] text-[#635BDB] font-extrabold uppercase tracking-wider block">Converted</span>
              <p className="text-sm font-black text-[#635BDB]">{liveCounts.convertedLeads.toLocaleString("en-IN")}</p>
            </div>
          </div>
        </div>

        {/* 4-Tier Conversion Funnel */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between pb-1 flex-shrink-0">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">Admission Pipeline Funnel</h3>
              <p className="text-xs text-slate-400 font-medium mt-0.5">Stage-by-stage conversion flow</p>
            </div>

            <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-600">
              Pipeline
            </span>
          </div>

          {/* Conical SVG Funnel with accurate values printed inside */}
          <div className="w-full flex-1 flex items-center justify-center my-1 py-1">
            <svg viewBox="0 0 400 215" className="w-full h-[185px] filter drop-shadow-sm">
              <defs>
                <linearGradient id="bFunnelTier1" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#1d4ed8" />
                  <stop offset="100%" stopColor="#3b82f6" />
                </linearGradient>

                <linearGradient id="bFunnelTier2" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#0284c7" />
                  <stop offset="100%" stopColor="#06b6d4" />
                </linearGradient>

                <linearGradient id="bFunnelTier3" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#047857" />
                  <stop offset="100%" stopColor="#10b981" />
                </linearGradient>

                <linearGradient id="bFunnelTier4" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#4338ca" />
                  <stop offset="100%" stopColor="#635BDB" />
                </linearGradient>
              </defs>

              <g>
                {/* Tier 1: Total Leads */}
                <polygon points="12,6 388,6 332,52 68,52" fill="url(#bFunnelTier1)" className="transition-all hover:brightness-110 cursor-pointer" />
                <text x="200" y="32" fill="#ffffff" fontSize="13" fontWeight="800" textAnchor="middle" letterSpacing="0.4">
                  Total Leads — {liveCounts.totalLeads.toLocaleString("en-IN")}
                </text>

                {/* Tier 2: Contacted */}
                <polygon points="71,56 329,56 276,102 124,102" fill="url(#bFunnelTier2)" className="transition-all hover:brightness-110 cursor-pointer" />
                <text x="200" y="82" fill="#ffffff" fontSize="12" fontWeight="800" textAnchor="middle" letterSpacing="0.4">
                  Contacted — {liveCounts.contactedLeads.toLocaleString("en-IN")} ({liveCounts.totalLeads > 0 ? Math.round((liveCounts.contactedLeads / liveCounts.totalLeads) * 100) : 0}%)
                </text>

                {/* Tier 3: Interested */}
                <polygon points="127,106 273,106 226,152 174,152" fill="url(#bFunnelTier3)" className="transition-all hover:brightness-110 cursor-pointer" />
                <text x="200" y="132" fill="#ffffff" fontSize="11" fontWeight="800" textAnchor="middle" letterSpacing="0.3">
                  Interested — {liveCounts.interestedLeads.toLocaleString("en-IN")}
                </text>

                {/* Tier 4: Converted Admissions */}
                <polygon points="177,156 223,156 206,202 194,202" fill="url(#bFunnelTier4)" className="transition-all hover:brightness-110 cursor-pointer" />
                <text x="200" y="182" fill="#ffffff" fontSize="11" fontWeight="900" textAnchor="middle">
                  {liveCounts.convertedLeads.toLocaleString("en-IN")}
                </text>
              </g>
            </svg>
          </div>

          {/* Conversion Rate Card */}
          <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-2.5 flex items-center justify-between flex-shrink-0">
            <span className="text-xs font-bold text-slate-700">Conversion Rate</span>
            <span className="text-xs font-black text-indigo-700 bg-white px-2.5 py-0.5 rounded-lg border border-indigo-200 shadow-2xs">
              {liveCounts.totalLeads > 0 ? ((liveCounts.convertedLeads / liveCounts.totalLeads) * 100).toFixed(2) : "0.00"}%
            </span>
          </div>
        </div>

        {/* Task Summary */}
        <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-slate-800">Task Summary</h3>
              <span className="text-[11px] font-semibold text-slate-400">Action items</span>
            </div>

            <div className="space-y-2.5">
              <div
                onClick={() => handleCardClick("followups")}
                className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <div className="h-7 w-7 rounded-lg bg-rose-100 text-rose-600 flex items-center justify-center">
                    <Clock className="h-4 w-4" />
                  </div>
                  <span className="text-xs font-semibold text-slate-700">Pending Follow-ups</span>
                </div>
                <span className="text-xs font-black text-slate-900 bg-white px-2 py-0.5 rounded-md border border-slate-200">
                  {liveCounts.pendingFollowups}
                </span>
              </div>

              <div
                onClick={() => handleCardClick("counseling")}
                className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <div className="h-7 w-7 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center">
                    <UserCheck className="h-4 w-4" />
                  </div>
                  <span className="text-xs font-semibold text-slate-700">
                    {isTelecaller ? "Referred to Counseling" : "Counseling Scheduled"}
                  </span>
                </div>
                <span className="text-xs font-black text-slate-900 bg-white px-2 py-0.5 rounded-md border border-slate-200">
                  {liveCounts.counselingScheduled}
                </span>
              </div>

              <div
                onClick={() => handleCardClick("leads")}
                className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <div className="h-7 w-7 rounded-lg bg-amber-100 text-amber-600 flex items-center justify-center">
                    <Calendar className="h-4 w-4" />
                  </div>
                  <span className="text-xs font-semibold text-slate-700">Calls / Meetings Today</span>
                </div>
                <span className="text-xs font-black text-slate-900 bg-white px-2 py-0.5 rounded-md border border-slate-200">
                  {liveCounts.meetingsToday}
                </span>
              </div>

              {isTelecaller ? (
                <>
                  <div
                    onClick={() => handleCardClick("leads")}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="h-7 w-7 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center">
                        <UserPlus className="h-4 w-4" />
                      </div>
                      <span className="text-xs font-semibold text-slate-700">Fresh Uncalled Leads</span>
                    </div>
                    <span className="text-xs font-black text-slate-900 bg-white px-2 py-0.5 rounded-md border border-slate-200">
                      {liveCounts.newLeads}
                    </span>
                  </div>

                  <div
                    onClick={() => handleCardClick("leads")}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="h-7 w-7 rounded-lg bg-purple-100 text-purple-600 flex items-center justify-center">
                        <PhoneForwarded className="h-4 w-4" />
                      </div>
                      <span className="text-xs font-semibold text-slate-700">Contacted Pipeline</span>
                    </div>
                    <span className="text-xs font-black text-slate-900 bg-white px-2 py-0.5 rounded-md border border-slate-200">
                      {liveCounts.contactedLeads}
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <div
                    onClick={() => handleCardClick("students")}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="h-7 w-7 rounded-lg bg-purple-100 text-purple-600 flex items-center justify-center">
                        <FileText className="h-4 w-4" />
                      </div>
                      <span className="text-xs font-semibold text-slate-700">Documents Pending</span>
                    </div>
                    <span className="text-xs font-black text-slate-900 bg-white px-2 py-0.5 rounded-md border border-slate-200">
                      {liveCounts.documentsPending}
                    </span>
                  </div>

                  <div
                    onClick={() => handleCardClick("finance")}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="h-7 w-7 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center">
                        <CreditCard className="h-4 w-4" />
                      </div>
                      <span className="text-xs font-semibold text-slate-700">Fee Installments Due</span>
                    </div>
                    <span className="text-xs font-black text-slate-900 bg-white px-2 py-0.5 rounded-md border border-slate-200">
                      {liveCounts.feeInstallmentsDue}
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>

          <button
            onClick={() => handleCardClick(isTelecaller ? "followups" : "leads")}
            className="w-full mt-4 flex items-center justify-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-700 py-1.5 transition-colors cursor-pointer"
          >
            <span>{isTelecaller ? "View All Follow-ups" : "View All Tasks"}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Main Grid Row 2: Lead Source Distribution, Recent Activities, Performance Overview */}
      {/* FULLY VISIBLE WITHOUT SCROLL CUT-OFF */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Lead Source Distribution */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-800">Lead Source Distribution</h3>
              <span className="text-xs font-semibold text-slate-400">Channel split</span>
            </div>

            <div className="flex items-center gap-4 py-2">
              {/* Dynamic Donut Chart */}
              <div className="relative h-36 w-36 shrink-0 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                  {(() => {
                    const sourcesArr = [
                      { label: "Website", count: liveCounts.sources.website, color: "#2563eb", bg: "bg-indigo-600" },
                      { label: "Walk-in", count: liveCounts.sources.walkin, color: "#f97316", bg: "bg-orange-500" },
                      { label: "Referral", count: liveCounts.sources.referral, color: "#10b981", bg: "bg-emerald-500" },
                      { label: "Social Media", count: liveCounts.sources.social, color: "#eab308", bg: "bg-amber-500" },
                      { label: "Other", count: liveCounts.sources.other, color: "#94a3b8", bg: "bg-slate-400" },
                    ];
                    if (liveCounts.totalLeads === 0) {
                      return <circle cx="18" cy="18" r="14" fill="none" stroke="#e2e8f0" strokeWidth="4" />;
                    }
                    let currentOffset = 0;
                    return sourcesArr.map((src, idx) => {
                      const fraction = src.count / liveCounts.totalLeads;
                      const dash = fraction * 88;
                      const offset = currentOffset;
                      currentOffset -= dash;
                      if (src.count === 0) return null;
                      return (
                        <circle
                          key={idx}
                          cx="18"
                          cy="18"
                          r="14"
                          fill="none"
                          stroke={src.color}
                          strokeWidth="4"
                          strokeDasharray={`${dash} ${88 - dash}`}
                          strokeDashoffset={offset}
                        />
                      );
                    });
                  })()}
                </svg>

                <div className="absolute text-center flex flex-col items-center justify-center">
                  <span className="text-lg font-black text-slate-800 leading-none">{liveCounts.totalLeads.toLocaleString("en-IN")}</span>
                  <span className="text-[10px] font-semibold text-slate-400 mt-0.5">Total Leads</span>
                </div>
              </div>

              {/* Dynamic Legend List */}
              <div className="flex-1 space-y-2 text-xs">
                {[
                  { label: "Website", count: liveCounts.sources.website, bg: "bg-indigo-600" },
                  { label: "Walk-in", count: liveCounts.sources.walkin, bg: "bg-orange-500" },
                  { label: "Referral", count: liveCounts.sources.referral, bg: "bg-emerald-500" },
                  { label: "Social Media", count: liveCounts.sources.social, bg: "bg-amber-500" },
                  { label: "Other", count: liveCounts.sources.other, bg: "bg-slate-400" },
                ].map((item, idx) => {
                  const pct = liveCounts.totalLeads > 0 ? ((item.count / liveCounts.totalLeads) * 100).toFixed(1) : "0.0";
                  return (
                    <div key={idx} className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 font-medium text-slate-700">
                        <span className={`h-2.5 w-2.5 rounded-full ${item.bg}`} /> {item.label}
                      </span>
                      <span className="font-bold text-slate-800">{item.count} ({pct}%)</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Recent Activities */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-800">Recent Activities</h3>
              <span className="text-xs font-semibold text-slate-400">Live feed</span>
            </div>

            {liveCounts.recentActivities.length > 0 ? (
              <div className="space-y-3 relative pl-2 before:absolute before:left-4 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-100">
                {liveCounts.recentActivities.map((act, idx) => {
                  const Icon = act.icon;
                  return (
                    <div key={`${act.id || 'act'}-${idx}`} className="flex items-start gap-3 relative z-10">
                      <div className={`h-7 w-7 rounded-full ${act.bgColor} ${act.textColor} flex items-center justify-center shrink-0 ring-4 ring-white`}>
                        <Icon className="h-3.5 w-3.5" />
                      </div>
                      <div className="flex-1 text-xs">
                        <div className="flex items-center justify-between">
                          <p className="font-bold text-slate-800">{act.title}</p>
                          <span className="text-[10px] text-slate-400">{act.time}</span>
                        </div>
                        <p className="text-[11px] text-slate-500 leading-tight mt-0.5">{act.subtitle}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-slate-400">
                <Sparkles className="h-8 w-8 text-slate-300 mb-2" />
                <p className="text-xs font-semibold text-slate-500">No recent activity</p>
                <p className="text-[11px] text-slate-400 text-center mt-0.5">Activities will appear here as leads and actions are updated.</p>
              </div>
            )}
          </div>

          <button
            onClick={() => handleCardClick("leads")}
            className="w-full mt-4 flex items-center justify-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-700 py-1.5 transition-colors cursor-pointer"
          >
            <span>View All Leads</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* 3rd Column: Telecaller Calling Performance OR Branch Fee Overview */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-col justify-between">
          {isTelecaller ? (
            /* Telecaller Outreach & Connect Performance */
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-1.5">
                  <Activity className="h-4 w-4 text-indigo-600" />
                  <h3 className="text-sm font-bold text-slate-800">Calling Performance</h3>
                </div>
                <span className="text-xs font-semibold text-slate-400">Weekly connects</span>
              </div>

              {/* Weekly Calls Bar Chart */}
              <div className="h-36 w-full pt-4 relative flex items-end justify-between px-3">
                <div className="absolute left-0 right-0 top-10 border-b-2 border-dashed border-slate-200 z-0 flex justify-end">
                  <span className="bg-slate-100 text-slate-500 text-[9px] font-bold px-1.5 py-0.5 rounded -mt-2.5">
                    Target
                  </span>
                </div>

                {liveCounts.weeklyCalls.map((item, i) => (
                  <div key={i} className="flex flex-col items-center gap-1 z-10">
                    <div className="w-8 bg-indigo-600 rounded-t-lg transition-all hover:bg-indigo-700 shadow-xs" style={{ height: `${item.val}%` }} />
                    <span className="text-[10px] font-semibold text-slate-500">{item.week}</span>
                  </div>
                ))}
              </div>

              {/* Chart Legend */}
              <div className="flex items-center justify-center gap-6 text-[11px] mt-2">
                <span className="flex items-center gap-1.5 font-medium text-slate-600">
                  <span className="h-2.5 w-2.5 rounded-xs bg-indigo-600" /> Calls Connected
                </span>
                <span className="flex items-center gap-1.5 font-medium text-slate-600">
                  <span className="h-0.5 w-4 border-b-2 border-dashed border-slate-400" /> Benchmark
                </span>
              </div>

              {/* Telecaller Metrics summary */}
              <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-3 text-center">
                <div>
                  <p className="text-[10px] font-medium text-slate-400">Connect Rate</p>
                  <p className="text-xs font-black text-slate-800 mt-0.5">
                    {liveCounts.totalLeads > 0 ? ((liveCounts.contactedLeads / liveCounts.totalLeads) * 100).toFixed(0) : "0"}%
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-medium text-slate-400">Qualified</p>
                  <p className="text-xs font-black text-slate-800 mt-0.5">
                    {liveCounts.interestedLeads}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-medium text-slate-400">Conversion</p>
                  <p className="text-xs font-black text-emerald-600 mt-0.5">
                    {liveCounts.totalLeads > 0 ? ((liveCounts.convertedLeads / liveCounts.totalLeads) * 100).toFixed(1) : "0.0"}%
                  </p>
                </div>
              </div>
            </div>
          ) : (
            /* Branch Admin Fee Collection Overview */
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-slate-800">Fee Collection Overview</h3>
                <span className="text-xs font-semibold text-slate-400">This Month</span>
              </div>

              {/* Weekly Bar Chart & Target line */}
              <div className="h-36 w-full pt-4 relative flex items-end justify-between px-3">
                <div className="absolute left-0 right-0 top-10 border-b-2 border-dashed border-slate-300 z-0 flex justify-end">
                  <span className="bg-slate-100 text-slate-500 text-[9px] font-bold px-1.5 py-0.5 rounded -mt-2.5">
                    Target
                  </span>
                </div>

                {liveCounts.weeklyFees.map((item, i) => (
                  <div key={i} className="flex flex-col items-center gap-1 z-10">
                    <div className="w-8 bg-indigo-600 rounded-t-lg transition-all hover:bg-indigo-700 shadow-xs" style={{ height: `${item.val}%` }} />
                    <span className="text-[10px] font-semibold text-slate-500">{item.week}</span>
                  </div>
                ))}
              </div>

              {/* Chart Legend */}
              <div className="flex items-center justify-center gap-6 text-[11px] mt-2">
                <span className="flex items-center gap-1.5 font-medium text-slate-600">
                  <span className="h-2.5 w-2.5 rounded-xs bg-indigo-600" /> Collected
                </span>
                <span className="flex items-center gap-1.5 font-medium text-slate-600">
                  <span className="h-0.5 w-4 border-b-2 border-dashed border-slate-400" /> Target
                </span>
              </div>

              {/* Fee Metrics summary */}
              <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-3 text-center">
                <div>
                  <p className="text-[10px] font-medium text-slate-400">Collected</p>
                  <p className="text-xs font-black text-slate-800 mt-0.5">₹{liveCounts.feeCollected.toLocaleString("en-IN")}</p>
                </div>
                <div>
                  <p className="text-[10px] font-medium text-slate-400">Target</p>
                  <p className="text-xs font-black text-slate-800 mt-0.5">₹{liveCounts.feeTarget.toLocaleString("en-IN")}</p>
                </div>
                <div>
                  <p className="text-[10px] font-medium text-slate-400">Achievement</p>
                  <p className="text-xs font-black text-emerald-600 mt-0.5">
                    {liveCounts.feeTarget > 0 ? ((liveCounts.feeCollected / liveCounts.feeTarget) * 100).toFixed(2) : "0.00"}%
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
