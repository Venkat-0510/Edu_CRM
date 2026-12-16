"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  ArrowLeft,
  Mail,
  Phone,
  Building2,
  Shield,
  Clock,
  ClipboardList,
  User,
  CheckCircle2,
  FileText,
  Lock,
  Globe,
  Sliders,
  Sparkles,
  TrendingUp,
  FileSpreadsheet,
  Loader2
} from "lucide-react";
import { cn } from "@/lib/utils";
import { SMART_MODULE_DEFS, PermissionAction, mockPermissionTemplates } from "@/mock/role-mock";
import { mockUsers } from "@/mock/user-mock";
import { useCRMStore } from "@/store/use-crm-store";
import {
  normalizeModuleName,
  buildCanonicalPermissionMap,
  arePermissionsDifferentFromTemplate
} from "@/lib/use-permissions";

const API_BASE_URL = `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}`;

interface UserRecord {
  id: string;
  employeeId: string;
  name: string;
  email: string;
  mobile: string;
  organization: string;
  branch: string;
  designation: string;
  username: string;
  status: "Active" | "Inactive";
  roleTemplate: string;
  permissionTemplateId?: string;
  customPermissions?: any;
  lastLogin: string;
  joiningDate?: string;
  profilePhoto?: string;
}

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

const resolveBranchName = (rawBranch: any, branchObj: any, dbBranches?: any[]): string => {
  if (branchObj && typeof branchObj === "object") {
    if (branchObj.branchName) return branchObj.branchName;
    if (branchObj.name) return branchObj.name;
  }

  const str = String(rawBranch || branchObj || "").trim();
  if (!str || str === "branch-bangalore" || str.includes("bangalore")) {
    return dbBranches?.find((b: any) => b.id !== "branch-all")?.name || "VVFGC";
  }

  // Check if matches an existing database branch by ID or Name
  if (Array.isArray(dbBranches) && dbBranches.length > 0) {
    const match = dbBranches.find(
      (b: any) =>
        b.id === str ||
        b.name?.toLowerCase() === str.toLowerCase() ||
        b.id?.toLowerCase() === str.toLowerCase()
    );
    if (match && match.name) return match.name;
  }

  const lower = str.toLowerCase();
  if (BRANCH_NAME_MAP[str]) return BRANCH_NAME_MAP[str];
  if (BRANCH_NAME_MAP[lower]) return BRANCH_NAME_MAP[lower];

  if (lower.includes("v-tech") || lower.includes("vtech")) {
    return dbBranches?.find((b: any) => b.name?.toLowerCase().includes("v-tech"))?.name || "V-TECH SOLUTIONS";
  }

  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str) || str.startsWith("branch-")) {
    return dbBranches?.find((b: any) => b.id !== "branch-all")?.name || "VVFGC";
  }

  return str;
};

const parseCustomPermissionsValue = (val: any) => {
  if (typeof val === "string") {
    try {
      return JSON.parse(val);
    } catch {
      return null;
    }
  }
  return val;
};

const mapBackendUserToFrontend = (u: any): UserRecord => ({
  id: u.id,
  employeeId: u.employeeCode || "EMP000",
  name: `${u.firstName || ""} ${u.lastName || ""}`.trim() || "User",
  email: u.email,
  mobile: u.mobile || "",
  organization: u.organization?.organizationName || u.organization?.name || "My Organization",
  branch: resolveBranchName(u.branchId || u.branch, u.branch),
  designation: u.designation || "Staff",
  username: u.username || u.email.split("@")[0],
  status: u.status === "ACTIVE" ? "Active" : "Inactive",
  roleTemplate: u.permissionTemplate?.name || u.designation || "Staff",
  permissionTemplateId: u.permissionTemplateId || u.permissionTemplate?.id,
  customPermissions: parseCustomPermissionsValue(u.customPermissions),
  lastLogin: u.lastLogin ? new Date(u.lastLogin).toLocaleString() : "Never",
  joiningDate: u.joiningDate ? new Date(u.joiningDate).toISOString().split("T")[0] : "",
  profilePhoto: u.profilePhoto || "",
});

