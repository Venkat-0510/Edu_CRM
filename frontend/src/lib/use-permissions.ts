"use client";

import { useEffect, useState } from "react";
import { mockPermissionTemplates, PermissionTemplate, SMART_MODULE_DEFS } from "@/mock/role-mock";
import { useCRMStore } from "@/store/use-crm-store";

export type ActionVerb =
  | "view"
  | "create"
  | "edit"
  | "delete"
  | "assign"
  | "approve"
  | "export"
  | "print";

export type MatrixCellState =
  | "SUPER_ADMIN"
  | "BRANCH_ADMIN"
  | "INHERITED"
  | "CUSTOM_ALLOWED"
  | "CUSTOM_DENIED"
  | "NOT_GRANTED";

export const ACTION_KEY_SYNONYMS: Record<string, string[]> = {
  "dashboard.view": ["dashboard.view", "dashboard.analytics.view"],
  "lead.view": ["leads.view"],
  "leads.view": ["leads.view", "lead.view"],
  "lead.create": ["leads.create"],
  "leads.create": ["leads.create", "lead.create"],
  "lead.edit": ["leads.edit"],
  "leads.edit": ["leads.edit", "lead.edit"],
  "lead.delete": ["leads.delete"],
  "leads.delete": ["leads.delete", "lead.delete"],
  "lead.assign": ["leads.assign"],
  "leads.assign": ["leads.assign", "lead.assign"],
  "lead.transfer": ["leads.transfer"],
  "leads.transfer": ["leads.transfer", "lead.transfer"],
  "lead.import": ["leads.import"],
  "leads.import": ["leads.import", "lead.import"],
  "lead.export": ["leads.export"],
  "leads.export": ["leads.export", "lead.export"],
  "followup.view": ["followups.view"],
  "followups.view": ["followups.view", "followup.view"],
  "followup.create": ["followups.create"],
  "followups.create": ["followups.create", "followup.create"],
  "followup.edit": ["followups.edit"],
  "followups.edit": ["followups.edit", "followup.edit"],
  "followup.delete": ["followups.delete"],
  "followups.delete": ["followups.delete", "followup.delete"],
  "admission.view": ["admissions.view"],
  "admissions.view": ["admissions.view", "admission.view"],
  "admission.create": ["admissions.create"],
  "admissions.create": ["admissions.create", "admission.create"],
  "admission.edit": ["admissions.edit"],
  "admissions.edit": ["admissions.edit", "admission.edit"],
  "admission.approve": ["admissions.approve"],
  "admissions.approve": ["admissions.approve", "admission.approve"],
  "admission.cancel": ["admissions.cancel"],
  "admissions.cancel": ["admissions.cancel", "admission.cancel"],
  "admission.delete": ["admissions.delete", "admissions.cancel"],
  "admission.export": ["admissions.export"],
  "admission.print": ["admissions.print_form"],
  "admissions.print": ["admissions.print_form"],
  "student.view": ["students.view"],
  "students.view": ["students.view", "student.view"],
  "student.create": ["students.create"],
  "students.create": ["students.create", "student.create"],
  "student.edit": ["students.edit"],
  "students.edit": ["students.edit", "student.edit"],
  "student.delete": ["students.delete"],
  "students.delete": ["students.delete", "student.delete"],
  "student.export": ["students.export"],
  "students.export": ["students.export", "student.export"],
  "student.print": ["students.print_id_card"],
  "finance.collect": ["finance.collect_fee", "finance.collect"],
  "finance.collect_fee": ["finance.collect_fee", "finance.collect"],
  "finance.edit": ["finance.edit_payment", "finance.edit"],
  "finance.edit_payment": ["finance.edit_payment", "finance.edit"],
  "finance.export": ["finance.export_reports", "finance.export"],
  "finance.export_reports": ["finance.export_reports", "finance.export"],
  "finance.print": ["finance.print_receipt", "finance.print"],
  "finance.print_receipt": ["finance.print_receipt", "finance.print"],
  "document.view": ["documents.view"],
  "documents.view": ["documents.view", "document.view"],
  "document.upload": ["documents.upload", "documents.create"],
  "documents.upload": ["documents.upload", "documents.create", "document.upload"],
  "documents.create": ["documents.create", "documents.upload", "document.upload"],
  "document.edit": ["documents.edit"],
  "documents.edit": ["documents.edit", "document.edit"],
  "document.verify": ["documents.verify"],
  "documents.verify": ["documents.verify", "document.verify"],
  "document.reject": ["documents.reject"],
  "documents.reject": ["documents.reject", "document.reject"],
  "document.download": ["documents.download", "documents.export"],
  "documents.download": ["documents.download", "documents.export", "document.download"],
  "document.delete": ["documents.delete"],
  "documents.delete": ["documents.delete", "document.delete"],
  "document.export": ["documents.export"],
  "report.view": ["reports.view"],
  "reports.view": ["reports.view", "report.view"],
  "report.export": ["reports.export_excel", "reports.export_pdf", "reports.export"],
  "reports.export": ["reports.export_excel", "reports.export_pdf", "reports.export"],
  "report.print": ["reports.print_reports"],
  "master.view": ["masters.view"],
  "master.create": ["masters.create"],
  "master.edit": ["masters.edit"],
  "master.delete": ["masters.delete"],
  "user.view": ["users.view"],
  "user.create": ["users.create"],
  "user.edit": ["users.edit"],
  "user.delete": ["users.delete"],
  "user.export": ["users.export"],
  "role.view": ["roles.view"],
  "role.create": ["roles.create"],
  "role.edit": ["roles.edit"],
  "role.delete": ["roles.delete"],
  "setting.view": ["settings.view"],
  "setting.edit": ["settings.edit"],
  "branch.view": ["branches.view"],
  "branch.create": ["branches.create"],
  "branch.edit": ["branches.edit"],
  "branch.delete": ["branches.delete"],
  "branch.export": ["branches.export"],
};

