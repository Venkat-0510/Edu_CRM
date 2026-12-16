import { create } from "zustand";
import mockData from "@/mock/mock-data.json";
import { clearRolesCache, ROLES_API_BASE_URL } from "@/lib/roles-cache";
import { resolveBranchName, getAllSystemBranches } from "@/lib/branch-filter-utils";

const SESSION_REFRESH_COOLDOWN_MS = 15_000;
let refreshSessionInFlight: Promise<boolean> | null = null;
let lastSessionRefreshAt = 0;
let lastSessionRefreshToken: string | null = null;

function getUserPermissionSignature(u: Record<string, unknown> | null | undefined): string {
  if (!u) return "";
  return JSON.stringify({
    id: u.id,
    role: u.role,
    designation: u.designation,
    branchId: u.branchId,
    organizationId: u.organizationId,
    permissions: u.permissions,
    effectivePermissions: u.effectivePermissions,
    activeCatalogKeys: u.activeCatalogKeys,
    moduleAccess: u.moduleAccess,
    sidebar: u.sidebar,
    dashboard: u.dashboard,
    customPermissions: u.customPermissions,
    permissionTemplateId: u.permissionTemplateId,
    permissionTemplate: u.permissionTemplate,
  });
}

export interface Branch {
  id: string;
  name: string;
}

export interface Organization {
  id: string;
  name: string;
  code: string;
  logo: string;
  branches: Branch[];
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  priority: string;
  read: boolean;
  time: string;
}

export interface WidgetLayout {
  id: string;
  title: string;
  visible: boolean;
  order: number;
}

export type PanelType =
  | "SUPER_ADMIN"
  | "BRANCH_ADMIN"
  | "TELECALLER"
  | "COUNSELOR"
  | "LEAD_ENTRY"
  | "CRAFZIO_ADMIN"
  | "CUSTOM";

export function resolvePanelFromUser(userObj: any, panelOverride?: PanelType): PanelType {
  if (panelOverride) return panelOverride;

  const designation = (userObj?.designation || "").toLowerCase();
  const roleTemplate = (userObj?.roleTemplate || userObj?.permissionTemplate?.name || "").toLowerCase();
  const role = (userObj?.role || "").toLowerCase();
  const email = (userObj?.email || "").toLowerCase();
  const combinedRoleStr = `${designation} ${roleTemplate} ${role}`.trim();

  if (
    designation === "lead_entry_user" ||
    role === "lead_entry_user"
  ) {
    return "LEAD_ENTRY";
  }
  if (
    combinedRoleStr.includes("crafzio") ||
    designation === "crafzio_admin" ||
    role === "crafzio_admin"
  ) {
    return "CRAFZIO_ADMIN";
  }
  if (
    combinedRoleStr.includes("super admin") ||
    combinedRoleStr.includes("superadmin") ||
    combinedRoleStr.includes("organization admin") ||
    combinedRoleStr.includes("org admin") ||
    email === "admin@vtech.com" ||
    email === "admin@vg.com"
  ) {
    return "SUPER_ADMIN";
  }
  if (combinedRoleStr.includes("branch admin") || combinedRoleStr.includes("branch manager")) {
    return "BRANCH_ADMIN";
  }
  if (
    combinedRoleStr.includes("counselor") ||
    combinedRoleStr.includes("councellor") ||
    combinedRoleStr.includes("counsel")
  ) {
    return "COUNSELOR";
  }
  if (combinedRoleStr.includes("telecaller") || combinedRoleStr.includes("telecall")) {
    return "TELECALLER";
  }

  return "CUSTOM";
}

export function isProtectedDashboardPanel(userObj: any, panelOverride?: PanelType): boolean {
  if (!userObj) {
    return (
      panelOverride === "CRAFZIO_ADMIN" ||
      panelOverride === "SUPER_ADMIN" ||
      panelOverride === "BRANCH_ADMIN" ||
      panelOverride === "LEAD_ENTRY"
    );
  }

  const resolved = resolvePanelFromUser(userObj);
  if (
    resolved === "CRAFZIO_ADMIN" ||
    resolved === "SUPER_ADMIN" ||
    resolved === "BRANCH_ADMIN" ||
    resolved === "LEAD_ENTRY"
  ) {
    return true;
  }

  if (userObj.isPlatformOwner || userObj.isSuperAdmin || userObj.isBranchAdmin) {
    return true;
  }

  return false;
}

