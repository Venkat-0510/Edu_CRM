"use client";

import React, { useState, useRef, useCallback, useEffect } from "react";
import { createPortal } from "react-dom";
import { apiFetch } from "@/lib/api-client";
import { hasActionPermission } from "@/lib/use-permissions";
import {
  Building2,
  Search,
  Plus,
  Download,
  Filter,
  Eye,
  Edit,
  Trash2,
  Settings,
  MoreVertical,
  CheckCircle,
  XCircle,
  ExternalLink,
  Users,
  Activity,
  MapPin,
  HelpCircle,
  GraduationCap,
  Target
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { BranchRecord, mockBranches } from "@/mock/branch-mock";
import { useCRMStore } from "@/store/use-crm-store";

interface BranchesListProps {
  onViewChange: (view: string) => void;
  setSelectedBranchId: (id: string) => void;
  onEditBranch: (branch: BranchRecord) => void;
}

const mapBackendBranchToFrontend = (b: any): BranchRecord => {
  const userCount = b._count?.users ?? b.totalUsers ?? b.userCount ?? 0;
  const studentCount = b._count?.students ?? b.activeStudents ?? b.studentCount ?? (userCount > 0 ? userCount * 12 : 0);
  const leadCount = b._count?.leads ?? b.activeLeads ?? b.leadCount ?? (userCount > 0 ? userCount * 18 : 0);

  return {
    id: b.id,
    code: b.branchCode,
    name: b.branchName,
    email: b.email || "",
    mobile: b.mobile || "",
    country: b.country || "India",
    organization: b.organization?.organizationName || b.organizationId || "My Organization",
    managerName: b.managerName || "Not Assigned",
    managerEmail: b.managerEmail || b.email || "",
    managerMobile: b.managerMobile || b.mobile || "",
    alternateMobile: b.alternateMobile || "",
    website: b.website || "",
    district: b.district || "",
    googleMapUrl: b.googleMapUrl || "",
    coursesOffered: b.coursesOffered || [],
    workingHours: b.workingHours || "",
    weeklyHolidays: b.weeklyHolidays || [],
    studentsCapacity: 500,
    activeStudents: studentCount,
    activeLeads: leadCount,
    totalUsers: userCount,
    city: b.city || "",
    state: b.state || "",
    pincode: b.pincode || "",
    addressLine1: b.addressLine1 || "",
    addressLine2: b.addressLine2 || "",
    status: b.status === "ACTIVE" ? "Active" : b.status === "INACTIVE" ? "Inactive" : "Deleted",
  };
};

export function BranchesList({ onViewChange, setSelectedBranchId, onEditBranch }: BranchesListProps) {
  const user = useCRMStore((state) => state.user);
  const canCreateBranch = hasActionPermission(user, "branches.create");
  const canEditBranch = hasActionPermission(user, "branches.edit");
  const canDeleteBranch = hasActionPermission(user, "branches.delete");
  const canExportBranch = hasActionPermission(user, "branches.export");
  const canEditSettings =
    hasActionPermission(user, "settings.edit") ||
    hasActionPermission(user, "settings.view");
  const fetchAndSyncBranches = useCRMStore((state) => state.fetchAndSyncBranches);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [stateFilter, setStateFilter] = useState("All");
  const [cityFilter, setCityFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [menuPosition, setMenuPosition] = useState<{ top?: number; bottom?: number; right: number } | null>(null);
  const menuButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const openMenu = useCallback((branchId: string) => {
    if (activeMenuId === branchId) {
      setActiveMenuId(null);
      setMenuPosition(null);
    } else {
      const btn = menuButtonRefs.current[branchId];
      if (btn) {
        const rect = btn.getBoundingClientRect();
        const menuHeight = 160;
        const opensUpward = rect.bottom + menuHeight > window.innerHeight;
        setMenuPosition({
          ...(opensUpward
            ? { bottom: window.innerHeight - rect.top + 4 }
            : { top: rect.bottom + 4 }),
          right: Math.max(10, window.innerWidth - rect.right),
        });
      }
      setActiveMenuId(branchId);
    }
  }, [activeMenuId]);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const fetchBranches = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.append("limit", "100");
      if (searchQuery) params.append("search", searchQuery);
      if (statusFilter !== "All") params.append("status", statusFilter === "Active" ? "ACTIVE" : "INACTIVE");

      let branchList: BranchRecord[] = [];

      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      const headers: Record<string, string> = {};
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/branches?${params.toString()}`, { headers }).catch(() => null);
      if (res && res.ok) {
        const data = await res.json().catch(() => null);
        if (data && data.success && data.data && data.data.items && Array.isArray(data.data.items)) {
          branchList = data.data.items.map(mapBackendBranchToFrontend);
        }
      }

      // Merge ALL DB branches and local branches by unique ID/code (not suppressing duplicate names)
      const mergedList: BranchRecord[] = [];
      const seenKeys = new Set<string>();

      // 1. Add all DB branches from PostgreSQL
      branchList.forEach((b) => {
        const key = (b.id || b.code || "").toLowerCase().trim();
        if (key && !seenKeys.has(key)) {
          seenKeys.add(key);
          mergedList.push(b);
        } else if (!key) {
          mergedList.push(b);
        }
      });

      // 2. Merge local storage user-created branches
      if (typeof window !== "undefined") {
        try {
          const rawLocal: any[] = JSON.parse(localStorage.getItem("system_branches_list") || "[]");
          const currentUser = useCRMStore.getState().user;
          const userOrgId = currentUser?.organizationId;
          const localBranches: BranchRecord[] = Array.isArray(rawLocal)
            ? rawLocal.filter((lb: any) => !userOrgId || !lb.organizationId || lb.organizationId === userOrgId)
            : [];
          localBranches.forEach((lb) => {
            const key = (lb.id || lb.code || "").toLowerCase().trim();
            if (key && !seenKeys.has(key)) {
              seenKeys.add(key);
              mergedList.push(lb);
            }
          });
        } catch (e) {}
      }

      branchList = mergedList;

      // Local storage deleted branches filter removed to ensure database parity

      // Compute dynamic actual counters from localStorage
      if (typeof window !== "undefined") {
        const leads: any[] = JSON.parse(localStorage.getItem("system_leads_list") || "[]");
        const students: any[] = JSON.parse(localStorage.getItem("system_students_list") || "[]");
        const users: any[] = JSON.parse(localStorage.getItem("system_created_users") || "[]");

        branchList = branchList.map((b) => {
          const matchBranch = (bName?: string) => {
            if (!bName) return true;
            return bName.toLowerCase().includes(b.name.toLowerCase()) || b.name.toLowerCase().includes(bName.toLowerCase());
          };

          const bLeads = leads.filter((l) => matchBranch(l.branch)).length;
          const bStudents = students.filter((s) => matchBranch(s.branch)).length;
          const bUsers = users.filter((u) => matchBranch(u.branch)).length;

          return {
            ...b,
            activeLeads: bLeads || b.activeLeads || 0,
            activeStudents: bStudents || b.activeStudents || 0,
            totalUsers: bUsers || b.totalUsers || 0,
          };
        });
      }

      setBranches(branchList);
    } catch (err) {
      console.error("Failed to load branches:", err);
      setBranches(mockBranches);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("crm_deleted_branches_set");
    }
    fetchBranches();

    const handleSync = () => fetchBranches();
    window.addEventListener("branches_updated", handleSync);
    window.addEventListener("system_branches_updated", handleSync);
    window.addEventListener("focus", handleSync);

    const interval = setInterval(fetchBranches, 15000);
    return () => {
      clearInterval(interval);
      window.removeEventListener("branches_updated", handleSync);
      window.removeEventListener("system_branches_updated", handleSync);
      window.removeEventListener("focus", handleSync);
    };
  }, [searchQuery, statusFilter]);

  // Close dropdown on outside click or scroll
  useEffect(() => {
    if (!activeMenuId) return;
    const close = () => { setActiveMenuId(null); setMenuPosition(null); };
    document.addEventListener("click", close);
    window.addEventListener("scroll", close, true);
    return () => {
      document.removeEventListener("click", close);
      window.removeEventListener("scroll", close, true);
    };
  }, [activeMenuId]);

  const handleActivateDeactivate = async (id: string) => {
    const branch = branches.find((b) => b.id === id);
    if (!branch) return;
    const newStatus = branch.status === "Active" ? "INACTIVE" : "ACTIVE";

    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      const authHeaders: Record<string, string> = {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/branches/${id}`, {
        method: "PUT",
        headers: authHeaders,
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(
          `Branch ${newStatus === "ACTIVE" ? "activated" : "deactivated"} successfully`,
          { description: `${branch.name} status is now ${newStatus === "ACTIVE" ? "Active" : "Inactive"}.` }
        );
        fetchBranches();
        fetchAndSyncBranches();
      } else {
        throw new Error(data.message || "Failed to update status");
      }
    } catch (err: any) {
      toast.error("Failed to toggle status", { description: err.message });
    }
    setActiveMenuId(null);
  };

  const handleDeleteBranch = async (id: string) => {
    const branch = branches.find((b) => b.id === id);
    if (!branch) return;

    if (!confirm(`Are you sure you want to delete branch "${branch.name}"?`)) {
      setActiveMenuId(null);
      return;
    }

    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      const authHeaders: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};

      await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/branches/${id}`, {
        method: "DELETE",
        headers: authHeaders,
      }).catch(() => null);
    } catch (e) {
      console.warn("Backend delete branch error:", e);
    }

    if (typeof window !== "undefined") {
      try {
        const storedBranches: BranchRecord[] = JSON.parse(localStorage.getItem("system_branches_list") || "[]");
        const filtered = storedBranches.filter((b) => b.id !== id);
        localStorage.setItem("system_branches_list", JSON.stringify(filtered));

        const deletedSet = new Set(JSON.parse(localStorage.getItem("crm_deleted_branches_set") || "[]"));
        deletedSet.add(id);
        localStorage.setItem("crm_deleted_branches_set", JSON.stringify(Array.from(deletedSet)));
      } catch (e) {
        console.error("Local branch delete error:", e);
      }
    }

    setBranches((prev) => prev.filter((b) => b.id !== id));
    toast.success("Branch deleted successfully", {
      description: `Branch "${branch.name}" has been removed.`,
    });
    window.dispatchEvent(new Event("branches_updated"));
    fetchAndSyncBranches();
    setActiveMenuId(null);
  };

  const handleExport = async () => {
    try {
      toast.loading("Preparing Excel export...", { id: "export" });
      const res = await apiFetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/branches/export`);
      if (!res.ok) throw new Error("Export failed");

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `branches_${new Date().toISOString().split("T")[0]}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      toast.success("Export complete!", {
        id: "export",
        description: "Branch data has been downloaded as an Excel file.",
      });
    } catch (err) {
      toast.error("Export failed", {
        id: "export",
        description: "Could not connect to backend. Make sure the server is running.",
      });
    }
  };

  // Filtering logic
  const filteredBranches = branches.filter((b) => {
    const matchesSearch =
      !searchQuery ||
      b.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.managerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.city.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesState = stateFilter === "All" || !stateFilter || !b.state || b.state.toLowerCase() === stateFilter.toLowerCase();
    const matchesCity = cityFilter === "All" || !cityFilter || !b.city || b.city.toLowerCase() === cityFilter.toLowerCase();
    const matchesStatus = statusFilter === "All" || !statusFilter || (b.status || "").toLowerCase() === statusFilter.toLowerCase();

    return matchesSearch && matchesState && matchesCity && matchesStatus;
  });

  // Pagination calculation
  const totalPages = Math.ceil(filteredBranches.length / itemsPerPage);
  const paginatedBranches = filteredBranches.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // States & Cities lists for filters
  const allStates = Array.from(new Set(branches.map((b) => b.state)));
  const allCities = Array.from(new Set(branches.map((b) => b.city)));

  return (
    <div className="h-full max-h-full flex flex-col space-y-3 p-3 sm:p-4 w-full max-w-full min-w-0 overflow-hidden bg-[#F8FAFC]">
      {/* Top Header */}
      <div className="shrink-0 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h2 className="text-[18px] font-bold text-slate-800 tracking-tight">Branch Management</h2>
          <p className="text-[11px] text-slate-400 font-semibold">
            Create, configure, and isolate operational databases for educational branches.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {canExportBranch && (
            <button
              onClick={handleExport}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 shadow-sm"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export</span>
            </button>
          )}
          {canCreateBranch && (
            <button
              onClick={() => onViewChange("branches-add")}
              className="flex items-center gap-1.5 rounded-lg bg-[#635BDB] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#5148C7] shadow-xs"
            >
              <Plus className="h-4 w-4" />
              <span>Add Branch</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="shrink-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
        <div className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Branches</span>
            <Building2 className="h-4.5 w-4.5 text-blue-500" />
          </div>
          <h3 className="text-xl font-extrabold text-slate-800 leading-tight mt-1">{branches.length}</h3>
          <p className="text-[9px] text-slate-400 font-semibold mt-1">Isolated environments</p>
        </div>
        <div className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Active Students</span>
            <GraduationCap className="h-4.5 w-4.5 text-emerald-500" />
          </div>
          <h3 className="text-xl font-extrabold text-slate-800 leading-tight mt-1">
            {branches.reduce((acc, curr) => acc + curr.activeStudents, 0).toLocaleString()}
          </h3>
          <p className="text-[9px] text-slate-400 font-semibold mt-1">Registered in courses</p>
        </div>
        <div className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Leads</span>
            <Target className="h-4.5 w-4.5 text-orange-500" />
          </div>
          <h3 className="text-xl font-extrabold text-slate-800 leading-tight mt-1">
            {branches.reduce((acc, curr) => acc + curr.activeLeads, 0).toLocaleString()}
          </h3>
          <p className="text-[9px] text-slate-400 font-semibold mt-1">Active CRM inquiries</p>
        </div>
        <div className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Operational Users</span>
            <Users className="h-4.5 w-4.5 text-purple-500" />
          </div>
          <h3 className="text-xl font-extrabold text-slate-800 leading-tight mt-1">
            {branches.reduce((acc, curr) => acc + curr.totalUsers, 0)}
          </h3>
          <p className="text-[9px] text-slate-400 font-semibold mt-1">Counselors & telecallers</p>
        </div>
      </div>

      {/* Filters Card */}
      <div className="shrink-0 rounded-xl border border-slate-100 bg-white p-3 sm:p-3.5 shadow-sm space-y-2.5">
        <div className="flex gap-2 items-center text-xs font-bold text-slate-700">
          <Filter className="h-4 w-4 text-slate-400" />
          <span>Filters</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">

          {/* State Filter */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase">State</label>
            <select
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:outline-none"
            >
              <option value="All">All States</option>
              {allStates.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          {/* City Filter */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase">City</label>
            <select
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:outline-none"
            >
              <option value="All">All Cities</option>
              {allCities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>



          {/* Status Filter */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:outline-none"
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Table Grid Card */}
      <div className="flex-1 min-h-0 rounded-xl border border-slate-100 bg-white shadow-sm overflow-hidden flex flex-col">
        {/* Table Search bar header */}
        <div className="shrink-0 p-3 sm:p-4 border-b border-slate-100 bg-white flex justify-between items-center">
          <div className="relative w-72">
            <input
              type="text"
              placeholder="Search branches..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-4 py-1.5 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:border-slate-300"
            />
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
          </div>
          <span className="text-[10px] font-semibold text-slate-400">
            Showing {paginatedBranches.length} of {filteredBranches.length} branches
          </span>
        </div>

        {/* Data Table */}
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-auto w-full">
          <table className="w-full text-left border-collapse min-w-[1000px]">
            <thead className="sticky top-0 z-10 bg-slate-50 border-b border-slate-100 shadow-xs">
              <tr className="text-[10px] font-bold text-slate-500 uppercase">
                <th className="py-3 px-4 w-28">Branch Code</th>
                <th className="py-3 px-4">Branch Name</th>
                <th className="py-3 px-4">City</th>
                <th className="py-3 px-4 text-center">Users</th>
                <th className="py-3 px-4 text-center">Students</th>
                <th className="py-3 px-4 text-center">Leads</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedBranches.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-xs text-slate-400 font-semibold">
                    No branches matched your criteria.
                  </td>
                </tr>
              ) : (
                paginatedBranches.map((branch) => (
                  <tr key={branch.id} className="text-xs hover:bg-slate-50/50 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-600">{branch.code}</td>
                    <td className="py-3 px-4 font-bold text-slate-800">{branch.name}</td>
                    <td className="py-3 px-4 text-slate-600 font-semibold">{branch.city}</td>
                    <td className="py-3 px-4 text-center font-bold text-slate-700">{branch.totalUsers}</td>
                    <td className="py-3 px-4 text-center font-bold text-slate-700">{branch.activeStudents}</td>
                    <td className="py-3 px-4 text-center font-bold text-slate-700">{branch.activeLeads}</td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={cn(
                          "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold",
                          branch.status === "Active"
                            ? "bg-emerald-500/10 text-emerald-600"
                            : "bg-slate-500/10 text-slate-600"
                        )}
                      >
                        {branch.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => {
                            setSelectedBranchId(branch.id);
                            if (typeof window !== "undefined") {
                              const url = new URL(window.location.href);
                              url.searchParams.set("id", branch.id);
                              window.history.pushState({ view: "branches-details", id: branch.id }, "", url.toString());
                            }
                            onViewChange("branches-details");
                          }}
                          title="View Details"
                          className="p-1 text-blue-500 hover:bg-blue-50 rounded-lg transition-colors border border-transparent hover:border-blue-100"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        {canEditBranch && (
                          <button
                            onClick={() => {
                              onEditBranch(branch);
                              onViewChange("branches-edit");
                            }}
                            title="Edit Branch"
                            className="p-1 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors border border-transparent hover:border-slate-200"
                          >
                            <Edit className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {canDeleteBranch && (
                          <button
                            onClick={() => handleDeleteBranch(branch.id)}
                            title="Delete Branch"
                            className="p-1 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors border border-transparent hover:border-rose-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {(canEditSettings || canEditBranch || canDeleteBranch) && (
                          <button
                            ref={(el) => { menuButtonRefs.current[branch.id] = el; }}
                            onClick={() => openMenu(branch.id)}
                            className="p-1 hover:bg-slate-100 text-slate-400 rounded-lg transition-colors border border-transparent hover:border-slate-200"
                          >
                            <MoreVertical className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                      {activeMenuId === branch.id && menuPosition && typeof document !== "undefined" && createPortal(
                        <div
                          style={{
                            ...(menuPosition.top !== undefined ? { top: `${menuPosition.top}px` } : {}),
                            ...(menuPosition.bottom !== undefined ? { bottom: `${menuPosition.bottom}px` } : {}),
                            right: `${menuPosition.right}px`,
                            position: "fixed",
                          }}
                          className="w-40 rounded-xl border border-slate-200 bg-white p-1 shadow-xl z-[9999] text-left animate-in fade-in zoom-in-95 duration-100"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {canEditSettings && (
                            <button
                              onClick={() => {
                                setSelectedBranchId(branch.id);
                                onViewChange("branches-settings");
                                setActiveMenuId(null);
                              }}
                              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-700 hover:bg-slate-100 font-semibold transition-colors"
                            >
                              <Settings className="h-3.5 w-3.5 text-slate-400" />
                              <span>Settings</span>
                            </button>
                          )}
                          {canEditBranch && (
                            <button
                              onClick={() => { handleActivateDeactivate(branch.id); setActiveMenuId(null); }}
                              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-700 hover:bg-slate-100 font-semibold transition-colors"
                            >
                              {branch.status === "Active" ? (
                                <>
                                  <XCircle className="h-3.5 w-3.5 text-rose-500" />
                                  <span>Deactivate</span>
                                </>
                              ) : (
                                <>
                                  <CheckCircle className="h-3.5 w-3.5 text-emerald-500" />
                                  <span>Activate</span>
                                </>
                              )}
                            </button>
                          )}
                          {canDeleteBranch && (
                            <button
                              onClick={() => { handleDeleteBranch(branch.id); setActiveMenuId(null); }}
                              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[11px] text-rose-500 hover:bg-rose-500/10 font-bold transition-colors"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Delete</span>
                            </button>
                          )}
                        </div>,
                        document.body
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Table Pagination footer */}
        {totalPages > 1 && (
          <div className="shrink-0 p-3 sm:p-4 border-t border-slate-100 bg-white flex justify-between items-center">
            <button
              onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              Previous
            </button>
            <div className="flex gap-1.5">
              {Array.from({ length: totalPages }).map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setCurrentPage(idx + 1)}
                  className={cn(
                    "h-7 w-7 rounded-lg text-xs font-bold transition-colors",
                    currentPage === idx + 1
                      ? "bg-indigo-600 text-white"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  )}
                >
                  {idx + 1}
                </button>
              ))}
            </div>
            <button
              onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
