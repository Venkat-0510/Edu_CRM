"use client";

import React, { useState, useEffect, useMemo } from "react";
import dynamic from "next/dynamic";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { CommandPalette } from "@/components/layout/command-palette";
import { ModuleViewFallback } from "@/components/layout/module-view-fallback";
import { Settings, HelpCircle, Mail, Phone } from "lucide-react";
import type { BranchRecord } from "@/mock/branch-mock";
import { LoginView } from "@/modules/auth/components/login-view";
import { useCRMStore, PanelType, resolvePanelFromUser } from "@/store/use-crm-store";
import { toast } from "sonner";
import type { UserRecord } from "@/mock/user-mock";
import { clearLegacyLocalStorageData } from "@/lib/clear-legacy-storage";
import { getViewFromUrl, updateUrlPathForView } from "@/lib/route-utils";
import { saveUserRecord } from "@/lib/save-user";

const loading = () => <ModuleViewFallback />;

const DashboardView = dynamic(
  () => import("@/modules/dashboard/components/dashboard-view").then((m) => m.DashboardView),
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
const BranchSettings = dynamic(
  () => import("@/modules/users/branches/branch-settings").then((m) => m.BranchSettings),
  { ssr: false, loading }
);
const BranchActivityLogs = dynamic(
  () => import("@/modules/users/branches/branch-activity-logs").then((m) => m.BranchActivityLogs),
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
const UserPermissionsView = dynamic(
  () => import("@/modules/users/components/user-permissions-view").then((m) => m.UserPermissionsView),
  { ssr: false, loading }
);
const UserSessionsView = dynamic(
  () => import("@/modules/users/components/user-sessions-view").then((m) => m.UserSessionsView),
  { ssr: false, loading }
);
const UserActivityLogs = dynamic(
  () => import("@/modules/users/components/user-activity-logs").then((m) => m.UserActivityLogs),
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
const PermissionAuditLogs = dynamic(
  () => import("@/modules/permissions/roles/permission-audit-logs").then((m) => m.PermissionAuditLogs),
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
const ReportsView = dynamic(
  () => import("@/modules/reports/components/reports-view").then((m) => m.ReportsView),
  { ssr: false, loading }
);
const AcademicMastersView = dynamic(
  () => import("@/modules/masters/components/academic-masters-view").then((m) => m.AcademicMastersView),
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
const IntegrationsView = dynamic(
  () => import("@/modules/settings/components/settings-view").then((m) => m.IntegrationsView),
  { ssr: false, loading }
);
const OrganizationSettingsView = dynamic(
  () => import("@/modules/settings/components/settings-view").then((m) => m.OrganizationSettingsView),
  { ssr: false, loading }
);
const BranchAdminLayout = dynamic(
  () => import("@/modules/permissions/admin/branch-admin-layout").then((m) => m.BranchAdminLayout),
  { ssr: false, loading }
);
const LeadEntryPanel = dynamic(
  () => import("@/modules/leads/lead-entry/lead-entry-panel").then((m) => m.LeadEntryPanel),
  { ssr: false, loading }
);
const NotificationsCenterView = dynamic(
  () => import("@/modules/notifications/components/notifications-center-view").then((m) => m.NotificationsCenterView),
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

interface PanelModuleViewProps {
  panelRole?: PanelType;
  initialView?: string;
}

export function PanelModuleView({ panelRole, initialView }: PanelModuleViewProps) {
  const isAuthenticated = useCRMStore((state) => state.isAuthenticated);
  const user = useCRMStore((state) => state.user);
  const activePanel = useCRMStore((state) => state.activePanel);
  const setActivePanel = useCRMStore((state) => state.setActivePanel);
  const fetchAndSyncBranches = useCRMStore((state) => state.fetchAndSyncBranches);
  const [mounted, setMounted] = useState(false);

  const [currentView, setCurrentView] = useState<string>(() => initialView || getViewFromUrl());
  const wasLoggedOutRef = React.useRef(!isAuthenticated);
  const skipNextUrlSyncRef = React.useRef(false);

  const resolvedUserPanel = useMemo(
    () => (isAuthenticated && user ? resolvePanelFromUser(user) : undefined),
    [isAuthenticated, user]
  );

  const effectivePanel = isAuthenticated && resolvedUserPanel ? resolvedUserPanel : (panelRole || activePanel);
  const managesOwnLayout =
    effectivePanel === "CRAFZIO_ADMIN" ||
    effectivePanel === "LEAD_ENTRY" ||
    effectivePanel === "BRANCH_ADMIN" ||
    effectivePanel === "TELECALLER" ||
    effectivePanel === "COUNSELOR" ||
    effectivePanel === "CUSTOM";

  useEffect(() => {
    setMounted(true);
    if (typeof window !== "undefined") {
      clearLegacyLocalStorageData();
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated || typeof window === "undefined") return;
    useCRMStore.getState().refreshSessionPermissions();
    const handleFocus = () => {
      useCRMStore.getState().refreshSessionPermissions();
    };
    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, [isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated && resolvedUserPanel) {
      if (activePanel !== resolvedUserPanel) {
        setActivePanel(resolvedUserPanel);
      }
    } else if (!isAuthenticated && panelRole && activePanel !== panelRole) {
      setActivePanel(panelRole);
    }
  }, [isAuthenticated, resolvedUserPanel, panelRole, activePanel, setActivePanel]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      if (!isAuthenticated) {
        wasLoggedOutRef.current = true;
        if (window.location.pathname !== "/login") {
          window.history.replaceState({ view: "login" }, "", "/login");
        }
        return;
      }

      const fromLogin = wasLoggedOutRef.current || window.location.pathname.toLowerCase() === "/login";
      if (fromLogin) {
        wasLoggedOutRef.current = false;
        skipNextUrlSyncRef.current = true;
        setCurrentView("dashboard");
        if (!managesOwnLayout) {
          updateUrlPathForView("dashboard", effectivePanel);
        }
      } else if (!managesOwnLayout) {
        const activeView = initialView || getViewFromUrl();
        setCurrentView(activeView);
        updateUrlPathForView(activeView, effectivePanel);
      }

      if (managesOwnLayout) {
        return;
      }

      const handlePopState = () => {
        const urlView = getViewFromUrl();
        setCurrentView(urlView);
      };

      const handleCrmViewChange = (e: any) => {
        if (e?.detail) setCurrentView(e.detail);
      };

      const handleOpenProfile = (e: any) => {
        const id = e?.detail?.userId || useCRMStore.getState().user?.id || useCRMStore.getState().user?.email || "usr-1";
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
  }, [isAuthenticated, initialView, effectivePanel, managesOwnLayout]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!isAuthenticated) {
      if (window.location.pathname !== "/login") {
        window.history.replaceState({ view: "login" }, "", "/login");
      }
      return;
    }
    if (managesOwnLayout || !currentView) return;
    if (skipNextUrlSyncRef.current) {
      skipNextUrlSyncRef.current = false;
      return;
    }
    localStorage.setItem("system_current_view", currentView);
    updateUrlPathForView(currentView, effectivePanel);
  }, [currentView, isAuthenticated, effectivePanel, managesOwnLayout]);

  const [selectedBranchId, setSelectedBranchId] = useState(() => {
    if (typeof window !== "undefined") {
      const searchParams = new URLSearchParams(window.location.search);
      return searchParams.get("id") || searchParams.get("branchId") || "5ef73fc7-4c86-497a-a1db-e0b3574ec6c6";
    }
    return "5ef73fc7-4c86-497a-a1db-e0b3574ec6c6";
  });
  const [branchToEdit, setBranchToEdit] = useState<BranchRecord | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined" && (currentView === "branches-details" || currentView === "branches-settings") && selectedBranchId) {
      const url = new URL(window.location.href);
      if (url.searchParams.get("id") !== selectedBranchId) {
        url.searchParams.set("id", selectedBranchId);
        window.history.replaceState({ view: currentView, id: selectedBranchId }, "", url.toString());
      }
    }
  }, [currentView, selectedBranchId]);

  useEffect(() => {
    const handlePopStateBranch = () => {
      if (typeof window !== "undefined") {
        const searchParams = new URLSearchParams(window.location.search);
        const urlBranchId = searchParams.get("id") || searchParams.get("branchId");
        if (urlBranchId) {
          setSelectedBranchId(urlBranchId);
        }
      }
    };
    window.addEventListener("popstate", handlePopStateBranch);
    return () => window.removeEventListener("popstate", handlePopStateBranch);
  }, []);

  const handleSaveBranch = async (savedBranch: any) => {
    setBranchToEdit(null);
    setCurrentView("branches");
    return true;
  };

  const handleEditBranchTrigger = (branch: BranchRecord) => {
    setBranchToEdit(branch);
    setCurrentView("branches-edit");
  };

  const [selectedUserId, setSelectedUserId] = useState(() => {
    if (typeof window !== "undefined") {
      const searchParams = new URLSearchParams(window.location.search);
      return searchParams.get("id") || searchParams.get("userId") || "usr-1";
    }
    return "usr-1";
  });
  const [userToEdit, setUserToEdit] = useState<UserRecord | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined" && currentView === "users-details" && selectedUserId) {
      const url = new URL(window.location.href);
      if (url.searchParams.get("id") !== selectedUserId) {
        url.searchParams.set("id", selectedUserId);
        window.history.replaceState({ view: "users-details", id: selectedUserId }, "", url.toString());
      }
    }
  }, [currentView, selectedUserId]);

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

  const handleEditUserTrigger = (user: UserRecord) => {
    setUserToEdit(user);
    setCurrentView("users-edit");
  };

  const renderCurrentView = () => {
    switch (currentView) {
      case "dashboard":
        return <DashboardView />;
      case "whatsapp":
        return <WhatsAppView />;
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
      case "branches-settings":
      case "branch-settings":
        return (
          <BranchSettings
            branchId={selectedBranchId}
            onViewChange={setCurrentView}
          />
        );
      case "branches-activity":
        return (
          <BranchActivityLogs
            onViewChange={setCurrentView}
          />
        );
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
      case "users-add-branch-admin":
        return (
          <UserForm
            userToEdit={null}
            defaultRole="Branch Admin"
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
      case "users-permissions":
        return (
          <UserPermissionsView
            userId={selectedUserId}
            onViewChange={setCurrentView}
          />
        );
      case "users-sessions":
        return (
          <UserSessionsView
            userId={selectedUserId}
            onViewChange={setCurrentView}
          />
        );
      case "users-activity":
        return (
          <UserActivityLogs
            userId={selectedUserId}
            onViewChange={setCurrentView}
          />
        );
      case "users-details":
        return (
          <UserDetails
            userId={selectedUserId || useCRMStore.getState().user?.id || useCRMStore.getState().user?.email || "usr-1"}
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
      case "roles":
      case "roles-templates":
        return <PermissionTemplates onViewChange={setCurrentView} />;
      case "roles-matrix":
        return (
          <UserPermissionMatrix
            onViewChange={setCurrentView}
            userId={selectedUserId}
          />
        );
      case "roles-modules":
        return <ModulePermissions onViewChange={setCurrentView} />;
      case "roles-logs":
        return (
          <PermissionAuditLogs
            onViewChange={setCurrentView}
            userId={selectedUserId}
          />
        );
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
      case "finance-all":
      case "finance-payments":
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
      case "reports":
      case "reports-all":
      case "reports-dashboard":
        return <ReportsView initialTab="dashboard" />;
      case "masters":
      case "masters-overview":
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
        return <IntegrationsView initialTab="integrations" onViewChange={setCurrentView} />;
      case "integrations-google":
      case "google-settings":
        return <IntegrationsView initialTab="google-meet" onViewChange={setCurrentView} />;
      case "api-keys":
        return <IntegrationsView initialTab="api-keys" onViewChange={setCurrentView} />;
      case "lead-sources":
        return <IntegrationsView initialTab="lead-sources" onViewChange={setCurrentView} />;
      case "settings":
      case "organization-settings":
        return <OrganizationSettingsView onViewChange={setCurrentView} />;
      case "notifications":
      case "notification-center":
      case "notifications-center":
        return <NotificationsCenterView onNavigate={setCurrentView} />;
      case "help":
        return (
          <div className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-5">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100">
                <HelpCircle className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">Help & Support</h2>
                <p className="text-xs text-slate-500">Need assistance or additional module permissions? Reach out to your Branch Administrator.</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="rounded-xl border border-slate-200 p-4 bg-slate-50/70 space-y-1">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                  <Mail className="h-4 w-4 text-blue-600" />
                  <span>Support Email</span>
                </div>
                <p className="text-xs text-slate-500">support@vtechcrm.com</p>
              </div>
              <div className="rounded-xl border border-slate-200 p-4 bg-slate-50/70 space-y-1">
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
        return <DashboardView />;
    }
  };

  if (!mounted) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginView />;
  }

  if (effectivePanel === "LEAD_ENTRY") {
    return <LeadEntryPanel />;
  }

  if (
    effectivePanel === "BRANCH_ADMIN" ||
    effectivePanel === "TELECALLER" ||
    effectivePanel === "COUNSELOR" ||
    effectivePanel === "CUSTOM"
  ) {
    return <BranchAdminLayout initialView={initialView} />;
  }

  return (
    <DashboardLayout currentView={currentView} onViewChange={setCurrentView}>
      {renderCurrentView()}
      <CommandPalette onNavigate={setCurrentView} setSelectedBranchId={setSelectedBranchId} />
    </DashboardLayout>
  );
}
