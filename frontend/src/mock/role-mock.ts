// ─── Permission Action Types ─────────────────────────────────────────────────
// Each module only exposes the actions that logically apply to it.
// E.g. Dashboard only has View/Export, Finance has View/Approve/Export, etc.

export type PermissionAction =
  | "view"
  | "create"
  | "edit"
  | "delete"
  | "assign"
  | "approve"
  | "export"
  | "print";

export interface CatalogActionPermission {
  id: string;
  name: string;
  actionKey: string;
  description?: string;
  status?: string;
  isDefault?: boolean;
}

// Per-module definition: which actions are applicable (to show columns),
// and what value they default to.
export interface ModulePermissionDef {
  module: string;
  subText: string;
  // Only the allowed actions for this module appear as columns
  allowedActions: PermissionAction[];
  // Current state for each allowed action
  permissions: Partial<Record<PermissionAction, boolean>>;
  // Granular DB actionKey toggles (e.g. { "documents.verify": true, "documents.reject": false })
  actionPermissions?: Record<string, boolean>;
  // Active catalog permission items loaded from DB for expandable UI controls
  catalogPermissions?: CatalogActionPermission[];
}

export interface PermissionTemplate {
  id: string;
  name: string;
  description: string;
  color: string;
  totalModules: number;
  usersAssigned: number;
  status: "Active" | "Inactive";
  createdBy: string;
  updatedOn: string;
  modules: ModulePermissionDef[];
}

// ─── Smart Module Definitions ─────────────────────────────────────────────────
// Only expose the actions that make sense per module.

export const SMART_MODULE_DEFS: Omit<ModulePermissionDef, "permissions">[] = [
  {
    module: "Dashboard",
    subText: "Overview & KPI analytics",
    allowedActions: ["view", "export"]
  },
  {
    module: "WhatsApp",
    subText: "Official WhatsApp messaging, templates & contacts",
    allowedActions: ["view", "create", "edit", "delete", "assign", "export"]
  },
  {
    module: "User Management",
    subText: "Staff accounts, password resets & access control",
    allowedActions: ["view", "create", "edit", "delete", "assign", "approve"]
  },
  {
    module: "Lead Management",
    subText: "Lead capture, assignment, timeline & bulk entry",
    allowedActions: ["view", "create", "edit", "delete", "assign", "export"]
  },
  {
    module: "Admissions",
    subText: "Application, approvals & enrollment portal",
    allowedActions: ["view", "create", "edit", "delete", "approve", "export", "print"]
  },
  {
    module: "Students",
    subText: "Enrolled student directory, ID cards & history",
    allowedActions: ["view", "create", "edit", "delete", "export", "print"]
  },
  {
    module: "Finance",
    subText: "Fee payments, ledger, refunds & receipts",
    allowedActions: ["view", "create", "edit", "approve", "export", "print"]
  },
  {
    module: "Reports & Analytics",
    subText: "Performance analytics & exportable reports",
    allowedActions: ["view", "export", "print"]
  },
  {
    module: "Masters",
    subText: "Courses, batches, fee structures & org masters",
    allowedActions: ["view", "create", "edit", "delete", "approve", "export"]
  },
  {
    module: "Follow-ups",
    subText: "Call & task scheduling",
    allowedActions: ["view", "create", "edit", "delete"]
  },
  {
    module: "Counseling",
    subText: "Session notes & scheduling",
    allowedActions: ["view", "create", "edit", "assign"]
  },
  {
    module: "Documents",
    subText: "Uploaded files & certificates",
    allowedActions: ["view", "create", "delete", "export"]
  },
  {
    module: "Tasks & Calendar",
    subText: "Schedule & task tracking",
    allowedActions: ["view", "create", "edit", "delete", "assign"]
  },
  {
    module: "Meetings",
    subText: "Campus visits & demos",
    allowedActions: ["view", "create", "edit", "delete"]
  },
  {
    module: "Roles & Permissions",
    subText: "Templates & matrix configuration",
    allowedActions: ["view", "create", "edit", "delete", "assign", "approve"]
  },
  {
    module: "Branch Settings",
    subText: "Branch & system configuration",
    allowedActions: ["view", "edit"]
  }
];

// Helper: build a full module permissions map with given allow-list
function buildModulePerms(
  allowedModules: string[],
  extraPerms: Record<string, Partial<Record<PermissionAction, boolean>>>
): ModulePermissionDef[] {
  return SMART_MODULE_DEFS.map((def) => {
    const isAllowed = allowedModules.includes(def.module);
    const overrides = extraPerms[def.module] || {};
    const perms: Partial<Record<PermissionAction, boolean>> = {};
    def.allowedActions.forEach((action) => {
      if (isAllowed) {
        perms[action] = overrides[action] !== undefined ? overrides[action] : true;
      } else {
        perms[action] = false;
      }
    });
    return { ...def, permissions: perms };
  });
}

// ─── Permission Templates ─────────────────────────────────────────────────────
export const mockPermissionTemplates: PermissionTemplate[] = [];

// Legacy compatibility export for user-permission-matrix
export const MOCK_SYSTEM_MODULES = SMART_MODULE_DEFS.map((d) => ({
  module: d.module,
  subText: d.subText
}));

export interface ModulePermission {
  module: string;
  subText: string;
  view: boolean;
  create: boolean;
  edit: boolean;
  delete: boolean;
  assign: boolean;
  approve: boolean;
  export: boolean;
  print: boolean;
}
