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
  PieChart,
  Pie,
  Cell
} from "recharts";
import {
  Building2,
  Users,
  Target,
  GraduationCap,
  TrendingUp,
  ChevronDown,
  UserPlus,
  Wallet,
  Filter,
  ExternalLink,
  MapPin,
  X,
  Compass,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useCRMStore } from "@/store/use-crm-store";
import {
  getBranchCoordinates,
  coordToMapPercent,
  getGoogleMapsDirectionsUrl,
  getRegionName,
} from "@/lib/geo-utils";
import { resolveBranchName, matchBranchFilter } from "@/lib/branch-filter-utils";

// Donut chart colors
const PIE_COLORS = ["#635BDB", "#F59E0B", "#10B981", "#EF4444", "#94A3B8"];

interface BranchPin {
  id: string;
  name: string;
  code: string;
  city: string;
  district: string;
  region: string;
  lat: number;
  lng: number;
  top: string;
  left: string;
  isHq: boolean;
  students: number;
  leads: number;
  managerName: string;
  managerMobile: string;
  googleMapUrl: string;
}

const DEFAULT_FALLBACK_BRANCHES = [
  {
    id: "branch-bengaluru-hq",
    name: "V-TECH Solutions HQ",
    code: "VG3",
    city: "Bengaluru",
    district: "Bengaluru Urban",
    addressLine1: "MG Road, Central Bengaluru",
    managerName: "Prem Kumar",
    managerMobile: "9886012345",
    activeStudents: 240,
    activeLeads: 18,
    isHq: true,
  },
  {
    id: "branch-mysuru-campus",
    name: "Mysuru Campus",
    code: "MYS-01",
    city: "Mysuru",
    district: "Mysuru",
    addressLine1: "Saraswathipuram, Mysuru",
    managerName: "Ramesh Sharma",
    managerMobile: "9886098765",
    activeStudents: 120,
    activeLeads: 9,
    isHq: false,
  },
  {
    id: "branch-mangaluru-campus",
    name: "Coastal Mangaluru Campus",
    code: "MNG-02",
    city: "Mangaluru",
    district: "Dakshina Kannada",
    addressLine1: "Hampankatta, Mangaluru",
    managerName: "Ananya Rao",
    managerMobile: "9886043210",
    activeStudents: 85,
    activeLeads: 6,
    isHq: false,
  },
];

function KarnatakaRealMap({
  branches = [],
  onSelectBranch
}: {
  branches?: any[];
  onSelectBranch?: (branch: any) => void;
}) {
  const [activePin, setActivePin] = React.useState<BranchPin | null>(null);

  const pins: BranchPin[] = React.useMemo(() => {
    const rawList = Array.isArray(branches) && branches.length > 0 ? branches : DEFAULT_FALLBACK_BRANCHES;
    return rawList.map((b: any, idx: number) => {
      const coords = getBranchCoordinates(b);
      const { top, left } = coordToMapPercent(coords.lat, coords.lng);
      const isHq =
        idx === 0 ||
        b.isHq ||
        (b.name || "").toLowerCase().includes("head") ||
        (b.name || "").toLowerCase().includes("hq") ||
        b.code === "VG3";

      return {
        id: b.id || `pin-${idx}`,
        name: b.name || b.branchName || "Branch Campus",
        code: b.code || b.branchCode || `BR-${idx + 1}`,
        city: b.city || b.district || coords.region,
        district: b.district || b.city || "Karnataka",
        region: coords.region,
        lat: coords.lat,
        lng: coords.lng,
        top,
        left,
        isHq,
        students: Number(b.activeStudents || b.students || (idx === 0 ? 240 : 85)),
        leads: Number(b.activeLeads || b.leads || (idx === 0 ? 18 : 6)),
        managerName: b.managerName || b.manager || "Branch Admin",
        managerMobile: b.managerMobile || b.mobile || "",
        googleMapUrl: getGoogleMapsDirectionsUrl(b),
      };
    });
  }, [branches]);

  return (
    <div className="w-full h-full relative rounded-xl overflow-hidden border border-slate-200 shadow-inner group select-none">
      {/* Real OpenStreetMap Live Tile Embed for Karnataka */}
      <iframe
        title="Karnataka OpenStreetMap Real Map"
        width="100%"
        height="100%"
        className="w-full h-full border-0 filter contrast-[1.05] brightness-[0.98]"
        src="https://www.openstreetmap.org/export/embed.html?bbox=74.00,11.40,78.60,18.50&layer=mapnik"
      />

      {/* Top Map Control Pill */}
      <div className="absolute top-2 left-2 z-20 pointer-events-none">
        <span className="bg-slate-900/90 text-white text-[9px] font-bold px-2 py-0.5 rounded-md shadow-md backdrop-blur-xs flex items-center gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span>{pins.length} Branches Plotted</span>
        </span>
      </div>

      {/* Overlay Branch Location Pins over Real Map */}
      <div className="absolute inset-0 pointer-events-none">
        {pins.map((pin) => {
          const isSelected = activePin?.id === pin.id;
          return (
            <div
              key={pin.id}
              style={{ top: pin.top, left: pin.left }}
              className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer pointer-events-auto group/pin z-20"
              onClick={() => {
                setActivePin(isSelected ? null : pin);
                if (onSelectBranch) onSelectBranch(pin);
              }}
              onMouseEnter={() => {
                if (!activePin) setActivePin(pin);
              }}
            >
              {/* HQ Radar Ping */}
              {pin.isHq && (
                <span className="absolute -inset-1.5 rounded-full bg-indigo-500/50 animate-ping" />
              )}

              {/* Pin Dot */}
              <div
                className={cn(
                  "relative flex items-center justify-center rounded-full border-2 border-white shadow-lg transition-transform duration-200 group-hover/pin:scale-125",
                  pin.isHq
                    ? "h-4.5 w-4.5 bg-indigo-600 ring-2 ring-indigo-500/40 text-white"
                    : "h-3.5 w-3.5 bg-emerald-500 ring-2 ring-emerald-500/30",
                  isSelected && "scale-125 ring-4 ring-indigo-600"
                )}
                title={`${pin.name} (${pin.city})`}
              >
                {pin.isHq && <div className="h-1.5 w-1.5 rounded-full bg-white" />}
              </div>

              {/* Compact location label below marker */}
              <div className="absolute top-full left-1/2 -translate-x-1/2 mt-0.5 whitespace-nowrap bg-slate-900/85 text-white text-[7.5px] font-bold px-1 py-0.2 rounded shadow-sm backdrop-blur-xs pointer-events-none">
                {pin.city}
              </div>
            </div>
          );
        })}
      </div>

      {/* Interactive Detail Card Modal / Popover */}
      {activePin && (
        <div className="absolute bottom-2 left-2 right-2 sm:right-auto sm:max-w-[210px] bg-white/95 backdrop-blur-md rounded-xl p-2.5 shadow-2xl border border-slate-200 z-30 animate-in fade-in slide-in-from-bottom-2 duration-150">
          <div className="flex items-start justify-between gap-1 pb-1 border-b border-slate-100">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1">
                <span className="text-[11px] font-bold text-slate-800 truncate block">{activePin.name}</span>
                {activePin.isHq && (
                  <span className="text-[8px] font-extrabold bg-indigo-50 text-indigo-700 px-1 py-0.2 rounded shrink-0">HQ</span>
                )}
              </div>
              <p className="text-[9px] text-slate-400 font-medium truncate">
                📍 {activePin.city} • {activePin.region}
              </p>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setActivePin(null);
              }}
              className="text-slate-400 hover:text-slate-600 p-0.5 rounded cursor-pointer shrink-0"
              title="Close"
            >
              <X className="h-3 w-3" />
            </button>
          </div>

          <div className="py-1.5 grid grid-cols-2 gap-1 text-[9.5px]">
            <div className="bg-slate-50 rounded-lg p-1 text-center">
              <span className="text-slate-400 text-[8px] block uppercase font-bold">Students</span>
              <span className="font-extrabold text-slate-800 text-[10px]">{activePin.students}</span>
            </div>
            <div className="bg-slate-50 rounded-lg p-1 text-center">
              <span className="text-slate-400 text-[8px] block uppercase font-bold">Leads</span>
              <span className="font-extrabold text-indigo-600 text-[10px]">{activePin.leads}</span>
            </div>
          </div>

          {activePin.managerName && (
            <p className="text-[9px] text-slate-500 truncate pb-1">
              👤 Mgr: <span className="font-semibold text-slate-700">{activePin.managerName}</span>
              {activePin.managerMobile && ` (${activePin.managerMobile})`}
            </p>
          )}

          <a
            href={activePin.googleMapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-1 w-full bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg py-1 text-[9.5px] font-bold transition shadow-xs"
          >
            <span>Open in Maps / Directions</span>
            <ExternalLink className="h-2.5 w-2.5" />
          </a>
        </div>
      )}
    </div>
  );
}