const MODULE_KEY_TO_PREFIX: Record<string, string> = {
  dashboard: "dashboard",
  whatsapp: "whatsapp",
  communication: "whatsapp",
  leads: "leads",
  "follow-ups": "followups",
  counseling: "counseling",
  meetings: "meetings",
  admissions: "admissions",
  students: "students",
  finance: "finance",
  documents: "documents",
  "tasks & calendar": "tasks",
  reports: "reports",
  "user management": "users",
  "roles & permissions": "roles",
  masters: "masters",
  branches: "branches",
  "branch settings": "settings",
  integrations: "integrations",
  workflow: "workflow",
  audit: "audit",
};

// Helper to normalize module names for robust comparison across sidebar, views, and templates
export function normalizeModuleName(mod: string): string {
  if (!mod) return "";
  const s = mod.toLowerCase().trim();

  if (s === "lead-sources" || s === "lead sources") return "integrations";
  if (s === "api-keys" || s === "api keys") return "integrations";
  if (s === "audit" || s === "audit logs" || s.includes("audit")) return "audit";
  if (s === "workflow" || s === "workflow automation" || s.includes("workflow")) return "workflow";
  if (s === "dashboard" || s.includes("dash")) return "dashboard";
  if (s === "whatsapp" || s.includes("whats")) return "whatsapp";
  if (s === "communication" || s.includes("communicat")) return "communication";
  if (s === "leads" || s === "lead" || s === "lead management" || s.includes("lead")) return "leads";
  if (s === "follow-ups" || s === "followups" || s === "followup" || s === "follow-up" || s.includes("follow")) return "follow-ups";
  if (s === "counseling" || s === "councelling" || s === "counsel" || s.includes("counsel")) return "counseling";
  if (s === "meetings" || s === "meeting" || s.includes("meet")) return "meetings";
  if (s === "admissions" || s === "admission" || s.includes("admiss")) return "admissions";
  if (s === "students" || s === "student" || s.includes("student")) return "students";
  if (s === "finance" || s.includes("finan") || s === "ledger") return "finance";
  if (s === "documents" || s === "document" || s.includes("doc")) return "documents";
  if (s === "tasks & calendar" || s === "tasks-calendar" || s === "tasks" || s.includes("task") || s.includes("calendar")) return "tasks & calendar";
  if (s === "reports" || s === "reports & analytics" || s === "report" || s.includes("report")) return "reports";
  if (s === "masters" || s === "academic masters" || s.includes("master")) return "masters";
  if (s === "user management" || s === "users" || s === "user" || s.includes("user management") || s.includes("staff")) return "user management";
  if (s === "roles & permissions" || s === "roles" || s === "permissions" || s.includes("role") || s.includes("permission")) return "roles & permissions";
  if (s === "integrations" || s.includes("integration")) return "integrations";
  if (s === "branch management" || s === "branches" || s === "branch") return "branches";
  if (s === "organization settings" || s === "branch settings" || s === "branch-settings" || s === "settings" || s.includes("setting")) return "branch settings";
  if (s === "help" || s.includes("help")) return "help";
  if (s === "notification centre" || s === "notifications" || s === "notification-center" || s.includes("notif")) return "notifications";
  return s;
}

export function deriveActionVerb(actionKey: string, name?: string): ActionVerb | null {
  const cleanKey = (actionKey || "").toLowerCase().trim();
  const suffix = cleanKey.includes(".") ? cleanKey.split(".").slice(1).join(".") : cleanKey;
  const label = (name || "").toLowerCase();

  if (
    suffix === "view" ||
    suffix.startsWith("view_") ||
    suffix.endsWith(".view") ||
    label.includes("view")
  ) {
    return "view";
  }
  if (
    suffix === "create" ||
    suffix.includes("create") ||
    suffix.includes("add_") ||
    suffix === "schedule" ||
    suffix === "book" ||
    suffix.includes("collect_fee") ||
    suffix.includes("upload") ||
    suffix.includes("import") ||
    suffix.includes("generate_number") ||
    suffix.includes("send")
  ) {
    return "create";
  }
  if (
    suffix === "edit" ||
    suffix.includes("edit") ||
    suffix.includes("update") ||
    suffix.includes("reschedule") ||
    suffix.includes("manage") ||
    suffix.includes("merge") ||
    suffix.includes("reset_password") ||
    suffix.includes("activate") ||
    suffix.includes("deactivate")
  ) {
    return "edit";
  }
  if (
    suffix === "delete" ||
    suffix.includes("delete") ||
    suffix.includes("cancel") ||
    suffix.includes("remove") ||
    suffix.includes("reject")
  ) {
    return "delete";
  }
  if (suffix === "assign" || suffix.includes("assign") || suffix.includes("transfer")) {
    return "assign";
  }
  if (
    suffix === "approve" ||
    suffix.includes("approve") ||
    suffix.includes("verify") ||
    suffix.includes("refund")
  ) {
    return "approve";
  }
  if (suffix === "export" || suffix.includes("export") || suffix.includes("download")) {
    return "export";
  }
  if (suffix === "print" || suffix.includes("print")) {
    return "print";
  }
  return null;
}

export function parsePermissionJson(input: any): any {
  if (!input) return null;
  if (typeof input === "string") {
    try {
      return JSON.parse(input);
    } catch {
      return null;
    }
  }
  return input;
}

export interface IndexedPermissionSource {
  explicitActionStates: Map<string, boolean>;
  moduleVerbStates: Map<string, Record<string, boolean>>;
}

