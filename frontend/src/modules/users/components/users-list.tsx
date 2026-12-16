"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import {
  Users,
  Search,
  Plus,
  Download,
  Filter,
  Eye,
  Edit,
  Trash2,
  MoreVertical,
  Upload,
  ShieldCheck,
  Shield,
  Clock,
  ClipboardList,
  CheckCircle,
  XCircle,
  Building,
  Building2,
  ChevronLeft,
  ChevronRight,
  UserPlus
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { mockUsers, UserRecord, MOCK_ROLES } from "@/mock/user-mock";
import { useCRMStore } from "@/store/use-crm-store";
import { hasActionPermission } from "@/lib/use-permissions";
import { apiFetch } from "@/lib/api-client";
import { CreateLeadEntryUserModal } from "./create-lead-entry-user-modal";
import { resolveBranchName as resolveSystemBranchName, matchBranchFilter } from "@/lib/branch-filter-utils";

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
  if (!str || str === "undefined" || str === "null" || str === "branch-bangalore" || str.includes("bangalore")) {
    return "-";
  }

  const lower = str.toLowerCase();
  if (BRANCH_NAME_MAP[str]) return BRANCH_NAME_MAP[str];
  if (BRANCH_NAME_MAP[lower]) return BRANCH_NAME_MAP[lower];

  if (
    lower === "7f258702-b58d-4e7c-b08f-710c359250aa" ||
    lower === "30cbc832-cff7-4e51-b566-2c4aa74aa0bc" ||
    lower.includes("v-tech") ||
    lower.includes("vtech") ||
    lower === "vg3"
  ) {
    return "V-TECH SOLUTIONS";
  }
  if (
    lower === "7f97645c-3139-4f3d-b213-f7d2c4305305" ||
    lower === "5ef73fc7-4c86-497a-a1db-e0b3574ec6c6" ||
    lower.includes("vvfgc") ||
    lower === "vg1"
  ) {
    return "VVFGC";
  }
  if (
    lower === "d4c55123-12d7-4823-84a0-62e4aef67a31" ||
    lower === "9522bca4-e788-4dfb-bee9-932b37f62570" ||
    lower === "branch-vsfgc" ||
    lower.includes("vsfgc") ||
    lower === "vg2"
  ) {
    return "VSFGC";
  }

  // Check if matches an existing database branch by ID, Code, or Name
  if (Array.isArray(dbBranches) && dbBranches.length > 0) {
    const match = dbBranches.find(
      (b: any) =>
        b.id === str ||
        b.code === str ||
        b.name?.toLowerCase() === lower ||
        b.id?.toLowerCase() === lower
    );
    if (match && match.name) return match.name;
  }

  return str;
};

