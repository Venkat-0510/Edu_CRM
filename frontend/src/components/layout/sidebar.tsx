"use client";

import React, { useEffect, useMemo, useState, useRef } from "react";
import { cn } from "@/lib/utils";
import { useCRMStore } from "@/store/use-crm-store";
import { hasModulePermission } from "@/lib/use-permissions";
import {
  LayoutDashboard,
  Building2,
  Users,
  ShieldAlert,
  Target,
  GraduationCap,
  CreditCard,
  FileText,
  BarChart3,
  Database,
  MessageSquare,
  Blocks,
  Settings,
  ChevronRight,
  Shield,
  PhoneCall,
  UserCheck,
  CheckSquare,
  Calendar,
  UserCog,
  BookOpen,
  X,
  Megaphone,
  LayoutTemplate,
  Search,
  Bell,
  LogOut,
  Menu,
  ArrowRightLeft,
  History,
  Layers,
  UserPlus
} from "lucide-react";
import { useNotifications } from "@/hooks/use-notifications";
import { SidebarBranchSelector } from "./sidebar-branch-selector";
import { SidebarQuickAdd } from "./sidebar-quick-add";
import { SidebarUserCard } from "./sidebar-user-card";

export interface SidebarNavItem {
  name: string;
  icon: React.ComponentType<{ className?: string }>;
  id: string;
  hasChevron?: boolean;
}

export interface SidebarNavGroup {
  id: string;
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  defaultView: string;
  items: SidebarNavItem[];
}

export const SIDEBAR_NAV_GROUPS: SidebarNavGroup[] = [
  {
    id: "overview",
    title: "OVERVIEW",
    icon: LayoutDashboard,
    defaultView: "dashboard",
    items: [
      { name: "Dashboard", icon: LayoutDashboard, id: "dashboard", hasChevron: false },
    ],
  },
  {
    id: "admissions",
    title: "ADMISSIONS",
    icon: GraduationCap,
    defaultView: "leads",
    items: [
      { name: "Leads", icon: Target, id: "leads", hasChevron: false },
      { name: "Follow-ups", icon: PhoneCall, id: "followups", hasChevron: false },
      { name: "Counseling", icon: UserCheck, id: "counseling", hasChevron: false },
      { name: "Admissions", icon: GraduationCap, id: "admissions", hasChevron: false },
      { name: "Students", icon: BookOpen, id: "students", hasChevron: true },
    ],
  },
  {
    id: "operations",
    title: "OPERATIONS",
    icon: CreditCard,
    defaultView: "finance",
    items: [
      { name: "Finance", icon: CreditCard, id: "finance", hasChevron: false },
      { name: "Documents", icon: FileText, id: "documents", hasChevron: false },
      { name: "Tasks & Calendar", icon: CheckSquare, id: "tasks-calendar", hasChevron: false },
      { name: "Reports", icon: BarChart3, id: "reports", hasChevron: false },
    ],
  },
  {
    id: "communication",
    title: "COMMUNICATION",
    icon: MessageSquare,
    defaultView: "whatsapp",
    items: [
      { name: "WhatsApp", icon: MessageSquare, id: "whatsapp", hasChevron: false },
      { name: "Broadcast", icon: Megaphone, id: "whatsapp-broadcast", hasChevron: false },
      { name: "Templates", icon: LayoutTemplate, id: "whatsapp-templates", hasChevron: false },
      { name: "Meetings", icon: Calendar, id: "meetings", hasChevron: false },
    ],
  },
  {
    id: "administration",
    title: "ADMINISTRATION",
    icon: Shield,
    defaultView: "users",
    items: [
      { name: "Users", icon: UserCog, id: "users", hasChevron: true },
      { name: "Roles & Permissions", icon: ShieldAlert, id: "roles", hasChevron: true },
      { name: "Masters", icon: Database, id: "masters", hasChevron: false },
      { name: "Branch Management", icon: Building2, id: "branches", hasChevron: false },
      { name: "Integrations", icon: Blocks, id: "integrations", hasChevron: true },
    ],
  },
];

export interface NavMenuItem {
  name: string;
  id: string;
  icon: any;
  perm: string;
  group: string;
  superAdminOnly?: boolean;
}