export function indexPermissionSource(source: any): IndexedPermissionSource {
  const explicitActionStates = new Map<string, boolean>();
  const moduleVerbStates = new Map<string, Record<string, boolean>>();

  const parsed = parsePermissionJson(source);
  if (!parsed) return { explicitActionStates, moduleVerbStates };

  if (Array.isArray(parsed)) {
    for (const item of parsed) {
      if (typeof item === "string") {
        const clean = item.toLowerCase().trim();
        if (!clean) continue;
        if (clean.includes(".")) {
          explicitActionStates.set(clean, true);
        } else {
          const modKey = normalizeModuleName(clean);
          if (modKey) {
            const cur = moduleVerbStates.get(modKey) || {};
            cur.view = true;
            moduleVerbStates.set(modKey, cur);
          }
        }
        continue;
      }

      if (item && typeof item === "object") {
        if (item.actionKey && typeof item.actionKey === "string") {
          explicitActionStates.set(
            item.actionKey.toLowerCase().trim(),
            Boolean(item.allowed ?? item.granted ?? true)
          );
        }

        if (item.actionPermissions && typeof item.actionPermissions === "object") {
          Object.entries(item.actionPermissions).forEach(([k, v]) => {
            if (typeof v === "boolean") {
              explicitActionStates.set(k.toLowerCase().trim(), v);
            }
          });
        }

        const rawMod = item.module || item.name || item.id || "";
        const modKey = normalizeModuleName(rawMod);
        if (modKey && item.permissions && typeof item.permissions === "object") {
          const verbs: Record<string, boolean> = { ...(moduleVerbStates.get(modKey) || {}) };
          Object.entries(item.permissions).forEach(([k, v]) => {
            if (typeof v !== "boolean") return;
            const kLower = k.toLowerCase().trim();
            if (kLower.includes(".")) {
              explicitActionStates.set(kLower, v);
            } else {
              verbs[kLower] = v;
            }
          });
          moduleVerbStates.set(modKey, verbs);
        } else if (modKey && Array.isArray(item.allowedActions)) {
          const verbs: Record<string, boolean> = { ...(moduleVerbStates.get(modKey) || {}) };
          item.allowedActions.forEach((act: any) => {
            const actLower = String(act).toLowerCase().trim();
            if (actLower.includes(".")) {
              explicitActionStates.set(actLower, true);
            } else {
              verbs[actLower] = true;
            }
          });
          moduleVerbStates.set(modKey, verbs);
        }
      }
    }
  } else if (typeof parsed === "object") {
    Object.entries(parsed).forEach(([key, val]) => {
      const keyLower = key.toLowerCase().trim();
      if (typeof val === "boolean" && keyLower.includes(".")) {
        explicitActionStates.set(keyLower, val);
        return;
      }
      if (val && typeof val === "object") {
        const modKey = normalizeModuleName(keyLower);
        const verbs: Record<string, boolean> = { ...(moduleVerbStates.get(modKey) || {}) };
        Object.entries(val as Record<string, any>).forEach(([subKey, subVal]) => {
          if (typeof subVal !== "boolean") return;
          const subLower = subKey.toLowerCase().trim();
          if (subLower.includes(".")) {
            explicitActionStates.set(subLower, subVal);
          } else {
            verbs[subLower] = subVal;
          }
        });
        if (modKey) moduleVerbStates.set(modKey, verbs);
      }
    });
  }

  return { explicitActionStates, moduleVerbStates };
}

export function buildCanonicalPermissionMap(modulesInput: any): Map<string, Record<string, boolean>> {
  const map = new Map<string, Record<string, boolean>>();
  const indexed = indexPermissionSource(modulesInput);
  indexed.moduleVerbStates.forEach((verbs, modKey) => {
    map.set(modKey, { ...verbs });
  });
  indexed.explicitActionStates.forEach((allowed, actionKey) => {
    const prefix = actionKey.split(".")[0];
    const modKey = normalizeModuleName(prefix);
    if (!modKey) return;
    const cur = map.get(modKey) || {};
    cur[actionKey] = allowed;
    map.set(modKey, cur);
  });
  return map;
}

export function arePermissionsDifferentFromTemplate(
  customPerms: any,
  templateModules: any,
  isFullBranchAdmin = false
): { isCustomized: boolean; diffCount: number } {
  const parsed = parsePermissionJson(customPerms);
  const hasCustomArr = Array.isArray(parsed) && parsed.length > 0;
  const hasCustomObj = Boolean(
    parsed && !Array.isArray(parsed) && typeof parsed === "object" && Object.keys(parsed).length > 0
  );
  if (!hasCustomArr && !hasCustomObj) {
    return { isCustomized: false, diffCount: 0 };
  }

  const customIndexed = indexPermissionSource(parsed);
  const tplIndexed = indexPermissionSource(templateModules);

  let diffCount = 0;
  const checkedModules = new Set<string>();

  SMART_MODULE_DEFS.forEach((def) => {
    const k = normalizeModuleName(def.module);
    checkedModules.add(k);
    const cPerms = customIndexed.moduleVerbStates.get(k) || {};
    const tPerms = tplIndexed.moduleVerbStates.get(k) || {};
    const differs = def.allowedActions.some((action) => {
      const customVal = Boolean(cPerms[action]);
      const baseVal = isFullBranchAdmin ? true : Boolean(tPerms[action]);
      return customVal !== baseVal;
    });
    if (differs) diffCount += 1;
  });

  customIndexed.explicitActionStates.forEach((customVal, actionKey) => {
    const cleanKey = actionKey.toLowerCase().trim();
    const prefix = cleanKey.includes(".") ? cleanKey.split(".")[0] : "";
    const modKey = normalizeModuleName(prefix);
    const verb = deriveActionVerb(cleanKey);
    const tplExplicit = tplIndexed.explicitActionStates.get(cleanKey);
    const tplVerbVal = modKey && verb ? tplIndexed.moduleVerbStates.get(modKey)?.[verb] : undefined;
    const baseVal = isFullBranchAdmin
      ? true
      : tplExplicit !== undefined
      ? Boolean(tplExplicit)
      : Boolean(tplVerbVal);
    if (customVal !== baseVal) {
      diffCount += 1;
    }
  });

  customIndexed.moduleVerbStates.forEach((cPerms, k) => {
    if (checkedModules.has(k)) return;
    const tPerms = tplIndexed.moduleVerbStates.get(k) || {};
    const actions = Array.from(new Set([...Object.keys(cPerms), ...Object.keys(tPerms)]));
    const differs = actions.some((action) => {
      const customVal = Boolean(cPerms[action]);
      const baseVal = isFullBranchAdmin ? true : Boolean(tPerms[action]);
      return customVal !== baseVal;
    });
    if (differs) diffCount += 1;
  });

  return { isCustomized: diffCount > 0, diffCount };
}

