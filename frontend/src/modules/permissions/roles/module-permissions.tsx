"use client";

import React, { useState, useMemo, useEffect, useCallback, useRef } from "react";
import {
  Shield,
  Search,
  Plus,
  Edit,
  Trash2,
  LayoutDashboard,
  Target,
  MessageSquare,
  User,
  Calendar,
  GraduationCap,
  UsersRound,
  CreditCard,
  ClipboardList,
  X,
  Loader2,
  Key,
  Users,
  CheckCircle2,
  ShieldCheck,
  ArrowRight
} from "lucide-react";
import { cn } from "@/lib/utils";
import { apiFetch } from "@/lib/api-client";
import {
  fetchRolesEndpointItems,
  getCachedRolesData,
  invalidateRolesCache,
} from "@/lib/roles-cache";
import { useCRMStore } from "@/store/use-crm-store";
import { hasActionPermission } from "@/lib/use-permissions";
import { toast } from "sonner";
import { trackSystemActivity } from "@/lib/activity-tracker";

interface PermissionItem {
  id: string;
  name: string;
  actionKey: string;
  description: string;
  isDefault: "Yes" | "No";
  status: "Active" | "Inactive";
}

export interface RoleUsageDetail {
  id: string;
  name: string;
  color: string;
  description: string;
  status: "Active" | "Inactive";
  usersAssigned: number;
  enabledPermissions: string[];
  isSystemRole?: boolean;
}

interface SystemModule {
  id: string;
  name: string;
  subText: string;
  isSystem: boolean;
  createdOn: string;
  updatedOn: string;
  status: "Active" | "Inactive";
  permissions: PermissionItem[];
  roleUsage: number;
  usedByRoles?: string[];
  roleUsageDetails?: RoleUsageDetail[];
}

// Module icons mapper
const MODULE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  "Dashboard": LayoutDashboard,
  "WhatsApp": MessageSquare,
  "User Management": User,
  "Lead Management": Target,
  "Leads": Target,
  "Admissions": GraduationCap,
  "Students": UsersRound,
  "Finance": CreditCard,
  "Reports & Analytics": ClipboardList,
  "Reports": ClipboardList,
  "Masters": GraduationCap,
  "Academic Masters": GraduationCap,
  "Follow-ups": MessageSquare,
  "Counseling": User,
  "Documents": ClipboardList,
  "Tasks & Calendar": Calendar,
  "Meetings": Calendar,
  "Roles & Permissions": Shield,
  "Branch Settings": Shield,
};

