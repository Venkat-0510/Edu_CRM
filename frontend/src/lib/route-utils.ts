"use client";

import { useCRMStore } from "@/store/use-crm-store";

/**
 * Returns the panel URL prefix based on activePanel or user role.
 * Maps to:
 * - Super Admin: /modules/super-admin
 * - Branch Admin: /modules/admin
 * - Telecaller: /modules/telecaller
 * - Counselor: /modules/counsilor
 * - Crafzio Admin: /modules/crafzio-admin
 * - Lead Entry: /modules/lead-entry
 */
export function getPanelPrefix(panelType?: string): string {
  if (typeof window === "undefined") return "/modules/super-admin";
  
  const user = useCRMStore.getState().user;
  const statePanel = useCRMStore.getState().activePanel;
  const storedPanel = typeof window !== "undefined" ? localStorage.getItem("activePanel") : null;

  const rawRole = (
    user?.permissionTemplate?.name ||
    user?.roleTemplate ||
    user?.designation ||
    user?.role ||
    panelType ||
    statePanel ||
    storedPanel ||
    ""
  ).toString().trim();

  if (!rawRole) return "/modules/admin";

  const lower = rawRole.toLowerCase();
  const desigLower = (user?.designation || "").toString().trim().toLowerCase();
  const roleLower = (user?.role || "").toString().trim().toLowerCase();

  if (
    panelType === "LEAD_ENTRY" ||
    desigLower === "lead_entry_user" ||
    roleLower === "lead_entry_user"
  ) {
    return "/modules/lead-entry";
  }
  if (lower.includes("super admin") || lower.includes("superadmin")) {
    return "/modules/super-admin";
  }
  if (lower.includes("branch admin") || lower.includes("branch manager") || lower === "admin") {
    return "/modules/admin";
  }
  if (lower.includes("telecaller") || lower.includes("telecall")) {
    return "/modules/telecaller";
  }
  if (lower.includes("counselor") || lower.includes("counsilor") || lower.includes("counsel")) {
    return "/modules/counsilor";
  }

  // Dynamic formatting for ANY user role (Accountant -> accountant, Receptionist -> receptionist, Faculty -> faculty, etc.)
  const slug = lower
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

  return `/modules/${slug || "admin"}`;
}

/**
 * Maps internal view keys and panel type to clean browser URL pathnames.
 * E.g. getUrlPathFromView("leads") -> "/modules/super-admin/leads" (or /modules/accountant/leads)
 */