interface CRMStore {
  // Organizations & Branches
  organizations: Organization[];
  selectedOrganizationId: string;
  selectedBranchId: string;
  selectedBranchName: string;
  setSelectedOrganization: (orgId: string) => void;
  setSelectedBranch: (branchId: string, branchName?: string) => void;
  switchToOrganizationContext: (org: { id: string; name: string; code?: string; logo?: string }) => void;
  fetchAndSyncBranches: () => Promise<void>;

  // Sidebar & Dual-Rail Navigation
  sidebarCollapsed: boolean;
  mobileSidebarOpen: boolean;
  subSidebarOpen: boolean;
  activeRailCategory: string;
  toggleSidebar: () => void;
  toggleSubSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setMobileSidebarOpen: (open: boolean) => void;
  setSubSidebarOpen: (open: boolean) => void;
  setActiveRailCategory: (category: string) => void;

  // Global Search / Command Palette
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  searchHistory: string[];
  addToSearchHistory: (query: string) => void;
  clearSearchHistory: () => void;

  // Notifications
  notifications: NotificationItem[];
  addNotification: (notification: Omit<NotificationItem, "id" | "time" | "read">) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  deleteNotification: (id: string) => void;
  markNotificationAsRead: (id: string) => void;
  clearNotifications: () => void;

  // Dashboard customization
  widgets: WidgetLayout[];
  toggleWidgetVisibility: (id: string) => void;
  reorderWidgets: (dragIndex: number, hoverIndex: number) => void;
  resetWidgetLayout: () => void;

  // Active Panel & Auth State
  activePanel: PanelType;
  setActivePanel: (panel: PanelType) => void;
  user: any | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (user: any, token: string, panelOverride?: PanelType) => void;
  syncCurrentUserRole: () => void;
  updateUserPermissionsAndRole: (updatedUser: any) => void;
  refreshSessionPermissions: (force?: boolean) => Promise<boolean>;
  logout: () => void;
}

const DEFAULT_WIDGETS: WidgetLayout[] = [
  { id: "leads-overview", title: "Leads Overview", visible: true, order: 0 },
  { id: "admissions-funnel", title: "Admissions Funnel", visible: true, order: 1 },
  { id: "top-branches", title: "Top Performing Branches", visible: true, order: 2 },
  { id: "revenue-trend", title: "Revenue Trend & Admissions", visible: true, order: 3 },
  { id: "recent-activities", title: "Recent Activities", visible: true, order: 4 },
  { id: "lead-sources", title: "Lead Source Distribution", visible: true, order: 5 }
];