const DEFAULT_ALL_16_MODULES: SystemModule[] = [
  {
    id: "mod-dashboard",
    name: "Dashboard",
    subText: "Dashboard access and overview permissions",
    isSystem: true,
    createdOn: "15 May 2024",
    updatedOn: "20 May 2024",
    status: "Active",
    roleUsage: 5,
    usedByRoles: ["Super Admin", "Branch Admin", "Counselor", "Telecaller", "accountantt"],
    permissions: [
      { id: "p-d1", name: "View Dashboard", actionKey: "dashboard.view", description: "View overview dashboard & charts", isDefault: "Yes", status: "Active" },
      { id: "p-d2", name: "Export Dashboard", actionKey: "dashboard.export", description: "Export KPI summary reports", isDefault: "Yes", status: "Active" }
    ]
  },
  {
    id: "mod-whatsapp",
    name: "WhatsApp",
    subText: "Official WhatsApp messaging, templates & contacts",
    isSystem: true,
    createdOn: "15 May 2024",
    updatedOn: "20 May 2024",
    status: "Active",
    roleUsage: 4,
    usedByRoles: ["Super Admin", "Branch Admin", "Counselor", "Telecaller"],
    permissions: [
      { id: "p-wa1", name: "View WhatsApp", actionKey: "whatsapp.view", description: "View WhatsApp integration overview", isDefault: "Yes", status: "Active" },
      { id: "p-wa2", name: "Send Message", actionKey: "whatsapp.send_message", description: "Send standard WhatsApp chat messages", isDefault: "Yes", status: "Active" },
      { id: "p-wa3", name: "Send Template Message", actionKey: "whatsapp.send_template_message", description: "Send pre-approved Meta WhatsApp templates", isDefault: "Yes", status: "Active" },
      { id: "p-wa4", name: "View Conversations", actionKey: "whatsapp.view_conversations", description: "Access active student and lead chat threads", isDefault: "Yes", status: "Active" },
      { id: "p-wa5", name: "View Conversation History", actionKey: "whatsapp.view_conversation_history", description: "Access archived conversation history", isDefault: "Yes", status: "Active" },
      { id: "p-wa6", name: "Create Template", actionKey: "whatsapp.create_template", description: "Submit new Meta WhatsApp message template", isDefault: "No", status: "Active" },
      { id: "p-wa7", name: "Edit Template", actionKey: "whatsapp.edit_template", description: "Modify draft WhatsApp message templates", isDefault: "No", status: "Active" },
      { id: "p-wa8", name: "Delete Template", actionKey: "whatsapp.delete_template", description: "Remove WhatsApp message template", isDefault: "No", status: "Active" },
      { id: "p-wa9", name: "Manage Contacts", actionKey: "whatsapp.manage_contacts", description: "Manage WhatsApp contact directory", isDefault: "Yes", status: "Active" },
      { id: "p-wa10", name: "Import Contacts", actionKey: "whatsapp.import_contacts", description: "Import contacts for WhatsApp broadcasts", isDefault: "No", status: "Active" },
      { id: "p-wa11", name: "Export Contacts", actionKey: "whatsapp.export_contacts", description: "Export WhatsApp contact lists", isDefault: "No", status: "Active" },
      { id: "p-wa12", name: "Manage WhatsApp Settings", actionKey: "whatsapp.manage_settings", description: "Configure WhatsApp Business API & Webhook settings", isDefault: "No", status: "Active" }
    ]
  },
  {
    id: "mod-users",
    name: "User Management",
    subText: "Staff accounts, password resets & access rights control",
    isSystem: true,
    createdOn: "15 May 2024",
    updatedOn: "20 May 2024",
    status: "Active",
    roleUsage: 2,
    usedByRoles: ["Super Admin", "Branch Admin"],
    permissions: [
      { id: "p-u1", name: "View Users", actionKey: "users.view", description: "Access staff and system user directory", isDefault: "Yes", status: "Active" },
      { id: "p-u2", name: "Create Users", actionKey: "users.create", description: "Add new staff user accounts", isDefault: "Yes", status: "Active" },
      { id: "p-u3", name: "Edit Users", actionKey: "users.edit", description: "Update user profiles and roles", isDefault: "Yes", status: "Active" },
      { id: "p-u4", name: "Activate Users", actionKey: "users.activate", description: "Activate user access", isDefault: "Yes", status: "Active" },
      { id: "p-u5", name: "Deactivate Users", actionKey: "users.deactivate", description: "Deactivate staff account access", isDefault: "No", status: "Active" },
      { id: "p-u6", name: "Reset Password", actionKey: "users.reset_password", description: "Trigger user password reset", isDefault: "Yes", status: "Active" }
    ]
  },
  {
    id: "mod-leads",
    name: "Lead Management",
    subText: "Lead capture, assignment, timeline tracking & bulk entry",
    isSystem: true,
    createdOn: "15 May 2024",
    updatedOn: "20 May 2024",
    status: "Active",
    roleUsage: 4,
    usedByRoles: ["Super Admin", "Branch Admin", "Counselor", "Telecaller"],
    permissions: [
      { id: "p-l1", name: "View Leads", actionKey: "leads.view", description: "Access lead lists and profiles", isDefault: "Yes", status: "Active" },
      { id: "p-l2", name: "Create Lead", actionKey: "leads.create", description: "Create individual lead records", isDefault: "Yes", status: "Active" },
      { id: "p-l3", name: "Edit Lead", actionKey: "leads.edit", description: "Modify lead details and status", isDefault: "Yes", status: "Active" },
      { id: "p-l4", name: "Delete Lead", actionKey: "leads.delete", description: "Permanently remove lead records", isDefault: "No", status: "Active" },
      { id: "p-l5", name: "Assign Lead", actionKey: "leads.assign", description: "Assign leads to counselors or telecallers", isDefault: "Yes", status: "Active" },
      { id: "p-l6", name: "Transfer Lead", actionKey: "leads.transfer", description: "Transfer lead ownership across staff or branches", isDefault: "Yes", status: "Active" },
      { id: "p-l7", name: "Import Leads", actionKey: "leads.import", description: "Bulk import leads from CSV/Excel", isDefault: "No", status: "Active" },
      { id: "p-l8", name: "Export Leads", actionKey: "leads.export", description: "Export lead directory records", isDefault: "No", status: "Active" },
      { id: "p-l9", name: "Merge Duplicates", actionKey: "leads.merge_duplicates", description: "Detect and merge duplicate lead profiles", isDefault: "No", status: "Active" },
      { id: "p-l10", name: "View Lead Timeline", actionKey: "leads.view_timeline", description: "View audit activity timeline for leads", isDefault: "Yes", status: "Active" },
      { id: "p-l11", name: "Add Single Lead", actionKey: "leads.add_single", description: "Quick entry for a single lead", isDefault: "Yes", status: "Active" },
      { id: "p-l12", name: "Bulk Add Leads", actionKey: "leads.bulk_add", description: "Batch entry for multiple leads", isDefault: "Yes", status: "Active" }
    ]
  },
  {
    id: "mod-admissions",
    name: "Admissions",
    subText: "Student application, approvals and enrollment portal",
    isSystem: true,
    createdOn: "15 May 2024",
    updatedOn: "20 May 2024",
    status: "Active",
    roleUsage: 3,
    usedByRoles: ["Super Admin", "Branch Admin", "Counselor"],
    permissions: [
      { id: "p-a1", name: "View Admissions", actionKey: "admissions.view", description: "Access student admission applications", isDefault: "Yes", status: "Active" },
      { id: "p-a2", name: "Create Admission", actionKey: "admissions.create", description: "Submit new student admission", isDefault: "Yes", status: "Active" },
      { id: "p-a3", name: "Edit Admission", actionKey: "admissions.edit", description: "Update application details", isDefault: "Yes", status: "Active" },
      { id: "p-a4", name: "Approve Admission", actionKey: "admissions.approve", description: "Formally approve student admission", isDefault: "Yes", status: "Active" },
      { id: "p-a5", name: "Cancel Admission", actionKey: "admissions.cancel", description: "Cancel or reject admission application", isDefault: "No", status: "Active" },
      { id: "p-a6", name: "Print Admission Form", actionKey: "admissions.print_form", description: "Print filled application form PDF", isDefault: "Yes", status: "Active" },
      { id: "p-a7", name: "Generate Admission Number", actionKey: "admissions.generate_number", description: "Auto-generate official student admission number", isDefault: "Yes", status: "Active" }
    ]
  },
  {
    id: "mod-students",
    name: "Students",
    subText: "Enrolled student directory, ID cards and history",
    isSystem: true,
    createdOn: "15 May 2024",
    updatedOn: "20 May 2024",
    status: "Active",
    roleUsage: 4,
    usedByRoles: ["Super Admin", "Branch Admin", "Counselor", "accountantt"],
    permissions: [
      { id: "p-s1", name: "View Students", actionKey: "students.view", description: "Browse enrolled student directory", isDefault: "Yes", status: "Active" },
      { id: "p-s2", name: "Edit Student", actionKey: "students.edit", description: "Update student academic and personal profiles", isDefault: "Yes", status: "Active" },
      { id: "p-s3", name: "Print ID Card", actionKey: "students.print_id_card", description: "Generate and print official student ID card", isDefault: "Yes", status: "Active" },
      { id: "p-s4", name: "View Student History", actionKey: "students.view_history", description: "View full academic and payment history", isDefault: "Yes", status: "Active" }
    ]
  },
  {
    id: "mod-finance",
    name: "Finance",
    subText: "Fee payments, ledger, refunds & transaction records",
    isSystem: true,
    createdOn: "15 May 2024",
    updatedOn: "20 May 2024",
    status: "Active",
    roleUsage: 3,
    usedByRoles: ["Super Admin", "Branch Admin", "accountantt"],
    permissions: [
      { id: "p-f1", name: "View Payments", actionKey: "finance.view", description: "View fee payments and ledger transactions", isDefault: "Yes", status: "Active" },
      { id: "p-f2", name: "Collect Fee", actionKey: "finance.collect_fee", description: "Collect student fee payment", isDefault: "Yes", status: "Active" },
      { id: "p-f3", name: "Edit Payment", actionKey: "finance.edit_payment", description: "Modify transaction details or discount notes", isDefault: "Yes", status: "Active" },
      { id: "p-f4", name: "Refund", actionKey: "finance.refund", description: "Process fee refund or credit note", isDefault: "No", status: "Active" },
      { id: "p-f5", name: "Print Receipt", actionKey: "finance.print_receipt", description: "Generate and print fee payment receipt", isDefault: "Yes", status: "Active" },
      { id: "p-f6", name: "Export Reports", actionKey: "finance.export_reports", description: "Export financial statement reports", isDefault: "No", status: "Active" }
    ]
  },
  {
    id: "mod-reports",
    name: "Reports & Analytics",
    subText: "Performance analytics, exports and PDF summary reports",
    isSystem: true,
    createdOn: "15 May 2024",
    updatedOn: "20 May 2024",
    status: "Active",
    roleUsage: 3,
    usedByRoles: ["Super Admin", "Branch Admin", "accountantt"],
    permissions: [
      { id: "p-r1", name: "View Reports", actionKey: "reports.view", description: "Access executive reports dashboard", isDefault: "Yes", status: "Active" },
      { id: "p-r2", name: "Export Excel", actionKey: "reports.export_excel", description: "Export analytical data in Excel workbook format", isDefault: "Yes", status: "Active" },
      { id: "p-r3", name: "Export PDF", actionKey: "reports.export_pdf", description: "Export analytical reports in PDF document format", isDefault: "Yes", status: "Active" },
      { id: "p-r4", name: "Print Reports", actionKey: "reports.print_reports", description: "Print summary reports", isDefault: "Yes", status: "Active" }
    ]
  },
  {
    id: "mod-masters",
    name: "Masters",
    subText: "Courses, batches, fee structures, lead sources & org setup",
    isSystem: true,
    createdOn: "15 May 2024",
    updatedOn: "20 May 2024",
    status: "Active",
    roleUsage: 2,
    usedByRoles: ["Super Admin", "Branch Admin"],
    permissions: [
      { id: "p-m1", name: "View Masters", actionKey: "masters.view", description: "View master data tables (Courses, Batches, Fee Structures, Lead Sources, etc.)", isDefault: "Yes", status: "Active" },
      { id: "p-m2", name: "Create Master Data", actionKey: "masters.create", description: "Create new master records", isDefault: "Yes", status: "Active" },
      { id: "p-m3", name: "Edit Master Data", actionKey: "masters.edit", description: "Update existing master configurations", isDefault: "Yes", status: "Active" },
      { id: "p-m4", name: "Delete Master Data", actionKey: "masters.delete", description: "Delete master data records", isDefault: "No", status: "Active" },
      { id: "p-m5", name: "Activate Master Data", actionKey: "masters.activate", description: "Activate master record status", isDefault: "Yes", status: "Active" },
      { id: "p-m6", name: "Deactivate Master Data", actionKey: "masters.deactivate", description: "Deactivate master record status", isDefault: "No", status: "Active" }
    ]
  },
  {
    id: "mod-followups",
    name: "Follow-ups",
    subText: "Follow-up management and log tracking",
    isSystem: true,
    createdOn: "15 May 2024",
    updatedOn: "20 May 2024",
    status: "Active",
    roleUsage: 4,
    usedByRoles: ["Super Admin", "Branch Admin", "Counselor", "Telecaller"],
    permissions: [
      { id: "p9", name: "View Follow-ups", actionKey: "view", description: "View scheduled call list", isDefault: "Yes", status: "Active" },
      { id: "p10", name: "Schedule Call", actionKey: "create", description: "Add new follow-up reminder", isDefault: "Yes", status: "Active" },
      { id: "p11", name: "Log Outcome", actionKey: "edit", description: "Update follow-up call result", isDefault: "Yes", status: "Active" },
      { id: "p12", name: "Delete Scheduled", actionKey: "delete", description: "Remove follow-up schedule", isDefault: "No", status: "Active" }
    ]
  },
  {
    id: "mod-counseling",
    name: "Counseling",
    subText: "Counseling & sessions schedule controls",
    isSystem: true,
    createdOn: "15 May 2024",
    updatedOn: "20 May 2024",
    status: "Active",
    roleUsage: 3,
    usedByRoles: ["Super Admin", "Branch Admin", "Counselor"],
    permissions: [
      { id: "p13", name: "View Sessions", actionKey: "view", description: "View counseling appointments", isDefault: "Yes", status: "Active" },
      { id: "p14", name: "Schedule Counseling", actionKey: "create", description: "Book new counseling session", isDefault: "Yes", status: "Active" },
      { id: "p15", name: "Update Notes", actionKey: "edit", description: "Add session feedback notes", isDefault: "Yes", status: "Active" },
      { id: "p16", name: "Assign Counselor", actionKey: "assign", description: "Assign student to counselor", isDefault: "Yes", status: "Active" }
    ]
  },
  {
    id: "mod-documents",
    name: "Documents",
    subText: "Uploaded student certificates & files",
    isSystem: true,
    createdOn: "15 May 2024",
    updatedOn: "20 May 2024",
    status: "Active",
    roleUsage: 4,
    usedByRoles: ["Super Admin", "Branch Admin", "Counselor", "accountantt"],
    permissions: [
      { id: "p35", name: "View Files", actionKey: "view", description: "View uploaded documents", isDefault: "Yes", status: "Active" },
      { id: "p36", name: "Upload Document", actionKey: "create", description: "Attach certificates & files", isDefault: "Yes", status: "Active" },
      { id: "p37", name: "Delete Document", actionKey: "delete", description: "Delete uploaded file", isDefault: "No", status: "Active" },
      { id: "p38", name: "Download Archive", actionKey: "export", description: "Download document zip", isDefault: "No", status: "Active" }
    ]
  },
  {
    id: "mod-tasks",
    name: "Tasks & Calendar",
    subText: "Staff schedule, reminders & task tracking",
    isSystem: true,
    createdOn: "15 May 2024",
    updatedOn: "20 May 2024",
    status: "Active",
    roleUsage: 4,
    usedByRoles: ["Super Admin", "Branch Admin", "Counselor", "Telecaller"],
    permissions: [
      { id: "p43", name: "View Calendar", actionKey: "view", description: "Access staff calendar", isDefault: "Yes", status: "Active" },
      { id: "p44", name: "Create Task", actionKey: "create", description: "Assign new reminder/task", isDefault: "Yes", status: "Active" },
      { id: "p45", name: "Update Task", actionKey: "edit", description: "Change task status", isDefault: "Yes", status: "Active" },
      { id: "p46", name: "Delete Task", actionKey: "delete", description: "Remove completed task", isDefault: "No", status: "Active" }
    ]
  },
  {
    id: "mod-meetings",
    name: "Meetings",
    subText: "Campus visits and demo schedules",
    isSystem: true,
    createdOn: "15 May 2024",
    updatedOn: "20 May 2024",
    status: "Active",
    roleUsage: 3,
    usedByRoles: ["Super Admin", "Branch Admin", "Counselor"],
    permissions: [
      { id: "p17", name: "View Meetings", actionKey: "view", description: "View campus visit schedules", isDefault: "Yes", status: "Active" },
      { id: "p18", name: "Book Visit", actionKey: "create", description: "Schedule campus visit", isDefault: "Yes", status: "Active" },
      { id: "p19", name: "Reschedule", actionKey: "edit", description: "Modify meeting time & venue", isDefault: "Yes", status: "Active" },
      { id: "p20", name: "Cancel Meeting", actionKey: "delete", description: "Delete meeting booking", isDefault: "No", status: "Active" }
    ]
  },
  {
    id: "mod-roles",
    name: "Roles & Permissions",
    subText: "Permission template matrix & access configuration",
    isSystem: true,
    createdOn: "15 May 2024",
    updatedOn: "20 May 2024",
    status: "Active",
    roleUsage: 2,
    usedByRoles: ["Super Admin", "Branch Admin"],
    permissions: [
      { id: "p55", name: "View Matrix", actionKey: "view", description: "View role permission matrix", isDefault: "Yes", status: "Active" },
      { id: "p56", name: "Create Template", actionKey: "create", description: "Create custom permission template", isDefault: "Yes", status: "Active" },
      { id: "p57", name: "Edit Matrix", actionKey: "edit", description: "Modify permission checkboxes", isDefault: "Yes", status: "Active" },
      { id: "p58", name: "Delete Template", actionKey: "delete", description: "Delete permission template", isDefault: "No", status: "Active" },
      { id: "p59", name: "Approve Override", actionKey: "approve", description: "Approve custom permission override", isDefault: "Yes", status: "Active" }
    ]
  },
  {
    id: "mod-settings",
    name: "Branch Settings",
    subText: "Branch profile & system configuration parameters",
    isSystem: true,
    createdOn: "15 May 2024",
    updatedOn: "20 May 2024",
    status: "Active",
    roleUsage: 2,
    usedByRoles: ["Super Admin", "Branch Admin"],
    permissions: [
      { id: "p65", name: "View Branch Info", actionKey: "view", description: "View branch settings", isDefault: "Yes", status: "Active" },
      { id: "p66", name: "Edit Branch Configuration", actionKey: "edit", description: "Modify branch details", isDefault: "Yes", status: "Active" }
    ]
  }
];

