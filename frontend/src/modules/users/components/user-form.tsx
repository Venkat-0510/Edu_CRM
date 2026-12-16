"use client";

import React, { useState, useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import {
  X,
  ChevronRight,
  ChevronLeft,
  Save,
  Upload,
  Calendar,
  User,
  CheckCircle2,
  Eye,
  EyeOff,
  Shield,
  Building2,
  Briefcase,
  Lock,
  Sparkles,
  Info
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  UserRecord,
  MOCK_ROLES
} from "@/mock/user-mock";
import {
  SMART_MODULE_DEFS,
  ModulePermissionDef,
  PermissionAction,
  mockPermissionTemplates
} from "@/mock/role-mock";
import { Search, RotateCcw, ChevronDown, ChevronUp } from "lucide-react";
import { MatrixCheckbox, GranularActionsPanel } from "@/modules/permissions/roles/permission-checkbox";
import { apiFetch } from "@/lib/api-client";
import { useCRMStore } from "@/store/use-crm-store";
import { useSystemBranches } from "@/lib/use-system-branches";
import {
  arePermissionsDifferentFromTemplate,
  buildModuleDefsFromCatalog,
  applyPermissionSourceToDefs,
  serializeModulePermissionsPayload,
  toggleModuleVerbInDefs,
  toggleModuleActionKeyInDefs,
  toggleAllModulePermissionsInDefs,
  getModuleGrantedTotal,
  deriveActionVerb,
} from "@/lib/use-permissions";

const buildPermissionsFromModules = (
  baseModules: ModulePermissionDef[],
  sourcePermissions?: any,
  isFullAccess = false
): ModulePermissionDef[] => {
  const normalizedBase = (baseModules || []).map((m) => ({
    module: m.module,
    subText: m.subText,
    allowedActions: m.allowedActions,
    catalogPermissions: (m.catalogPermissions || []).map((p) => ({
      id: p.id,
      name: p.name,
      actionKey: p.actionKey,
      description: p.description,
      status: p.status,
      isDefault: p.isDefault,
    })),
  }));
  return applyPermissionSourceToDefs(normalizedBase, sourcePermissions, {
    isFullAccess,
    defaultToView: false,
  }) as ModulePermissionDef[];
};

const ACTION_META: Record<PermissionAction, { label: string; activeColor: string }> = {
  view:    { label: "View",    activeColor: "bg-indigo-600 border-indigo-600 text-white shadow-sm" },
  create:  { label: "Create",  activeColor: "bg-emerald-600 border-emerald-600 text-white shadow-sm" },
  edit:    { label: "Edit",    activeColor: "bg-amber-500 border-amber-500 text-white shadow-sm" },
  delete:  { label: "Delete",  activeColor: "bg-rose-600 border-rose-600 text-white shadow-sm" },
  assign:  { label: "Assign",  activeColor: "bg-purple-600 border-purple-600 text-white shadow-sm" },
  approve: { label: "Approve", activeColor: "bg-teal-600 border-teal-600 text-white shadow-sm" },
  export:  { label: "Export",  activeColor: "bg-sky-600 border-sky-600 text-white shadow-sm" },
  print:   { label: "Print",   activeColor: "bg-slate-700 border-slate-700 text-white shadow-sm" }
};

interface UserFormInput {
  employeeId: string;
  firstName: string;
  lastName: string;
  email: string;
  mobile: string;
  alternateMobile?: string;
  gender: string;
  dateOfBirth?: string;
  profilePhoto?: string;
  organization: string;
  branch: string;
  designation: string;
  username: string;
  password?: string;
  confirmPassword?: string;
  sendWelcomeEmail: boolean;
  forcePasswordChange: boolean;
  status: "Active" | "Inactive";
  roleTemplate: string;
  joiningDate?: string;
}

interface UserFormProps {
  userToEdit?: UserRecord | null;
  defaultRole?: string;
  onViewChange: (view: string) => void;
  onSave: (user: any) => Promise<boolean> | void;
}

export function UserForm({ userToEdit, defaultRole, onViewChange, onSave }: UserFormProps) {
  const isEdit = !!userToEdit;
  const [currentStep, setCurrentStep] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [profilePhotoUrl, setProfilePhotoUrl] = useState<string>(
    userToEdit?.profilePhoto || ""
  );
  // Custom Permissions Modal State
  const [isCustomPermModalOpen, setIsCustomPermModalOpen] = useState(false);
  const [hasCustomOverrides, setHasCustomOverrides] = useState<boolean>(() => {
    return Boolean(userToEdit?.customPermissions && Array.isArray(userToEdit.customPermissions) && userToEdit.customPermissions.length > 0);
  });
  const [templateItems, setTemplateItems] = useState<Array<{ id?: string; name: string }>>([]);
  const [templateOptions, setTemplateOptions] = useState<string[]>(MOCK_ROLES);
  const [permSearchQuery, setPermSearchQuery] = useState("");
  const [expandedPermModules, setExpandedPermModules] = useState<Set<string>>(new Set());
  const [activeSystemModules, setActiveSystemModules] = useState<ModulePermissionDef[]>([]);
  const [backendTemplatesList, setBackendTemplatesList] = useState<any[]>([]);
  const [templatesLoaded, setTemplatesLoaded] = useState(false);

  const resolveTemplateByName = React.useCallback(
    (roleName?: string, templatesOverride?: any[]) => {
      const target = (roleName || "").toLowerCase().trim();
      if (!target) return undefined;
      const list = templatesOverride || backendTemplatesList;

      const matchedBackend = list.find(
        (t: any) => (t.name || "").toLowerCase().trim() === target
      );
      if (matchedBackend) return matchedBackend;

      if (typeof window !== "undefined") {
        try {
          const sysStored = JSON.parse(localStorage.getItem("system_permission_templates") || "[]");
          const crmStored = JSON.parse(localStorage.getItem("crm_permission_templates") || "[]");
          const combinedStored = [
            ...(Array.isArray(sysStored) ? sysStored : []),
            ...(Array.isArray(crmStored) ? crmStored : []),
          ];
          const matchedLocal = combinedStored.find(
            (t: any) => ((t.name || t.roleTemplate) || "").toLowerCase().trim() === target
          );
          if (matchedLocal) return matchedLocal;
        } catch (e) {}
      }

      return mockPermissionTemplates.find((t) => t.name.toLowerCase().trim() === target);
    },
    [backendTemplatesList]
  );

  useEffect(() => {
    const loadTemplates = async () => {
      let apiItems: Array<{ id?: string; name: string }> = [];
      try {
        const res = await apiFetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/permission-templates?limit=100`).catch(() => null);
        if (res && res.ok) {
          const json = await res.json().catch(() => null);
          if (json && json.success && json.data && json.data.items) {
            apiItems = json.data.items
              .filter((t: any) => Boolean(t?.name) && (!t.status || t.status === "ACTIVE"))
              .map((t: any) => ({ id: t.id, name: String(t.name).trim() }));
          }
        }
      } catch (e) {
        console.error("Could not fetch permission templates for user form:", e);
      }

      let localItems: Array<{ id?: string; name: string }> = [];
      if (typeof window !== "undefined") {
        try {
          const sysStored = JSON.parse(localStorage.getItem("system_permission_templates") || "[]");
          const crmStored = JSON.parse(localStorage.getItem("crm_permission_templates") || "[]");
          const combinedStored = [...(Array.isArray(sysStored) ? sysStored : []), ...(Array.isArray(crmStored) ? crmStored : [])];
          localItems = combinedStored
            .map((t: any) => ({ id: t.id, name: String(t.name || t.roleTemplate || "").trim() }))
            .filter((t: any) => Boolean(t.name));
        } catch (e) {
          // Fallback
        }
      }

      // Deduplicate case-insensitively while prioritizing authoritative live backend templates
      const dedupedItems: Array<{ id?: string; name: string }> = [];
      const seenNames = new Set<string>();
      const pushUniqueItem = (item: { id?: string; name: string }) => {
        const key = item.name.trim().toLowerCase();
        if (!key || seenNames.has(key)) return;
        seenNames.add(key);
        dedupedItems.push({ id: item.id, name: item.name.trim() });
      };

      if (apiItems.length > 0) {
        apiItems.forEach(pushUniqueItem);
      } else {
        localItems.forEach(pushUniqueItem);
        MOCK_ROLES.forEach((name) => pushUniqueItem({ name }));
      }

      setTemplateItems(dedupedItems);

      const optionList: string[] = dedupedItems.map((t) => t.name);
      const editRole = (userToEdit?.roleTemplate || "").trim();
      if (editRole && !optionList.some((name) => name.toLowerCase() === editRole.toLowerCase())) {
        optionList.push(editRole);
      }
      if (optionList.length > 0) {
        setTemplateOptions(optionList);
      }
    };

    loadTemplates();
    if (typeof window !== "undefined") {
      window.addEventListener("permission_templates_updated", loadTemplates);
      window.addEventListener("storage", loadTemplates);
      return () => {
        window.removeEventListener("permission_templates_updated", loadTemplates);
        window.removeEventListener("storage", loadTemplates);
      };
    }
  }, [userToEdit]);

  useEffect(() => {
    const loadModulesAndTemplates = async () => {
      let apiItems: any[] | null = null;
      try {
        const res = await apiFetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/system-modules?limit=200`).catch(() => null);
        if (res && res.ok) {
          const json = await res.json().catch(() => null);
          if (json && json.success && json.data && json.data.items) {
            apiItems = json.data.items;
          }
        }
      } catch (e) {
        console.error("Could not fetch system modules for user form:", e);
      }

      const activeModulesDefs = buildModuleDefsFromCatalog(apiItems).map((d) => ({
        ...d,
        permissions: {},
        actionPermissions: {},
      })) as ModulePermissionDef[];
      setActiveSystemModules(activeModulesDefs);

      // Fetch permission templates
      let loadedTemplates: any[] = [];
      try {
        const tplRes = await apiFetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/permission-templates?limit=100`).catch(() => null);
        if (tplRes && tplRes.ok) {
          const tplJson = await tplRes.json().catch(() => null);
          if (tplJson && tplJson.success && tplJson.data && tplJson.data.items) {
            loadedTemplates = tplJson.data.items;
            setBackendTemplatesList(loadedTemplates);
          }
        }
      } catch (e) {
        console.error("Could not fetch permission templates:", e);
      } finally {
        setTemplatesLoaded(true);
      }

      // Build initial customPermissions strictly based on active system modules & template comparison
      const initRoleName = userToEdit?.roleTemplate || defaultRole || "";
      const isBranchAdmin = initRoleName.toLowerCase().includes("branch admin");
      const matchedTpl = resolveTemplateByName(initRoleName, loadedTemplates);
      const tplModules = matchedTpl?.modules;

      const existingCustom =
        userToEdit?.customPermissions && Array.isArray(userToEdit.customPermissions) && userToEdit.customPermissions.length > 0
          ? userToEdit.customPermissions
          : undefined;
      const isFullBranchAdmin = isBranchAdmin && (!matchedTpl || !tplModules || tplModules.length <= 4);

      if (existingCustom) {
        const diff = arePermissionsDifferentFromTemplate(existingCustom, tplModules ?? [], isFullBranchAdmin);
        setHasCustomOverrides(diff.isCustomized);
        if (diff.isCustomized) {
          setCustomPermissions(buildPermissionsFromModules(activeModulesDefs, existingCustom, false));
          return;
        }
      } else {
        setHasCustomOverrides(false);
      }

      if (isFullBranchAdmin) {
        setCustomPermissions(buildPermissionsFromModules(activeModulesDefs, undefined, true));
      } else {
        setCustomPermissions(buildPermissionsFromModules(activeModulesDefs, tplModules ?? [], false));
      }
    };

    loadModulesAndTemplates();
  }, [userToEdit]);

  const initialRole = userToEdit?.roleTemplate || defaultRole || "";
  const isInitialBranchAdmin = (initialRole || "").toLowerCase().includes("branch admin");

  const [customPermissions, setCustomPermissions] = useState<ModulePermissionDef[]>(() => {
    const baseMods = SMART_MODULE_DEFS.map((d) => ({ ...d, permissions: {} }));
    if (userToEdit?.customPermissions && Array.isArray(userToEdit.customPermissions)) {
      return buildPermissionsFromModules(baseMods, userToEdit.customPermissions as any, false);
    }
    return buildPermissionsFromModules(baseMods, isInitialBranchAdmin ? undefined : [], isInitialBranchAdmin);
  });

  const handleToggleCustomAction = (moduleName: string, action: PermissionAction) => {
    setCustomPermissions((prev) => toggleModuleVerbInDefs(prev, moduleName, action));
  };

  const handleToggleCustomActionKey = (moduleName: string, actionKey: string) => {
    setCustomPermissions((prev) => toggleModuleActionKeyInDefs(prev, moduleName, actionKey));
  };

  const handleToggleAllCustomAction = (moduleName: string) => {
    setCustomPermissions((prev) => toggleAllModulePermissionsInDefs(prev, moduleName));
  };

  const handleToggleExpandPermModule = (moduleName: string) => {
    setExpandedPermModules((prev) => {
      const next = new Set(prev);
      if (next.has(moduleName)) next.delete(moduleName);
      else next.add(moduleName);
      return next;
    });
  };

  const { branches: sysBranches } = useSystemBranches();
  const { organizations, activePanel, selectedBranchId, user } = useCRMStore();

  const dbBranches = React.useMemo(() => {
    const list: Array<{ id: string; name: string; code?: string }> = [];
    const seenKeys = new Set<string>();

    const addBranch = (id?: string, name?: string, code?: string) => {
      if (!name) return;
      const cleanName = String(name).split("(")[0].trim();
      if (!cleanName || cleanName === "All Branches" || cleanName === "branch-all" || cleanName.toLowerCase().includes("all branches")) return;
      const key = cleanName.toLowerCase();
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        list.push({ id: id || cleanName, name: cleanName, code });
      }
    };

    if (Array.isArray(sysBranches)) {
      sysBranches.forEach((b: any) => {
        addBranch(b.id || b.code, b.branchName || b.name, b.code);
      });
    }

    const storeList = organizations[0]?.branches || [];
    if (Array.isArray(storeList)) {
      storeList.forEach((b: any) => {
        addBranch(b.id, b.name || b.branchName, b.code);
      });
    }

    // Ensure core institution branches are always mapped with their correct DB IDs
    addBranch("7f97645c-3139-4f3d-b213-f7d2c4305305", "VVFGC", "VG1");
    addBranch("d4c55123-12d7-4823-84a0-62e4aef67a31", "VSFGC", "VG2");
    addBranch("7f258702-b58d-4e7c-b08f-710c359250aa", "V-TECH SOLUTIONS", "VG3");

    if (user?.branchName) {
      addBranch(user.branchId || "7f258702-b58d-4e7c-b08f-710c359250aa", user.branchName);
    }

    return list;
  }, [sysBranches, organizations, user?.branchName, user?.branchId]);

  const isSuperAdmin =
    activePanel === "SUPER_ADMIN" ||
    (activePanel as string) === "superadmin" ||
    user?.email === "admin@vtech.com" ||
    (user?.role || "").toLowerCase().includes("super") ||
    (user?.roleTemplate || "").toLowerCase().includes("super") ||
    (user?.designation || "").toLowerCase().includes("super") ||
    (user?.designation || "").toLowerCase().includes("organization admin");

  // Determine Branch Admin context and multi-branch access permissions
  const userAllowedBranchIds = user?.allowedBranches || [];
  const hasMultiBranchAccess = userAllowedBranchIds.length > 1;

  // Lock branch selection if logged-in user is NOT Super Admin
  const isBranchLocked = !isSuperAdmin;

  // Comprehensive branch identifier matcher (supports UUID, Code, Full Name, Short Name)
  const matchBranchInList = React.useCallback(
    (identifier: any, list: Array<{ id: string; name: string; code?: string }>) => {
      if (!identifier) return null;
      const str = String(identifier).trim();
      if (!str || str === "branch-all" || str.toLowerCase() === "all branches") return null;
      const lower = str.toLowerCase();

      // 1. Exact ID match
      let found = list.find((b) => b.id === str);
      if (found) return found;

      // 2. Exact Code match
      found = list.find((b) => b.code && b.code.toLowerCase() === lower);
      if (found) return found;

      // 3. Exact Name match
      found = list.find((b) => b.name.toLowerCase() === lower);
      if (found) return found;

      // 4. Specific known mappings for V-TECH SOLUTIONS
      if (
        lower === "7f258702-b58d-4e7c-b08f-710c359250aa" ||
        lower === "30cbc832-cff7-4e51-b566-2c4aa74aa0bc" ||
        lower.includes("v-tech") ||
        lower.includes("vtech") ||
        lower === "vg3"
      ) {
        found = list.find(
          (b) =>
            b.name.toLowerCase().includes("v-tech") ||
            b.name.toLowerCase().includes("vtech") ||
            b.id === "7f258702-b58d-4e7c-b08f-710c359250aa"
        );
        if (found) return found;
      }

      // 5. Specific known mappings for VVFGC
      if (
        lower === "7f97645c-3139-4f3d-b213-f7d2c4305305" ||
        lower === "5ef73fc7-4c86-497a-a1db-e0b3574ec6c6" ||
        lower.includes("vvfgc") ||
        lower === "vg1"
      ) {
        found = list.find(
          (b) =>
            b.name.toLowerCase().includes("vvfgc") ||
            b.id === "7f97645c-3139-4f3d-b213-f7d2c4305305"
        );
        if (found) return found;
      }

      // 6. Specific known mappings for VSFGC
      if (
        lower === "d4c55123-12d7-4823-84a0-62e4aef67a31" ||
        lower === "9522bca4-e788-4dfb-bee9-932b37f62570" ||
        lower === "90784d06-bc70-405b-8869-b3ccb462cab2" ||
        lower === "branch-vsfgc" ||
        lower.includes("vsfgc") ||
        lower === "vg2"
      ) {
        found = list.find(
          (b) =>
            b.name.toLowerCase().includes("vsfgc") ||
            b.id === "d4c55123-12d7-4823-84a0-62e4aef67a31"
        );
        if (found) return found;
      }

      // 7. Substring match
      found = list.find((b) => b.name.toLowerCase().includes(lower) || lower.includes(b.name.toLowerCase()));
      if (found) return found;

      return null;
    },
    []
  );

  // Determine the logged in admin's branch candidate from store & localStorage
  const matchedAdminBranchObj = React.useMemo(() => {
    let localStoredUser: any = null;
    if (typeof window !== "undefined") {
      try {
        localStoredUser = JSON.parse(localStorage.getItem("user") || "null");
      } catch (e) {}
    }

    const bId = user?.branchId || localStoredUser?.branchId;
    const bName = user?.branchName || localStoredUser?.branchName;
    const rawB =
      typeof user?.branch === "string"
        ? user?.branch
        : user?.branch?.branchName ||
          user?.branch?.name ||
          (typeof localStoredUser?.branch === "string"
            ? localStoredUser?.branch
            : localStoredUser?.branch?.branchName || localStoredUser?.branch?.name);
    const selB =
      selectedBranchId && selectedBranchId !== "branch-all" && selectedBranchId !== "All Branches"
        ? selectedBranchId
        : null;

    return (
      (bId && matchBranchInList(bId, dbBranches)) ||
      (bName && matchBranchInList(bName, dbBranches)) ||
      (rawB && matchBranchInList(rawB, dbBranches)) ||
      (selB && matchBranchInList(selB, dbBranches)) ||
      null
    );
  }, [user, selectedBranchId, dbBranches, matchBranchInList]);

  const defaultBranchValue = React.useMemo(() => {
    if (isEdit && userToEdit?.branch) {
      const matchEdit = matchBranchInList(userToEdit.branch, dbBranches);
      if (matchEdit) return matchEdit.id;
      return userToEdit.branch;
    }

    // Branch Admin / non-Super Admin: Strictly lock to the logged in admin's branch
    if (matchedAdminBranchObj) {
      return matchedAdminBranchObj.id;
    }

    return dbBranches[0]?.id || "7f258702-b58d-4e7c-b08f-710c359250aa";
  }, [dbBranches, isEdit, userToEdit, matchedAdminBranchObj, matchBranchInList]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const isCreatingBranchAdmin = !isEdit && defaultRole === "Branch Admin";

  const steps = [
    { id: "basic", label: "Basic Info" },
    { id: "employment", label: "Employment Info" },
    { id: "login", label: "Login & Security" },
    ...(!isCreatingBranchAdmin ? [{ id: "permission", label: "Permission" }] : []),
    { id: "review", label: "Review" }
  ];

  const activeUser = useCRMStore((state) => state.user);
  const activeOrgId = activeUser?.organizationId || "org-tenant";
  const activeOrgName = activeUser?.institutionName || activeUser?.organizationName || "My Organization";

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    trigger,
    formState: { errors }
  } = useForm<UserFormInput>({
    defaultValues: {
      employeeId: userToEdit?.employeeId || `EMP00${Math.floor(7 + Math.random() * 93)}`,
      firstName: userToEdit ? userToEdit.name.split(" ")[0] || "" : "",
      lastName: userToEdit ? userToEdit.name.split(" ").slice(1).join(" ") || "" : "",
      email: userToEdit?.email || "",
      mobile: userToEdit?.mobile || "",
      alternateMobile: userToEdit?.alternateMobile || "",
      gender: userToEdit?.gender || "Male",
      dateOfBirth: userToEdit?.dateOfBirth || "",
      profilePhoto: userToEdit?.profilePhoto || "",
      organization: activeOrgId,
      branch: defaultBranchValue,
      designation: userToEdit?.designation || "",
      username: userToEdit?.username || "",
      password: "",
      confirmPassword: "",
      sendWelcomeEmail: userToEdit?.sendWelcomeEmail ?? true,
      forcePasswordChange: userToEdit?.forcePasswordChange ?? true,
      status: userToEdit?.status || "Active",
      roleTemplate: userToEdit?.roleTemplate || defaultRole || "",
      joiningDate: userToEdit?.joiningDate || ""
    }
  });

  const selectedFormBranch = watch("branch");

  const lockedBranchObj = React.useMemo(() => {
    if (isEdit && userToEdit?.branch) {
      return matchBranchInList(userToEdit.branch, dbBranches);
    }
    if (isBranchLocked && matchedAdminBranchObj) {
      return matchedAdminBranchObj;
    }
    const currentVal = selectedFormBranch || defaultBranchValue;
    return matchBranchInList(currentVal, dbBranches);
  }, [isEdit, userToEdit, isBranchLocked, matchedAdminBranchObj, selectedFormBranch, defaultBranchValue, dbBranches, matchBranchInList]);

  const lockedBranchName =
    lockedBranchObj?.name ||
    matchedAdminBranchObj?.name ||
    user?.branchName ||
    (typeof user?.branch === "string" ? user.branch : user?.branch?.branchName || user?.branch?.name) ||
    "V-TECH SOLUTIONS";

  // Filter available branches for multi-branch permitted admins
  const availableBranchOptions = React.useMemo(() => {
    if (hasMultiBranchAccess && userAllowedBranchIds.length > 0) {
      const filtered = dbBranches.filter(b =>
        userAllowedBranchIds.includes(b.id) ||
        userAllowedBranchIds.includes(b.name) ||
        userAllowedBranchIds.some((ub: string) => ub.toLowerCase() === b.name.toLowerCase() || ub.toLowerCase() === b.id.toLowerCase())
      );
      if (filtered.length > 0) return filtered;
    }
    return dbBranches;
  }, [dbBranches, hasMultiBranchAccess, userAllowedBranchIds]);

  // Ensure branch field is synced on load or when branch list finishes loading
  useEffect(() => {
    if (defaultBranchValue) {
      if (isBranchLocked && !isEdit) {
        // In Branch Admin mode for new users, branch is strictly locked to the admin's branch
        setValue("branch", defaultBranchValue);
      } else {
        const currentVal = watch("branch");
        if (!currentVal || !availableBranchOptions.some((b) => b.id === currentVal || b.name === currentVal)) {
          setValue("branch", defaultBranchValue);
        }
      }
    }
  }, [defaultBranchValue, availableBranchOptions, isBranchLocked, isEdit, setValue, watch]);

  const initializedEditUserKeyRef = useRef<string | null>(null);
  const roleTouchedRef = useRef<boolean>(false);

  // Load existing user details once per edited user so async branch/template refreshes do not overwrite edits
  useEffect(() => {
    if (!isEdit || !userToEdit) {
      initializedEditUserKeyRef.current = null;
      roleTouchedRef.current = false;
      return;
    }

    const editKey = String(userToEdit.id || userToEdit.email || "edit");
    if (initializedEditUserKeyRef.current !== editKey) {
      initializedEditUserKeyRef.current = editKey;
      roleTouchedRef.current = false;

      const parts = (userToEdit.name || "").split(" ");
      setValue("firstName", parts[0] || "");
      setValue("lastName", parts.slice(1).join(" ") || "");
      if (userToEdit.email) setValue("email", userToEdit.email);
      if (userToEdit.mobile && userToEdit.mobile !== "-") setValue("mobile", userToEdit.mobile);
      if (userToEdit.alternateMobile) setValue("alternateMobile", userToEdit.alternateMobile);
      if (userToEdit.gender) setValue("gender", userToEdit.gender);
      if (userToEdit.dateOfBirth) setValue("dateOfBirth", userToEdit.dateOfBirth);
      if (userToEdit.employeeId) setValue("employeeId", userToEdit.employeeId);
      if (userToEdit.designation) setValue("designation", userToEdit.designation);
      if (userToEdit.username) setValue("username", userToEdit.username);
      if (userToEdit.status) setValue("status", userToEdit.status);
      if (userToEdit.roleTemplate) setValue("roleTemplate", userToEdit.roleTemplate);
      if (userToEdit.joiningDate) setValue("joiningDate", userToEdit.joiningDate);
      if (userToEdit.profilePhoto) {
        setValue("profilePhoto", userToEdit.profilePhoto);
        setProfilePhotoUrl(userToEdit.profilePhoto);
      }

      const branchToSet =
        (userToEdit.branch ? matchBranchInList(userToEdit.branch, dbBranches)?.id : null) ||
        defaultBranchValue;
      if (branchToSet) {
        setValue("branch", branchToSet);
      }
    }
  }, [isEdit, userToEdit, setValue, defaultBranchValue, dbBranches, matchBranchInList]);

  // Synchronize initial roleTemplate with live template casing once options load, before user edits
  useEffect(() => {
    if (!isEdit || !userToEdit?.roleTemplate || roleTouchedRef.current || templateOptions.length === 0) {
      return;
    }
    const targetLower = userToEdit.roleTemplate.trim().toLowerCase();
    const matchedOption = templateOptions.find((opt) => opt.trim().toLowerCase() === targetLower);
    const nextRole = matchedOption || userToEdit.roleTemplate;
    if (watch("roleTemplate") !== nextRole) {
      setValue("roleTemplate", nextRole);
    }
  }, [isEdit, userToEdit, templateOptions, setValue, watch]);

  // Watch names for Review page summary
  const firstNameVal = watch("firstName");
  const lastNameVal = watch("lastName");
  const emailVal = watch("email");
  const mobileVal = watch("mobile");
  const alternateMobileVal = watch("alternateMobile");
  const genderVal = watch("gender");
  const dobVal = watch("dateOfBirth");
  const orgVal = watch("organization");
  const branchVal = watch("branch");
  const designationVal = watch("designation");
  const employeeIdVal = watch("employeeId");
  const joiningDateVal = watch("joiningDate");
  const usernameVal = watch("username");
  const statusVal = watch("status");
  const roleVal = watch("roleTemplate");

  // Track previous role selection to handle dynamic role switching
  const prevRoleRef = useRef<string | undefined>(userToEdit?.roleTemplate || undefined);

  useEffect(() => {
    if (!roleVal) return;

    const roleChanged = prevRoleRef.current !== roleVal;
    const baseMods = activeSystemModules.length > 0
      ? activeSystemModules
      : SMART_MODULE_DEFS.map((d) => ({ ...d, permissions: {} }));
    const isBranchAdmin = roleVal.toLowerCase().includes("branch admin");
    const matchedTpl = resolveTemplateByName(roleVal);
    const tplModules = matchedTpl?.modules;

    if (roleChanged) {
      prevRoleRef.current = roleVal;
      setHasCustomOverrides(false);

      if (isBranchAdmin) {
        setCustomPermissions(buildPermissionsFromModules(baseMods, tplModules, !matchedTpl || !tplModules || tplModules.length <= 4));
        toast.info("Branch Admin selected: All module permissions automatically assigned by default.");
      } else {
        const sourceModules = tplModules ?? [];
        setCustomPermissions(buildPermissionsFromModules(baseMods, sourceModules, false));
        if (matchedTpl) {
          toast.info(`Template "${roleVal}" defaults selected (${matchedTpl.totalModules ?? 0} modules enabled).`);
        }
      }
    } else if (!hasCustomOverrides && templatesLoaded) {
      // Keep preview permissions synchronized with template defaults when not customized
      if (isBranchAdmin) {
        setCustomPermissions(buildPermissionsFromModules(baseMods, tplModules, !matchedTpl || !tplModules || tplModules.length <= 4));
      } else if (tplModules !== undefined) {
        setCustomPermissions(buildPermissionsFromModules(baseMods, tplModules, false));
      }
    }
  }, [roleVal, activeSystemModules, backendTemplatesList, templatesLoaded, hasCustomOverrides, resolveTemplateByName]);

  // Auto-generate username from email or name
  useEffect(() => {
    if (!isEdit && firstNameVal) {
      const suggested = `${firstNameVal.toLowerCase()}.${(lastNameVal || "").toLowerCase()}`.replace(/\s+/g, "");
      setValue("username", suggested);
    }
  }, [firstNameVal, lastNameVal, setValue, isEdit]);

  const handleNext = async () => {
    let fieldsToValidate: string[] = [];
    if (currentStep === 0) {
      fieldsToValidate = ["firstName", "lastName", "email", "mobile", "gender"];
    } else if (currentStep === 1) {
      fieldsToValidate = ["organization", "branch", "employeeId"];
    } else if (currentStep === 2) {
      fieldsToValidate = ["username"];
      if (!isEdit) {
        fieldsToValidate.push("password", "confirmPassword");
      }
    } else if (currentStep === 3) {
      fieldsToValidate = ["roleTemplate"];
    }

    const isValid = await trigger(fieldsToValidate as any);

    // If validating password, check match
    if (currentStep === 2 && !isEdit) {
      const pass = watch("password");
      const confirm = watch("confirmPassword");
      if (pass !== confirm) {
        toast.error("Passwords do not match!");
        return;
      }
    }

    if (isValid) {
      setCurrentStep((prev) => {
        if (isCreatingBranchAdmin && prev === 2) return 4;
        return Math.min(prev + 1, 4);
      });
    } else {
      toast.error("Please fill in all required fields correctly.");
    }
  };

  const handleBack = () => {
    setCurrentStep((prev) => {
      if (isCreatingBranchAdmin && prev === 4) return 2;
      return Math.max(prev - 1, 0);
    });
  };

  const onSubmitForm = async (data: any) => {
    // Combine names
    const fullName = `${data.firstName} ${data.lastName}`.trim();
    const matchedBackendTpl = resolveTemplateByName(data.roleTemplate);
    const matchedTpl =
      matchedBackendTpl ||
      templateItems.find(
        (t) => t.name.toLowerCase().trim() === (data.roleTemplate || "").toLowerCase().trim()
      );
    const finalData = {
      ...data,
      id: userToEdit?.id,
      permissionTemplateId: matchedTpl?.id,
      name: fullName,
      profilePhoto: profilePhotoUrl,
      designation: data.roleTemplate || data.designation,
      role: data.roleTemplate || data.role,
      roleTemplate: matchedTpl?.name || data.roleTemplate,
      customPermissions: hasCustomOverrides
        ? serializeModulePermissionsPayload(customPermissions)
        : null
    };

    setSubmitting(true);
    try {
      const success = await onSave(finalData);
      if (success) {
        // Proceed to success step (Step 5)
        setCurrentStep(5);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const onInvalidForm = (formErrors: any) => {
    const firstErr = Object.values(formErrors || {})[0] as any;
    toast.error(firstErr?.message || "Please complete all required user fields before saving.");
  };

  const handlePhotoUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        toast.error("File size exceeds 2MB limit.");
        return;
      }

      const formData = new FormData();
      formData.append("file", file);

      const uploadToast = toast.loading("Uploading photo...");

      try {
        const res = await apiFetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/uploads`, {
          method: "POST",
          body: formData,
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || "Failed to upload photo");
        }

        setProfilePhotoUrl(data.url);
        toast.success("Photo uploaded successfully.", { id: uploadToast });
      } catch (err: any) {
        console.error(err);
        toast.error("Failed to upload photo to server", {
          id: uploadToast,
          description: err.message,
        });
      }
    }
  };

  // Switcher rendering steps
  const renderStepContent = () => {
    switch (currentStep) {
      case 0:
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-400 uppercase block">First Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Arul"
                  {...register("firstName", { required: "First name is required" })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:outline-none focus:border-indigo-500 transition-colors"
                />
                {errors.firstName && (
                  <span className="text-[10px] font-semibold text-rose-500">{errors.firstName.message}</span>
                )}
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-400 uppercase block">Last Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Sharma"
                  {...register("lastName", { required: "Last name is required" })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:outline-none focus:border-indigo-500 transition-colors"
                />
                {errors.lastName && (
                  <span className="text-[10px] font-semibold text-rose-500">{errors.lastName.message}</span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-400 uppercase block">Email *</label>
                <input
                  type="email"
                  placeholder="e.g. arul.sharma@abc.edu"
                  {...register("email", {
                    required: "Email is required",
                    pattern: {
                      value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                      message: "Invalid email address"
                    }
                  })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:outline-none focus:border-indigo-500 transition-colors"
                />
                {errors.email && (
                  <span className="text-[10px] font-semibold text-rose-500">{errors.email.message}</span>
                )}
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-400 uppercase block">Mobile *</label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="e.g. 9876543210"
                  {...register("mobile", {
                    required: "Mobile is required",
                    pattern: {
                      value: /^[0-9]{10}$/,
                      message: "Mobile number must be exactly 10 digits"
                    },
                    onChange: (e) => {
                      const clean = e.target.value.replace(/\D/g, "").slice(0, 10);
                      setValue("mobile", clean);
                    }
                  })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:outline-none focus:border-indigo-500 transition-colors"
                />
                {errors.mobile && (
                  <span className="text-[10px] font-semibold text-rose-500">{errors.mobile.message}</span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-400 uppercase block">Alternate Mobile</label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="e.g. 9123456780"
                  {...register("alternateMobile", {
                    pattern: {
                      value: /^[0-9]{10}$/,
                      message: "Alternate mobile must be 10 digits"
                    },
                    onChange: (e) => {
                      const clean = e.target.value.replace(/\D/g, "").slice(0, 10);
                      setValue("alternateMobile", clean);
                    }
                  })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:outline-none focus:border-indigo-500 transition-colors"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-400 uppercase block">Gender *</label>
                <select
                  {...register("gender", { required: true })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:outline-none focus:border-indigo-500 transition-colors"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 items-center pt-2">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-400 uppercase block">Date of Birth</label>
                <div className="relative">
                  <input
                    type="date"
                    {...register("dateOfBirth")}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:outline-none focus:border-indigo-500 transition-colors"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-400 uppercase block">Profile Photo</label>
                <div className="flex items-center gap-4">
                  <div className="h-14 w-14 rounded-full border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden flex-shrink-0">
                    {profilePhotoUrl ? (
                      <img src={profilePhotoUrl} alt="Preview" className="h-full w-full object-cover" />
                    ) : (
                      <User className="h-6 w-6 text-slate-400" />
                    )}
                  </div>
                  <div>
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileChange}
                      accept="image/*"
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={handlePhotoUploadClick}
                      className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-sm transition-colors"
                    >
                      <Upload className="h-3.5 w-3.5 text-slate-500" />
                      <span>Upload Photo</span>
                    </button>
                    <p className="text-[9px] text-slate-450 mt-1 font-semibold">JPG, PNG up to 2MB</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );

      case 1:
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-400 uppercase block">Organization *</label>
                <select
                  disabled
                  {...register("organization", { required: true })}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-500 focus:outline-none cursor-not-allowed"
                >
                  <option value={activeOrgId}>
                    {activeOrgName}
                  </option>
                </select>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold text-slate-400 uppercase block">Branch *</label>
                  {isBranchLocked && (
                    <span className="text-[9px] font-extrabold bg-blue-500/10 text-blue-600 dark:text-blue-400 px-2 py-0.5 rounded border border-blue-500/20 flex items-center gap-1">
                      <Lock className="h-3 w-3" /> {isEdit ? "Locked" : "Auto-Selected"}
                    </span>
                  )}
                </div>

                {isBranchLocked ? (
                  <div className="relative">
                    <select
                      disabled
                      value={defaultBranchValue || watch("branch")}
                      className="w-full rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 focus:outline-none cursor-not-allowed"
                    >
                      {dbBranches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                      {!dbBranches.some(b => b.id === (defaultBranchValue || watch("branch")) || b.name === (defaultBranchValue || watch("branch"))) && (
                        <option value={defaultBranchValue || watch("branch")}>
                          {lockedBranchName}
                        </option>
                      )}
                    </select>
                    <input type="hidden" {...register("branch", { required: true })} value={defaultBranchValue || watch("branch")} />
                  </div>
                ) : (
                  <select
                    {...register("branch", { required: true })}
                    value={watch("branch") || defaultBranchValue || (availableBranchOptions[0]?.id || "")}
                    onChange={(e) => setValue("branch", e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:border-indigo-500 transition-colors"
                  >
                    {!watch("branch") && !defaultBranchValue && (
                      <option value="" disabled>-- Select Branch --</option>
                    )}
                    {availableBranchOptions.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                )}

                {isBranchLocked && (
                  <p className="text-[10px] text-slate-500 mt-1 flex items-center gap-1 font-medium">
                    <Info className="h-3 w-3 text-blue-500 flex-shrink-0" />
                    {isEdit
                      ? "Branch cannot be changed in Branch Admin."
                      : `User will be automatically created under your branch (${lockedBranchName}).`}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-400 uppercase block">Designation</label>
              <input
                type="text"
                placeholder="e.g. Admission Executive"
                {...register("designation")}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-400 uppercase block">Employee ID *</label>
                <input
                  type="text"
                  placeholder="e.g. EMP007"
                  {...register("employeeId", { required: "Employee ID is required" })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:outline-none focus:border-indigo-500"
                />
                {errors.employeeId && (
                  <span className="text-[10px] font-semibold text-rose-500">{errors.employeeId.message}</span>
                )}
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-400 uppercase block">Joining Date</label>
                <input
                  type="date"
                  {...register("joiningDate")}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-4">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-400 uppercase block">Username *</label>
              <input
                type="text"
                placeholder="e.g. arul.sharma"
                {...register("username", { required: "Username is required" })}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:outline-none focus:border-indigo-500"
              />
              {errors.username && (
                <span className="text-[10px] font-semibold text-rose-500">{errors.username.message}</span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-400 uppercase block">Password *</label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    {...register("password", { required: !isEdit && "Password is required" })}
                    className="w-full rounded-lg border border-slate-200 bg-white pl-3 pr-9 py-2 text-xs text-slate-700 focus:outline-none focus:border-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-400 uppercase block">Confirm Password *</label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="••••••••"
                    {...register("confirmPassword", { required: !isEdit && "Confirmation is required" })}
                    className="w-full rounded-lg border border-slate-200 bg-white pl-3 pr-9 py-2 text-xs text-slate-700 focus:outline-none focus:border-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <label className="flex items-center gap-2.5 text-xs text-slate-650 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  {...register("sendWelcomeEmail")}
                  className="rounded text-blue-600 focus:ring-indigo-500 h-4 w-4 border-slate-300"
                />
                <span>Send welcome email to user</span>
              </label>

              <label className="flex items-center gap-2.5 text-xs text-slate-650 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  {...register("forcePasswordChange")}
                  className="rounded text-blue-600 focus:ring-indigo-500 h-4 w-4 border-slate-300"
                />
                <span>Force password change on first login</span>
              </label>
            </div>

            <div className="space-y-1 pt-1">
              <label className="text-[11px] font-bold text-slate-400 uppercase block">Account Status</label>
              <select
                {...register("status")}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:outline-none focus:border-indigo-500"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-4">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-400 uppercase block">Role / Permission Template *</label>
              {(() => {
                const { ref, name, onBlur } = register("roleTemplate", {
                  required: "Role / Permission Template is required"
                });
                const currentRole = (roleVal || "").trim();
                const hasExactOption = templateOptions.some((r) => r === currentRole);
                return (
                  <select
                    ref={ref}
                    name={name}
                    onBlur={onBlur}
                    value={currentRole}
                    onChange={(e) => {
                      roleTouchedRef.current = true;
                      setValue("roleTemplate", e.target.value, {
                        shouldValidate: true,
                        shouldDirty: true
                      });
                    }}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="" disabled>-- Select Role / Permission Template --</option>
                    {currentRole && !hasExactOption && (
                      <option key={`current-${currentRole}`} value={currentRole}>
                        {currentRole}
                      </option>
                    )}
                    {templateOptions
                      .filter((role) => isSuperAdmin || (!role.toLowerCase().includes("branch admin") && !role.toLowerCase().includes("super admin")))
                      .map((role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                  </select>
                );
              })()}
              {errors.roleTemplate && (
                <span className="text-[10px] font-semibold text-rose-500">{errors.roleTemplate.message}</span>
              )}
            </div>

            <div className="space-y-2 pt-2">
              <label className="text-[11px] font-bold text-slate-400 uppercase block">Custom Permission (Optional)</label>
              <div className="rounded-xl border border-slate-200 p-4 bg-white space-y-3.5 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                  {hasCustomOverrides ? (
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between w-full p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 gap-2">
                      <div className="flex items-center gap-2 text-xs font-extrabold">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0" />
                        <span>
                          {`Custom Permissions Configured (${customPermissions.reduce((acc, m) => acc + getModuleGrantedTotal(m).granted, 0)} Actions Allowed)`}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setIsCustomPermModalOpen(true)}
                          className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition"
                        >
                          View / Edit Permissions
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const isBA = (roleVal || "").toLowerCase().includes("branch admin");
                            const matchedTpl = resolveTemplateByName(roleVal);
                            const tplModules = matchedTpl?.modules;
                            const isFullBA = isBA && (!matchedTpl || !tplModules || tplModules.length <= 4);
                            const baseMods = activeSystemModules.length > 0
                              ? activeSystemModules
                              : SMART_MODULE_DEFS.map((d) => ({ ...d, permissions: {} }));
                            setCustomPermissions(
                              buildPermissionsFromModules(baseMods, isFullBA ? undefined : (tplModules ?? []), isFullBA)
                            );
                            setHasCustomOverrides(false);
                            toast.info(
                              isFullBA
                                ? "Reset to Branch Admin full access template defaults."
                                : `Reset permissions to "${roleVal || "selected"}" template defaults.`
                            );
                          }}
                          className="px-2.5 py-1 rounded-lg border border-emerald-300 text-emerald-700 text-xs font-semibold hover:bg-emerald-100 transition"
                        >
                          Reset
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between w-full gap-2">
                      <span className="text-xs font-semibold text-slate-600">
                        {(roleVal || "").toLowerCase().includes("branch admin")
                          ? `Branch Admin Full Access Active (${customPermissions.reduce((acc, m) => acc + getModuleGrantedTotal(m).granted, 0)} Actions Enabled by Default)`
                          : roleVal
                            ? `Using "${roleVal}" template defaults (${customPermissions.reduce((acc, m) => acc + getModuleGrantedTotal(m).granted, 0)} Actions Enabled)`
                            : "Select a Role / Permission Template above first"}
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsCustomPermModalOpen(true)}
                        className="rounded-lg border border-blue-200 bg-white px-4 py-2 text-xs font-bold text-blue-600 hover:bg-blue-50 shadow-sm transition-colors border-dashed border-2 flex items-center gap-1.5 cursor-pointer flex-shrink-0"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-blue-500" /> Customize Permissions
                      </button>
                    </div>
                  )}
                </div>
                <div className="flex gap-2 items-start bg-blue-50/20 border border-blue-50 rounded-xl p-3 text-[10px] text-slate-500 font-semibold border-dashed leading-normal">
                  <Info className="h-4.5 w-4.5 text-blue-500 flex-shrink-0 mt-0.5" />
                  <span>
                    {(roleVal || "").toLowerCase().includes("branch admin")
                      ? "Branch Admin automatically receives full access across all branch modules. You can view or adjust granular permissions using the button above."
                      : "Unless customized, the user inherits the exact permissions of the selected template (including 0-module restricted templates)."}
                  </span>
                </div>
              </div>
            </div>
          </div>
        );

      case 4:
        return (
          <div className="space-y-4">
            <div className="rounded-xl border border-blue-50 bg-blue-50/25 p-4 space-y-1 border-dashed">
              <h4 className="text-xs font-extrabold text-blue-600 uppercase tracking-wider flex items-center gap-1.5">
                <Briefcase className="h-4 w-4 text-blue-550" />
                <span>Review User Profile</span>
              </h4>
              <p className="text-[10px] text-slate-400 font-semibold">Review user details before creating.</p>
            </div>

            {/* Structured Table matching Image 6 */}
            <div className="border border-slate-100 rounded-xl overflow-hidden shadow-sm">
              <table className="w-full text-left text-xs border-collapse">
                <tbody>
                  <tr className="border-b border-slate-50">
                    <td className="py-2.5 px-4 bg-slate-50/40 text-[10px] font-bold text-slate-400 uppercase w-40">Name</td>
                    <td className="py-2.5 px-4 font-bold text-slate-700">{firstNameVal} {lastNameVal}</td>
                  </tr>
                  <tr className="border-b border-slate-50">
                    <td className="py-2.5 px-4 bg-slate-50/40 text-[10px] font-bold text-slate-400 uppercase">Email</td>
                    <td className="py-2.5 px-4 font-semibold text-slate-650">{emailVal}</td>
                  </tr>
                  <tr className="border-b border-slate-50">
                    <td className="py-2.5 px-4 bg-slate-50/40 text-[10px] font-bold text-slate-400 uppercase">Mobile</td>
                    <td className="py-2.5 px-4 font-semibold text-slate-650">{mobileVal}</td>
                  </tr>
                  <tr className="border-b border-slate-50">
                    <td className="py-2.5 px-4 bg-slate-50/40 text-[10px] font-bold text-slate-400 uppercase">Branch</td>
                    <td className="py-2.5 px-4 font-semibold text-slate-700">
                      {isBranchLocked && !isEdit
                        ? lockedBranchName
                        : (matchBranchInList(branchVal, dbBranches)?.name || dbBranches.find((b: any) => b.id === branchVal)?.name || branchVal)}
                    </td>
                  </tr>
                  <tr className="border-b border-slate-50">
                    <td className="py-2.5 px-4 bg-slate-50/40 text-[10px] font-bold text-slate-400 uppercase">Designation</td>
                    <td className="py-2.5 px-4 font-semibold text-slate-700">{designationVal || "Not Specified"}</td>
                  </tr>
                  <tr className="border-b border-slate-50">
                    <td className="py-2.5 px-4 bg-slate-50/40 text-[10px] font-bold text-slate-400 uppercase">Role / Template</td>
                    <td className="py-2.5 px-4 font-bold text-slate-700">{roleVal}</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-4 bg-slate-50/40 text-[10px] font-bold text-slate-400 uppercase">Status</td>
                    <td className="py-2.5 px-4">
                      <span
                        className={cn(
                          "inline-flex items-center rounded-full px-2 py-0.5 text-[9px] font-bold",
                          statusVal === "Active"
                            ? "bg-emerald-500/10 text-emerald-600"
                            : "bg-rose-500/10 text-rose-600"
                        )}
                      >
                        {statusVal}
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        );

      case 5: // Success step matched exactly to image 7
        return (
          <div className="flex flex-col items-center justify-center text-center py-8 space-y-5 bg-emerald-50/10 border border-emerald-100 rounded-2xl p-6 border-dashed">
            <div className="h-16 w-16 bg-emerald-100 border border-emerald-200 text-emerald-600 rounded-full flex items-center justify-center animate-bounce shadow-md">
              <CheckCircle2 className="h-9 w-9 stroke-[2.5]" />
            </div>
            
            <div className="space-y-1.5">
              <h3 className="text-lg font-extrabold text-slate-800 tracking-tight">
                {isEdit ? "User Updated Successfully!" : "User Created Successfully!"}
              </h3>
              <p className="text-xs text-slate-500 font-semibold max-w-sm leading-normal">
                <span className="font-extrabold text-slate-800">{firstNameVal} {lastNameVal}</span> {isEdit ? "has been updated." : "has been created and welcome email sent."}
              </p>
            </div>

            <div className="flex flex-col gap-2 w-48 pt-2">
              <button
                type="button"
                onClick={() => {
                  onViewChange("users-details");
                }}
                className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 transition-colors shadow-sm"
              >
                View User
              </button>
              <button
                type="button"
                onClick={() => {
                  // Reset form steps
                  setProfilePhotoUrl("");
                  setValue("firstName", "");
                  setValue("lastName", "");
                  setValue("email", "");
                  setValue("mobile", "");
                  setValue("alternateMobile", "");
                  setValue("designation", "");
                  setValue("username", "");
                  setValue("password", "");
                  setValue("confirmPassword", "");
                  setCurrentStep(0);
                }}
                className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-650 hover:bg-slate-50 transition-colors"
              >
                Add Another User
              </button>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm transition-opacity p-4">
      {/* Modal Container */}
      <div className="relative w-full max-w-xl rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 flex-shrink-0 bg-slate-50/50">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-[16px] font-bold text-slate-800 tracking-tight">
                {isEdit ? "Edit User" : "Add User"}
              </h2>
            </div>
            <p className="text-[10px] text-slate-400 font-semibold mt-0.5">
              {isEdit ? "Update user details and assigned role/permissions." : "Create a new user and assign role/permissions."}
            </p>
          </div>
          
          <button
            onClick={() => onViewChange("users")}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Tabs navigation list header - hide on Success View */}
        {currentStep < 5 && (
          <div className="flex border-b border-slate-100 px-6 py-2.5 bg-white overflow-x-auto space-x-6 scrollbar-none flex-shrink-0">
            {steps.map((step, idx) => (
              <button
                key={step.id}
                type="button"
                disabled={idx > currentStep}
                onClick={() => setCurrentStep(idx)}
                className={cn(
                  "pb-1 text-[11px] font-bold border-b-2 border-transparent transition-all outline-none",
                  currentStep === idx
                    ? "border-indigo-600 text-blue-600 font-extrabold"
                    : "text-slate-400 hover:text-slate-600 disabled:opacity-50"
                )}
              >
                {step.label}
              </button>
            ))}
          </div>
        )}

        {/* Modal Form Scrollable body */}
        <div className="flex-1 overflow-y-auto p-6 scrollbar-thin">
          {renderStepContent()}
        </div>

        {/* Modal Footer actions controls - hide on Success view */}
        {currentStep < 5 && (
          <div className="flex items-center justify-between border-t border-slate-100 px-6 py-4 flex-shrink-0 bg-slate-50/50">
            {/* Left Controls: Back / Cancel */}
            <div>
              {currentStep > 0 ? (
                <button
                  type="button"
                  onClick={handleBack}
                  className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors shadow-sm"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>Back</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onViewChange("users")}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
              )}
            </div>

            {/* Right Controls: Save options / Next / Submit */}
            <div className="flex gap-2">
              {currentStep === 0 && (
                <button
                  type="button"
                  onClick={handleNext}
                  className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-650 hover:bg-slate-50 transition-colors shadow-sm"
                >
                  <span>Save & Next</span>
                </button>
              )}

              {currentStep < steps.length - 1 ? (
                <button
                  type="button"
                  onClick={handleNext}
                  className="flex items-center gap-1 rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 transition-colors shadow shadow-indigo-500/10"
                >
                  <span>Next Step</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSubmit(onSubmitForm, onInvalidForm)}
                  className={cn(
                    "flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 transition-colors shadow shadow-emerald-500/10",
                    submitting && "opacity-70 cursor-not-allowed"
                  )}
                >
                  {submitting ? (
                    <>
                      <div className="h-3.5 w-3.5 border-2 border-t-transparent border-white rounded-full animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      <span>{isEdit ? "Update User" : "Create User"}</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        )}

      </div>

      {/* Custom Permissions Modal Dialog Popup */}
      {isCustomPermModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-4xl w-full max-h-[85vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-blue-50 text-blue-600 border border-blue-100">
                  <Shield className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-800">Customize User Permissions</h3>
                  <p className="text-[11px] text-slate-400 font-semibold">
                    Grant or restrict specific module actions for this user
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCustomPermModalOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Search Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-3 border-b border-slate-100 bg-white">
              <div className="flex items-center gap-2 flex-wrap">
                <div className="relative w-64">
                  <input
                    type="text"
                    placeholder="Search module..."
                    value={permSearchQuery}
                    onChange={(e) => setPermSearchQuery(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-4 py-1.5 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:border-indigo-500"
                  />
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (expandedPermModules.size >= customPermissions.length) {
                      setExpandedPermModules(new Set());
                    } else {
                      setExpandedPermModules(new Set(customPermissions.map((m) => m.module)));
                    }
                  }}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  {expandedPermModules.size >= customPermissions.length && customPermissions.length > 0
                    ? "Collapse Actions"
                    : "Expand All Actions"}
                </button>
              </div>
              <span className="text-[11px] text-blue-600 font-extrabold bg-blue-50 px-3 py-1 rounded-full border border-blue-100">
                {customPermissions.reduce((acc, m) => acc + getModuleGrantedTotal(m).granted, 0)} permissions active
              </span>
            </div>

            {/* Modal Permissions Matrix Body */}
            <div className="flex-1 overflow-y-auto p-6 scrollbar-thin space-y-4">
              <div className="border border-slate-200 rounded-2xl overflow-x-auto overflow-y-auto max-h-[500px] shadow-xs scrollbar-thin">
                <table className="w-full text-left border-collapse min-w-[700px]">
                  <thead className="sticky top-0 z-20 bg-slate-50 shadow-2xs">
                    <tr className="border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase bg-slate-50">
                      <th className="sticky top-0 z-20 bg-slate-50 shadow-2xs py-3.5 px-4 w-44">Module</th>
                      <th className="sticky top-0 z-20 bg-slate-50 shadow-2xs py-3.5 px-2 text-center w-16">All</th>
                      {(["view", "create", "edit", "delete", "assign", "approve", "export", "print"] as PermissionAction[]).map((action) => (
                        <th key={action} className="sticky top-0 z-20 bg-slate-50 shadow-2xs py-3.5 px-2 text-center w-20">
                          <span className="capitalize">{action}</span>
                        </th>
                      ))}
                      <th className="sticky top-0 z-20 bg-slate-50 shadow-2xs py-3.5 px-2 w-10" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {customPermissions
                      .filter((m) => m.module.toLowerCase().includes(permSearchQuery.toLowerCase()))
                      .map((m) => {
                        const catalog = m.catalogPermissions || [];
                        const { granted, total } = getModuleGrantedTotal(m);
                        const isAllSelected = total > 0 && granted === total;
                        const isExpanded = expandedPermModules.has(m.module);

                        return (
                          <React.Fragment key={m.module}>
                            <tr className={cn("transition-colors", isExpanded ? "bg-[#eef4ff]/80" : "hover:bg-slate-50/60")}>
                              <td className="py-3.5 px-4 font-bold text-slate-700">
                                <div>
                                  <p className="font-extrabold text-slate-800">{m.module}</p>
                                  <p className="text-[9.5px] text-slate-400 font-medium">{m.subText}</p>
                                </div>
                              </td>
                              {/* All Button */}
                              <td className="py-3 px-2 text-center">
                                <button
                                  type="button"
                                  onClick={() => handleToggleAllCustomAction(m.module)}
                                  className={cn(
                                    "h-7 px-2.5 rounded-lg border text-[10px] font-extrabold transition-all mx-auto flex items-center justify-center cursor-pointer shadow-2xs",
                                    isAllSelected
                                      ? "bg-[#0b5cff] border-[#0b5cff] text-white"
                                      : "border-indigo-200 bg-indigo-50/60 text-indigo-600 hover:bg-indigo-100 hover:border-indigo-300"
                                  )}
                                  title={isAllSelected ? "Deselect all permissions for this module" : "Select all permissions for this module"}
                                >
                                  {isAllSelected ? "✓ All" : "All"}
                                </button>
                              </td>
                              {(["view", "create", "edit", "delete", "assign", "approve", "export", "print"] as PermissionAction[]).map((action) => {
                                const isApplicable = m.allowedActions.includes(action);
                                const matchingCatalog = catalog.filter(
                                  (p) => deriveActionVerb(p.actionKey, p.name) === action
                                );
                                const matchingEnabled = matchingCatalog.filter(
                                  (p) => Boolean(m.actionPermissions?.[p.actionKey])
                                ).length;
                                const isPartial =
                                  matchingCatalog.length > 1 &&
                                  matchingEnabled > 0 &&
                                  matchingEnabled < matchingCatalog.length;
                                const isChecked =
                                  matchingCatalog.length > 0
                                    ? matchingEnabled === matchingCatalog.length
                                    : Boolean(m.permissions[action]);

                                return (
                                  <td key={action} className="py-3 px-2 text-center">
                                    {isApplicable ? (
                                      <MatrixCheckbox
                                        checked={isChecked}
                                        partial={isPartial}
                                        onClick={() => handleToggleCustomAction(m.module, action)}
                                        title={
                                          matchingCatalog.length > 0
                                            ? `${matchingCatalog.map((c) => c.name).join(", ")}`
                                            : action
                                        }
                                      />
                                    ) : (
                                      <span className="text-slate-300 font-bold text-xs">—</span>
                                    )}
                                  </td>
                                );
                              })}
                              <td className="py-3 px-2 text-center w-10">
                                {catalog.length > 0 ? (
                                  <button
                                    type="button"
                                    onClick={() => handleToggleExpandPermModule(m.module)}
                                    title={isExpanded ? "Hide actions" : `Show ${catalog.length} actions`}
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer"
                                  >
                                    {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                                  </button>
                                ) : null}
                              </td>
                            </tr>

                            {isExpanded && catalog.length > 0 && (
                              <tr>
                                <td colSpan={11} className="p-0">
                                  <GranularActionsPanel
                                    moduleName={m.module}
                                    catalog={catalog}
                                    actionPermissions={m.actionPermissions}
                                    onToggleActionKey={(actionKey) => handleToggleCustomActionKey(m.module, actionKey)}
                                  />
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 bg-slate-50/50">
              <button
                type="button"
                onClick={() => {
                  const isBA = (roleVal || "").toLowerCase().includes("branch admin");
                  const matchedTpl = resolveTemplateByName(roleVal);
                  const tplModules = matchedTpl?.modules;
                  const isFullBA = isBA && (!matchedTpl || !tplModules || tplModules.length <= 4);
                  const baseMods = activeSystemModules.length > 0
                    ? activeSystemModules
                    : SMART_MODULE_DEFS.map((d) => ({ ...d, permissions: {} }));
                  setCustomPermissions(
                    buildPermissionsFromModules(baseMods, isFullBA ? undefined : (tplModules ?? []), isFullBA)
                  );
                  setHasCustomOverrides(false);
                  toast.info(
                    isFullBA
                      ? "Reset to Branch Admin full access template defaults"
                      : `Reset permissions to "${roleVal || "selected"}" template defaults`
                  );
                }}
                className="text-xs font-bold text-slate-500 hover:text-slate-700 flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset Defaults
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsCustomPermModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const isBA = (roleVal || "").toLowerCase().includes("branch admin");
                    const matchedTpl = resolveTemplateByName(roleVal);
                    const tplModules = matchedTpl?.modules;
                    const isFullBA = isBA && (!matchedTpl || !tplModules || tplModules.length <= 4);
                    const diff = arePermissionsDifferentFromTemplate(customPermissions, tplModules ?? [], isFullBA);
                    setHasCustomOverrides(diff.isCustomized);
                    setIsCustomPermModalOpen(false);
                    if (diff.isCustomized) {
                      toast.success(`Custom module permissions applied (${diff.diffCount} module${diff.diffCount === 1 ? "" : "s"} customized)!`);
                    } else {
                      toast.info("Permissions match template defaults — no custom overrides needed.");
                    }
                  }}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-md shadow-indigo-600/20 cursor-pointer"
                >
                  Apply Custom Permissions
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
