"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import {
  Shield,
  Search,
  Save,
  RotateCcw,
  Users,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  Target,
  MessageSquare,
  User as UserIcon,
  Calendar,
  GraduationCap,
  UsersRound,
  CreditCard,
  ClipboardList,
  BarChart3,
  Settings,
  CheckCircle2,
  XCircle,
  Info,
  ExternalLink,
  Edit,
  X,
  Filter,
  Lock,
  Loader2
} from "lucide-react";
import {
  PermissionTemplate,
  ModulePermissionDef,
  PermissionAction,
  SMART_MODULE_DEFS,
  mockPermissionTemplates
} from "@/mock/role-mock";
import { mockUsers } from "@/mock/user-mock";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useCRMStore } from "@/store/use-crm-store";
import { apiFetch } from "@/lib/api-client";
import {
  fetchRolesEndpointItems,
  getCachedRolesData,
  invalidateRolesCache,
  ROLES_API_BASE_URL,
} from "@/lib/roles-cache";
import { MatrixCheckbox, GranularActionsPanel } from "./permission-checkbox";
import {
  normalizeModuleName,
  arePermissionsDifferentFromTemplate,
  hasActionPermission,
  evaluateCatalogPermissionForUser,
  buildModuleDefsFromCatalog,
  applyPermissionSourceToDefs,
  serializeModulePermissionsPayload,
  toggleModuleVerbInDefs,
  toggleModuleActionKeyInDefs,
  toggleAllModulePermissionsInDefs,
  getModuleGrantedTotal,
  deriveActionVerb,
  MatrixCellState
} from "@/lib/use-permissions";

const parseCustomPermsValue = (val: any) => {
  if (typeof val === "string") {
    try {
      return JSON.parse(val);
    } catch {
      return null;
    }
  }
  return val;
};

const API_BASE_URL = ROLES_API_BASE_URL;

const BRANCH_NAME_MAP: Record<string, string> = {
  "7f258702-b58d-4e7c-b08f-710c359250aa": "V-TECH SOLUTIONS",
  "30cbc832-cff7-4e51-b566-2c4aa74aa0bc": "V-TECH SOLUTIONS",
  "7f97645c-3139-4f3d-b213-f7d2c4305305": "VVFGC",
  "5ef73fc7-4c86-497a-a1db-e0b3574ec6c6": "VVFGC",
  "d4c55123-12d7-4823-84a0-62e4aef67a31": "VSFGC",
  "9522bca4-e788-4dfb-bee9-932b37f62570": "VSFGC",
  "90784d06-bc70-405b-8869-b3ccb462cab2": "VSFGC",
  "branch-vvfgc": "VVFGC",
  "branch-vsfgc": "VSFGC",
  "v-tech": "V-TECH SOLUTIONS",
  "v-tech solutions": "V-TECH SOLUTIONS",
  "vtech": "V-TECH SOLUTIONS",
  "vg1": "VVFGC",
  "vg2": "VSFGC",
  "vg3": "V-TECH SOLUTIONS"
};

function mapBranchesFromItems(items: Record<string, unknown>[]): { id: string; name: string }[] {
  return items.map((b: any) => ({ id: b.id, name: b.branchName }));
}

function mapTemplatesFromItems(items: Record<string, unknown>[]): PermissionTemplate[] {
  const loadedTemplates: PermissionTemplate[] = items.map((t: any) => ({
    id: t.id,
    name: t.name,
    description: t.description || "",
    color: t.color || "#635BDB",
    status: t.status === "ACTIVE" ? "Active" : "Inactive",
    totalModules: t.totalModules || 0,
    usersAssigned: t.usersAssigned || 0,
    createdBy: t.createdBy || "System",
    updatedOn: t.updatedAt ? new Date(t.updatedAt).toLocaleDateString("en-GB") : "",
    modules: typeof t.modules === "string" ? JSON.parse(t.modules) : t.modules || []
  }));
  const combinedTplMap = new Map<string, PermissionTemplate>();
  mockPermissionTemplates.forEach((t) => combinedTplMap.set(t.name.trim().toLowerCase(), t));
  loadedTemplates.forEach((t) => combinedTplMap.set(t.name.trim().toLowerCase(), t));
  return Array.from(combinedTplMap.values());
}

function mapCatalogFromItems(items: Record<string, unknown>[] | null): ModulePermissionDef[] {
  return buildModuleDefsFromCatalog(items).map((d) => ({
    ...d,
    permissions: {},
    actionPermissions: {},
  })) as ModulePermissionDef[];
}

function mergeMatrixUsers(apiItems: Record<string, unknown>[]): UserRecord[] {
  let combinedUsers: UserRecord[] = [];
  if (apiItems.length > 0) {
    combinedUsers = apiItems.map((u: any) => {
      const tplName = u.permissionTemplate?.name || u.designation || "Staff";
      const fullName = `${u.firstName || ""} ${u.lastName || ""}`.trim() || u.name || u.email || "User";
      const rawB = u.branch?.branchName || u.branch?.name || u.branch || "V-TECH SOLUTIONS";
      const resolvedB = BRANCH_NAME_MAP[rawB] || rawB;
      return {
        id: u.id,
        name: fullName,
        firstName: u.firstName || fullName.split(" ")[0],
        lastName: u.lastName || fullName.split(" ").slice(1).join(" "),
        email: u.email || "",
        employeeId: u.employeeCode || u.employeeId || "EMP000",
        mobile: u.mobile || "",
        branch: resolvedB,
        branchId: u.branchId,
        designation: u.designation || "Staff",
        roleTemplate: tplName,
        permissionTemplateId: u.permissionTemplateId || u.permissionTemplate?.id,
        status: u.status === "INACTIVE" ? "Inactive" : "Active",
        customPermissions: parseCustomPermsValue(u.customPermissions)
      };
    });
  }

  if (typeof window !== "undefined") {
    try {
      const savedUsers = JSON.parse(localStorage.getItem("system_created_users") || "[]");
      savedUsers.forEach((su: any) => {
        const exists = combinedUsers.some(
          (u) => u.id === su.id || (su.email && u.email.toLowerCase() === su.email.toLowerCase())
        );
        if (!exists) {
          const fullName = su.name || `${su.firstName || ""} ${su.lastName || ""}`.trim() || "User";
          const rawB = su.branch || "V-TECH SOLUTIONS";
          const resolvedB = BRANCH_NAME_MAP[rawB] || rawB;
          combinedUsers.push({
            id: su.id || `usr-local-${Date.now()}`,
            name: fullName,
            firstName: su.firstName || fullName.split(" ")[0],
            lastName: su.lastName || fullName.split(" ").slice(1).join(" "),
            email: su.email || "",
            employeeId: su.employeeId || "EMP" + Math.floor(100 + Math.random() * 900),
            mobile: su.mobile || "",
            branch: resolvedB,
            branchId: su.branchId || "7f258702-b58d-4e7c-b08f-710c359250aa",
            designation: su.designation || su.roleTemplate || "Staff",
            roleTemplate: su.roleTemplate || su.designation || "Staff",
            permissionTemplateId: su.permissionTemplateId,
            status: su.status === "Inactive" ? "Inactive" : "Active",
            customPermissions: parseCustomPermsValue(su.customPermissions)
          });
        }
      });
    } catch (e) {
      console.error("Local storage users merge warning:", e);
    }
  }

  mockUsers.forEach((mu) => {
    const exists = combinedUsers.some(
      (u) => u.id === mu.id || (mu.email && u.email.toLowerCase() === mu.email.toLowerCase())
    );
    if (!exists) {
      combinedUsers.push({
        id: mu.id,
        name: mu.name,
        firstName: mu.name.split(" ")[0],
        lastName: mu.name.split(" ").slice(1).join(" "),
        email: mu.email,
        employeeId: mu.employeeId,
        mobile: mu.mobile,
        branch: mu.branch,
        designation: mu.designation,
        roleTemplate: mu.roleTemplate || mu.designation,
        status: mu.status as any,
        customPermissions: mu.customPermissions
      });
    }
  });

  return combinedUsers;
}

export interface UserRecord {
  id: string;
  name: string;
  firstName: string;
  lastName: string;
  email: string;
  employeeId: string;
  mobile: string;
  branch: string;
  branchId?: string;
  designation: string;
  roleTemplate: string;
  permissionTemplateId?: string;
  status: "Active" | "Inactive";
  customPermissions?: any;
}

// Map module names to Lucide icons
const MODULE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Dashboard: LayoutDashboard,
  WhatsApp: MessageSquare,
  "User Management": UsersRound,
  "Lead Management": Target,
  Leads: Target,
  Admissions: GraduationCap,
  Students: UsersRound,
  Finance: CreditCard,
  "Reports & Analytics": BarChart3,
  Reports: BarChart3,
  Masters: GraduationCap,
  "Academic Masters": GraduationCap,
  "Follow-ups": MessageSquare,
  Counseling: UserIcon,
  Meetings: Calendar,
  Documents: ClipboardList,
  Settings: Settings,
  "Branch Settings": Settings,
  "Roles & Permissions": Shield,
};