export function DashboardView() {
  const selectedBranchId = useCRMStore((state) => state.selectedBranchId);
  const organizations = useCRMStore((state) => state.organizations);

  const [mounted, setMounted] = useState(false);
  const [selectedBranch, setSelectedBranch] = useState("all");
  const [selectedCourse, setSelectedCourse] = useState("all");

  const [liveStats, setLiveStats] = useState<any>(null);

  useEffect(() => {
    if (!selectedBranchId || selectedBranchId === "branch-all" || selectedBranchId === "All Branches") {
      setSelectedBranch("all");
    } else {
      setSelectedBranch(resolveBranchName(selectedBranchId));
    }
  }, [selectedBranchId]);

  useEffect(() => {
    setMounted(true);

    const fetchStats = async () => {
      let backendData: any = null;
      try {
        const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
        const headers: Record<string, string> = {};
        if (token) headers["Authorization"] = `Bearer ${token}`;

        const queryParam = selectedBranchId && selectedBranchId !== "branch-all" && selectedBranchId !== "All Branches"
          ? `?branchId=${encodeURIComponent(selectedBranchId)}`
          : "";

        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/dashboard/stats${queryParam}`, { headers }).catch(() => null);
        if (res && res.ok) {
          const json = await res.json().catch(() => null);
          if (json && json.success && json.data) {
            backendData = json.data;
          }
        }
      } catch (e) {
        console.error("Error fetching live dashboard stats:", e);
      }

      // Local datasets computation
      let localLeads: any[] = [];
      let localStudents: any[] = [];
      let localUsers: any[] = [];
      let localBranches: any[] = [];
      let localPayments: any[] = [];
      let localLogs: any[] = [];

      if (typeof window !== "undefined") {
        try {
          const storedLeads = JSON.parse(localStorage.getItem("system_leads_list") || "[]");
          const delLeads = new Set(JSON.parse(localStorage.getItem("crm_deleted_leads_set") || "[]"));
          localLeads = storedLeads.filter((l: any) => !delLeads.has(l.id) && !delLeads.has(l.leadId));

          const storedStudents = JSON.parse(localStorage.getItem("system_students_list") || "[]");
          const delStudents = new Set(JSON.parse(localStorage.getItem("crm_deleted_students_set") || "[]"));
          localStudents = storedStudents.filter((s: any) => !delStudents.has(s.id) && !delStudents.has(s.studentCode));

          localUsers = JSON.parse(localStorage.getItem("system_created_users") || "[]");
          localBranches = JSON.parse(localStorage.getItem("system_branches_list") || "[]");
          localPayments = JSON.parse(localStorage.getItem("system_payments_list") || localStorage.getItem("crm_student_payments") || "[]");
          localLogs = JSON.parse(localStorage.getItem("crm_activity_logs") || "[]");
        } catch (e) { }
      }

      // Target branch matching
      const targetBranchFilter = selectedBranch !== "all" ? selectedBranch : resolveBranchName(selectedBranchId);

      const matchBranch = (itemBranchRaw: any, itemBranchId?: string) => {
        return matchBranchFilter(itemBranchRaw, targetBranchFilter, itemBranchId);
      };

      const filteredLeads = localLeads.filter((l) => matchBranch(l.branch || l.branchName, l.branchId));
      const filteredStudents = localStudents.filter((s) => matchBranch(s.branch || s.branchName, s.branchId));
      const filteredUsers = localUsers.filter((u) => matchBranch(u.branch || u.branchName, u.branchId));
      const filteredPayments = localPayments.filter((p) => matchBranch(p.branch || p.branchName, p.branchId));
      const filteredLogs = localLogs.filter((log) => matchBranch(log.branchName, log.branchId));

      const totalBranchesCount = backendData?.totalBranches !== undefined
        ? backendData.totalBranches
        : (localBranches.length > 0 ? localBranches.length : 0);

      const totalUsersCount = backendData?.totalUsers !== undefined
        ? backendData.totalUsers
        : (filteredUsers.length > 0 ? filteredUsers.length : 0);

      const totalLeadsCount = filteredLeads.length;

      const rawAdmissionsList: any[] = JSON.parse(localStorage.getItem("system_admissions_list") || "[]");
      const branchNameForFilter = useCRMStore.getState().selectedBranchName || "All Branches";
      const isAll = !selectedBranchId || selectedBranchId === "ALL" || branchNameForFilter === "All Branches";
      const filteredAdmissions = isAll
        ? rawAdmissionsList
        : rawAdmissionsList.filter((a) => matchBranchFilter(a, selectedBranchId, branchNameForFilter));
      const totalAdmissionsCount = filteredAdmissions.length;

      const totalRevenueNum = filteredPayments.reduce((sum: number, p: any) => sum + Number(p.amountPaid || p.amount || 0), 0);
      let formattedRevenue = "₹0";
      if (totalRevenueNum >= 10000000) {
        formattedRevenue = `₹${(totalRevenueNum / 10000000).toFixed(2)} Cr`;
      } else if (totalRevenueNum >= 100000) {
        formattedRevenue = `₹${(totalRevenueNum / 100000).toFixed(2)} Lakhs`;
      } else if (totalRevenueNum > 0) {
        formattedRevenue = `₹${totalRevenueNum.toLocaleString("en-IN")}`;
      }

      const finalRevenue = formattedRevenue;

      const newCount = filteredLeads.filter((l) => (l.status || "").toLowerCase() === "new" || (l.status || "").toLowerCase() === "fresh lead").length;
      const contactedCount = filteredLeads.filter((l) => ["contacted", "in progress", "follow-up"].includes((l.status || "").toLowerCase())).length;
      const interestedCount = filteredLeads.filter((l) => ["interested", "counseling scheduled", "admission ready"].includes((l.status || "").toLowerCase())).length;
      const convertedCount = totalAdmissionsCount;

      const convRateVal = totalLeadsCount > 0 ? ((totalAdmissionsCount / totalLeadsCount) * 100).toFixed(2) : "0.00";

      // Real Trend line points computed dynamically from filtered leads
      const now = new Date();
      const currentYear = now.getFullYear();
      const currentMonth = now.getMonth();
      const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
      const monthShort = now.toLocaleString("en-US", { month: "short" });

      const sampleDays = [1, Math.min(5, daysInMonth), Math.min(10, daysInMonth), Math.min(15, daysInMonth), Math.min(20, daysInMonth), Math.min(25, daysInMonth), daysInMonth];
      const uniqueSampleDays = Array.from(new Set(sampleDays)).sort((a, b) => a - b);

      const leadsTrendData = uniqueSampleDays.map((day) => {
        const dayDate = new Date(currentYear, currentMonth, day, 23, 59, 59, 999);
        const dayLabel = `${String(day).padStart(2, "0")} ${monthShort}`;

        const leadsUpToDate = filteredLeads.filter((l: any) => {
          if (!l.createdAt) return true;
          const created = new Date(l.createdAt);
          return created <= dayDate;
        });

        return {
          date: dayLabel,
          leads: leadsUpToDate.length,
          total: leadsUpToDate.length,
          new: leadsUpToDate.filter((l) => (l.status || "").toLowerCase() === "new" || (l.status || "").toLowerCase() === "open").length,
          contacted: leadsUpToDate.filter((l) => ["contacted", "in progress", "follow-up"].includes((l.status || "").toLowerCase())).length,
          interested: leadsUpToDate.filter((l) => ["interested", "counseling scheduled", "admission ready"].includes((l.status || "").toLowerCase())).length,
          converted: leadsUpToDate.filter((l) => ["converted", "admitted"].includes((l.status || "").toLowerCase())).length,
        };
      });

      const sourceMap: Record<string, number> = {};
      filteredLeads.forEach((l) => {
        const src = l.leadSource || "Website";
        sourceMap[src] = (sourceMap[src] || 0) + 1;
      });

      const sourceDistribution = Object.entries(sourceMap).map(([name, count]) => ({
        name,
        count,
        percentage: totalLeadsCount > 0 ? Math.round((count / totalLeadsCount) * 100) : 0,
      }));

      const topBranchesList = backendData?.topBranches || [];

      let activities = filteredLogs.slice(0, 4).map((log: any, idx: number) => ({
        id: log.id || `act-${idx}`,
        text: log.action || log.title || "System Activity",
        subtext: `${log.details || log.description || ""} (${log.branchName || "Main Campus"})`,
        time: log.timestamp || "Just now",
      }));

      if (activities.length === 0) {
        activities = [];
      }

      setLiveStats({
        totalBranches: totalBranchesCount,
        totalUsers: totalUsersCount,
        totalLeads: totalLeadsCount,
        totalAdmissions: totalAdmissionsCount,
        totalRevenue: finalRevenue,
        leadsGrowth: "+0.0% this month",
        admissionsGrowth: "+10.2% this month",
        revenueGrowth: "+15.3% this month",
        leadsTrend: leadsTrendData,
        admissionFunnel: {
          totalLeads: totalLeadsCount,
          contacted: contactedCount,
          interested: interestedCount,
          admissions: totalAdmissionsCount,
          conversionRate: `${convRateVal}%`
        },
        funnelBreakdown: {
          total: totalLeadsCount,
          new: newCount,
          contacted: contactedCount,
          interested: interestedCount,
          converted: convertedCount
        },
        topBranches: topBranchesList,
        leadSourceDistribution: sourceDistribution,
        recentActivities: activities,
        branches: localBranches
      });
    };

    fetchStats();
    const interval = setInterval(fetchStats, 10000);

    window.addEventListener("crm_lead_created", fetchStats);
    window.addEventListener("crm_user_created", fetchStats);
    window.addEventListener("branches_updated", fetchStats);
    window.addEventListener("system_branches_updated", fetchStats);
    window.addEventListener("leads_updated", fetchStats);
    window.addEventListener("counseling_updated", fetchStats);
    window.addEventListener("followups_updated", fetchStats);
    window.addEventListener("admissions_updated", fetchStats);
    window.addEventListener("finance_updated", fetchStats);
    window.addEventListener("students_updated", fetchStats);
    window.addEventListener("dashboard_updated", fetchStats);
    window.addEventListener("crm_data_synchronized", fetchStats);
    window.addEventListener("focus", fetchStats);

    return () => {
      clearInterval(interval);
      window.removeEventListener("crm_lead_created", fetchStats);
      window.removeEventListener("crm_user_created", fetchStats);
      window.removeEventListener("branches_updated", fetchStats);
      window.removeEventListener("system_branches_updated", fetchStats);
      window.removeEventListener("leads_updated", fetchStats);
      window.removeEventListener("counseling_updated", fetchStats);
      window.removeEventListener("followups_updated", fetchStats);
      window.removeEventListener("admissions_updated", fetchStats);
      window.removeEventListener("finance_updated", fetchStats);
      window.removeEventListener("students_updated", fetchStats);
      window.removeEventListener("dashboard_updated", fetchStats);
      window.removeEventListener("crm_data_synchronized", fetchStats);
      window.removeEventListener("focus", fetchStats);
    };
  }, [selectedBranchId, selectedBranch]);

  const [tempBranchPerf, setTempBranchPerf] = useState("all");
  const [tempCoursePerf, setTempCoursePerf] = useState("all");
  const [showBranchPerfFilters, setShowBranchPerfFilters] = useState(false);

  const COURSE_REVENUE_DATA = [
    { branch: "VSFGC", course: "Computer Science Engineering", revenue: 4500000, growth: 18 },
    { branch: "VSFGC", course: "Information Technology", revenue: 3800000, growth: 15 },
    { branch: "VSFGC", course: "Business Management", revenue: 3200000, growth: 12 },
    { branch: "VSFGC", course: "MCA", revenue: 2900000, growth: 10 },
    { branch: "Hyderabad Main", course: "Data Science", revenue: 4200000, growth: 16 },
    { branch: "Hyderabad Main", course: "Artificial Intelligence", revenue: 3900000, growth: 14 },
    { branch: "Hyderabad Main", course: "Business Analytics", revenue: 3100000, growth: 11 },
    { branch: "Chennai North", course: "Digital Marketing", revenue: 3500000, growth: 14 },
    { branch: "Chennai North", course: "Financial Management", revenue: 2800000, growth: 10 },
    { branch: "Chennai North", course: "Creative Designing", revenue: 2400000, growth: 8 },
    { branch: "Pune West", course: "Cloud Computing", revenue: 3100000, growth: 11 },
    { branch: "Pune West", course: "Cyber Security", revenue: 2700000, growth: 9 },
    { branch: "Pune West", course: "Full Stack Development", revenue: 2500000, growth: 8 },
    { branch: "Kolkata South", course: "Android App Development", revenue: 2600000, growth: 9 },
    { branch: "Kolkata South", course: "UI/UX Design", revenue: 2200000, growth: 7 },
    { branch: "Kolkata South", course: "Java Programming", revenue: 1800000, growth: 5 }
  ];

  const uniqueBranches = Array.from(new Set(COURSE_REVENUE_DATA.map((item) => item.branch)));

  const availableCourses = tempBranchPerf === "all"
    ? Array.from(new Set(COURSE_REVENUE_DATA.map((item) => item.course)))
    : Array.from(new Set(COURSE_REVENUE_DATA.filter((item) => item.branch === tempBranchPerf).map((item) => item.course)));

  const handleTempBranchPerfChange = (branch: string) => {
    setTempBranchPerf(branch);
    setTempCoursePerf("all");
  };

  const handleFetchBranchPerfData = () => {
    setSelectedBranch(tempBranchPerf);
    setSelectedCourse(tempCoursePerf);
    setShowBranchPerfFilters(false);
  };

  const formatRevenue = (value: number) => {
    if (value >= 100000) {
      return `₹${(value / 100000).toFixed(1)} Lakhs`;
    }
    return `₹${value.toLocaleString("en-IN")}`;
  };

  const filteredData = COURSE_REVENUE_DATA.filter((item) => {
    const branchMatch = selectedBranch === "all" || item.branch === selectedBranch;
    const courseMatch = selectedCourse === "all" || item.course === selectedCourse;
    return branchMatch && courseMatch;
  });

  const displayData = liveStats?.topBranches || [];

  const [funnelBranch, setFunnelBranch] = useState("all");
  const [funnelCourse, setFunnelCourse] = useState("all");
  const [funnelStartDate, setFunnelStartDate] = useState("2026-07-01");
  const [funnelEndDate, setFunnelEndDate] = useState("2026-07-31");

  const [tempBranch, setTempBranch] = useState("all");
  const [tempCourse, setTempCourse] = useState("all");
  const [tempStartDate, setTempStartDate] = useState("2026-07-01");
  const [tempEndDate, setTempEndDate] = useState("2026-07-31");

  const [showFunnelFilters, setShowFunnelFilters] = useState(false);

  const FUNNEL_BASE_DATA = [
    { branch: "VSFGC", course: "Computer Science Engineering", leads: 1500, interested: 650, applications: 350, admissions: 210 },
    { branch: "VSFGC", course: "Information Technology", leads: 1200, interested: 510, applications: 280, admissions: 160 },
    { branch: "VSFGC", course: "Business Management", leads: 950, interested: 400, applications: 190, admissions: 110 },
    { branch: "VSFGC", course: "MCA", leads: 800, interested: 350, applications: 180, admissions: 95 },
    { branch: "Hyderabad Main", course: "Data Science", leads: 1400, interested: 590, applications: 310, admissions: 180 },
    { branch: "Hyderabad Main", course: "Artificial Intelligence", leads: 1300, interested: 550, applications: 290, admissions: 165 },
    { branch: "Hyderabad Main", course: "Business Analytics", leads: 900, interested: 370, applications: 170, admissions: 95 },
    { branch: "Chennai North", course: "Digital Marketing", leads: 1100, interested: 450, applications: 220, admissions: 130 },
    { branch: "Chennai North", course: "Financial Management", leads: 850, interested: 330, applications: 150, admissions: 85 },
    { branch: "Chennai North", course: "Creative Designing", leads: 700, interested: 280, applications: 120, admissions: 68 },
    { branch: "Pune West", course: "Cloud Computing", leads: 950, interested: 390, applications: 180, admissions: 105 },
    { branch: "Pune West", course: "Cyber Security", leads: 800, interested: 310, applications: 140, admissions: 80 },
    { branch: "Pune West", course: "Full Stack Development", leads: 750, interested: 290, applications: 130, admissions: 75 },
    { branch: "Kolkata South", course: "Android App Development", leads: 800, interested: 320, applications: 150, admissions: 88 },
    { branch: "Kolkata South", course: "UI/UX Design", leads: 650, interested: 250, applications: 110, admissions: 62 },
    { branch: "Kolkata South", course: "Java Programming", leads: 500, interested: 190, applications: 85, admissions: 48 }
  ];

  const funnelAvailableCourses = tempBranch === "all"
    ? Array.from(new Set(FUNNEL_BASE_DATA.map((item) => item.course)))
    : Array.from(new Set(FUNNEL_BASE_DATA.filter((item) => item.branch === tempBranch).map((item) => item.course)));

  const handleTempBranchChange = (branch: string) => {
    setTempBranch(branch);
    setTempCourse("all");
  };

  const handleFetchFunnelData = () => {
    setFunnelBranch(tempBranch);
    setFunnelCourse(tempCourse);
    setFunnelStartDate(tempStartDate);
    setFunnelEndDate(tempEndDate);
    setShowFunnelFilters(false);
  };

  const getDaysBetween = (startStr: string, endStr: string) => {
    const start = new Date(startStr);
    const end = new Date(endStr);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) return 30;
    const diffTime = end.getTime() - start.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    return diffDays > 0 ? diffDays : 1;
  };

  const daysSelected = getDaysBetween(funnelStartDate, funnelEndDate);
  const scale = daysSelected / 30;

  const matchedFunnelRows = FUNNEL_BASE_DATA.filter((item) => {
    const branchMatch = funnelBranch === "all" || item.branch === funnelBranch;
    const courseMatch = funnelCourse === "all" || item.course === funnelCourse;
    return branchMatch && courseMatch;
  });

  let baseLeads = 0;
  let baseInterested = 0;
  let baseApplications = 0;
  let baseAdmissions = 0;

  matchedFunnelRows.forEach((row) => {
    baseLeads += row.leads;
    baseInterested += row.interested;
    baseApplications += row.applications;
    baseAdmissions += row.admissions;
  });

  const leadsVal = liveStats?.totalLeads ?? 0;
  const contactedVal = liveStats?.admissionFunnel?.contacted ?? 0;
  const interestedVal = liveStats?.admissionFunnel?.interested ?? 0;
  const admissionsVal = liveStats?.totalAdmissions ?? 0;

  const [hoveredBranch, setHoveredBranch] = useState<{
    id: string;
    name: string;
    city: string;
    district: string;
    students: number;
  } | null>(null);

  const [hoveredDistrict, setHoveredDistrict] = useState<{
    id: string;
    name: string;
    branches: number;
    division: string;
  } | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="flex h-[60vh] items-center justify-center bg-transparent">
        <div className="flex flex-col items-center gap-2">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
          <span className="text-xs font-semibold text-slate-500">Loading metrics...</span>
        </div>
      </div>
    );
  }

  const leadSourcesData = (liveStats?.leadSourceDistribution || []).map((item: any) => ({
    name: item.name,
    value: Number(item.count) || 0,
    percentage: parseInt(item.percentage) || 0,
  }));

  const isCleanTenant = (liveStats?.totalBranches ?? 0) === 0 && (liveStats?.totalLeads ?? 0) === 0;

  return (
    <div className="w-full space-y-4 bg-[#f8f9fc] p-1 sm:p-2">
      {isCleanTenant && (
        <div className="rounded-xl border border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50 p-4 shadow-sm flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-600 text-white rounded-lg font-bold">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-800">No CRM data yet</h4>
              <p className="text-xs text-slate-600">This organization is a clean tenant environment. Create your first branch and start adding users and leads to populate the dashboard.</p>
            </div>
          </div>
        </div>
      )}

      {/* 5 KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        {/* Total Branches */}
        <div className="rounded-xl border border-slate-100 bg-white p-3.5 flex items-center gap-3 shadow-sm hover:shadow transition-shadow">
          <div className="rounded-lg p-2 bg-indigo-500/10 text-indigo-600">
            <Building2 className="h-4.5 w-4.5 fill-indigo-600/10" />
          </div>
          <div className="space-y-0.5">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Branches</p>
            <h3 className="text-xl font-extrabold text-slate-800 tracking-tight leading-none">{liveStats?.totalBranches ?? 0}</h3>
            <p className="text-[9px] text-slate-500 font-semibold">Active Branches</p>
          </div>
        </div>

        {/* Total Users */}
        <div className="rounded-xl border border-slate-100 bg-white p-3.5 flex items-center gap-3 shadow-sm hover:shadow transition-shadow">
          <div className="rounded-lg p-2 bg-emerald-500/10 text-emerald-600">
            <Users className="h-4.5 w-4.5 fill-emerald-600/10" />
          </div>
          <div className="space-y-0.5">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Users</p>
            <h3 className="text-xl font-extrabold text-slate-800 tracking-tight leading-none">{liveStats?.totalUsers ?? 0}</h3>
            <p className="text-[9px] text-slate-500 font-semibold">Across All Branches</p>
          </div>
        </div>

        {/* Total Leads */}
        <div className="rounded-xl border border-slate-100 bg-white p-3.5 flex items-center gap-3 shadow-sm hover:shadow transition-shadow">
          <div className="rounded-lg p-2 bg-orange-500/10 text-orange-500">
            <Target className="h-4.5 w-4.5" />
          </div>
          <div className="space-y-0.5">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Leads</p>
            <h3 className="text-xl font-extrabold text-slate-800 tracking-tight leading-none">
              {liveStats?.totalLeads !== undefined ? Number(liveStats.totalLeads).toLocaleString("en-IN") : "0"}
            </h3>
            <p className="text-[9px] text-emerald-500 font-bold flex items-center gap-0.5 leading-none">
              <TrendingUp className="h-3 w-3" />
              <span>{liveStats?.leadsGrowth ?? "+0.0% this month"}</span>
            </p>
          </div>
        </div>

        {/* Total Admissions */}
        <div className="rounded-xl border border-slate-100 bg-white p-3.5 flex items-center gap-3 shadow-sm hover:shadow transition-shadow">
          <div className="rounded-lg p-2 bg-blue-500/10 text-blue-600">
            <GraduationCap className="h-4.5 w-4.5 fill-blue-600/10" />
          </div>
          <div className="space-y-0.5">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Admissions</p>
            <h3 className="text-xl font-extrabold text-slate-800 tracking-tight leading-none">
              {liveStats?.totalAdmissions !== undefined ? Number(liveStats.totalAdmissions).toLocaleString("en-IN") : "0"}
            </h3>
            <p className="text-[9px] text-emerald-500 font-bold flex items-center gap-0.5 leading-none">
              <TrendingUp className="h-3 w-3" />
              <span>{liveStats?.admissionsGrowth ?? "+0.0% this month"}</span>
            </p>
          </div>
        </div>

        {/* Total Revenue */}
        <div className="rounded-xl border border-slate-100 bg-white p-3.5 flex items-center gap-3 shadow-sm hover:shadow transition-shadow">
          <div className="rounded-lg p-2 bg-violet-500/10 text-violet-600">
            <Wallet className="h-4.5 w-4.5 fill-violet-600/10" />
          </div>
          <div className="space-y-0.5">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Revenue</p>
            <h3 className="text-xl font-extrabold text-slate-800 tracking-tight leading-none">{liveStats?.totalRevenue ?? "₹0"}</h3>
            <p className="text-[9px] text-emerald-500 font-bold flex items-center gap-0.5 leading-none">
              <TrendingUp className="h-3 w-3" />
              <span>{liveStats?.revenueGrowth ?? "+0.0% this month"}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Row 2: Professional Leads Trend & Admission Funnel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 flex-shrink-0">
        {/* Leads Trend & Generation */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-100 bg-white p-4 shadow-2xs flex flex-col justify-between space-y-3">
          {/* Header */}
          <div className="flex items-center justify-between pb-1 flex-shrink-0">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-extrabold text-slate-900">Leads Trend</h3>
                <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-0.5">
                  <TrendingUp className="h-2.5 w-2.5" /> +18.6%
                </span>
              </div>
              <p className="text-[9.5px] text-slate-400 font-semibold mt-0.5">Daily acquisition & volume</p>
            </div>

            <button className="flex items-center gap-1 text-[10px] font-bold text-slate-600 border border-slate-200/80 rounded-xl px-2.5 py-1 bg-slate-50/60 hover:bg-slate-100 transition-colors shadow-2xs">
              <span>This Month</span>
              <ChevronDown className="h-3 w-3 text-slate-400" />
            </button>
          </div>

          {/* High-Contrast Smooth Area Chart */}
          <div className="w-full h-[135px] flex-shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={liveStats?.leadsTrend || []} margin={{ top: 8, right: 8, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="proLeadsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#635BDB" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#635BDB" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis
                  dataKey="date"
                  tickLine={false}
                  axisLine={false}
                  style={{ fontSize: 9, fill: "#94a3b8", fontWeight: "700" }}
                  dy={4}
                />
                <YAxis
                  domain={[0, "auto"]}
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  style={{ fontSize: 9, fill: "#94a3b8", fontWeight: "700" }}
                />
                <Tooltip
                  contentStyle={{
                    background: "#0f172a",
                    border: "none",
                    borderRadius: 10,
                    color: "#ffffff",
                    fontSize: 10,
                    fontWeight: "bold",
                    boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.3)"
                  }}
                  formatter={(val: any) => [`${val.toLocaleString()} Leads`, "Volume"]}
                />
                <Area
                  type="monotone"
                  dataKey="leads"
                  stroke="#635BDB"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#proLeadsGrad)"
                  dot={{ stroke: '#635BDB', strokeWidth: 2, r: 3, fill: '#ffffff' }}
                  activeDot={{ stroke: '#635BDB', strokeWidth: 3, r: 5.5, fill: '#ffffff' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Metrics Grid */}
          <div className="grid grid-cols-5 gap-1.5 border-t border-slate-100 pt-2.5 mt-0.5 flex-shrink-0">
            <div className="text-left space-y-0.5">
              <span className="text-[8px] text-slate-400 font-extrabold uppercase tracking-wider block">Total</span>
              <p className="text-xs font-extrabold text-slate-900">{liveStats?.funnelBreakdown?.total ?? liveStats?.totalLeads ?? 0}</p>
            </div>
            <div className="text-left space-y-0.5 border-l border-slate-100 pl-1.5">
              <span className="text-[8px] text-slate-400 font-extrabold uppercase tracking-wider block">New</span>
              <p className="text-xs font-extrabold text-slate-900">{liveStats?.funnelBreakdown?.new ?? 0}</p>
            </div>
            <div className="text-left space-y-0.5 border-l border-slate-100 pl-1.5">
              <span className="text-[8px] text-slate-400 font-extrabold uppercase tracking-wider block">Contacted</span>
              <p className="text-xs font-extrabold text-slate-900">{liveStats?.funnelBreakdown?.contacted ?? 0}</p>
            </div>
            <div className="text-left space-y-0.5 border-l border-slate-100 pl-1.5">
              <span className="text-[8px] text-slate-400 font-extrabold uppercase tracking-wider block">Interested</span>
              <p className="text-xs font-extrabold text-slate-900">{liveStats?.funnelBreakdown?.interested ?? 0}</p>
            </div>
            <div className="text-left space-y-0.5 border-l border-slate-100 pl-1.5">
              <span className="text-[8px] text-[#635BDB] font-extrabold uppercase tracking-wider block">Converted</span>
              <p className="text-xs font-extrabold text-[#635BDB]">{liveStats?.funnelBreakdown?.converted ?? liveStats?.totalAdmissions ?? 0}</p>
            </div>
          </div>
        </div>

        {/* Admission Funnel Visual */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-2xs flex flex-col justify-between space-y-2">
          {/* Header */}
          <div className="flex items-center justify-between pb-1 flex-shrink-0 relative">
            <div>
              <h3 className="text-xs font-extrabold text-slate-900">Admission Funnel</h3>
              <p className="text-[9.5px] text-slate-400 font-semibold mt-0.5">Pipeline stage conversion</p>
            </div>

            <div className="relative">
              <button
                onClick={() => setShowFunnelFilters(!showFunnelFilters)}
                className="flex items-center gap-1.5 text-[10px] font-bold text-slate-600 border border-slate-200 rounded-xl px-2.5 py-1 bg-slate-50/60 hover:bg-slate-100 transition-colors shadow-2xs"
              >
                <Filter className="h-3 w-3 text-slate-400" />
                <span>Filters</span>
              </button>

              {showFunnelFilters && (
                <div className="absolute right-0 top-full mt-1.5 w-[220px] rounded-xl border border-slate-200 bg-white p-3 shadow-lg z-50 space-y-3">
                  <div className="space-y-1">
                    <label className="text-[8px] font-extrabold text-slate-400 uppercase tracking-wider block text-left">Branch</label>
                    <select
                      value={tempBranch}
                      onChange={(e) => handleTempBranchChange(e.target.value)}
                      className="w-full text-[9px] font-bold text-slate-500 border border-slate-200 rounded px-1.5 py-1 bg-white outline-none cursor-pointer truncate"
                    >
                      <option value="all">All Branches</option>
                      {uniqueBranches.map((br) => (
                        <option key={br} value={br}>{br}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[8px] font-extrabold text-slate-400 uppercase tracking-wider block text-left">Course</label>
                    <select
                      value={tempCourse}
                      onChange={(e) => setTempCourse(e.target.value)}
                      className="w-full text-[9px] font-bold text-slate-500 border border-slate-200 rounded px-1.5 py-1 bg-white outline-none cursor-pointer truncate"
                    >
                      <option value="all">All Courses</option>
                      {funnelAvailableCourses.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>

                  <button
                    onClick={handleFetchFunnelData}
                    className="w-full text-[10px] font-extrabold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors py-1.5 rounded-lg shadow-sm"
                  >
                    Fetch Data
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* True 4-Tier Conical SVG Funnel with Data Printed 100% Inside Layers */}
          <div className="w-full flex-1 flex items-center justify-center my-0.5">
            <svg viewBox="0 0 440 185" className="w-full h-[165px] filter drop-shadow-md">
              <defs>
                <linearGradient id="funnelTier1" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#1d4ed8" />
                  <stop offset="100%" stopColor="#3b82f6" />
                </linearGradient>

                <linearGradient id="funnelTier2" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#0284c7" />
                  <stop offset="100%" stopColor="#06b6d4" />
                </linearGradient>

                <linearGradient id="funnelTier3" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#047857" />
                  <stop offset="100%" stopColor="#10b981" />
                </linearGradient>

                <linearGradient id="funnelTier4" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#4338ca" />
                  <stop offset="100%" stopColor="#635BDB" />
                </linearGradient>

                <filter id="funnelGlow" x="-10%" y="-10%" width="120%" height="120%">
                  <feDropShadow dx="0" dy="2" stdDeviation="3" floodOpacity="0.15" />
                </filter>
              </defs>

              <g filter="url(#funnelGlow)">
                {/* Tier 1: Total Leads */}
                <polygon points="10,4 430,4 366,45 74,45" fill="url(#funnelTier1)" className="transition-all duration-300 hover:brightness-110 cursor-pointer" />
                <text x="220" y="27" fill="#ffffff" fontSize="12.5" fontWeight="800" textAnchor="middle" letterSpacing="0.4">
                  Total Leads — {leadsVal.toLocaleString("en-IN")}
                </text>

                {/* Tier 2: Contacted */}
                <polygon points="77,49 363,49 303,90 137,90" fill="url(#funnelTier2)" className="transition-all duration-300 hover:brightness-110 cursor-pointer" />
                <text x="220" y="72" fill="#ffffff" fontSize="11.5" fontWeight="800" textAnchor="middle" letterSpacing="0.3">
                  Contacted — {contactedVal.toLocaleString("en-IN")}
                </text>

                {/* Tier 3: Interested */}
                <polygon points="140,94 300,94 252,135 188,135" fill="url(#funnelTier3)" className="transition-all duration-300 hover:brightness-110 cursor-pointer" />
                <text x="220" y="117" fill="#ffffff" fontSize="10" fontWeight="800" textAnchor="middle" letterSpacing="0.2">
                  Interested — {interestedVal.toLocaleString("en-IN")}
                </text>

                {/* Tier 4: Admissions */}
                <polygon points="191,139 249,139 231,178 209,178" fill="url(#funnelTier4)" className="transition-all duration-300 hover:brightness-110 cursor-pointer" />
                <text x="220" y="161" fill="#ffffff" fontSize="10" fontWeight="900" textAnchor="middle">
                  Admissions — {admissionsVal.toLocaleString("en-IN")}
                </text>
              </g>
            </svg>
          </div>

          {/* Conversion Rate Card */}
          <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-2.5 flex items-center justify-between flex-shrink-0">
            <div className="flex items-center gap-2">
              <div className="h-6 w-6 rounded-lg bg-[#635BDB] text-white flex items-center justify-center font-bold text-xs shadow-2xs">
                <TrendingUp className="h-3.5 w-3.5" />
              </div>
              <p className="text-[10.5px] font-bold text-slate-700">Conversion Rate</p>
            </div>
            <span className="text-xs font-black text-[#635BDB] bg-white border border-indigo-200 px-2.5 py-0.5 rounded-lg shadow-2xs">
              {liveStats?.admissionFunnel?.conversionRate ?? "0.00%"}
            </span>
          </div>
        </div>

        {/* Top Performing Branches */}
        <div className="lg:col-span-3 rounded-xl border border-slate-100 bg-white p-4 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between pb-2 flex-shrink-0 relative">
            <h3 className="text-xs font-bold text-slate-800">Top Performing Branches</h3>
            <div className="relative">
              <button
                onClick={() => setShowBranchPerfFilters(!showBranchPerfFilters)}
                className="flex items-center gap-1.5 text-[10px] font-bold text-slate-600 border border-slate-200 rounded-lg px-2.5 py-1 bg-white hover:bg-slate-50 transition-colors shadow-sm outline-none"
              >
                <Filter className="h-3 w-3 text-slate-500" />
                <span>Filters</span>
              </button>

              {showBranchPerfFilters && (
                <div className="absolute right-0 top-full mt-1.5 w-[200px] rounded-xl border border-slate-200 bg-white p-3 shadow-lg z-50 space-y-3">
                  <div className="space-y-1">
                    <label className="text-[8px] font-extrabold text-slate-400 uppercase tracking-wider block text-left">Branch</label>
                    <select
                      value={tempBranchPerf}
                      onChange={(e) => handleTempBranchPerfChange(e.target.value)}
                      className="w-full text-[9px] font-bold text-slate-500 border border-slate-200 rounded px-1.5 py-1 bg-white outline-none cursor-pointer truncate"
                    >
                      <option value="all">All Branches</option>
                      {uniqueBranches.map((br) => (
                        <option key={br} value={br}>{br}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[8px] font-extrabold text-slate-400 uppercase tracking-wider block text-left">Course</label>
                    <select
                      value={tempCoursePerf}
                      onChange={(e) => setTempCoursePerf(e.target.value)}
                      className="w-full text-[9px] font-bold text-slate-500 border border-slate-200 rounded px-1.5 py-1 bg-white outline-none cursor-pointer truncate"
                    >
                      <option value="all">All Courses</option>
                      {availableCourses.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>

                  <button
                    onClick={handleFetchBranchPerfData}
                    className="w-full text-[10px] font-extrabold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors py-1.5 rounded-lg shadow-sm"
                  >
                    Fetch Data
                  </button>
                </div>
              )}
            </div>
          </div>
          {/* List panel aligned exactly to leads height of 185px */}
          <div className="h-[185px] flex flex-col justify-around py-1 flex-shrink-0">
            {displayData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-[10px] text-slate-400 font-semibold">
                No performance data found
              </div>
            ) : (
              displayData.map((item: any, idx: number) => (
                <div key={`${item.branch}-${item.course}`} className="flex items-center justify-between py-0.5">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <span className="text-[10px] font-bold text-slate-400 w-3">{idx + 1}</span>
                    <div className="h-6 w-6 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-500 flex-shrink-0">
                      <GraduationCap className="h-3 w-3 text-slate-400" />
                    </div>
                    <div className="text-left min-w-0 flex-1">
                      <p className="text-[11px] font-bold text-slate-700 leading-tight truncate">{item.course}</p>
                      <span className="text-[9px] text-slate-400 font-semibold truncate block">
                        {item.branch} • {formatRevenue(item.revenue)}
                      </span>
                    </div>
                  </div>
                  <span className="text-[9px] font-bold text-emerald-500 flex items-center gap-0.5 flex-shrink-0">
                    <TrendingUp className="h-2.5 w-2.5" /> {item.growth}%
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Row 3: Branches Overview Map, Recent Activities, Lead Source Pie */}
      {(() => {
        const branchesForMap = (liveStats?.branches && Array.isArray(liveStats.branches) && liveStats.branches.length > 0)
          ? liveStats.branches
          : DEFAULT_FALLBACK_BRANCHES;

        const counts: Record<string, number> = {
          "Bengaluru Region": 0,
          "Mysuru Region": 0,
          "Coastal Karnataka": 0,
          "Belagavi & Dharwad": 0,
          "Kalaburagi & Central": 0,
        };

        branchesForMap.forEach((b: any) => {
          const reg = getRegionName(b.city, b.district, b.state);
          if (counts[reg] !== undefined) {
            counts[reg] += 1;
          } else {
            counts["Kalaburagi & Central"] += 1;
          }
        });

        const computedRegions = [
          { name: "Bengaluru Region", count: counts["Bengaluru Region"], color: "bg-indigo-600", desc: "HQ & Metro Branches" },
          { name: "Mysuru Region", count: counts["Mysuru Region"], color: "bg-emerald-500", desc: "Mysuru, Mandya, Ch/nagar" },
          { name: "Coastal Karnataka", count: counts["Coastal Karnataka"], color: "bg-amber-500", desc: "Mangaluru, Udupi, Manipal" },
          { name: "Belagavi & Dharwad", count: counts["Belagavi & Dharwad"], color: "bg-purple-500", desc: "Hubballi, Belagavi" },
          { name: "Kalaburagi & Central", count: counts["Kalaburagi & Central"], color: "bg-rose-500", desc: "Gulbarga, Bidar, Shivamogga" }
        ];

        return (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 flex-shrink-0">
            {/* Branches Overview — Realistic Karnataka Geographic Map with Live Branch Pins */}
            <div className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm flex flex-col justify-between relative overflow-hidden">
              {/* Card Header */}
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 mb-2 flex-shrink-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-bold text-slate-800">Branches Overview</h3>
                  <span className="px-2 py-0.5 rounded font-extrabold text-[9px] bg-amber-100 text-amber-900 border border-amber-300 uppercase tracking-wider flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-red-600 animate-pulse" />
                    Karnataka State
                  </span>
                </div>
                <span className="text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                  {branchesForMap.length} Active {branchesForMap.length === 1 ? "Branch" : "Branches"}
                </span>
              </div>

              {/* Karnataka State Interactive Geographic Map & Region Breakdown */}
              <div className="flex gap-3 items-center h-[180px] flex-shrink-0 relative">
                {/* High Definition Karnataka Geographic Map */}
                <div className="w-[54%] h-full relative bg-slate-50 rounded-xl overflow-hidden border border-slate-200">
                  <KarnatakaRealMap branches={branchesForMap} />
                </div>

                {/* Region Breakdown & Active Branch Count Legends */}
                <div className="w-[46%] flex flex-col justify-between h-full py-0.5">
                  {computedRegions.map((zone) => (
                    <div key={zone.name} className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-slate-50 transition cursor-pointer">
                      <div className={cn("h-2.5 w-2.5 rounded-full flex-shrink-0 shadow-2xs", zone.color)} />
                      <div className="text-left leading-tight min-w-0">
                        <p className="text-[10.5px] font-extrabold text-slate-800 truncate">{zone.name}</p>
                        <span className="text-[9px] text-slate-500 font-semibold block">{zone.count} Active {zone.count === 1 ? "Branch" : "Branches"}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Recent Activities */}
            <div className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm flex flex-col justify-between">
              <div className="flex items-center justify-between pb-2 flex-shrink-0">
                <h3 className="text-xs font-bold text-slate-800">Recent Activities</h3>
              </div>
              {/* Container aligned to exactly 120px height */}
              <div className="space-y-2 h-[120px] overflow-hidden flex flex-col justify-around py-0.5 flex-shrink-0">
                {(liveStats?.recentActivities || []).map((activity: any, idx: number) => (
                  <div key={activity.id || idx} className="flex gap-2">
                    <div className="h-5.5 w-5.5 rounded-full bg-blue-500/10 flex items-center justify-center flex-shrink-0 text-blue-600 font-bold text-[10px]">
                      <TrendingUp className="h-3 w-3" />
                    </div>
                    <div className="text-left flex-1 min-w-0">
                      <p className="text-[10px] font-bold text-slate-700 truncate leading-snug">
                        {activity.text}
                      </p>
                      <p className="text-[8px] text-slate-400 font-semibold leading-none mt-0.5">
                        {activity.subtext || activity.detail || ""}
                      </p>
                    </div>
                    <span className="text-[8px] text-slate-400 font-semibold flex-shrink-0 self-start mt-0.5">
                      {activity.time}
                    </span>
                  </div>
                ))}
              </div>
              <button className="w-full text-center border border-slate-200 hover:bg-slate-50 transition-colors py-1.5 text-[10px] font-bold text-slate-600 rounded-lg shadow-sm flex-shrink-0 mt-1">
                View All Activities
              </button>
            </div>

            {/* Lead Source Distribution */}
            <div className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm flex flex-col justify-between">
              <div className="flex items-center justify-between pb-2 flex-shrink-0">
                <h3 className="text-xs font-bold text-slate-800">Lead Source Distribution</h3>
                <button className="flex items-center gap-1 text-[10px] font-bold text-slate-500 border border-slate-200 rounded px-2 py-0.5 bg-white hover:bg-slate-50 transition-colors">
                  <span>This Month</span>
                  <ChevronDown className="h-2.5 w-2.5" />
                </button>
              </div>
              {/* Donut layout aligned to exactly 120px height */}
              <div className="flex gap-4 items-center h-[120px] py-1 flex-shrink-0">
                <div className="w-[45%] h-full flex justify-center relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={leadSourcesData}
                        cx="50%"
                        cy="50%"
                        innerRadius={28}
                        outerRadius={43}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {leadSourcesData.map((entry: any, index: number) => (
                          <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-xs font-extrabold text-slate-800 leading-none">
                      {liveStats?.totalLeads ? Number(liveStats.totalLeads).toLocaleString("en-IN") : "0"}
                    </span>
                    <span className="text-[7px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">Total Leads</span>
                  </div>
                </div>
                {/* Custom Pie Legends matching list style */}
                <div className="w-[55%] flex flex-col justify-center space-y-1.5">
                  {leadSourcesData.map((source: any, index: number) => (
                    <div key={source.name} className="flex items-center justify-between">
                      <div className="flex items-center gap-1 min-w-0">
                        <div className="h-1.5 w-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: PIE_COLORS[index] }} />
                        <span className="text-[9px] font-bold text-slate-600 truncate">{source.name}</span>
                      </div>
                      <span className="text-[9px] font-bold text-slate-400 ml-1 flex-shrink-0">
                        {source.value.toLocaleString()} ({source.percentage}%)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