const deriveAllowedActions = (m: any): PermissionAction[] => {
  const mName = (m.name || m.module || "").toLowerCase().trim();
  const staticDef = SMART_MODULE_DEFS.find((d) => {
    const dName = d.module.toLowerCase().trim();
    return (
      dName === mName ||
      (dName.includes("lead") && mName.includes("lead")) ||
      (dName.includes("report") && mName.includes("report")) ||
      (dName.includes("master") && mName.includes("master")) ||
      (dName.includes("user") && mName.includes("user")) ||
      (dName.includes("setting") && mName.includes("setting")) ||
      (dName.includes("whats") && mName.includes("whats"))
    );
  });

  if (staticDef) {
    return staticDef.allowedActions;
  }

  if (!m.permissions || !Array.isArray(m.permissions)) {
    return ["view", "create", "edit", "delete"];
  }

  const activePerms = m.permissions.filter((p: any) => p.status === "ACTIVE");
  if (activePerms.length === 0) return [];

  const actionsSet = new Set<PermissionAction>();
  activePerms.forEach((p: any) => {
    const key = (p.actionKey || "").toLowerCase();
    const name = (p.name || "").toLowerCase();
    if (key.includes("view") || name.includes("view")) actionsSet.add("view");
    if (key.includes("create") || key.includes("add") || key.includes("collect") || name.includes("create") || name.includes("add") || name.includes("collect")) actionsSet.add("create");
    if (key.includes("edit") || key.includes("manage") || key.includes("configure") || key.includes("reset") || name.includes("edit") || name.includes("manage") || name.includes("configure") || name.includes("reset")) actionsSet.add("edit");
    if (key.includes("delete") || key.includes("cancel") || name.includes("delete") || name.includes("cancel")) actionsSet.add("delete");
    if (key.includes("assign") || key.includes("transfer") || name.includes("assign") || name.includes("transfer")) actionsSet.add("assign");
    if (key.includes("approve") || key.includes("activate") || key.includes("deactivate") || key.includes("refund") || name.includes("approve") || name.includes("activate") || name.includes("deactivate") || name.includes("refund")) actionsSet.add("approve");
    if (key.includes("export") || key.includes("import") || name.includes("export") || name.includes("import")) actionsSet.add("export");
    if (key.includes("print") || key.includes("generate") || name.includes("print") || name.includes("generate") || name.includes("card") || name.includes("receipt")) actionsSet.add("print");
  });

  const order: PermissionAction[] = ["view", "create", "edit", "delete", "assign", "approve", "export", "print"];
  return order.filter((a) => actionsSet.has(a));
};

interface UserDetailsProps {
  userId: string;
  onViewChange: (view: string) => void;
}