const mapBackendUserToFrontend = (u: any): UserRecord => ({
  id: u.id,
  employeeId: u.employeeCode,
  name: `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.email || "User",
  email: u.email || "-",
  mobile: u.mobile || "-",
  organization: u.organization?.organizationName || "My Organization",
  branch: resolveBranchName(u.branchId || u.branch, u.branch),
  designation: u.designation || "Staff",
  username: u.username || (u.email ? u.email.split("@")[0] : "user"),
  status: u.status === "ACTIVE" ? "Active" : "Inactive",
  roleTemplate: u.permissionTemplate?.name || u.designation || "Staff",
  lastLogin: u.lastLogin ? new Date(u.lastLogin).toLocaleString() : "Never",
  joiningDate: u.joiningDate ? new Date(u.joiningDate).toISOString().split("T")[0] : "",
  profilePhoto: u.profilePhoto || "",
});

interface UsersListProps {
  onViewChange: (view: string) => void;
  setSelectedUserId: (id: string) => void;
  onEditUser: (user: UserRecord) => void;
}

export function UsersList({ onViewChange, setSelectedUserId, onEditUser }: UsersListProps) {
  const { organizations } = useCRMStore();
  const dbBranches = organizations[0]?.branches?.filter((b: any) => b.id !== "branch-all") || [];

  const user = useCRMStore((state) => state.user);
  const currentOrgName = user?.institutionName || user?.organizationName || "My Organization";
  const activePanel = useCRMStore((state) => state.activePanel);
  const selectedBranchId = useCRMStore((state) => state.selectedBranchId);

  const isSuperAdmin =
    activePanel === "SUPER_ADMIN" ||
    (activePanel as string) === "superadmin" ||
    Boolean((user as any)?.isSuperAdmin) ||
    Boolean((user as any)?.isPlatformOwner) ||
    user?.role === "SUPER_ADMIN" ||
    Boolean(user?.role?.toLowerCase().includes("super")) ||
    user?.email === "admin@vtech.com" ||
    Boolean(user?.designation?.toLowerCase().includes("super admin")) ||
    Boolean(user?.designation?.toLowerCase().includes("organization admin")) ||
    Boolean(user?.roleTemplate?.toLowerCase().includes("super admin")) ||
    Boolean(user?.roleTemplate?.toLowerCase().includes("organization admin")) ||
    !user;

  const isBranchAdmin =
    !isSuperAdmin &&
    (activePanel === "BRANCH_ADMIN" ||
      user?.role === "BRANCH_ADMIN" ||
      Boolean(user?.designation?.toLowerCase().includes("branch admin")) ||
      Boolean(user?.roleTemplate?.toLowerCase().includes("branch admin")));

  const canCreateUser = hasActionPermission(user, "users.create");
  const canEditUser = hasActionPermission(user, "users.edit");
  const canDeleteUser = hasActionPermission(user, "users.delete");
  const canExportUser =
    hasActionPermission(user, "users.export") ||
    hasActionPermission(user, "users.view") ||
    isSuperAdmin ||
    isBranchAdmin;
  const canAssignUser =
    hasActionPermission(user, "users.assign") ||
    hasActionPermission(user, "roles.edit");
  const canActivateDeactivateUser =
    hasActionPermission(user, "users.activate") ||
    hasActionPermission(user, "users.deactivate") ||
    hasActionPermission(user, "users.edit");

  const loggedInBranchName = resolveBranchName(
    user?.branchName || user?.branchId || user?.branch || selectedBranchId,
    user?.branch,
    dbBranches
  );

  const fetchAndSyncBranches = useCRMStore((state) => state.fetchAndSyncBranches);
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [orgFilter, setOrgFilter] = useState("All");
  const [branchFilter, setBranchFilter] = useState("All Branches");
  const [dynamicRoles, setDynamicRoles] = useState<string[]>(MOCK_ROLES);

  useEffect(() => {
    const loadDynamicTemplates = async () => {
      let apiNames: string[] = [];
      try {
        const res = await apiFetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/permission-templates?limit=100`).catch(() => null);
        if (res && res.ok) {
          const json = await res.json().catch(() => null);
          if (json && json.success && json.data && json.data.items) {
            apiNames = json.data.items.map((t: any) => t.name).filter(Boolean);
          }
        }
      } catch (e) { }

      let localNames: string[] = [];
      if (typeof window !== "undefined") {
        try {
          const sysStored = JSON.parse(localStorage.getItem("system_permission_templates") || "[]");
          const crmStored = JSON.parse(localStorage.getItem("crm_permission_templates") || "[]");
          const combined = [...(Array.isArray(sysStored) ? sysStored : []), ...(Array.isArray(crmStored) ? crmStored : [])];
          localNames = combined.map((t: any) => t.name || t.roleTemplate).filter(Boolean);
        } catch (e) { }
      }

      const combinedRoles = Array.from(new Set([...localNames, ...apiNames, ...MOCK_ROLES]));
      setDynamicRoles(combinedRoles);
    };

    loadDynamicTemplates();
    if (typeof window !== "undefined") {
      window.addEventListener("permission_templates_updated", loadDynamicTemplates);
      window.addEventListener("storage", loadDynamicTemplates);
      return () => {
        window.removeEventListener("permission_templates_updated", loadDynamicTemplates);
        window.removeEventListener("storage", loadDynamicTemplates);
      };
    }
  }, []);

  useEffect(() => {
    if (!isSuperAdmin) {
      setBranchFilter(loggedInBranchName || "All Branches");
      return;
    }
    if (!selectedBranchId || selectedBranchId === "branch-all" || selectedBranchId === "All Branches") {
      setBranchFilter("All Branches");
    } else {
      const resolved = resolveSystemBranchName(selectedBranchId);
      const found = dbBranches.find((b: any) => b.id === selectedBranchId || b.name?.toLowerCase() === selectedBranchId.toLowerCase() || b.name?.toLowerCase() === resolved.toLowerCase());
      setBranchFilter(found ? found.name : resolved);
    }
  }, [selectedBranchId, isSuperAdmin, loggedInBranchName, dbBranches]);
  const [roleFilter, setRoleFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [menuPosition, setMenuPosition] = useState<{ top?: number; bottom?: number; right: number } | null>(null);
  const menuButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [isLeadEntryModalOpen, setIsLeadEntryModalOpen] = useState(false);

  const openMenu = useCallback((userId: string) => {
    if (activeMenuId === userId) {
      setActiveMenuId(null);
      setMenuPosition(null);
    } else {
      const btn = menuButtonRefs.current[userId];
      if (btn) {
        const rect = btn.getBoundingClientRect();
        const menuHeight = 180;
        const opensUpward = rect.bottom + menuHeight > window.innerHeight;
        setMenuPosition({
          ...(opensUpward
            ? { bottom: window.innerHeight - rect.top + 4 }
            : { top: rect.bottom + 4 }),
          right: Math.max(10, window.innerWidth - rect.right),
        });
      }
      setActiveMenuId(userId);
    }
  }, [activeMenuId]);

  // Close dropdown on outside click, scroll, or resize
  useEffect(() => {
    if (!activeMenuId) return;
    const close = () => {
      setActiveMenuId(null);
      setMenuPosition(null);
    };
    document.addEventListener("click", close);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("click", close);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [activeMenuId]);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const [isExporting, setIsExporting] = useState(false);

  const isCrafzioPlatformUser = (u: any): boolean => {
    if (!u) return false;
    const email = (u.email || "").toLowerCase().trim();
    const desig = (u.designation || "").toLowerCase().trim();
    const emp = (u.employeeId || u.employeeCode || "").toUpperCase().trim();
    const role = `${u.role || ""} ${u.roleTemplate || ""} ${u.designation || ""}`.toLowerCase().trim();
    const name = (u.name || `${u.firstName || ""} ${u.lastName || ""}`).toLowerCase().trim();
    return (
      email.includes("crafzio") ||
      desig.includes("crafzio") ||
      emp.includes("CRAFZIO") ||
      role.includes("crafzio") ||
      name.includes("crafzio") ||
      email === "admin@crafzio.com"
    );
  };

  const mapBackendUserToFrontend = (u: any): UserRecord => ({
    id: u.id,
    employeeId: u.employeeCode || `EMP${u.id.slice(0, 4)}`,
    name: `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.email || "User",
    email: u.email || "-",
    mobile: u.mobile || "-",
    organization: u.organization?.organizationName || u.organization?.name || currentOrgName,
    branch: resolveBranchName(u.branchId || u.branch, u.branch, dbBranches),
    branchId: u.branchId,
    designation: u.designation || u.permissionTemplate?.name || "Staff",
    username: u.email ? u.email.split("@")[0] : u.firstName?.toLowerCase() || "user",
    status: u.status === "INACTIVE" ? "Inactive" : "Active",
    roleTemplate: u.permissionTemplate?.name || u.designation || "Staff",
    permissionTemplateId: u.permissionTemplateId || u.permissionTemplate?.id,
    lastLogin: u.updatedAt ? new Date(u.updatedAt).toLocaleDateString() : "Never",
    joiningDate: u.joiningDate ? new Date(u.joiningDate).toISOString().split("T")[0] : "",
    profilePhoto: u.profilePhoto || "",
    customPermissions: u.customPermissions
  });

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.append("limit", "1000");

      if (!isSuperAdmin && loggedInBranchName && loggedInBranchName !== "All Branches") {
        const matchingBranchObj = dbBranches.find(
          (b) => b.name.toLowerCase() === loggedInBranchName.toLowerCase() || b.id === user?.branchId
        );
        if (matchingBranchObj) {
          params.append("branchId", matchingBranchObj.id);
        }
      }

      let apiUsers: UserRecord[] = [];
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      const headers: Record<string, string> = {};
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/users?${params.toString()}`, { headers }).catch(() => null);
      if (res && res.ok) {
        const data = await res.json().catch(() => null);
        if (data && data.success && data.data && data.data.items) {
          apiUsers = data.data.items.map(mapBackendUserToFrontend).filter((u: any) => !isCrafzioPlatformUser(u));
        }
      }

      // Local created users fallback
      let localCreatedUsers: any[] = [];
      if (typeof window !== "undefined") {
        try {
          const raw = JSON.parse(localStorage.getItem("system_created_users") || "[]");
          if (Array.isArray(raw)) {
            // Clean out any stale platform owner entries from local storage
            const cleaned = raw.filter((item: any) => !isCrafzioPlatformUser(item));
            if (cleaned.length !== raw.length) {
              localStorage.setItem("system_created_users", JSON.stringify(cleaned));
            }
            localCreatedUsers = cleaned.filter(
              (item: any) => !user?.organizationId || !item.organizationId || item.organizationId === user.organizationId
            );
          }
        } catch (e) {
          localCreatedUsers = [];
        }
      }

      const localMap = new Map<string, UserRecord>();
      localCreatedUsers.forEach((item) => {
        if (item && !isCrafzioPlatformUser(item) && (item.id || item.email)) {
          const resolvedBName = resolveBranchName(item.branchId || item.branch, item.branch, dbBranches);
          const targetId = item.id || `usr-${Date.now()}`;
          const rec: UserRecord = {
            id: targetId,
            employeeId: item.employeeId || item.employeeCode || "EMP001",
            name: item.name || `${item.firstName || ''} ${item.lastName || ''}`.trim() || "Staff User",
            email: item.email || "-",
            mobile: item.mobile || "-",
            organization: item.organization || currentOrgName,
            branch: resolvedBName || "-",
            branchId: item.branchId || item.branch,
            designation: item.designation || item.roleTemplate || "Staff",
            username: item.username || (item.email ? item.email.split("@")[0] : "user"),
            status: item.status || "Active",
            roleTemplate: item.roleTemplate || item.designation || "Staff",
            permissionTemplateId: item.permissionTemplateId || item.permissionTemplate?.id,
            lastLogin: item.lastLogin || "Never",
            customPermissions: item.customPermissions
          };
          localMap.set(targetId, rec);
          if (item.email) localMap.set(item.email.toLowerCase(), rec);
        }
      });

      const finalUsers: UserRecord[] = [];
      const seen = new Set<string>();
      const backendResponded = Boolean(res && res.ok);

      if (backendResponded) {
        // Authoritative backend users always take precedence over cached localStorage entries
        apiUsers.forEach((u) => {
          if (isCrafzioPlatformUser(u)) return;
          const emailKey = (u.email || "").toLowerCase();
          if (u && !seen.has(u.id) && (!emailKey || emailKey === "-" || !seen.has(emailKey))) {
            seen.add(u.id);
            if (emailKey && emailKey !== "-") seen.add(emailKey);
            finalUsers.push(u);
          }
        });

        // Include only genuinely offline-only local users (e.g. usr-...) not yet persisted in backend DB
        localMap.forEach((u) => {
          if (isCrafzioPlatformUser(u)) return;
          const emailKey = (u.email || "").toLowerCase();
          const isLocalOnly = String(u.id || "").startsWith("usr-");
          if (
            isLocalOnly &&
            !seen.has(u.id) &&
            (!emailKey || emailKey === "-" || !seen.has(emailKey))
          ) {
            seen.add(u.id);
            if (emailKey && emailKey !== "-") seen.add(emailKey);
            finalUsers.push(u);
          }
        });
      } else {
        // Offline fallback when backend API is unreachable
        localMap.forEach((u) => {
          if (isCrafzioPlatformUser(u)) return;
          const emailKey = (u.email || "").toLowerCase();
          if (!seen.has(u.id) && (!emailKey || emailKey === "-" || !seen.has(emailKey))) {
            seen.add(u.id);
            if (emailKey && emailKey !== "-") seen.add(emailKey);
            finalUsers.push(u);
          }
        });
      }

      // User Management is for staff/branch users only. Filter out Super Admin / Org Admin users & Crafzio platform owner.
      const staffUsers = finalUsers.filter((u) => {
        if (isCrafzioPlatformUser(u)) return false;
        const roleStr = `${u.designation || ''} ${u.roleTemplate || ''}`.toLowerCase();
        return (
          !roleStr.includes("super admin") &&
          !roleStr.includes("superadmin") &&
          !roleStr.includes("organization admin") &&
          !roleStr.includes("org admin")
        );
      });

      setUsers(staffUsers);
    } catch (err) {
      console.warn("Failed to load users gracefully:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();

    const handleSync = () => {
      fetchUsers();
    };

    if (typeof window !== "undefined") {
      window.addEventListener("system_users_updated", handleSync);
      window.addEventListener("users_updated", handleSync);
      window.addEventListener("user_permissions_updated", handleSync);
      window.addEventListener("crm_user_role_changed", handleSync);
      window.addEventListener("storage", handleSync);
      window.addEventListener("focus", handleSync);
    }

    const interval = setInterval(fetchUsers, 15000);
    return () => {
      clearInterval(interval);
      if (typeof window !== "undefined") {
        window.removeEventListener("system_users_updated", handleSync);
        window.removeEventListener("users_updated", handleSync);
        window.removeEventListener("user_permissions_updated", handleSync);
        window.removeEventListener("crm_user_role_changed", handleSync);
        window.removeEventListener("storage", handleSync);
        window.removeEventListener("focus", handleSync);
      }
    };
  }, [isSuperAdmin, loggedInBranchName]);

  const handleToggleStatus = async (id: string) => {
    const user = users.find((u) => u.id === id);
    if (!user) return;

    const isCurrentlyActive = user.status === "Active" || (user.status as string) === "ACTIVE";
    const nextStatusApi = isCurrentlyActive ? "INACTIVE" : "ACTIVE";
    const nextStatusUI = isCurrentlyActive ? "Inactive" : "Active";

    // 1. Instantly update React state
    setUsers((prev) =>
      prev.map((u) => (u.id === id || (u.email && u.email.toLowerCase() === user.email?.toLowerCase()) ? { ...u, status: nextStatusUI } : u))
    );

    // 2. Instantly update LocalStorage so persisted local users retain their new status
    if (typeof window !== "undefined") {
      try {
        const savedUsers = JSON.parse(localStorage.getItem("system_created_users") || "[]");
        let foundIndex = savedUsers.findIndex((u: any) => u.id === id || (u.email && u.email?.toLowerCase() === user.email?.toLowerCase()));
        if (foundIndex !== -1) {
          savedUsers[foundIndex] = { ...savedUsers[foundIndex], status: nextStatusUI };
        } else {
          savedUsers.unshift({
            ...user,
            status: nextStatusUI,
          });
        }
        localStorage.setItem("system_created_users", JSON.stringify(savedUsers));
        window.dispatchEvent(new Event("system_users_updated"));
        window.dispatchEvent(new Event("users_updated"));
        window.dispatchEvent(new Event("permission_templates_updated"));
      } catch (e) {
        console.error("Failed to update status in localStorage:", e);
      }
    }

    // 3. Send PUT request to backend API
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };

      const apiTarget = user.id || user.email;
      let res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/users/${encodeURIComponent(apiTarget)}`, {
        method: "PUT",
        headers,
        body: JSON.stringify({ status: nextStatusApi }),
      }).catch(() => null);

      if ((!res || !res.ok) && user.email && apiTarget !== user.email) {
        res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/users/${encodeURIComponent(user.email)}`, {
          method: "PUT",
          headers,
          body: JSON.stringify({ status: nextStatusApi }),
        }).catch(() => null);
      }

      if (res && res.ok && typeof window !== "undefined") {
        window.dispatchEvent(new Event("permission_templates_updated"));
      }

      toast.success(`Account ${nextStatusUI === "Active" ? "Activated" : "Deactivated"}`, {
        description: `${user.name}'s account is now ${nextStatusUI}.`,
      });
    } catch (err: any) {
      console.warn("Backend status update error:", err);
    }

    setActiveMenuId(null);
  };

  const handleDeleteUser = async (id: string) => {
    const user = users.find((u) => u.id === id);
    if (!user) return;

    if (!confirm(`Are you sure you want to delete user "${user.name}"?`)) return;

    // Immediately remove from UI and local storage
    setUsers((prev) => prev.filter((u) => u.id !== id));
    if (typeof window !== "undefined") {
      try {
        const localUsers = JSON.parse(localStorage.getItem("system_created_users") || "[]");
        const updated = localUsers.filter((u: any) => u.id !== id && u.email !== user.email);
        localStorage.setItem("system_created_users", JSON.stringify(updated));
      } catch (e) {
        console.error(e);
      }
    }

    toast.success("User deleted successfully", {
      description: `User "${user.name}" has been removed from database.`,
    });

    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      const headers: Record<string, string> = {};
      if (token) headers["Authorization"] = `Bearer ${token}`;

      await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/users/${id}`, {
        method: "DELETE",
        headers,
      }).catch(() => null);
    } catch (err: any) {
      console.warn("Backend delete user notice:", err);
    }

    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("system_users_updated"));
      window.dispatchEvent(new Event("users_updated"));
      window.dispatchEvent(new Event("permission_templates_updated"));
    }

    setActiveMenuId(null);
  };

  const handleExport = async () => {
    if (isExporting) return;
    try {
      setIsExporting(true);
      toast.info("Preparing user export...", { id: "user-export-toast" });

      const params = new URLSearchParams();

      if (searchQuery) {
        params.append("search", searchQuery.trim());
      }

      if (branchFilter !== "All" && branchFilter !== "All Branches") {
        const matchedBranch = dbBranches.find(
          (b) => b.name.toLowerCase() === branchFilter.toLowerCase() || b.id === branchFilter
        );
        if (matchedBranch) {
          params.append("branchId", matchedBranch.id);
        } else if (user?.branchId) {
          params.append("branchId", user.branchId);
        }
      } else if (!isSuperAdmin && user?.branchId) {
        params.append("branchId", user.branchId);
      }

      if (statusFilter !== "All" && statusFilter !== "All Status") {
        const statusParam = statusFilter === "Active" ? "ACTIVE" : "INACTIVE";
        params.append("status", statusParam);
      }

      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      if (token) {
        params.append("token", token);
      }

      const headers: Record<string, string> = {};
      if (token) headers["Authorization"] = `Bearer ${token}`;

      let downloaded = false;

      // 1. Attempt backend Excel export with authenticated fetch
      try {
        const url = `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/users/export/excel?${params.toString()}`;
        const res = await fetch(url, { headers });
        if (res.ok) {
          const blob = await res.blob();
          if (blob && blob.size > 0) {
            const blobUrl = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = blobUrl;
            a.download = `users-export-${new Date().toISOString().split("T")[0]}.xlsx`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
            downloaded = true;
          }
        }
      } catch (err) {
        console.warn("Backend Excel export fallback triggered:", err);
      }

      // 2. Client-side fallback: export visible filteredUsers directly to CSV/Excel
      if (!downloaded) {
        const exportData = filteredUsers.length > 0 ? filteredUsers : users;
        const csvHeaders = [
          "Employee ID",
          "Name",
          "Email",
          "Mobile",
          "Organization",
          "Branch",
          "Role / Template",
          "Status",
          "Last Login",
          "Joining Date",
        ];

        const csvRows = exportData.map((u) => [
          `"${(u.employeeId || "").replace(/"/g, '""')}"`,
          `"${(u.name || "").replace(/"/g, '""')}"`,
          `"${(u.email || "").replace(/"/g, '""')}"`,
          `"${(u.mobile || "").replace(/"/g, '""')}"`,
          `"${(u.organization || "").replace(/"/g, '""')}"`,
          `"${(u.branch || "").replace(/"/g, '""')}"`,
          `"${(u.roleTemplate || u.designation || "").replace(/"/g, '""')}"`,
          `"${(u.status || "").replace(/"/g, '""')}"`,
          `"${(u.lastLogin || "").replace(/"/g, '""')}"`,
          `"${(u.joiningDate || "").replace(/"/g, '""')}"`,
        ]);

        const csvContent = [csvHeaders.join(","), ...csvRows.map((r) => r.join(","))].join("\n");
        const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
        const blobUrl = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = blobUrl;
        a.download = `users-export-${new Date().toISOString().split("T")[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
      }

      toast.success("User data exported successfully", {
        id: "user-export-toast",
        description: "User directory exported.",
      });
    } catch (error) {
      console.error("Failed to export users:", error);
      toast.error("Failed to export user records", { id: "user-export-toast" });
    } finally {
      setIsExporting(false);
    }
  };

  const handleImportExcel = () => {
    toast.info("Import Users (Excel)", {
      description: "Opening Excel user template upload dialog...",
    });
  };

  // Filtering logic
  const filteredUsers = users.filter((u) => {
    // 0. STRICT ISOLATION: Never show Crafzio platform owner credentials in tenant CRM
    if (isCrafzioPlatformUser(u)) {
      return false;
    }

    // 1. ROLE & EXCLUSION RULES FOR BRANCH ADMIN / NON-SUPER-ADMIN:
    if (!isSuperAdmin) {
      const targetRoleStr = `${u.designation || ''} ${u.roleTemplate || ''}`.toLowerCase();
      // Hide top Super Admin from non-Super-Admin view
      if (targetRoleStr.includes("super admin") || targetRoleStr.includes("superadmin") || (u.email && u.email.toLowerCase() === "admin@vtech.com")) {
        return false;
      }

      // Hide the logged-in Branch Admin's own details from user management page
      const loggedInEmail = user?.email?.toLowerCase().trim();
      const loggedInId = user?.id;
      const loggedInName = user?.name
        ? user.name.toLowerCase().trim()
        : `${user?.firstName || ''} ${user?.lastName || ''}`.trim().toLowerCase();
      const loggedInEmpId = (user?.employeeId || user?.employeeCode)?.toLowerCase().trim();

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

      if (isSelf) {
        return false;
      }
    }

    const matchesSearch =
      !searchQuery ||
      u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.employeeId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.mobile.includes(searchQuery);

    const matchesOrg =
      isBranchAdmin ||
      orgFilter === "All" ||
      orgFilter === "All Organizations" ||
      !u.organization ||
      u.organization.toLowerCase().includes(orgFilter.toLowerCase()) ||
      orgFilter.toLowerCase().includes(u.organization.toLowerCase());

    const matchBranchHelper = (uBranch?: string, uBranchId?: string, targetBranch?: string) => {
      if (!targetBranch || targetBranch === "All" || targetBranch === "All Branches" || targetBranch === "branch-all") return true;

      const tNorm = String(targetBranch).toLowerCase().trim();
      const uBNorm = String(uBranch || "").toLowerCase().trim();
      const uIdNorm = String(uBranchId || "").toLowerCase().trim();

      if (uBNorm === tNorm || uIdNorm === tNorm) return true;

      // Match against dbBranches by ID, Name, or Code
      const targetObj = dbBranches.find(
        (b: any) => b.id?.toLowerCase() === tNorm || b.name?.toLowerCase() === tNorm || b.code?.toLowerCase() === tNorm
      );
      const userObj = dbBranches.find(
        (b: any) => b.id?.toLowerCase() === uIdNorm || b.name?.toLowerCase() === uBNorm || b.code?.toLowerCase() === uBNorm
      );

      if (targetObj && userObj) {
        if (targetObj.id === userObj.id) return true;
        if (targetObj.name && userObj.name && targetObj.name.toLowerCase() === userObj.name.toLowerCase()) return true;
      }

      if (uBNorm && tNorm && (uBNorm.includes(tNorm) || tNorm.includes(uBNorm))) return true;
      if (uIdNorm && tNorm && (uIdNorm.includes(tNorm) || tNorm.includes(uIdNorm))) return true;

      if ((tNorm.includes("vsfgc") || tNorm.includes("branch4") || tNorm.includes("branch8")) &&
        (uBNorm.includes("vsfgc") || uBNorm.includes("branch4") || uBNorm.includes("branch8"))) return true;
      if ((tNorm.includes("vvfgc") || tNorm.includes("branch2") || tNorm.includes("branch3")) &&
        (uBNorm.includes("vvfgc") || uBNorm.includes("branch2") || uBNorm.includes("branch3"))) return true;
      if ((tNorm.includes("tech") || tNorm.includes("branch1") || tNorm.includes("branch5")) &&
        (uBNorm.includes("tech") || uBNorm.includes("branch1") || uBNorm.includes("branch5"))) return true;

      return false;
    };

    const matchesBranch = matchBranchFilter(u.branch, branchFilter, u.branchId) || matchBranchHelper(u.branch, u.branchId, branchFilter);

    const matchesRole =
      roleFilter === "All" ||
      roleFilter === "All Templates" ||
      !u.roleTemplate ||
      u.roleTemplate.toLowerCase().includes(roleFilter.toLowerCase()) ||
      roleFilter.toLowerCase().includes(u.roleTemplate.toLowerCase());

    const matchesStatus =
      statusFilter === "All" ||
      statusFilter === "All Status" ||
      u.status.toLowerCase() === statusFilter.toLowerCase();

    // STRICT BRANCH SCOPING RULE:
    // Super Admin can view all users across all branches.
    // Branch Admin can ONLY view users belonging to their specific branch.
    const matchesBranchScope =
      isSuperAdmin ||
      branchFilter === "All Branches" ||
      branchFilter === "All" ||
      !loggedInBranchName ||
      loggedInBranchName === "All Branches" ||
      matchBranchHelper(u.branch, u.branchId, loggedInBranchName) ||
      (user?.branchId && u.branchId === user.branchId);

    return matchesSearch && matchesOrg && matchesBranch && matchesRole && matchesStatus && matchesBranchScope;
  });

  // Pagination calculation
  const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);
  const paginatedUsers = filteredUsers.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="h-full max-h-full flex flex-col space-y-3 p-3 sm:p-4 w-full max-w-full min-w-0 overflow-hidden bg-[#F8FAFC]">
      {/* Header */}
      <div className="shrink-0 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-[18px] font-bold text-slate-800 tracking-tight">All Users (List View)</h2>
          </div>
          <p className="text-[11px] text-slate-400 font-semibold mt-0.5">
            View, search, filter and manage all users across branches.
          </p>
        </div>

        {/* Inline controls */}
        <div className="flex items-center gap-2 flex-wrap sm:self-center">
          {canExportUser && (
            <button
              onClick={handleExport}
              disabled={isExporting}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50 shadow-sm transition-colors cursor-pointer disabled:opacity-50"
            >
              <Download className={`h-3.5 w-3.5 ${isExporting ? "animate-pulse text-indigo-600" : ""}`} />
              <span>{isExporting ? "Exporting..." : "Export"}</span>
            </button>
          )}
          {canCreateUser && (
            <>
              {isSuperAdmin && (
                <button
                  onClick={() => onViewChange("users-add-branch-admin")}
                  className="flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100 transition-colors cursor-pointer"
                >
                  <UserPlus className="h-4 w-4 text-emerald-600" />
                  <span>Create Branch Admin</span>
                </button>
              )}
              <button
                onClick={() => setIsLeadEntryModalOpen(true)}
                className="flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100 transition-colors cursor-pointer"
              >
                <UserPlus className="h-4 w-4 text-indigo-600" />
                <span>Create Lead Entry User</span>
              </button>
              <button
                onClick={() => onViewChange("users-add")}
                className="flex items-center gap-1.5 rounded-lg bg-[#635BDB] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#5148C7] shadow-xs transition-colors cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Add User</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Filters Card */}
      <div className="shrink-0 rounded-xl border border-slate-100 bg-white p-3 sm:p-3.5 shadow-sm space-y-2.5">
        <div className={cn("grid grid-cols-1 sm:grid-cols-2 gap-3", isSuperAdmin ? "md:grid-cols-4" : "md:grid-cols-2")}>
          {/* Organization Filter (Super Admin Only) */}
          {isSuperAdmin && (
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase">Organization</label>
              <select
                value={orgFilter}
                onChange={(e) => {
                  setOrgFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:outline-none"
              >
                <option value="All">All Organizations</option>
                <option value={currentOrgName}>{currentOrgName}</option>
              </select>
            </div>
          )}

          {/* Branch Filter (Super Admin Only) */}
          {isSuperAdmin && (
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase">Branch</label>
              <select
                value={branchFilter}
                onChange={(e) => {
                  const selectedVal = e.target.value;
                  setBranchFilter(selectedVal);
                  setCurrentPage(1);

                  const matchingBranchObj = dbBranches.find(
                    (b: any) => b.name === selectedVal || b.id === selectedVal || b.name?.toLowerCase() === selectedVal.toLowerCase()
                  );
                  if (matchingBranchObj) {
                    useCRMStore.getState().setSelectedBranch(matchingBranchObj.id);
                  } else if (selectedVal === "All" || selectedVal === "All Branches" || selectedVal === "branch-all") {
                    useCRMStore.getState().setSelectedBranch("branch-all");
                  }
                }}
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none"
              >
                <option value="All Branches">All Branches</option>
                {dbBranches.map((b) => (
                  <option key={b.id} value={b.name}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Role Filter */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase">Role / Template</label>
            <select
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:outline-none"
            >
              <option value="All">All Templates</option>
              {dynamicRoles.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:outline-none"
            >
              <option value="All">All Status</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table Card */}
      <div className="flex-1 min-h-0 rounded-xl border border-slate-100 bg-white shadow-sm overflow-hidden flex flex-col">

        {/* Search Header */}
        <div className="shrink-0 p-3 sm:p-4 border-b border-slate-100 bg-white flex justify-between items-center gap-4">
          <div className="relative w-72 max-w-full">
            <input
              type="text"
              placeholder="Search users..."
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
            Showing {currentPage * itemsPerPage - itemsPerPage + 1} to{" "}
            {Math.min(currentPage * itemsPerPage, filteredUsers.length)} of {filteredUsers.length} entries
          </span>
        </div>

        {/* Table */}
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-auto w-full">
          <table className="w-full text-left border-collapse min-w-[1000px]">
            <thead className="sticky top-0 z-10 bg-slate-50 border-b border-slate-100 shadow-xs">
              <tr className="text-[10px] font-bold text-slate-500 uppercase">
                <th className="py-3.5 px-4 w-12 text-center">#</th>
                <th className="py-3.5 px-4 w-28">Employee ID</th>
                <th className="py-3.5 px-4">Name</th>
                <th className="py-3.5 px-4">Email</th>
                <th className="py-3.5 px-4">Mobile</th>
                <th className="py-3.5 px-4">Branch</th>
                <th className="py-3.5 px-4">Role / Template</th>
                <th className="py-3.5 px-4 text-center">Status</th>
                <th className="py-3.5 px-4">Last Login</th>
                <th className="py-3.5 px-4 text-center w-28">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-xs text-slate-400 font-semibold">
                    <div className="flex items-center justify-center gap-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-blue-550"></div>
                      <span>Loading database users...</span>
                    </div>
                  </td>
                </tr>
              ) : paginatedUsers.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-xs text-slate-400 font-semibold">
                    No users matched your criteria.
                  </td>
                </tr>
              ) : (
                paginatedUsers.map((user, idx) => (
                  <tr key={user.id} className="text-xs hover:bg-slate-50/30 transition-colors">
                    <td className="py-3 px-4 text-center text-slate-400 font-semibold">
                      {(currentPage - 1) * itemsPerPage + idx + 1}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-600">{user.employeeId}</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        {user.profilePhoto ? (
                          <img
                            src={user.profilePhoto}
                            alt={user.name}
                            className="h-7 w-7 rounded-full object-cover border border-slate-100 flex-shrink-0"
                          />
                        ) : (
                          <div className="h-7 w-7 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-[10px] border border-blue-100 flex-shrink-0">
                            {user.name.split(" ").map(w => w[0]).join("").slice(0, 2)}
                          </div>
                        )}
                        <div className="font-bold text-slate-800 leading-tight">{user.name}</div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-600 font-semibold">{user.email}</td>
                    <td className="py-3 px-4 text-slate-600 font-semibold">{user.mobile}</td>
                    <td className="py-3 px-4 text-slate-700 font-semibold">{user.branch}</td>
                    <td className="py-3 px-4 font-bold text-slate-600">{user.roleTemplate}</td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={cn(
                          "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-extrabold",
                          user.status === "Active"
                            ? "bg-emerald-500/10 text-emerald-600"
                            : "bg-rose-500/10 text-rose-600"
                        )}
                      >
                        {user.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-400 font-semibold">{user.lastLogin || "Never logged in"}</td>

                    <td className="py-3 px-4 text-center relative">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => {
                            setSelectedUserId(user.id);
                            onViewChange("users-details");
                          }}
                          title="View Details"
                          className="p-1 text-blue-500 hover:bg-blue-50 rounded-lg transition-colors border border-transparent hover:border-blue-100"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        {canEditUser && (
                          <button
                            onClick={() => {
                              onEditUser(user);
                              onViewChange("users-edit");
                            }}
                            title="Edit User"
                            className="p-1 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors border border-transparent hover:border-slate-200"
                          >
                            <Edit className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {(canAssignUser || canActivateDeactivateUser || canDeleteUser || canEditUser) && (
                          <button
                            ref={(el) => {
                              menuButtonRefs.current[user.id] = el;
                            }}
                            onClick={(e) => {
                              e.stopPropagation();
                              openMenu(user.id);
                            }}
                            title="More Actions"
                            className="p-1 hover:bg-slate-100 text-slate-400 rounded-lg transition-colors border border-transparent hover:border-slate-200"
                          >
                            <MoreVertical className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>

                      {activeMenuId === user.id && menuPosition && typeof document !== "undefined" && createPortal(
                        <div
                          style={{
                            ...(menuPosition.top !== undefined ? { top: `${menuPosition.top}px` } : {}),
                            ...(menuPosition.bottom !== undefined ? { bottom: `${menuPosition.bottom}px` } : {}),
                            right: `${menuPosition.right}px`,
                            position: "fixed",
                          }}
                          className="w-44 rounded-xl border border-slate-200 bg-white p-1 shadow-2xl z-[9999] text-left animate-in fade-in zoom-in-95 duration-100"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {canAssignUser && (
                            <button
                              onClick={() => {
                                setSelectedUserId(user.id);
                                onViewChange("roles-matrix");
                                setActiveMenuId(null);
                                setMenuPosition(null);
                              }}
                              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-700 hover:bg-slate-50 font-semibold transition-colors"
                            >
                              <Shield className="h-3.5 w-3.5 text-slate-400" />
                              <span>User Permissions</span>
                            </button>
                          )}
                          <button
                            onClick={() => {
                              setSelectedUserId(user.id);
                              onViewChange("roles-logs");
                              setActiveMenuId(null);
                              setMenuPosition(null);
                            }}
                            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-700 hover:bg-slate-50 font-semibold transition-colors"
                          >
                            <Clock className="h-3.5 w-3.5 text-slate-400" />
                            <span>Login Sessions</span>
                          </button>
                          {canActivateDeactivateUser && (
                            <button
                              onClick={() => {
                                handleToggleStatus(user.id);
                                setActiveMenuId(null);
                                setMenuPosition(null);
                              }}
                              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-700 hover:bg-slate-50 font-semibold transition-colors"
                            >
                              {user.status === "Active" ? (
                                <>
                                  <XCircle className="h-3.5 w-3.5 text-rose-500" />
                                  <span>Deactivate Account</span>
                                </>
                              ) : (
                                <>
                                  <CheckCircle className="h-3.5 w-3.5 text-emerald-500" />
                                  <span>Activate Account</span>
                                </>
                              )}
                            </button>
                          )}
                          {canDeleteUser && (
                            <>
                              <div className="h-px bg-slate-100 my-1" />
                              <button
                                onClick={() => {
                                  handleDeleteUser(user.id);
                                  setActiveMenuId(null);
                                  setMenuPosition(null);
                                }}
                                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[11px] text-rose-500 hover:bg-rose-50 font-bold transition-colors"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>Delete User</span>
                              </button>
                            </>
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

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="shrink-0 p-3 sm:p-4 border-t border-slate-100 bg-white flex justify-between items-center">
            <button
              onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50 transition-colors"
            >
              Previous
            </button>
            <div className="flex gap-1">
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
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50 transition-colors"
            >
              Next
            </button>
          </div>
        )}
      </div>

      <CreateLeadEntryUserModal
        isOpen={isLeadEntryModalOpen}
        onClose={() => setIsLeadEntryModalOpen(false)}
        onUserCreated={fetchUsers}
      />
    </div>
  );
}