const API_BASE_URL = `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}`;

const formatApiDate = (dateStr?: string) => {
  if (!dateStr) return "15 May 2024";
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
};

const formatErrorMessage = (msg: any): string => {
  if (!msg) return "An unexpected error occurred.";
  if (Array.isArray(msg)) return msg.join(". ");
  return String(msg);
};

const mapBackendModuleToFrontend = (m: any): SystemModule => {
  const defaultMod = DEFAULT_ALL_16_MODULES.find(
    (d) => d.id === m.id || d.name.toLowerCase() === (m.name || "").toLowerCase()
  );
  return {
    id: m.id,
    name: m.name,
    subText: m.subText || defaultMod?.subText || `${m.name} access and operational parameters`,
    isSystem: m.isSystem ?? defaultMod?.isSystem ?? false,
    createdOn: formatApiDate(m.createdAt),
    updatedOn: formatApiDate(m.updatedAt),
    status: m.status === "ACTIVE" ? "Active" : "Inactive",
    roleUsage: m.roleUsage || defaultMod?.roleUsage || 0,
    usedByRoles:
      Array.isArray(m.usedByRoles) && m.usedByRoles.length > 0
        ? m.usedByRoles
        : defaultMod?.usedByRoles || [],
    permissions: (m.permissions && m.permissions.length > 0
      ? m.permissions
      : defaultMod?.permissions || []
    ).map((p: any) => ({
      id: p.id,
      name: p.name,
      actionKey: p.actionKey,
      description: p.description || "",
      isDefault: p.isDefault ? "Yes" : "No",
      status: p.status === "ACTIVE" ? "Active" : "Inactive",
    })),
  };
};