function getAllTemplates(): PermissionTemplate[] {
  let localTemplates: PermissionTemplate[] = [];
  if (typeof window !== "undefined") {
    try {
      const sys = localStorage.getItem("system_permission_templates");
      if (sys) {
        const parsed = JSON.parse(sys);
        if (Array.isArray(parsed) && parsed.length > 0) localTemplates = parsed;
      }
      if (localTemplates.length === 0) {
        const crm = localStorage.getItem("crm_permission_templates");
        if (crm) {
          const parsed = JSON.parse(crm);
          if (Array.isArray(parsed) && parsed.length > 0) localTemplates = parsed;
        }
      }
    } catch {
      // Ignore storage parse failure
    }
  }

  const nameMap = new Map<string, PermissionTemplate>();
  mockPermissionTemplates.forEach((t) => {
    nameMap.set(t.name.trim().toLowerCase(), t);
    if (t.id) nameMap.set(t.id, t);
  });
  localTemplates.forEach((t) => {
    nameMap.set(t.name.trim().toLowerCase(), t);
    if (t.id) nameMap.set(t.id, t);
  });

  return Array.from(nameMap.values());
}

export function isUserSuperOrPlatformAdmin(user: any): {
  isPlatformOwner: boolean;
  isSuperAdmin: boolean;
  isDefaultBranchAdmin: boolean;
} {
  if (!user) return { isPlatformOwner: false, isSuperAdmin: false, isDefaultBranchAdmin: false };
  const designation = (user.designation || "").toLowerCase();
  const role = (user.role || user.roleTemplate || "").toLowerCase();
  const tplName = (user.permissionTemplate?.name || "").toLowerCase();
  const combined = `${designation} ${role} ${tplName}`.trim();

  const isPlatformOwner =
    user.isPlatformOwner === true ||
    designation === "crafzio_admin" ||
    role === "crafzio_admin" ||
    designation.includes("crafzio");

  const isSuperAdmin =
    !isPlatformOwner &&
    (user.isSuperAdmin === true ||
      user.email === "admin@vtech.com" ||
      user.email === "admin@vg.com" ||
      combined.includes("super admin") ||
      combined.includes("superadmin") ||
      combined.includes("organization admin") ||
      combined.includes("org admin"));

  const isBranchAdminRole =
    !isPlatformOwner &&
    !isSuperAdmin &&
    (combined.includes("branch admin") || combined.includes("branch manager"));

  const attachedTplName = (user.permissionTemplate?.name || "").trim().toLowerCase();
  const isDefaultBranchAdmin =
    isBranchAdminRole &&
    (!user.permissionTemplate ||
      attachedTplName === "branch admin" ||
      attachedTplName === "branch manager");

  return { isPlatformOwner, isSuperAdmin, isDefaultBranchAdmin };
}

function resolveUserCustomSource(user: any): any {
  let customPerms = parsePermissionJson(user?.customPermissions);
  if (user?.customPermissions === undefined && typeof window !== "undefined") {
    try {
      const stored =
        (user?.id ? localStorage.getItem(`user_perms_${user.id}`) : null) ||
        (user?.email ? localStorage.getItem(`user_perms_${user.email.toLowerCase()}`) : null);
      if (stored) customPerms = parsePermissionJson(stored);
    } catch {
      // Ignore storage error
    }
  }
  return customPerms;
}

function resolveUserTemplateModules(user: any): {
  hasAttachedTemplate: boolean;
  modules: any[] | null;
} {
  if (user?.permissionTemplate && Array.isArray(user.permissionTemplate.modules)) {
    return { hasAttachedTemplate: true, modules: user.permissionTemplate.modules };
  }

  const allTemplates = getAllTemplates();
  const templateId = user?.permissionTemplateId || user?.permissionTemplate?.id;
  const userRoleStr = (
    user?.permissionTemplate?.name ||
    user?.roleTemplate ||
    user?.designation ||
    user?.role ||
    ""
  )
    .trim()
    .toLowerCase();

  let matchedTemplate: PermissionTemplate | undefined;
  if (templateId) {
    matchedTemplate = allTemplates.find((t) => t.id === templateId);
  }
  if (!matchedTemplate && userRoleStr) {
    matchedTemplate =
      allTemplates.find((t) => t.name.trim().toLowerCase() === userRoleStr) ||
      allTemplates.find((t) => userRoleStr.includes(t.name.trim().toLowerCase()));
  }

  if (matchedTemplate && Array.isArray(matchedTemplate.modules)) {
    return {
      hasAttachedTemplate: Boolean(user?.permissionTemplateId || user?.permissionTemplate),
      modules: matchedTemplate.modules,
    };
  }

  return {
    hasAttachedTemplate: Boolean(user?.permissionTemplateId || user?.permissionTemplate),
    modules: null,
  };
}

