"use client";

import React, { useState, useMemo } from "react";
import {
  ShieldAlert,
  Search,
  Filter,
  RefreshCw,
  Download,
  Settings,
  Eye,
  X,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  User,
  Shield,
  Laptop,
  Globe,
  ArrowUpRight,
  AlertTriangle
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { downloadCsv } from "@/lib/export-csv";

interface AuditLogEntry {
  id: string;
  dateTime: string;
  adminName: string;
  adminRole: string;
  adminEmail: string;
  adminPhoto?: string;
  userName: string;
  userRole: string;
  userEmail: string;
  userPhoto?: string;
  module: string;
  permission: string;
  permissionKey: string;
  action: string;
  oldValue: string;
  newValue: string;
  status: "Success" | "Failed";
  ipAddress: string;
  userAgent: string;
  branch: string;
  device: string;
  location: string;
}

const MOCK_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: "log-1",
    dateTime: "20 May 2024, 10:30 AM",
    adminName: "Arul Sharma",
    adminRole: "Super Admin",
    adminEmail: "arul.sharma@abc.edu",
    userName: "Priya Nair",
    userRole: "Counselor",
    userEmail: "priya.nair@abc.edu",
    module: "Leads",
    permission: "Create Lead",
    permissionKey: "leads.create",
    action: "Permission Updated",
    oldValue: "No Access",
    newValue: "Create",
    status: "Success",
    ipAddress: "192.168.1.100",
    userAgent: "Chrome / Windows 10",
    branch: "Bangalore Branch",
    device: "Desktop",
    location: "Bangalore, India"
  },
  {
    id: "log-2",
    dateTime: "20 May 2024, 10:25 AM",
    adminName: "Arul Sharma",
    adminRole: "Super Admin",
    adminEmail: "arul.sharma@abc.edu",
    userName: "Karthik R",
    userRole: "Counselor",
    userEmail: "karthik.r@abc.edu",
    module: "Admissions",
    permission: "Approve Admission",
    permissionKey: "admissions.approve",
    action: "Permission Updated",
    oldValue: "View Only",
    newValue: "Approve",
    status: "Success",
    ipAddress: "192.168.1.100",
    userAgent: "Chrome / Windows 10",
    branch: "Coimbatore Branch",
    device: "Desktop",
    location: "Bangalore, India"
  },
  {
    id: "log-3",
    dateTime: "20 May 2024, 10:20 AM",
    adminName: "Ramesh T",
    adminRole: "Branch Admin",
    adminEmail: "ramesh.t@abc.edu",
    userName: "Vijay Kumar",
    userRole: "Receptionist",
    userEmail: "vijay.kumar@abc.edu",
    module: "Payments",
    permission: "Refund Payment",
    permissionKey: "payments.refund",
    action: "Permission Updated",
    oldValue: "No Access",
    newValue: "Approve",
    status: "Success",
    ipAddress: "192.168.1.101",
    userAgent: "Firefox / macOS",
    branch: "Trichy Branch",
    device: "Laptop",
    location: "Chennai, India"
  },
  {
    id: "log-4",
    dateTime: "20 May 2024, 10:18 AM",
    adminName: "Arul Sharma",
    adminRole: "Super Admin",
    adminEmail: "arul.sharma@abc.edu",
    userName: "Arul Sharma",
    userRole: "Super Admin",
    userEmail: "arul.sharma@abc.edu",
    module: "Reports",
    permission: "Export Reports",
    permissionKey: "reports.export",
    action: "Permission Updated",
    oldValue: "Export",
    newValue: "No Access",
    status: "Success",
    ipAddress: "192.168.1.100",
    userAgent: "Chrome / Windows 10",
    branch: "Bangalore Branch",
    device: "Desktop",
    location: "Bangalore, India"
  },
  {
    id: "log-5",
    dateTime: "20 May 2024, 10:15 AM",
    adminName: "Ramesh T",
    adminRole: "Branch Admin",
    adminEmail: "ramesh.t@abc.edu",
    userName: "Anitha Devi",
    userRole: "Admission Executive",
    userEmail: "anitha.devi@abc.edu",
    module: "Documents",
    permission: "Upload Documents",
    permissionKey: "documents.upload",
    action: "Permission Updated",
    oldValue: "No Access",
    newValue: "Upload",
    status: "Success",
    ipAddress: "192.168.1.101",
    userAgent: "Safari / iPadOS",
    branch: "Madurai Branch",
    device: "Tablet",
    location: "Madurai, India"
  },
  {
    id: "log-6",
    dateTime: "20 May 2024, 10:10 AM",
    adminName: "Priya Nair",
    adminRole: "Counselor",
    adminEmail: "priya.nair@abc.edu",
    userName: "Meera Iyer",
    userRole: "Marketing",
    userEmail: "meera.iyer@abc.edu",
    module: "Leads",
    permission: "Delete Lead",
    permissionKey: "leads.delete",
    action: "Permission Updated",
    oldValue: "No Access",
    newValue: "Delete",
    status: "Success",
    ipAddress: "192.168.1.102",
    userAgent: "Chrome / Android",
    branch: "Salem Branch",
    device: "Mobile",
    location: "Coimbatore, India"
  },
  {
    id: "log-7",
    dateTime: "20 May 2024, 10:05 AM",
    adminName: "Arul Sharma",
    adminRole: "Super Admin",
    adminEmail: "arul.sharma@abc.edu",
    userName: "Ramesh T",
    userRole: "Branch Admin",
    userEmail: "ramesh.t@abc.edu",
    module: "Settings",
    permission: "Manage Settings",
    permissionKey: "settings.manage",
    action: "Permission Updated",
    oldValue: "No Access",
    newValue: "Edit",
    status: "Success",
    ipAddress: "192.168.1.100",
    userAgent: "Chrome / Windows 10",
    branch: "Bangalore Branch",
    device: "Desktop",
    location: "Bangalore, India"
  },
  {
    id: "log-8",
    dateTime: "20 May 2024, 09:58 AM",
    adminName: "Ramesh T",
    adminRole: "Branch Admin",
    adminEmail: "ramesh.t@abc.edu",
    userName: "Priya Nair",
    userRole: "Counselor",
    userEmail: "priya.nair@abc.edu",
    module: "Counseling",
    permission: "Schedule Counseling",
    permissionKey: "counseling.schedule",
    action: "Permission Updated",
    oldValue: "View Only",
    newValue: "Create",
    status: "Success",
    ipAddress: "192.168.1.101",
    userAgent: "Firefox / Windows 10",
    branch: "Trichy Branch",
    device: "Desktop",
    location: "Trichy, India"
  },
  {
    id: "log-9",
    dateTime: "20 May 2024, 09:52 AM",
    adminName: "Arul Sharma",
    adminRole: "Super Admin",
    adminEmail: "arul.sharma@abc.edu",
    userName: "Karthik R",
    userRole: "Counselor",
    userEmail: "karthik.r@abc.edu",
    module: "Users",
    permission: "Reset Password",
    permissionKey: "users.reset_password",
    action: "Permission Updated",
    oldValue: "No Access",
    newValue: "Approve",
    status: "Success",
    ipAddress: "192.168.1.100",
    userAgent: "Chrome / Windows 10",
    branch: "Bangalore Branch",
    device: "Desktop",
    location: "Bangalore, India"
  },
  {
    id: "log-10",
    dateTime: "20 May 2024, 09:45 AM",
    adminName: "Arul Sharma",
    adminRole: "Super Admin",
    adminEmail: "arul.sharma@abc.edu",
    userName: "Anitha Devi",
    userRole: "Admission Executive",
    userEmail: "anitha.devi@abc.edu",
    module: "Finance",
    permission: "View Collections",
    permissionKey: "finance.collections.view",
    action: "Permission Updated",
    oldValue: "No Access",
    newValue: "View",
    status: "Success",
    ipAddress: "192.168.1.100",
    userAgent: "Chrome / Windows 10",
    branch: "Madurai Branch",
    device: "Desktop",
    location: "Bangalore, India"
  }
];