export function getUrlPathFromView(viewKey: string, panelType?: string): string {
  const prefix = getPanelPrefix(panelType);
  if (!viewKey) return `${prefix}/dashboard`;

  const clean = viewKey.toLowerCase().trim();
  let pageSubPath = "";

  switch (clean) {
    case "dashboard":
      pageSubPath = "/dashboard";
      break;
    case "whatsapp":
      pageSubPath = "/whatsapp";
      break;
    case "branches":
      pageSubPath = "/branches";
      break;
    case "branches-add":
      pageSubPath = "/branches/add";
      break;
    case "branches-edit":
      pageSubPath = "/branches/edit";
      break;
    case "branches-details":
      pageSubPath = "/branches/details";
      break;
    case "branches-settings":
    case "branch-settings":
      pageSubPath = "/branches/settings";
      break;
    case "branches-logs":
      pageSubPath = "/branches/logs";
      break;
    case "users":
      pageSubPath = "/users";
      break;
    case "users-add":
      pageSubPath = "/users/add";
      break;
    case "users-edit":
      pageSubPath = "/users/edit";
      break;
    case "users-details":
      pageSubPath = "/users/details";
      break;
    case "profile":
    case "user-profile":
    case "my-profile":
    case "admin-profile":
      pageSubPath = "/profile";
      break;
    case "users-permissions":
      pageSubPath = "/users/permissions";
      break;
    case "users-sessions":
      pageSubPath = "/users/sessions";
      break;
    case "users-logs":
      pageSubPath = "/users/logs";
      break;
    case "roles":
    case "roles-modules":
      pageSubPath = "/roles/modules";
      break;
    case "roles-templates":
      pageSubPath = "/roles/templates";
      break;
    case "roles-matrix":
      pageSubPath = "/roles/matrix";
      break;
    case "roles-logs":
      pageSubPath = "/roles/logs";
      break;
    case "leads":
      pageSubPath = "/leads";
      break;
    case "admissions":
      pageSubPath = "/admissions";
      break;
    case "students":
      pageSubPath = "/students";
      break;
    case "finance":
      pageSubPath = "/finance";
      break;
    case "reports":
      pageSubPath = "/reports";
      break;
    case "counseling":
      pageSubPath = "/counseling";
      break;
    case "followups":
      pageSubPath = "/followups";
      break;
    case "documents":
    case "documents-all":
    case "documents-repository":
      pageSubPath = "/documents";
      break;
    case "masters":
    case "masters-overview":
      pageSubPath = "/masters/overview";
      break;
    case "masters-program-types":
      pageSubPath = "/masters/program-types";
      break;
    case "masters-courses":
      pageSubPath = "/masters/courses";
      break;
    case "masters-specializations":
      pageSubPath = "/masters/specializations";
      break;
    case "masters-departments":
      pageSubPath = "/masters/overview";
      break;
    case "masters-academic-years":
      pageSubPath = "/masters/academic-years";
      break;
    case "masters-academic-batches":
    case "masters-batches":
    case "academic-batches":
      pageSubPath = "/masters/academic-batches";
      break;
    case "masters-fee-structures":
      pageSubPath = "/masters/fee-structures";
      break;
    case "masters-lead-sources":
      pageSubPath = "/masters/lead-sources";
      break;
    case "masters-templates":
      pageSubPath = "/masters/templates";
      break;
    case "masters-holidays":
      pageSubPath = "/masters/holidays";
      break;
    case "communication":
    case "whatsapp":
      pageSubPath = "/whatsapp";
      break;
    case "whatsapp-templates":
      pageSubPath = "/whatsapp/templates";
      break;
    case "integrations":
      pageSubPath = "/integrations";
      break;
    case "api-keys":
      pageSubPath = "/integrations/api-keys";
      break;
    case "lead-sources":
      pageSubPath = "/integrations/lead-sources";
      break;
    case "settings":
    case "organization-settings":
    case "general-settings":
      pageSubPath = "/settings";
      break;
    case "audit":
      pageSubPath = "/audit";
      break;
    case "help":
      pageSubPath = "/help";
      break;
    case "lead-entry":
      pageSubPath = "/form";
      break;
    case "notifications":
    case "notification-center":
      pageSubPath = "/notifications";
      break;
    case "meetings":
    case "google-meet":
      pageSubPath = "/google/meet";
      break;
    case "tasks-calendar":
    case "calendar":
    case "tasks":
      pageSubPath = "/tasks/calendar";
      break;
    default:
      if (clean.includes("-")) {
        const parts = clean.split("-");
        pageSubPath = `/${parts[0]}/${parts.slice(1).join("-")}`;
      } else {
        pageSubPath = `/${clean}`;
      }
  }

  return `${prefix}${pageSubPath}`;
}

/**
 * Derives current view key from browser URL pathname or search params,
 * and syncs activePanel role state if navigating from a panel URL directly.
 */
