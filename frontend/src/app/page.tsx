"use client";

import React, { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { CommandPalette } from "@/components/layout/command-palette";
import { Settings, HelpCircle, Mail, Phone } from "lucide-react";
import type { BranchRecord } from "@/mock/branch-mock";
import type { UserRecord } from "@/mock/user-mock";
import { LoginView } from "@/modules/auth/components/login-view";
import { useCRMStore } from "@/store/use-crm-store";
import { toast } from "sonner";
import { clearLegacyLocalStorageData } from "@/lib/clear-legacy-storage";
import { getViewFromUrl, updateUrlPathForView } from "@/lib/route-utils";
import { saveUserRecord } from "@/lib/save-user";

const ViewLoading = () => (
  <div className="flex h-[50vh] items-center justify-center">
    <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
  </div>
);

// Dynamic module imports for code splitting & fast compilation
const DashboardView = dynamic(() => import("@/modules/dashboard/components/dashboard-view").then((m) => m.DashboardView), { loading: ViewLoading });
const BranchesList = dynamic(() => import("@/modules/users/branches/branches-list").then((m) => m.BranchesList), { loading: ViewLoading });
const BranchForm = dynamic(() => import("@/modules/users/branches/branch-form").then((m) => m.BranchForm), { loading: ViewLoading });
const BranchDetails = dynamic(() => import("@/modules/users/branches/branch-details").then((m) => m.BranchDetails), { loading: ViewLoading });
const BranchSettings = dynamic(() => import("@/modules/users/branches/branch-settings").then((m) => m.BranchSettings), { loading: ViewLoading });
const BranchActivityLogs = dynamic(() => import("@/modules/users/branches/branch-activity-logs").then((m) => m.BranchActivityLogs), { loading: ViewLoading });

const UsersList = dynamic(() => import("@/modules/users/components/users-list").then((m) => m.UsersList), { loading: ViewLoading });
const UserForm = dynamic(() => import("@/modules/users/components/user-form").then((m) => m.UserForm), { loading: ViewLoading });
const UserPermissionsView = dynamic(() => import("@/modules/users/components/user-permissions-view").then((m) => m.UserPermissionsView), { loading: ViewLoading });
const UserSessionsView = dynamic(() => import("@/modules/users/components/user-sessions-view").then((m) => m.UserSessionsView), { loading: ViewLoading });
const UserActivityLogs = dynamic(() => import("@/modules/users/components/user-activity-logs").then((m) => m.UserActivityLogs), { loading: ViewLoading });
const UserDetails = dynamic(() => import("@/modules/users/components/user-details").then((m) => m.UserDetails), { loading: ViewLoading });
const UserProfileView = dynamic(() => import("@/modules/users/components/user-profile-view").then((m) => m.UserProfileView), { loading: ViewLoading });

const PermissionTemplates = dynamic(() => import("@/modules/permissions/roles/permission-templates").then((m) => m.PermissionTemplates), { loading: ViewLoading });
const UserPermissionMatrix = dynamic(() => import("@/modules/permissions/roles/user-permission-matrix").then((m) => m.UserPermissionMatrix), { loading: ViewLoading });
const ModulePermissions = dynamic(() => import("@/modules/permissions/roles/module-permissions").then((m) => m.ModulePermissions), { loading: ViewLoading });
const PermissionAuditLogs = dynamic(() => import("@/modules/permissions/roles/permission-audit-logs").then((m) => m.PermissionAuditLogs), { loading: ViewLoading });

const LeadManagementView = dynamic(() => import("@/modules/leads/components/lead-management-view").then((m) => m.LeadManagementView), { loading: ViewLoading });
const AdmissionsView = dynamic(() => import("@/modules/admissions/components/admissions-view").then((m) => m.AdmissionsView), { loading: ViewLoading });
const StudentsView = dynamic(() => import("@/modules/students/components/students-view").then((m) => m.StudentsView), { loading: ViewLoading });
const FinanceView = dynamic(() => import("@/modules/finance/components/finance-view").then((m) => m.FinanceView), { loading: ViewLoading });
const FollowupsView = dynamic(() => import("@/modules/followups/components/followups-view").then((m) => m.FollowupsView), { loading: ViewLoading });
const CounselingView = dynamic(() => import("@/modules/counselor/components/counseling-view").then((m) => m.CounselingView), { loading: ViewLoading });
const ReportsView = dynamic(() => import("@/modules/reports/components/reports-view").then((m) => m.ReportsView), { loading: ViewLoading });
const AcademicMastersView = dynamic(() => import("@/modules/masters/components/academic-masters-view").then((m) => m.AcademicMastersView), { loading: ViewLoading });
const WhatsAppView = dynamic(() => import("@/modules/communication/components/whatsapp-view").then((m) => m.WhatsAppView), { loading: ViewLoading });
const WhatsAppTemplatesView = dynamic(() => import("@/modules/communication/components/whatsapp-templates-view").then((m) => m.WhatsAppTemplatesView), { loading: ViewLoading });
const WhatsAppAutomationsView = dynamic(() => import("@/modules/communication/components/whatsapp-automations-view").then((m) => m.WhatsAppAutomationsView), { loading: ViewLoading });
const IntegrationsView = dynamic(() => import("@/modules/settings/components/settings-view").then((m) => m.IntegrationsView), { loading: ViewLoading });
const OrganizationSettingsView = dynamic(() => import("@/modules/settings/components/settings-view").then((m) => m.OrganizationSettingsView), { loading: ViewLoading });
const BranchAdminLayout = dynamic(() => import("@/modules/permissions/admin/branch-admin-layout").then((m) => m.BranchAdminLayout), { loading: ViewLoading });
const LeadEntryPanel = dynamic(() => import("@/modules/leads/lead-entry/lead-entry-panel").then((m) => m.LeadEntryPanel), { loading: ViewLoading });
const NotificationsCenterView = dynamic(() => import("@/modules/notifications/components/notifications-center-view").then((m) => m.NotificationsCenterView), { loading: ViewLoading });
const MeetingsCalendarView = dynamic(() => import("@/modules/meetings/components/meetings-calendar-view").then((m) => m.MeetingsCalendarView), { loading: ViewLoading });
const TasksCalendarView = dynamic(() => import("@/modules/tasks/components/tasks-calendar-view").then((m) => m.TasksCalendarView), { loading: ViewLoading });

export default function HomePage() {
  const isAuthenticated = useCRMStore((state) => state.isAuthenticated);
  const activePanel = useCRMStore((state) => state.activePanel);
  const fetchAndSyncBranches = useCRMStore((state) => state.fetchAndSyncBranches);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      clearLegacyLocalStorageData();
      if (!(window as any).__fetchPatched) {
        (window as any).__fetchPatched = true;
        const originalFetch = window.fetch;
        window.fetch = async function (input: RequestInfo | URL, init?: RequestInit) {
          let url = typeof input === "string" ? input : input.toString();
          
          const isLocalhost = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
          const useDevMode = isLocalhost || localStorage.getItem("system_use_ngrok") !== "true";
          const envNgrok = process.env.NEXT_PUBLIC_NGROK_URL || "";
          const ngrokUrl = localStorage.getItem("system_ngrok_url") || envNgrok;

          if (!useDevMode && ngrokUrl && url.startsWith(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}`)) {
            const cleanNgrok = ngrokUrl.replace(/\/$/, "");
            url = url.replace(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}`, `${cleanNgrok}/api/v1`);

            // Inject ngrok skip browser warning headers to bypass CORS redirect warnings
            init = init || {};
            if (!init.headers) {
              init.headers = {};
            }
            if (init.headers instanceof Headers) {
              init.headers.set("ngrok-skip-browser-warning", "true");
            } else if (Array.isArray(init.headers)) {
              init.headers.push(["ngrok-skip-browser-warning", "true"]);
            } else {
              init.headers = {
                ...init.headers,
                "ngrok-skip-browser-warning": "true",
              };
            }
          }
          
          return originalFetch(url, init);
        };
      }
    }
  }, []);

  useEffect(() => {
    setMounted(true);

    if (typeof window !== "undefined") {
      const envNgrok = process.env.NEXT_PUBLIC_NGROK_URL || "";
      const storedNgrok = localStorage.getItem("system_ngrok_url");
      if (envNgrok && storedNgrok !== envNgrok) {
        localStorage.setItem("system_ngrok_url", envNgrok);
      }
    }

    // Validate active token & hydrate live permissions from backend /auth/me
    const token = useCRMStore.getState().token;
    if (token) {
      useCRMStore.getState().refreshSessionPermissions();
    }

    fetchAndSyncBranches();

    const syncRole = () => {
      useCRMStore.getState().syncCurrentUserRole();
    };

    syncRole();

    if (typeof window !== "undefined") {
      window.addEventListener("system_users_updated", syncRole);
      window.addEventListener("user_permissions_updated", syncRole);
      window.addEventListener("crm_user_role_changed", syncRole);
      window.addEventListener("storage", syncRole);
      window.addEventListener("focus", syncRole);
    }

    return () => {
      if (typeof window !== "undefined") {
        window.removeEventListener("system_users_updated", syncRole);
        window.removeEventListener("user_permissions_updated", syncRole);
        window.removeEventListener("crm_user_role_changed", syncRole);
        window.removeEventListener("storage", syncRole);
        window.removeEventListener("focus", syncRole);
      }
    };
  }, [fetchAndSyncBranches]);

  const [currentView, setCurrentView] = useState<string>(() => getViewFromUrl());
  const wasLoggedOutRef = React.useRef(!isAuthenticated);
  const skipNextUrlSyncRef = React.useRef(false);

  const managesOwnLayout =
    activePanel === "BRANCH_ADMIN" ||
    activePanel === "TELECALLER" ||
    activePanel === "COUNSELOR" ||
    activePanel === "CUSTOM" ||
    activePanel === "LEAD_ENTRY" ||
    (activePanel as string) === "CRAFZIO_ADMIN";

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
          updateUrlPathForView("dashboard");
        }
      } else if (!managesOwnLayout) {
        const initialView = getViewFromUrl();
        setCurrentView(initialView);
        updateUrlPathForView(initialView);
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
  }, [isAuthenticated, managesOwnLayout]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      if (!isAuthenticated) {
        if (window.location.pathname !== "/login") {
          window.history.replaceState({ view: "login" }, "", "/login");
        }
      } else if (!managesOwnLayout && currentView) {
        if (skipNextUrlSyncRef.current) {
          skipNextUrlSyncRef.current = false;
          return;
        }
        localStorage.setItem("system_current_view", currentView);
        updateUrlPathForView(currentView);
      }
    }
  }, [currentView, isAuthenticated, managesOwnLayout]);

  const [selectedBranchId, setSelectedBranchId] = useState("5ef73fc7-4c86-497a-a1db-e0b3574ec6c6");
  const [branchToEdit, setBranchToEdit] = useState<BranchRecord | null>(null);

  const handleSaveBranch = async (savedBranch: any) => {
    const defaultOrgId = "d3b07384-d113-4959-a5d2-fc39f7cf7f86";
    const token = useCRMStore.getState().token;
    const authHeaders: Record<string, string> = {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };

    const payload = {
      organizationId: defaultOrgId,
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

    // Detect edit: has a real ID (UUID or existing stored branch ID)
    const isUuidId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(savedBranch.id || "");
    const isLocalBranchId = (savedBranch.id || "").startsWith("branch-");
    const isEdit = !!(savedBranch.id && !isLocalBranchId);

    let backendId = savedBranch.id;

    try {
      if (isEdit && isUuidId) {
        // PUT to update existing branch in backend
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/branches/${savedBranch.id}`, {
          method: "PUT",
          headers: authHeaders,
          body: JSON.stringify(payload),
        }).catch(() => null);

        if (res && res.ok) {
          const data = await res.json().catch(() => null);
          if (data?.success && data?.data?.id) {
            backendId = data.data.id;
          }
          toast.success(`Branch "${savedBranch.name}" updated successfully!`);
        } else {
          let errorMsg = "Could not connect to the backend server.";
          if (res) {
            try {
              const errData = await res.json();
              errorMsg = Array.isArray(errData.message) ? errData.message.join(", ") : (errData.message || JSON.stringify(errData));
            } catch (e) {
              errorMsg = `Server returned status ${res.status}`;
            }
          }
          console.error("Backend update sync failed:", errorMsg);
          toast.error(`Backend Update Sync Failed: ${errorMsg}`);
          toast.success(`Branch "${savedBranch.name}" updated locally!`);
        }
      } else if (!isEdit) {
        // POST to create new branch in backend
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/branches`, {
          method: "POST",
          headers: authHeaders,
          body: JSON.stringify(payload),
        }).catch(() => null);

        if (res && res.ok) {
          const data = await res.json().catch(() => null);
          if (data?.success && data?.data?.id) {
            backendId = data.data.id;
          }
          toast.success(`Branch "${savedBranch.name}" created successfully!`);
        } else {
          let errorMsg = "Could not connect to the backend server.";
          if (res) {
            try {
              const errData = await res.json();
              errorMsg = Array.isArray(errData.message) ? errData.message.join(", ") : (errData.message || JSON.stringify(errData));
            } catch (e) {
              errorMsg = `Server returned status ${res.status}`;
            }
          }
          console.error("Backend creation sync failed:", errorMsg);
          toast.error(`Backend Sync Failed: ${errorMsg}`);
          toast.success(`Branch "${savedBranch.name}" saved locally!`);
        }
      }
    } catch (err) {
      console.warn("Backend branch save offline:", err);
    }

    if (typeof window !== "undefined") {
      try {
        const storedBranches: BranchRecord[] = JSON.parse(localStorage.getItem("system_branches_list") || "[]");
        const newBranchRecord: BranchRecord = {
          id: backendId || savedBranch.id || `branch-${Date.now()}`,
          code: savedBranch.code || `BR-${Math.floor(100 + Math.random() * 900)}`,
          name: savedBranch.name || "New Branch",
          managerName: savedBranch.managerName || "Branch Admin",
          managerEmail: savedBranch.managerEmail || "",
          managerMobile: savedBranch.managerMobile || "",
          email: savedBranch.email || undefined,
          mobile: savedBranch.mobile || undefined,
          addressLine1: savedBranch.addressLine1 || savedBranch.city || "Branch Address",
          addressLine2: savedBranch.addressLine2 || "",
          city: savedBranch.city || "City",
          district: savedBranch.district || savedBranch.city || "District",
          state: savedBranch.state || "Karnataka",
          pincode: savedBranch.pincode || "560001",
          country: savedBranch.country || "India",
          website: savedBranch.website || "",
          googleMapUrl: savedBranch.googleMapUrl || "",
          alternateMobile: savedBranch.alternateMobile || "",
          type: savedBranch.type || "Main",
          status: savedBranch.status || "Active",
          totalUsers: savedBranch.totalUsers || 0,
          activeStudents: savedBranch.activeStudents || 0,
          activeLeads: savedBranch.activeLeads || 0,
          coursesOffered: savedBranch.coursesOffered || [],
          workingHours: savedBranch.workingHours || "09:00 AM - 05:00 PM",
          weeklyHolidays: savedBranch.weeklyHolidays || ["Sunday"]
        };

        const existingIdx = storedBranches.findIndex(
          (b) => b.id === savedBranch.id || b.id === backendId || (b.code && b.code === newBranchRecord.code)
        );
        if (existingIdx >= 0) {
          storedBranches[existingIdx] = { ...storedBranches[existingIdx], ...newBranchRecord };
        } else {
          storedBranches.unshift(newBranchRecord);
        }
        localStorage.setItem("system_branches_list", JSON.stringify(storedBranches));

        // Clear any deletion markers
        try {
          const deletedSet = new Set(JSON.parse(localStorage.getItem("crm_deleted_branches_set") || "[]"));
          deletedSet.delete(newBranchRecord.id);
          if (backendId) deletedSet.delete(backendId);
          if (savedBranch.id) deletedSet.delete(savedBranch.id);
          localStorage.setItem("crm_deleted_branches_set", JSON.stringify(Array.from(deletedSet)));
        } catch (e) {}

        window.dispatchEvent(new Event("branches_updated"));
        window.dispatchEvent(new Event("system_branches_updated"));
      } catch (err) {
        console.error("Local branch storage error:", err);
      }
    }

    fetchAndSyncBranches();
    setBranchToEdit(null);
    setCurrentView("branches");
    return true;
  };

  const handleEditBranchTrigger = (branch: BranchRecord) => {
    setBranchToEdit(branch);
    setCurrentView("branches-edit");
  };

  const handleAddBranchTrigger = () => {
    setBranchToEdit(null);
    setCurrentView("branches-add");
  };

  const [selectedUserId, setSelectedUserId] = useState("usr-1");
  const [userToEdit, setUserToEdit] = useState<UserRecord | null>(null);

  const handleSaveUser = async (savedUser: any) => {
    const result = await saveUserRecord(savedUser, userToEdit);
    if (!result.success) return false;

    setSelectedUserId(result.userRecord.id);
    setUserToEdit(null);
    return true;
  };

  const handleEditUserTrigger = (user: UserRecord) => {
    setUserToEdit(user);
    setCurrentView("users-edit");
  };

  // Render view dispatcher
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
        return (
          <PermissionTemplates
            onViewChange={setCurrentView}
          />
        );

      case "roles-matrix":
        return (
          <UserPermissionMatrix
            onViewChange={setCurrentView}
            userId={selectedUserId}
          />
        );

      case "roles-modules":
        return (
          <ModulePermissions
            onViewChange={setCurrentView}
          />
        );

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
        return (
          <LeadManagementView
            onViewChange={setCurrentView}
          />
        );

      case "admissions":
      case "admissions-all":
      case "admissions-new":
      case "admissions-details":
        return (
          <AdmissionsView
            onViewChange={setCurrentView}
          />
        );

      case "students":
      case "students-all":
      case "students-new":
      case "students-details":
        return (
          <StudentsView
            onViewChange={setCurrentView}
          />
        );

      case "finance":
      case "finance-all":
      case "finance-payments":
      case "finance-details":
        return (
          <FinanceView
            onViewChange={setCurrentView}
          />
        );

      case "followups":
      case "followups-all":
      case "followups-today":
        return (
          <FollowupsView
            onViewChange={setCurrentView}
          />
        );

      case "counseling":
      case "counseling-all":
      case "counseling-sessions":
        return (
          <CounselingView
            onViewChange={setCurrentView}
          />
        );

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
        return <ReportsView initialTab="dashboard" />;
      case "reports-leads":
        return <ReportsView initialTab="leads" />;
      case "reports-followups":
        return <ReportsView initialTab="followups" />;
      case "reports-counseling":
        return <ReportsView initialTab="counseling" />;
      case "reports-admissions":
        return <ReportsView initialTab="admissions" />;
      case "reports-finance":
        return <ReportsView initialTab="finance" />;
      case "reports-students":
        return <ReportsView initialTab="students" />;
      case "reports-performance":
        return <ReportsView initialTab="performance" />;
      case "reports-branches":
        return <ReportsView initialTab="branches" />;
      case "reports-custom":
        return <ReportsView initialTab="custom" />;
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

      case "settings":
      case "organization-settings":
      case "general-settings":
        return <OrganizationSettingsView onViewChange={setCurrentView} />;

      case "notifications":
      case "notification-center":
      case "notifications-center":
        return <NotificationsCenterView onNavigate={setCurrentView} />;

      case "help":
        return (
          <div className="max-w-3xl mx-auto bg-card border border-border rounded-2xl p-6 sm:p-8 shadow-sm space-y-5">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center border border-blue-100">
                <HelpCircle className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-foreground">Help & Support</h2>
                <p className="text-xs text-muted-foreground">Need assistance or additional module permissions? Reach out to your Administrator.</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="rounded-xl border border-border p-4 bg-muted/30 space-y-1">
                <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                  <Mail className="h-4 w-4 text-indigo-600" />
                  <span>Support Email</span>
                </div>
                <p className="text-xs text-muted-foreground">support@vtechcrm.com</p>
              </div>
              <div className="rounded-xl border border-border p-4 bg-muted/30 space-y-1">
                <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                  <Phone className="h-4 w-4 text-emerald-600" />
                  <span>Administrator Desk</span>
                </div>
                <p className="text-xs text-muted-foreground">Contact your Branch Manager for role updates.</p>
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

  // Fallback Placeholder View for modules implemented in later phases
  const renderPlaceholderView = (viewId: string) => {
    const title = viewId
      .split("-")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");

    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] bg-card border border-border rounded-2xl p-8 text-center space-y-4 shadow-sm">
        <div className="h-16 w-16 bg-blue-500/10 text-blue-500 rounded-full flex items-center justify-center border border-blue-500/15">
          <Settings className="h-8 w-8 animate-pulse" />
        </div>
        <div className="space-y-1 max-w-md">
          <h2 className="text-xl font-bold text-foreground">{title}</h2>
          <p className="text-xs text-muted-foreground leading-normal">
            This module represents a planned component in the Enterprise Education CRM SaaS roadmap. The frontend structure is configured and ready for implementation.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setCurrentView("dashboard")}
            className="rounded-lg bg-primary text-white text-xs px-4 py-2 hover:bg-primary/95 transition-colors font-semibold shadow-sm"
          >
            Return to Dashboard
          </button>
        </div>
      </div>
    );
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

  if (activePanel === "LEAD_ENTRY") {
    return <LeadEntryPanel />;
  }

  if (activePanel === "BRANCH_ADMIN" || activePanel === "TELECALLER" || activePanel === "COUNSELOR" || activePanel === "CUSTOM") {
    return <BranchAdminLayout />;
  }

  return (
    <DashboardLayout currentView={currentView} onViewChange={setCurrentView}>
      {renderCurrentView()}
      <CommandPalette onNavigate={setCurrentView} setSelectedBranchId={setSelectedBranchId} />
    </DashboardLayout>
  );
}