function evaluateTriState(
  indexed: IndexedPermissionSource,
  actionKey: string,
  modKey: string,
  verb: ActionVerb | null
): "GRANTED" | "DENIED" | "UNSET" {
  const candidates = [actionKey.toLowerCase().trim(), ...(ACTION_KEY_SYNONYMS[actionKey.toLowerCase().trim()] || [])];
  for (const key of candidates) {
    if (indexed.explicitActionStates.has(key)) {
      return indexed.explicitActionStates.get(key) ? "GRANTED" : "DENIED";
    }
  }
  if (verb && modKey) {
    const modVerbs = indexed.moduleVerbStates.get(modKey);
    if (modVerbs && typeof modVerbs[verb] === "boolean") {
      return modVerbs[verb] ? "GRANTED" : "DENIED";
    }
  }
  return "UNSET";
}

function legacyFallbackAllowed(combinedRole: string, actionKey: string): boolean {
  const k = actionKey.toLowerCase().trim();
  if (combinedRole.includes("telecaller") || combinedRole.includes("telecall")) {
    return [
      "leads.view",
      "leads.create",
      "leads.edit",
      "leads.assign",
      "leads.view_timeline",
      "leads.add_single",
      "followups.view",
      "followups.create",
      "followups.edit",
      "dashboard.view",
      "whatsapp.view",
    ].includes(k);
  }
  if (combinedRole.includes("counselor") || combinedRole.includes("councellor") || combinedRole.includes("counsel")) {
    return [
      "dashboard.view",
      "leads.view",
      "leads.create",
      "leads.edit",
      "leads.view_timeline",
      "followups.view",
      "followups.create",
      "followups.edit",
      "counseling.view",
      "counseling.create",
      "counseling.edit",
      "counseling.assign",
      "meetings.view",
      "meetings.create",
      "meetings.edit",
    ].includes(k);
  }
  if (combinedRole.includes("admission")) {
    return [
      "dashboard.view",
      "admissions.view",
      "admissions.create",
      "admissions.edit",
      "admissions.approve",
      "admissions.print_form",
      "admissions.generate_number",
      "students.view",
      "students.create",
      "students.edit",
      "finance.view",
      "finance.collect_fee",
      "documents.view",
      "documents.create",
      "documents.verify",
    ].includes(k);
  }
  if (combinedRole.includes("finance") || combinedRole.includes("accountant")) {
    return [
      "dashboard.view",
      "finance.view",
      "finance.collect_fee",
      "finance.edit_payment",
      "finance.print_receipt",
      "finance.export_reports",
      "reports.view",
      "documents.view",
    ].includes(k);
  }
  if (combinedRole.includes("marketing")) {
    return ["dashboard.view", "leads.view", "leads.view_timeline", "reports.view"].includes(k);
  }
  return false;
}

export function evaluateCatalogPermissionForUser(
  user: any,
  actionKey: string,
  moduleName?: string,
  templateModulesOverride?: any[] | null
): { allowed: boolean; templateAllowed: boolean; source: MatrixCellState } {
  const cleanKey = (actionKey || "").toLowerCase().trim();
  const prefix = cleanKey.includes(".") ? cleanKey.split(".")[0] : "";
  const modKey = normalizeModuleName(moduleName || prefix);
  const verb = deriveActionVerb(cleanKey);

  const { isPlatformOwner, isSuperAdmin, isDefaultBranchAdmin } = isUserSuperOrPlatformAdmin(user);

  const tplModules =
    templateModulesOverride !== undefined
      ? templateModulesOverride
      : resolveUserTemplateModules(user).modules;
  const hasAttachedTemplate =
    templateModulesOverride !== undefined
      ? Boolean(templateModulesOverride)
      : resolveUserTemplateModules(user).hasAttachedTemplate;

  const designationStr = `${user?.designation || ""} ${user?.role || ""} ${user?.roleTemplate || ""}`.toLowerCase();

  let templateAllowed = false;
  if (isPlatformOwner || isSuperAdmin || isDefaultBranchAdmin) {
    templateAllowed = true;
  } else if (tplModules) {
    templateAllowed =
      evaluateTriState(indexPermissionSource(tplModules), cleanKey, modKey, verb) === "GRANTED";
  } else if (!hasAttachedTemplate) {
    templateAllowed = legacyFallbackAllowed(designationStr, cleanKey);
  }

  const customRaw = resolveUserCustomSource(user);
  const hasExplicitCustom = Boolean(
    (Array.isArray(customRaw) && customRaw.length > 0) ||
      (customRaw && !Array.isArray(customRaw) && typeof customRaw === "object" && Object.keys(customRaw).length > 0)
  );
  const customIndexed = hasExplicitCustom ? indexPermissionSource(customRaw) : null;

  if (isPlatformOwner || isSuperAdmin) {
    if (customIndexed) {
      const cState = evaluateTriState(customIndexed, cleanKey, modKey, verb);
      if (cState === "DENIED") {
        return { allowed: false, templateAllowed, source: "CUSTOM_DENIED" };
      }
    }
    return { allowed: true, templateAllowed: true, source: "SUPER_ADMIN" };
  }

  if (customIndexed) {
    const cState = evaluateTriState(customIndexed, cleanKey, modKey, verb);
    if (cState === "GRANTED") {
      return {
        allowed: true,
        templateAllowed,
        source: templateAllowed ? (isDefaultBranchAdmin ? "BRANCH_ADMIN" : "INHERITED") : "CUSTOM_ALLOWED",
      };
    }
    if (cState === "DENIED") {
      return {
        allowed: false,
        templateAllowed,
        source: templateAllowed ? "CUSTOM_DENIED" : "NOT_GRANTED",
      };
    }
  }

  if (isDefaultBranchAdmin) {
    return { allowed: true, templateAllowed: true, source: "BRANCH_ADMIN" };
  }

  return {
    allowed: templateAllowed,
    templateAllowed,
    source: templateAllowed ? "INHERITED" : "NOT_GRANTED",
  };
}

/**
 * Canonical frontend action permission check matching backend EffectivePermissionsService 1:1.
 * Prioritizes backend-hydrated effectivePermissions / active permissions array, enforces inactive catalog blocks,
 * and falls back safely to exact customOverrides -> permissionTemplate evaluation when inspecting staff records.
 */