export const useCRMStore = create<CRMStore>((set, get) => ({
  // Organizations & Branches
  organizations: [
    {
      id: "org-tenant",
      name: "VIDYAVAHINI",
      code: "ORG",
      logo: "",
      branches: [
        { id: "branch-all", name: "All Branches" },
        { id: "7f258702-b58d-4e7c-b08f-710c359250aa", name: "V-TECH SOLUTIONS (VG3)" },
        { id: "d4c55123-12d7-4823-84a0-62e4aef67a31", name: "VSFGC (VG2)" },
        { id: "7f97645c-3139-4f3d-b213-f7d2c4305305", name: "VVFGC (VG1)" },
      ],
    },
  ],
  selectedOrganizationId: "org-tenant",
  selectedBranchId:
    (typeof window !== "undefined" &&
      (() => {
        try {
          const u = JSON.parse(localStorage.getItem("user") || "null");
          return u?.branchId && u.branchId !== "branch-all" ? u.branchId : "branch-all";
        } catch {
          return "branch-all";
        }
      })()) ||
    "branch-all",
  selectedBranchName:
    (typeof window !== "undefined" &&
      (() => {
        try {
          const u = JSON.parse(localStorage.getItem("user") || "null");
          const bId = u?.branchId && u.branchId !== "branch-all" ? u.branchId : "branch-all";
          return resolveBranchName(u?.branchName || u?.branch || bId);
        } catch {
          return "All Branches";
        }
      })()) ||
    "All Branches",
  setSelectedOrganization: (orgId) => set({ selectedOrganizationId: orgId, selectedBranchId: "branch-all", selectedBranchName: "All Branches" }),
  setSelectedBranch: (branchId, branchName) => {
    const resolvedName = branchName || resolveBranchName(branchId);
    set({ selectedBranchId: branchId, selectedBranchName: resolvedName });
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("branch_filter_changed", {
          detail: { id: branchId, name: resolvedName },
        })
      );
    }
  },
  switchToOrganizationContext: (org) => {
    const currentUser = get().user || {};
    const updatedUser = {
      ...currentUser,
      organizationId: org.id,
      institutionName: org.name,
      organizationCode: org.code || currentUser.organizationCode || "ORG",
      organizationLogo: org.logo || null,
      logo: org.logo || null,
      branchId: "branch-all",
      branchName: "All Branches",
      role: "SUPER_ADMIN",
      designation: "Super Admin",
      roleTemplate: "Super Admin",
    };

    if (typeof window !== "undefined") {
      localStorage.setItem("user", JSON.stringify(updatedUser));
      localStorage.setItem("activePanel", "SUPER_ADMIN");
      localStorage.setItem("system_current_view", "dashboard");
    }

    set({
      selectedOrganizationId: org.id,
      selectedBranchId: "branch-all",
      user: updatedUser,
      activePanel: "SUPER_ADMIN",
    });

    get().fetchAndSyncBranches();

    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("crm_user_role_changed"));
      window.dispatchEvent(new CustomEvent("crm_organization_context_changed", { detail: { organizationId: org.id } }));
    }
  },
  fetchAndSyncBranches: async () => {
    try {
      const currentUser = get().user;
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      const headers: Record<string, string> = {};
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const orgQuery = currentUser?.organizationId ? `&organizationId=${currentUser.organizationId}` : "";
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/branches?limit=100${orgQuery}`, { headers }).catch(() => null);
      const data = (res && res.ok) ? await res.json().catch(() => null) : null;
      if (data && data.success && data.data && data.data.items) {
        const dbBranches = data.data.items.map((b: any) => ({
          id: b.id,
          name: b.branchCode ? `${b.branchName} (${b.branchCode})` : b.branchName
        }));

        set((state) => {
          const userOrgName = currentUser?.institutionName || "My Organization";
          const orgId = currentUser?.organizationId || "org-tenant";

          const uniqueBranches = [{ id: "branch-all", name: "All Branches" }];
          const seen = new Set<string>(["branch-all"]);

          dbBranches.forEach((b: any) => {
            if (b.id && !seen.has(b.id)) {
              seen.add(b.id);
              uniqueBranches.push(b);
            }
          });

          const currentOrgs = [{
            id: orgId,
            name: userOrgName,
            code: currentUser?.organizationCode || "ORG",
            logo: currentUser?.logo || "",
            branches: uniqueBranches
          }];

          return { organizations: currentOrgs, selectedOrganizationId: orgId };
        });
      }
    } catch (err) {
      console.error("Failed to sync branches list with database:", err);
    }
  },

  // Sidebar & Dual-Rail Navigation
  sidebarCollapsed: false,
  mobileSidebarOpen: false,
  subSidebarOpen: true,
  activeRailCategory: "overview",
  toggleSidebar: () => set((state) => {
    const nextSub = !state.subSidebarOpen;
    return {
      subSidebarOpen: nextSub,
      sidebarCollapsed: !nextSub,
      mobileSidebarOpen: !state.mobileSidebarOpen,
    };
  }),
  toggleSubSidebar: () => set((state) => {
    const next = !state.subSidebarOpen;
    return { subSidebarOpen: next, sidebarCollapsed: !next };
  }),
  setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed, subSidebarOpen: !collapsed }),
  setMobileSidebarOpen: (open) => set({ mobileSidebarOpen: open }),
  setSubSidebarOpen: (open) => set({ subSidebarOpen: open, sidebarCollapsed: !open }),
  setActiveRailCategory: (category) => set({ activeRailCategory: category }),

  // Global Search / Command Palette
  searchOpen: false,
  setSearchOpen: (open) => set({ searchOpen: open }),
  searchQuery: "",
  setSearchQuery: (query) => set({ searchQuery: query }),
  searchHistory: ["Total Admissions in Bangalore", "Lead Conversion Rate", "July Revenue Summary"],
  addToSearchHistory: (query) => set((state) => {
    const trimmed = query.trim();
    if (!trimmed) return state;
    const filtered = state.searchHistory.filter((item) => item !== trimmed);
    return { searchHistory: [trimmed, ...filtered].slice(0, 5) };
  }),
  clearSearchHistory: () => set({ searchHistory: [] }),

  // Notifications
  notifications: mockData.notifications,
  addNotification: (n) => set((state) => ({
    notifications: [
      {
        id: `not-${Date.now()}`,
        title: n.title,
        message: n.message,
        priority: n.priority,
        read: false,
        time: "Just now"
      },
      ...state.notifications
    ]
  })),
  markAsRead: (id: string) => set((state) => ({
    notifications: state.notifications.map((n) => n.id === id ? { ...n, read: true } : n)
  })),
  markAllAsRead: () => set((state) => ({
    notifications: state.notifications.map((n) => ({ ...n, read: true }))
  })),
  deleteNotification: (id: string) => set((state) => ({
    notifications: state.notifications.filter((n) => n.id !== id)
  })),
  markNotificationAsRead: (id: string) => set((state) => ({
    notifications: state.notifications.map((n) => n.id === id ? { ...n, read: true } : n)
  })),
  clearNotifications: () => set({ notifications: [] }),

  // Dashboard layout customization
  widgets: DEFAULT_WIDGETS,
  toggleWidgetVisibility: (id) => set((state) => ({
    widgets: state.widgets.map((w) => w.id === id ? { ...w, visible: !w.visible } : w)
  })),
  reorderWidgets: (dragIndex, hoverIndex) => set((state) => {
    const list = [...state.widgets];
    const dragItem = list[dragIndex];
    list.splice(dragIndex, 1);
    list.splice(hoverIndex, 0, dragItem);
    return { widgets: list.map((w, index) => ({ ...w, order: index })) };
  }),
  resetWidgetLayout: () => set({ widgets: DEFAULT_WIDGETS }),

  // Active Panel & Auth State
  activePanel: (typeof window !== 'undefined' && (localStorage.getItem("activePanel") as any)) || "SUPER_ADMIN",
  setActivePanel: (panel) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem("activePanel", panel);
    }
    set({ activePanel: panel });
  },

  user: typeof window !== 'undefined' ? JSON.parse(localStorage.getItem("user") || "null") : null,
  token: typeof window !== 'undefined' ? localStorage.getItem("token") : null,
  isAuthenticated: typeof window !== 'undefined' ? !!localStorage.getItem("token") : false,
  login: (user, token, panelOverride) => {
    // Check if custom permissions exist in localStorage only if undefined on backend user object (respect explicit null)
    let userWithPerms = { ...user };
    if (userWithPerms.customPermissions === undefined && !userWithPerms.permissionTemplate && typeof window !== "undefined") {
      try {
        if (userWithPerms.id) {
          const stored = localStorage.getItem(`user_perms_${userWithPerms.id}`);
          if (stored) userWithPerms.customPermissions = JSON.parse(stored);
        }
        if (userWithPerms.customPermissions === undefined && userWithPerms.email) {
          const stored = localStorage.getItem(`user_perms_${userWithPerms.email.toLowerCase()}`);
          if (stored) userWithPerms.customPermissions = JSON.parse(stored);
        }
      } catch (e) {}
    }

    const panel: PanelType = resolvePanelFromUser(userWithPerms, panelOverride);

    // Branch selection scoping: Super Admin gets "branch-all", Branch Admin & other users get their specific branch
    let targetBranchId = "branch-all";
    if (panel === "SUPER_ADMIN") {
      targetBranchId = "branch-all";
    } else if (userWithPerms?.branchId && userWithPerms.branchId !== "branch-all") {
      targetBranchId = userWithPerms.branchId;
    } else if (userWithPerms?.branchName || userWithPerms?.branch) {
      const bTarget = String(userWithPerms.branchName || userWithPerms.branch || "").toLowerCase();
      const allOrgs: any[] = get().organizations || [];
      const allBranches = allOrgs[0]?.branches || (mockData.organizations[0] as any)?.branches || [];
      const match = allBranches.find(
        (b: any) =>
          b.id === userWithPerms.branchId ||
          b.id === userWithPerms.branch ||
          b.name.toLowerCase() === bTarget ||
          b.name.toLowerCase().includes(bTarget) ||
          bTarget.includes(b.name.toLowerCase())
      );
      if (match) targetBranchId = match.id;
    }

    clearRolesCache();
    lastSessionRefreshAt = 0;
    lastSessionRefreshToken = null;
    refreshSessionInFlight = null;

    if (typeof window !== 'undefined') {
      localStorage.setItem("user", JSON.stringify(userWithPerms));
      localStorage.setItem("token", token);
      localStorage.setItem("activePanel", panel);
      localStorage.setItem("system_current_view", "dashboard");
    }
    set({ user: userWithPerms, token, isAuthenticated: true, activePanel: panel, selectedBranchId: targetBranchId });
  },

  syncCurrentUserRole: () => {
    if (typeof window === 'undefined') return;
    const currentUser = get().user;
    if (!currentUser) return;

    try {
      const localUsers = JSON.parse(localStorage.getItem("system_created_users") || "[]");
      const currentEmail = (currentUser.email || "").toLowerCase();
      const currentId = currentUser.id;

      const matched = localUsers.find(
        (u: any) =>
          (currentId && u.id === currentId) ||
          (currentEmail && u.email?.toLowerCase() === currentEmail)
      );

      if (matched) {
        const isSuperAdminUser =
          currentEmail === "admin@vg.com" ||
          currentEmail === "admin@vtech.com" ||
          currentUser.isSuperAdmin === true ||
          currentUser.role === "SUPER_ADMIN" ||
          get().activePanel === "SUPER_ADMIN";

        const newRole = isSuperAdminUser
          ? "Super Admin"
          : (matched.roleTemplate || matched.role || matched.designation || currentUser.roleTemplate || currentUser.designation);

        const newDesignation = isSuperAdminUser
          ? "Super Admin"
          : (matched.designation && matched.designation !== "Staff" ? matched.designation : newRole);

        const updatedUser = {
          ...currentUser,
          ...matched,
          designation: newDesignation,
          roleTemplate: newRole,
          role: isSuperAdminUser ? "SUPER_ADMIN" : newRole,
          customPermissions: matched.customPermissions !== undefined ? matched.customPermissions : currentUser.customPermissions
        };

        const newPanel = resolvePanelFromUser(updatedUser);

        localStorage.setItem("user", JSON.stringify(updatedUser));
        localStorage.setItem("activePanel", newPanel);

        if (
          currentUser.designation !== newDesignation ||
          currentUser.roleTemplate !== newRole ||
          currentUser.role !== newRole ||
          get().activePanel !== newPanel ||
          JSON.stringify(currentUser.customPermissions) !== JSON.stringify(matched.customPermissions)
        ) {
          set({ user: updatedUser, activePanel: newPanel });
        }
      }
    } catch (e) {
      console.error("Failed to sync current user role:", e);
    }
  },

  updateUserPermissionsAndRole: (updatedUser: any) => {
    if (typeof window !== "undefined" && updatedUser) {
      try {
        const existing = JSON.parse(localStorage.getItem("system_created_users") || "[]");
        const matchIndex = existing.findIndex(
          (u: any) => u.id === updatedUser.id || (updatedUser.email && u.email?.toLowerCase() === updatedUser.email.toLowerCase())
        );

        if (matchIndex >= 0) {
          existing[matchIndex] = { ...existing[matchIndex], ...updatedUser };
          localStorage.setItem("system_created_users", JSON.stringify(existing));
        } else {
          localStorage.setItem("system_created_users", JSON.stringify([updatedUser, ...existing]));
        }
      } catch (e) {
        console.error("Failed to sync system_created_users in store:", e);
      }
    }

    set((state) => {
      if (!state.user) return state;

      const currentId = state.user.id;
      const currentEmail = (state.user.email || "").toLowerCase();

      const isTargetUser =
        (updatedUser.id && updatedUser.id === currentId) ||
        (updatedUser.email && updatedUser.email.toLowerCase() === currentEmail) ||
        (updatedUser.name && state.user.name && state.user.name.toLowerCase() === updatedUser.name.toLowerCase());

      if (!isTargetUser) return state;

      const newRole = updatedUser.roleTemplate || updatedUser.role || updatedUser.designation || state.user.roleTemplate || state.user.designation;
      const newDesignation = updatedUser.designation && updatedUser.designation !== "Staff" ? updatedUser.designation : newRole;

      const mergedUser = {
        ...state.user,
        ...updatedUser,
        role: newRole,
        roleTemplate: newRole,
        designation: newDesignation,
        customPermissions: updatedUser.customPermissions !== undefined ? updatedUser.customPermissions : state.user.customPermissions
      };

      const newPanel = resolvePanelFromUser(mergedUser);

      if (typeof window !== 'undefined') {
        localStorage.setItem("user", JSON.stringify(mergedUser));
        localStorage.setItem("activePanel", newPanel);
      }

      return {
        user: mergedUser,
        activePanel: newPanel
      };
    });

    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("system_users_updated"));
      window.dispatchEvent(new Event("user_permissions_updated"));
      window.dispatchEvent(new Event("crm_user_role_changed"));
    }

    get().syncCurrentUserRole();
  },

  refreshSessionPermissions: async (force = false) => {
    const token =
      get().token || (typeof window !== "undefined" ? localStorage.getItem("token") : null);
    if (!token) return false;

    const now = Date.now();
    if (
      !force &&
      lastSessionRefreshToken === token &&
      now - lastSessionRefreshAt < SESSION_REFRESH_COOLDOWN_MS
    ) {
      return true;
    }

    if (!force && refreshSessionInFlight && lastSessionRefreshToken === token) {
      return refreshSessionInFlight;
    }

    lastSessionRefreshToken = token;

    let runRefresh: Promise<boolean> | undefined;
    runRefresh = (async (): Promise<boolean> => {
      try {
        const res = await fetch(`${ROLES_API_BASE_URL}/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401 || res.status === 403) {
          get().logout();
          return false;
        }
        if (!res.ok) return false;

        const json = await res.json().catch(() => null);
        if (json?.success && json?.data) {
          const freshData = json.data;
          const prevUser = get().user as Record<string, unknown> | null;
          const prevPanel = get().activePanel;
          const prevSig = getUserPermissionSignature(prevUser);

          const mergedUser = {
            ...(prevUser || {}),
            ...freshData,
            permissions: freshData.permissions ?? prevUser?.permissions,
            effectivePermissions:
              freshData.effectivePermissions ?? prevUser?.effectivePermissions,
            activeCatalogKeys: freshData.activeCatalogKeys ?? prevUser?.activeCatalogKeys,
            moduleAccess: freshData.moduleAccess ?? prevUser?.moduleAccess,
            sidebar: freshData.sidebar ?? prevUser?.sidebar,
            dashboard: freshData.dashboard ?? prevUser?.dashboard,
            customPermissions: freshData.customPermissions,
            permissionTemplate: freshData.permissionTemplate,
            permissionTemplateId: freshData.permissionTemplateId,
          };
          const newPanel = resolvePanelFromUser(mergedUser);
          const nextSig = getUserPermissionSignature(mergedUser);
          const permissionsChanged = prevSig !== nextSig || prevPanel !== newPanel;

          if (permissionsChanged || JSON.stringify(prevUser) !== JSON.stringify(mergedUser)) {
            if (typeof window !== "undefined") {
              localStorage.setItem("user", JSON.stringify(mergedUser));
              localStorage.setItem("activePanel", newPanel);
            }
            set({
              user: mergedUser,
              activePanel: newPanel,
            });
          }

          lastSessionRefreshAt = Date.now();

          if (permissionsChanged && typeof window !== "undefined") {
            window.dispatchEvent(new Event("user_permissions_updated"));
            window.dispatchEvent(new Event("crm_user_role_updated"));
            window.dispatchEvent(new Event("crm_user_role_changed"));
          }
          return true;
        }
      } catch {
        // Offline / transient network error — keep active cached session
      } finally {
        if (refreshSessionInFlight === runRefresh) {
          refreshSessionInFlight = null;
        }
      }
      return false;
    })();

    refreshSessionInFlight = runRefresh;
    return runRefresh;
  },

  logout: () => {
    clearRolesCache();
    lastSessionRefreshAt = 0;
    lastSessionRefreshToken = null;
    refreshSessionInFlight = null;
    if (typeof window !== 'undefined') {
      localStorage.removeItem("user");
      localStorage.removeItem("token");
      localStorage.removeItem("activePanel");
      localStorage.removeItem("system_created_users");
      localStorage.removeItem("system_current_view");
      window.dispatchEvent(new Event("crm_user_logged_out"));
      if (window.location.pathname !== "/login") {
        window.history.replaceState({ view: "login" }, "", "/login");
      }
    }
    set({ user: null, token: null, isAuthenticated: false, activePanel: "SUPER_ADMIN" });
  }
}));