const buildSuggestedActionKey = (moduleName: string, permName: string) => {
  const modSlug = (moduleName || "module").toLowerCase().replace(/[^a-z0-9]+/g, "");
  const actSlug = (permName || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return actSlug ? `${modSlug}.${actSlug}` : `${modSlug}.`;
};

const DEFAULT_SYSTEM_ROLES_META: Record<string, { color: string; description: string; isSystemRole: boolean }> = {
  "Super Admin": { color: "#635BDB", description: "Full enterprise administrative access across all modules, campuses, and settings", isSystemRole: true },
  "Branch Admin": { color: "#3B82F6", description: "Branch operations manager controlling campus admissions, staff, and records", isSystemRole: true },
  "Counselor": { color: "#10B981", description: "Student counselor managing admissions, counseling sessions, and student follow-ups", isSystemRole: true },
  "Telecaller": { color: "#F59E0B", description: "Lead caller driving outreach, follow-ups, and prospective candidate inquiries", isSystemRole: true },
  "accountantt": { color: "#8B5CF6", description: "Financial accountant handling payments, receipts, fee ledgers, and transactions", isSystemRole: false },
};

function reconcileModulesWithRoleData(modulesList: SystemModule[]): SystemModule[] {
  let localTemplates: any[] = [];
  let localUsers: any[] = [];
  if (typeof window !== "undefined") {
    try {
      localTemplates = JSON.parse(localStorage.getItem("system_permission_templates") || "[]");
    } catch {}
    try {
      localUsers = JSON.parse(localStorage.getItem("system_created_users") || "[]");
    } catch {}
  }

  const cachedTpls = getCachedRolesData<{ ok: boolean; items: Record<string, unknown>[] }>("permission-templates");
  const apiTpls = cachedTpls?.ok && Array.isArray(cachedTpls.items) ? cachedTpls.items : [];
  
  const cachedUsers = getCachedRolesData<{ ok: boolean; items: Record<string, unknown>[] }>("users");
  const apiUsers = cachedUsers?.ok && Array.isArray(cachedUsers.items) ? cachedUsers.items : [];

  const templateMap = new Map<string, any>();

  // Add default core templates
  templateMap.set("super admin", {
    id: "tpl-super-admin",
    name: "Super Admin",
    description: "Full enterprise administrative access across all modules, campuses, and settings",
    color: "#635BDB",
    isSystemRole: true,
    status: "Active",
    modules: [],
  });
  templateMap.set("branch admin", {
    id: "tpl-branch-admin",
    name: "Branch Admin",
    description: "Branch operations manager controlling campus admissions, staff, and records",
    color: "#3B82F6",
    isSystemRole: true,
    status: "Active",
    modules: [
      { module: "Dashboard", permissions: { view: true, export: true } },
      { module: "Leads", permissions: { view: true, create: true, edit: true, delete: true, assign: true, export: true } },
      { module: "Follow-ups", permissions: { view: true, create: true, edit: true, delete: true } },
      { module: "Counseling", permissions: { view: true, create: true, edit: true, assign: true } },
      { module: "Admissions", permissions: { view: true, create: true, edit: true, approve: true } },
      { module: "Students", permissions: { view: true, edit: true, print: true } },
      { module: "Finance", permissions: { view: true, collect_fee: true } },
      { module: "Reports & Analytics", permissions: { view: true, export_pdf: true } },
      { module: "WhatsApp", permissions: { view: true, send_message: true, view_conversations: true } },
      { module: "User Management", permissions: { view: true, create: true, edit: true } },
      { module: "Branch Settings", permissions: { view: true, edit: true } },
      { module: "Tasks & Calendar", permissions: { view: true, create: true, edit: true } },
      { module: "Meetings", permissions: { view: true, create: true } },
      { module: "Documents", permissions: { view: true, create: true } },
      { module: "Masters", permissions: { view: true, edit: true } },
      { module: "Roles & Permissions", permissions: { view: true } },
    ],
  });
  templateMap.set("counselor", {
    id: "tpl-counselor",
    name: "Counselor",
    description: "Student counselor managing admissions, counseling sessions, and student follow-ups",
    color: "#10B981",
    isSystemRole: true,
    status: "Active",
    modules: [
      { module: "Dashboard", permissions: { view: true } },
      { module: "Leads", permissions: { view: true, create: true, edit: true, assign: true } },
      { module: "Follow-ups", permissions: { view: true, create: true, edit: true } },
      { module: "Counseling", permissions: { view: true, create: true, edit: true } },
      { module: "Admissions", permissions: { view: true, create: true } },
      { module: "Students", permissions: { view: true } },
      { module: "WhatsApp", permissions: { view: true, send_message: true } },
      { module: "Tasks & Calendar", permissions: { view: true, create: true } },
      { module: "Meetings", permissions: { view: true, create: true } },
      { module: "Documents", permissions: { view: true, create: true } },
    ],
  });
  templateMap.set("telecaller", {
    id: "tpl-telecaller",
    name: "Telecaller",
    description: "Lead caller driving outreach, follow-ups, and prospective candidate inquiries",
    color: "#F59E0B",
    isSystemRole: true,
    status: "Active",
    modules: [
      { module: "Dashboard", permissions: { view: true } },
      { module: "Leads", permissions: { view: true, edit: true } },
      { module: "Follow-ups", permissions: { view: true, create: true, edit: true } },
      { module: "WhatsApp", permissions: { view: true, send_message: true } },
      { module: "Tasks & Calendar", permissions: { view: true, create: true } },
    ],
  });
  templateMap.set("accountantt", {
    id: "tpl-accountant",
    name: "accountantt",
    description: "Financial accountant handling payments, receipts, fee ledgers, and transactions",
    color: "#8B5CF6",
    isSystemRole: false,
    status: "Active",
    modules: [
      { module: "Dashboard", permissions: { view: true, export: true } },
      { module: "Finance", permissions: { view: true, collect_fee: true, edit_payment: true, print_receipt: true } },
      { module: "Students", permissions: { view: true } },
      { module: "Reports & Analytics", permissions: { view: true, export_pdf: true, export_excel: true } },
      { module: "Documents", permissions: { view: true } },
    ],
  });

  // Merge any API and local templates
  [...apiTpls, ...localTemplates].forEach((t: any) => {
    if (t?.name) {
      const key = t.name.trim().toLowerCase();
      templateMap.set(key, {
        id: t.id || `tpl-${key}`,
        name: t.name,
        description: t.description || "",
        color: t.color || "#635BDB",
        isSystemRole: Boolean(t.isSystem ?? (key.includes("admin") || key.includes("counselor") || key.includes("telecaller"))),
        status: t.status === "INACTIVE" ? "Inactive" : "Active",
        modules: Array.isArray(t.modules) ? t.modules : [],
      });
    }
  });

  const allUsers = [...apiUsers, ...localUsers];
  const countUsersByRole = (roleName: string, tplId: string) => {
    const roleLower = roleName.trim().toLowerCase();
    const matches = allUsers.filter((u: any) => {
      if (u.permissionTemplateId && u.permissionTemplateId === tplId) return true;
      const uRole = (u.permissionTemplate?.name || u.roleTemplate || u.designation || u.role || "").trim().toLowerCase();
      return uRole === roleLower || uRole.includes(roleLower);
    });
    return Math.max(matches.length, roleLower.includes("super admin") ? 1 : roleLower.includes("branch admin") ? 1 : 0);
  };

  const templatesList = Array.from(templateMap.values());

  return modulesList.map((mod) => {
    const modLower = (mod.name || "").toLowerCase().trim();
    const roleUsageDetails: RoleUsageDetail[] = [];

    templatesList.forEach((tpl) => {
      if (tpl.status === "Inactive") return;

      const isSuperAdmin = tpl.name.toLowerCase().includes("super admin");
      let enabled = false;
      const enabledPerms: string[] = [];

      if (isSuperAdmin) {
        enabled = true;
        enabledPerms.push("Full Access");
      } else {
        const tMods: any[] = Array.isArray(tpl.modules) ? tpl.modules : [];
        for (const tm of tMods) {
          const tmName = (tm?.module || tm?.name || "").toLowerCase().trim();
          if (!tmName) continue;
          const match =
            tmName === modLower ||
            (tm.moduleId && (tm.moduleId === mod.id || tm.moduleId === modLower)) ||
            (tmName.includes("dashboard") && modLower.includes("dashboard")) ||
            (tmName.includes("lead") && modLower.includes("lead")) ||
            (tmName.includes("report") && modLower.includes("report")) ||
            (tmName.includes("master") && modLower.includes("master")) ||
            (tmName.includes("whatsapp") && modLower.includes("whatsapp")) ||
            (tmName.includes("student") && modLower.includes("student")) ||
            (tmName.includes("admission") && modLower.includes("admission")) ||
            (tmName.includes("finance") && modLower.includes("finance")) ||
            (tmName.includes("setting") && modLower.includes("setting")) ||
            (tmName.includes("branch") && modLower.includes("branch")) ||
            (tmName.includes("user") && modLower.includes("user")) ||
            (tmName.includes("document") && modLower.includes("document")) ||
            (tmName.includes("task") && modLower.includes("task")) ||
            (tmName.includes("meet") && modLower.includes("meet")) ||
            (tmName.includes("counsel") && modLower.includes("counsel")) ||
            (tmName.includes("follow") && modLower.includes("follow")) ||
            (tmName.includes("role") && modLower.includes("role"));

          if (match) {
            const pObj = tm.permissions && typeof tm.permissions === "object" ? tm.permissions : {};
            const actObj = tm.actionPermissions && typeof tm.actionPermissions === "object" ? tm.actionPermissions : {};
            
            Object.entries(pObj).forEach(([k, v]) => {
              if (v === true) {
                const label = k.charAt(0).toUpperCase() + k.slice(1);
                if (!enabledPerms.includes(label)) enabledPerms.push(label);
              }
            });
            Object.entries(actObj).forEach(([k, v]) => {
              if (v === true) {
                const parts = k.split(".");
                const actName = parts[1] || parts[0];
                const label = actName.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
                if (!enabledPerms.includes(label)) enabledPerms.push(label);
              }
            });

            if (Array.isArray(tm.actions) && tm.actions.length > 0) {
              tm.actions.forEach((a: string) => {
                const label = a.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
                if (!enabledPerms.includes(label)) enabledPerms.push(label);
              });
              enabled = true;
            }

            if (tm.enabled === true) {
              enabled = true;
              if (!enabledPerms.includes("Module Access")) enabledPerms.push("Module Access");
            }

            if (
              enabledPerms.length > 0 ||
              Object.values(pObj).some((v) => v === true) ||
              Object.values(actObj).some((v) => v === true)
            ) {
              enabled = true;
            }
          }
        }
      }

      if (enabled) {
        const usersCount = countUsersByRole(tpl.name, tpl.id);
        const meta = DEFAULT_SYSTEM_ROLES_META[tpl.name] || {};
        roleUsageDetails.push({
          id: tpl.id,
          name: tpl.name,
          color: tpl.color || meta.color || "#635BDB",
          description: tpl.description || meta.description || `${tpl.name} role access`,
          status: "Active",
          usersAssigned: usersCount,
          enabledPermissions: enabledPerms.length > 0 ? enabledPerms : ["Module Access Enabled"],
          isSystemRole: tpl.isSystemRole ?? meta.isSystemRole ?? false,
        });
      }
    });

    // If server provided usedByRoles that weren't captured in roleUsageDetails, include them as well
    if (Array.isArray(mod.usedByRoles)) {
      mod.usedByRoles.forEach((rName) => {
        if (!roleUsageDetails.some((d) => d.name.toLowerCase() === rName.toLowerCase())) {
          const meta = DEFAULT_SYSTEM_ROLES_META[rName] || {};
          roleUsageDetails.push({
            id: `role-${rName.toLowerCase().replace(/\s+/g, "-")}`,
            name: rName,
            color: meta.color || "#635BDB",
            description: meta.description || `${rName} role access`,
            status: "Active",
            usersAssigned: countUsersByRole(rName, ""),
            enabledPermissions: ["Module Access Enabled"],
            isSystemRole: meta.isSystemRole ?? false,
          });
        }
      });
    }

    const usedRoleNames = roleUsageDetails.map((r) => r.name);

    return {
      ...mod,
      roleUsage: roleUsageDetails.length,
      usedByRoles: usedRoleNames,
      roleUsageDetails,
    };
  });
}

const readInitialCachedModules = (): SystemModule[] => {
  const cached = getCachedRolesData<{ ok: boolean; items: Record<string, unknown>[] }>(
    "system-modules"
  );
  if (cached && cached.ok && cached.items.length > 0) {
    return reconcileModulesWithRoleData(cached.items.map(mapBackendModuleToFrontend));
  }
  return reconcileModulesWithRoleData(DEFAULT_ALL_16_MODULES);
};

export function ModulePermissions({
  onViewChange,
  branchName
}: {
  onViewChange?: (view: string) => void;
  branchName?: string;
}) {
  const user = useCRMStore((state) => state.user);
  const refreshSessionPermissions = useCRMStore((state) => state.refreshSessionPermissions);
  const canCreateRolePerm = hasActionPermission(user, "roles.create");
  const canEditRolePerm = hasActionPermission(user, "roles.edit");
  const canDeleteRolePerm = hasActionPermission(user, "roles.delete");

  const [modules, setModules] = useState<SystemModule[]>(() => readInitialCachedModules());
  const [loading, setLoading] = useState(() => {
    const cached = getCachedRolesData<{ ok: boolean; items: Record<string, unknown>[] }>("system-modules");
    return !cached || !cached.ok || cached.items.length === 0;
  });
  const [activeModuleId, setActiveModuleId] = useState<string>(() => {
    const initial = readInitialCachedModules();
    return initial[0]?.id || "mod-dashboard";
  });

  const activeModule = useMemo(() => {
    if (!modules.length) return null;
    return modules.find((m) => m.id === activeModuleId) || modules[0];
  }, [modules, activeModuleId]);
  const hasModulesRef = useRef(modules.length > 0);
  hasModulesRef.current = modules.length > 0;
  const [searchModuleQuery, setSearchModuleQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"perms" | "roles">("perms");

  // Add Permission Modal State
  const [isAddPermModalOpen, setIsAddPermModalOpen] = useState(false);
  const [addName, setAddName] = useState("");
  const [addActionKey, setAddActionKey] = useState("");
  const [addKeyTouched, setAddKeyTouched] = useState(false);
  const [addDesc, setAddDesc] = useState("");
  const [addDefault, setAddDefault] = useState<"Yes" | "No">("No");
  const [addStatus, setAddStatus] = useState<"Active" | "Inactive">("Active");
  const [submittingPerm, setSubmittingPerm] = useState(false);

  // Add Module Modal State
  const [isAddModuleModalOpen, setIsAddModuleModalOpen] = useState(false);
  const [newModuleName, setNewModuleName] = useState("");
  const [newModuleSubText, setNewModuleSubText] = useState("");
  const [newModuleStatus, setNewModuleStatus] = useState<"Active" | "Inactive">("Active");
  const [submittingModule, setSubmittingModule] = useState(false);

  // Edit Permission Modal State
  const [editingPermission, setEditingPermission] = useState<PermissionItem | null>(null);
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editDefault, setEditDefault] = useState<"Yes" | "No">("No");
  const [editStatus, setEditStatus] = useState<"Active" | "Inactive">("Active");

  // Edit Module Modal State
  const [isEditModuleModalOpen, setIsEditModuleModalOpen] = useState(false);
  const [moduleFormName, setModuleFormName] = useState("");
  const [moduleFormSubText, setModuleFormSubText] = useState("");
  const [moduleFormStatus, setModuleFormStatus] = useState<"Active" | "Inactive">("Active");

  const fetchModules = useCallback(async (forceRefresh = false) => {
    try {
      if (!hasModulesRef.current) {
        setLoading(true);
      }
      const [{ ok, items }] = await Promise.all([
        fetchRolesEndpointItems<Record<string, unknown>>(
          "system-modules",
          "/system-modules?limit=200",
          { forceRefresh }
        ),
        fetchRolesEndpointItems<Record<string, unknown>>(
          "permission-templates",
          "/permission-templates?limit=100",
          { forceRefresh }
        ).catch(() => ({ ok: false, items: [] })),
        fetchRolesEndpointItems<Record<string, unknown>>(
          "users",
          "/users?limit=200",
          { forceRefresh }
        ).catch(() => ({ ok: false, items: [] })),
      ]);
      const fetchedList: SystemModule[] =
        ok && items.length > 0 ? items.map(mapBackendModuleToFrontend) : [];

      const rawModulesList = fetchedList.length > 0 ? fetchedList : DEFAULT_ALL_16_MODULES;
      const finalModulesList = reconcileModulesWithRoleData(rawModulesList);
      setModules(finalModulesList);

      if (finalModulesList.length > 0) {
        setActiveModuleId((prevId) => {
          const exists = finalModulesList.some((m) => m.id === prevId);
          return exists ? prevId : finalModulesList[0].id;
        });
      }
    } catch (error) {
      console.error("Failed to fetch system modules:", error);
      const fallbackList = reconcileModulesWithRoleData(DEFAULT_ALL_16_MODULES);
      setModules(fallbackList);
      if (fallbackList.length > 0) {
        setActiveModuleId((prevId) => {
          const exists = fallbackList.some((m) => m.id === prevId);
          return exists ? prevId : fallbackList[0].id;
        });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshAfterModuleChange = useCallback(async () => {
    invalidateRolesCache(["system-modules", "permission-templates"]);
    await fetchModules(true);
    refreshSessionPermissions(true);
  }, [fetchModules, refreshSessionPermissions]);

  useEffect(() => {
    fetchModules();

    const handleSync = () => {
      setModules((prev) => reconcileModulesWithRoleData(prev));
    };

    if (typeof window !== "undefined") {
      window.addEventListener("permission_templates_updated", handleSync);
      window.addEventListener("system_users_updated", handleSync);
      window.addEventListener("user_permissions_updated", handleSync);
      window.addEventListener("storage", handleSync);
      return () => {
        window.removeEventListener("permission_templates_updated", handleSync);
        window.removeEventListener("system_users_updated", handleSync);
        window.removeEventListener("user_permissions_updated", handleSync);
        window.removeEventListener("storage", handleSync);
      };
    }
  }, [fetchModules]);

  // Open Edit Modal for Active Module
  const handleOpenEditModuleModal = () => {
    if (!activeModule) return;
    setModuleFormName(activeModule.name);
    setModuleFormSubText(activeModule.subText);
    setModuleFormStatus(activeModule.status);
    setIsEditModuleModalOpen(true);
  };

  const handleCloseEditModuleModal = () => {
    setIsEditModuleModalOpen(false);
  };

  const handleSaveModuleChanges = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeModule) return;

    if (!moduleFormName.trim()) {
      toast.error("Module Name is required.");
      return;
    }

    try {
      const res = await apiFetch(`${API_BASE_URL}/system-modules/${activeModule.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: moduleFormName.trim(),
          subText: moduleFormSubText.trim(),
          status: moduleFormStatus === "Active" ? "ACTIVE" : "INACTIVE",
        }),
      });

      const json = await res.json();
      if (res.ok && json.success) {
        toast.success(`Module "${moduleFormName}" updated successfully.`);
        setIsEditModuleModalOpen(false);
        await refreshAfterModuleChange();
      } else {
        toast.error(json.message || "Failed to update module.");
      }
    } catch (error) {
      toast.error("Network error while updating module.");
    }
  };

  const handleDeleteActiveModule = async () => {
    if (!activeModule) return;
    if (confirm(`Are you sure you want to delete module "${activeModule.name}"? This action cannot be undone.`)) {
      try {
        const res = await apiFetch(`${API_BASE_URL}/system-modules/${activeModule.id}`, {
          method: "DELETE",
        });
        const json = await res.json();
        if (res.ok && json.success) {
          toast.success(`Module "${activeModule.name}" deleted.`);
          setIsEditModuleModalOpen(false);
          await refreshAfterModuleChange();
        } else {
          toast.error(json.message || "Failed to delete module.");
        }
      } catch (error) {
        toast.error("Network error while deleting module.");
      }
    }
  };

  const handleTogglePermissionStatus = async (perm: PermissionItem) => {
    const nextStatus = perm.status === "Active" ? "INACTIVE" : "ACTIVE";
    try {
      const res = await apiFetch(`${API_BASE_URL}/permissions/${perm.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        trackSystemActivity({
          action: "SECURITY",
          entity: "Roles & Permissions",
          description: `Toggled permission status for "${perm.name}" (${perm.actionKey}) to ${nextStatus}`,
          details: `Module: ${activeModule?.name || 'Permissions'}`,
          branchName: "V-TECH SOLUTIONS",
        });

        toast.success(
          `Permission "${perm.name}" marked ${nextStatus === "ACTIVE" ? "Active" : "Inactive"}.`
        );
        await refreshAfterModuleChange();
      } else {
        toast.error(json.message || "Failed to update permission status.");
      }
    } catch {
      toast.error("Network error while updating permission status.");
    }
  };

  // Open Edit Modal for a Permission
  const handleStartEditPermission = (perm: PermissionItem) => {
    setEditingPermission(perm);
    setEditName(perm.name);
    setEditDesc(perm.description);
    setEditDefault(perm.isDefault);
    setEditStatus(perm.status);
  };

  const handleCloseEditModal = () => {
    setEditingPermission(null);
    setEditName("");
    setEditDesc("");
    setEditDefault("No");
    setEditStatus("Active");
  };

  const handleUpdatePermission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPermission) return;

    if (!editName.trim() || !editDesc.trim()) {
      toast.error("Permission Name and Description are required.");
      return;
    }

    try {
      const res = await apiFetch(`${API_BASE_URL}/permissions/${editingPermission.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName.trim(),
          description: editDesc.trim(),
          isDefault: editDefault === "Yes",
          status: editStatus === "Active" ? "ACTIVE" : "INACTIVE",
        }),
      });

      const json = await res.json();
      if (res.ok && json.success) {
        toast.success(`Permission "${editName}" updated successfully.`);
        handleCloseEditModal();
        await refreshAfterModuleChange();
      } else {
        toast.error(json.message || "Failed to update permission.");
      }
    } catch (error) {
      toast.error("Network error while updating permission.");
    }
  };

  const handleOpenAddPermissionModal = () => {
    if (!activeModule) return;
    setAddName("");
    setAddActionKey(`${activeModule.name.toLowerCase().replace(/[^a-z0-9]+/g, "")}.`);
    setAddKeyTouched(false);
    setAddDesc("");
    setAddDefault("No");
    setAddStatus("Active");
    setIsAddPermModalOpen(true);
  };

  const handleAddPermission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeModule) return;
    if (!addName.trim() || !addDesc.trim()) {
      toast.error("Permission Name and Description are required.");
      return;
    }

    const normalizedKey = (addKeyTouched && addActionKey.trim()
      ? addActionKey.trim()
      : buildSuggestedActionKey(activeModule.name, addName)
    )
      .toLowerCase()
      .replace(/\s+/g, "_");

    try {
      setSubmittingPerm(true);
      const res = await apiFetch(`${API_BASE_URL}/system-modules/${activeModule.id}/permissions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          moduleId: activeModule.id,
          name: addName.trim(),
          actionKey: normalizedKey || undefined,
          description: addDesc.trim(),
          isDefault: addDefault === "Yes",
          status: addStatus === "Active" ? "ACTIVE" : "INACTIVE",
        }),
      });

      const json = await res.json();
      if (res.ok && json.success) {
        toast.success(`Permission "${addName}" (${normalizedKey}) added successfully.`);
        setIsAddPermModalOpen(false);
        setAddName("");
        setAddActionKey("");
        setAddKeyTouched(false);
        setAddDesc("");
        setAddDefault("No");
        setAddStatus("Active");
        await refreshAfterModuleChange();
      } else {
        toast.error(formatErrorMessage(json.message) || "Failed to add permission.");
      }
    } catch (error) {
      toast.error("Network error while adding permission.");
    } finally {
      setSubmittingPerm(false);
    }
  };

  const handleDeletePermission = async (id: string, name: string) => {
    if (confirm(`Are you sure you want to delete permission "${name}"?`)) {
      try {
        const res = await apiFetch(`${API_BASE_URL}/permissions/${id}`, {
          method: "DELETE",
        });
        const json = await res.json();
        if (res.ok && json.success) {
          toast.success(`Permission "${name}" deleted.`);
          await refreshAfterModuleChange();
        } else {
          toast.error(json.message || "Failed to delete permission.");
        }
      } catch (error) {
        toast.error("Network error while deleting permission.");
      }
    }
  };

  const handleOpenAddModuleModal = () => {
    setNewModuleName("");
    setNewModuleSubText("");
    setNewModuleStatus("Active");
    setIsAddModuleModalOpen(true);
  };

  const handleAddModule = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newModuleName.trim();
    if (!trimmedName) {
      toast.error("Module Name is required.");
      return;
    }

    try {
      setSubmittingModule(true);
      const res = await apiFetch(`${API_BASE_URL}/system-modules`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          subText: newModuleSubText.trim() || `${trimmedName} access and operational parameters`,
          isSystem: false,
          status: newModuleStatus === "Active" ? "ACTIVE" : "INACTIVE",
        }),
      });

      const json = await res.json();
      if (res.ok && json.success) {
        toast.success(`Module "${trimmedName}" created.`);
        setIsAddModuleModalOpen(false);
        await refreshAfterModuleChange();
        if (json.data?.id) {
          setActiveModuleId(json.data.id);
        }
      } else {
        toast.error(formatErrorMessage(json.message) || "Failed to create module.");
      }
    } catch (error) {
      toast.error("Network error while creating module.");
    } finally {
      setSubmittingModule(false);
    }
  };

  // Filter modules
  const filteredModules = useMemo(() => {
    return modules.filter(
      (m) =>
        m.name.toLowerCase().includes(searchModuleQuery.toLowerCase()) ||
        m.subText.toLowerCase().includes(searchModuleQuery.toLowerCase())
    );
  }, [modules, searchModuleQuery]);

  if (loading && modules.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 space-y-3">
        <Loader2 className="h-8 w-8 text-blue-600 animate-spin" />
        <p className="text-xs text-slate-500 font-semibold">Loading Module Permissions...</p>
      </div>
    );
  }

  return (
    <div className="space-y-5 bg-[#f8f9fc] w-full max-w-full min-w-0 overflow-x-hidden">
      {/* Page Title */}
      <div>
        <h2 className="text-[18px] font-bold text-slate-800 tracking-tight">Module Permissions</h2>
        <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-bold uppercase mt-0.5 tracking-wider">
          <span>Roles & Permissions</span>
          <span>&gt;</span>
          <span className="text-slate-500">Module Permissions</span>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT MASTER COLUMN (Modules list - 3/12) */}
        <div className="xl:col-span-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm space-y-4">
          <div className="space-y-1.5">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wide">Modules</h3>
            <p className="text-[9.5px] text-slate-400 font-semibold">Manage modules and their permissions.</p>
          </div>

          {/* Search modules */}
          <div className="relative">
            <input
              type="text"
              placeholder="Search modules..."
              value={searchModuleQuery}
              onChange={(e) => setSearchModuleQuery(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-4 py-1.5 text-xs text-slate-700 placeholder-slate-450 focus:outline-none"
            />
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
          </div>

          {/* Modules List layout */}
          <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1 scrollbar-thin">
            {filteredModules.length === 0 ? (
              <p className="text-xs text-slate-400 font-semibold text-center py-6">No modules found.</p>
            ) : (
              filteredModules.map((m) => {
                const isSelected = activeModule?.id === m.id;
                const Icon = MODULE_ICONS[m.name] || Shield;

                return (
                  <div
                    key={m.id}
                    onClick={() => setActiveModuleId(m.id)}
                    className={cn(
                      "flex items-center justify-between rounded-xl border p-3 cursor-pointer transition-all",
                      isSelected
                        ? "border-blue-500 bg-blue-50/20 shadow-sm"
                        : "border-slate-100 hover:border-slate-200 hover:bg-slate-50/50"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-lg bg-slate-50 flex items-center justify-center text-slate-500 flex-shrink-0">
                        <Icon className="h-4.5 w-4.5 text-slate-550" />
                      </div>
                      <div className="space-y-0.5 text-xs">
                        <p className="font-bold text-slate-700">{m.name}</p>
                        <p className="text-[9.5px] text-slate-400 font-semibold">{m.permissions.length} Permissions</p>
                      </div>
                    </div>
                    <span
                      className={cn(
                        "inline-flex rounded-full px-2 py-0.5 text-[8.5px] font-bold",
                        m.status === "Active"
                          ? "bg-emerald-500/10 text-emerald-600"
                          : "bg-rose-500/10 text-rose-600"
                      )}
                    >
                      {m.status}
                    </span>
                  </div>
                );
              })
            )}
          </div>

          {/* Add Module trigger button */}
          {canCreateRolePerm && (
            <button
              type="button"
              onClick={handleOpenAddModuleModal}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-blue-200 bg-white px-4 py-2 text-xs font-bold text-blue-600 hover:bg-blue-50 transition-all shadow-sm cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Add New Module</span>
            </button>
          )}
        </div>

        {/* RIGHT DETAIL COLUMN (Permissions table list - 9/12) */}
        {activeModule ? (
          <div className="xl:col-span-9 space-y-4">
            {/* Permission Details Header */}
            <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-800 tracking-tight">Permission Details</h3>
                  <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Configure permissions for selected module.</p>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "inline-flex rounded-full px-2.5 py-0.5 text-[9.5px] font-bold mr-2",
                      activeModule.status === "Active" ? "bg-emerald-500/10 text-emerald-600" : "bg-rose-500/10 text-rose-600"
                    )}
                  >
                    {activeModule.status}
                  </span>
                  {canEditRolePerm && (
                    <button
                      type="button"
                      onClick={handleOpenEditModuleModal}
                      className="flex items-center gap-1 rounded-lg border border-slate-250 bg-white px-3 py-1.5 text-[10px] font-bold text-slate-600 hover:bg-slate-50 transition-colors shadow-sm cursor-pointer"
                    >
                      <Edit className="h-3.5 w-3.5" />
                      <span>Edit Module</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Info Metrics Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="rounded-xl border border-slate-100 p-3 bg-slate-50/50">
                  <span className="text-[8.5px] font-bold text-slate-400 uppercase tracking-wider block">Total Permissions</span>
                  <p className="text-sm font-extrabold text-slate-800 mt-1">{activeModule.permissions.length}</p>
                </div>
                <div className="rounded-xl border border-slate-100 p-3 bg-slate-50/50">
                  <span className="text-[8.5px] font-bold text-slate-400 uppercase tracking-wider block">System Module</span>
                  <p className="text-sm font-extrabold text-slate-800 mt-1">{activeModule.isSystem ? "Yes" : "No"}</p>
                </div>
                <div className="rounded-xl border border-slate-100 p-3 bg-slate-50/50">
                  <span className="text-[8.5px] font-bold text-slate-400 uppercase tracking-wider block">Created On</span>
                  <p className="text-sm font-extrabold text-slate-800 mt-1">{activeModule.createdOn}</p>
                </div>
                <div className="rounded-xl border border-slate-100 p-3 bg-slate-50/50">
                  <span className="text-[8.5px] font-bold text-slate-400 uppercase tracking-wider block">Updated On</span>
                  <p className="text-sm font-extrabold text-slate-800 mt-1">{activeModule.updatedOn}</p>
                </div>
              </div>
            </div>

            {/* Sub Navigation tabs */}
            <div className="flex border-b border-slate-200 bg-transparent gap-6 pl-2 flex-wrap">
              <button
                onClick={() => setActiveTab("perms")}
                className={cn(
                  "py-2 text-xs font-bold transition-all relative border-none outline-none pb-2.5",
                  activeTab === "perms" ? "text-blue-600 font-extrabold" : "text-slate-400 hover:text-slate-600"
                )}
              >
                Permissions ({activeModule.permissions.length})
                {activeTab === "perms" && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-600 rounded-full" />}
              </button>
              <button
                onClick={() => setActiveTab("roles")}
                className={cn(
                  "py-2 text-xs font-bold transition-all relative border-none outline-none pb-2.5",
                  activeTab === "roles" ? "text-blue-600 font-extrabold" : "text-slate-400 hover:text-slate-600"
                )}
              >
                Role Usage ({activeModule.roleUsage})
                {activeTab === "roles" && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-600 rounded-full" />}
              </button>
            </div>

            {/* Table representing actual module permissions */}
            <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm space-y-4">
              {activeTab === "perms" ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h4 className="text-xs font-bold text-slate-700">
                        Registered Action Permissions ({activeModule.permissions.length})
                      </h4>
                      <p className="text-[10px] text-slate-400 font-medium">
                        Canonical action keys are shared across templates, custom overrides, and API route guards.
                      </p>
                    </div>
                    {canCreateRolePerm && (
                      <button
                        type="button"
                        onClick={handleOpenAddPermissionModal}
                        disabled={activeModule.id.startsWith("mod-")}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Add Permission</span>
                      </button>
                    )}
                  </div>

                  {/* Table Data Matrix */}
                  <div className="border border-slate-200 rounded-xl overflow-x-auto min-w-0 shadow-xs">
                    <table className="w-full text-left border-collapse min-w-[760px]">
                      <thead className="bg-slate-50 border-b border-slate-200">
                        <tr className="bg-slate-50 text-[10px] font-bold text-slate-500 uppercase">
                          <th className="py-2.5 px-3 w-8 text-center bg-slate-50">#</th>
                          <th className="py-2.5 px-3 w-[22%] bg-slate-50">Permission Name</th>
                          <th className="py-2.5 px-3 w-[22%] bg-slate-50">Action Key</th>
                          <th className="py-2.5 px-3 w-[30%] bg-slate-50">Description</th>
                          <th className="py-2.5 px-2 w-14 text-center bg-slate-50">Default</th>
                          <th className="py-2.5 px-2 w-20 text-center bg-slate-50">Status</th>
                          <th className="py-2.5 px-2 w-20 text-center bg-slate-50">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs">
                        {activeModule.permissions.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="py-12 text-center text-slate-400 font-semibold">
                              No permissions created for this module.
                            </td>
                          </tr>
                        ) : (
                          activeModule.permissions.map((p, idx) => (
                            <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                              <td className="py-3 px-4 text-center text-slate-400 font-semibold">{idx + 1}</td>
                              <td className="py-3 px-4 font-bold text-slate-700">{p.name}</td>
                              <td className="py-3 px-3">
                                <code className="inline-flex items-center gap-1 rounded-md bg-slate-100 border border-slate-200 px-2 py-0.5 text-[10px] font-mono text-slate-700">
                                  <Key className="h-2.5 w-2.5 text-slate-400" />
                                  {p.actionKey}
                                </code>
                              </td>
                              <td className="py-3 px-4 text-slate-500 truncate max-w-xs" title={p.description}>
                                {p.description}
                              </td>
                              <td className="py-3 px-4 text-center">
                                <span
                                  className={cn(
                                    "inline-flex rounded px-1.5 py-0.2 text-[9px] font-bold",
                                    p.isDefault === "Yes" ? "bg-emerald-500/10 text-emerald-600" : "bg-rose-500/10 text-rose-600"
                                  )}
                                >
                                  {p.isDefault}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-center">
                                {canEditRolePerm ? (
                                  <button
                                    type="button"
                                    onClick={() => handleTogglePermissionStatus(p)}
                                    title="Click to toggle Active / Inactive status"
                                    className={cn(
                                      "inline-flex rounded-full px-2.5 py-0.5 text-[9px] font-bold cursor-pointer transition-opacity hover:opacity-80",
                                      p.status === "Active" ? "bg-emerald-500/10 text-emerald-600" : "bg-rose-500/10 text-rose-600"
                                    )}
                                  >
                                    {p.status}
                                  </button>
                                ) : (
                                  <span
                                    className={cn(
                                      "inline-flex rounded-full px-2 py-0.5 text-[8.5px] font-bold",
                                      p.status === "Active" ? "bg-emerald-500/10 text-emerald-600" : "bg-rose-500/10 text-rose-600"
                                    )}
                                  >
                                    {p.status}
                                  </span>
                                )}
                              </td>
                              <td className="py-3 px-4 text-center">
                                <div className="flex items-center justify-center gap-1.5">
                                  {canEditRolePerm && (
                                    <button
                                      type="button"
                                      onClick={() => handleStartEditPermission(p)}
                                      title="Edit permission"
                                      className="p-1 text-slate-600 hover:bg-slate-100 rounded transition-colors cursor-pointer"
                                    >
                                      <Edit className="h-3.5 w-3.5" />
                                    </button>
                                  )}
                                  {canDeleteRolePerm && (
                                    <button
                                      type="button"
                                      onClick={() => handleDeletePermission(p.id, p.name)}
                                      title="Delete permission"
                                      className="p-1 text-rose-500 hover:bg-rose-50 rounded transition-colors cursor-pointer"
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

                </>
              ) : (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-slate-100">
                    <div>
                      <h4 className="text-xs font-bold text-slate-800 flex items-center gap-2">
                        <span>Active Roles & Templates Referencing {activeModule.name}</span>
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-indigo-50 text-indigo-700 border border-indigo-200">
                          {activeModule.roleUsage} {activeModule.roleUsage === 1 ? "Role" : "Roles"} Enabled
                        </span>
                      </h4>
                      <p className="text-[10px] text-slate-400 font-medium">
                        The following user roles and permission templates enable access or operations within this module.
                      </p>
                    </div>

                    {onViewChange && (
                      <button
                        type="button"
                        onClick={() => onViewChange("roles-templates")}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer"
                      >
                        <ShieldCheck className="h-3.5 w-3.5 text-indigo-600" />
                        <span>Manage Templates</span>
                      </button>
                    )}
                  </div>

                  {activeModule.roleUsageDetails && activeModule.roleUsageDetails.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                      {activeModule.roleUsageDetails.map((role) => (
                        <div
                          key={role.id || role.name}
                          className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-2xs hover:border-indigo-300 hover:shadow-xs transition-all space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div
                                className="h-3 w-3 rounded-full flex-shrink-0"
                                style={{ backgroundColor: role.color || "#635BDB" }}
                              />
                              <span className="font-bold text-xs text-slate-800 truncate">{role.name}</span>
                              <span
                                className={cn(
                                  "text-[9px] font-bold px-1.5 py-0.5 rounded",
                                  role.isSystemRole
                                    ? "bg-indigo-50 text-indigo-700 border border-indigo-200/60"
                                    : "bg-slate-100 text-slate-600 border border-slate-200/60"
                                )}
                              >
                                {role.isSystemRole ? "System Core" : "Custom Template"}
                              </span>
                            </div>

                            <span className="inline-flex items-center gap-1 text-[9px] font-bold text-emerald-600 bg-emerald-50 border border-emerald-200/60 rounded-full px-2 py-0.5">
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                              Active
                            </span>
                          </div>

                          <p className="text-[11px] text-slate-500 line-clamp-1">{role.description}</p>

                          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 text-[10px] text-slate-500 font-medium">
                              <Users className="h-3 w-3 text-slate-400" />
                              <span>{role.usersAssigned} {role.usersAssigned === 1 ? "user" : "users"} assigned</span>
                            </div>

                            <div className="flex flex-wrap gap-1">
                              {role.enabledPermissions.slice(0, 3).map((perm) => (
                                <span
                                  key={perm}
                                  className="text-[9px] font-bold text-slate-600 bg-slate-100 rounded px-1.5 py-0.5"
                                >
                                  {perm}
                                </span>
                              ))}
                              {role.enabledPermissions.length > 3 && (
                                <span className="text-[9px] font-bold text-indigo-600 bg-indigo-50 rounded px-1.5 py-0.5">
                                  +{role.enabledPermissions.length - 3} more
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : activeModule.usedByRoles && activeModule.usedByRoles.length > 0 ? (
                    <div className="flex flex-wrap gap-2 pt-2">
                      {activeModule.usedByRoles.map((role) => (
                        <div
                          key={role}
                          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs font-bold text-slate-700 shadow-2xs"
                        >
                          <ShieldCheck className="h-3.5 w-3.5 text-indigo-600" />
                          <span>{role}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="py-12 text-center space-y-3">
                      <div className="h-10 w-10 mx-auto rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                        <Shield className="h-5 w-5" />
                      </div>
                      <div className="space-y-1">
                        <p className="text-xs font-bold text-slate-700">No Roles Enable This Module</p>
                        <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
                          Currently, no active permission templates or custom roles enable access to {activeModule.name}.
                        </p>
                      </div>
                      {onViewChange && (
                        <button
                          type="button"
                          onClick={() => onViewChange("roles-templates")}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 transition-colors shadow-2xs cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Configure in Role Templates</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="xl:col-span-9 p-12 text-center text-slate-400 font-semibold">Select a module to view permissions.</div>
        )}
      </div>

      {/* Edit Permission Modal */}
      {editingPermission && activeModule && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-100 space-y-5 animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
              <div>
                <h3 className="text-base font-bold text-slate-800 tracking-tight">Edit Permission</h3>
                <p className="text-xs text-slate-400 font-medium mt-0.5">Modify permission details for {activeModule.name}</p>
              </div>
              <button
                onClick={handleCloseEditModal}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Body Form */}
            <form onSubmit={handleUpdatePermission} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 uppercase">Action Key (Immutable)</label>
                <input
                  type="text"
                  readOnly
                  value={editingPermission.actionKey}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-mono text-slate-600 focus:outline-none cursor-not-allowed"
                />
                <p className="text-[10px] text-slate-400">
                  Canonical identifier enforced by backend guards and templates.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 uppercase">Permission Name *</label>
                <input
                  type="text"
                  placeholder="e.g. View Dashboard"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-750 focus:outline-none focus:border-indigo-500 transition-colors"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 uppercase">Description *</label>
                <textarea
                  rows={3}
                  placeholder="Enter permission description"
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-750 focus:outline-none focus:border-indigo-500 transition-colors resize-none"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 uppercase">Default Permission</label>
                  <select
                    value={editDefault}
                    onChange={(e) => setEditDefault(e.target.value as any)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-750 focus:outline-none focus:border-indigo-500 transition-colors"
                  >
                    <option value="Yes">Yes</option>
                    <option value="No">No</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 uppercase">Status</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as any)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-750 focus:outline-none focus:border-indigo-500 transition-colors"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              {/* Modal Footer Actions */}
              <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleCloseEditModal}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-indigo-600 px-5 py-2 text-xs font-bold text-white hover:bg-indigo-700 transition-colors shadow shadow-indigo-500/10"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Module Modal */}
      {isEditModuleModalOpen && activeModule && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-100 space-y-5 animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
              <div>
                <h3 className="text-base font-bold text-slate-800 tracking-tight">Edit Module</h3>
                <p className="text-xs text-slate-400 font-medium mt-0.5">Modify module configuration or delete module</p>
              </div>
              <button
                onClick={handleCloseEditModuleModal}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Body Form */}
            <form onSubmit={handleSaveModuleChanges} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 uppercase">Module Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Dashboard"
                  value={moduleFormName}
                  onChange={(e) => setModuleFormName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-750 focus:outline-none focus:border-indigo-500 transition-colors"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 uppercase">Description / Subtext</label>
                <input
                  type="text"
                  placeholder="Module subtext or description"
                  value={moduleFormSubText}
                  onChange={(e) => setModuleFormSubText(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-750 focus:outline-none focus:border-indigo-500 transition-colors"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 uppercase">Status</label>
                <select
                  value={moduleFormStatus}
                  onChange={(e) => setModuleFormStatus(e.target.value as any)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-750 focus:outline-none focus:border-indigo-500 transition-colors"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>

              {/* Modal Footer Actions */}
              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                {canDeleteRolePerm ? (
                  <button
                    type="button"
                    onClick={handleDeleteActiveModule}
                    className="flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-600 hover:bg-rose-100 transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete Module</span>
                  </button>
                ) : (
                  <div />
                )}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleCloseEditModuleModal}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-indigo-600 px-5 py-2 text-xs font-bold text-white hover:bg-indigo-700 transition-colors shadow shadow-indigo-500/10"
                  >
                    Save Changes
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Module Modal */}
      {isAddModuleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-100 space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
              <div>
                <h3 className="text-base font-bold text-slate-800 tracking-tight">Add New System Module</h3>
                <p className="text-xs text-slate-400 font-medium mt-0.5">
                  Register a new CRM module for role & permission mapping
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModuleModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddModule} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 uppercase">Module Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Placements"
                  value={newModuleName}
                  onChange={(e) => setNewModuleName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-750 focus:outline-none focus:border-indigo-500 transition-colors"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 uppercase">Description / Subtext</label>
                <input
                  type="text"
                  placeholder="e.g. Campus placements and recruiter workflows"
                  value={newModuleSubText}
                  onChange={(e) => setNewModuleSubText(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-750 focus:outline-none focus:border-indigo-500 transition-colors"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 uppercase">Status</label>
                <select
                  value={newModuleStatus}
                  onChange={(e) => setNewModuleStatus(e.target.value as any)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-750 focus:outline-none focus:border-indigo-500 transition-colors"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddModuleModalOpen(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingModule}
                  className="rounded-xl bg-indigo-600 px-5 py-2 text-xs font-bold text-white hover:bg-indigo-700 transition-colors shadow shadow-indigo-500/10 disabled:opacity-50"
                >
                  {submittingModule ? "Creating..." : "Create Module"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Permission Modal */}
      {isAddPermModalOpen && activeModule && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-100 space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
              <div>
                <h3 className="text-base font-bold text-slate-800 tracking-tight">Add Permission</h3>
                <p className="text-xs text-slate-400 font-medium mt-0.5">
                  Create a new action permission for <strong className="text-slate-600">{activeModule.name}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddPermModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddPermission} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 uppercase">Permission Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Export Scholarship Report"
                  value={addName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setAddName(val);
                    if (!addKeyTouched) {
                      setAddActionKey(buildSuggestedActionKey(activeModule.name, val));
                    }
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-750 focus:outline-none focus:border-indigo-500 transition-colors"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 uppercase">Action Key *</label>
                <input
                  type="text"
                  placeholder="e.g. finance.export_scholarship"
                  value={addActionKey}
                  onChange={(e) => {
                    setAddKeyTouched(true);
                    setAddActionKey(e.target.value);
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-mono text-slate-750 focus:outline-none focus:border-indigo-500 transition-colors"
                  required
                />
                <p className="text-[10px] text-slate-400">
                  Lowercase dot notation (e.g. module.action). Auto-generated if left as suggested; immutable after save.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 uppercase">Description *</label>
                <textarea
                  rows={3}
                  placeholder="Describe what action this permission authorizes"
                  value={addDesc}
                  onChange={(e) => setAddDesc(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-750 focus:outline-none focus:border-indigo-500 transition-colors resize-none"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 uppercase">Default Permission</label>
                  <select
                    value={addDefault}
                    onChange={(e) => setAddDefault(e.target.value as any)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-750 focus:outline-none focus:border-indigo-500 transition-colors"
                  >
                    <option value="Yes">Yes</option>
                    <option value="No">No</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 uppercase">Status</label>
                  <select
                    value={addStatus}
                    onChange={(e) => setAddStatus(e.target.value as any)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-750 focus:outline-none focus:border-indigo-500 transition-colors"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddPermModalOpen(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingPerm}
                  className="rounded-xl bg-indigo-600 px-5 py-2 text-xs font-bold text-white hover:bg-indigo-700 transition-colors shadow shadow-indigo-500/10 disabled:opacity-50"
                >
                  {submittingPerm ? "Adding..." : "Add Permission"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