export function hasActionPermission(user: any, actionKey: string): boolean {
  if (!user || !actionKey) return false;
  if (user.status && String(user.status).toUpperCase() !== "ACTIVE") return false;

  const cleanKey = actionKey.toLowerCase().trim();
  if (cleanKey.startsWith("help") || cleanKey.startsWith("notifications")) return true;

  const candidates = Array.from(
    new Set([cleanKey, ...(ACTION_KEY_SYNONYMS[cleanKey] || [])])
  );

  // Respect inactive DB permissions even if locally toggled off in real time
  const inactiveArr: string[] =
    user.inactiveCatalogKeys ||
    user.effectivePermissions?.inactiveCatalogKeys ||
    [];
  const inactiveSet = new Set(inactiveArr.map((k) => String(k).toLowerCase().trim()));
  const activeArr: string[] =
    user.activeCatalogKeys ||
    user.effectivePermissions?.activeCatalogKeys ||
    [];
  const activeSet = new Set(activeArr.map((k) => String(k).toLowerCase().trim()));

  if (
    candidates.some((k) => inactiveSet.has(k)) &&
    !candidates.some((k) => activeSet.has(k))
  ) {
    return false;
  }

  // Prefer backend-resolved canonical active permission list
  const hydratedPerms: string[] | null = Array.isArray(user.effectivePermissions?.permissions)
    ? user.effectivePermissions.permissions
    : Array.isArray(user.permissions)
      ? user.permissions
      : null;

  if (hydratedPerms) {
    const grantedSet = new Set(hydratedPerms.map((p) => String(p).toLowerCase().trim()));
    return candidates.some((k) => !inactiveSet.has(k) && grantedSet.has(k));
  }

  return evaluateCatalogPermissionForUser(user, cleanKey).allowed;
}

export function hasModulePermission(user: any, targetModule: string, action: string = "view"): boolean {
  if (!user) return false;
  if (user.status && String(user.status).toUpperCase() !== "ACTIVE") return false;

  const targetNorm = normalizeModuleName(targetModule);
  if (targetNorm === "help" || targetNorm === "notifications") return true;

  const actionLower = (action || "view").toLowerCase().trim();

  // If backend hydrated effectivePermissions / permissions[], inspect authoritative active set
  const hydratedPerms: string[] | null = Array.isArray(user.effectivePermissions?.permissions)
    ? user.effectivePermissions.permissions
    : Array.isArray(user.permissions)
      ? user.permissions
      : null;

  if (hydratedPerms) {
    const prefix = MODULE_KEY_TO_PREFIX[targetNorm] || targetNorm;
    const targetCandidatePrefixes =
      targetNorm === "whatsapp" ? ["whatsapp", "communication"] : [prefix];

    if (actionLower === "view") {
      if (user.moduleAccess && typeof user.moduleAccess[targetNorm] === "boolean") {
        if (user.moduleAccess[targetNorm]) return true;
      }
      if (
        user.effectivePermissions?.moduleAccess &&
        typeof user.effectivePermissions.moduleAccess[targetNorm] === "boolean"
      ) {
        if (user.effectivePermissions.moduleAccess[targetNorm]) return true;
      }
      if (
        targetNorm === "whatsapp" &&
        (user.moduleAccess?.whatsapp ||
          user.moduleAccess?.communication ||
          user.effectivePermissions?.moduleAccess?.whatsapp)
      ) {
        return true;
      }
    }

    const grantedSet = new Set(hydratedPerms.map((p) => String(p).toLowerCase().trim()));
    for (const pfx of targetCandidatePrefixes) {
      if (hasActionPermission(user, `${pfx}.${actionLower}`)) return true;
    }

    // Check if any granted action in this module carries the requested verb (or any action for "view")
    for (const permKey of grantedSet) {
      const pPrefix = permKey.split(".")[0];
      if (!targetCandidatePrefixes.includes(pPrefix) && normalizeModuleName(pPrefix) !== targetNorm) {
        continue;
      }
      if (actionLower === "view") {
        if (deriveActionVerb(permKey) === "view" || permKey.endsWith(".view")) return true;
      } else if (deriveActionVerb(permKey) === actionLower) {
        return true;
      }
    }
    return false;
  }

  const prefix = MODULE_KEY_TO_PREFIX[targetNorm] || targetNorm;
  return evaluateCatalogPermissionForUser(user, `${prefix}.${actionLower}`, targetModule).allowed;
}

/**
 * Reactive permission hook subscribing to live Zustand auth + Socket.IO permission updates.
 */
export function usePermissions() {
  const user = useCRMStore((state) => state.user);
  const [, setTick] = useState(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleRefresh = () => setTick((t) => t + 1);
    window.addEventListener("crm_user_role_updated", handleRefresh);
    window.addEventListener("user_permissions_updated", handleRefresh);
    window.addEventListener("permission_templates_updated", handleRefresh);
    return () => {
      window.removeEventListener("crm_user_role_updated", handleRefresh);
      window.removeEventListener("user_permissions_updated", handleRefresh);
      window.removeEventListener("permission_templates_updated", handleRefresh);
    };
  }, []);

  const { isPlatformOwner, isSuperAdmin, isDefaultBranchAdmin } = isUserSuperOrPlatformAdmin(user);

  return {
    user,
    isPlatformOwner,
    isSuperAdmin,
    isBranchAdmin: isDefaultBranchAdmin,
    canAction: (actionKey: string) => hasActionPermission(user, actionKey),
    canModule: (moduleKey: string, action: string = "view") =>
      hasModulePermission(user, moduleKey, action),
  };
}

const VERB_ORDER: ActionVerb[] = [
  "view",
  "create",
  "edit",
  "delete",
  "assign",
  "approve",
  "export",
  "print",
];

/**
 * Derive standard summary verbs and active catalog items from backend system-modules API data,
 * falling back cleanly to SMART_MODULE_DEFS when offline.
 */
