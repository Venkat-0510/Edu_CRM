"use client";

import * as XLSX from "xlsx";

import React, { useState, useMemo, useEffect, useCallback, useRef } from "react";
import {
  Shield,
  Search,
  Plus,
  Download,
  Upload,
  Eye,
  Edit,
  Trash2,
  Copy,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  Loader2
} from "lucide-react";
import { toast } from "sonner";
import { downloadCsv } from "@/lib/export-csv";
import { cn } from "@/lib/utils";
import { PermissionTemplate, mockPermissionTemplates } from "@/mock/role-mock";
import { TemplateFormModal } from "./template-form-modal";
import { useCRMStore } from "@/store/use-crm-store";
import { hasActionPermission } from "@/lib/use-permissions";
import { apiFetch } from "@/lib/api-client";
import { trackSystemActivity } from "@/lib/activity-tracker";
import {
  fetchRolesEndpointItems,
  getCachedRolesData,
  invalidateRolesCache,
  ROLES_API_BASE_URL,
} from "@/lib/roles-cache";

interface PermissionTemplatesProps {
  onViewChange?: (view: string) => void;
  branchName?: string;
}

const formatApiDate = (dateStr?: string) => {
  if (!dateStr) return "20 May 2024";
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
};

const mapBackendTemplateToFrontend = (t: any): PermissionTemplate => ({
  id: t.id,
  name: t.name,
  description: t.description || "",
  color: t.color || "#635BDB",
  totalModules: t.totalModules ?? 0,
  usersAssigned: t.usersAssigned ?? 0,
  status: t.status === "ACTIVE" ? "Active" : "Inactive",
  createdBy: t.createdBy || "Super Admin",
  updatedOn: formatApiDate(t.updatedAt),
  modules: Array.isArray(t.modules) ? t.modules : [],
});

function buildMergedTemplates(
  rawApiTemplates: Record<string, unknown>[],
  apiUsers: Record<string, unknown>[] = []
): PermissionTemplate[] {
  const apiTemplates = rawApiTemplates.map(mapBackendTemplateToFrontend);

  let localTemplates: PermissionTemplate[] = [];
  let localUsers: Record<string, unknown>[] = [];
  if (typeof window !== "undefined") {
    try {
      localTemplates = JSON.parse(localStorage.getItem("system_permission_templates") || "[]");
    } catch { }
    try {
      localUsers = JSON.parse(localStorage.getItem("system_created_users") || "[]");
    } catch { }
  }

  const nameMap = new Map<string, PermissionTemplate>();
  mockPermissionTemplates.forEach((t) => {
    nameMap.set(t.name.trim().toLowerCase(), t);
  });
  localTemplates.forEach((t) => {
    if (t?.name) nameMap.set(t.name.trim().toLowerCase(), t);
  });
  apiTemplates.forEach((t) => {
    if (t?.name) nameMap.set(t.name.trim().toLowerCase(), t);
  });

  const uniqueTemplates = Array.from(nameMap.values());

  if (apiUsers.length === 0 && localUsers.length === 0) {
    return uniqueTemplates.length > 0 ? uniqueTemplates : mockPermissionTemplates;
  }

  const combinedUsers: any[] = [];
  const seenUserKeys = new Set<string>();
  const registerUser = (u: any) => {
    const key = (u.email || u.id || "").toString().trim().toLowerCase();
    if (!key || seenUserKeys.has(key)) return;
    seenUserKeys.add(key);
    combinedUsers.push(u);
  };
  apiUsers.forEach(registerUser);
  localUsers.forEach(registerUser);

  const validTemplateIds = new Set(uniqueTemplates.map((t) => t.id));
  const activeStaffUsers = combinedUsers.filter((u) => {
    const st = String(u.status || "ACTIVE").toUpperCase();
    if (st !== "ACTIVE") return false;
    const roleStr = `${u.designation || ""} ${u.roleTemplate || ""} ${u.permissionTemplate?.name || ""}`.toLowerCase();
    if (
      u.email === "admin@vtech.com" ||
      roleStr.includes("super admin") ||
      roleStr.includes("superadmin") ||
      roleStr.includes("organization admin")
    ) {
      return false;
    }
    return true;
  });

  const enrichedTemplates = uniqueTemplates.map((t) => {
    const tplNameLower = t.name.trim().toLowerCase();
    const liveCount = activeStaffUsers.filter((u) => {
      if (u.permissionTemplateId && validTemplateIds.has(u.permissionTemplateId)) {
        return u.permissionTemplateId === t.id;
      }
      const resolvedRole = (u.permissionTemplate?.name || u.roleTemplate || u.designation || "").trim().toLowerCase();
      return resolvedRole === tplNameLower;
    }).length;

    return {
      ...t,
      usersAssigned: Math.max(t.usersAssigned || 0, liveCount),
    };
  });

  return enrichedTemplates.length > 0 ? enrichedTemplates : mockPermissionTemplates;
}