const ACTION_META: Record<PermissionAction, { label: string; color: string; activeColor: string; shortDesc: string }> = {
  view: { label: "View", color: "text-indigo-600 bg-indigo-50 border-indigo-200 font-extrabold", activeColor: "bg-indigo-600 border-indigo-600 text-white shadow-sm shadow-indigo-600/30", shortDesc: "Can see records" },
  create: { label: "Create", color: "text-emerald-600 bg-emerald-50 border-emerald-200 font-extrabold", activeColor: "bg-emerald-600 border-emerald-600 text-white shadow-sm shadow-emerald-600/30", shortDesc: "Can add new records" },
  edit: { label: "Edit", color: "text-amber-600 bg-amber-50 border-amber-200 font-extrabold", activeColor: "bg-amber-500 border-amber-500 text-white shadow-sm shadow-amber-500/30", shortDesc: "Can modify records" },
  delete: { label: "Delete", color: "text-rose-600 bg-rose-50 border-rose-200 font-extrabold", activeColor: "bg-rose-600 border-rose-600 text-white shadow-sm shadow-rose-600/30", shortDesc: "Can remove records" },
  assign: { label: "Assign", color: "text-purple-600 bg-purple-50 border-purple-200 font-extrabold", activeColor: "bg-purple-600 border-purple-600 text-white shadow-sm shadow-purple-600/30", shortDesc: "Can assign to others" },
  approve: { label: "Approve", color: "text-teal-600 bg-teal-50 border-teal-200 font-extrabold", activeColor: "bg-teal-600 border-teal-600 text-white shadow-sm shadow-teal-600/30", shortDesc: "Can approve actions" },
  export: { label: "Export", color: "text-sky-600 bg-sky-50 border-sky-200 font-extrabold", activeColor: "bg-sky-600 border-sky-600 text-white shadow-sm shadow-sky-600/30", shortDesc: "Can export data" },
  print: { label: "Print", color: "text-slate-700 bg-slate-100 border-slate-300 font-extrabold", activeColor: "bg-slate-700 border-slate-700 text-white shadow-sm shadow-slate-700/30", shortDesc: "Can print records" }
};

interface CatalogAuditItem {
  module: string;
  permissionName: string;
  actionKey: string;
  description?: string;
  allowed: boolean;
  templateAllowed: boolean;
  source: MatrixCellState;
}

