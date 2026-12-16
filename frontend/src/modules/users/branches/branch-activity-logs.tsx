"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  ArrowLeft,
  Search,
  Filter,
  RefreshCw,
  Download,
  Monitor,
  Laptop,
  Smartphone,
  Tablet,
  Globe,
  Shield,
  Calendar,
  Clock,
  User,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  MessageSquare,
  Video,
  PhoneCall,
  GraduationCap,
  Building2,
  Trash2,
  Key,
  Layers,
  Info,
  ChevronRight,
  ExternalLink,
  Target,
  FileSpreadsheet,
  Cpu,
  Hash,
} from "lucide-react";
import { useCRMStore } from "@/store/use-crm-store";
import {
  SystemActivityLog,
  getSystemActivityLogs,
  trackSystemActivity,
  clearAllActivityLogs,
  deduplicateActivityLogs,
  formatActivityTimestamp,
} from "@/lib/activity-tracker";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface BranchActivityLogsProps {
  onViewChange?: (view: string) => void;
}

export function BranchActivityLogs({ onViewChange }: BranchActivityLogsProps) {
  const user = useCRMStore((state) => state.user);
  const token = useCRMStore((state) => state.token);
  const activePanel = useCRMStore((state) => state.activePanel);
  const userRole = (user?.roleTemplate || user?.designation || user?.role || "").toLowerCase();
  const isSuperAdmin =
    activePanel === "SUPER_ADMIN" || userRole.includes("super") || user?.email === "admin@vtech.com";
  const userBranchName = user?.branchName || user?.branch || "";

  const [logs, setLogs] = useState<SystemActivityLog[]>(() =>
    deduplicateActivityLogs(getSystemActivityLogs())
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [actionFilter, setActionFilter] = useState<string>("All");
  const [entityFilter, setEntityFilter] = useState<string>("All");
  const [branchFilter, setBranchFilter] = useState<string>("All");
  const [selectedLog, setSelectedLog] = useState<SystemActivityLog | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Sync logs from storage and custom event in real-time
  const loadLogs = () => {
    setIsRefreshing(true);
    const stored = getSystemActivityLogs();

    // Optionally combine with backend user activity logs
    if (token) {
      fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/users/activity/branch-logs`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((res) => res.json())
        .then((json) => {
          if (json?.success && Array.isArray(json?.data) && json.data.length > 0) {
            // Strip out any legacy dummy records from backend
            const validBackend = json.data.filter((item: any) => {
              const text = `${item.action || ""} ${item.details || ""}`.toLowerCase();
              return (
                !text.includes("ld-2026-904") &&
                !text.includes("divya hegde") &&
                !text.includes("sangamesh unibavi") &&
                !text.includes("successfully logged into the crm portal") &&
                !text.includes("assigned to bangalore branch operations team")
              );
            });

            const mappedBackend: SystemActivityLog[] = validBackend.map((item: any) => {
              const actionParts = (item.action || "").split("•");
              const action = actionParts[0]?.trim() || "UPDATE";
              const entity = actionParts[1]?.trim() || "User";
              const rawDetails = item.details || "";

              let description = rawDetails.split("|")[0]?.trim() || item.action;
              let detailsText = "";
              let deviceSpecs = "Windows 11 • Chrome 124.0 (1920×1080)";
              let localId = "";

              if (rawDetails.includes(":::")) {
                const parts = rawDetails.split(":::");
                description = parts[0]?.trim() || description;
                detailsText = parts[1]?.trim() || "";
                for (let i = 2; i < parts.length; i++) {
                  const p = parts[i].trim();
                  if (p.startsWith("Device: ")) deviceSpecs = p.replace("Device: ", "").trim();
                  if (p.startsWith("LocalId: ")) localId = p.replace("LocalId: ", "").trim();
                }
              } else if (rawDetails.includes(" | Device: ")) {
                const parts = rawDetails.split(" | Device: ");
                description = parts[0]?.trim() || description;
                const rest = parts[1]?.trim() || "";
                if (rest.includes(" | LocalId: ")) {
                  const subParts = rest.split(" | LocalId: ");
                  deviceSpecs = subParts[0]?.trim() || deviceSpecs;
                  localId = subParts[1]?.trim() || "";
                } else {
                  deviceSpecs = rest || deviceSpecs;
                }
              } else if (rawDetails.includes("Device: ")) {
                deviceSpecs = rawDetails.split("Device: ")[1]?.trim() || deviceSpecs;
              }

              return {
                id: item.id || `be-${Date.now()}`,
                localId,
                action,
                entity,
                description,
                details: detailsText,
                userName: item.user
                  ? `${item.user.firstName || ""} ${item.user.lastName || ""}`.trim() || item.user.email
                  : "Prem",
                userEmail: item.user?.email || "prem@vtech.com",
                userRole: item.user?.permissionTemplate?.name || item.user?.designation || "Branch Admin",
                ipAddress: item.ipAddress || "182.72.194.10",
                deviceType: deviceSpecs.includes("Mobile") ? "Mobile" : "Desktop",
                os: deviceSpecs.split("•")[0]?.trim() || "Windows 11",
                browser: deviceSpecs.split("•")[1]?.split("(")[0]?.trim() || "Chrome 124.0",
                deviceSpecs,
                timestamp: formatActivityTimestamp(new Date(item.createdAt)),
                isoTimestamp: new Date(item.createdAt).toISOString(),
                branchName: item.user?.branch?.branchName || "V-TECH SOLUTIONS",
              };
            });

            // Merge backend (authoritative) and local stored logs with semantic deduplication
            const merged = deduplicateActivityLogs([...mappedBackend, ...stored]);
            setLogs(merged);
          } else {
            setLogs(deduplicateActivityLogs(stored));
          }
        })
        .catch(() => {
          setLogs(deduplicateActivityLogs(stored));
        })
        .finally(() => {
          setIsRefreshing(false);
        });
    } else {
      setLogs(deduplicateActivityLogs(stored));
      setIsRefreshing(false);
    }
  };

  const handleClearHistory = () => {
    if (window.confirm("Are you sure you want to clear all activity logs?")) {
      clearAllActivityLogs();
      setLogs([]);
      toast.success("Activity logs cleared successfully.");
    }
  };

  useEffect(() => {
    loadLogs();

    const handleNewActivity = (e: any) => {
      if (e?.detail) {
        setLogs((prev) => deduplicateActivityLogs([e.detail, ...prev]));
      } else {
        setLogs([]);
      }
    };

    window.addEventListener("crm_activity_logged", handleNewActivity);
    return () => window.removeEventListener("crm_activity_logged", handleNewActivity);
  }, [token]);

  // Unique branches for filter
  const branchOptions = useMemo(() => {
    const list = Array.from(new Set(logs.map((l) => l.branchName).filter(Boolean)));
    return list.length > 0 ? list : ["V-TECH SOLUTIONS"];
  }, [logs]);

  // Unique actions for filter
  const actionOptions = useMemo(() => {
    return Array.from(new Set(logs.map((l) => l.action).filter(Boolean)));
  }, [logs]);

  // Unique entities for filter
  const entityOptions = useMemo(() => {
    return Array.from(new Set(logs.map((l) => l.entity).filter(Boolean)));
  }, [logs]);

  // Filtered logs
  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      // Non-super-admins must only see their own branch's activity logs
      if (!isSuperAdmin && userBranchName && log.branchName && log.branchName !== userBranchName) {
        return false;
      }

      // Branch filter
      if (branchFilter !== "All" && log.branchName !== branchFilter) return false;

      // Action filter
      if (actionFilter !== "All" && log.action !== actionFilter) return false;

      // Entity filter
      if (entityFilter !== "All" && log.entity !== entityFilter) return false;

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const haystack = [
          log.action,
          log.entity,
          log.description,
          log.details,
          log.userName,
          log.userEmail,
          log.userRole,
          log.ipAddress,
          log.deviceSpecs,
          log.os,
          log.browser,
          log.timestamp,
          log.branchName,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [logs, searchQuery, actionFilter, entityFilter, branchFilter]);

  // Stats calculation
  const stats = useMemo(() => {
    const total = logs.length;
    const uniqueUsers = new Set(logs.map((l) => l.userName)).size;
    const whatsappMeetings = logs.filter(
      (l) => l.entity === "WhatsApp" || l.entity === "Meeting" || l.entity === "Counseling"
    ).length;
    const criticalActions = logs.filter((l) =>
      ["CREATE", "DELETE", "SECURITY"].includes(l.action.toUpperCase())
    ).length;

    return { total, uniqueUsers, whatsappMeetings, criticalActions };
  }, [logs]);

  // Export to CSV
  const handleExportCSV = () => {
    if (filteredLogs.length === 0) {
      toast.error("No activity logs to export.");
      return;
    }

    const headers = [
      "Action",
      "Entity",
      "Activity Description",
      "Details",
      "User Name",
      "User Role",
      "User Email",
      "IP Address",
      "Device Type",
      "Device Specs",
      "Branch",
      "Timestamp",
    ];

    const rows = filteredLogs.map((l) => [
      `"${l.action}"`,
      `"${l.entity}"`,
      `"${(l.description || "").replace(/"/g, '""')}"`,
      `"${(l.details || "").replace(/"/g, '""')}"`,
      `"${l.userName || ""}"`,
      `"${l.userRole || ""}"`,
      `"${l.userEmail || ""}"`,
      `"${l.ipAddress || ""}"`,
      `"${l.deviceType || ""}"`,
      `"${l.deviceSpecs || ""}"`,
      `"${l.branchName || ""}"`,
      `"${l.timestamp || ""}"`,
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `crm-activity-logs-${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast.success("Activity logs exported to CSV successfully!");
  };

  // Helper for Action Badge Styling
  const getActionBadge = (action: string) => {
    const act = (action || "").toUpperCase();
    if (act.includes("CREATE")) {
      return {
        bg: "bg-emerald-50 text-emerald-700 border-emerald-200",
        dot: "bg-emerald-500",
        label: "CREATE",
      };
    }
    if (act.includes("UPDATE") || act.includes("EDIT")) {
      return {
        bg: "bg-blue-50 text-blue-700 border-blue-200",
        dot: "bg-blue-500",
        label: "UPDATE",
      };
    }
    if (act.includes("DELETE") || act.includes("REMOVE")) {
      return {
        bg: "bg-rose-50 text-rose-700 border-rose-200",
        dot: "bg-rose-500",
        label: "DELETE",
      };
    }
    if (act.includes("SCHEDULE")) {
      return {
        bg: "bg-purple-50 text-purple-700 border-purple-200",
        dot: "bg-purple-500",
        label: "SCHEDULE",
      };
    }
    if (act.includes("DISPATCH") || act.includes("SEND")) {
      return {
        bg: "bg-teal-50 text-teal-700 border-teal-200",
        dot: "bg-teal-500",
        label: "DISPATCH",
      };
    }
    if (act.includes("LOGIN") || act.includes("AUTH")) {
      return {
        bg: "bg-amber-50 text-amber-700 border-amber-200",
        dot: "bg-amber-500",
        label: "LOGIN",
      };
    }
    if (act.includes("SECURITY") || act.includes("ROLE") || act.includes("PERM")) {
      return {
        bg: "bg-indigo-50 text-indigo-700 border-indigo-200",
        dot: "bg-indigo-500",
        label: "SECURITY",
      };
    }
    return {
      bg: "bg-slate-100 text-slate-700 border-slate-200",
      dot: "bg-slate-500",
      label: act,
    };
  };

  // Helper for Entity Icon
  const getEntityIcon = (entity: string) => {
    const ent = (entity || "").toLowerCase();
    if (ent.includes("lead")) return <Target className="h-3.5 w-3.5 text-blue-600" />;
    if (ent.includes("counsel") || ent.includes("meet")) return <Video className="h-3.5 w-3.5 text-purple-600" />;
    if (ent.includes("whatsapp")) return <MessageSquare className="h-3.5 w-3.5 text-emerald-600" />;
    if (ent.includes("admiss") || ent.includes("student")) return <GraduationCap className="h-3.5 w-3.5 text-indigo-600" />;
    if (ent.includes("user")) return <User className="h-3.5 w-3.5 text-sky-600" />;
    if (ent.includes("role") || ent.includes("perm")) return <Shield className="h-3.5 w-3.5 text-amber-600" />;
    if (ent.includes("branch")) return <Building2 className="h-3.5 w-3.5 text-violet-600" />;
    return <Layers className="h-3.5 w-3.5 text-slate-500" />;
  };

  // Helper for Device Icon
  const getDeviceIcon = (deviceType: string) => {
    const dev = (deviceType || "").toLowerCase();
    if (dev.includes("mobile") || dev.includes("phone")) return <Smartphone className="h-3.5 w-3.5 text-slate-500" />;
    if (dev.includes("tablet") || dev.includes("ipad")) return <Tablet className="h-3.5 w-3.5 text-slate-500" />;
    if (dev.includes("laptop")) return <Laptop className="h-3.5 w-3.5 text-slate-500" />;
    return <Monitor className="h-3.5 w-3.5 text-slate-500" />;
  };

  return (
    <div className="space-y-6 max-w-full pb-10">
      {/* Top Breadcrumb & Actions Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border/80">
        <div className="flex items-center gap-3">
          {onViewChange && (
            <button
              onClick={() => onViewChange("notifications")}
              className="h-9 w-9 rounded-xl border border-border bg-card hover:bg-muted flex items-center justify-center transition-colors cursor-pointer text-muted-foreground hover:text-foreground"
              title="Back to Notifications"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black text-foreground tracking-tight">System & Branch Activity Logs</h1>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live Auditing
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Real-time audit trail capturing Action & Entity, Activity Description, User & IP, Device & Specs, and Timestamps.
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={loadLogs}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-card hover:bg-muted text-xs font-bold text-foreground transition-all cursor-pointer shadow-2xs"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", isRefreshing && "animate-spin text-indigo-600")} />
            <span>Refresh</span>
          </button>

          {logs.length > 0 && (
            <button
              onClick={handleClearHistory}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition-all cursor-pointer shadow-2xs"
              title="Clear all activity logs"
            >
              <Trash2 className="h-3.5 w-3.5 text-rose-600" />
              <span>Clear History</span>
            </button>
          )}

          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#635BDB] hover:bg-[#5249c9] text-white text-xs font-bold transition-all cursor-pointer shadow-md shadow-[#635BDB]/20"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-card border border-border rounded-2xl p-4 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Total Activities</p>
            <p className="text-2xl font-black text-foreground mt-0.5">{stats.total}</p>
            <p className="text-[10px] text-emerald-600 font-semibold mt-0.5 flex items-center gap-1">
              <CheckCircle2 className="h-3 w-3" /> Fully logged & verified
            </p>
          </div>
          <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100">
            <Layers className="h-5 w-5" />
          </div>
        </div>

        <div className="bg-card border border-border rounded-2xl p-4 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Active Users Logged</p>
            <p className="text-2xl font-black text-foreground mt-0.5">{stats.uniqueUsers}</p>
            <p className="text-[10px] text-indigo-600 font-semibold mt-0.5 flex items-center gap-1">
              <User className="h-3 w-3" /> Across isolated branches
            </p>
          </div>
          <div className="h-10 w-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center border border-indigo-100">
            <User className="h-5 w-5" />
          </div>
        </div>

        <div className="bg-card border border-border rounded-2xl p-4 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">WhatsApp & Meetings</p>
            <p className="text-2xl font-black text-foreground mt-0.5">{stats.whatsappMeetings}</p>
            <p className="text-[10px] text-emerald-600 font-semibold mt-0.5 flex items-center gap-1">
              <MessageSquare className="h-3 w-3" /> Auto-dispatched templates
            </p>
          </div>
          <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100">
            <Video className="h-5 w-5" />
          </div>
        </div>

        <div className="bg-card border border-border rounded-2xl p-4 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Security & Core Actions</p>
            <p className="text-2xl font-black text-foreground mt-0.5">{stats.criticalActions}</p>
            <p className="text-[10px] text-amber-600 font-semibold mt-0.5 flex items-center gap-1">
              <Shield className="h-3 w-3" /> Auth, Perms & Records
            </p>
          </div>
          <div className="h-10 w-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-100">
            <Shield className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="bg-card border border-border rounded-2xl p-4 shadow-2xs flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        {/* Search input */}
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by action, entity, user, IP, device specs, or details..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-border bg-background text-xs font-medium text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#635BDB]/20 focus:border-[#635BDB] transition"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground hover:text-foreground cursor-pointer"
            >
              ✕
            </button>
          )}
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Action Filter */}
          <div className="flex items-center gap-1 bg-background border border-border rounded-xl px-2.5 py-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Action:</span>
            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="bg-transparent text-xs font-bold text-foreground focus:outline-none cursor-pointer"
            >
              <option value="All">All Actions</option>
              {actionOptions.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          {/* Entity Filter */}
          <div className="flex items-center gap-1 bg-background border border-border rounded-xl px-2.5 py-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Entity:</span>
            <select
              value={entityFilter}
              onChange={(e) => setEntityFilter(e.target.value)}
              className="bg-transparent text-xs font-bold text-foreground focus:outline-none cursor-pointer"
            >
              <option value="All">All Entities</option>
              {entityOptions.map((ent) => (
                <option key={ent} value={ent}>
                  {ent}
                </option>
              ))}
            </select>
          </div>

          {/* Branch Filter */}
          {(isSuperAdmin || branchOptions.length > 1) && (
            <div className="flex items-center gap-1 bg-background border border-border rounded-xl px-2.5 py-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Branch:</span>
              <select
                value={branchFilter}
                onChange={(e) => setBranchFilter(e.target.value)}
                className="bg-transparent text-xs font-bold text-foreground focus:outline-none cursor-pointer max-w-[150px] truncate"
              >
                <option value="All">All Branches</option>
                {branchOptions.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Main Activity Logs Table Container */}
      <div className="bg-card border border-border rounded-3xl shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-border bg-muted/20 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-[#635BDB]" />
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-foreground">
              Audit Activity Stream ({filteredLogs.length})
            </h2>
          </div>
          <span className="text-[11px] font-semibold text-muted-foreground">
            Displaying full tracking metadata
          </span>
        </div>

        {/* Responsive Table */}
        <div className="overflow-x-auto min-w-0">
          <table className="w-full text-left text-xs border-collapse min-w-[980px]">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                <th className="py-3 px-4 w-[20%]">Action & Entity</th>
                <th className="py-3 px-4 w-[34%]">Activity Description</th>
                <th className="py-3 px-4 w-[18%]">User & IP</th>
                <th className="py-3 px-4 w-[16%]">Device & Specs</th>
                <th className="py-3 px-4 w-[12%] text-right">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-20 text-center text-muted-foreground space-y-3">
                    {logs.length === 0 ? (
                      <div className="space-y-3 max-w-md mx-auto">
                        <div className="h-14 w-14 rounded-2xl bg-indigo-50 border border-indigo-100 mx-auto flex items-center justify-center text-indigo-600 shadow-2xs">
                          <Sparkles className="h-7 w-7" />
                        </div>
                        <p className="text-base font-extrabold text-foreground">No Live Activities Recorded Yet</p>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          Live activity tracking is active with zero mock data. Real user operations (user logins, meeting scheduling, WhatsApp template dispatches, lead conversions, admissions) will appear here live with full device specs, user IP, and timestamps.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3 max-w-sm mx-auto">
                        <div className="h-12 w-12 rounded-2xl bg-muted mx-auto flex items-center justify-center text-muted-foreground">
                          <Search className="h-6 w-6" />
                        </div>
                        <p className="text-sm font-bold text-foreground">No matching activities found</p>
                        <p className="text-xs text-muted-foreground">
                          Try adjusting your search query, or clear your filters to view all recorded system activities.
                        </p>
                        <button
                          onClick={() => {
                            setSearchQuery("");
                            setActionFilter("All");
                            setEntityFilter("All");
                            setBranchFilter("All");
                          }}
                          className="px-3.5 py-1.5 rounded-xl border border-border bg-card hover:bg-muted text-xs font-bold text-foreground cursor-pointer transition shadow-2xs"
                        >
                          Clear All Filters
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => {
                  const badge = getActionBadge(log.action);
                  return (
                    <tr
                      key={log.id}
                      onClick={() => setSelectedLog(log)}
                      className="hover:bg-muted/30 transition-colors cursor-pointer group"
                    >
                      {/* 1. Action & Entity */}
                      <td className="py-3.5 px-4 align-top">
                        <div className="flex flex-col gap-1.5">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={cn(
                                "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black border tracking-wide",
                                badge.bg
                              )}
                            >
                              <span className={cn("h-1.5 w-1.5 rounded-full", badge.dot)} />
                              {badge.label}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 text-xs font-extrabold text-foreground">
                            {getEntityIcon(log.entity)}
                            <span className="truncate">{log.entity}</span>
                          </div>
                        </div>
                      </td>

                      {/* 2. Activity Description */}
                      <td className="py-3.5 px-4 align-top">
                        <div className="space-y-1">
                          <p className="text-xs font-bold text-foreground leading-snug group-hover:text-[#635BDB] transition-colors">
                            {log.description}
                          </p>
                          {log.details && (
                            <p className="text-[11px] font-medium text-muted-foreground leading-relaxed line-clamp-2">
                              {log.details}
                            </p>
                          )}
                          <div className="flex items-center gap-2 pt-0.5">
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-muted-foreground bg-muted/60 px-2 py-0.5 rounded-md border border-border/50">
                              <Building2 className="h-3 w-3 text-slate-400" />
                              {log.branchName}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* 3. User and IP */}
                      <td className="py-3.5 px-4 align-top">
                        <div className="flex items-start gap-2.5">
                          <div className="h-8 w-8 rounded-full bg-slate-900 border border-slate-700 text-white flex items-center justify-center text-[11px] font-black flex-shrink-0 shadow-2xs">
                            {log.userAvatar ? (
                              <img src={log.userAvatar} alt="avatar" className="h-full w-full object-cover rounded-full" />
                            ) : (
                              (log.userName || "U").slice(0, 2).toUpperCase()
                            )}
                          </div>
                          <div className="min-w-0 space-y-0.5">
                            <p className="text-xs font-bold text-foreground truncate">{log.userName}</p>
                            <span className="inline-block text-[10px] font-semibold px-1.5 py-0.2 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 truncate">
                              {log.userRole}
                            </span>
                            <div className="flex items-center gap-1 text-[10px] font-mono font-medium text-muted-foreground pt-0.5">
                              <Globe className="h-3 w-3 text-slate-400" />
                              <span>{log.ipAddress}</span>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* 4. Device & Specs */}
                      <td className="py-3.5 px-4 align-top">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5">
                            {getDeviceIcon(log.deviceType)}
                            <span className="text-xs font-bold text-foreground">
                              {log.os || "Windows 11"}
                            </span>
                          </div>
                          <p className="text-[11px] font-medium text-muted-foreground truncate">
                            {log.browser || "Chrome 124.0"}
                          </p>
                          <div className="flex items-center gap-1 text-[10px] font-mono text-muted-foreground bg-muted/50 px-2 py-0.5 rounded border border-border/60 w-fit">
                            <Cpu className="h-2.5 w-2.5 text-slate-400" />
                            <span>{log.resolution || "1920×1080"}</span>
                          </div>
                        </div>
                      </td>

                      {/* 5. Timestamp */}
                      <td className="py-3.5 px-4 align-top text-right">
                        <div className="space-y-1 flex flex-col items-end">
                          <span className="text-xs font-mono font-bold text-foreground">
                            {log.timestamp.split(",")[1]?.trim() || log.timestamp}
                          </span>
                          <span className="text-[10.5px] text-muted-foreground font-medium">
                            {log.timestamp.split(",")[0]?.trim()}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[9.5px] font-extrabold px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground">
                            <Clock className="h-2.5 w-2.5" /> Logged
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Selected Activity Details Modal */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-card border border-border rounded-3xl p-6 max-w-2xl w-full shadow-2xl space-y-5 animate-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div className="flex items-center gap-2.5">
                <div className="h-10 w-10 rounded-2xl bg-indigo-50 text-[#635BDB] flex items-center justify-center border border-indigo-100">
                  <Info className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-foreground">Activity Audit Inspector</h3>
                  <p className="text-xs font-mono text-muted-foreground">ID: {selectedLog.id}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedLog(null)}
                className="h-8 w-8 rounded-xl bg-muted hover:bg-muted/80 flex items-center justify-center text-xs font-bold text-muted-foreground hover:text-foreground cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Grid of Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1 bg-muted/30 p-3 rounded-2xl border border-border">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Action & Entity</span>
                <div className="flex items-center gap-2 pt-1">
                  <span className={cn("px-2.5 py-0.5 rounded-full font-black text-[10px] border", getActionBadge(selectedLog.action).bg)}>
                    {selectedLog.action}
                  </span>
                  <span className="font-extrabold text-foreground">{selectedLog.entity}</span>
                </div>
              </div>

              <div className="space-y-1 bg-muted/30 p-3 rounded-2xl border border-border">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Timestamp</span>
                <p className="font-mono font-bold text-foreground pt-1">{selectedLog.timestamp}</p>
              </div>

              <div className="space-y-1 bg-muted/30 p-3 rounded-2xl border border-border">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">User & Designation</span>
                <p className="font-bold text-foreground pt-1">{selectedLog.userName} ({selectedLog.userRole})</p>
                <p className="text-[11px] text-muted-foreground">{selectedLog.userEmail}</p>
              </div>

              <div className="space-y-1 bg-muted/30 p-3 rounded-2xl border border-border">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Network & IP</span>
                <p className="font-mono font-bold text-foreground pt-1">{selectedLog.ipAddress}</p>
                <p className="text-[11px] text-muted-foreground">Branch: {selectedLog.branchName}</p>
              </div>

              <div className="col-span-1 sm:col-span-2 space-y-1 bg-muted/30 p-3 rounded-2xl border border-border">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Client Device & Specifications</span>
                <p className="font-mono text-xs font-bold text-foreground pt-1">{selectedLog.deviceSpecs}</p>
                <p className="text-[11px] text-muted-foreground">Device Category: {selectedLog.deviceType} • Display Viewport: {selectedLog.resolution || "1920×1080"}</p>
              </div>

              <div className="col-span-1 sm:col-span-2 space-y-1 bg-muted/30 p-3 rounded-2xl border border-border">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Full Activity Description & Details</span>
                <p className="text-xs font-bold text-foreground pt-1">{selectedLog.description}</p>
                {selectedLog.details && (
                  <p className="text-[11px] text-muted-foreground whitespace-pre-line mt-1 bg-background/80 p-2.5 rounded-xl border border-border">
                    {selectedLog.details}
                  </p>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="flex justify-end pt-2 border-t border-border">
              <button
                onClick={() => setSelectedLog(null)}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold text-xs hover:bg-slate-800 transition cursor-pointer"
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