export function buildModuleDefsFromCatalog(
  apiModules?: any[] | null
): Array<{
  module: string;
  subText: string;
  allowedActions: ActionVerb[];
  catalogPermissions: Array<{
    id: string;
    name: string;
    actionKey: string;
    description?: string;
    status?: string;
    isDefault?: boolean;
  }>;
}> {
  const activeApiModules = Array.isArray(apiModules)
    ? apiModules.filter((m) => (m?.status || "ACTIVE").toUpperCase() === "ACTIVE")
    : [];

  if (activeApiModules.length === 0) {
    return SMART_MODULE_DEFS.map((d) => ({
      module: d.module,
      subText: d.subText,
      allowedActions: [...d.allowedActions],
      catalogPermissions: [],
    }));
  }

  return activeApiModules.map((m) => {
    const modName = (m.name || m.module || "Module").toString().trim();
    const modNorm = normalizeModuleName(modName);
    const staticDef = SMART_MODULE_DEFS.find(
      (d) => normalizeModuleName(d.module) === modNorm
    );
    const activeCatalogPerms = (Array.isArray(m.permissions) ? m.permissions : [])
      .filter((p: any) => (p?.status || "ACTIVE").toUpperCase() === "ACTIVE")
      .map((p: any) => ({
        id: String(p.id || p.actionKey),
        name: String(p.name || p.actionKey),
        actionKey: String(p.actionKey || "").toLowerCase().trim(),
        description: p.description || "",
        status: p.status || "ACTIVE",
        isDefault: Boolean(p.isDefault),
      }))
      .filter((p: any) => Boolean(p.actionKey));

    const derivedSet = new Set<ActionVerb>(staticDef?.allowedActions || []);
    activeCatalogPerms.forEach((p: any) => {
      const verb = deriveActionVerb(p.actionKey, p.name);
      if (verb) derivedSet.add(verb);
    });

    if (derivedSet.size === 0 && activeCatalogPerms.length > 0) {
      derivedSet.add("view");
    }

    const allowedActions = VERB_ORDER.filter((v) => derivedSet.has(v));
    return {
      module: modName,
      subText: m.subText || staticDef?.subText || `${modName} access and operational parameters`,
      allowedActions,
      catalogPermissions: activeCatalogPerms,
    };
  });
}

/**
 * Hydrate a catalog definition list with verb booleans + granular actionPermissions
 * from an existing template/custom source using the same precedence logic as the backend.
 */
export function applyPermissionSourceToDefs(
  catalogDefs: ReturnType<typeof buildModuleDefsFromCatalog>,
  sourcePermissions?: any,
  options: { isFullAccess?: boolean; defaultToView?: boolean } = {}
) {
  const { isFullAccess = false, defaultToView = false } = options;
  const parsedSource = parsePermissionJson(sourcePermissions);
  const indexed = indexPermissionSource(parsedSource);
  const hasExplicitSource =
    (Array.isArray(parsedSource) && parsedSource.length > 0) ||
    indexed.explicitActionStates.size > 0 ||
    indexed.moduleVerbStates.size > 0;

  return catalogDefs.map((def) => {
    const modNorm = normalizeModuleName(def.module);
    const existingVerbs = indexed.moduleVerbStates.get(modNorm) || {};
    const permissions: Partial<Record<ActionVerb, boolean>> = {};

    def.allowedActions.forEach((action) => {
      if (isFullAccess) {
        permissions[action] = true;
      } else if (existingVerbs[action] !== undefined) {
        permissions[action] = Boolean(existingVerbs[action]);
      } else if (hasExplicitSource) {
        permissions[action] = false;
      } else {
        permissions[action] = defaultToView ? action === "view" : false;
      }
    });

    const actionPermissions: Record<string, boolean> = {};
    def.catalogPermissions.forEach((perm) => {
      const cleanKey = perm.actionKey.toLowerCase().trim();
      const explicit = indexed.explicitActionStates.get(cleanKey);
      if (explicit !== undefined) {
        actionPermissions[cleanKey] = Boolean(explicit);
        const mappedVerb = deriveActionVerb(cleanKey, perm.name);
        if (mappedVerb && !isFullAccess && explicit === true && permissions[mappedVerb] === undefined) {
          permissions[mappedVerb] = true;
        }
      } else if (isFullAccess) {
        actionPermissions[cleanKey] = true;
      } else {
        const mappedVerb = deriveActionVerb(cleanKey, perm.name);
        if (mappedVerb && permissions[mappedVerb] !== undefined) {
          actionPermissions[cleanKey] = Boolean(permissions[mappedVerb]);
        } else {
          actionPermissions[cleanKey] = false;
        }
      }
    });

    return {
      module: def.module,
      subText: def.subText,
      allowedActions: def.allowedActions,
      permissions,
      actionPermissions,
      catalogPermissions: def.catalogPermissions,
    };
  });
}

/**
 * Strip UI-only catalog metadata before saving PermissionTemplate.modules or User.customPermissions.
 */
export function serializeModulePermissionsPayload(modules: any[]) {
  return (modules || []).map((m) => ({
    module: m.module,
    subText: m.subText,
    allowedActions: m.allowedActions,
    permissions: m.permissions || {},
    ...(m.actionPermissions && Object.keys(m.actionPermissions).length > 0
      ? { actionPermissions: m.actionPermissions }
      : {}),
  }));
}

