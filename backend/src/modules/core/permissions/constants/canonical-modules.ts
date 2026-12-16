export const CANONICAL_MODULE_IDS = [
  'dashboard',
  'leads',
  'followups',
  'counseling',
  'meetings',
  'admissions',
  'students',
  'finance',
  'documents',
  'tasks',
  'reports',
  'whatsapp',
  'masters',
  'users',
  'roles',
  'branches',
  'settings',
  'integrations',
] as const;

export type CanonicalModuleId = (typeof CANONICAL_MODULE_IDS)[number];

/**
 * Business modules that represent actual CRM feature domains (distinct from the generic
 * dashboard landing container and administrative-only helpers). Used to determine whether
 * a non-admin user has zero business-module visibility ("Access Restricted" state).
 */
export const BUSINESS_DASHBOARD_MODULE_IDS: readonly CanonicalModuleId[] = [
  'leads',
  'followups',
  'counseling',
  'meetings',
  'admissions',
  'students',
  'finance',
  'documents',
  'tasks',
  'reports',
  'whatsapp',
] as const;

export interface CanonicalModuleDefinition {
  id: CanonicalModuleId;
  displayName: string;
  effectiveModuleKey: string;
  defaultViewPermission: string;
  isBusinessModule: boolean;
}

export const CANONICAL_MODULE_CATALOG: Record<CanonicalModuleId, CanonicalModuleDefinition> = {
  dashboard: {
    id: 'dashboard',
    displayName: 'Dashboard',
    effectiveModuleKey: 'dashboard',
    defaultViewPermission: 'dashboard.view',
    isBusinessModule: false,
  },
  leads: {
    id: 'leads',
    displayName: 'Lead Management',
    effectiveModuleKey: 'leads',
    defaultViewPermission: 'leads.view',
    isBusinessModule: true,
  },
  followups: {
    id: 'followups',
    displayName: 'Follow-ups',
    effectiveModuleKey: 'follow-ups',
    defaultViewPermission: 'followups.view',
    isBusinessModule: true,
  },
  counseling: {
    id: 'counseling',
    displayName: 'Counseling',
    effectiveModuleKey: 'counseling',
    defaultViewPermission: 'counseling.view',
    isBusinessModule: true,
  },
  meetings: {
    id: 'meetings',
    displayName: 'Meetings',
    effectiveModuleKey: 'meetings',
    defaultViewPermission: 'meetings.view',
    isBusinessModule: true,
  },
  admissions: {
    id: 'admissions',
    displayName: 'Admissions',
    effectiveModuleKey: 'admissions',
    defaultViewPermission: 'admissions.view',
    isBusinessModule: true,
  },
  students: {
    id: 'students',
    displayName: 'Students',
    effectiveModuleKey: 'students',
    defaultViewPermission: 'students.view',
    isBusinessModule: true,
  },
  finance: {
    id: 'finance',
    displayName: 'Finance',
    effectiveModuleKey: 'finance',
    defaultViewPermission: 'finance.view',
    isBusinessModule: true,
  },
  documents: {
    id: 'documents',
    displayName: 'Documents',
    effectiveModuleKey: 'documents',
    defaultViewPermission: 'documents.view',
    isBusinessModule: true,
  },
  tasks: {
    id: 'tasks',
    displayName: 'Tasks & Calendar',
    effectiveModuleKey: 'tasks & calendar',
    defaultViewPermission: 'tasks.view',
    isBusinessModule: true,
  },
  reports: {
    id: 'reports',
    displayName: 'Reports & Analytics',
    effectiveModuleKey: 'reports',
    defaultViewPermission: 'reports.view',
    isBusinessModule: true,
  },
  whatsapp: {
    id: 'whatsapp',
    displayName: 'WhatsApp',
    effectiveModuleKey: 'whatsapp',
    defaultViewPermission: 'whatsapp.view',
    isBusinessModule: true,
  },
  masters: {
    id: 'masters',
    displayName: 'Masters',
    effectiveModuleKey: 'masters',
    defaultViewPermission: 'masters.view',
    isBusinessModule: false,
  },
  users: {
    id: 'users',
    displayName: 'User Management',
    effectiveModuleKey: 'user management',
    defaultViewPermission: 'users.view',
    isBusinessModule: false,
  },
  roles: {
    id: 'roles',
    displayName: 'Roles & Permissions',
    effectiveModuleKey: 'roles & permissions',
    defaultViewPermission: 'roles.view',
    isBusinessModule: false,
  },
  branches: {
    id: 'branches',
    displayName: 'Branches',
    effectiveModuleKey: 'branches',
    defaultViewPermission: 'branches.view',
    isBusinessModule: false,
  },
  settings: {
    id: 'settings',
    displayName: 'Branch Settings',
    effectiveModuleKey: 'branch settings',
    defaultViewPermission: 'settings.view',
    isBusinessModule: false,
  },
  integrations: {
    id: 'integrations',
    displayName: 'Integrations',
    effectiveModuleKey: 'integrations',
    defaultViewPermission: 'integrations.view',
    isBusinessModule: false,
  },
};

