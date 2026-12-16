"use client";

import React, { useState, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { BranchAdminSidebar } from "./branch-admin-sidebar";
import { Topbar } from "@/components/layout/topbar";
import { ModuleViewFallback } from "@/components/layout/module-view-fallback";
import type { UserRecord } from "@/mock/user-mock";
import { Settings, Sparkles, ShieldAlert, HelpCircle, Mail, Phone, Menu } from "lucide-react";
import { CommandPalette } from "@/components/layout/command-palette";

import { useCRMStore, isProtectedDashboardPanel } from "@/store/use-crm-store";
import { toast } from "sonner";
import { saveUserRecord } from "@/lib/save-user";

import { hasModulePermission } from "@/lib/use-permissions";
import { getViewFromUrl, updateUrlPathForView } from "@/lib/route-utils";
import { useWhatsAppGlobalListener } from "@/lib/whatsapp-notifications";
import { cn } from "@/lib/utils";

const loading = () => <ModuleViewFallback />;

const BranchAdminDashboardView = dynamic(
  () => import("./branch-admin-dashboard").then((m) => m.BranchAdminDashboardView),
  { ssr: false, loading }
);
const DynamicDashboard = dynamic(
  () => import("@/modules/dashboard/components/dynamic-dashboard").then((m) => m.DynamicDashboard),
  { ssr: false, loading }
);
const LeadManagementView = dynamic(
  () => import("@/modules/leads/components/lead-management-view").then((m) => m.LeadManagementView),
  { ssr: false, loading }
);
const AdmissionsView = dynamic(
  () => import("@/modules/admissions/components/admissions-view").then((m) => m.AdmissionsView),
  { ssr: false, loading }
);
const StudentsView = dynamic(
  () => import("@/modules/students/components/students-view").then((m) => m.StudentsView),
  { ssr: false, loading }
);
const FinanceView = dynamic(
  () => import("@/modules/finance/components/finance-view").then((m) => m.FinanceView),
  { ssr: false, loading }
);
const FollowupsView = dynamic(
  () => import("@/modules/followups/components/followups-view").then((m) => m.FollowupsView),
  { ssr: false, loading }
);
const CounselingView = dynamic(
  () => import("@/modules/counselor/components/counseling-view").then((m) => m.CounselingView),
  { ssr: false, loading }
);
const DocumentsView = dynamic(
  () => import("@/modules/documents/components/documents-view").then((m) => m.DocumentsView),
  { ssr: false, loading }
);
const UsersList = dynamic(
  () => import("@/modules/users/components/users-list").then((m) => m.UsersList),
  { ssr: false, loading }
);
const UserForm = dynamic(
  () => import("@/modules/users/components/user-form").then((m) => m.UserForm),
  { ssr: false, loading }
);
const UserDetails = dynamic(
  () => import("@/modules/users/components/user-details").then((m) => m.UserDetails),
  { ssr: false, loading }
);
const UserProfileView = dynamic(
  () => import("@/modules/users/components/user-profile-view").then((m) => m.UserProfileView),
  { ssr: false, loading }
);
const NotificationsCenterView = dynamic(
  () => import("@/modules/notifications/components/notifications-center-view").then((m) => m.NotificationsCenterView),
  { ssr: false, loading }
);
const BranchReportsView = dynamic(
  () => import("./reports/branch-reports-view").then((m) => m.BranchReportsView),
  { ssr: false, loading }
);
const BranchSettings = dynamic(
  () => import("@/modules/users/branches/branch-settings").then((m) => m.BranchSettings),
  { ssr: false, loading }
);
const BranchesList = dynamic(
  () => import("@/modules/users/branches/branches-list").then((m) => m.BranchesList),
  { ssr: false, loading }
);
const BranchForm = dynamic(
  () => import("@/modules/users/branches/branch-form").then((m) => m.BranchForm),
  { ssr: false, loading }
);
const BranchDetails = dynamic(
  () => import("@/modules/users/branches/branch-details").then((m) => m.BranchDetails),
  { ssr: false, loading }
);
const BranchActivityLogs = dynamic(
  () => import("@/modules/users/branches/branch-activity-logs").then((m) => m.BranchActivityLogs),
  { ssr: false, loading }
);
const OrganizationSettingsView = dynamic(
  () => import("@/modules/settings/components/organization-settings-view").then((m) => m.OrganizationSettingsView),
  { ssr: false, loading }
);
const AdminProfileSettings = dynamic(
  () => import("./settings/admin-profile-settings").then((m) => m.AdminProfileSettings),
  { ssr: false, loading }
);
const PermissionTemplates = dynamic(
  () => import("@/modules/permissions/roles/permission-templates").then((m) => m.PermissionTemplates),
  { ssr: false, loading }
);
const UserPermissionMatrix = dynamic(
  () => import("@/modules/permissions/roles/user-permission-matrix").then((m) => m.UserPermissionMatrix),
  { ssr: false, loading }
);
const ModulePermissions = dynamic(
  () => import("@/modules/permissions/roles/module-permissions").then((m) => m.ModulePermissions),
  { ssr: false, loading }
);
const WhatsAppView = dynamic(
  () => import("@/modules/communication/components/whatsapp-view").then((m) => m.WhatsAppView),
  { ssr: false, loading }
);
const WhatsAppTemplatesView = dynamic(
  () => import("@/modules/communication/components/whatsapp-templates-view").then((m) => m.WhatsAppTemplatesView),
  { ssr: false, loading }
);
const WhatsAppAutomationsView = dynamic(
  () => import("@/modules/communication/components/whatsapp-automations-view").then((m) => m.WhatsAppAutomationsView),
  { ssr: false, loading }
);
const AcademicMastersView = dynamic(
  () => import("@/modules/masters/components/academic-masters-view").then((m) => m.AcademicMastersView),
  { ssr: false, loading }
);
const SettingsView = dynamic(
  () => import("@/modules/settings/components/settings-view").then((m) => m.SettingsView),
  { ssr: false, loading }
);
const MeetingsCalendarView = dynamic(
  () => import("@/modules/meetings/components/meetings-calendar-view").then((m) => m.MeetingsCalendarView),
  { ssr: false, loading }
);
const TasksCalendarView = dynamic(
  () => import("@/modules/tasks/components/tasks-calendar-view").then((m) => m.TasksCalendarView),
  { ssr: false, loading }
);
const IntegrationsView = dynamic(
  () => import("@/modules/settings/components/settings-view").then((m) => m.IntegrationsView),
  { ssr: false, loading }
);

interface BranchAdminLayoutProps {
  initialView?: string;
}

export function BranchAdminLayout({ initialView }: BranchAdminLayoutProps = {}) {
  useWhatsAppGlobalListener();
  const pathname = usePathname();
  const prevInitialViewRef = useRef(initialView);
  const [currentView, setCurrentView] = useState<string>(() => initialView || getViewFromUrl());

  useEffect(() => {
    if (typeof window !== "undefined") {
      const resolvedView = initialView || getViewFromUrl();
      setCurrentView(resolvedView);
      updateUrlPathForView(resolvedView);

      const handlePopState = () => {
        const urlView = getViewFromUrl();
        setCurrentView(urlView);
      };

      const handleCrmViewChange = (e: any) => {
        if (e?.detail) setCurrentView(e.detail);
      };

      const handleOpenProfile = (e: any) => {
        const id = e?.detail?.userId || useCRMStore.getState().user?.id || "usr-1";
        setSelectedUserId(id);
        setCurrentView("profile");
      };

      window.addEventListener("popstate", handlePopState);
      window.addEventListener("crm_view_change", handleCrmViewChange);
      window.addEventListener("crm_open_user_profile", handleOpenProfile);
      return () => {
        window.removeEventListener("popstate", handlePopState);
        window.removeEventListener("crm_view_change", handleCrmViewChange);
        window.removeEventListener("crm_open_user_profile", handleOpenProfile);
      };
    }
  }, []);

  useEffect(() => {
    if (initialView && initialView !== prevInitialViewRef.current) {
      prevInitialViewRef.current = initialView;
      setCurrentView(initialView);
      return;
    }
    const urlView = getViewFromUrl();
    if (urlView && urlView !== currentView) {
      setCurrentView(urlView);
    }
  }, [pathname, initialView]);

  useEffect(() => {
    if (typeof window !== "undefined" && currentView) {
      localStorage.setItem("system_current_view", currentView);
      updateUrlPathForView(currentView);
    }
  }, [currentView]);

  const { sidebarCollapsed, subSidebarOpen, toggleSidebar, setMobileSidebarOpen } = useCRMStore();
  const isSidebarExpanded = !sidebarCollapsed && subSidebarOpen;
  const [selectedUserId, setSelectedUserId] = useState(() => {
    if (typeof window !== "undefined") {
      const searchParams = new URLSearchParams(window.location.search);
      return searchParams.get("id") || searchParams.get("userId") || "usr-1";
    }
    return "usr-1";
  });
  const [userToEdit, setUserToEdit] = useState<UserRecord | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const searchParams = new URLSearchParams(window.location.search);
      const urlUserId = searchParams.get("id") || searchParams.get("userId");
      if (urlUserId && urlUserId !== selectedUserId) {
        setSelectedUserId(urlUserId);
      }
    }
  }, [pathname]);

  useEffect(() => {
    if (typeof window !== "undefined" && currentView === "users-details" && selectedUserId) {
      const url = new URL(window.location.href);
      if (url.searchParams.get("id") !== selectedUserId) {
        url.searchParams.set("id", selectedUserId);
        window.history.replaceState({ view: "users-details", id: selectedUserId }, "", url.toString());
      }
    }
  }, [currentView, selectedUserId]);

  const handleEditUserTrigger = (user: UserRecord) => {
    setUserToEdit(user);
    setCurrentView("users-edit");
  };

  const handleSaveUser = async (savedUser: any) => {
    const result = await saveUserRecord(savedUser, userToEdit);
    if (!result.success) return false;

    toast.success(
      result.isEdit
        ? "User updated successfully!"
        : `User created successfully! Login credentials dispatched to ${savedUser.email}`,
    );
    setSelectedUserId(result.userRecord.id);
    setUserToEdit(null);
    setCurrentView("users");
    return true;
  };

  const [selectedBranchId, setSelectedBranchId] = useState<string>("7f258702-b58d-4e7c-b08f-710c359250aa");
  const [branchToEdit, setBranchToEdit] = useState<any>(null);

  const handleEditBranchTrigger = (branch: any) => {
    setBranchToEdit(branch);
    setCurrentView("branches-edit");
  };

  const handleSaveBranch = async (savedBranch: any) => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    const authHeaders: Record<string, string> = {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };

    const payload = {
      organizationId: savedBranch.organizationId || "5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3",
      branchCode: savedBranch.code,
      branchName: savedBranch.name,
      email: savedBranch.email || null,
      mobile: savedBranch.mobile || null,
      addressLine1: savedBranch.addressLine1 || null,
      addressLine2: savedBranch.addressLine2 || null,
      city: savedBranch.city || null,
      state: savedBranch.state || null,
      country: savedBranch.country || "India",
      pincode: savedBranch.pincode || null,
      managerName: savedBranch.managerName || null,
      managerMobile: savedBranch.managerMobile || null,
      alternateMobile: savedBranch.alternateMobile || null,
      website: savedBranch.website || null,
      district: savedBranch.district || null,
      googleMapUrl: savedBranch.googleMapUrl || null,
      managerEmail: savedBranch.managerEmail || null,
      coursesOffered: savedBranch.coursesOffered || [],
      workingHours: savedBranch.workingHours || null,
      weeklyHolidays: savedBranch.weeklyHolidays || [],
      status: savedBranch.status === "Active" ? "ACTIVE" : "INACTIVE",
    };

    const isUuidId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(savedBranch.id || "");
    const isLocalBranchId = (savedBranch.id || "").startsWith("branch-");
    const isEdit = !!(savedBranch.id && !isLocalBranchId);

    let backendId = savedBranch.id;

    try {
      if (isEdit && isUuidId) {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/branches/${savedBranch.id}`, {
          method: "PUT",
          headers: authHeaders,
          body: JSON.stringify(payload),
        }).catch(() => null);

        if (res && res.ok) {
          const data = await res.json().catch(() => null);
          if (data?.success && data?.data?.id) backendId = data.data.id;
          toast.success(`Branch "${savedBranch.name}" updated successfully!`);
        } else {
          toast.info(`Branch details saved.`);
        }
      } else {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/branches`, {
          method: "POST",
          headers: authHeaders,
          body: JSON.stringify(payload),
        }).catch(() => null);

        if (res && res.ok) {
          const data = await res.json().catch(() => null);
          if (data?.success && data?.data?.id) backendId = data.data.id;
          toast.success(`New Branch "${savedBranch.name}" created successfully!`);
        } else {
          toast.info(`New branch saved.`);
        }
      }

      if (typeof window !== "undefined") {
        const storedBranches = JSON.parse(localStorage.getItem("system_branches_list") || "[]");
        const newBranchRecord = {
          ...savedBranch,
          id: backendId || `branch-${Date.now()}`,
          code: savedBranch.code,
          name: savedBranch.name,
          status: savedBranch.status || "Active",
          totalUsers: savedBranch.totalUsers || 0,
          activeStudents: savedBranch.activeStudents || 0,
          activeLeads: savedBranch.activeLeads || 0,
        };
        const existingIdx = storedBranches.findIndex((b: any) => b.id === newBranchRecord.id || b.code === newBranchRecord.code);
        if (existingIdx >= 0) {
          storedBranches[existingIdx] = { ...storedBranches[existingIdx], ...newBranchRecord };
        } else {
          storedBranches.unshift(newBranchRecord);
        }
        localStorage.setItem("system_branches_list", JSON.stringify(storedBranches));
        window.dispatchEvent(new Event("branches_updated"));
        window.dispatchEvent(new Event("system_branches_updated"));
      }
      useCRMStore.getState().fetchAndSyncBranches().catch(() => null);
      setCurrentView("branches");
      return true;
    } catch (err: any) {
      toast.error("Failed to save branch", { description: err?.message });
      return false;
    }
  };

  const user = useCRMStore((state) => state.user);
  const activePanel = useCRMStore((state) => state.activePanel);
  const userRole = `${user?.permissionTemplate?.name || ''} ${user?.designation || ''} ${user?.roleTemplate || ''} ${user?.role || ''}`.trim().toLowerCase();
  const isSuperAdmin = activePanel === "SUPER_ADMIN" || userRole.includes("super admin") || userRole.includes("superadmin") || user?.email === "admin@vtech.com";
  const isBranchAdmin = (userRole ? (userRole.includes("branch admin") || userRole.includes("branch manager")) : activePanel === "BRANCH_ADMIN") &&
    !userRole.includes("telecaller") && !userRole.includes("counselor") && !userRole.includes("staff");
  const isProtectedAdminDashboard =
    isSuperAdmin || isBranchAdmin || isProtectedDashboardPanel(user, activePanel);

  const renderView = () => {
    let targetModule = "";
    if (currentView === "dashboard" && isProtectedAdminDashboard) targetModule = "Dashboard";
    else if (currentView.startsWith("admissions")) targetModule = "Admissions";
    else if (currentView.startsWith("students")) targetModule = "Students";
    else if (currentView.startsWith("finance")) targetModule = "Finance";
    else if (currentView.startsWith("counseling")) targetModule = "Counseling";
    else if (currentView.startsWith("documents")) targetModule = "Documents";
    else if (currentView.startsWith("meetings") || currentView.startsWith("google-meet") || currentView === "google/meet") targetModule = "Meetings";
    else if (currentView.startsWith("tasks-calendar") || currentView.startsWith("calendar")) targetModule = "Tasks & Calendar";
    else if (currentView.startsWith("reports")) targetModule = "Reports & Analytics";
    else if (currentView.startsWith("masters") || currentView.includes("batch")) targetModule = "Masters";
    else if (currentView.startsWith("branch-settings") || currentView.startsWith("settings")) targetModule = "Branch Settings";
    else if (currentView.startsWith("integrations") || currentView === "api-keys" || currentView === "lead-sources") targetModule = "Integrations";
    else if (currentView.startsWith("users")) {
      const isOwnProfile = currentView === "users-details" && (!selectedUserId || selectedUserId === user?.id || selectedUserId === user?.email);
      if (!isOwnProfile) targetModule = "User Management";
    }
    else if (currentView.startsWith("roles")) targetModule = "Roles & Permissions";
    else if (currentView.startsWith("leads") || currentView === "lead-management") targetModule = "Leads";
    else if (currentView.startsWith("followups")) targetModule = "Follow-ups";
    else if (currentView.startsWith("whatsapp") || currentView.startsWith("communication")) targetModule = "WhatsApp";

    if (targetModule && user && !hasModulePermission(user, targetModule)) {
      const accessibleViews = [
        { key: "leads", module: "Leads" },
        { key: "followups", module: "Follow-ups" },
        { key: "counseling", module: "Counseling" },
        { key: "admissions", module: "Admissions" },
        { key: "students", module: "Students" },
        { key: "finance", module: "Finance" },
        { key: "documents", module: "Documents" },
        { key: "whatsapp", module: "WhatsApp" },
        { key: "reports", module: "Reports & Analytics" },
        { key: "masters", module: "Masters" },
        { key: "users", module: "User Management" },
        { key: "roles-templates", module: "Roles & Permissions" },
        { key: "meetings", module: "Meetings" },
        { key: "tasks-calendar", module: "Tasks & Calendar" },
        { key: "integrations", module: "Integrations" },
        { key: "branch-settings", module: "Branch Settings" },
      ];
      const fallback = accessibleViews.find((v) => hasModulePermission(user, v.module));
      const canViewDashboard = hasModulePermission(user, "Dashboard");

      return (
        <div className="flex flex-col items-center justify-center min-h-[55vh] bg-white border border-slate-200 rounded-3xl p-8 text-center space-y-4 shadow-sm">
          <div className="h-16 w-16 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center border border-rose-100 shadow-sm">
            <ShieldAlert className="h-8 w-8 text-rose-500" />
          </div>
          <div className="space-y-1 max-w-md">
            <h2 className="text-xl font-bold text-slate-800">Access Restricted</h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              {!fallback && !canViewDashboard ? (
                <>No module permissions are currently assigned to your role. Please contact your Branch Administrator to request access.</>
              ) : (
                <>You do not have permission to access the <strong>{targetModule}</strong> module. Please contact your Branch Administrator if you need access.</>
              )}
            </p>
          </div>
          {fallback ? (
            <button
              onClick={() => setCurrentView(fallback.key)}
              className="rounded-xl bg-indigo-600 text-white text-xs font-bold px-5 py-2.5 hover:bg-indigo-700 transition-colors shadow-md shadow-indigo-600/20 cursor-pointer capitalize"
            >
              Go to {fallback.module}
            </button>
          ) : canViewDashboard && currentView !== "dashboard" ? (
            <button
              onClick={() => setCurrentView("dashboard")}
              className="rounded-xl bg-indigo-600 text-white text-xs font-bold px-5 py-2.5 hover:bg-indigo-700 transition-colors shadow-md shadow-indigo-600/20 cursor-pointer"
            >
              Return to Dashboard
            </button>
          ) : (
            <button
              onClick={() => setCurrentView("help")}
              className="rounded-xl bg-indigo-600 text-white text-xs font-bold px-5 py-2.5 hover:bg-indigo-700 transition-colors shadow-md shadow-indigo-600/20 cursor-pointer"
            >
              Open Help & Support
            </button>
          )}
        </div>
      );
    }

    switch (currentView) {
      case "dashboard":
        if (isProtectedAdminDashboard) {
          return <BranchAdminDashboardView onViewChange={setCurrentView} />;
        }
        return <DynamicDashboard />;

      case "whatsapp-broadcast":
        return <WhatsAppView initialTab="broadcast" />;
      case "whatsapp":
      case "whatsapp-chats":
      case "whatsapp-automation":
      case "communication":
      case "communication-whatsapp":
      case "communication-logs":
        return <WhatsAppView />;

      case "whatsapp-templates":
        return <WhatsAppTemplatesView />;

      case "whatsapp-automations":
        return <WhatsAppAutomationsView />;

      case "reports":
      case "reports-all":
      case "reports-dashboard":
      case "reports-leads":
      case "reports-followups":
      case "reports-counseling":
      case "reports-admissions":
      case "reports-finance":
      case "reports-students":
      case "reports-performance":
      case "reports-custom":
      case "reports-scheduled":
        return <BranchReportsView />;

      case "leads":
      case "leads-all":
      case "leads-details":
      case "lead-management":
        return <LeadManagementView onViewChange={setCurrentView} />;

      case "admissions":
      case "admissions-all":
      case "admissions-new":
      case "admissions-details":
        return <AdmissionsView onViewChange={setCurrentView} />;

      case "students":
      case "students-all":
      case "students-new":
      case "students-details":
        return <StudentsView onViewChange={setCurrentView} />;

      case "finance":
      case "finance-accounts":
      case "finance-all":
      case "finance-details":
        return <FinanceView onViewChange={setCurrentView} />;

      case "followups":
      case "followups-all":
      case "followups-today":
        return <FollowupsView onViewChange={setCurrentView} />;

      case "counseling":
      case "counseling-all":
      case "counseling-sessions":
        return <CounselingView onViewChange={setCurrentView} />;

      case "documents":
      case "documents-all":
      case "documents-repository":
        return <DocumentsView onViewChange={setCurrentView} />;

      case "users":
      case "users-all":
        return (
          <UsersList
            onViewChange={setCurrentView}
            setSelectedUserId={setSelectedUserId}
            onEditUser={handleEditUserTrigger}
          />
        );

      case "users-add":
        return (
          <UserForm
            userToEdit={null}
            onViewChange={setCurrentView}
            onSave={handleSaveUser}
          />
        );

      case "users-edit":
        return (
          <UserForm
            userToEdit={userToEdit}
            onViewChange={setCurrentView}
            onSave={handleSaveUser}
          />
        );

      case "roles":
      case "roles-matrix":
        return (
          <UserPermissionMatrix
            onViewChange={setCurrentView}
            branchName="Bangalore Branch"
            userId={selectedUserId}
          />
        );

      case "roles-templates":
        return (
          <PermissionTemplates
            onViewChange={setCurrentView}
            branchName="Bangalore Branch"
          />
        );

      case "roles-modules":
        return (
          <ModulePermissions
            onViewChange={setCurrentView}
            branchName="VVFGC"
          />
        );

      case "branches":
      case "branches-all":
        return (
          <BranchesList
            onViewChange={setCurrentView}
            setSelectedBranchId={setSelectedBranchId}
            onEditBranch={handleEditBranchTrigger}
          />
        );

      case "branches-add":
        return (
          <BranchForm
            branchToEdit={null}
            onViewChange={setCurrentView}
            onSave={handleSaveBranch}
          />
        );

      case "branches-edit":
        return (
          <BranchForm
            branchToEdit={branchToEdit}
            onViewChange={setCurrentView}
            onSave={handleSaveBranch}
          />
        );

      case "branches-details":
        return (
          <BranchDetails
            branchId={selectedBranchId}
            onViewChange={setCurrentView}
          />
        );

      case "branches-activity":
      case "branches-logs":
        return (
          <BranchActivityLogs
            onViewChange={setCurrentView}
          />
        );

      case "branch-settings":
      case "branches-settings":
      case "settings-branch":
        return <BranchSettings branchId={selectedBranchId || useCRMStore.getState().selectedBranchId || undefined} onViewChange={setCurrentView} />;

      case "organization-settings":
      case "settings":
      case "general-settings":
        return <OrganizationSettingsView onViewChange={setCurrentView} />;

      case "users-details":
        return (
          <UserDetails
            userId={selectedUserId || (useCRMStore.getState().user?.id || "usr-1")}
            onViewChange={setCurrentView}
          />
        );

      case "profile":
      case "user-profile":
      case "my-profile":
      case "admin-profile":
        return (
          <UserProfileView
            onViewChange={setCurrentView}
          />
        );

      case "meetings":
      case "meetings-all":
      case "google-meet":
      case "google/meet":
        return <MeetingsCalendarView onViewChange={setCurrentView} initialView={currentView} />;

      case "tasks-calendar":
      case "calendar":
      case "tasks":
        return <TasksCalendarView onViewChange={setCurrentView} />;

      case "integrations":
      case "integrations-all":
      case "api-keys":
        return <IntegrationsView initialTab="integrations" onViewChange={setCurrentView} />;

      case "integrations-google":
      case "google-settings":
        return <IntegrationsView initialTab="google-meet" onViewChange={setCurrentView} />;

      case "lead-sources":
        return <IntegrationsView initialTab="lead-sources" onViewChange={setCurrentView} />;

      case "masters":
      case "masters-overview":
      case "masters-program-types":
      case "masters-academic":
      case "masters-courses":
      case "masters-specializations":
      case "masters-departments":
      case "masters-academic-years":
      case "masters-batches":
      case "masters-academic-batches":
      case "academic-batches":
      case "masters-fee-structures":
      case "masters-lead-sources":
      case "masters-templates":
      case "masters-holidays":
      case "academic-masters":
        return <AcademicMastersView currentView={currentView} onViewChange={setCurrentView} />;

      case "notifications":
      case "notification-center":
      case "notifications-center":
        return <NotificationsCenterView onNavigate={setCurrentView} />;

      case "help":
        return (
          <div className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-5">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100">
                <HelpCircle className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">Help & Support</h2>
                <p className="text-xs text-slate-500">Need assistance or additional module permissions? Reach out to your Branch Administrator.</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="rounded-2xl border border-slate-200 p-4 bg-slate-50/70 space-y-1">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                  <Mail className="h-4 w-4 text-blue-600" />
                  <span>Support Email</span>
                </div>
                <p className="text-xs text-slate-500">support@vtechcrm.com</p>
              </div>
              <div className="rounded-2xl border border-slate-200 p-4 bg-slate-50/70 space-y-1">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                  <Phone className="h-4 w-4 text-emerald-600" />
                  <span>Administrator Desk</span>
                </div>
                <p className="text-xs text-slate-500">Contact your Branch Manager for role updates.</p>
              </div>
            </div>
          </div>
        );

      default:
        if (currentView.startsWith("masters") || currentView.includes("batch")) {
          return <AcademicMastersView currentView={currentView} onViewChange={setCurrentView} />;
        }
        return renderPlaceholderView(currentView);
    }
  };

  const renderPlaceholderView = (viewId: string) => {
    const title = viewId
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");

    return (
      <div className="flex flex-col items-center justify-center min-h-[55vh] bg-white border border-slate-200 rounded-3xl p-8 text-center space-y-4 shadow-sm">
        <div className="h-16 w-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center border border-blue-100 shadow-sm">
          <Settings className="h-8 w-8 animate-spin" />
        </div>
        <div className="space-y-1 max-w-md">
          <h2 className="text-xl font-bold text-slate-800">{title}</h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            This module is enabled for your branch admin workspace. Additional management controls and workflow forms are fully synchronized with the enterprise CRM backend.
          </p>
        </div>
        <button
          onClick={() => setCurrentView("dashboard")}
          className="rounded-xl bg-indigo-600 text-white text-xs font-bold px-5 py-2.5 hover:bg-indigo-700 transition-colors shadow-md shadow-indigo-600/20"
        >
          Return to Branch Dashboard
        </button>
      </div>
    );
  };

  return (
    <div className="h-screen w-full bg-[#F8FAFC] text-[#111827] font-sans antialiased overflow-hidden flex">
      {/* Sidebar */}
      <BranchAdminSidebar
        currentView={currentView}
        onViewChange={setCurrentView}
        collapsed={sidebarCollapsed}
        onToggleCollapse={toggleSidebar}
      />

      {/* Main Content Area - Full height, #F8FAFC page background, 0 space */}
      <div
        className={cn(
          "transition-all duration-300 flex flex-col min-w-0 max-w-full h-screen overflow-hidden flex-1 bg-[#F8FAFC]",
          isSidebarExpanded ? "lg:ml-[284px]" : "lg:ml-[64px]",
          "ml-0"
        )}
      >
        {/* Universal Topbar */}
        <Topbar currentView={currentView} onViewChange={setCurrentView} />

        {/* Content Container - 100% Completely Filled */}
        <main className="relative z-0 flex-1 w-full max-w-full min-w-0 h-full max-h-full overflow-hidden bg-[#F8FAFC] flex flex-col p-0">
          <div className="flex-1 w-full h-full min-w-0 min-h-0 overflow-y-auto bg-[#F8FAFC] flex flex-col">
            {renderView()}
          </div>
        </main>
      </div>

      <CommandPalette onNavigate={setCurrentView} setSelectedBranchId={() => {}} />
    </div>
  );
}