export function toggleModuleVerbInDefs<T extends {
  module: string;
  allowedActions: ActionVerb[];
  permissions: Partial<Record<ActionVerb, boolean>>;
  actionPermissions?: Record<string, boolean>;
  catalogPermissions?: Array<{ actionKey: string; name?: string }>;
}>(list: T[], moduleName: string, action: ActionVerb): T[] {
  return list.map((item) => {
    if (item.module !== moduleName) return item;
    const catalog = item.catalogPermissions || [];
    const matching = catalog.filter(
      (p) => deriveActionVerb(p.actionKey, p.name) === action
    );
    const currentState =
      matching.length > 0
        ? matching.every((p) => item.actionPermissions?.[p.actionKey])
        : Boolean(item.permissions[action]);
    const nextState = !currentState;

    const updatedActionPerms = { ...(item.actionPermissions || {}) };
    matching.forEach((p) => {
      updatedActionPerms[p.actionKey] = nextState;
    });

    return {
      ...item,
      permissions: { ...item.permissions, [action]: nextState },
      actionPermissions: updatedActionPerms,
    };
  });
}

export function toggleModuleActionKeyInDefs<T extends {
  module: string;
  allowedActions: ActionVerb[];
  permissions: Partial<Record<ActionVerb, boolean>>;
  actionPermissions?: Record<string, boolean>;
  catalogPermissions?: Array<{ actionKey: string; name?: string }>;
}>(list: T[], moduleName: string, actionKey: string): T[] {
  const cleanKey = (actionKey || "").toLowerCase().trim();
  return list.map((item) => {
    if (item.module !== moduleName) return item;
    const catalog = item.catalogPermissions || [];
    const updatedActionPerms = { ...(item.actionPermissions || {}) };
    const nextVal = !updatedActionPerms[cleanKey];
    updatedActionPerms[cleanKey] = nextVal;

    const targetMeta = catalog.find((p) => p.actionKey === cleanKey);
    const mappedVerb = deriveActionVerb(cleanKey, targetMeta?.name);
    const updatedPerms = { ...item.permissions };

    if (mappedVerb) {
      const sameVerbKeys = catalog.filter(
        (p) => deriveActionVerb(p.actionKey, p.name) === mappedVerb
      );
      if (sameVerbKeys.length > 0) {
        updatedPerms[mappedVerb] = sameVerbKeys.every(
          (p) => updatedActionPerms[p.actionKey]
        );
      } else {
        updatedPerms[mappedVerb] = nextVal;
      }
    }

    return {
      ...item,
      permissions: updatedPerms,
      actionPermissions: updatedActionPerms,
    };
  });
}

export function toggleAllModulePermissionsInDefs<T extends {
  module: string;
  allowedActions: ActionVerb[];
  permissions: Partial<Record<ActionVerb, boolean>>;
  actionPermissions?: Record<string, boolean>;
  catalogPermissions?: Array<{ actionKey: string; name?: string }>;
}>(list: T[], moduleName: string): T[] {
  return list.map((item) => {
    if (item.module !== moduleName) return item;
    const catalog = item.catalogPermissions || [];
    const allCatalogSelected =
      catalog.length > 0 && catalog.every((p) => item.actionPermissions?.[p.actionKey]);
    const allVerbsSelected =
      item.allowedActions.length > 0 &&
      item.allowedActions.every((a) => item.permissions[a]);
    const isCurrentlyAll =
      catalog.length > 0 ? allCatalogSelected && allVerbsSelected : allVerbsSelected;
    const nextVal = !isCurrentlyAll;

    const updatedPerms = { ...item.permissions };
    item.allowedActions.forEach((a) => {
      updatedPerms[a] = nextVal;
    });
    const updatedActionPerms = { ...(item.actionPermissions || {}) };
    catalog.forEach((p) => {
      updatedActionPerms[p.actionKey] = nextVal;
    });

    return {
      ...item,
      permissions: updatedPerms,
      actionPermissions: updatedActionPerms,
    };
  });
}

export function getModuleGrantedTotal(mod: {
  allowedActions: ActionVerb[];
  permissions: Partial<Record<ActionVerb, boolean>>;
  actionPermissions?: Record<string, boolean>;
  catalogPermissions?: Array<{ actionKey: string }>;
}): { granted: number; total: number } {
  const catalog = mod.catalogPermissions || [];
  if (catalog.length > 0) {
    const granted = catalog.filter((p) => Boolean(mod.actionPermissions?.[p.actionKey])).length;
    return { granted, total: catalog.length };
  }
  const granted = mod.allowedActions.filter((a) => Boolean(mod.permissions[a])).length;
  return { granted, total: mod.allowedActions.length };
}

export function getUserRoleClassification(user: any, activePanel?: string | null) {
  const roleStr = `${user?.designation || ""} ${user?.roleTemplate || ""} ${user?.permissionTemplate?.name || ""} ${user?.role || ""}`.toLowerCase();
  const panel = String(activePanel || "").toUpperCase();

  const isTelecaller =
    panel === "TELECALLER" ||
    roleStr.includes("telecaller") ||
    roleStr.includes("telecall");

  const isCounselor =
    !isTelecaller &&
    (panel === "COUNSELOR" ||
      roleStr.includes("counselor") ||
      roleStr.includes("councellor") ||
      roleStr.includes("counsel"));

  const isSuperAdmin =
    !isTelecaller &&
    !isCounselor &&
    Boolean(
      panel === "SUPER_ADMIN" ||
        panel === "CRAFZIO_ADMIN" ||
        user?.isSuperAdmin ||
        user?.isPlatformOwner ||
        roleStr.includes("super admin") ||
        roleStr.includes("superadmin") ||
        roleStr.includes("organization admin") ||
        roleStr.includes("org admin") ||
        roleStr.includes("crafzio") ||
        user?.email === "admin@vtech.com"
    );

  const isBranchAdmin =
    !isTelecaller &&
    !isCounselor &&
    !isSuperAdmin &&
    Boolean(
      panel === "BRANCH_ADMIN" ||
        roleStr.includes("branch admin") ||
        roleStr.includes("branch manager")
    );

  return {
    isTelecaller,
    isCounselor,
    isSuperAdmin,
    isBranchAdmin,
    isAdmin: isBranchAdmin || isSuperAdmin,
  };
}