export function getViewFromUrl(): string {
  if (typeof window === "undefined") return "dashboard";

  const searchParams = new URLSearchParams(window.location.search);
  const queryView = searchParams.get("view");
  if (queryView) return queryView;

  const pathname = window.location.pathname.toLowerCase().replace(/\/$/, "");

  if (pathname === "/login") return "dashboard";

  // Strip panel prefix (/modules/<role-slug>) to extract page route
  const pagePath = pathname
    .replace(/^\/modules\/[^\/]+/, "")
    .replace(/\/$/, "");

  if (pagePath === "" || pagePath === "/" || pagePath === "/dashboard") return "dashboard";
  if (pagePath === "/whatsapp/broadcast") return "whatsapp-broadcast";
  if (pagePath === "/whatsapp/templates") return "whatsapp-templates";
  if (pagePath === "/whatsapp" || pagePath.startsWith("/whatsapp/")) return "whatsapp";
  if (pagePath === "/branches") return "branches";
  if (pagePath === "/branches/add") return "branches-add";
  if (pagePath === "/branches/edit") return "branches-edit";
  if (pagePath === "/branches/details") return "branches-details";
  if (pagePath === "/branches/settings" || pagePath === "/branch-settings" || pagePath === "/branch/settings") return "branch-settings";
  if (pagePath === "/branches/logs") return "branches-logs";
  if (pagePath === "/users") return "users";
  if (pagePath === "/users/add") return "users-add";
  if (pagePath === "/users/edit") return "users-edit";
  if (pagePath === "/users/details") return "users-details";
  if (pagePath === "/profile" || pagePath === "/user/profile" || pagePath === "/my-profile") return "profile";
  if (pagePath === "/users/permissions") return "users-permissions";
  if (pagePath === "/users/sessions") return "users-sessions";
  if (pagePath === "/users/logs") return "users-logs";
  if (pagePath === "/roles" || pagePath === "/roles/modules") return "roles-modules";
  if (pagePath === "/roles/templates") return "roles-templates";
  if (pagePath === "/roles/matrix") return "roles-matrix";
  if (pagePath === "/roles/logs") return "roles-logs";
  if (pagePath === "/leads" || pagePath.startsWith("/leads/")) return "leads";
  if (pagePath === "/admissions" || pagePath.startsWith("/admissions/")) return "admissions";
  if (pagePath === "/students" || pagePath.startsWith("/students/")) return "students";
  if (pagePath === "/finance" || pagePath.startsWith("/finance/")) return "finance";
  if (pagePath === "/reports" || pagePath.startsWith("/reports/")) return "reports";
  if (pagePath === "/counseling" || pagePath.startsWith("/counseling/")) return "counseling";
  if (pagePath === "/followups" || pagePath.startsWith("/followups/")) return "followups";
  if (pagePath === "/documents" || pagePath.startsWith("/documents/")) return "documents";
  if (pagePath === "/masters" || pagePath === "/masters/overview") return "masters-overview";
  if (pagePath === "/masters/program-types") return "masters-program-types";
  if (pagePath === "/masters/courses") return "masters-courses";
  if (pagePath === "/masters/specializations") return "masters-specializations";
  if (pagePath === "/masters/departments") return "masters-overview";
  if (pagePath === "/masters/academic-years") return "masters-academic-years";
  if (pagePath === "/masters/academic-batches" || pagePath === "/masters/batches") return "masters-academic-batches";
  if (pagePath === "/masters/fee-structures") return "masters-fee-structures";
  if (pagePath === "/masters/lead-sources") return "masters-lead-sources";
  if (pagePath === "/masters/templates") return "masters-templates";
  if (pagePath === "/masters/holidays") return "masters-holidays";
  if (pagePath.startsWith("/communication")) return "whatsapp";
  if (pagePath === "/whatsapp/templates") return "whatsapp-templates";
  if (pagePath === "/whatsapp" || pagePath.startsWith("/whatsapp/")) return "whatsapp";
  if (pagePath === "/integrations") return "integrations";
  if (pagePath === "/integrations/api-keys") return "api-keys";
  if (pagePath === "/integrations/lead-sources") return "lead-sources";
  if (pagePath === "/settings" || pagePath === "/settings/organization") return "organization-settings";
  if (pagePath === "/audit") return "audit";
  if (pagePath === "/help") return "help";
  if (pagePath === "/notifications") return "notifications";
  if (pagePath === "/google/meet" || pagePath === "/meetings" || pagePath === "/google-meet") return "meetings";
  if (pagePath === "/tasks/calendar" || pagePath === "/tasks-calendar" || pagePath === "/calendar" || pagePath === "/tasks") return "tasks-calendar";
  if (pagePath === "/lead-entry" || pagePath.startsWith("/lead-entry")) return "lead-entry";

  const rawPath = pagePath.replace(/^\//, "").replace(/\//g, "-");
  return rawPath || "dashboard";
}

/**
 * Updates browser address bar URL path using window.history.pushState
 * without triggering full page reload.
 */
export function updateUrlPathForView(viewKey: string, panelType?: string) {
  if (typeof window === "undefined" || !viewKey) return;

  if (!useCRMStore.getState().isAuthenticated) {
    if (window.location.pathname !== "/login") {
      window.history.pushState({ view: "login" }, "", "/login");
    }
    return;
  }

  const targetPath = getUrlPathFromView(viewKey, panelType);
  if (window.location.pathname !== targetPath) {
    window.history.pushState({ view: viewKey }, "", targetPath);
  }
}
