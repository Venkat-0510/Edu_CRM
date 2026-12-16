"use client";

import React, { useState, useEffect } from "react";
import {
  Building2,
  Plus,
  Search,
  CheckCircle2,
  XCircle,
  PauseCircle,
  MoreVertical,
  Calendar,
  Layers,
  Users,
  Building,
  Eye,
  EyeOff,
  ShieldAlert,
  ArrowUpRight,
  Trash2,
  Pencil,
  KeyRound,
  Lock,
  UserCheck,
  RefreshCw,
  X
} from "lucide-react";
import { useCRMStore } from "@/store/use-crm-store";
import { getAuthHeaders, getAuthToken } from "@/lib/api-client";
import { toast } from "sonner";

interface CrafzioOrganizationsProps {
  onOpenOnboarding: () => void;
}

export function CrafzioOrganizations({ onOpenOnboarding }: CrafzioOrganizationsProps) {
  const [organizations, setOrganizations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [authError, setAuthError] = useState<string | null>(null);

  const [selectedOrg, setSelectedOrg] = useState<any>(null);
  const [managingOrg, setManagingOrg] = useState<any>(null);
  const [manageTab, setManageTab] = useState<string>("overview");
  const [orgDetailData, setOrgDetailData] = useState<any>(null);
  const [deleteConfirmOrg, setDeleteConfirmOrg] = useState<any>(null);

  const handleSwitchToCRM = (org: any) => {
    useCRMStore.getState().switchToOrganizationContext({
      id: org.id,
      name: org.name || org.organizationName,
      code: org.code || org.organizationCode,
      logo: org.logo || null,
    });
    toast.success(`Switched to organization CRM: '${org.name || org.organizationName}'`);
  };

  const handleOpenManageModal = async (org: any) => {
    setManagingOrg(org);
    setManageTab("overview");
    setOrgDetailData(null);
    try {
      const headers = getAuthHeaders();
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/crafzio/organizations/${org.id}`, { headers }).catch(() => null);
      if (res && res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          setOrgDetailData(json.data);
        }
      }
    } catch (e) {
      console.warn("Error fetching organization detail:", e);
    }
  };

  // Edit Organization State
  const [editingOrg, setEditingOrg] = useState<any>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [editFormData, setEditFormData] = useState({
    organizationName: "",
    organizationCode: "",
    email: "",
    phone: "",
    logo: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
    adminName: "",
    adminEmail: "",
    adminMobile: "",
    adminPassword: "",
  });
  const [savingEdit, setSavingEdit] = useState(false);

  const openEditModal = (org: any) => {
    setEditingOrg(org);
    setShowPassword(false);
    setEditFormData({
      organizationName: org.name || org.organizationName || "",
      organizationCode: org.code || org.organizationCode || "",
      email: org.email || "",
      phone: org.phone || "",
      logo: org.logo || "",
      address: org.address || "",
      city: org.city || "",
      state: org.state || "",
      pincode: org.pincode || "",
      adminName: org.adminName && org.adminName !== "-" ? org.adminName : "",
      adminEmail: org.adminEmail && org.adminEmail !== "-" ? org.adminEmail : org.email || "",
      adminMobile: org.adminMobile && org.adminMobile !== "-" ? org.adminMobile : org.phone || "",
      adminPassword: "",
    });
  };

  const handleSaveEdit = async () => {
    if (!editingOrg) return;
    try {
      setSavingEdit(true);
      const headers = getAuthHeaders({ "Content-Type": "application/json" });

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/crafzio/organizations/${editingOrg.id}`, {
        method: "PUT",
        headers,
        body: JSON.stringify(editFormData),
      });

      if (res.ok) {
        toast.success(`Organization '${editFormData.organizationName}' updated successfully!`);
        setEditingOrg(null);
        fetchOrganizations();
      } else {
        const err = await res.json().catch(() => ({}));
        const errMsg = Array.isArray(err.message) ? err.message[0] : (err.message || "Failed to update organization");
        toast.error(errMsg);
      }
    } catch (e: any) {
      toast.error(e.message || "Error updating organization");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteOrganization = async (id: string) => {
    try {
      const headers = getAuthHeaders();

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/crafzio/organizations/${id}`, {
        method: "DELETE",
        headers,
      });

      if (res.ok) {
        toast.success("Organization deleted successfully");
        setDeleteConfirmOrg(null);
        fetchOrganizations();
      } else {
        toast.error("Failed to delete organization");
      }
    } catch (e) {
      toast.error("Error deleting organization");
    }
  };

  const handleQuickReLogin = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "admin@crafzio.com", password: "admin123" }),
      });
      if (res.ok) {
        const data = await res.json();
        const token = data.access_token || data.token;
        const user = data.user || data;
        const userWithPlatformFlag = {
          ...user,
          isPlatformOwner: true,
          designation: user.designation || "crafzio_admin",
        };
        useCRMStore.getState().login(userWithPlatformFlag, token, "CRAFZIO_ADMIN");
        setAuthError(null);
        toast.success("Successfully authenticated as Crafzio Platform Owner!");
        fetchOrganizations();
      } else {
        useCRMStore.getState().logout();
      }
    } catch (e: any) {
      toast.error("Failed to re-authenticate: " + (e?.message || "Error"));
      useCRMStore.getState().logout();
    } finally {
      setLoading(false);
    }
  };

  const fetchOrganizations = async () => {
    try {
      setLoading(true);
      const token = getAuthToken();
      if (!token) {
        setAuthError("Authentication required: Please sign in as Crafzio Platform Owner.");
        setLoading(false);
        return;
      }

      const headers = getAuthHeaders();
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/crafzio/organizations`, { headers }).catch((err) => {
        console.error("Network error fetching organizations:", err);
        return null;
      });

      if (!res) {
        toast.error("Unable to connect to backend server. Please verify backend is running on port 3001.");
        return;
      }

      if (res.status === 401) {
        setAuthError("Session expired or authentication token invalid. Please log in again.");
        toast.error("Session expired or authentication token invalid.");
        return;
      }

      if (res.status === 403) {
        const currentUser = useCRMStore.getState().user;
        const userEmail = currentUser?.email || "Current session";
        const msg = `User '${userEmail}' does not have Platform Administrator privileges. Please sign in as admin@crafzio.com.`;
        setAuthError(msg);
        toast.error(msg);
        return;
      }

      if (res.ok) {
        setAuthError(null);
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          setOrganizations(json.data);
        } else if (Array.isArray(json)) {
          setOrganizations(json);
        } else if (json.data && Array.isArray(json.data.organizations)) {
          setOrganizations(json.data.organizations);
        }
      } else {
        const errJson = await res.json().catch(() => ({}));
        toast.error(errJson.message || "Failed to load organizations");
      }
    } catch (e) {
      console.warn("Fetch organizations error:", e);
      toast.error("Failed to fetch organizations: " + (e as any)?.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrganizations();
  }, []);

  const handleToggleStatus = async (id: string, currentStatus: string) => {
    const nextStatus = currentStatus === "Active" ? "Suspended" : "Active";
    try {
      const headers = getAuthHeaders({ "Content-Type": "application/json" });

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/crafzio/organizations/${id}/status`, {
        method: "PATCH",
        headers,
        body: JSON.stringify({ status: nextStatus }),
      });

      if (res.ok) {
        toast.success(`Organization ${nextStatus === "Active" ? "Activated" : "Suspended"}`);
        fetchOrganizations();
      } else {
        const errJson = await res.json().catch(() => ({}));
        toast.error(errJson.message || "Failed to update status");
      }
    } catch (e: any) {
      toast.error("Failed to update status: " + (e?.message || "Network error"));
    }
  };

  const filteredOrgs = organizations.filter((o) => {
    const nameStr = (o.name || o.organizationName || "").toLowerCase();
    const codeStr = (o.code || o.organizationCode || "").toLowerCase();
    const emailStr = (o.email || "").toLowerCase();
    const statusStr = (o.status || "").toLowerCase();
    const searchLower = searchQuery.toLowerCase().trim();

    const matchesSearch =
      !searchLower ||
      nameStr.includes(searchLower) ||
      codeStr.includes(searchLower) ||
      emailStr.includes(searchLower);

    const matchesStatus = statusFilter === "All" || statusStr === statusFilter.toLowerCase();

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-5 bg-[#f8f9fc]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800 tracking-tight">Platform Organizations</h2>
          <p className="text-xs text-slate-400 font-semibold mt-0.5">
            Manage customer institutions, onboarding status, and multi-tenant subscriptions.
          </p>
        </div>

        <button
          onClick={onOpenOnboarding}
          className="flex items-center gap-2 rounded-2xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-700 shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Create Organization</span>
        </button>
      </div>

      {/* Auth Alert Banner if forbidden or session expired */}
      {authError && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="h-5 w-5 text-rose-600 flex-shrink-0" />
            <div>
              <p className="font-bold text-rose-900">Access Restricted</p>
              <p className="text-rose-700 mt-0.5">{authError}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={handleQuickReLogin}
              className="flex-shrink-0 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer shadow-sm flex items-center gap-1.5"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>One-Click Re-login (admin@crafzio.com)</span>
            </button>
            <button
              onClick={() => {
                useCRMStore.getState().logout();
              }}
              className="flex-shrink-0 px-3.5 py-1.5 bg-slate-700 hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer shadow-sm"
            >
              Sign In Screen
            </button>
          </div>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm flex flex-col sm:flex-row justify-between items-center gap-3">
        <div className="relative w-full sm:w-80">
          <input
            type="text"
            placeholder="Search organization, code, email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-4 py-2 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:border-indigo-500"
          />
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <label className="text-xs font-bold text-slate-400">Status:</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 font-bold focus:outline-none"
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
            <option value="Suspended">Suspended</option>
          </select>
          <button
            onClick={() => fetchOrganizations()}
            disabled={loading}
            title="Refresh organizations list"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin text-indigo-600" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Main Table */}
      <div className="rounded-2xl border border-slate-100 bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[950px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                <th className="py-3.5 px-4">Organization</th>
                <th className="py-3.5 px-4">Org Code</th>
                <th className="py-3.5 px-4">SaaS Plan</th>
                <th className="py-3.5 px-4 text-center">Branches</th>
                <th className="py-3.5 px-4 text-center">Users</th>
                <th className="py-3.5 px-4 text-center">Status</th>
                <th className="py-3.5 px-4">Subscription</th>
                <th className="py-3.5 px-4">Expiry Date</th>
                <th className="py-3.5 px-4">Created Date</th>
                <th className="py-3.5 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-400 font-semibold">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <RefreshCw className="h-6 w-6 animate-spin text-indigo-500" />
                      <span>Loading platform organizations...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredOrgs.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-400 font-semibold">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Building2 className="h-8 w-8 text-slate-300" />
                      <p className="text-sm font-bold text-slate-600">No organizations found.</p>
                      <p className="text-xs text-slate-400">
                        {searchQuery || statusFilter !== "All"
                          ? "Try adjusting your search query or status filter."
                          : "No tenant organizations are currently registered on the platform."}
                      </p>
                      <button
                        onClick={() => fetchOrganizations()}
                        className="mt-2 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-600 hover:bg-indigo-100 text-xs font-bold transition-all cursor-pointer border border-indigo-200"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        <span>Reload Organizations</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredOrgs.map((org) => (
                  <tr key={org.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-slate-800">
                      <div className="flex items-center gap-2.5">
                        <div className="h-9 w-9 rounded-xl bg-indigo-50 text-indigo-600 font-black flex items-center justify-center text-xs border border-indigo-100 overflow-hidden flex-shrink-0">
                          {org.logo ? (
                            <img src={org.logo} alt={org.name || "Org"} className="h-full w-full object-contain p-0.5" />
                          ) : (
                            ((org.name || org.organizationName || "O").trim())[0]?.toUpperCase() || "O"
                          )}
                        </div>
                        <div>
                          <div className="font-extrabold text-slate-900">{org.name || org.organizationName || "Unnamed Organization"}</div>
                          <div className="text-[10px] text-slate-400 font-medium">{org.email || org.adminEmail || "-"}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-bold font-mono text-indigo-600">{org.code || org.organizationCode || "-"}</td>
                    <td className="py-3.5 px-4 font-bold text-slate-700">
                      <span className="bg-indigo-50 border border-indigo-200 text-indigo-700 px-2.5 py-0.5 rounded-full text-[11px]">
                        {org.plan}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center font-extrabold text-slate-700">{org.branchesCount}</td>
                    <td className="py-3.5 px-4 text-center font-extrabold text-slate-700">{org.usersCount}</td>
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          org.status === "Active"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : org.status === "Suspended"
                            ? "bg-amber-50 text-amber-700 border border-amber-200"
                            : "bg-slate-100 text-slate-600 border border-slate-200"
                        }`}
                      >
                        {org.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-600">{org.subscription}</td>
                    <td className="py-3.5 px-4 font-semibold text-slate-600">{org.expiryDate}</td>
                    <td className="py-3.5 px-4 text-slate-400 font-medium">{org.createdDate}</td>
                    <td className="py-3.5 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => handleOpenManageModal(org)}
                          title="Manage Organization Platform Settings & Setup"
                          className="px-2.5 py-1 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-[11px] font-bold transition-colors cursor-pointer flex items-center gap-1"
                        >
                          <Building2 className="h-3.5 w-3.5 text-indigo-600" />
                          <span>Manage</span>
                        </button>

                        <button
                          onClick={() => handleSwitchToCRM(org)}
                          title="Switch to Organization CRM Context"
                          className="px-2.5 py-1 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-[11px] font-bold transition-colors cursor-pointer flex items-center gap-1"
                        >
                          <ArrowUpRight className="h-3.5 w-3.5 text-emerald-600" />
                          <span>Go to CRM</span>
                        </button>

                        <button
                          onClick={() => openEditModal(org)}
                          title="Edit Organization & Credentials"
                          className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>

                        <button
                          onClick={() => handleToggleStatus(org.id, org.status)}
                          title={org.status === "Active" ? "Suspend Organization" : "Activate Organization"}
                          className={`px-2 py-1 rounded-lg border text-[11px] font-bold transition-colors ${
                            org.status === "Active"
                              ? "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100"
                              : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                          }`}
                        >
                          {org.status === "Active" ? "Suspend" : "Activate"}
                        </button>

                        <button
                          onClick={() => setDeleteConfirmOrg(org)}
                          title="Delete Organization"
                          className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MANAGE ORGANIZATION PLATFORM MODAL */}
      {managingOrg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="relative w-full max-w-4xl rounded-3xl bg-white shadow-2xl border border-slate-100 overflow-hidden flex flex-col my-6 max-h-[90vh]">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-950 p-5 text-white flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-2xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center font-black text-indigo-300 text-lg">
                  {managingOrg.logo ? (
                    <img src={managingOrg.logo} alt={managingOrg.name} className="h-full w-full object-contain p-0.5" />
                  ) : (
                    (managingOrg.name || "O")[0]
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold tracking-tight">{managingOrg.name}</h2>
                    <span className="font-mono text-xs font-bold text-indigo-300 bg-indigo-900/60 px-2 py-0.5 rounded border border-indigo-500/30">
                      {managingOrg.code}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                      {managingOrg.status || "Active"}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 font-medium mt-0.5">
                    Tenant Management & Platform Diagnostics ({managingOrg.email || "No email"})
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    handleSwitchToCRM(managingOrg);
                    setManagingOrg(null);
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowUpRight className="h-4 w-4" />
                  <span>Go to CRM</span>
                </button>
                <button
                  onClick={() => setManagingOrg(null)}
                  className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Sub-header Navigation Tabs */}
            <div className="bg-slate-900/90 border-b border-slate-800 px-4 flex items-center gap-1 overflow-x-auto text-xs font-bold text-slate-400 scrollbar-none">
              {[
                { id: "overview", label: "Overview", icon: Building2 },
                { id: "details", label: "Details", icon: Layers },
                { id: "subscription", label: "Subscription", icon: Calendar },
                { id: "branches", label: "Branches", icon: Building },
                { id: "users", label: "Users / Admins", icon: Users },
                { id: "usage", label: "Usage", icon: Layers },
                { id: "permissions", label: "Permissions", icon: UserCheck },
                { id: "api-keys", label: "API Keys", icon: KeyRound },
                { id: "integrations", label: "Integrations", icon: Lock },
                { id: "audit-logs", label: "Audit Logs", icon: ShieldAlert },
                { id: "settings", label: "Settings", icon: Pencil },
              ].map((tab) => {
                const Icon = tab.icon;
                const isActive = manageTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setManageTab(tab.id)}
                    className={`px-3 py-2.5 flex items-center gap-1.5 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                      isActive
                        ? "border-indigo-500 text-white font-extrabold bg-indigo-500/10"
                        : "border-transparent text-slate-400 hover:text-white"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Modal Body Content */}
            <div className="p-6 overflow-y-auto space-y-5 bg-slate-50/50 min-h-[380px]">
              {manageTab === "overview" && (
                <div className="space-y-4">
                  {/* Empty Org Setup Warning */}
                  {(orgDetailData?.stats?.branchesCount === 0 || managingOrg.branchesCount === 0) && (
                    <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200/90 text-amber-900 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                      <div>
                        <h4 className="text-xs font-bold flex items-center gap-1.5 text-amber-800">
                          <ShieldAlert className="h-4 w-4 text-amber-600" />
                          <span>Organization Starts Clean (Initial Setup Needed)</span>
                        </h4>
                        <p className="text-[11px] text-amber-700 font-medium mt-0.5">
                          This newly created tenant currently has 0 branches and 0 users. Complete setup to create the first branch & admin.
                        </p>
                      </div>
                      <button
                        onClick={() => {
                          setManagingOrg(null);
                          onOpenOnboarding();
                        }}
                        className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-sm transition-all cursor-pointer whitespace-nowrap"
                      >
                        Complete Organization Setup
                      </button>
                    </div>
                  )}

                  {/* Metrics Cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                    <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-1">
                      <div className="text-2xl font-black text-slate-900">{orgDetailData?.stats?.branchesCount ?? managingOrg.branchesCount ?? 0}</div>
                      <div className="text-[10px] text-slate-400 font-extrabold uppercase">Branches</div>
                    </div>

                    <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-1">
                      <div className="text-2xl font-black text-slate-900">{orgDetailData?.stats?.usersCount ?? managingOrg.usersCount ?? 0}</div>
                      <div className="text-[10px] text-slate-400 font-extrabold uppercase">System Users</div>
                    </div>

                    <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-1">
                      <div className="text-2xl font-black text-indigo-600">{orgDetailData?.stats?.leadsCount ?? 0}</div>
                      <div className="text-[10px] text-slate-400 font-extrabold uppercase">Leads</div>
                    </div>

                    <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-1">
                      <div className="text-2xl font-black text-emerald-600">{orgDetailData?.stats?.admissionsCount ?? 0}</div>
                      <div className="text-[10px] text-slate-400 font-extrabold uppercase">Admissions</div>
                    </div>
                  </div>

                  {/* Subscription Summary Box */}
                  <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-3">
                    <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                      <span className="text-xs font-bold text-slate-800">Subscription Status & Plan</span>
                      <span className="bg-indigo-50 border border-indigo-200 text-indigo-700 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold">
                        {managingOrg.plan || "Professional"}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                      <div><span className="text-slate-400">Billing Cycle:</span> <div className="font-bold text-slate-800">{managingOrg.subscription || "Annual"}</div></div>
                      <div><span className="text-slate-400">Expiry Date:</span> <div className="font-bold text-slate-800">{managingOrg.expiryDate || "-"}</div></div>
                      <div><span className="text-slate-400">Created Date:</span> <div className="font-bold text-slate-800">{managingOrg.createdDate || "-"}</div></div>
                    </div>
                  </div>
                </div>
              )}

              {manageTab === "details" && (
                <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-3 text-xs">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-2">Organization Profile</h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div><span className="text-slate-400">Organization Name:</span> <div className="font-bold text-slate-900">{managingOrg.name}</div></div>
                    <div><span className="text-slate-400">Organization Code:</span> <div className="font-bold font-mono text-indigo-600">{managingOrg.code}</div></div>
                    <div><span className="text-slate-400">Contact Email:</span> <div className="font-bold text-slate-800">{managingOrg.email}</div></div>
                    <div><span className="text-slate-400">Contact Mobile:</span> <div className="font-bold text-slate-800">{managingOrg.phone}</div></div>
                    <div><span className="text-slate-400">City / State:</span> <div className="font-bold text-slate-800">{managingOrg.city}, {managingOrg.state}</div></div>
                    <div><span className="text-slate-400">Address:</span> <div className="font-bold text-slate-800">{managingOrg.address || "N/A"}</div></div>
                  </div>
                </div>
              )}

              {manageTab === "subscription" && (
                <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-3 text-xs">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-2">Plan & License Details</h4>
                  <div className="flex justify-between items-center"><span className="text-slate-500">Plan Name:</span> <span className="font-bold text-indigo-700">{managingOrg.plan}</span></div>
                  <div className="flex justify-between items-center"><span className="text-slate-500">Subscription Status:</span> <span className="font-bold text-emerald-600">{managingOrg.subscriptionStatus || "ACTIVE"}</span></div>
                  <div className="flex justify-between items-center"><span className="text-slate-500">Billing Cycle:</span> <span className="font-bold text-slate-800">{managingOrg.subscription}</span></div>
                  <div className="flex justify-between items-center"><span className="text-slate-500">Expiry Date:</span> <span className="font-bold text-slate-800">{managingOrg.expiryDate}</span></div>
                </div>
              )}

              {manageTab === "branches" && (
                <div className="space-y-3 text-xs">
                  <div className="flex justify-between items-center">
                    <h4 className="font-bold text-slate-800">Organization Branches ({orgDetailData?.branches?.length || 0})</h4>
                  </div>
                  {(!orgDetailData?.branches || orgDetailData.branches.length === 0) ? (
                    <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 text-slate-400 font-semibold space-y-2">
                      <Building className="h-8 w-8 text-slate-300 mx-auto" />
                      <p>No branches found for this organization.</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {orgDetailData.branches.map((b: any) => (
                        <div key={b.id} className="p-3 bg-white border border-slate-200 rounded-xl flex justify-between items-center">
                          <div>
                            <div className="font-bold text-slate-900">{b.branchName} ({b.branchCode})</div>
                            <div className="text-[10px] text-slate-400">{b.email || b.mobile || "No contact"}</div>
                          </div>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Active
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {manageTab === "users" && (
                <div className="space-y-3 text-xs">
                  <div className="flex justify-between items-center">
                    <h4 className="font-bold text-slate-800">Organization Users & Admins ({orgDetailData?.users?.length || 0})</h4>
                  </div>
                  {(!orgDetailData?.users || orgDetailData.users.length === 0) ? (
                    <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 text-slate-400 font-semibold space-y-2">
                      <Users className="h-8 w-8 text-slate-300 mx-auto" />
                      <p>No users or admins created for this organization yet.</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {orgDetailData.users.map((u: any) => (
                        <div key={u.id} className="p-3 bg-white border border-slate-200 rounded-xl flex justify-between items-center">
                          <div>
                            <div className="font-bold text-slate-900">{u.firstName} {u.lastName} ({u.employeeCode})</div>
                            <div className="text-[10px] text-slate-400">{u.email} • {u.designation || "Staff"}</div>
                          </div>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                            {u.designation || "Active"}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {manageTab === "usage" && (
                <div className="p-4 bg-white border border-slate-200 rounded-2xl space-y-3 text-xs">
                  <h4 className="font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-2">Usage Limits & Metrics</h4>
                  <div className="flex justify-between"><span className="text-slate-500">Branches Used:</span> <span className="font-bold text-slate-800">{orgDetailData?.branches?.length || 0} / Unlimited</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Users Used:</span> <span className="font-bold text-slate-800">{orgDetailData?.users?.length || 0} / Unlimited</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Leads Recorded:</span> <span className="font-bold text-slate-800">{orgDetailData?.stats?.leadsCount || 0}</span></div>
                </div>
              )}

              {manageTab === "permissions" && (
                <div className="p-4 bg-white border border-slate-200 rounded-2xl space-y-2 text-xs">
                  <h4 className="font-bold text-slate-800 uppercase tracking-wider">Role & Permission Templates</h4>
                  <p className="text-slate-500">Default multi-tenant system permission templates apply (Super Admin, Branch Admin, Telecaller, Counselor, Admission Exec, Accountant, Staff).</p>
                </div>
              )}

              {manageTab === "api-keys" && (
                <div className="p-4 bg-white border border-slate-200 rounded-2xl space-y-2 text-xs">
                  <h4 className="font-bold text-slate-800 uppercase tracking-wider">API Keys & Webhooks</h4>
                  <p className="text-slate-500">{orgDetailData?.apiKeys?.length ? `${orgDetailData.apiKeys.length} API Key(s) configured` : "No API keys created for this tenant."}</p>
                </div>
              )}

              {manageTab === "integrations" && (
                <div className="p-4 bg-white border border-slate-200 rounded-2xl space-y-2 text-xs">
                  <h4 className="font-bold text-slate-800 uppercase tracking-wider">Third-Party Integrations</h4>
                  <p className="text-slate-500">{orgDetailData?.integrations?.length ? `${orgDetailData.integrations.length} Active Integration(s)` : "No external integrations configured for this tenant."}</p>
                </div>
              )}

              {manageTab === "audit-logs" && (
                <div className="space-y-3 text-xs">
                  <h4 className="font-bold text-slate-800">Tenant Audit Logs ({orgDetailData?.auditLogs?.length || 0})</h4>
                  {(!orgDetailData?.auditLogs || orgDetailData.auditLogs.length === 0) ? (
                    <div className="p-6 text-center bg-white rounded-2xl border border-slate-200 text-slate-400 font-semibold">
                      No audit history recorded yet for this organization.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {orgDetailData.auditLogs.map((log: any) => (
                        <div key={log.id} className="p-3 bg-white border border-slate-200 rounded-xl flex justify-between items-center text-xs">
                          <div>
                            <div className="font-bold text-slate-900">{log.action}</div>
                            <div className="text-[10px] text-slate-400">By {log.performedBy || "System"} • {new Date(log.createdAt).toLocaleString()}</div>
                          </div>
                          <span className="text-[10px] font-mono text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded">Success</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {manageTab === "settings" && (
                <div className="p-4 bg-white border border-slate-200 rounded-2xl space-y-2 text-xs">
                  <h4 className="font-bold text-slate-800 uppercase tracking-wider">Tenant Settings</h4>
                  <p className="text-slate-500">Organization Settings & Tenant Isolation configured with default system security rules.</p>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-100 border-t border-slate-200 flex justify-between items-center">
              <button
                onClick={() => {
                  handleSwitchToCRM(managingOrg);
                  setManagingOrg(null);
                }}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer flex items-center gap-1.5 shadow-sm"
              >
                <ArrowUpRight className="h-4 w-4" />
                <span>Go to CRM Dashboard</span>
              </button>

              <button
                onClick={() => setManagingOrg(null)}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer hover:bg-slate-800"
              >
                Close Window
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmOrg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4 border border-slate-100">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
              <div className="h-10 w-10 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600 font-bold">
                <Trash2 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Delete Organization</h3>
                <p className="text-xs text-slate-400 font-medium">Permanently soft-delete organization record.</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 font-medium leading-relaxed">
              Are you sure you want to delete <strong className="text-slate-900">{deleteConfirmOrg.name}</strong> (<span className="font-mono text-indigo-600">{deleteConfirmOrg.code}</span>)?
            </p>

            <div className="pt-2 flex justify-end gap-2 text-xs font-bold">
              <button
                onClick={() => setDeleteConfirmOrg(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDeleteOrganization(deleteConfirmOrg.id)}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white shadow-md shadow-rose-600/20 cursor-pointer"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT ORGANIZATION MODAL */}
      {editingOrg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="relative w-full max-w-xl rounded-3xl bg-white p-6 shadow-2xl border border-slate-100 space-y-5 my-8">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 font-bold">
                  <Pencil className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Edit Organization Profile & Credentials</h3>
                  <p className="text-xs text-slate-400 font-medium">Update tenant information, branding logo, and admin login credentials.</p>
                </div>
              </div>
              <button
                onClick={() => setEditingOrg(null)}
                className="p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Form Content */}
            <div className="space-y-4 max-h-[65vh] overflow-y-auto pr-1">
              {/* Organization Name & Code */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 uppercase">Organization Name *</label>
                  <input
                    type="text"
                    value={editFormData.organizationName}
                    onChange={(e) => setEditFormData({ ...editFormData, organizationName: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 uppercase">Organization Code *</label>
                  <input
                    type="text"
                    value={editFormData.organizationCode}
                    onChange={(e) => setEditFormData({ ...editFormData, organizationCode: e.target.value.toUpperCase() })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-indigo-600 font-extrabold font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500/20 uppercase"
                  />
                </div>
              </div>

              {/* Contact Email & Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 uppercase">Contact Email *</label>
                  <input
                    type="email"
                    value={editFormData.email}
                    onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 uppercase">Contact Mobile / Phone</label>
                  <input
                    type="text"
                    value={editFormData.phone}
                    onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </div>

              {/* Admin & Login Credentials Section */}
              <div className="p-3.5 bg-indigo-50/70 border border-indigo-100/90 rounded-2xl space-y-3 shadow-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="h-7 w-7 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs">
                      <KeyRound className="h-3.5 w-3.5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-extrabold text-slate-800">Admin & Login Credentials</h4>
                      <p className="text-[10px] text-slate-500 font-semibold">Manage tenant superadmin login credentials & password reset.</p>
                    </div>
                  </div>
                  <span className="text-[10px] bg-indigo-100/80 text-indigo-700 font-extrabold px-2.5 py-0.5 rounded-full border border-indigo-200">
                    Credentials
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-600 uppercase">Admin Name</label>
                    <input
                      type="text"
                      placeholder="e.g. System Administrator"
                      value={editFormData.adminName}
                      onChange={(e) => setEditFormData({ ...editFormData, adminName: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-600 uppercase">Admin Login Email</label>
                    <input
                      type="email"
                      placeholder="admin@organization.com"
                      value={editFormData.adminEmail}
                      onChange={(e) => setEditFormData({ ...editFormData, adminEmail: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-600 uppercase">Admin Mobile</label>
                    <input
                      type="text"
                      placeholder="e.g. 9148075100"
                      value={editFormData.adminMobile}
                      onChange={(e) => setEditFormData({ ...editFormData, adminMobile: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="text-[10px] font-bold text-slate-600 uppercase">New Password / Reset</label>
                      <button
                        type="button"
                        onClick={() => setEditFormData({ ...editFormData, adminPassword: `Vtech@${Math.floor(1000 + Math.random() * 9000)}` })}
                        className="text-[10px] text-indigo-600 font-bold hover:underline cursor-pointer"
                      >
                        Auto-Generate
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        placeholder="Leave blank to keep existing"
                        value={editFormData.adminPassword}
                        onChange={(e) => setEditFormData({ ...editFormData, adminPassword: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 pr-8 text-xs text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Organization Logo & Live Preview */}
              <div className="space-y-1.5 p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl flex items-center gap-4">
                <div className="flex-shrink-0 h-14 w-14 rounded-2xl bg-white border border-slate-200 flex items-center justify-center overflow-hidden shadow-sm">
                  {editFormData.logo ? (
                    <img src={editFormData.logo} alt="Logo preview" className="h-full w-full object-contain p-1" />
                  ) : (
                    <Building2 className="h-6 w-6 text-indigo-500/60" />
                  )}
                </div>
                <div className="flex-1 space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-slate-700 uppercase">Organization Logo (URL or Upload)</label>
                    {editFormData.logo && (
                      <button
                        type="button"
                        onClick={() => setEditFormData({ ...editFormData, logo: "" })}
                        className="text-[10px] text-rose-600 font-bold hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Paste image URL (https://...)"
                      value={editFormData.logo}
                      onChange={(e) => setEditFormData({ ...editFormData, logo: e.target.value })}
                      className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                    <label className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer transition-colors flex-shrink-0">
                      Upload
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onloadend = () => {
                              setEditFormData({ ...editFormData, logo: reader.result as string });
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Address */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600 uppercase">Address</label>
                <input
                  type="text"
                  value={editFormData.address}
                  onChange={(e) => setEditFormData({ ...editFormData, address: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              {/* City, State, Pincode */}
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 uppercase">City</label>
                  <input
                    type="text"
                    value={editFormData.city}
                    onChange={(e) => setEditFormData({ ...editFormData, city: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 uppercase">State</label>
                  <input
                    type="text"
                    value={editFormData.state}
                    onChange={(e) => setEditFormData({ ...editFormData, state: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 uppercase">Pincode</label>
                  <input
                    type="text"
                    value={editFormData.pincode}
                    onChange={(e) => setEditFormData({ ...editFormData, pincode: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="pt-3 border-t border-slate-100 flex justify-end gap-2 text-xs font-bold">
              <button
                type="button"
                onClick={() => setEditingOrg(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveEdit}
                disabled={savingEdit}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-600/20 cursor-pointer disabled:opacity-50 flex items-center gap-2"
              >
                {savingEdit ? (
                  <span>Saving Changes...</span>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Save Changes</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