export const ALL_PERMITTED_MENUS: NavMenuItem[] = [
  // Overview
  { name: "Dashboard", id: "dashboard", icon: LayoutDashboard, perm: "dashboard", group: "Overview" },

  // Admissions
  { name: "Leads", id: "leads", icon: Target, perm: "Leads", group: "Admissions" },
  { name: "Follow-ups", id: "followups", icon: PhoneCall, perm: "Follow-ups", group: "Admissions" },
  { name: "Counseling", id: "counseling", icon: UserCheck, perm: "Counseling", group: "Admissions" },
  { name: "Admissions", id: "admissions", icon: GraduationCap, perm: "Admissions", group: "Admissions" },
  { name: "Students", id: "students", icon: BookOpen, perm: "Students", group: "Admissions" },

  // Operations
  { name: "Finance", id: "finance", icon: CreditCard, perm: "Finance", group: "Operations" },
  { name: "Documents", id: "documents", icon: FileText, perm: "Documents", group: "Operations" },
  { name: "Tasks & Calendar", id: "tasks-calendar", icon: CheckSquare, perm: "Tasks & Calendar", group: "Operations" },
  { name: "Reports", id: "reports", icon: BarChart3, perm: "Reports", group: "Operations" },

  // Communication
  { name: "WhatsApp", id: "whatsapp", icon: MessageSquare, perm: "WhatsApp", group: "Communication" },
  { name: "Broadcast", id: "whatsapp-broadcast", icon: Megaphone, perm: "WhatsApp", group: "Communication" },
  { name: "Templates", id: "whatsapp-templates", icon: LayoutTemplate, perm: "WhatsApp", group: "Communication" },
  { name: "Meetings", id: "meetings", icon: Calendar, perm: "meetings", group: "Communication" },

  // Administration
  { name: "Users", id: "users", icon: UserCog, perm: "Users", group: "Administration" },
  { name: "Roles & Permissions", id: "roles", icon: ShieldAlert, perm: "Roles & Permissions", group: "Administration" },
  { name: "Masters", id: "masters", icon: Database, perm: "Masters", group: "Administration" },
  { name: "Branch Management", id: "branches", icon: Building2, perm: "Branch Management", group: "Administration", superAdminOnly: true },
  { name: "Integrations", id: "integrations", icon: Blocks, perm: "Integrations", group: "Administration" },

  // Notifications
  { name: "Notifications Center", id: "notifications", icon: Bell, perm: "Notifications", group: "Notifications" },
  { name: "Activity Logs", id: "branches-activity", icon: History, perm: "Notifications", group: "Notifications" },

  // Settings
  { name: "Organization Settings", id: "organization-settings", icon: Building2, perm: "Settings", group: "Settings", superAdminOnly: true },
  { name: "Branch Settings", id: "branch-settings", icon: Building2, perm: "Settings", group: "Settings" },
];

export const getCategoryForView = (view: string): string => {
  if (
    view === "settings" ||
    view === "organization-settings" ||
    view === "general-settings" ||
    view === "branch-settings" ||
    view.startsWith("settings-") ||
    view.startsWith("organization-") ||
    view.startsWith("branch-settings")
  ) {
    return "settings";
  }
  if (
    view === "notifications" ||
    view.startsWith("notifications-") ||
    view.startsWith("notification") ||
    view === "branches-activity"
  ) {
    return "notifications";
  }
  if (view === "dashboard" || view === "overview") return "overview";
  if (
    ["leads", "followups", "counseling", "admissions", "students"].includes(view) ||
    view.startsWith("admissions-") ||
    view.startsWith("students-")
  ) {
    return "admissions";
  }
  if (
    ["finance", "documents", "tasks-calendar", "reports", "calendar"].includes(view) ||
    view.startsWith("reports-") ||
    view.startsWith("finance-")
  ) {
    return "operations";
  }
  if (
    ["whatsapp", "meetings", "google-meet"].includes(view) ||
    view.startsWith("whatsapp-") ||
    view.startsWith("google-meet") ||
    view === "google/meet"
  ) {
    return "communication";
  }
  if (
    [
      "users",
      "roles",
      "masters",
      "branches",
      "integrations",
      "profile",
      "user-profile",
      "admin-profile",
      "lead-sources",
      "api-keys",
      "academic-masters",
      "academic-batches",
    ].includes(view) ||
    view.startsWith("users-") ||
    view.startsWith("user-") ||
    view.startsWith("roles-") ||
    view.startsWith("branches-") ||
    view.startsWith("integrations") ||
    view.startsWith("masters") ||
    view.startsWith("lead-") ||
    view.includes("batch")
  ) {
    return "administration";
  }
  return "overview";
};

interface SidebarProps {
  currentView: string;
  onViewChange: (view: string) => void;
}