/**
 * Exact canonical identifier mapping (no substring or marketing-text keyword matching).
 * Maps both canonical module IDs, EffectivePermissionsService module keys, and exact SystemModule names.
 */
export const EXACT_CANONICAL_MODULE_MAP: ReadonlyMap<string, CanonicalModuleId> = new Map<
  string,
  CanonicalModuleId
>([
  ['dashboard', 'dashboard'],
  ['leads', 'leads'],
  ['lead', 'leads'],
  ['lead management', 'leads'],
  ['followups', 'followups'],
  ['followup', 'followups'],
  ['follow-ups', 'followups'],
  ['follow-up', 'followups'],
  ['counseling', 'counseling'],
  ['meetings', 'meetings'],
  ['meeting', 'meetings'],
  ['admissions', 'admissions'],
  ['admission', 'admissions'],
  ['students', 'students'],
  ['student', 'students'],
  ['finance', 'finance'],
  ['documents', 'documents'],
  ['document', 'documents'],
  ['tasks', 'tasks'],
  ['tasks & calendar', 'tasks'],
  ['tasks-calendar', 'tasks'],
  ['reports', 'reports'],
  ['reports & analytics', 'reports'],
  ['whatsapp', 'whatsapp'],
  ['communication', 'whatsapp'],
  ['masters', 'masters'],
  ['academic masters', 'masters'],
  ['users', 'users'],
  ['user management', 'users'],
  ['roles', 'roles'],
  ['roles & permissions', 'roles'],
  ['branches', 'branches'],
  ['branch management', 'branches'],
  ['settings', 'settings'],
  ['branch settings', 'settings'],
  ['branch-settings', 'settings'],
  ['organization settings', 'settings'],
  ['integrations', 'integrations'],
]);

export function resolveCanonicalModuleId(rawModuleKey: string | null | undefined): CanonicalModuleId | null {
  if (!rawModuleKey || typeof rawModuleKey !== 'string') return null;
  const clean = rawModuleKey.toLowerCase().trim();
  return EXACT_CANONICAL_MODULE_MAP.get(clean) || null;
}

export type SubscriptionEntitlementMode =
  | 'PLATFORM_EXEMPT'
  | 'LEGACY_PRESERVED'
  | 'LEGACY_NO_SUBSCRIPTION'
  | 'EXPLICIT_ENTITLEMENTS'
  | 'SUBSCRIPTION_INACTIVE';

export interface SubscriptionEntitlementResult {
  mode: SubscriptionEntitlementMode;
  isRestricted: boolean;
  status: string | null;
  planId: string | null;
  planName: string | null;
  entitledModules: CanonicalModuleId[];
  restrictedModules: CanonicalModuleId[];
  entitledSet: Set<CanonicalModuleId>;
}

/**
 * Resolves explicit canonical module entitlements strictly without fuzzy keyword matching.
 * Returns null if `rawEntitlements` is null/undefined (indicating a legacy plan whose
 * existing CRM module access must remain preserved).
 */
export function parseExplicitCanonicalEntitlements(
  rawEntitlements: unknown,
): { provided: boolean; validModules: CanonicalModuleId[]; invalidEntries: string[] } {
  if (rawEntitlements === null || rawEntitlements === undefined) {
    return { provided: false, validModules: [], invalidEntries: [] };
  }

  let parsed = rawEntitlements;
  if (typeof parsed === 'string') {
    try {
      parsed = JSON.parse(parsed);
    } catch {
      return { provided: true, validModules: [], invalidEntries: [parsed as string] };
    }
  }

  const validSet = new Set<CanonicalModuleId>();
  const invalidEntries: string[] = [];

  if (Array.isArray(parsed)) {
    for (const item of parsed) {
      if (typeof item !== 'string') {
        invalidEntries.push(String(item));
        continue;
      }
      const resolved = resolveCanonicalModuleId(item);
      if (resolved) {
        validSet.add(resolved);
      } else if (item.trim()) {
        invalidEntries.push(item);
      }
    }
    return { provided: true, validModules: Array.from(validSet), invalidEntries };
  }

  if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    if (Array.isArray(obj.modules)) {
      return parseExplicitCanonicalEntitlements(obj.modules);
    }
    for (const [key, enabled] of Object.entries(obj)) {
      if (typeof enabled !== 'boolean') continue;
      const resolved = resolveCanonicalModuleId(key);
      if (resolved) {
        if (enabled) validSet.add(resolved);
      } else if (key.trim()) {
        invalidEntries.push(key);
      }
    }
    return { provided: true, validModules: Array.from(validSet), invalidEntries };
  }

  return { provided: true, validModules: [], invalidEntries: [String(rawEntitlements)] };
}