export function UserDetails({ userId, onViewChange }: UserDetailsProps) {
  const currentSessionUser = useCRMStore((state) => state.user);
  const [user, setUser] = useState<UserRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");
  const [permissionTemplates, setPermissionTemplates] = useState<any[]>([]);
  const [systemModules, setSystemModules] = useState<any[]>([]);

  // User detail tabs state fetched from backend
  const [userSessions, setUserSessions] = useState<any[]>([]);
  const [userActivityLogs, setUserActivityLogs] = useState<any[]>([]);
  const [userDocuments, setUserDocuments] = useState<any[]>([]);
  const [assignedData, setAssignedData] = useState<{ leadsAssigned: number; followUpsCount: number; admissionsCount: number }>({
    leadsAssigned: 0,
    followUpsCount: 0,
    admissionsCount: 0
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
        const safeFetch = (url: string) => fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} }).catch(() => null);

        const [
          userRes,
          templatesRes,
          modulesRes,
          sessionsRes,
          activityRes,
          documentsRes,
          assignedRes
        ] = await Promise.all([
          safeFetch(`${API_BASE_URL}/users/${userId}`),
          safeFetch(`${API_BASE_URL}/permission-templates?limit=100`),
          safeFetch(`${API_BASE_URL}/system-modules`),
          safeFetch(`${API_BASE_URL}/users/${userId}/sessions`),
          safeFetch(`${API_BASE_URL}/users/${userId}/activity-logs`),
          safeFetch(`${API_BASE_URL}/users/${userId}/documents`),
          safeFetch(`${API_BASE_URL}/users/${userId}/assigned-data`)
        ]);

        const safeJson = async (res: Response | null) => {
          if (!res || !res.ok) return null;
          return res.json().catch(() => null);
        };

        const [
          userData,
          templatesData,
          modulesData,
          sessionsData,
          activityData,
          documentsData,
          assignedDataRes
        ] = await Promise.all([
          safeJson(userRes),
          safeJson(templatesRes),
          safeJson(modulesRes),
          safeJson(sessionsRes),
          safeJson(activityRes),
          safeJson(documentsRes),
          safeJson(assignedRes)
        ]);

        const storeUser = useCRMStore.getState().user;
        let matchedUserRecord: any = null;

        // 1. Check if API returned requested user
        if (userData && userData.success && userData.data) {
          const apiData = userData.data;
          if (apiData.id === userId || apiData.email === userId || apiData.employeeCode === userId) {
            matchedUserRecord = mapBackendUserToFrontend(apiData);
          }
        }

        // 2. Merge system_created_users from localStorage with priority for role & permission overrides
        if (typeof window !== "undefined") {
          try {
            const savedUsers = JSON.parse(localStorage.getItem("system_created_users") || "[]");
            const foundLocal = savedUsers.find(
              (u: any) =>
                u.id === userId ||
                (u.email && u.email?.toLowerCase() === userId?.toLowerCase()) ||
                (matchedUserRecord && (u.id === matchedUserRecord.id || u.email?.toLowerCase() === matchedUserRecord.email?.toLowerCase()))
            );

            if (foundLocal) {
              matchedUserRecord = {
                ...(matchedUserRecord || {}),
                id: foundLocal.id || matchedUserRecord?.id || userId,
                employeeId: foundLocal.employeeId || foundLocal.employeeCode || matchedUserRecord?.employeeId || "EMP001",
                name: foundLocal.name || `${foundLocal.firstName || ''} ${foundLocal.lastName || ''}`.trim() || matchedUserRecord?.name || "User Account",
                email: foundLocal.email || matchedUserRecord?.email || "user@vtech.edu.in",
                mobile: foundLocal.mobile || matchedUserRecord?.mobile || "9876543210",
                organization: foundLocal.organization || matchedUserRecord?.organization || storeUser?.institutionName || storeUser?.organizationName || "My Organization",
                branch: resolveBranchName(foundLocal.branchId || foundLocal.branch, foundLocal.branch) || matchedUserRecord?.branch,
                branchId: foundLocal.branchId || foundLocal.branch || matchedUserRecord?.branchId,
                designation: foundLocal.designation || matchedUserRecord?.designation || foundLocal.roleTemplate || "Staff",
                username: foundLocal.username || matchedUserRecord?.username || (foundLocal.email ? foundLocal.email.split("@")[0] : "user"),
                status: foundLocal.status || matchedUserRecord?.status || "Active",
                roleTemplate: matchedUserRecord?.roleTemplate || foundLocal.roleTemplate || foundLocal.designation || "Staff",
                permissionTemplateId: matchedUserRecord?.permissionTemplateId || foundLocal.permissionTemplateId,
                customPermissions:
                  matchedUserRecord?.customPermissions !== undefined
                    ? matchedUserRecord.customPermissions
                    : foundLocal.customPermissions !== undefined
                      ? parseCustomPermissionsValue(foundLocal.customPermissions)
                      : undefined,
                lastLogin: matchedUserRecord?.lastLogin || foundLocal.lastLogin || "Never",
                joiningDate: matchedUserRecord?.joiningDate || foundLocal.joiningDate || ""
              };
            }
          } catch (e) { }
        }

        // 3. Check mockUsers
        if (!matchedUserRecord) {
          const foundMock = mockUsers.find((u: any) => u.id === userId || u.email === userId || u.employeeId === userId);
          if (foundMock) {
            matchedUserRecord = foundMock;
          }
        }

        // 4. Check if requested userId is the currently logged-in user
        if (!matchedUserRecord && storeUser && (storeUser.id === userId || storeUser.email === userId)) {
          matchedUserRecord = {
            id: storeUser.id || "usr-me",
            employeeId: storeUser.employeeId || storeUser.employeeCode || "EMP001",
            name: storeUser.name || `${storeUser.firstName || ''} ${storeUser.lastName || ''}`.trim() || storeUser.email || "User Account",
            email: storeUser.email || "admin@vtech.com",
            mobile: storeUser.mobile || "9876543210",
            organization: storeUser.institutionName || storeUser.organizationName || storeUser.organization || "My Organization",
            branch: resolveBranchName(storeUser.branchId || storeUser.branch, storeUser.branch),
            designation: storeUser.designation || storeUser.roleTemplate || storeUser.permissionTemplate?.name || "Staff",
            username: storeUser.username || storeUser.email?.split("@")[0] || "user",
            status: storeUser.status || "Active",
            roleTemplate: storeUser.permissionTemplate?.name || storeUser.roleTemplate || storeUser.designation || "Staff",
            permissionTemplateId: storeUser.permissionTemplateId || storeUser.permissionTemplate?.id,
            customPermissions: parseCustomPermissionsValue(storeUser.customPermissions),
            lastLogin: storeUser.lastLogin || "Just now",
            joiningDate: storeUser.joiningDate || "",
            profilePhoto: storeUser.profilePhoto
          };
        }

        // 5. Ultimate fallback if API returned some user or storeUser
        if (!matchedUserRecord) {
          if (userData && userData.success && userData.data) {
            matchedUserRecord = mapBackendUserToFrontend(userData.data);
          } else if (storeUser) {
            matchedUserRecord = {
              id: storeUser.id || "usr-me",
              employeeId: storeUser.employeeId || storeUser.employeeCode || "EMP001",
              name: storeUser.name || `${storeUser.firstName || ''} ${storeUser.lastName || ''}`.trim() || storeUser.email || "User Account",
              email: storeUser.email || "admin@vtech.com",
              mobile: storeUser.mobile || "9876543210",
              organization: storeUser.institutionName || storeUser.organizationName || storeUser.organization || "My Organization",
              branch: resolveBranchName(storeUser.branchId || storeUser.branch, storeUser.branch),
              designation: storeUser.designation || storeUser.roleTemplate || storeUser.permissionTemplate?.name || "Staff",
              username: storeUser.username || storeUser.email?.split("@")[0] || "user",
              status: storeUser.status || "Active",
              roleTemplate: storeUser.permissionTemplate?.name || storeUser.roleTemplate || storeUser.designation || "Staff",
              permissionTemplateId: storeUser.permissionTemplateId || storeUser.permissionTemplate?.id,
              customPermissions: parseCustomPermissionsValue(storeUser.customPermissions),
              lastLogin: storeUser.lastLogin || "Just now",
              joiningDate: storeUser.joiningDate || "",
              profilePhoto: storeUser.profilePhoto
            };
          }
        }

        setUser(matchedUserRecord);

        if (templatesData?.success && templatesData?.data?.items) {
          setPermissionTemplates(templatesData.data.items);
        }

        if (modulesData?.success && modulesData?.data?.items) {
          setSystemModules(modulesData.data.items.filter((m: any) => m.status === "ACTIVE"));
        }

        if (sessionsData?.success && sessionsData?.data) {
          setUserSessions(sessionsData.data);
        }

        if (activityData?.success && activityData?.data) {
          setUserActivityLogs(activityData.data);
        }

        if (documentsData?.success && documentsData?.data) {
          setUserDocuments(documentsData.data);
        }

        if (assignedDataRes?.success && assignedDataRes?.data) {
          setAssignedData(assignedDataRes.data);
        }
      } catch (err) {
        console.error("Failed to load user details:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();

    const handleSync = () => fetchData();
    if (typeof window !== "undefined") {
      window.addEventListener("user_permissions_updated", handleSync);
      window.addEventListener("system_users_updated", handleSync);
      window.addEventListener("crm_user_role_changed", handleSync);
      window.addEventListener("permission_templates_updated", handleSync);
      window.addEventListener("storage", handleSync);
    }
    return () => {
      if (typeof window !== "undefined") {
        window.removeEventListener("user_permissions_updated", handleSync);
        window.removeEventListener("system_users_updated", handleSync);
        window.removeEventListener("crm_user_role_changed", handleSync);
        window.removeEventListener("permission_templates_updated", handleSync);
        window.removeEventListener("storage", handleSync);
      }
    };
  }, [userId]);

  const matchingTemplate = useMemo(() => {
    if (!user) return undefined;
    let combinedTemplates: any[] = [...mockPermissionTemplates];
    if (typeof window !== "undefined") {
      try {
        const sysStored = JSON.parse(localStorage.getItem("system_permission_templates") || "[]");
        const crmStored = JSON.parse(localStorage.getItem("crm_permission_templates") || "[]");
        if (Array.isArray(sysStored)) combinedTemplates.push(...sysStored);
        if (Array.isArray(crmStored)) combinedTemplates.push(...crmStored);
      } catch (e) { }
    }
    if (permissionTemplates.length > 0) {
      combinedTemplates.push(...permissionTemplates);
    }

    const dedupMap = new Map<string, any>();
    combinedTemplates.forEach((t) => {
      if (t?.name) dedupMap.set(t.name.toLowerCase().trim(), t);
    });
    const uniqueTemplates = Array.from(dedupMap.values());

    return (
      uniqueTemplates.find((t) => user.permissionTemplateId && t.id === user.permissionTemplateId) ||
      uniqueTemplates.find((t) => t.name.toLowerCase().trim() === (user.roleTemplate || "").toLowerCase().trim())
    );
  }, [user, permissionTemplates]);

  const parsedTemplateModules = useMemo(() => {
    if (!matchingTemplate?.modules) return [];
    if (typeof matchingTemplate.modules === "string") {
      try {
        return JSON.parse(matchingTemplate.modules);
      } catch {
        return [];
      }
    }
    return Array.isArray(matchingTemplate.modules) ? matchingTemplate.modules : [];
  }, [matchingTemplate]);

  const roleLowerStr = `${user?.roleTemplate || ""} ${user?.designation || ""}`.toLowerCase();
  const isSuperAdminTarget =
    user?.email === "admin@vtech.com" ||
    roleLowerStr.includes("super admin") ||
    roleLowerStr.includes("superadmin") ||
    roleLowerStr.includes("organization admin");
  const isFullBranchAdmin =
    !isSuperAdminTarget &&
    (roleLowerStr.includes("branch admin") || roleLowerStr.includes("branch manager")) &&
    (!matchingTemplate || parsedTemplateModules.length <= 4);

  const customDiff = useMemo(() => {
    if (!user) return { isCustomized: false, diffCount: 0 };
    return arePermissionsDifferentFromTemplate(user.customPermissions, parsedTemplateModules, isFullBranchAdmin);
  }, [user, parsedTemplateModules, isFullBranchAdmin]);

  const hasCustom = customDiff.isCustomized;

  const effectiveUserModules = useMemo(() => {
    if (!user) return [];

    // Build complete module definitions combining SMART_MODULE_DEFS + active backend systemModules
    const baseMap = new Map<string, any>();
    SMART_MODULE_DEFS.forEach((def) => {
      baseMap.set(def.module.toLowerCase().trim(), {
        module: def.module,
        subText: def.subText,
        allowedActions: def.allowedActions
      });
    });
    if (systemModules.length > 0) {
      systemModules.forEach((m: any) => {
        const rawName = (m.name || m.module || "").trim();
        if (!rawName) return;
        const key = rawName.toLowerCase();
        const existing = baseMap.get(key);
        const derived = deriveAllowedActions(m);
        baseMap.set(key, {
          module: rawName,
          subText: m.subText || existing?.subText || `${rawName} access parameters`,
          allowedActions: derived.length > 0 ? derived : (existing?.allowedActions || ["view"])
        });
      });
    }

    const baseDefs = Array.from(baseMap.values());
    const sourcePerms = hasCustom ? user.customPermissions : parsedTemplateModules;
    const permMap = buildCanonicalPermissionMap(sourcePerms);

    return baseDefs.map((def) => {
      const mPerms = permMap.get(normalizeModuleName(def.module)) || {};
      const permsObj: Record<string, boolean> = {};
      (def.allowedActions || []).forEach((action: PermissionAction) => {
        if (isSuperAdminTarget || (isFullBranchAdmin && !hasCustom)) {
          permsObj[action] = true;
        } else {
          permsObj[action] = Boolean(mPerms[action]);
        }
      });
      return {
        module: def.module,
        subText: def.subText,
        allowedActions: def.allowedActions,
        permissions: permsObj
      };
    });
  }, [user, systemModules, hasCustom, parsedTemplateModules, isSuperAdminTarget, isFullBranchAdmin]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-2">
        <Loader2 className="h-8 w-8 text-blue-600 animate-spin" />
        <p className="text-xs text-slate-400 font-semibold">Loading user details...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="text-center py-12 text-sm text-slate-500 font-semibold">
        User not found.
      </div>
    );
  }

  const tabs = [
    { id: "overview", label: "Overview", icon: User },
    { id: "permissions", label: "Permissions", icon: Shield },
    { id: "assigned", label: "Assigned Data", icon: Sparkles },
    { id: "sessions", label: "Login Sessions", icon: Clock },
    { id: "activity", label: "Activity Logs", icon: ClipboardList },
    { id: "documents", label: "Documents", icon: FileText }
  ];

  const formatJoiningDate = (dateStr?: string) => {
    if (!dateStr || dateStr === "-") return "Not Set";
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "long",
      year: "numeric"
    });
  };

  const isOwnProfile = Boolean(
    user && currentSessionUser && (user.id === currentSessionUser.id || user.email === currentSessionUser.email)
  );

  return (
    <div className="space-y-5 bg-[#f8f9fc]">

      {/* Header Back Controls */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => {
            if (typeof window !== "undefined") {
              const url = new URL(window.location.href);
              url.searchParams.delete("id");
              url.searchParams.delete("userId");
              window.history.pushState({}, "", url.pathname.replace(/\/details$/, ""));
            }
            onViewChange(isOwnProfile ? "dashboard" : "users");
          }}
          className="rounded-lg border border-slate-200 bg-white p-2 hover:bg-slate-50 transition-colors shadow-sm cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4 text-slate-600" />
        </button>
        <div>
          <h2 className="text-[18px] font-bold text-slate-800 tracking-tight">
            {isOwnProfile ? "My Profile & Account" : "User Details (View Mode)"}
          </h2>
          <p className="text-[11px] text-slate-400 font-semibold mt-0.5">
            {isOwnProfile ? "Personal profile, credentials, branch role, and activity details." : "complete user information, permissions and activity."}
          </p>
        </div>
      </div>

      {/* Main Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">

        {/* Left Side Profile Card */}
        <div className="lg:col-span-3 space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-5 text-center">
            <div className="flex flex-col items-center">
              {user.profilePhoto ? (
                <img
                  src={user.profilePhoto}
                  alt={user.name}
                  className="h-20 w-20 rounded-full object-cover border-2 border-slate-100 shadow-sm"
                />
              ) : (
                <div className="h-20 w-20 rounded-full bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center font-bold text-2xl shadow-sm">
                  {user.name.split(" ").map(w => w[0]).join("").slice(0, 2)}
                </div>
              )}

              <div className="mt-3.5 space-y-1">
                <div className="flex items-center justify-center gap-1.5 flex-wrap">
                  <h3 className="text-sm font-extrabold text-slate-800">{user.name}</h3>
                  <span className={cn(
                    "inline-flex items-center rounded-full px-2 py-0.5 text-[9px] font-extrabold",
                    user.status === "Active" ? "bg-emerald-500/10 text-emerald-600" : "bg-rose-500/10 text-rose-600"
                  )}>
                    {user.status}
                  </span>
                </div>
                <p className="text-xs text-slate-400 font-semibold">{user.roleTemplate}</p>
                <p className="text-[10px] text-slate-400 font-bold tracking-wider">{user.employeeId}</p>
              </div>
            </div>

            <div className="h-px bg-slate-100" />

            <div className="space-y-3.5 text-left text-xs text-slate-650 font-semibold px-1">
              <div className="flex items-center gap-3">
                <Mail className="h-4 w-4 text-slate-400 flex-shrink-0" />
                <span className="truncate">{user.email}</span>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="h-4 w-4 text-slate-400 flex-shrink-0" />
                <span>{user.mobile}</span>
              </div>
              <div className="flex items-center gap-3">
                <Building2 className="h-4 w-4 text-slate-400 flex-shrink-0" />
                <span className="truncate">{user.branch}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side Tabs & Detail Sheets */}
        <div className="lg:col-span-9 space-y-4">

          {/* Tabs Navigation Header */}
          <div className="flex border-b border-slate-200 overflow-x-auto space-x-6 scrollbar-none bg-white p-3 rounded-xl border shadow-sm">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "flex items-center gap-2 pb-1 text-xs font-bold border-b-2 border-transparent transition-all outline-none cursor-pointer",
                    activeTab === tab.id
                      ? "border-blue-600 text-blue-600 font-extrabold"
                      : "text-slate-400 hover:text-slate-600"
                  )}
                >
                  <Icon className="h-4 w-4 flex-shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Dynamic Tab Panels */}
          <div className="min-h-[50vh]">

            {/* Panel 1: Overview */}
            {activeTab === "overview" && (
              <div className="space-y-4">
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
                  <div className="border-b border-slate-100 pb-3">
                    <h4 className="text-sm font-bold text-slate-800">User Information</h4>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-xs font-semibold text-slate-600">
                    <div className="flex items-center justify-between border-b border-slate-50 pb-2">
                      <span className="text-slate-400">Full Name</span>
                      <span className="text-slate-800 font-bold">{user.name}</span>
                    </div>
                    <div className="flex items-center justify-between border-b border-slate-50 pb-2">
                      <span className="text-slate-400">Email</span>
                      <span className="text-slate-800 font-bold">{user.email}</span>
                    </div>
                    <div className="flex items-center justify-between border-b border-slate-50 pb-2">
                      <span className="text-slate-400">Mobile</span>
                      <span className="text-slate-800 font-bold">{user.mobile}</span>
                    </div>
                    <div className="flex items-center justify-between border-b border-slate-50 pb-2">
                      <span className="text-slate-400">Branch</span>
                      <span className="text-slate-800 font-bold">{user.branch}</span>
                    </div>
                    <div className="flex items-center justify-between border-b border-slate-50 pb-2">
                      <span className="text-slate-400">Designation</span>
                      <span className="text-slate-800 font-bold">{user.designation}</span>
                    </div>
                    <div className="flex items-center justify-between border-b border-slate-50 pb-2">
                      <span className="text-slate-400">Employee ID</span>
                      <span className="text-slate-800 font-bold">{user.employeeId}</span>
                    </div>
                    <div className="flex items-center justify-between border-b border-slate-50 pb-2">
                      <span className="text-slate-400">Joining Date</span>
                      <span className="text-slate-800 font-bold">{formatJoiningDate(user.joiningDate)}</span>
                    </div>
                    <div className="flex items-center justify-between border-b border-slate-50 pb-2">
                      <span className="text-slate-400">Status</span>
                      <span className="text-emerald-600 font-extrabold">{user.status}</span>
                    </div>
                    <div className="flex items-center justify-between border-b border-slate-50 pb-2">
                      <span className="text-slate-400">Last Login</span>
                      <span className="text-slate-650 font-bold">{user.lastLogin || "Never logged in"}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Panel 2: Permissions (Dynamic System & Custom Permissions) */}
            {activeTab === "permissions" && (
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <div className="flex items-center gap-2">
                    <Shield className="h-4.5 w-4.5 text-blue-500" />
                    <h3 className="text-xs font-bold text-slate-700">Module Access Permissions</h3>
                  </div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase">TEMPLATE DEFAULT: {user.roleTemplate.toUpperCase()}</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50/50 p-4 border border-slate-100 rounded-xl mb-4 text-xs font-semibold text-slate-650">
                  <div className="flex justify-between items-center md:border-r md:border-slate-200 md:pr-4">
                    <span className="text-slate-400">Role Template</span>
                    <span className="text-slate-800 font-bold">{user.roleTemplate}</span>
                  </div>
                  <div className="flex justify-between items-center md:pl-4">
                    <span className="text-slate-400">Custom Permissions</span>
                    <span className="text-slate-800 font-bold">
                      {hasCustom ? `Yes (${customDiff.diffCount} module${customDiff.diffCount === 1 ? "" : "s"} customized)` : "No (Default Template)"}
                    </span>
                  </div>
                </div>

                {/* Dynamic Permissions Table */}
                <div className="overflow-x-auto w-full border border-slate-100 rounded-xl">
                  <table className="w-full text-left text-xs border-collapse min-w-[650px]">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase">
                        <th className="py-3 px-4">Module Name</th>
                        <th className="py-3 px-3 text-center">Read / View</th>
                        <th className="py-3 px-3 text-center">Create / Add</th>
                        <th className="py-3 px-3 text-center">Edit / Modify</th>
                        <th className="py-3 px-3 text-center">Delete / Remove</th>
                        <th className="py-3 px-3 text-center">Assign</th>
                        <th className="py-3 px-3 text-center">Approve</th>
                        <th className="py-3 px-3 text-center">Export</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-semibold text-slate-650">
                      {effectiveUserModules.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-8 text-center text-slate-400 font-semibold">
                            No permissions configured for this user.
                          </td>
                        </tr>
                      ) : (
                        effectiveUserModules.map((mod: any, idx: number) => {
                          const perms = mod.permissions || {};
                          const allowed = mod.allowedActions || [];

                          const isViewAllowed = allowed.includes("view");
                          const isCreateAllowed = allowed.includes("create");
                          const isEditAllowed = allowed.includes("edit");
                          const isDeleteAllowed = allowed.includes("delete");
                          const isAssignAllowed = allowed.includes("assign");
                          const isApproveAllowed = allowed.includes("approve");
                          const isExportAllowed = allowed.includes("export");

                          return (
                            <tr key={mod.id ? `${mod.id}-${idx}` : mod.module ? `${mod.module}-${idx}` : `mod-${idx}`} className="hover:bg-slate-50/50 transition-colors">
                              <td className="py-3 px-4 font-bold text-slate-750">
                                <div>
                                  <p className="text-slate-800 font-bold">{mod.module}</p>
                                  {mod.subText && <p className="text-[9.5px] text-slate-400 font-normal">{mod.subText}</p>}
                                </div>
                              </td>
                              <td className="py-3 px-3 text-center">
                                {isViewAllowed ? (
                                  perms.view ? <span className="text-emerald-600 font-extrabold text-sm">✓</span> : <span className="text-slate-300 font-bold">✕</span>
                                ) : (
                                  <span className="text-slate-300 font-bold">—</span>
                                )}
                              </td>
                              <td className="py-3 px-3 text-center">
                                {isCreateAllowed ? (
                                  perms.create ? <span className="text-emerald-600 font-extrabold text-sm">✓</span> : <span className="text-slate-300 font-bold">✕</span>
                                ) : (
                                  <span className="text-slate-300 font-bold">—</span>
                                )}
                              </td>
                              <td className="py-3 px-3 text-center">
                                {isEditAllowed ? (
                                  perms.edit ? <span className="text-emerald-600 font-extrabold text-sm">✓</span> : <span className="text-slate-300 font-bold">✕</span>
                                ) : (
                                  <span className="text-slate-300 font-bold">—</span>
                                )}
                              </td>
                              <td className="py-3 px-3 text-center">
                                {isDeleteAllowed ? (
                                  perms.delete ? <span className="text-emerald-600 font-extrabold text-sm">✓</span> : <span className="text-slate-300 font-bold">✕</span>
                                ) : (
                                  <span className="text-slate-300 font-bold">—</span>
                                )}
                              </td>
                              <td className="py-3 px-3 text-center">
                                {isAssignAllowed ? (
                                  perms.assign ? <span className="text-emerald-600 font-extrabold text-sm">✓</span> : <span className="text-slate-300 font-bold">✕</span>
                                ) : (
                                  <span className="text-slate-300 font-bold">—</span>
                                )}
                              </td>
                              <td className="py-3 px-3 text-center">
                                {isApproveAllowed ? (
                                  perms.approve ? <span className="text-emerald-600 font-extrabold text-sm">✓</span> : <span className="text-slate-300 font-bold">✕</span>
                                ) : (
                                  <span className="text-slate-300 font-bold">—</span>
                                )}
                              </td>
                              <td className="py-3 px-3 text-center">
                                {isExportAllowed ? (
                                  perms.export ? <span className="text-emerald-600 font-extrabold text-sm">✓</span> : <span className="text-slate-300 font-bold">✕</span>
                                ) : (
                                  <span className="text-slate-300 font-bold">—</span>
                                )}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Panel 3: Assigned Data */}
            {activeTab === "assigned" && (
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
                  <Sparkles className="h-4.5 w-4.5 text-blue-500" />
                  <h3 className="text-xs font-bold text-slate-700">Assigned Inquiries & Portfolios</h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4 text-center">
                    <p className="text-slate-400 font-bold text-[9px] uppercase">Leads Assigned</p>
                    <p className="text-2xl font-extrabold text-slate-800 mt-1">{assignedData.leadsAssigned}</p>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4 text-center">
                    <p className="text-slate-400 font-bold text-[9px] uppercase">Follow-ups</p>
                    <p className="text-2xl font-extrabold text-slate-850 mt-1">{assignedData.followUpsCount}</p>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4 text-center">
                    <p className="text-slate-400 font-bold text-[9px] uppercase">Admissions Portal</p>
                    <p className="text-2xl font-extrabold text-emerald-600 mt-1">{assignedData.admissionsCount}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Panel 4: Login Sessions */}
            {activeTab === "sessions" && (
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <h3 className="text-xs font-bold text-slate-700 flex items-center gap-2">
                    <Clock className="h-4.5 w-4.5 text-blue-500" />
                    <span>Authenticated Device Log</span>
                  </h3>
                </div>

                <div className="divide-y divide-slate-100">
                  {userSessions.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-400 font-semibold">No login sessions recorded.</p>
                  ) : (
                    userSessions.map((sess) => (
                      <div key={sess.id} className="py-3 flex justify-between items-center gap-4 text-xs font-semibold text-slate-650">
                        <div>
                          <p className="font-bold text-slate-700">{sess.device}</p>
                          <p className="text-[10px] text-slate-400 mt-0.5">
                            {sess.ipAddress} • {sess.location} • {new Date(sess.loginTime).toLocaleString()}
                          </p>
                        </div>
                        {sess.isCurrent && (
                          <span className="bg-emerald-500/10 text-emerald-600 font-bold text-[9px] px-2 py-0.5 rounded-full">Current Session</span>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* Panel 5: Activity Logs */}
            {activeTab === "activity" && (
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
                  <ClipboardList className="h-4.5 w-4.5 text-blue-500" />
                  <h3 className="text-xs font-bold text-slate-700">Audit Activity Logs</h3>
                </div>

                <div className="overflow-x-auto w-full">
                  <table className="w-full text-left text-xs border-collapse min-w-[500px]">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-100 text-[10px] font-bold text-slate-500 uppercase">
                        <th className="py-2.5 px-4">Timestamp</th>
                        <th className="py-2.5 px-4">Action</th>
                        <th className="py-2.5 px-4">Details</th>
                        <th className="py-2.5 px-4">IP Address</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-semibold text-slate-650">
                      {userActivityLogs.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-6 text-center text-xs text-slate-400 font-semibold">No activity logs recorded.</td>
                        </tr>
                      ) : (
                        userActivityLogs.map((act) => (
                          <tr key={act.id}>
                            <td className="py-2.5 px-4 text-slate-400">{new Date(act.createdAt).toLocaleString()}</td>
                            <td className="py-2.5 px-4 font-bold text-slate-750">{act.action}</td>
                            <td className="py-2.5 px-4 text-slate-600">{act.details}</td>
                            <td className="py-2.5 px-4 text-slate-550">{act.ipAddress}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Panel 6: Documents */}
            {activeTab === "documents" && (
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
                  <FileText className="h-4.5 w-4.5 text-blue-500" />
                  <h3 className="text-xs font-bold text-slate-700">Employee Documents</h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {userDocuments.length === 0 ? (
                    <p className="col-span-2 py-6 text-center text-xs text-slate-400 font-semibold">No documents uploaded for this employee.</p>
                  ) : (
                    userDocuments.map((doc) => (
                      <div key={doc.id} className="rounded-xl border border-slate-100 p-4 flex items-center justify-between bg-slate-50/50 hover:bg-slate-50 transition-colors">
                        <div className="flex items-center gap-3">
                          <FileText className="h-6 w-6 text-blue-500" />
                          <div className="text-left font-semibold text-xs">
                            <p className="text-slate-750 font-bold leading-tight">{doc.title}</p>
                            <p className="text-[10px] text-slate-400 mt-1">{doc.fileType} • {doc.size}</p>
                          </div>
                        </div>
                        <button className="text-[10px] font-bold text-blue-600 border border-blue-200 rounded px-2.5 py-1 bg-white hover:bg-blue-50 shadow-sm transition-colors">
                          Download
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

          </div>

        </div>

      </div>

    </div>
  );
}