export function Sidebar({ currentView, onViewChange }: SidebarProps) {
  const {
    sidebarCollapsed,
    subSidebarOpen,
    activeRailCategory,
    setSubSidebarOpen,
    setActiveRailCategory,
    toggleSubSidebar,
    mobileSidebarOpen,
    setMobileSidebarOpen,
    user,
    activePanel,
    logout,
  } = useCRMStore();

  const [isRailHovered, setIsRailHovered] = useState(false);

  const isSuperAdmin =
    activePanel === "SUPER_ADMIN" ||
    user?.isSuperAdmin === true ||
    user?.role === "SUPER_ADMIN" ||
    (user?.role || "").toLowerCase().includes("super") ||
    (user?.roleTemplate || "").toLowerCase().includes("super") ||
    (user?.designation || "").toLowerCase().includes("super") ||
    user?.email === "admin@vtech.com" ||
    user?.email === "admin@vg.com";

  const [searchQuery, setSearchQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);
  const { unreadCount } = useNotifications({ limit: 15 });

  useEffect(() => {
    if (activeRailCategory === "search") return;
    const matchedCategory = getCategoryForView(currentView);
    if (matchedCategory && matchedCategory !== activeRailCategory) {
      setActiveRailCategory(matchedCategory);
    }
  }, [currentView]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setActiveRailCategory("search");
        if (!subSidebarOpen) {
          setSubSidebarOpen(true);
        }
        setTimeout(() => searchInputRef.current?.focus(), 100);
      }
      if (e.key === "Escape" && activeRailCategory === "search") {
        setSearchQuery("");
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [subSidebarOpen, activeRailCategory]);

  useEffect(() => {
    if (activeRailCategory === "search" && subSidebarOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 150);
    }
  }, [activeRailCategory, subSidebarOpen]);

  const visibleNavGroups = useMemo(() => {
    return SIDEBAR_NAV_GROUPS.map((group) => {
      const visibleItems = group.items.filter((item) => {
        if (item.id === "help" || item.id === "settings") return true;
        return (
          hasModulePermission(user, item.name) ||
          hasModulePermission(user, item.id) ||
          (item.id.startsWith("whatsapp") && hasModulePermission(user, "whatsapp")) ||
          (item.id === "meetings" && (hasModulePermission(user, "meetings") || hasModulePermission(user, "whatsapp")))
        );
      });
      return {
        ...group,
        items: visibleItems,
      };
    }).filter((group) => group.items.length > 0);
  }, [user]);

  const filteredPermittedMenus = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return [];
    return ALL_PERMITTED_MENUS.filter((m) => {
      if (m.superAdminOnly && !isSuperAdmin) return false;

      const isPermitted =
        isSuperAdmin ||
        !user ||
        hasModulePermission(user, m.perm) ||
        hasModulePermission(user, m.name) ||
        (m.id.startsWith("whatsapp") && hasModulePermission(user, "whatsapp")) ||
        (m.id === "meetings" && (hasModulePermission(user, "meetings") || hasModulePermission(user, "whatsapp")));

      if (!isPermitted) return false;
      return (
        m.name.toLowerCase().includes(q) ||
        m.group.toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, user, isSuperAdmin]);

  const activeGroup = useMemo(() => {
    if (activeRailCategory === "search") {
      return {
        id: "search",
        title: "Search",
        icon: Search,
        defaultView: "dashboard",
        items: [],
      };
    }
    if (activeRailCategory === "notifications") {
      return {
        id: "notifications",
        title: "Notifications",
        icon: Bell,
        defaultView: "notifications",
        items: [
          { name: "Notifications Center", icon: Bell, id: "notifications", hasChevron: false },
          { name: "Activity Logs", icon: History, id: "branches-activity", hasChevron: false },
        ],
      };
    }
    if (activeRailCategory === "settings") {
      return {
        id: "settings",
        title: "Settings",
        icon: Settings,
        defaultView: isSuperAdmin ? "organization-settings" : "branch-settings",
        items: isSuperAdmin
          ? [
            { name: "Organization Settings", label: "Organization Settings", icon: Building2, id: "organization-settings", hasChevron: false },
            { name: "Branch Settings", label: "Branch Settings", icon: Building2, id: "branch-settings", hasChevron: false },
          ]
          : [
            { name: "Branch Settings", label: "Branch Settings", icon: Building2, id: "branch-settings", hasChevron: false },
          ],
      };
    }
    return (
      visibleNavGroups.find((g) => g.id === activeRailCategory) ||
      visibleNavGroups[0] ||
      SIDEBAR_NAV_GROUPS[0]
    );
  }, [visibleNavGroups, activeRailCategory]);

  const handleRailClick = (catId: string, defaultView: string) => {
    setSearchQuery("");
    setActiveRailCategory(catId);
    if (!subSidebarOpen) {
      setSubSidebarOpen(true);
    }
    if (catId === "overview") {
      onViewChange("dashboard");
    }
  };

  const handleNotificationClick = () => {
    setSearchQuery("");
    setActiveRailCategory("notifications");
    if (!subSidebarOpen) {
      setSubSidebarOpen(true);
    }
    onViewChange("notifications");
  };

  const handleSettingsClick = () => {
    setSearchQuery("");
    setActiveRailCategory("settings");
    if (!subSidebarOpen) {
      setSubSidebarOpen(true);
    }
    onViewChange(isSuperAdmin ? "organization-settings" : "branch-settings");
  };

  const handleNavClick = (viewId: string) => {
    onViewChange(viewId);
    setMobileSidebarOpen(false);
  };

  const handleLogout = () => {
    logout();
    if (typeof window !== "undefined") {
      window.location.href = "/login";
    }
  };

  const isSettingsActive =
    activeRailCategory === "settings" ||
    currentView === "organization-settings" ||
    currentView === "settings" ||
    currentView === "general-settings" ||
    currentView === "branch-settings" ||
    currentView.startsWith("branch-settings");

  const isNotificationsActive =
    activeRailCategory === "notifications" ||
    currentView === "notifications" ||
    currentView.startsWith("notifications-") ||
    currentView === "branches-activity";

  const userInitials = (user?.name || user?.firstName || "JG").slice(0, 2).toUpperCase();

  const roleBadge = isSuperAdmin
    ? "SUPER ADMIN"
    : (user?.roleTemplate || user?.designation || "BRANCH ADMIN").toUpperCase();

  return (
    <>
      {/* ========================================================= */}
      {/* DESKTOP DUAL-RAIL SIDEBAR (>= 1024px)                     */}
      {/* Sagepilot Style: #111827 Dark Slate + #635BDB Violet      */}
      {/* ========================================================= */}
      <aside className="hidden lg:flex fixed left-0 top-0 z-30 h-screen select-none">
        {/* ------------------------------------------------------- */}
        {/* RAIL 1: SLIM PRIMARY ICON STRIP (~64px / w-16)          */}
        {/* ------------------------------------------------------- */}
        <div
          className="relative h-full flex-shrink-0 z-40"
          onMouseEnter={() => setIsRailHovered(true)}
          onMouseLeave={() => setIsRailHovered(false)}
        >
        <div className="w-16 h-full bg-[#111827] border-r border-slate-800/80 flex flex-col justify-between items-center py-3 z-30 flex-shrink-0">
          {/* Top Section: Logo, Quick Add (+), Search (🔍) */}
          <div className="flex flex-col items-center gap-2.5 w-full">
            {/* Logo Badge */}
            <button
              onClick={() => handleNavClick("dashboard")}
              className="h-10 w-10 rounded-xl bg-slate-900 border border-slate-700/80 flex items-center justify-center hover:border-[#635BDB] transition-all cursor-pointer shadow-sm group relative"
              title={user?.institutionName || "V-TECH CRM"}
            >
              {user?.organizationLogo || user?.logo ? (
                <img
                  src={user.organizationLogo || user.logo}
                  alt="Logo"
                  className="h-6 w-6 object-contain rounded"
                />
              ) : (
                <span className="text-base font-black text-white tracking-wider">VT</span>
              )}
              <div className="hidden group-hover:flex absolute left-full ml-3 px-2.5 py-1 bg-slate-950 text-white text-xs font-semibold rounded-md shadow-xl border border-slate-800 whitespace-nowrap z-50 pointer-events-none">
                {user?.institutionName || "V-TECH CRM"}
              </div>
            </button>

            {/* Quick Add Button (+) */}
            <SidebarQuickAdd onNavigate={handleNavClick} />

            {/* Search Trigger Button (🔍) */}
            <div className="relative group flex items-center justify-center w-full">
              <button
                onClick={() => {
                  setActiveRailCategory("search");
                  if (!subSidebarOpen) setSubSidebarOpen(true);
                }}
                className={cn(
                  "h-10 w-10 rounded-xl flex items-center justify-center transition-all cursor-pointer relative",
                  activeRailCategory === "search" && subSidebarOpen
                    ? "bg-[#635BDB] text-white shadow-md shadow-[#635BDB]/30 font-bold scale-105"
                    : "text-slate-400 hover:text-white hover:bg-slate-800/80"
                )}
                aria-label="Search"
                title="Search menus & leads (⌘K)"
              >
                <Search className="h-5 w-5" />
                <div className="hidden group-hover:flex absolute left-full ml-3 px-2.5 py-1 bg-slate-950 text-white text-xs font-semibold rounded-md shadow-xl border border-slate-800 whitespace-nowrap z-50 pointer-events-none">
                  Search menus, clients, leads (⌘K)
                </div>
              </button>
            </div>

            {/* Thin Horizontal Divider */}
            <div className="w-8 h-px bg-slate-800/80 my-0.5" />
          </div>

          {/* Middle: Category Navigation Icons */}
          <div className="flex flex-col items-center gap-2 w-full flex-1 pt-1">
            {visibleNavGroups.map((group) => {
              const Icon = group.icon;
              const isCategoryActive = activeRailCategory === group.id && activeRailCategory !== "search";

              return (
                <div key={group.id} className="relative group flex items-center justify-center w-full">
                  {/* Left edge active indicator */}
                  {isCategoryActive && (
                    <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-7 bg-[#635BDB] rounded-r-md shadow-sm shadow-[#635BDB]/50" />
                  )}

                  <button
                    onClick={() => handleRailClick(group.id, group.defaultView)}
                    className={cn(
                      "h-10 w-10 rounded-xl flex items-center justify-center transition-all cursor-pointer relative",
                      isCategoryActive
                        ? "bg-[#635BDB] text-white shadow-md shadow-[#635BDB]/30 scale-105"
                        : "text-slate-400 hover:text-white hover:bg-slate-800/80"
                    )}
                    aria-label={group.title}
                  >
                    <Icon className="h-5 w-5 transition-transform" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Bottom Section: Notifications, Settings, Logout, Avatar */}
          <div className="flex flex-col items-center gap-2.5 w-full pt-3 border-t border-slate-800/80">
            {/* Notifications Bell (🔔) with unread badge - Opens subsidebar & right-side notifications page */}
            <div className="relative group flex items-center justify-center w-full">
              {isNotificationsActive && (
                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-[#635BDB] rounded-r-md" />
              )}
              <button
                onClick={handleNotificationClick}
                className={cn(
                  "h-10 w-10 rounded-xl flex items-center justify-center transition-all cursor-pointer relative",
                  isNotificationsActive
                    ? "bg-[#635BDB] text-white shadow-md shadow-[#635BDB]/30 font-bold scale-105"
                    : "text-slate-400 hover:text-white hover:bg-slate-800/80"
                )}
                aria-label="Notifications"
                title="Notifications"
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-extrabold text-white shadow-xs animate-in zoom-in-50">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
                <div className="hidden group-hover:flex absolute left-full ml-3 px-2.5 py-1 bg-slate-950 text-white text-xs font-semibold rounded-md shadow-xl border border-slate-800 whitespace-nowrap z-50 pointer-events-none">
                  Notifications {unreadCount > 0 ? `(${unreadCount})` : ""}
                </div>
              </button>
            </div>

            {/* Settings */}
            <div className="relative group flex items-center justify-center w-full">
              {isSettingsActive && (
                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-[#635BDB] rounded-r-md" />
              )}
              <button
                onClick={handleSettingsClick}
                className={cn(
                  "h-10 w-10 rounded-xl flex items-center justify-center transition-all cursor-pointer relative",
                  isSettingsActive
                    ? "bg-[#635BDB] text-white shadow-md shadow-[#635BDB]/30"
                    : "text-slate-400 hover:text-white hover:bg-slate-800/80"
                )}
                aria-label={isSuperAdmin ? "Organization Settings" : "Branch Settings"}
              >
                <Settings className="h-5 w-5" />
                <div className="hidden group-hover:flex absolute left-full ml-3 px-2.5 py-1 bg-slate-950 text-white text-xs font-semibold rounded-md shadow-xl border border-slate-800 whitespace-nowrap z-50 pointer-events-none">
                  Settings
                </div>
              </button>
            </div>

            {/* Logout */}
            <div className="relative group flex items-center justify-center w-full">
              <button
                onClick={handleLogout}
                className="h-10 w-10 rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-400 hover:bg-slate-800/80 transition-all cursor-pointer relative"
                aria-label="Sign Out"
                title="Sign Out"
              >
                <LogOut className="h-5 w-5" />
                <div className="hidden group-hover:flex absolute left-full ml-3 px-2.5 py-1 bg-slate-950 text-white text-xs font-semibold rounded-md shadow-xl border border-slate-800 whitespace-nowrap z-50 pointer-events-none">
                  Sign Out
                </div>
              </button>
            </div>

            {/* Avatar Circle */}
            <div className="relative group flex items-center justify-center w-full">
              <button
                onClick={() => {
                  const currentUserId = user?.id || user?.email || "usr-1";
                  if (typeof window !== "undefined") {
                    localStorage.setItem("system_selected_user_id", currentUserId);
                    window.dispatchEvent(new CustomEvent("crm_open_user_profile", { detail: { userId: currentUserId } }));
                  }
                  handleNavClick("profile");
                }}
                className={cn(
                  "h-9 w-9 rounded-full bg-slate-800 border flex items-center justify-center text-xs font-bold transition-all cursor-pointer relative",
                  currentView === "profile" || currentView === "users-details"
                    ? "border-[#635BDB] ring-2 ring-[#635BDB]/50 text-white"
                    : "border-slate-700 text-slate-200 hover:border-[#635BDB]"
                )}
                aria-label="User Profile"
              >
                {user?.profilePhoto ? (
                  <img
                    src={user.profilePhoto}
                    alt={user.name || "User"}
                    className="h-full w-full object-cover rounded-full"
                  />
                ) : (
                  <span>{userInitials}</span>
                )}
                <div className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 border-2 border-slate-950" />

                <div className="hidden group-hover:flex flex-col absolute left-full ml-3 px-2.5 py-1.5 bg-slate-950 text-white text-xs rounded-md shadow-xl border border-slate-800 whitespace-nowrap z-50 pointer-events-none">
                  <span className="font-bold text-slate-100">{user?.name || user?.firstName || "Admin"}</span>
                  <span className="text-[10px] text-[#A5B4FC] capitalize">{roleBadge}</span>
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* HOSTINGER-STYLE FLOATING HOVER MENU */}
        {isRailHovered && (
          <div className="absolute left-2 top-14 bottom-3 w-64 rounded-[22px] bg-white/95 backdrop-blur-xl shadow-[0_20px_50px_rgba(15,23,42,0.22)] border border-slate-200/90 z-50 p-3 flex flex-col justify-between overflow-y-auto animate-in fade-in slide-in-from-left-2 duration-150">
            <div className="space-y-1">
              {visibleNavGroups.map((group) => {
                const Icon = group.icon;
                const isCategoryActive = activeRailCategory === group.id && activeRailCategory !== "search";
                return (
                  <button
                    key={`hover-${group.id}`}
                    onClick={() => {
                      handleRailClick(group.id, group.defaultView);
                      setIsRailHovered(false);
                    }}
                    className={cn(
                      "w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[13px] transition-all cursor-pointer",
                      isCategoryActive
                        ? "bg-slate-100 text-slate-900 font-bold shadow-xs"
                        : "text-slate-600 hover:bg-slate-100/70 hover:text-slate-900 font-medium"
                    )}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className={cn("h-4 w-4", isCategoryActive ? "text-[#635BDB]" : "text-slate-500")} />
                      <span>{group.title}</span>
                    </span>
                    <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                  </button>
                );
              })}
            </div>

            <div className="pt-3 mt-3 border-t border-slate-200/80 space-y-1">
              <div className="px-3 pb-1 text-[11px] font-semibold text-slate-400">System</div>
              <button
                onClick={() => {
                  setActiveRailCategory("search");
                  if (!subSidebarOpen) setSubSidebarOpen(true);
                  setIsRailHovered(false);
                }}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-[13px] font-medium text-slate-600 hover:bg-slate-100/70 hover:text-slate-900 transition-all cursor-pointer"
              >
                <span className="flex items-center gap-3">
                  <Search className="h-4 w-4 text-slate-500" />
                  <span>Search</span>
                </span>
                <span className="text-[10px] font-semibold text-slate-400">⌘K</span>
              </button>
              <button
                onClick={() => {
                  handleNotificationClick();
                  setIsRailHovered(false);
                }}
                className={cn(
                  "w-full flex items-center justify-between px-3 py-2 rounded-xl text-[13px] transition-all cursor-pointer",
                  isNotificationsActive
                    ? "bg-slate-100 text-slate-900 font-bold"
                    : "text-slate-600 hover:bg-slate-100/70 hover:text-slate-900 font-medium"
                )}
              >
                <span className="flex items-center gap-3">
                  <Bell className="h-4 w-4 text-slate-500" />
                  <span>Notifications</span>
                </span>
                {unreadCount > 0 && (
                  <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-rose-500 text-white">
                    {unreadCount}
                  </span>
                )}
              </button>
              <button
                onClick={() => {
                  handleSettingsClick();
                  setIsRailHovered(false);
                }}
                className={cn(
                  "w-full flex items-center justify-between px-3 py-2 rounded-xl text-[13px] transition-all cursor-pointer",
                  isSettingsActive
                    ? "bg-slate-100 text-slate-900 font-bold"
                    : "text-slate-600 hover:bg-slate-100/70 hover:text-slate-900 font-medium"
                )}
              >
                <span className="flex items-center gap-3">
                  <Settings className="h-4 w-4 text-slate-500" />
                  <span>Settings</span>
                </span>
                <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
              </button>
              <button
                onClick={() => {
                  setIsRailHovered(false);
                  handleLogout();
                }}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-[13px] font-medium text-rose-600 hover:bg-rose-50 transition-all cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        )}
        </div>

        {/* ------------------------------------------------------- */}
        {/* RAIL 2: SECONDARY SUB-SIDEBAR PANEL (~220px)            */}
        {/* Dark Slate Background: #111827                          */}
        {/* ------------------------------------------------------- */}
        <div
          className={cn(
            "h-full bg-[#111827] border-r border-slate-800/80 flex flex-col transition-all duration-300 ease-in-out overflow-hidden z-20 flex-shrink-0 shadow-xl",
            subSidebarOpen
              ? "w-[220px] translate-x-0 opacity-100 pointer-events-auto"
              : "w-0 -translate-x-full opacity-0 pointer-events-none"
          )}
        >
          {/* Sub-sidebar Top Header Area */}
          <div className="p-3.5 bg-[#111827] border-b border-slate-800/80 space-y-2.5 flex-shrink-0">
            {/* Row 1: Branch Selector and Collapse button */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex-1 min-w-0">
                <SidebarBranchSelector />
              </div>
              <button
                onClick={toggleSubSidebar}
                className="h-7 w-7 shrink-0 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                title="Collapse sidebar (☰)"
              >
                <Menu className="h-4 w-4" />
              </button>
            </div>

            {/* Row 3: Live Search Box - only shown in Search module */}
            {activeRailCategory === "search" && (
              <div className="relative w-full">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search menus, clients, leads..."
                  className="w-full pl-8 pr-7 py-1.5 rounded-xl border border-slate-700/80 bg-slate-800/80 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:ring-1.5 focus:ring-[#635BDB] transition-all"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Sub-items Navigation List */}
          <div className="flex-1 overflow-y-auto py-3 px-3 space-y-1 scrollbar-thin">
            {/* SEARCH VIEW */}
            {searchQuery.trim().length > 0 ? (
              <div className="space-y-2">
                <div className="px-1 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                  Search Results
                </div>

                <div className="space-y-0.5">
                  {filteredPermittedMenus.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-500 font-medium">
                      No matching menus found
                    </div>
                  ) : (
                    filteredPermittedMenus.map((menu) => {
                      const Icon = menu.icon;
                      const isActive =
                        currentView === menu.id ||
                        (menu.id === "whatsapp" && currentView.startsWith("whatsapp")) ||
                        (menu.id === "leads" && currentView.startsWith("leads"));

                      return (
                        <button
                          key={`${menu.id}-${menu.name}`}
                          onClick={() => handleNavClick(menu.id)}
                          className={cn(
                            "w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold transition-all text-left cursor-pointer",
                            isActive
                              ? "bg-[#635BDB] text-white shadow-xs font-bold"
                              : "text-slate-300 hover:bg-slate-800 hover:text-white"
                          )}
                        >
                          <Icon className={cn("h-4 w-4 shrink-0", isActive ? "text-white" : "text-slate-400")} />
                          <span className="truncate flex-1">{menu.name}</span>
                          {isActive && <div className="h-1.5 w-1.5 rounded-full bg-white shrink-0" />}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            ) : activeRailCategory === "search" ? (
              <div className="py-12 px-4 flex flex-col items-center justify-center text-center">
                <div className="h-10 w-10 rounded-xl bg-slate-800/80 border border-slate-700/80 flex items-center justify-center text-slate-400 mb-3">
                  <Search className="h-4.5 w-4.5" />
                </div>
                <p className="text-xs font-semibold text-slate-300">Quick Navigation</p>
                <p className="text-[11px] text-slate-500 mt-1 max-w-[170px]">
                  Type in the search box above to jump to any module.
                </p>
              </div>
            ) : (
              /* CATEGORY VIEW */
              <div className="space-y-1">
                <div className="px-1 pb-1 text-[11px] font-bold tracking-wider text-white uppercase">
                  {activeGroup?.title}
                </div>

                {activeGroup?.items?.map((item) => {
                  const Icon = item.icon;
                  const isActive =
                    currentView === item.id ||
                    (item.id === "whatsapp" &&
                      (currentView === "whatsapp" ||
                        currentView === "whatsapp-chats" ||
                        currentView === "communication-whatsapp")) ||
                    (item.id === "whatsapp-broadcast" && currentView === "whatsapp-broadcast") ||
                    (item.id === "whatsapp-templates" && currentView === "whatsapp-templates") ||
                    (item.id === "meetings" &&
                      (currentView === "meetings" ||
                        currentView === "google-meet" ||
                        currentView.startsWith("google-meet") ||
                        currentView === "google/meet")) ||
                    (item.id === "tasks-calendar" &&
                      (currentView === "calendar" || currentView.startsWith("calendar"))) ||
                    (item.id === "branches" &&
                      ((currentView.startsWith("branches-") && currentView !== "branches-activity" && currentView !== "branch-settings") ||
                        currentView === "branches")) ||
                    (item.id === "branch-settings" && currentView === "branch-settings") ||
                    (item.id === "organization-settings" && currentView === "organization-settings") ||
                    (item.id === "users" && currentView.startsWith("users-")) ||
                    (item.id === "roles" && (currentView === "roles" || currentView.startsWith("roles-"))) ||
                    (item.id === "reports" &&
                      (currentView === "reports" || currentView.startsWith("reports-"))) ||
                    (item.id === "masters" &&
                      (currentView === "masters" ||
                        currentView.startsWith("masters") ||
                        currentView === "academic-masters" ||
                        currentView === "academic-batches" ||
                        currentView.includes("batch"))) ||
                    (item.id === "integrations" &&
                      (currentView === "integrations" ||
                        currentView.startsWith("integrations") ||
                        currentView === "api-keys" ||
                        currentView === "lead-sources" ||
                        currentView.startsWith("lead-"))) ||
                    (item.id === "settings" &&
                      (currentView === "settings" ||
                        currentView === "organization-settings" ||
                        currentView === "general-settings"));

                  const isRolesMenu = item.id === "roles";

                  return (
                    <div key={item.id} className="space-y-0.5">
                      <button
                        onClick={() => handleNavClick(isRolesMenu ? "roles-modules" : item.id)}
                        className={cn(
                          "w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold transition-all text-left cursor-pointer",
                          isActive
                            ? "bg-[#635BDB] text-white shadow-xs font-bold"
                            : "text-slate-300 hover:bg-slate-800 hover:text-white"
                        )}
                      >
                        <Icon className={cn("h-4 w-4 shrink-0", isActive ? "text-white" : "text-slate-400")} />
                        <span className="flex-1 truncate">{item.name}</span>
                        {isActive && <div className="h-1.5 w-1.5 rounded-full bg-white shrink-0" />}
                        {item.hasChevron && !isActive && (
                          <ChevronRight className="h-3 w-3 text-slate-500 shrink-0" />
                        )}
                      </button>

                      {/* Submenu for Roles */}
                      {isRolesMenu && isActive && (
                        <div className="pl-5 pr-1 py-1 space-y-0.5 border-l border-slate-700 ml-3">
                          {[
                            { name: "Module Permissions", id: "roles-modules" },
                            { name: "Permission Templates", id: "roles-templates" },
                            { name: "User Permission Matrix", id: "roles-matrix" },
                            { name: "Permission Audit Logs", id: "roles-logs" },
                          ].map((sub) => {
                            const isSubActive =
                              currentView === sub.id || (sub.id === "roles-modules" && currentView === "roles");
                            return (
                              <button
                                key={sub.id}
                                onClick={() => handleNavClick(sub.id)}
                                className={cn(
                                  "w-full text-left py-1.5 px-2 text-[11px] font-medium transition-all rounded-lg flex items-center gap-1.5 cursor-pointer",
                                  isSubActive
                                    ? "bg-slate-800 text-[#A5B4FC] font-bold"
                                    : "text-slate-400 hover:text-white hover:bg-slate-800/50"
                                )}
                              >
                                <div className={cn("h-1 w-1 rounded-full", isSubActive ? "bg-[#635BDB]" : "bg-slate-500")} />
                                <span className="truncate">{sub.name}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Sub-sidebar Footer */}
          <div className="p-3 bg-[#111827] border-t border-slate-800/80 flex-shrink-0">
            <SidebarUserCard onNavigate={handleNavClick} />
          </div>
        </div>
      </aside>

      {/* ========================================================= */}
      {/* MOBILE OFF-CANVAS OVERLAY DRAWER (< 1024px)               */}
      {/* ========================================================= */}
      {mobileSidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            onClick={() => setMobileSidebarOpen(false)}
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm transition-opacity animate-in fade-in"
          />

          <div className="relative w-[320px] max-w-[90vw] h-full flex shadow-2xl z-10 animate-in slide-in-from-left duration-300">
            {/* Mobile Rail 1 */}
            <div className="w-16 h-full bg-[#111827] border-r border-slate-800 flex flex-col justify-between items-center py-3 flex-shrink-0">
              <div className="flex flex-col items-center gap-3 w-full">
                <button
                  onClick={() => handleNavClick("dashboard")}
                  className="h-10 w-10 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center cursor-pointer"
                >
                  <span className="text-base font-black text-white">VT</span>
                </button>
                <div className="w-8 h-px bg-slate-800" />
              </div>

              <div className="flex flex-col items-center gap-2 w-full flex-1 pt-2">
                {visibleNavGroups.map((group) => {
                  const Icon = group.icon;
                  const isCategoryActive = activeRailCategory === group.id;
                  return (
                    <button
                      key={group.id}
                      onClick={() => setActiveRailCategory(group.id)}
                      className={cn(
                        "h-10 w-10 rounded-xl flex items-center justify-center transition-all cursor-pointer relative",
                        isCategoryActive
                          ? "bg-[#635BDB] text-white shadow-md font-bold"
                          : "text-slate-400 hover:text-white hover:bg-slate-800"
                      )}
                    >
                      <Icon className="h-5 w-5" />
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-col items-center gap-2 w-full pt-2 border-t border-slate-800">
                <button
                  onClick={handleLogout}
                  className="h-9 w-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-400"
                  title="Sign Out"
                >
                  <LogOut className="h-5 w-5" />
                </button>
                <button
                  onClick={() => setMobileSidebarOpen(false)}
                  className="h-9 w-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Mobile Sub-sidebar Panel */}
            <div className="flex-1 h-full bg-[#111827] flex flex-col">
              <div className="p-3 bg-[#111827] border-b border-slate-800 flex items-center justify-between flex-shrink-0">
                <span className="font-bold text-xs uppercase tracking-wider text-white">
                  {activeRailCategory === "search" ? "Search" : activeGroup?.title || "MENU"}
                </span>
                <button
                  onClick={() => setMobileSidebarOpen(false)}
                  className="h-7 w-7 rounded-md flex items-center justify-center text-slate-400 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="p-2 border-b border-slate-800">
                <SidebarBranchSelector />
              </div>

              <div className="flex-1 overflow-y-auto py-2 px-2 space-y-1">
                {activeGroup?.items?.map((item) => {
                  const Icon = item.icon;
                  const isActive = currentView === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleNavClick(item.id)}
                      className={cn(
                        "w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition-all",
                        isActive
                          ? "bg-[#635BDB] text-white font-bold shadow-xs"
                          : "text-slate-300 hover:bg-slate-800 hover:text-white"
                      )}
                    >
                      <Icon className="h-4 w-4 flex-shrink-0" />
                      <span className="flex-1 text-left truncate">{item.name}</span>
                    </button>
                  );
                })}
              </div>

              <div className="p-2 bg-[#111827] border-t border-slate-800">
                <SidebarUserCard onNavigate={handleNavClick} />
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