const SOURCE_BADGE_META: Record<MatrixCellState, { label: string; className: string }> = {
  SUPER_ADMIN: { label: "Super Admin", className: "bg-indigo-100 text-indigo-700 border-indigo-200" },
  BRANCH_ADMIN: { label: "Branch Admin", className: "bg-indigo-100 text-indigo-700 border-indigo-200" },
  INHERITED: { label: "Inherited", className: "bg-slate-100 text-slate-600 border-slate-200" },
  CUSTOM_ALLOWED: { label: "Custom +", className: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  CUSTOM_DENIED: { label: "Custom Denied", className: "bg-rose-100 text-rose-700 border-rose-200" },
  NOT_GRANTED: { label: "Not Granted", className: "bg-slate-100 text-slate-400 border-slate-200" },
};

function PermCheckbox({
  action,
  checked,
  partial,
  disabled,
  onChange
}: {
  action: PermissionAction;
  checked: boolean;
  partial?: boolean;
  disabled?: boolean;
  onChange: () => void;
}) {
  const meta = ACTION_META[action] || {
    label: action,
    color: "text-slate-600 bg-slate-50 border-slate-200 font-bold",
    activeColor: "bg-indigo-600 border-indigo-600 text-white shadow-sm",
    shortDesc: `Can ${action}`
  };

  return (
    <MatrixCheckbox
      checked={checked}
      partial={partial}
      disabled={disabled}
      onClick={onChange}
      title={disabled ? `${checked ? "Granted" : "Not Granted"}: ${meta.label}` : meta.shortDesc}
    />
  );
}

function ModuleRow({
  mod,
  onToggle,
  onToggleAll,
  onToggleActionKey,
  onRevertActionKey,
  actionStates,
  isExpanded,
  onToggleExpand,
  isReadonly
}: {
  mod: ModulePermissionDef;
  onToggle: (action: PermissionAction) => void;
  onToggleAll: () => void;
  onToggleActionKey: (actionKey: string) => void;
  onRevertActionKey: (actionKey: string, templateAllowed: boolean) => void;
  actionStates: Map<string, { allowed: boolean; templateAllowed: boolean; source: MatrixCellState }>;
  isExpanded: boolean;
  onToggleExpand: () => void;
  isReadonly: boolean;
}) {
  if (!mod || !mod.module) return null;

  const Icon = MODULE_ICONS[mod.module] || Shield;
  const allowedActions = mod.allowedActions || [];
  const permissions = mod.permissions || {};
  const catalog = mod.catalogPermissions || [];
  const { granted, total } = getModuleGrantedTotal(mod);
  const isFullAccess = total > 0 && granted === total;
  const isNoAccess = granted === 0;

  return (
    <>
      <tr className={cn("transition-colors border-b border-slate-100 last:border-0", isExpanded ? "bg-[#eef4ff]/80" : "hover:bg-slate-50/60")}>
        <td className="py-3.5 pl-5 pr-3 w-56">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center flex-shrink-0">
              <Icon className="h-4 w-4 text-indigo-600" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-800">{mod.module}</p>
              <p className="text-[10px] text-slate-400 font-medium mt-0.5">{mod.subText || ""}</p>
            </div>
          </div>
        </td>

        <td className="py-3.5 px-3 w-28">
          <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-bold border ${
            isFullAccess
              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
              : isNoAccess
                ? "bg-slate-100 text-slate-500 border-slate-200"
                : "bg-indigo-50 text-indigo-700 border-indigo-200"
          }`}>
            {isFullAccess ? <CheckCircle2 className="h-3 w-3" /> : isNoAccess ? <XCircle className="h-3 w-3" /> : null}
            {isFullAccess ? "Full" : isNoAccess ? "None" : `${granted}/${total}`}
          </span>
        </td>

        {(Object.keys(ACTION_META) as PermissionAction[]).map((action) => {
          const isApplicable = allowedActions.includes(action);
          const matchingCatalog = catalog.filter(
            (p) => deriveActionVerb(p.actionKey, p.name) === action
          );
          const matchingEnabled = matchingCatalog.filter(
            (p) => Boolean(mod.actionPermissions?.[p.actionKey])
          ).length;
          const isPartial =
            matchingCatalog.length > 1 &&
            matchingEnabled > 0 &&
            matchingEnabled < matchingCatalog.length;
          const isChecked =
            matchingCatalog.length > 0
              ? matchingEnabled === matchingCatalog.length
              : Boolean(permissions[action]);

          return (
            <td key={action} className="py-3.5 px-2 text-center">
              {isApplicable ? (
                <div className="flex justify-center">
                  <PermCheckbox
                    action={action}
                    checked={isChecked}
                    partial={isPartial}
                    disabled={isReadonly}
                    onChange={() => onToggle(action)}
                  />
                </div>
              ) : (
                <div className="flex justify-center">
                  <span className="text-slate-300 font-bold text-sm">—</span>
                </div>
              )}
            </td>
          );
        })}

        {!isReadonly && (
          <td className="py-3.5 px-3 text-center">
            {allowedActions.length > 0 || catalog.length > 0 ? (
              <button
                type="button"
                onClick={onToggleAll}
                className={`text-[10px] font-bold px-2 py-1 rounded-lg border transition cursor-pointer ${
                  isFullAccess
                    ? "border-slate-200 text-slate-500 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200"
                    : "border-indigo-200 text-indigo-600 bg-indigo-50 hover:bg-indigo-100"
                }`}
              >
                {isFullAccess ? "Clear" : "All"}
              </button>
            ) : (
              <span className="text-slate-300 font-bold text-sm">—</span>
            )}
          </td>
        )}

        <td className="py-3.5 px-2 text-center w-10">
          {catalog.length > 0 ? (
            <button
              type="button"
              onClick={onToggleExpand}
              title={isExpanded ? "Hide actions" : `Show ${catalog.length} actions`}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer"
            >
              {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
          ) : null}
        </td>
      </tr>

      {isExpanded && catalog.length > 0 && (
        <tr>
          <td colSpan={isReadonly ? 11 : 12} className="p-0">
            <GranularActionsPanel
              moduleName={mod.module}
              catalog={catalog}
              actionPermissions={mod.actionPermissions}
              actionStates={actionStates}
              readonly={isReadonly}
              onToggleActionKey={onToggleActionKey}
              onRevertActionKey={onRevertActionKey}
            />
          </td>
        </tr>
      )}
    </>
  );
}

export function UserPermissionMatrix({
  onViewChange,
  branchName,
  userId
}: {
  onViewChange?: (view: string) => void;
  branchName?: string;
  userId?: string;
}) {
  const currentUser = useCRMStore((state) => state.user);
  const refreshSessionPermissions = useCRMStore((state) => state.refreshSessionPermissions);
  const activePanel = useCRMStore((state) => state.activePanel);
  const canEditMatrix =
    hasActionPermission(currentUser, "roles.edit") ||
    hasActionPermission(currentUser, "roles.approve");
  const userRole = (currentUser?.roleTemplate || currentUser?.designation || currentUser?.role || "").toLowerCase();
  const isSuperAdmin = activePanel === "SUPER_ADMIN" || userRole.includes("super") || currentUser?.email === "admin@vtech.com";
  const userBranchName = currentUser?.branchName || currentUser?.branch || "";

  const cachedUsersInit = getCachedRolesData<{ ok: boolean; items: Record<string, unknown>[] }>("users");
  const cachedBranchesInit = getCachedRolesData<{ ok: boolean; items: Record<string, unknown>[] }>("branches");
  const cachedTemplatesInit = getCachedRolesData<{ ok: boolean; items: Record<string, unknown>[] }>("permission-templates");
  const cachedModulesInit = getCachedRolesData<{ ok: boolean; items: Record<string, unknown>[] }>("system-modules");

  const initialUsers = useMemo(
    () => (cachedUsersInit?.ok && cachedUsersInit.items.length > 0 ? mergeMatrixUsers(cachedUsersInit.items) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const [usersList, setUsersList] = useState<UserRecord[]>(initialUsers);
  const [loadingUsers, setLoadingUsers] = useState(() => initialUsers.length === 0);
  const [selectedUserId, setSelectedUserId] = useState<string>(() => {
    if (userId && initialUsers.length > 0) {
      const match = initialUsers.find(
        (u) => u.id === userId || u.email?.toLowerCase() === userId?.toLowerCase()
      );
      if (match) return match.id;
    }
    return userId || initialUsers[0]?.id || "";
  });
  const [userSearchQuery, setUserSearchQuery] = useState("");
  const [branchFilter, setBranchFilter] = useState(() => (!isSuperAdmin && userBranchName ? userBranchName : "all"));

  useEffect(() => {
    if (!isSuperAdmin && userBranchName) {
      setBranchFilter(userBranchName);
    }
  }, [isSuperAdmin, userBranchName]);

  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [branchesList, setBranchesList] = useState<{ id: string; name: string }[]>(() =>
    cachedBranchesInit?.ok ? mapBranchesFromItems(cachedBranchesInit.items) : []
  );
  const [backendTemplates, setBackendTemplates] = useState<PermissionTemplate[]>(() =>
    cachedTemplatesInit?.ok ? mapTemplatesFromItems(cachedTemplatesInit.items) : []
  );
  const [backendModules, setBackendModules] = useState<ModulePermissionDef[]>(() =>
    cachedModulesInit?.ok && cachedModulesInit.items.length > 0
      ? mapCatalogFromItems(cachedModulesInit.items)
      : []
  );

  const [activeTab, setActiveTab] = useState<"matrix" | "access" | "custom" | "summary">("matrix");
  const [moduleSearchQuery, setModuleSearchQuery] = useState("");
  const [expandedMatrixModules, setExpandedMatrixModules] = useState<Set<string>>(new Set());
  const [summaryFilter, setSummaryFilter] = useState<"granted" | "all">("granted");
  const [isEditing, setIsEditing] = useState(false);
  const [isChangeTemplateOpen, setIsChangeTemplateOpen] = useState(false);

  const hasUsersRef = useRef(usersList.length > 0);
  hasUsersRef.current = usersList.length > 0;
  const isEditingRef = useRef(isEditing);
  isEditingRef.current = isEditing;
  const skipNextSyncRef = useRef(false);

  // Helper to match branch flexibly
  const matchBranchStr = (uBranch?: string, filter?: string) => {
    if (!filter || filter === "all" || filter === "All" || filter === "All Branches") return true;
    if (!uBranch) return true;
    const resolvedU = BRANCH_NAME_MAP[uBranch] || uBranch;
    const resolvedF = BRANCH_NAME_MAP[filter] || filter;
    const b1 = resolvedU.toLowerCase().replace(/branch/g, "").trim();
    const b2 = resolvedF.toLowerCase().replace(/branch/g, "").trim();
    return b1.includes(b2) || b2.includes(b1);
  };

  // Fetch initial data in parallel with shared client caching: Users, Branches, Permission Templates, System Modules
  const loadData = useCallback(async (forceRefresh = false, silent = false) => {
    try {
      if (!silent && !hasUsersRef.current) {
        setLoadingUsers(true);
      }

      const [usersResult, branchesResult, templatesResult, modulesResult] = await Promise.all([
        fetchRolesEndpointItems<Record<string, unknown>>("users", "/users?limit=100", { forceRefresh }),
        fetchRolesEndpointItems<Record<string, unknown>>("branches", "/branches?limit=100", { forceRefresh }),
        fetchRolesEndpointItems<Record<string, unknown>>(
          "permission-templates",
          "/permission-templates?limit=100",
          { forceRefresh }
        ),
        fetchRolesEndpointItems<Record<string, unknown>>(
          "system-modules",
          "/system-modules?limit=200",
          { forceRefresh }
        ),
      ]);

      if (branchesResult.ok && branchesResult.items.length > 0) {
        setBranchesList(mapBranchesFromItems(branchesResult.items));
      }

      setBackendTemplates(
        mapTemplatesFromItems(templatesResult.ok ? templatesResult.items : [])
      );

      const apiMods =
        modulesResult.ok && modulesResult.items.length > 0 ? modulesResult.items : null;
      setBackendModules(mapCatalogFromItems(apiMods));

      const combinedUsers = mergeMatrixUsers(usersResult.ok ? usersResult.items : []);
      setUsersList(combinedUsers);

      if (combinedUsers.length > 0) {
        setSelectedUserId((prevSelected) => {
          if (userId) {
            const match = combinedUsers.find(
              (u) => u.id === userId || u.email?.toLowerCase() === userId?.toLowerCase()
            );
            return match ? match.id : combinedUsers[0].id;
          }
          if (prevSelected && combinedUsers.some((u) => u.id === prevSelected)) {
            return prevSelected;
          }
          return combinedUsers[0].id;
        });
      }
    } catch (error) {
      console.error("Failed to load user permission matrix data:", error);
    } finally {
      setLoadingUsers(false);
    }
  }, [userId]);

  useEffect(() => {
    loadData();
    const handleSync = () => {
      if (skipNextSyncRef.current) {
        skipNextSyncRef.current = false;
        return;
      }
      if (!isEditingRef.current) {
        loadData(true, true);
      }
    };
    if (typeof window !== "undefined") {
      window.addEventListener("system_users_updated", handleSync);
      window.addEventListener("permission_templates_updated", handleSync);
      return () => {
        window.removeEventListener("system_users_updated", handleSync);
        window.removeEventListener("permission_templates_updated", handleSync);
      };
    }
  }, [loadData]);

  useEffect(() => {
    if (userId && usersList.length > 0) {
      const match = usersList.find((u) => u.id === userId || u.email?.toLowerCase() === userId?.toLowerCase());
      if (match) {
        setSelectedUserId(match.id);
      }
    }
  }, [userId, usersList]);

  // Selected User Object
  const selectedUser = useMemo(
    () => usersList.find((u) => u.id === selectedUserId) || usersList[0],
    [usersList, selectedUserId]
  );

  const selectedMatchingTemplate = useMemo(() => {
    if (!selectedUser) return undefined;
    return (
      backendTemplates.find((t) => selectedUser.permissionTemplateId && t.id === selectedUser.permissionTemplateId) ||
      backendTemplates.find((t) => t.name.toLowerCase().trim() === (selectedUser.roleTemplate || "").toLowerCase().trim())
    );
  }, [selectedUser, backendTemplates]);

  const selectedRoleMeta = useMemo(() => {
    if (!selectedUser) {
      return { isSuperAdminTarget: false, isFullBranchAdmin: false, customDiff: { isCustomized: false, diffCount: 0 }, effectiveCustomPerms: null as any };
    }
    const roleLower = `${selectedUser.roleTemplate || ""} ${selectedUser.designation || ""}`.toLowerCase();
    const isSuperAdminTarget =
      selectedUser.email === "admin@vtech.com" ||
      roleLower.includes("super admin") ||
      roleLower.includes("superadmin") ||
      roleLower.includes("organization admin");
    const tplMods = Array.isArray(selectedMatchingTemplate?.modules) ? selectedMatchingTemplate.modules : [];
    const isFullBranchAdmin =
      !isSuperAdminTarget &&
      (roleLower.includes("branch admin") || roleLower.includes("branch manager")) &&
      (!selectedMatchingTemplate || tplMods.length <= 4);

    let effectiveCustomPerms: any = parseCustomPermsValue(selectedUser.customPermissions);
    if (effectiveCustomPerms === undefined && typeof window !== "undefined") {
      try {
        const stored =
          localStorage.getItem(`user_perms_${selectedUser.id}`) ||
          (selectedUser.email ? localStorage.getItem(`user_perms_${selectedUser.email.toLowerCase()}`) : null);
        if (stored) effectiveCustomPerms = JSON.parse(stored);
      } catch (e) {}
    }

    const customDiff = arePermissionsDifferentFromTemplate(effectiveCustomPerms, tplMods, isFullBranchAdmin);
    return { isSuperAdminTarget, isFullBranchAdmin, customDiff, effectiveCustomPerms };
  }, [selectedUser, selectedMatchingTemplate]);

  // Derive full effective permission modules for selected user (template + explicit overrides)
  const currentModules: ModulePermissionDef[] = useMemo(() => {
    const baseCatalog =
      backendModules && backendModules.length > 0
        ? backendModules
        : buildModuleDefsFromCatalog(null).map((d) => ({ ...d, permissions: {}, actionPermissions: {} }));

    if (!selectedUser) {
      return baseCatalog.map((def) => ({ ...def, permissions: {}, actionPermissions: {} }));
    }

    const tplMods = selectedMatchingTemplate?.modules
      ? Array.isArray(selectedMatchingTemplate.modules)
        ? selectedMatchingTemplate.modules
        : []
      : null;

    const customSource = selectedRoleMeta.customDiff.isCustomized
      ? selectedRoleMeta.effectiveCustomPerms
      : null;

    const evalTargetUser = {
      ...selectedUser,
      role: selectedRoleMeta.isSuperAdminTarget ? "SUPER_ADMIN" : selectedUser.designation,
      permissionTemplate: selectedMatchingTemplate
        ? { id: selectedMatchingTemplate.id, name: selectedMatchingTemplate.name, modules: tplMods }
        : undefined,
      customPermissions: customSource,
    };

    const hydratedFallback = applyPermissionSourceToDefs(
      baseCatalog.map((d) => ({
        module: d.module,
        subText: d.subText,
        allowedActions: d.allowedActions,
        catalogPermissions: d.catalogPermissions || [],
      })),
      customSource || tplMods,
      {
        isFullAccess:
          selectedRoleMeta.isSuperAdminTarget ||
          (selectedRoleMeta.isFullBranchAdmin && !selectedRoleMeta.customDiff.isCustomized),
        defaultToView: false,
      }
    );

    return baseCatalog.map((def, idx) => {
      const catalog = def.catalogPermissions || [];
      const fallbackItem = hydratedFallback[idx];
      if (catalog.length === 0) {
        return {
          ...def,
          permissions: fallbackItem?.permissions || {},
          actionPermissions: fallbackItem?.actionPermissions || {},
        };
      }

      const actionPermissions: Record<string, boolean> = {};
      catalog.forEach((cat) => {
        const res = evaluateCatalogPermissionForUser(
          evalTargetUser,
          cat.actionKey,
          def.module,
          tplMods
        );
        actionPermissions[cat.actionKey] = res.allowed;
      });

      const permissionsObj: Partial<Record<PermissionAction, boolean>> = {};
      def.allowedActions.forEach((action) => {
        const sameVerb = catalog.filter(
          (p) => deriveActionVerb(p.actionKey, p.name) === action
        );
        if (sameVerb.length > 0) {
          permissionsObj[action] = sameVerb.every((p) => actionPermissions[p.actionKey]);
        } else {
          permissionsObj[action] = Boolean(fallbackItem?.permissions?.[action]);
        }
      });

      return {
        ...def,
        permissions: permissionsObj,
        actionPermissions,
      };
    });
  }, [selectedUser, selectedMatchingTemplate, selectedRoleMeta, backendModules]);

  // Local draft modules while editing
  const [localModules, setLocalModules] = useState<ModulePermissionDef[]>([]);

  const displayModules = useMemo(() => {
    if (isEditing && localModules.length > 0) return localModules;
    return currentModules;
  }, [isEditing, localModules, currentModules]);

  const filteredModules = useMemo(() =>
    displayModules.filter(
      (m) =>
        m && m.module && (
          m.module.toLowerCase().includes(moduleSearchQuery.toLowerCase()) ||
          (m.subText && m.subText.toLowerCase().includes(moduleSearchQuery.toLowerCase()))
        )
    ),
    [displayModules, moduleSearchQuery]
  );

  // Filter Users in Sidebar
  const filteredUsers = useMemo(() => {
    const loggedInUser = useCRMStore.getState().user;
    const activePanel = useCRMStore.getState().activePanel;
    const isSuperAdmin =
      activePanel === "SUPER_ADMIN" ||
      loggedInUser?.email === "admin@vtech.com" ||
      loggedInUser?.designation?.toLowerCase().includes("super admin") ||
      loggedInUser?.roleTemplate?.toLowerCase().includes("super admin");

    return usersList.filter((u) => {
      if (!isSuperAdmin) {
        const targetRoleStr = `${u.designation || ''} ${u.roleTemplate || ''}`.toLowerCase();
        if (targetRoleStr.includes("super admin") || targetRoleStr.includes("superadmin") || (u.email && u.email.toLowerCase() === "admin@vtech.com")) {
          return false;
        }

        const loggedInEmail = loggedInUser?.email?.toLowerCase().trim();
        const loggedInId = loggedInUser?.id;
        const loggedInName = loggedInUser?.name ? loggedInUser.name.toLowerCase().trim() : `${loggedInUser?.firstName || ''} ${loggedInUser?.lastName || ''}`.trim().toLowerCase();
        const loggedInEmpId = (loggedInUser?.employeeId || loggedInUser?.employeeCode)?.toLowerCase().trim();

        const uEmail = u.email?.toLowerCase().trim();
        const uId = u.id;
        const uName = u.name?.toLowerCase().trim();
        const uEmpId = u.employeeId?.toLowerCase().trim();

        const isSelf = Boolean(
          (loggedInId && uId === loggedInId) ||
          (loggedInEmail && uEmail && loggedInEmail !== "-" && uEmail === loggedInEmail) ||
          (loggedInName && uName && loggedInName !== "user" && uName === loggedInName) ||
          (loggedInEmpId && uEmpId && uEmpId === loggedInEmpId)
        );

        if (isSelf) return false;
      }

      const q = userSearchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.employeeId.toLowerCase().includes(q) ||
        u.designation.toLowerCase().includes(q) ||
        u.roleTemplate.toLowerCase().includes(q);

      const matchesBranch = matchBranchStr(u.branch, branchFilter);

      const matchesRole =
        roleFilter === "all" ||
        roleFilter === "All" ||
        roleFilter === "All Templates" ||
        u.roleTemplate.toLowerCase().includes(roleFilter.toLowerCase()) ||
        u.designation.toLowerCase().includes(roleFilter.toLowerCase());

      const matchesStatus =
        statusFilter === "all" ||
        statusFilter === "All" ||
        statusFilter === "All Status" ||
        u.status.toLowerCase() === statusFilter.toLowerCase();

      return matchesSearch && matchesBranch && matchesRole && matchesStatus;
    });
  }, [usersList, userSearchQuery, branchFilter, roleFilter, statusFilter]);

  // Sidebar User Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;
  const totalUsersCount = filteredUsers.length;
  const totalPages = Math.max(1, Math.ceil(totalUsersCount / pageSize));

  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalUsersCount);

  const paginatedUsers = useMemo(() => {
    return filteredUsers.slice(startIndex, endIndex);
  }, [filteredUsers, startIndex, endIndex]);

  const pageNumbers = useMemo(() => {
    const pages: (number | string)[] = [];
    if (totalPages <= 5) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1, 2, 3, 4, "...", totalPages);
    }
    return pages;
  }, [totalPages]);

  const cloneCurrentModulesForEdit = useCallback((): ModulePermissionDef[] => {
    return JSON.parse(JSON.stringify(currentModules));
  }, [currentModules]);

  // Toggle permission verb checkbox
  const handleToggle = (moduleName: string, action: PermissionAction) => {
    if (!isEditing) return;
    setLocalModules((prev) => toggleModuleVerbInDefs(prev, moduleName, action));
  };

  // Toggle all permissions in a module row
  const handleToggleAllModule = (moduleName: string) => {
    if (!isEditing) return;
    setLocalModules((prev) => toggleAllModulePermissionsInDefs(prev, moduleName));
  };

  // Toggle individual granular DB actionKey
  const handleToggleActionKey = (moduleName: string, actionKey: string) => {
    if (!isEditing) return;
    setLocalModules((prev) => toggleModuleActionKeyInDefs(prev, moduleName, actionKey));
  };

  // Revert individual actionKey back to its template baseline value
  const handleRevertActionKey = (moduleName: string, actionKey: string, templateAllowed: boolean) => {
    if (!canEditMatrix) return;
    const cleanKey = (actionKey || "").toLowerCase().trim();
    const base = isEditing && localModules.length > 0 ? localModules : cloneCurrentModulesForEdit();
    if (!isEditing) setIsEditing(true);

    setLocalModules(
      base.map((mod) => {
        if (mod.module !== moduleName) return mod;
        const catalog = mod.catalogPermissions || [];
        const updatedActionPerms = {
          ...(mod.actionPermissions || {}),
          [cleanKey]: templateAllowed,
        };
        const targetMeta = catalog.find((p) => p.actionKey === cleanKey);
        const mappedVerb = deriveActionVerb(cleanKey, targetMeta?.name);
        const updatedPerms = { ...mod.permissions };

        if (mappedVerb) {
          const sameVerb = catalog.filter(
            (p) => deriveActionVerb(p.actionKey, p.name) === mappedVerb
          );
          updatedPerms[mappedVerb] =
            sameVerb.length > 0
              ? sameVerb.every((p) => updatedActionPerms[p.actionKey])
              : templateAllowed;
        }

        return {
          ...mod,
          permissions: updatedPerms,
          actionPermissions: updatedActionPerms,
        };
      })
    );
  };

  // Toggle view access in Module Access tab (auto-enters edit mode if needed)
  const handleToggleModuleViewAccess = (moduleName: string) => {
    if (!canEditMatrix) return;
    const base = isEditing && localModules.length > 0 ? localModules : cloneCurrentModulesForEdit();
    if (!isEditing) setIsEditing(true);

    setLocalModules(
      base.map((mod) => {
        if (mod.module !== moduleName) return mod;
        const catalog = mod.catalogPermissions || [];
        const viewActions = catalog.filter(
          (p) => deriveActionVerb(p.actionKey, p.name) === "view"
        );
        const currentlyViewAllowed =
          viewActions.length > 0
            ? viewActions.some((p) => Boolean(mod.actionPermissions?.[p.actionKey]))
            : Boolean(mod.permissions?.view);
        const nextViewState = !currentlyViewAllowed;

        const updatedActionPerms = { ...(mod.actionPermissions || {}) };
        if (viewActions.length > 0) {
          viewActions.forEach((p) => {
            updatedActionPerms[p.actionKey] = nextViewState;
          });
        }
        // When blocking module access, keep view explicitly false; other keys untouched so custom/template audit stays explicit
        return {
          ...mod,
          permissions: { ...mod.permissions, view: nextViewState },
          actionPermissions: updatedActionPerms,
        };
      })
    );
  };

  const handleStartEdit = () => {
    setLocalModules(cloneCurrentModulesForEdit());
    setIsEditing(true);
  };

  const syncUserPermissionsToStorage = (userId: string, userObj: any, modules: any) => {
    if (typeof window === "undefined") return;
    try {
      if (modules) {
        localStorage.setItem(`user_perms_${userId}`, JSON.stringify(modules));
        if (userObj.email) {
          localStorage.setItem(`user_perms_${userObj.email.toLowerCase()}`, JSON.stringify(modules));
        }
      } else {
        localStorage.removeItem(`user_perms_${userId}`);
        if (userObj.email) {
          localStorage.removeItem(`user_perms_${userObj.email.toLowerCase()}`);
        }
      }

      const savedUsers = JSON.parse(localStorage.getItem("system_created_users") || "[]");
      const updatedList = savedUsers.map((u: any) => {
        if (u.id === userId || (userObj.email && u.email?.toLowerCase() === userObj.email.toLowerCase())) {
          return {
            ...u,
            ...userObj,
            customPermissions: modules
          };
        }
        return u;
      });

      const exists = savedUsers.some(
        (u: any) => u.id === userId || (userObj.email && u.email?.toLowerCase() === userObj.email.toLowerCase())
      );
      if (!exists) {
        updatedList.push({ ...userObj, customPermissions: modules });
      }

      localStorage.setItem("system_created_users", JSON.stringify(updatedList));
      window.dispatchEvent(new Event("user_permissions_updated"));
    } catch (e) {
      console.error("Storage permission sync error:", e);
    }
  };

  const handleSave = async () => {
    if (!selectedUser) return;

    const tplMods = selectedMatchingTemplate?.modules
      ? Array.isArray(selectedMatchingTemplate.modules)
        ? selectedMatchingTemplate.modules
        : []
      : [];
    const serializedLocal = serializeModulePermissionsPayload(localModules);
    const diff = arePermissionsDifferentFromTemplate(
      serializedLocal,
      tplMods,
      selectedRoleMeta.isFullBranchAdmin
    );
    const nextCustomPermissions = diff.isCustomized ? serializedLocal : null;

    // Extract enabled module keys for dynamic sidebar permission matching
    const customPermKeys = localModules
      .filter((m) => getModuleGrantedTotal(m).granted > 0)
      .map((m) => (m.module || "").toLowerCase().trim());

    const updatedUserObj = {
      ...selectedUser,
      customPermissions: nextCustomPermissions,
      allowedModules: nextCustomPermissions ? customPermKeys : null
    };

    setUsersList((prev) =>
      prev.map((u) => (u.id === selectedUser.id ? updatedUserObj : u))
    );

    syncUserPermissionsToStorage(selectedUser.id, updatedUserObj, nextCustomPermissions);

    if (currentUser) {
      const cId = currentUser.id;
      const cEmail = (currentUser.email || "").toLowerCase();
      const cName = (currentUser.name || `${currentUser.firstName || ''} ${currentUser.lastName || ''}`).trim().toLowerCase();

      const targetEmail = (selectedUser.email || "").toLowerCase();
      const targetName = (selectedUser.name || `${selectedUser.firstName || ''} ${selectedUser.lastName || ''}`).trim().toLowerCase();

      if (cId === selectedUser.id || (targetEmail && cEmail === targetEmail) || (targetName && cName === targetName)) {
        useCRMStore.getState().updateUserPermissionsAndRole(updatedUserObj);
      }
    }

    setIsEditing(false);

    try {
      const res = await apiFetch(`${API_BASE_URL}/users/${selectedUser.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customPermissions: nextCustomPermissions })
      }).catch(() => null);

      if (res && res.ok) {
        toast.success(
          nextCustomPermissions
            ? `Custom permissions updated for ${selectedUser.name}!`
            : `Permissions match "${selectedUser.roleTemplate}" defaults — saved!`
        );
        invalidateRolesCache(["users"]);
        refreshSessionPermissions(true);
        skipNextSyncRef.current = true;
        if (typeof window !== "undefined") {
          window.dispatchEvent(new Event("system_users_updated"));
        }
      } else {
        const errJson = res ? await res.json().catch(() => null) : null;
        toast.warning(errJson?.message || "Saved locally, but backend permission sync returned an error.");
      }
    } catch (error) {
      console.warn("Save permissions server error (saved locally):", error);
    }
  };

  const handleDiscard = () => {
    setIsEditing(false);
    setLocalModules([]);
    toast.info("Changes discarded.");
  };

  const handleResetToTemplate = async () => {
    if (!selectedUser) return;
    const updatedUserObj = { ...selectedUser, customPermissions: null, allowedModules: null };

    setUsersList((prev) =>
      prev.map((u) => (u.id === selectedUser.id ? updatedUserObj : u))
    );

    syncUserPermissionsToStorage(selectedUser.id, updatedUserObj, null);

    if (currentUser && (currentUser.id === selectedUser.id || currentUser.email === selectedUser.email)) {
      useCRMStore.getState().updateUserPermissionsAndRole(updatedUserObj);
    }

    setIsEditing(false);
    setLocalModules([]);

    try {
      const res = await apiFetch(`${API_BASE_URL}/users/${selectedUser.id}/reset-permissions`, {
        method: "POST",
      }).catch(() => null);
      if (res && res.ok) {
        toast.success(`Reset permissions for ${selectedUser.name} to template defaults.`);
        invalidateRolesCache(["users"]);
        refreshSessionPermissions(true);
        skipNextSyncRef.current = true;
        if (typeof window !== "undefined") {
          window.dispatchEvent(new Event("system_users_updated"));
        }
      } else {
        toast.warning(`Reset locally, but backend reset returned an error.`);
      }
    } catch (error) {
      console.warn("Reset permissions server error (reset locally):", error);
    }
  };

  const handleChangeRoleTemplate = async (templateObj: PermissionTemplate) => {
    if (!selectedUser) return;

    const updatedUserObj = {
      ...selectedUser,
      permissionTemplateId: templateObj.id,
      roleTemplate: templateObj.name,
      designation: templateObj.name,
      customPermissions: null,
      allowedModules: null
    };

    setUsersList((prev) =>
      prev.map((u) => (u.id === selectedUser.id ? updatedUserObj : u))
    );

    syncUserPermissionsToStorage(selectedUser.id, updatedUserObj, null);

    if (currentUser && (currentUser.id === selectedUser.id || currentUser.email === selectedUser.email)) {
      useCRMStore.getState().updateUserPermissionsAndRole(updatedUserObj);
    }

    setIsEditing(false);
    setLocalModules([]);
    setIsChangeTemplateOpen(false);

    try {
      const res = await apiFetch(`${API_BASE_URL}/users/${selectedUser.id}/assign-template`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ templateId: templateObj.id })
      }).catch(() => null);
      if (res && res.ok) {
        toast.success(`Assigned role & permissions "${templateObj.name}" to ${selectedUser.name}!`);
        invalidateRolesCache(["users", "permission-templates"]);
        refreshSessionPermissions(true);
        skipNextSyncRef.current = true;
        if (typeof window !== "undefined") {
          window.dispatchEvent(new Event("system_users_updated"));
          window.dispatchEvent(new Event("permission_templates_updated"));
        }
      } else {
        toast.warning(`Template updated locally, but backend assign returned an error.`);
      }
    } catch (error) {
      console.warn("Assign template server error (updated locally):", error);
    }
  };

  // Evaluation map across all catalog permissions for the current live view/draft
  const {
    evaluationByModule,
    catalogAuditItems,
    summaryMetrics,
  } = useMemo(() => {
    const modMap = new Map<string, Map<string, { allowed: boolean; templateAllowed: boolean; source: MatrixCellState }>>();
    const auditList: CatalogAuditItem[] = [];

    let inheritedCount = 0;
    let customAllowedCount = 0;
    let customDeniedCount = 0;
    let effectiveGrantedCount = 0;
    let totalCatalogCount = 0;

    if (!selectedUser) {
      return {
        evaluationByModule: modMap,
        catalogAuditItems: auditList,
        summaryMetrics: { totalCatalogCount, inheritedCount, customAllowedCount, customDeniedCount, effectiveGrantedCount },
      };
    }

    const tplMods = selectedMatchingTemplate?.modules
      ? Array.isArray(selectedMatchingTemplate.modules)
        ? selectedMatchingTemplate.modules
        : []
      : null;

    const liveCustom = isEditing
      ? serializeModulePermissionsPayload(localModules)
      : selectedRoleMeta.customDiff.isCustomized
      ? selectedRoleMeta.effectiveCustomPerms
      : null;

    const evalUser = {
      ...selectedUser,
      role: selectedRoleMeta.isSuperAdminTarget ? "SUPER_ADMIN" : selectedUser.designation,
      permissionTemplate: selectedMatchingTemplate
        ? { id: selectedMatchingTemplate.id, name: selectedMatchingTemplate.name, modules: tplMods }
        : undefined,
      customPermissions: liveCustom,
    };

    displayModules.forEach((mod) => {
      const innerMap = new Map<string, { allowed: boolean; templateAllowed: boolean; source: MatrixCellState }>();
      const catalog = mod.catalogPermissions || [];
      catalog.forEach((cat) => {
        totalCatalogCount += 1;
        const evalRes = evaluateCatalogPermissionForUser(
          evalUser,
          cat.actionKey,
          mod.module,
          tplMods
        );
        innerMap.set(cat.actionKey, evalRes);
        if (evalRes.allowed) effectiveGrantedCount += 1;
        if (evalRes.source === "INHERITED" || evalRes.source === "SUPER_ADMIN" || evalRes.source === "BRANCH_ADMIN") {
          inheritedCount += 1;
        } else if (evalRes.source === "CUSTOM_ALLOWED") {
          customAllowedCount += 1;
        } else if (evalRes.source === "CUSTOM_DENIED") {
          customDeniedCount += 1;
        }
        auditList.push({
          module: mod.module,
          permissionName: cat.name,
          actionKey: cat.actionKey,
          description: cat.description,
          ...evalRes,
        });
      });
      modMap.set(mod.module, innerMap);
    });

    return {
      evaluationByModule: modMap,
      catalogAuditItems: auditList,
      summaryMetrics: {
        totalCatalogCount,
        inheritedCount,
        customAllowedCount,
        customDeniedCount,
        effectiveGrantedCount,
      },
    };
  }, [displayModules, selectedUser, selectedMatchingTemplate, selectedRoleMeta, isEditing, localModules]);

  const customOverrideItems = useMemo(
    () =>
      catalogAuditItems.filter(
        (item) => item.source === "CUSTOM_ALLOWED" || item.source === "CUSTOM_DENIED"
      ),
    [catalogAuditItems]
  );

  // Stats
  const totalEnabled = useMemo(() => {
    return displayModules.reduce((acc, m) => acc + getModuleGrantedTotal(m).granted, 0);
  }, [displayModules]);

  const totalPossible = useMemo(() => {
    return displayModules.reduce((acc, m) => acc + getModuleGrantedTotal(m).total, 0);
  }, [displayModules]);

  const hasCustomPermissions = useMemo(() => {
    if (isEditing) {
      const tplMods = Array.isArray(selectedMatchingTemplate?.modules) ? selectedMatchingTemplate.modules : [];
      return arePermissionsDifferentFromTemplate(
        serializeModulePermissionsPayload(localModules),
        tplMods,
        selectedRoleMeta.isFullBranchAdmin
      ).isCustomized;
    }
    return selectedRoleMeta.customDiff.isCustomized;
  }, [isEditing, localModules, selectedMatchingTemplate, selectedRoleMeta]);

  return (
    <div className="space-y-5 bg-[#f8f9fc] min-h-screen pb-10">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* ─── LEFT SIDEBAR: Users List ─────────────────────────────── */}
        <div className="xl:col-span-3 bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs space-y-3">
          <div>
            <h3 className="text-sm font-bold text-slate-800 tracking-tight">Users</h3>
            <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Select a user to manage permissions</p>
          </div>

          {/* Search Input */}
          <div className="relative">
            <input
              type="text"
              placeholder="Search by name, email or employee ID..."
              value={userSearchQuery}
              onChange={(e) => {
                setUserSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-8 pr-3 py-2 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#635BDB]/20 focus:border-[#635BDB]"
            />
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
          </div>

          {/* Filter Dropdowns */}
          <div className={cn("grid gap-1.5 text-[10px]", isSuperAdmin ? "grid-cols-3" : "grid-cols-2")}>
            {isSuperAdmin && (
              <select
                value={branchFilter}
                onChange={(e) => { setBranchFilter(e.target.value); setCurrentPage(1); }}
                className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-slate-700 focus:outline-none font-medium truncate"
              >
                <option value="all">All Branches</option>
                {branchesList.map((b) => (
                  <option key={b.id} value={b.name}>{b.name}</option>
                ))}
              </select>
            )}

            <select
              value={roleFilter}
              onChange={(e) => { setRoleFilter(e.target.value); setCurrentPage(1); }}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-slate-700 focus:outline-none font-medium truncate"
            >
              <option value="all">All Templates</option>
              {backendTemplates.map((t) => (
                <option key={t.id} value={t.name}>{t.name}</option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-slate-700 focus:outline-none font-medium"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          {/* Users List Cards */}
          {loadingUsers ? (
            <div className="py-12 text-center text-xs text-slate-400 font-semibold flex flex-col items-center gap-2">
              <Loader2 className="h-5 w-5 text-indigo-600 animate-spin" />
              <span>Loading users...</span>
            </div>
          ) : paginatedUsers.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400 font-semibold">
              No users found matching filter.
            </div>
          ) : (
            <div className="space-y-2">
              {paginatedUsers.map((user) => {
                const isSelected = selectedUserId === user.id;
                return (
                  <button
                    key={user.id}
                    type="button"
                    onClick={() => {
                      setSelectedUserId(user.id);
                      setIsEditing(false);
                      setLocalModules([]);
                    }}
                    className={cn(
                      "w-full text-left p-3 rounded-2xl border transition-all duration-150 cursor-pointer flex items-center justify-between gap-3",
                      isSelected
                        ? "border-[#635BDB] bg-indigo-50/50 shadow-xs"
                        : "border-slate-100 bg-white hover:border-slate-200 hover:bg-slate-50/50"
                    )}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-9 w-9 rounded-full bg-indigo-600 text-white font-extrabold text-xs flex items-center justify-center flex-shrink-0 shadow-xs">
                        {user.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-bold text-slate-800 truncate">{user.name}</p>
                          <span
                            className={cn(
                              "text-[8.5px] font-bold px-1.5 py-0.2 rounded-full border",
                              user.status === "Active"
                                ? "bg-emerald-50 text-emerald-600 border-emerald-200"
                                : "bg-slate-100 text-slate-500 border-slate-200"
                            )}
                          >
                            {user.status}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400 font-medium truncate mt-0.5">
                          {user.employeeId} • {user.email}
                        </p>
                        <p className="text-[10px] text-slate-500 font-semibold truncate">
                          {user.branch} • {user.roleTemplate}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Pagination Footer */}
          {totalUsersCount > 0 && (
            <div className="pt-2 border-t border-slate-100 flex flex-col items-center space-y-2">
              <span className="text-[10px] text-slate-400 font-semibold">
                Showing {startIndex + 1} to {endIndex} of {totalUsersCount} users
              </span>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                  disabled={currentPage === 1}
                  className="p-1 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>

                {pageNumbers.map((num, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => typeof num === "number" && setCurrentPage(num)}
                    disabled={typeof num !== "number"}
                    className={cn(
                      "h-6 min-w-6 px-1.5 rounded-lg text-[10px] font-extrabold transition",
                      currentPage === num
                        ? "bg-[#635BDB] text-white shadow-xs"
                        : "text-slate-600 hover:bg-slate-100"
                    )}
                  >
                    {num}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="p-1 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ─── RIGHT MAIN PANEL: User Details & Matrix ─────────────────────── */}
        {selectedUser ? (
          <div className="xl:col-span-9 space-y-4">
            {/* User Header Profile Card */}
            <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3.5">
                  <div className="h-12 w-12 rounded-2xl bg-indigo-600 text-white font-extrabold text-lg flex items-center justify-center flex-shrink-0 shadow-sm">
                    {selectedUser.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-extrabold text-slate-900">{selectedUser.name}</h3>
                      <span
                        className={cn(
                          "text-[9.5px] font-bold px-2 py-0.5 rounded-full border",
                          selectedUser.status === "Active"
                            ? "bg-emerald-50 text-emerald-600 border-emerald-200"
                            : "bg-slate-100 text-slate-500 border-slate-200"
                        )}
                      >
                        {selectedUser.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 font-semibold mt-0.5">
                      {selectedUser.employeeId} • {selectedUser.email} •{" "}
                      <span className="text-[#635BDB] font-bold">{selectedUser.branch}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto">
                  {canEditMatrix && !isEditing && (
                    <button
                      type="button"
                      onClick={handleStartEdit}
                      className="px-4 py-2 rounded-xl bg-[#635BDB] hover:bg-[#5249e0] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer transition"
                    >
                      <Edit className="h-3.5 w-3.5" /> Edit Permissions
                    </button>
                  )}
                  {onViewChange && (
                    <button
                      type="button"
                      onClick={() => onViewChange("users-details")}
                      className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-[#635BDB] flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
                    >
                      <span>View User Details</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Info Cards: Assigned Template & Customization Status */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {/* Card 1: Role Template */}
                <div className="bg-slate-50/70 border border-slate-200/60 rounded-xl px-3 py-2 flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">Assigned Template</span>
                    <p className="text-sm font-extrabold text-[#635BDB] mt-0.5">{selectedUser.roleTemplate}</p>
                  </div>
                  {canEditMatrix && (
                    <button
                      type="button"
                      onClick={() => setIsChangeTemplateOpen(true)}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 transition cursor-pointer shadow-2xs flex-shrink-0"
                    >
                      Change Template
                    </button>
                  )}
                </div>

                {/* Card 2: Customization Status */}
                <div className="bg-slate-50/70 border border-slate-200/60 rounded-xl px-3 py-2 flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">Permission Status</span>
                    <p className="text-xs font-bold text-slate-800 mt-0.5">
                      {hasCustomPermissions ? "Custom Permissions Applied" : "Standard Template Permissions"}
                    </p>
                  </div>
                  {canEditMatrix && (
                    hasCustomPermissions ? (
                      <button
                        type="button"
                        onClick={handleResetToTemplate}
                        className="px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-bold text-rose-700 transition cursor-pointer shadow-2xs flex-shrink-0"
                      >
                        Reset to Template
                      </button>
                    ) : !isEditing ? (
                      <button
                        type="button"
                        onClick={handleStartEdit}
                        className="px-3 py-1.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-xs font-bold text-[#635BDB] transition cursor-pointer shadow-2xs flex-shrink-0"
                      >
                        Customize
                      </button>
                    ) : null
                  )}
                </div>
              </div>
            </div>

            {/* Nav Tabs */}
            <div className="flex border-b border-slate-200 bg-transparent gap-6 pl-2 overflow-x-auto scrollbar-none">
              {[
                { id: "matrix", label: "Permission Matrix" },
                { id: "access", label: "Module Access" },
                {
                  id: "custom",
                  label:
                    customOverrideItems.length > 0
                      ? `Custom Permissions (${customOverrideItems.length})`
                      : "Custom Permissions",
                },
                { id: "summary", label: "Permission Summary" }
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`py-2 text-xs font-bold transition-all relative outline-none pb-2.5 cursor-pointer whitespace-nowrap ${
                    activeTab === tab.id ? "text-[#635BDB] font-extrabold" : "text-slate-400 hover:text-slate-600"
                  }`}
                >
                  {tab.label}
                  {activeTab === tab.id && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#635BDB] rounded-full" />}
                </button>
              ))}
            </div>

            {/* Info Banner */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-blue-50/70 border border-blue-100 rounded-2xl px-4 py-3 text-[11px] text-slate-600 font-medium">
              <div className="flex items-center gap-2">
                <Info className="h-4 w-4 text-blue-500 flex-shrink-0" />
                <span>
                  {isEditing
                    ? "Draft changes active — review your edits across tabs and click Save Changes in the header when ready."
                    : hasCustomPermissions
                    ? "Custom permissions are active for this user. Explicit allow/deny overrides take precedence over template defaults."
                    : "Permissions shown below are inherited cleanly from the assigned template."}
                </span>
              </div>
              {canEditMatrix && hasCustomPermissions && (
                <button
                  type="button"
                  onClick={handleResetToTemplate}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition flex-shrink-0 cursor-pointer"
                >
                  Reset to Template
                </button>
              )}
            </div>

            {/* TAB 1: PERMISSION MATRIX */}
            {activeTab === "matrix" && (
              <div className="bg-white border border-slate-200/80 rounded-2xl shadow-2xs overflow-hidden space-y-0">
                {/* Table Search & Count Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-100 bg-slate-50/50">
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="relative">
                      <input
                        type="text"
                        placeholder="Search module..."
                        value={moduleSearchQuery}
                        onChange={(e) => setModuleSearchQuery(e.target.value)}
                        className="w-52 rounded-xl border border-slate-200 bg-white pl-8 pr-3 py-2 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#635BDB]/20 focus:border-[#635BDB]"
                      />
                      <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (expandedMatrixModules.size >= filteredModules.length) {
                          setExpandedMatrixModules(new Set());
                        } else {
                          setExpandedMatrixModules(new Set(filteredModules.map((m) => m.module)));
                        }
                      }}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-slate-600 hover:bg-slate-50 transition cursor-pointer"
                    >
                      {expandedMatrixModules.size >= filteredModules.length && filteredModules.length > 0
                        ? "Collapse Actions"
                        : "Expand All Actions"}
                    </button>
                  </div>

                  <span className="text-[11px] text-slate-500 font-semibold">
                    {totalEnabled} / {totalPossible} action permissions enabled
                  </span>
                </div>

                {/* Matrix Table */}
                <div className="overflow-x-auto overflow-y-auto max-h-[600px] scrollbar-thin">
                  <table className="w-full border-collapse" style={{ minWidth: "780px" }}>
                    <thead className="sticky top-0 z-20 bg-slate-50 shadow-2xs">
                      <tr className="border-b border-slate-200 bg-slate-50">
                        <th className="py-3 pl-5 pr-3 text-left text-[10px] font-bold text-slate-500 uppercase tracking-wider w-56 bg-slate-50 sticky top-0 z-20 shadow-2xs">
                          Module
                        </th>
                        <th className="py-3 px-3 text-left text-[10px] font-bold text-slate-500 uppercase tracking-wider w-28 bg-slate-50 sticky top-0 z-20 shadow-2xs">
                          Access
                        </th>
                        {(Object.keys(ACTION_META) as PermissionAction[]).map((action) => {
                          const meta = ACTION_META[action];
                          return (
                            <th key={action} className="py-3 px-2 text-center bg-slate-50 sticky top-0 z-20 shadow-2xs">
                              <span className={`inline-flex items-center px-2 py-1 rounded-lg text-[10px] font-bold border ${meta.color}`}>
                                {meta.label}
                              </span>
                            </th>
                          );
                        })}
                        {isEditing && (
                          <th className="py-3 px-3 text-center text-[10px] font-bold text-slate-500 uppercase tracking-wider bg-slate-50 sticky top-0 z-20 shadow-2xs">
                            Quick
                          </th>
                        )}
                        <th className="py-3 px-2 w-10 bg-slate-50 sticky top-0 z-20 shadow-2xs" />
                      </tr>
                    </thead>
                    <tbody>
                      {filteredModules.length === 0 ? (
                        <tr>
                          <td colSpan={12} className="py-10 text-center text-xs text-slate-400 font-semibold">
                            No modules match your search.
                          </td>
                        </tr>
                      ) : (
                        filteredModules.map((mod) => (
                          <ModuleRow
                            key={mod.module}
                            mod={mod}
                            isReadonly={!isEditing}
                            actionStates={evaluationByModule.get(mod.module) || new Map()}
                            isExpanded={expandedMatrixModules.has(mod.module)}
                            onToggleExpand={() =>
                              setExpandedMatrixModules((prev) => {
                                const next = new Set(prev);
                                if (next.has(mod.module)) next.delete(mod.module);
                                else next.add(mod.module);
                                return next;
                              })
                            }
                            onToggle={(action) => handleToggle(mod.module, action)}
                            onToggleAll={() => handleToggleAllModule(mod.module)}
                            onToggleActionKey={(actionKey) => handleToggleActionKey(mod.module, actionKey)}
                            onRevertActionKey={(actionKey, tplAllowed) =>
                              handleRevertActionKey(mod.module, actionKey, tplAllowed)
                            }
                          />
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 2: MODULE ACCESS */}
            {activeTab === "access" && (
              <div className="bg-white border border-slate-200/80 rounded-2xl shadow-2xs p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
                  <div>
                    <h3 className="text-sm font-bold text-slate-800">Module Access Controls</h3>
                    <p className="text-[11px] text-slate-400 font-medium">
                      Module navigation visibility is controlled by each module's canonical view permission.
                    </p>
                  </div>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Filter modules..."
                      value={moduleSearchQuery}
                      onChange={(e) => setModuleSearchQuery(e.target.value)}
                      className="w-52 rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:bg-white focus:border-[#635BDB]"
                    />
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {filteredModules.map((mod) => {
                    const Icon = MODULE_ICONS[mod.module] || Shield;
                    const catalog = mod.catalogPermissions || [];
                    const viewCatalog = catalog.filter(
                      (p) => deriveActionVerb(p.actionKey, p.name) === "view"
                    );
                    const hasViewAccess =
                      viewCatalog.length > 0
                        ? viewCatalog.some((p) => Boolean(mod.actionPermissions?.[p.actionKey]))
                        : Boolean(mod.permissions?.view);
                    const { granted, total } = getModuleGrantedTotal(mod);
                    const pct = total > 0 ? Math.round((granted / total) * 100) : 0;

                    const primaryViewEval = viewCatalog[0]
                      ? evaluationByModule.get(mod.module)?.get(viewCatalog[0].actionKey)
                      : undefined;
                    const sourceBadge = primaryViewEval
                      ? SOURCE_BADGE_META[primaryViewEval.source]
                      : SOURCE_BADGE_META[hasViewAccess ? "INHERITED" : "NOT_GRANTED"];

                    return (
                      <div
                        key={mod.module}
                        className={cn(
                          "rounded-2xl border p-4 transition-all space-y-3",
                          hasViewAccess
                            ? "border-slate-200 bg-white hover:border-indigo-200"
                            : "border-slate-100 bg-slate-50/70 opacity-85"
                        )}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3 min-w-0">
                            <div
                              className={cn(
                                "h-9 w-9 rounded-xl border flex items-center justify-center flex-shrink-0",
                                hasViewAccess
                                  ? "bg-indigo-50 border-indigo-100 text-indigo-600"
                                  : "bg-slate-100 border-slate-200 text-slate-400"
                              )}
                            >
                              <Icon className="h-4 w-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <h4 className="text-xs font-extrabold text-slate-800">{mod.module}</h4>
                                <span className={cn("text-[9px] font-bold px-2 py-0.2 rounded-full border", sourceBadge.className)}>
                                  {sourceBadge.label}
                                </span>
                              </div>
                              <p className="text-[10px] text-slate-400 font-medium mt-0.5 truncate">{mod.subText}</p>
                            </div>
                          </div>

                          {canEditMatrix ? (
                            <button
                              type="button"
                              onClick={() => handleToggleModuleViewAccess(mod.module)}
                              title={hasViewAccess ? "Block module access" : "Grant module view access"}
                              className={cn(
                                "relative inline-flex h-5 w-9 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none",
                                hasViewAccess ? "bg-emerald-500" : "bg-slate-300"
                              )}
                            >
                              <span
                                className={cn(
                                  "pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow transform transition duration-200 ease-in-out",
                                  hasViewAccess ? "translate-x-4" : "translate-x-0"
                                )}
                              />
                            </button>
                          ) : (
                            <span
                              className={cn(
                                "text-[10px] font-bold px-2 py-0.5 rounded-full",
                                hasViewAccess ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"
                              )}
                            >
                              {hasViewAccess ? "Allowed" : "Blocked"}
                            </span>
                          )}
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-[10px] font-bold text-slate-500">
                            <span>Action Coverage</span>
                            <span>{granted} / {total} actions ({pct}%)</span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className={cn(
                                "h-full rounded-full transition-all",
                                hasViewAccess ? "bg-indigo-600" : "bg-slate-300"
                              )}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          <span className="text-[10px] text-slate-400 font-medium truncate">
                            {hasViewAccess ? "Visible in navigation" : "Hidden from navigation"}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setExpandedMatrixModules((prev) => new Set(prev).add(mod.module));
                              setActiveTab("matrix");
                            }}
                            className="text-[11px] font-bold text-[#635BDB] hover:underline cursor-pointer"
                          >
                            Configure actions &rarr;
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB 3: CUSTOM PERMISSIONS */}
            {activeTab === "custom" && (
              <div className="bg-white border border-slate-200/80 rounded-2xl shadow-2xs p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
                  <div>
                    <h3 className="text-sm font-bold text-slate-800">Custom Permission Overrides</h3>
                    <p className="text-[11px] text-slate-400 font-medium">
                      Showing only permissions where this user differs from their assigned{" "}
                      <strong className="text-slate-600">{selectedUser.roleTemplate}</strong> template defaults.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
                      Allowed (+): {summaryMetrics.customAllowedCount}
                    </span>
                    <span className="rounded-full bg-rose-50 border border-rose-200 px-2.5 py-1 text-[10px] font-bold text-rose-700">
                      Denied (-): {summaryMetrics.customDeniedCount}
                    </span>
                    {canEditMatrix && hasCustomPermissions && (
                      <button
                        type="button"
                        onClick={handleResetToTemplate}
                        className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 transition cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> Reset All to Template
                      </button>
                    )}
                  </div>
                </div>

                {customOverrideItems.length === 0 ? (
                  <div className="py-12 text-center space-y-2">
                    <CheckCircle2 className="h-9 w-9 text-emerald-500 mx-auto" />
                    <p className="text-sm font-bold text-slate-700">No Custom Overrides Active</p>
                    <p className="text-xs text-slate-400 max-w-md mx-auto">
                      Every permission for {selectedUser.name} matches the{" "}
                      <strong>{selectedUser.roleTemplate}</strong> template. Switch to Permission Matrix or Module Access to customize individual actions.
                    </p>
                  </div>
                ) : (
                  <div className="border border-slate-200 rounded-xl overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[680px]">
                      <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase">
                        <tr>
                          <th className="py-2.5 px-4">Module</th>
                          <th className="py-2.5 px-4">Permission</th>
                          <th className="py-2.5 px-3">Action Key</th>
                          <th className="py-2.5 px-3 text-center">Template Default</th>
                          <th className="py-2.5 px-3 text-center">Effective Override</th>
                          {canEditMatrix && <th className="py-2.5 px-4 text-right">Revert</th>}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs">
                        {customOverrideItems.map((item) => (
                          <tr key={`${item.module}-${item.actionKey}`} className="hover:bg-slate-50/70">
                            <td className="py-3 px-4 font-bold text-slate-700">{item.module}</td>
                            <td className="py-3 px-4 font-semibold text-slate-800">{item.permissionName}</td>
                            <td className="py-3 px-3">
                              <code className="rounded bg-slate-100 border border-slate-200 px-2 py-0.5 text-[10px] font-mono text-slate-700">
                                {item.actionKey}
                              </code>
                            </td>
                            <td className="py-3 px-3 text-center">
                              <span
                                className={cn(
                                  "rounded-full px-2 py-0.5 text-[10px] font-bold border",
                                  item.templateAllowed
                                    ? "bg-slate-100 text-slate-700 border-slate-200"
                                    : "bg-slate-50 text-slate-400 border-slate-200"
                                )}
                              >
                                {item.templateAllowed ? "Allowed" : "Not Granted"}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-center">
                              <span
                                className={cn(
                                  "rounded-full px-2.5 py-0.5 text-[10px] font-bold border",
                                  item.source === "CUSTOM_ALLOWED"
                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                    : "bg-rose-50 text-rose-700 border-rose-200"
                                )}
                              >
                                {item.source === "CUSTOM_ALLOWED" ? "Custom Allowed" : "Custom Denied"}
                              </span>
                            </td>
                            {canEditMatrix && (
                              <td className="py-3 px-4 text-right">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleRevertActionKey(item.module, item.actionKey, item.templateAllowed)
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                                >
                                  <RotateCcw className="h-3 w-3" /> Revert
                                </button>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: PERMISSION SUMMARY */}
            {activeTab === "summary" && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Total Catalog</span>
                    <p className="text-lg font-black text-slate-800 mt-1">{summaryMetrics.totalCatalogCount}</p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Inherited</span>
                    <p className="text-lg font-black text-indigo-600 mt-1">{summaryMetrics.inheritedCount}</p>
                  </div>
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-3.5 shadow-2xs">
                    <span className="text-[10px] font-bold text-emerald-700 uppercase block">Custom Allowed</span>
                    <p className="text-lg font-black text-emerald-700 mt-1">+{summaryMetrics.customAllowedCount}</p>
                  </div>
                  <div className="rounded-2xl border border-rose-200 bg-rose-50/40 p-3.5 shadow-2xs">
                    <span className="text-[10px] font-bold text-rose-700 uppercase block">Custom Denied</span>
                    <p className="text-lg font-black text-rose-700 mt-1">-{summaryMetrics.customDeniedCount}</p>
                  </div>
                  <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-3.5 shadow-2xs">
                    <span className="text-[10px] font-bold text-[#635BDB] uppercase block">Effective Granted</span>
                    <p className="text-lg font-black text-[#635BDB] mt-1">{summaryMetrics.effectiveGrantedCount}</p>
                  </div>
                </div>

                <div className="bg-white border border-slate-200/80 rounded-2xl shadow-2xs p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                    <div>
                      <h3 className="text-sm font-bold text-slate-800">Effective Action Keys Explorer</h3>
                      <p className="text-[11px] text-slate-400 font-medium">
                        Canonical permissions evaluated identically to the backend guard for {selectedUser.name}.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Search key or module..."
                        value={moduleSearchQuery}
                        onChange={(e) => setModuleSearchQuery(e.target.value)}
                        className="w-44 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs focus:outline-none focus:bg-white"
                      />
                      <select
                        value={summaryFilter}
                        onChange={(e) => setSummaryFilter(e.target.value as any)}
                        className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-600 focus:outline-none"
                      >
                        <option value="granted">Granted Only</option>
                        <option value="all">All Catalog</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
                    {filteredModules.map((mod) => {
                      const items = (mod.catalogPermissions || [])
                        .map((cat) => {
                          const ev = evaluationByModule.get(mod.module)?.get(cat.actionKey);
                          return {
                            ...cat,
                            allowed: ev?.allowed ?? Boolean(mod.actionPermissions?.[cat.actionKey]),
                            source: ev?.source || "NOT_GRANTED",
                          };
                        })
                        .filter((item) => {
                          if (summaryFilter === "granted" && !item.allowed) return false;
                          const q = moduleSearchQuery.toLowerCase().trim();
                          if (!q) return true;
                          return (
                            mod.module.toLowerCase().includes(q) ||
                            item.name.toLowerCase().includes(q) ||
                            item.actionKey.toLowerCase().includes(q)
                          );
                        });

                      if (items.length === 0) return null;

                      return (
                        <div key={mod.module} className="rounded-xl border border-slate-100 bg-slate-50/40 p-3.5 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-extrabold text-slate-800">{mod.module}</span>
                            <span className="text-[10px] font-bold text-slate-400">{items.length} keys</span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {items.map((item) => {
                              const badge = SOURCE_BADGE_META[item.source];
                              return (
                                  <span
                                    key={item.actionKey}
                                    title={item.description || item.name}
                                    className={cn(
                                      "inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[10.5px] font-semibold",
                                      item.allowed
                                        ? "bg-white border-emerald-200 text-slate-700"
                                        : "bg-slate-100 border-slate-200 text-slate-400"
                                    )}
                                  >
                                    <span className="font-semibold text-slate-800">{item.name}</span>
                                    <span className={cn("text-[9px] px-1.5 rounded-full border font-bold", badge.className)}>
                                      {badge.label}
                                    </span>
                                  </span>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
            {canEditMatrix && isEditing && (
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200/80 bg-white/95 rounded-2xl p-4 border">
                <button
                  type="button"
                  onClick={handleDiscard}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-600 text-xs font-semibold hover:bg-slate-50 transition cursor-pointer"
                >
                  Discard
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  className="px-4 py-2 rounded-xl bg-[#635BDB] hover:bg-[#5249e0] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer transition"
                >
                  <Save className="h-3.5 w-3.5" /> Save Changes
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="xl:col-span-9 bg-white border border-slate-200 rounded-2xl p-12 text-center text-xs text-slate-400 font-semibold">
            Select a user from the sidebar to view their permission matrix.
          </div>
        )}
      </div>

      {/* ─── Change Template Modal Popup ──────────────────────────────── */}
      {isChangeTemplateOpen && selectedUser && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">Change Permission Template</h3>
              <button
                onClick={() => setIsChangeTemplateOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Select a permission template to assign to <strong>{selectedUser.name}</strong>. This will set all default permissions for the user.
            </p>

            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {backendTemplates.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleChangeRoleTemplate(tpl)}
                  className={`w-full text-left p-3 rounded-xl border text-xs font-bold transition flex items-center justify-between cursor-pointer ${
                    selectedUser.roleTemplate === tpl.name || selectedUser.permissionTemplateId === tpl.id
                      ? "border-[#635BDB] bg-indigo-50/60 text-[#635BDB]"
                      : "border-slate-200 hover:bg-slate-50 text-slate-700"
                  }`}
                >
                  <div>
                    <span className="block font-bold">{tpl.name}</span>
                    <span className="text-[10px] text-slate-400 font-normal">{tpl.description || `${tpl.totalModules} modules`}</span>
                  </div>
                  {(selectedUser.roleTemplate === tpl.name || selectedUser.permissionTemplateId === tpl.id) && (
                    <CheckCircle2 className="h-4 w-4 text-[#635BDB]" />
                  )}
                </button>
              ))}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setIsChangeTemplateOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-600 hover:bg-slate-50 transition"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