function readInitialCachedTemplates(): PermissionTemplate[] {
  const cachedTpls = getCachedRolesData<{ ok: boolean; items: Record<string, unknown>[] }>(
    "permission-templates"
  );
  if (!cachedTpls || !cachedTpls.ok || cachedTpls.items.length === 0) {
    return [];
  }
  const cachedUsers = getCachedRolesData<{ ok: boolean; items: Record<string, unknown>[] }>(
    "users"
  );
  return buildMergedTemplates(cachedTpls.items, cachedUsers?.ok ? cachedUsers.items : []);
}

export function PermissionTemplates({ onViewChange, branchName }: PermissionTemplatesProps) {
  const user = useCRMStore((state) => state.user);
  const canCreateTemplate = hasActionPermission(user, "roles.create");
  const canEditTemplate = hasActionPermission(user, "roles.edit");
  const canDeleteTemplate = hasActionPermission(user, "roles.delete");
  const [templates, setTemplates] = useState<PermissionTemplate[]>(() =>
    readInitialCachedTemplates()
  );
  const [loading, setLoading] = useState(() => readInitialCachedTemplates().length === 0);
  const hasTemplatesRef = useRef(templates.length > 0);
  hasTemplatesRef.current = templates.length > 0;
  const skipNextSyncRef = useRef(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<PermissionTemplate | null>(null);

  const fetchTemplates = useCallback(
    async (forceRefresh = false, silent = false) => {
      try {
        if (!silent && !hasTemplatesRef.current) {
          setLoading(true);
        }

        const tplResult = await fetchRolesEndpointItems<Record<string, unknown>>(
          "permission-templates",
          "/permission-templates?limit=100",
          { forceRefresh }
        );
        const apiRawTemplates = tplResult.ok ? tplResult.items : [];

        // Render immediately using server-computed usersAssigned or any already-cached users.
        const cachedUsers = getCachedRolesData<{ ok: boolean; items: Record<string, unknown>[] }>(
          "users"
        );
        setTemplates(
          buildMergedTemplates(apiRawTemplates, cachedUsers?.ok ? cachedUsers.items : [])
        );
        setLoading(false);

        // Background reconcile (non-blocking) to include active user counts & warm User Matrix cache.
        if (!cachedUsers || forceRefresh) {
          const usersResult = await fetchRolesEndpointItems<Record<string, unknown>>(
            "users",
            "/users?limit=100",
            { forceRefresh }
          );
          if (usersResult.ok && usersResult.items.length > 0) {
            setTemplates(buildMergedTemplates(apiRawTemplates, usersResult.items));
          }
        }
      } catch (error) {
        console.error("Failed to fetch permission templates:", error);
        if (!hasTemplatesRef.current) {
          setTemplates(mockPermissionTemplates);
        }
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    fetchTemplates();

    const handleSync = () => {
      if (skipNextSyncRef.current) {
        skipNextSyncRef.current = false;
        return;
      }
      fetchTemplates(false, true);
    };
    if (typeof window !== "undefined") {
      window.addEventListener("permission_templates_updated", handleSync);
      window.addEventListener("system_users_updated", handleSync);
      window.addEventListener("users_updated", handleSync);
      return () => {
        window.removeEventListener("permission_templates_updated", handleSync);
        window.removeEventListener("system_users_updated", handleSync);
        window.removeEventListener("users_updated", handleSync);
      };
    }
  }, [fetchTemplates]);

  // Filters
  const filteredTemplates = useMemo(() => {
    return templates.filter((tpl) => {
      const matchesSearch =
        tpl.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tpl.description.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesStatus =
        statusFilter === "All" ||
        tpl.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [templates, searchQuery, statusFilter]);

  // Pagination
  const paginatedTemplates = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredTemplates.slice(start, start + itemsPerPage);
  }, [filteredTemplates, currentPage]);

  const totalPages = Math.ceil(filteredTemplates.length / itemsPerPage) || 1;

  const handleOpenAddModal = () => {
    setSelectedTemplate(null);
    setModalOpen(true);
  };

  const handleOpenEditModal = (tpl: PermissionTemplate) => {
    setSelectedTemplate(tpl);
    setModalOpen(true);
  };

  const handleOpenViewModal = (tpl: PermissionTemplate) => {
    setSelectedTemplate(tpl);
    setModalOpen(true);
  };

  const handleDuplicate = async (tpl: PermissionTemplate) => {
    try {
      const duplicated: PermissionTemplate = {
        ...tpl,
        id: `tpl-${Date.now()}`,
        name: `${tpl.name} (Copy)`,
        updatedOn: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }),
      };

      setTemplates((prev) => [duplicated, ...prev]);
      toast.success(`Template "${tpl.name}" duplicated successfully!`);

      if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(tpl.id)) {
        const dupRes = await apiFetch(
          `${ROLES_API_BASE_URL}/permission-templates/${tpl.id}/duplicate`,
          { method: "POST" }
        ).catch(() => null);
        if (dupRes && dupRes.ok) {
          invalidateRolesCache(["permission-templates"]);
          skipNextSyncRef.current = true;
          if (typeof window !== "undefined") {
            window.dispatchEvent(new Event("permission_templates_updated"));
          }
          await fetchTemplates(true, true);
        }
      }
    } catch (error) {
      toast.error("Network error while duplicating template.");
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (confirm(`Are you sure you want to delete template "${name}"?`)) {
      try {
        setTemplates((prev) => prev.filter((t) => t.id !== id && t.name !== name));
        if (typeof window !== "undefined") {
          try {
            const localList = JSON.parse(localStorage.getItem("system_permission_templates") || localStorage.getItem("crm_permission_templates") || "[]");
            const filtered = localList.filter((t: any) => t.id !== id && t.name !== name);
            localStorage.setItem("system_permission_templates", JSON.stringify(filtered));
            localStorage.setItem("crm_permission_templates", JSON.stringify(filtered));
          } catch (e) { }
        }

        if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
          await apiFetch(`${ROLES_API_BASE_URL}/permission-templates/${id}`, {
            method: "DELETE",
          }).catch(() => null);
        }

        invalidateRolesCache(["permission-templates"]);
        skipNextSyncRef.current = true;
        if (typeof window !== "undefined") {
          window.dispatchEvent(new Event("permission_templates_updated"));
        }
        toast.success(`Template "${name}" deleted.`);
        await fetchTemplates(true, true);
      } catch (error) {
        toast.error("Network error while deleting template.");
      }
    }
  };

  const handleSaveTemplate = async (saved: PermissionTemplate) => {
    const exists = templates.some((t) => t.id === saved.id || t.name.toLowerCase() === saved.name.toLowerCase());
    const payload = {
      name: saved.name,
      description: saved.description,
      color: saved.color,
      status: saved.status === "Active" ? "ACTIVE" : "INACTIVE",
      modules: saved.modules,
    };

    // 1. Instantly update LocalStorage & React component state so save feedback is immediate
    if (typeof window !== "undefined") {
      try {
        const savedList = JSON.parse(localStorage.getItem("system_permission_templates") || localStorage.getItem("crm_permission_templates") || "[]");
        const idx = savedList.findIndex((t: any) => t.id === saved.id || (t.name || "").toLowerCase() === saved.name.toLowerCase());
        if (idx !== -1) {
          savedList[idx] = saved;
        } else {
          savedList.unshift(saved);
        }
        localStorage.setItem("system_permission_templates", JSON.stringify(savedList));
        localStorage.setItem("crm_permission_templates", JSON.stringify(savedList));
      } catch (e) { }
    }

    setTemplates((prev) => {
      const idx = prev.findIndex((t) => t.id === saved.id || t.name.toLowerCase() === saved.name.toLowerCase());
      if (idx !== -1) {
        const updated = [...prev];
        updated[idx] = saved;
        return updated;
      }
      return [saved, ...prev];
    });

    setModalOpen(false);
    toast.success(`Template "${saved.name}" ${exists ? "updated" : "created"} successfully.`);

    trackSystemActivity({
      action: "SECURITY",
      entity: "Roles & Permissions",
      description: `${exists ? "Updated" : "Created"} permission template "${saved.name}" with ${saved.modules?.length || saved.totalModules || 0} enabled modules`,
      details: `Template status: ${saved.status || 'Active'} • Role color: ${saved.color || 'default'}`,
      branchName: "V-TECH SOLUTIONS",
    });

    // 2. Sync with backend API using auth headers & invalidate shared cache once persisted
    try {
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(saved.id);
      const url = exists && isUuid
        ? `${ROLES_API_BASE_URL}/permission-templates/${saved.id}`
        : `${ROLES_API_BASE_URL}/permission-templates`;
      const method = exists && isUuid ? "PUT" : "POST";

      const res = await apiFetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }).catch(() => null);

      if (res && res.ok) {
        const json = await res.json().catch(() => null);
        if (json?.success && json?.data && typeof window !== "undefined") {
          const synced = mapBackendTemplateToFrontend(json.data);
          try {
            const savedList = JSON.parse(localStorage.getItem("system_permission_templates") || "[]");
            const idx = savedList.findIndex(
              (t: any) => t.id === saved.id || t.id === synced.id || (t.name || "").toLowerCase() === synced.name.toLowerCase()
            );
            if (idx !== -1) savedList[idx] = synced;
            else savedList.unshift(synced);
            localStorage.setItem("system_permission_templates", JSON.stringify(savedList));
            localStorage.setItem("crm_permission_templates", JSON.stringify(savedList));
          } catch (e) { }
        }
        invalidateRolesCache(["permission-templates"]);
        skipNextSyncRef.current = true;
        if (typeof window !== "undefined") {
          window.dispatchEvent(new Event("permission_templates_updated"));
        }
        await fetchTemplates(true, true);
      }
    } catch (error) {
      console.warn("Backend template sync error:", error);
    }
  };

  if (loading && templates.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 space-y-3">
        <Loader2 className="h-8 w-8 text-blue-600 animate-spin" />
        <p className="text-xs text-slate-500 font-semibold">Loading Permission Templates...</p>
      </div>
    );
  }

  return (
    <div className="space-y-5 bg-[#f8f9fc]">
      {/* Header section */}
      <div>
        <h2 className="text-[18px] font-bold text-slate-800 tracking-tight">Permission Templates (List View)</h2>
        <p className="text-[11px] text-slate-400 font-semibold mt-0.5">
          View, search and manage all permission templates.
        </p>
      </div>

      {/* Filter and controls bar */}
      <div className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm flex flex-wrap justify-between items-center gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-600 focus:outline-none min-w-[120px]"
          >
            <option value="All">All Status</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>

          <div className="relative w-64">
            <input
              type="text"
              placeholder="Search templates..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-4 py-1.5 text-xs text-slate-700 placeholder-slate-400 focus:outline-none"
            />
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
          </div>
        </div>

        <div className="flex gap-2">
          {canCreateTemplate && (
            <label className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors shadow-sm cursor-pointer">
              <Upload className="h-3.5 w-3.5 text-slate-500" />
              <span>Import</span>
              <input
                type="file"
                accept=".csv,.xlsx,.xls,.json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = (evt) => {
                    try {
                      let importedItems: any[] = [];
                      if (file.name.endsWith(".json")) {
                        const parsed = JSON.parse(String(evt.target?.result || "[]"));
                        importedItems = Array.isArray(parsed) ? parsed : [parsed];
                      } else {
                        const data = new Uint8Array(evt.target?.result as ArrayBuffer);
                        const wb = XLSX.read(data, { type: "array" });
                        const ws = wb.Sheets[wb.SheetNames[0]];
                        importedItems = XLSX.utils.sheet_to_json(ws, { defval: "" });
                      }
                      const newTemplates = importedItems
                        .filter((r) => r.name || r.Name)
                        .map((r, idx) => ({
                          id: `tpl-imp-${Date.now()}-${idx}`,
                          name: String(r.name || r.Name).trim(),
                          description: String(r.description || r.Description || "Imported permission template"),
                          usersCount: Number(r.usersCount || r["Users Count"] || 0),
                          status: (r.status || r.Status || "Active") as "Active" | "Inactive",
                          updatedAt: new Date().toISOString().split("T")[0],
                          permissions: r.permissions || {},
                        }));
                      if (newTemplates.length === 0) {
                        toast.error("No valid templates found in file");
                        return;
                      }
                      setTemplates((prev: any[]) => [...newTemplates, ...prev]);
                      toast.success(`Imported ${newTemplates.length} permission template(s)`);
                    } catch {
                      toast.error("Failed to parse template file");
                    }
                  };
                  if (file.name.endsWith(".json")) reader.readAsText(file);
                  else reader.readAsArrayBuffer(file);
                }}
              />
            </label>
          )}
          <button
            onClick={() => {
              if (filteredTemplates.length === 0) {
                toast.info("No permission templates to export");
                return;
              }
              downloadCsv(
                `permission_templates_${new Date().toISOString().split("T")[0]}.csv`,
                ["Name", "Description", "Users Count", "Status", "Updated At"],
                filteredTemplates.map((t: any) => [
                  t.name,
                  t.description,
                  t.usersCount ?? 0,
                  t.status || "Active",
                  t.updatedAt || "",
                ])
              );
              toast.success(`Exported ${filteredTemplates.length} permission template(s) to CSV`);
            }}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors shadow-sm cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" />
            <span>Export</span>
          </button>
          {canCreateTemplate && (
            <button
              onClick={handleOpenAddModal}
              className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 transition-colors shadow shadow-indigo-500/10"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Template</span>
            </button>
          )}
        </div>
      </div>

      {/* Templates Data Table */}
      <div className="rounded-xl border border-slate-100 bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto w-full">
          <table className="w-full text-left border-collapse min-w-[950px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-[10px] font-bold text-slate-500 uppercase">
                <th className="py-2.5 px-4 w-12 text-center">#</th>
                <th className="py-2.5 px-4 w-44">Template Name</th>
                <th className="py-2.5 px-4">Description</th>
                <th className="py-2.5 px-4 text-center w-32">Total Modules</th>
                <th className="py-2.5 px-4 text-center w-32">Users Assigned</th>
                <th className="py-2.5 px-4 text-center w-24">Status</th>
                <th className="py-2.5 px-4 w-32">Created By</th>
                <th className="py-2.5 px-4 w-32">Updated On</th>
                <th className="py-2.5 px-4 text-center w-28">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {paginatedTemplates.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400 font-semibold">
                    No permission templates found.
                  </td>
                </tr>
              ) : (
                paginatedTemplates.map((tpl, idx) => (
                  <tr key={tpl.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3 px-4 text-center text-slate-400 font-semibold">
                      {(currentPage - 1) * itemsPerPage + idx + 1}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <div
                          className="h-2.5 w-2.5 rounded-full flex-shrink-0"
                          style={{ backgroundColor: tpl.color || "#635BDB" }}
                        />
                        <span className="font-bold text-slate-800">{tpl.name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-500 truncate max-w-xs" title={tpl.description}>
                      {tpl.description || "-"}
                    </td>
                    <td className="py-3 px-4 text-center font-bold text-slate-700">{tpl.totalModules}</td>
                    <td className="py-3 px-4 text-center font-bold text-slate-700">{tpl.usersAssigned}</td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={cn(
                          "inline-flex rounded-full px-2.5 py-0.5 text-[9.5px] font-bold",
                          tpl.status === "Active"
                            ? "bg-emerald-500/10 text-emerald-600"
                            : "bg-rose-500/10 text-rose-600"
                        )}
                      >
                        {tpl.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600 font-medium">{tpl.createdBy}</td>
                    <td className="py-3 px-4 text-slate-400 font-medium">{tpl.updatedOn}</td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => handleOpenViewModal(tpl)}
                          className="p-1 text-slate-400 hover:text-slate-600 rounded transition-colors"
                          title="View"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        {canEditTemplate && (
                          <button
                            onClick={() => handleOpenEditModal(tpl)}
                            className="p-1 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                            title="Edit"
                          >
                            <Edit className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {canCreateTemplate && (
                          <button
                            onClick={() => handleDuplicate(tpl)}
                            className="p-1 text-purple-600 hover:bg-purple-50 rounded transition-colors"
                            title="Duplicate"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {canDeleteTemplate && (
                          <button
                            onClick={() => handleDelete(tpl.id, tpl.name)}
                            className="p-1 text-rose-500 hover:bg-rose-50 rounded transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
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

        {/* Footer pagination */}
        <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs text-slate-500 bg-slate-50/50">
          <span>
            Showing {filteredTemplates.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0} to{" "}
            {Math.min(currentPage * itemsPerPage, filteredTemplates.length)} of {filteredTemplates.length} entries
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
              disabled={currentPage === 1}
              className="p-1 rounded border border-slate-200 bg-white disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span className="px-2 font-bold text-slate-700">
              {currentPage} / {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="p-1 rounded border border-slate-200 bg-white disabled:opacity-40"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Modal Wizard */}
      <TemplateFormModal
        isOpen={modalOpen}
        template={selectedTemplate}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveTemplate}
      />
    </div>
  );
}