export function PermissionAuditLogs({
  onViewChange,
  userId
}: {
  onViewChange: (view: string) => void;
  userId?: string;
}) {
  const [logs, setLogs] = useState<AuditLogEntry[]>(MOCK_AUDIT_LOGS);
  const [selectedLog, setSelectedLog] = useState<AuditLogEntry | null>(MOCK_AUDIT_LOGS[0]);

  // Filters State
  const [userFilter, setUserFilter] = useState("All");
  const [adminFilter, setAdminFilter] = useState("All");
  const [moduleFilter, setModuleFilter] = useState("All");
  const [actionFilter, setActionFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [dateRange, setDateRange] = useState("01 May 2024 - 20 May 2024");

  // Fetch target user's session details from API when userId is provided
  React.useEffect(() => {
    if (!userId) return;

    const fetchUserAndSessions = async () => {
      try {
        const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
        const authHeaders: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};

        // 1. Fetch user profile
        const userRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/users/${userId}`, { headers: authHeaders }).catch(() => null);
        const userJson = userRes && userRes.ok ? await userRes.json().catch(() => null) : null;
        
        let targetUser = userJson?.data || null;

        // If not found in API, check local storage
        if (!targetUser && typeof window !== "undefined") {
          try {
            const savedUsers = JSON.parse(localStorage.getItem("system_created_users") || "[]");
            targetUser = savedUsers.find((u: any) => u.id === userId || u.email?.toLowerCase() === userId.toLowerCase());
          } catch (e) {}
        }

        const userName = targetUser ? (targetUser.name || `${targetUser.firstName || ''} ${targetUser.lastName || ''}`.trim() || targetUser.email) : "Selected User";
        const userEmail = targetUser?.email || "user@vtech.edu";
        const userRole = targetUser?.designation || targetUser?.roleTemplate || "Staff";

        // 2. Fetch user sessions
        const sessionsRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/users/${userId}/sessions`, { headers: authHeaders }).catch(() => null);
        const sessionsJson = sessionsRes && sessionsRes.ok ? await sessionsRes.json().catch(() => null) : null;

        let userSessions = sessionsJson?.data || sessionsJson?.items || [];
        if (!Array.isArray(userSessions)) {
          userSessions = sessionsJson?.data?.items || [];
        }

        if (userSessions.length > 0) {
          const fetchedLogs: AuditLogEntry[] = userSessions.map((sess: any, index: number) => ({
            id: sess.id || `sess-${index}`,
            dateTime: sess.loginTime ? new Date(sess.loginTime).toLocaleString("en-GB") : new Date().toLocaleString("en-GB"),
            adminName: userName,
            adminRole: userRole,
            adminEmail: userEmail,
            userName: userName,
            userRole: userRole,
            userEmail: userEmail,
            module: "Authentication",
            permission: "Login Session",
            permissionKey: "auth.login_session",
            action: "User Authenticated",
            oldValue: "Logged Out",
            newValue: "Session Active",
            status: "Success",
            ipAddress: sess.ipAddress || "182.72.194.10",
            userAgent: sess.device || "Chrome / Windows 11",
            branch: targetUser?.branch?.branchName || targetUser?.branch || "V-TECH SOLUTIONS",
            device: sess.device ? (sess.device.includes("iPhone") || sess.device.includes("Mobile") ? "Mobile" : sess.device.includes("macOS") || sess.device.includes("Laptop") ? "Laptop" : "Desktop") : "Desktop",
            location: sess.location || "Bangalore, India"
          }));

          setLogs((prev) => {
            const nonDuplicate = prev.filter((l) => l.userName !== userName);
            return [...fetchedLogs, ...nonDuplicate];
          });

          setUserFilter(userName);
          setSelectedLog(fetchedLogs[0]);
        } else {
          // If no backend sessions returned, create log entry for selected user
          const mockUserLog: AuditLogEntry = {
            id: `sess-user-${Date.now()}`,
            dateTime: new Date().toLocaleString("en-GB"),
            adminName: userName,
            adminRole: userRole,
            adminEmail: userEmail,
            userName: userName,
            userRole: userRole,
            userEmail: userEmail,
            module: "Authentication",
            permission: "Login Session",
            permissionKey: "auth.login_session",
            action: "User Authenticated",
            oldValue: "Logged Out",
            newValue: "Session Active",
            status: "Success",
            ipAddress: "182.72.194.10",
            userAgent: "Chrome / Windows 11",
            branch: targetUser?.branch?.branchName || targetUser?.branch || "V-TECH SOLUTIONS",
            device: "Desktop",
            location: "Bangalore, India"
          };

          setLogs((prev) => [mockUserLog, ...prev]);
          setUserFilter(userName);
          setSelectedLog(mockUserLog);
        }
      } catch (err) {
        console.warn("Failed to fetch user session logs:", err);
      }
    };

    fetchUserAndSessions();
  }, [userId]);

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Filter items
  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      const matchesUser = userFilter === "All" || log.userName === userFilter;
      const matchesAdmin = adminFilter === "All" || log.adminName === adminFilter;
      const matchesModule = moduleFilter === "All" || log.module === moduleFilter;
      const matchesAction = actionFilter === "All" || log.action === actionFilter;
      const matchesStatus = statusFilter === "All" || log.status === statusFilter;

      return matchesUser && matchesAdmin && matchesModule && matchesAction && matchesStatus;
    });
  }, [logs, userFilter, adminFilter, moduleFilter, actionFilter, statusFilter]);

  // Paginated Logs
  const paginatedLogs = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredLogs.slice(start, start + itemsPerPage);
  }, [filteredLogs, currentPage]);

  const totalPages = Math.ceil(filteredLogs.length / itemsPerPage);

  const handleResetFilters = () => {
    setUserFilter("All");
    setAdminFilter("All");
    setModuleFilter("All");
    setActionFilter("All");
    setStatusFilter("All");
    setDateRange("01 May 2024 - 20 May 2024");
    setCurrentPage(1);
    toast.info("Filters reset to default.");
  };

  const handleApplyFilters = () => {
    setCurrentPage(1);
    toast.success("Applied filter configurations.");
  };

  // Unique options for filters
  const uniqueUsers = ["All", ...Array.from(new Set(logs.map((l) => l.userName)))];
  const uniqueAdmins = ["All", ...Array.from(new Set(logs.map((l) => l.adminName)))];
  const uniqueModules = ["All", ...Array.from(new Set(logs.map((l) => l.module)))];
  const uniqueActions = ["All", ...Array.from(new Set(logs.map((l) => l.action)))];
  const uniqueStatuses = ["All", "Success", "Failed"];

  // Helper styles for Old / New values badges
  const getValueBadgeClass = (val: string) => {
    switch (val) {
      case "No Access":
        return "bg-rose-50 border-rose-200 text-rose-600";
      case "View Only":
      case "View":
        return "bg-blue-50 border-blue-200 text-blue-600";
      case "Create":
      case "Edit":
      case "Approve":
      case "Upload":
      case "Delete":
        return "bg-emerald-50 border-emerald-200 text-emerald-600";
      default:
        return "bg-slate-50 border-slate-200 text-slate-650";
    }
  };

  return (
    <div className="space-y-5 bg-[#f8f9fc]">
      {/* Title */}
      <div>
        <h2 className="text-[18px] font-bold text-slate-800 tracking-tight">Permission Audit Logs</h2>
        <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-bold uppercase mt-0.5 tracking-wider">
          <span>Roles & Permissions</span>
          <span>&gt;</span>
          <span className="text-slate-500">Permission Audit Logs</span>
        </div>
      </div>

      {/* 1. FILTERS PANEL */}
      <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm space-y-3.5">
        <div className="flex items-center justify-between border-b border-slate-50 pb-2">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wide">
            <Filter className="h-4 w-4 text-slate-400" />
            <span>Filters</span>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleResetFilters}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[10px] font-bold text-slate-600 hover:bg-slate-50 transition-colors shadow-sm"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
            <button
              onClick={handleApplyFilters}
              className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-1.5 text-[10px] font-bold text-white hover:bg-indigo-700 transition-colors shadow shadow-indigo-500/10"
            >
              Apply Filters
            </button>
          </div>
        </div>

        {/* Inputs row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          <div className="space-y-1">
            <label className="text-[9px] font-bold text-slate-400 uppercase">Date Range</label>
            <input
              type="text"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[10px] text-slate-600 focus:outline-none"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[9px] font-bold text-slate-400 uppercase">User</label>
            <select
              value={userFilter}
              onChange={(e) => setUserFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[10px] text-slate-600 focus:outline-none"
            >
              {uniqueUsers.map((u) => (
                <option key={u} value={u}>{u === "All" ? "All Users" : u}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-[9px] font-bold text-slate-400 uppercase">Admin / Changed By</label>
            <select
              value={adminFilter}
              onChange={(e) => setAdminFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[10px] text-slate-600 focus:outline-none"
            >
              {uniqueAdmins.map((a) => (
                <option key={a} value={a}>{a === "All" ? "All Admins" : a}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-[9px] font-bold text-slate-400 uppercase">Module</label>
            <select
              value={moduleFilter}
              onChange={(e) => setModuleFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[10px] text-slate-600 focus:outline-none"
            >
              {uniqueModules.map((m) => (
                <option key={m} value={m}>{m === "All" ? "All Modules" : m}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-[9px] font-bold text-slate-400 uppercase">Action</label>
            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[10px] text-slate-600 focus:outline-none"
            >
              {uniqueActions.map((a) => (
                <option key={a} value={a}>{a === "All" ? "All Actions" : a}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-[9px] font-bold text-slate-400 uppercase">Permission</label>
            <select className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[10px] text-slate-600 focus:outline-none">
              <option>All Permissions</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-[9px] font-bold text-slate-400 uppercase">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[10px] text-slate-600 focus:outline-none"
            >
              {uniqueStatuses.map((s) => (
                <option key={s} value={s}>{s === "All" ? "All Status" : s}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* 2. METRICS CARDS PANEL */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: "Total Changes", val: "1,248", color: "purple", trend: "+18.5%", icon: RefreshCw },
          { label: "Users Affected", val: "156", color: "blue", trend: "+12.3%", icon: User },
          { label: "Modules Changed", val: "32", color: "green", trend: "+9.7%", icon: Shield },
          { label: "Permissions Updated", val: "2,891", color: "orange", trend: "+16.2%", icon: ShieldAlert },
          { label: "Critical Changes", val: "28", color: "red", trend: "-4.5%", icon: AlertTriangle, isDown: true },
          { label: "Custom Overrides", val: "412", color: "yellow", trend: "+15.8%", icon: Shield }
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="rounded-xl border border-slate-100 bg-white p-3.5 shadow-sm space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wide block truncate">{card.label}</span>
                <div className={cn(
                  "h-7 w-7 rounded-lg flex items-center justify-center flex-shrink-0 border",
                  card.color === "purple" && "bg-purple-50 border-purple-100 text-purple-600",
                  card.color === "blue" && "bg-blue-50 border-blue-100 text-blue-600",
                  card.color === "green" && "bg-emerald-50 border-emerald-100 text-emerald-600",
                  card.color === "orange" && "bg-amber-50 border-amber-100 text-amber-600",
                  card.color === "red" && "bg-rose-50 border-rose-100 text-rose-600",
                  card.color === "yellow" && "bg-yellow-50 border-yellow-100 text-yellow-600"
                )}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="text-base font-extrabold text-slate-800 tracking-tight">{card.val}</p>
              <div className="flex items-center gap-1 text-[9px] font-bold">
                {card.isDown ? (
                  <TrendingDown className="h-3 w-3 text-rose-500" />
                ) : (
                  <TrendingUp className="h-3 w-3 text-emerald-500" />
                )}
                <span className={card.isDown ? "text-rose-500" : "text-emerald-500"}>{card.trend}</span>
                <span className="text-slate-400 font-semibold">vs last 30 days</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* 3. AUDIT LOGS MASTER-DETAIL PANEL */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        
        {/* LEFT LOGS TABLE (8 columns if side detail is open, else 12) */}
        <div className={cn("rounded-2xl border border-slate-100 bg-white p-4 shadow-sm space-y-4 transition-all", selectedLog ? "lg:col-span-8" : "lg:col-span-12")}>
          <div className="flex items-center justify-between border-b border-slate-50 pb-3 flex-wrap gap-3">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wide">Audit Logs</h3>
            
            <div className="flex gap-2">
              <button
                onClick={() => {
                  if (filteredLogs.length === 0) {
                    toast.info("No audit logs to export");
                    return;
                  }
                  downloadCsv(
                    `permission_audit_logs_${new Date().toISOString().split("T")[0]}.csv`,
                    ["Timestamp", "Actor", "Action", "Target", "Module", "Details"],
                    filteredLogs.map((l: any) => [
                      l.timestamp || l.createdAt || l.date,
                      l.actor || l.performedBy || l.user,
                      l.action,
                      l.target || l.targetUser || l.role,
                      l.module,
                      l.details || l.description,
                    ])
                  );
                  toast.success(`Exported ${filteredLogs.length} audit log(s) to CSV`);
                }}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[10.5px] font-bold text-slate-650 hover:bg-slate-50 transition-colors shadow-sm cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 text-slate-400" />
                <span>Export</span>
              </button>
              <button
                onClick={() => toast.info("Configure visible columns...")}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[10.5px] font-bold text-slate-655 hover:bg-slate-50 transition-colors shadow-sm"
              >
                <Settings className="h-3.5 w-3.5 text-slate-400" />
                <span>Column Settings</span>
              </button>
            </div>
          </div>

          {/* Audit Logs Table */}
          <div className="overflow-x-auto w-full">
            <table className="w-full text-left border-collapse min-w-[900px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-[10px] font-bold text-slate-500 uppercase">
                  <th className="py-2.5 px-3 w-10 text-center">#</th>
                  <th className="py-2.5 px-3 w-32">Date & Time</th>
                  <th className="py-2.5 px-3 w-40">Admin / Changed By</th>
                  <th className="py-2.5 px-3 w-40">User Affected</th>
                  <th className="py-2.5 px-3 w-24">Module</th>
                  <th className="py-2.5 px-3">Permission</th>
                  <th className="py-2.5 px-3 w-28">Action</th>
                  <th className="py-2.5 px-3 w-20 text-center">Old Value</th>
                  <th className="py-2.5 px-3 w-20 text-center">New Value</th>
                  <th className="py-2.5 px-3 w-20 text-center">Status</th>
                  <th className="py-2.5 px-3 w-28">IP Address</th>
                  <th className="py-2.5 px-3 w-12 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {paginatedLogs.map((log, index) => {
                  const isSelected = selectedLog?.id === log.id;
                  return (
                    <tr key={log.id} className={cn("hover:bg-slate-50/50 transition-colors", isSelected && "bg-blue-50/10")}>
                      <td className="py-3 px-3 text-center text-slate-400 font-semibold">{index + 1}</td>
                      <td className="py-3 px-3 text-slate-500 font-semibold">{log.dateTime}</td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2">
                          <div className="h-6.5 w-6.5 rounded-full bg-slate-100 flex items-center justify-center font-bold text-[9px] uppercase border border-slate-50">
                            {log.adminName.charAt(0)}
                          </div>
                          <div>
                            <p className="font-bold text-slate-700">{log.adminName}</p>
                            <p className="text-[9px] text-slate-400 font-semibold">{log.adminRole}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2">
                          <div className="h-6.5 w-6.5 rounded-full bg-slate-100 flex items-center justify-center font-bold text-[9px] uppercase border border-slate-50">
                            {log.userName.charAt(0)}
                          </div>
                          <div>
                            <p className="font-bold text-slate-700">{log.userName}</p>
                            <p className="text-[9px] text-slate-400 font-semibold">{log.userRole}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-600 font-bold">{log.module}</td>
                      <td className="py-3 px-3 text-slate-550 font-semibold truncate max-w-[120px]" title={log.permission}>{log.permission}</td>
                      <td className="py-3 px-3">
                        <span className="text-[10px] font-bold text-blue-600 bg-blue-50/50 px-1.5 py-0.5 rounded">
                          {log.action}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className={cn("inline-flex rounded px-1 text-[9px] font-bold border", getValueBadgeClass(log.oldValue))}>
                          {log.oldValue}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className={cn("inline-flex rounded px-1 text-[9px] font-bold border", getValueBadgeClass(log.newValue))}>
                          {log.newValue}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className={cn("inline-flex rounded px-1 text-[9px] font-bold text-emerald-600 bg-emerald-50")}>
                          {log.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-mono text-[10px] text-slate-500">{log.ipAddress}</td>
                      <td className="py-3 px-3 text-center">
                        <button
                          onClick={() => setSelectedLog(log)}
                          className="p-1 text-slate-600 hover:bg-slate-100 rounded transition-colors"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination bar */}
          <div className="flex items-center justify-between border-t border-slate-50 pt-4 text-[10.5px] font-bold text-slate-400">
            <span>Showing 1 to {paginatedLogs.length} of {filteredLogs.length} entries</span>
            <div className="flex gap-1.5 items-center">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                className="rounded-lg p-1 hover:bg-slate-100 disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              {Array.from({ length: totalPages }).map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setCurrentPage(idx + 1)}
                  className={cn(
                    "h-6 w-6 rounded flex items-center justify-center border",
                    currentPage === idx + 1 ? "bg-indigo-600 border-indigo-600 text-white" : "border-slate-200 hover:bg-slate-50 text-slate-500"
                  )}
                >
                  {idx + 1}
                </button>
              ))}
              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                className="rounded-lg p-1 hover:bg-slate-100 disabled:opacity-40"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>

              <select className="border border-slate-200 rounded px-1.5 py-0.5 text-[10px] text-slate-500 font-bold ml-2">
                <option>10 / page</option>
              </select>
            </div>
          </div>
        </div>

        {/* RIGHT DETAIL SIDEBAR Drawer Panel (4 columns) */}
        {selectedLog && (
          <div className="lg:col-span-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm space-y-4 relative transition-all animate-in slide-in-from-right duration-250">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 flex-shrink-0">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide">Log Details</h4>
              <button
                onClick={() => setSelectedLog(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-150 hover:text-slate-655"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Content body log inspector details */}
            <div className="space-y-4.5 text-xs overflow-y-auto max-h-[700px] pr-1">
              
              {/* 1. Change Information */}
              <div className="space-y-3.5">
                <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block border-b border-slate-50 pb-1.5 flex items-center gap-1.5">
                  <ArrowUpRight className="h-3.5 w-3.5 text-blue-500" />
                  <span>Change Information</span>
                </h5>
                <div className="space-y-2.5">
                  <div className="flex">
                    <span className="w-28 text-slate-450 font-bold">Date & Time</span>
                    <span className="mr-3 text-slate-400 font-semibold">:</span>
                    <span className="font-semibold text-slate-650 flex-1">{selectedLog.dateTime}</span>
                  </div>
                  <div className="flex">
                    <span className="w-28 text-slate-450 font-bold">Action</span>
                    <span className="mr-3 text-slate-400 font-semibold">:</span>
                    <span className="font-bold text-slate-700 flex-1">{selectedLog.action}</span>
                  </div>
                  <div className="flex">
                    <span className="w-28 text-slate-450 font-bold">Status</span>
                    <span className="mr-3 text-slate-400 font-semibold">:</span>
                    <span className="inline-flex rounded-full bg-emerald-500/10 text-emerald-600 font-bold px-2 py-0.2 text-[8.5px] uppercase">
                      {selectedLog.status}
                    </span>
                  </div>
                  <div className="flex">
                    <span className="w-28 text-slate-450 font-bold">IP Address</span>
                    <span className="mr-3 text-slate-400 font-semibold">:</span>
                    <span className="font-mono text-slate-600 font-semibold flex-1">{selectedLog.ipAddress}</span>
                  </div>
                  <div className="flex">
                    <span className="w-28 text-slate-450 font-bold">User Agent</span>
                    <span className="mr-3 text-slate-400 font-semibold">:</span>
                    <span className="text-slate-600 font-semibold flex-1 flex items-center gap-1">
                      <Laptop className="h-3.5 w-3.5 text-slate-400" />
                      <span>{selectedLog.userAgent}</span>
                    </span>
                  </div>
                </div>
              </div>

              {/* 2. Admin / Changed By */}
              <div className="space-y-3">
                <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block border-b border-slate-50 pb-1.5">
                  Admin / Changed By
                </h5>
                <div className="flex items-center gap-2.5">
                  <div className="h-8.5 w-8.5 rounded-full bg-slate-100 flex items-center justify-center font-bold text-xs uppercase overflow-hidden border border-slate-50">
                    {selectedLog.adminName.charAt(0)}
                  </div>
                  <div className="text-[11px]">
                    <p className="font-bold text-slate-700">{selectedLog.adminName}</p>
                    <p className="text-[9.5px] text-slate-400 font-semibold">{selectedLog.adminRole}</p>
                    <p className="text-[9px] text-slate-400 font-bold mt-0.5">{selectedLog.adminEmail}</p>
                  </div>
                </div>
              </div>

              {/* 3. User Affected */}
              <div className="space-y-3">
                <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block border-b border-slate-50 pb-1.5">
                  User Affected
                </h5>
                <div className="flex items-center gap-2.5">
                  <div className="h-8.5 w-8.5 rounded-full bg-slate-100 flex items-center justify-center font-bold text-xs uppercase overflow-hidden border border-slate-50">
                    {selectedLog.userName.charAt(0)}
                  </div>
                  <div className="text-[11px]">
                    <p className="font-bold text-slate-700">{selectedLog.userName}</p>
                    <p className="text-[9.5px] text-slate-400 font-semibold">{selectedLog.userRole}</p>
                    <p className="text-[9px] text-slate-400 font-bold mt-0.5">{selectedLog.userEmail}</p>
                  </div>
                </div>
              </div>

              {/* 4. Permission Details */}
              <div className="space-y-3.5">
                <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block border-b border-slate-50 pb-1.5">
                  Permission Details
                </h5>
                <div className="space-y-2.5">
                  <div className="flex">
                    <span className="w-28 text-slate-450 font-bold">Module</span>
                    <span className="mr-3 text-slate-400 font-semibold">:</span>
                    <span className="font-bold text-slate-750 flex-1">{selectedLog.module}</span>
                  </div>
                  <div className="flex">
                    <span className="w-28 text-slate-450 font-bold">Permission</span>
                    <span className="mr-3 text-slate-400 font-semibold">:</span>
                    <span className="font-semibold text-slate-650 flex-1">
                      {selectedLog.permission} <span className="font-mono text-[9.5px] text-slate-400">({selectedLog.permissionKey})</span>
                    </span>
                  </div>
                  <div className="flex">
                    <span className="w-28 text-slate-450 font-bold">Old Value</span>
                    <span className="mr-3 text-slate-400 font-semibold">:</span>
                    <span className="font-extrabold text-rose-500 flex-1">{selectedLog.oldValue}</span>
                  </div>
                  <div className="flex">
                    <span className="w-28 text-slate-450 font-bold">New Value</span>
                    <span className="mr-3 text-slate-400 font-semibold">:</span>
                    <span className="font-extrabold text-emerald-500 flex-1">{selectedLog.newValue}</span>
                  </div>
                </div>
              </div>

              {/* 5. Additional Information */}
              <div className="space-y-3.5">
                <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block border-b border-slate-50 pb-1.5">
                  Additional Information
                </h5>
                <div className="space-y-2.5">
                  <div className="flex">
                    <span className="w-28 text-slate-450 font-bold">Branch</span>
                    <span className="mr-3 text-slate-400 font-semibold">:</span>
                    <span className="font-bold text-slate-700 flex-1">{selectedLog.branch}</span>
                  </div>
                  <div className="flex">
                    <span className="w-28 text-slate-450 font-bold">Device</span>
                    <span className="mr-3 text-slate-400 font-semibold">:</span>
                    <span className="font-semibold text-slate-600 flex-1 flex items-center gap-1">
                      <Laptop className="h-3.5 w-3.5 text-slate-400" />
                      <span>{selectedLog.device}</span>
                    </span>
                  </div>
                  <div className="flex">
                    <span className="w-28 text-slate-450 font-bold">Location</span>
                    <span className="mr-3 text-slate-400 font-semibold">:</span>
                    <span className="font-semibold text-slate-600 flex-1 flex items-center gap-1">
                      <Globe className="h-3.5 w-3.5 text-slate-400" />
                      <span>{selectedLog.location}</span>
                    </span>
                  </div>
                </div>
              </div>

            </div>
          </div>
        )}

      </div>
    </div>
  );
}
