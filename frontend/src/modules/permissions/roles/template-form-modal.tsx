"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import {
  X,
  Shield,
  Search,
  LayoutDashboard,
  Target,
  MessageSquare,
  User,
  Calendar,
  GraduationCap,
  UsersRound,
  CreditCard,
  ClipboardList,
  Check,
  Loader2,
  ChevronDown,
  ChevronUp
} from "lucide-react";
import { PermissionTemplate, ModulePermissionDef, PermissionAction } from "@/mock/role-mock";
import { MatrixCheckbox, GranularActionsPanel } from "./permission-checkbox";
import {
  buildModuleDefsFromCatalog,
  applyPermissionSourceToDefs,
  serializeModulePermissionsPayload,
  toggleModuleVerbInDefs,
  toggleModuleActionKeyInDefs,
  toggleAllModulePermissionsInDefs,
  getModuleGrantedTotal,
  deriveActionVerb,
} from "@/lib/use-permissions";
import { apiFetch } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface TemplateFormModalProps {
  template: PermissionTemplate | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (template: PermissionTemplate) => void;
}

// Map module names to Lucide icons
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
  "Meetings": Calendar,
  "Documents": ClipboardList,
  "Tasks & Calendar": Calendar,
  "Branch Settings": Shield,
  "Settings": Shield,
  "Roles & Permissions": Shield,
};

const ACTION_META: Record<PermissionAction, { label: string; color: string; shortDesc: string }> = {
  view: { label: "View", color: "text-indigo-600 bg-indigo-50 border-indigo-200 font-extrabold", shortDesc: "Can see records" },
  create: { label: "Create", color: "text-emerald-600 bg-emerald-50 border-emerald-200 font-extrabold", shortDesc: "Can add new records" },
  edit: { label: "Edit", color: "text-amber-600 bg-amber-50 border-amber-200 font-extrabold", shortDesc: "Can modify records" },
  delete: { label: "Delete", color: "text-rose-600 bg-rose-50 border-rose-200 font-extrabold", shortDesc: "Can remove records" },
  assign: { label: "Assign", color: "text-purple-600 bg-purple-50 border-purple-200 font-extrabold", shortDesc: "Can assign to others" },
  approve: { label: "Approve", color: "text-teal-600 bg-teal-50 border-teal-200 font-extrabold", shortDesc: "Can approve actions" },
  export: { label: "Export", color: "text-sky-600 bg-sky-50 border-sky-200 font-extrabold", shortDesc: "Can export data" },
  print: { label: "Print", color: "text-slate-700 bg-slate-100 border-slate-300 font-extrabold", shortDesc: "Can print records" }
};

const API_BASE_URL = `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}`;

export function TemplateFormModal({ template, isOpen, onClose, onSave }: TemplateFormModalProps) {
  const isEdit = !!template;
  
  // Multi-step state: 1 (Basic Info), 2 (Module Permissions), 3 (Review & Save)
  const [currentStep, setCurrentStep] = useState(1);
  
  // Step 1: Basic Info state
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<"Active" | "Inactive">("Active");
  
  // Step 2: Module Permissions state
  const [permissions, setPermissions] = useState<ModulePermissionDef[]>([]);
  const [loadingModules, setLoadingModules] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedModules, setExpandedModules] = useState<Set<string>>(new Set());

  // Dynamically fetch active system modules and permissions from backend
  const loadDynamicModules = useCallback(async (currentTemplate: PermissionTemplate | null) => {
    try {
      setLoadingModules(true);
      const res = await apiFetch(`${API_BASE_URL}/system-modules?limit=200`).catch(() => null);
      const json = res && res.ok ? await res.json().catch(() => null) : null;
      const apiItems = json && json.success && json.data && json.data.items ? json.data.items : null;
      const catalogDefs = buildModuleDefsFromCatalog(apiItems);
      const hydrated = applyPermissionSourceToDefs(catalogDefs, currentTemplate?.modules, {
        isFullAccess: false,
        defaultToView: false,
      });
      setPermissions(hydrated as ModulePermissionDef[]);
    } catch (error) {
      console.error("Failed to fetch system modules for template modal:", error);
      const fallbackDefs = buildModuleDefsFromCatalog(null);
      setPermissions(
        applyPermissionSourceToDefs(fallbackDefs, currentTemplate?.modules, {
          isFullAccess: false,
          defaultToView: false,
        }) as ModulePermissionDef[]
      );
    } finally {
      setLoadingModules(false);
    }
  }, []);

  // Load template details and fetch dynamic system modules
  useEffect(() => {
    if (isOpen) {
      setCurrentStep(1);
      if (template) {
        setName(template.name);
        setDescription(template.description);
        setStatus(template.status);
      } else {
        setName("");
        setDescription("");
        setStatus("Active");
      }
      loadDynamicModules(template);
    }
  }, [template, isOpen, loadDynamicModules]);

  // Determine row level
  const getRowAccessLevel = (perm: ModulePermissionDef) => {
    const { granted, total } = getModuleGrantedTotal(perm);
    if (total > 0 && granted === total) return "full";
    if (granted === 0) return "none";
    const catalog = perm.catalogPermissions || [];
    const hasNonViewCatalog =
      catalog.length > 0 &&
      catalog.some(
        (p) =>
          perm.actionPermissions?.[p.actionKey] &&
          deriveActionVerb(p.actionKey, p.name) !== "view"
      );
    const hasEditingVerb = perm.allowedActions.some(
      (a) => a !== "view" && perm.permissions[a]
    );
    if (!hasNonViewCatalog && !hasEditingVerb) return "view-only";
    return "custom";
  };

  const filteredPermissions = useMemo(() => {
    return permissions.filter((perm) =>
      perm.module.toLowerCase().includes(searchQuery.toLowerCase()) ||
      perm.subText.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [permissions, searchQuery]);

  // Permission toggler
  const handleToggle = (moduleName: string, action: PermissionAction) => {
    setPermissions((prev) => toggleModuleVerbInDefs(prev, moduleName, action));
  };

  // Granular actionKey toggler
  const handleToggleActionKey = (moduleName: string, actionKey: string) => {
    setPermissions((prev) => toggleModuleActionKeyInDefs(prev, moduleName, actionKey));
  };

  // Toggle all permissions for a module
  const handleToggleAll = (moduleName: string) => {
    setPermissions((prev) => toggleAllModulePermissionsInDefs(prev, moduleName));
  };

  const handleToggleExpandModule = (moduleName: string) => {
    setExpandedModules((prev) => {
      const next = new Set(prev);
      if (next.has(moduleName)) next.delete(moduleName);
      else next.add(moduleName);
      return next;
    });
  };

  // Summaries for Step 3 Review
  const summary = useMemo(() => {
    let fullAccessCount = 0;
    let customAccessCount = 0;
    let viewOnlyCount = 0;
    let noAccessCount = 0;
    let totalModules = 0;
    let totalPermissions = 0;

    permissions.forEach((perm) => {
      const level = getRowAccessLevel(perm);
      const { granted, total } = getModuleGrantedTotal(perm);

      totalPermissions += granted;
      if (granted > 0) totalModules += 1;

      if (level === "full") fullAccessCount += granted;
      else if (level === "custom") customAccessCount += granted;
      else if (level === "view-only") viewOnlyCount += granted;
      else noAccessCount += total;
    });

    return { totalModules, totalPermissions, fullAccessCount, customAccessCount, viewOnlyCount, noAccessCount };
  }, [permissions]);

  if (!isOpen) return null;

  // Header steps metadata
  const steps = [
    { id: 1, label: "Basic Info" },
    { id: 2, label: "Module Permissions" },
    { id: 3, label: "Review & Save" }
  ];

  const handleNext = () => {
    if (currentStep === 1) {
      if (!name.trim()) {
        toast.error("Template Name is required.");
        return;
      }
      setCurrentStep(2);
    } else if (currentStep === 2) {
      setCurrentStep(3);
    }
  };

  const handleBack = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 1));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result: PermissionTemplate = {
      id: template?.id || `tpl-${Math.floor(100 + Math.random() * 900)}`,
      name,
      description,
      color: template?.color || "#635BDB",
      status,
      totalModules: summary.totalModules,
      usersAssigned: template?.usersAssigned || 0,
      createdBy: template?.createdBy || "Super Admin",
      updatedOn: new Date().toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric"
      }),
      modules: serializeModulePermissionsPayload(permissions) as ModulePermissionDef[]
    };
    onSave(result);
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm transition-opacity p-4">
      {/* Modal Container */}
      <div className="relative w-full max-w-5xl rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Modal Header */}
        <div className="border-b border-slate-100 px-6 py-4 flex items-center justify-between bg-slate-50/50 flex-shrink-0">
          <h2 className="text-[16px] font-bold text-slate-800 tracking-tight">
            {isEdit ? "Edit Permission Template" : "Add Permission Template"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Wizard Steps indicator */}
        <div className="flex border-b border-slate-100 px-6 py-4 bg-white justify-center gap-10 flex-shrink-0">
          {steps.map((step) => (
            <div key={step.id} className="flex items-center gap-2">
              <div
                className={cn(
                  "h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold transition-all border",
                  currentStep === step.id
                    ? "bg-indigo-600 text-white border-indigo-600"
                    : currentStep > step.id
                      ? "bg-emerald-500 text-white border-emerald-500"
                      : "bg-slate-100 text-slate-450 border-slate-200"
                )}
              >
                {currentStep > step.id ? <Check className="h-3 w-3" /> : step.id}
              </div>
              <span
                className={cn(
                  "text-xs font-bold",
                  currentStep === step.id ? "text-blue-600" : "text-slate-400"
                )}
              >
                {step.label}
              </span>
            </div>
          ))}
        </div>

        {/* Modal Content */}
        <div className="flex-1 overflow-y-auto p-6 scrollbar-thin">
          
          {/* STEP 1: Basic Info */}
          {currentStep === 1 && (
            <div className="space-y-4 max-w-xl mx-auto">
              <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wide">Basic Information</h3>
              
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Template Name *</label>
                <input
                  type="text"
                  placeholder="e.g., Counselor"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:outline-none focus:border-indigo-500 transition-colors"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Description</label>
                <textarea
                  rows={4}
                  placeholder="Enter description for this template..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:outline-none focus:border-indigo-500 transition-colors resize-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Status *</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as any)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:outline-none focus:border-indigo-500 transition-colors"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>
          )}

          {/* STEP 2: Module Permissions */}
          {currentStep === 2 && (
            <div className="space-y-4">
              {/* Header with Search and Legends */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="relative w-64">
                    <input
                      type="text"
                      placeholder="Search module or action..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-4 py-1.5 text-xs text-slate-700 placeholder-slate-400 focus:outline-none"
                    />
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (expandedModules.size >= filteredPermissions.length) {
                        setExpandedModules(new Set());
                      } else {
                        setExpandedModules(new Set(filteredPermissions.map((p) => p.module)));
                      }
                    }}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    {expandedModules.size >= filteredPermissions.length && filteredPermissions.length > 0
                      ? "Collapse Actions"
                      : "Expand All Actions"}
                  </button>
                </div>

                {/* Legends */}
                <div className="flex gap-4 items-center text-[10px] font-bold text-slate-400">
                  <div className="flex items-center gap-1.5">
                    <div className="h-3.5 w-3.5 rounded border border-emerald-500 bg-emerald-500/10 flex items-center justify-center text-emerald-600">
                      <Check className="h-2.5 w-2.5" />
                    </div>
                    <span>Full Access</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="h-3.5 w-3.5 rounded border border-purple-500 bg-purple-500/10 flex items-center justify-center text-purple-600">
                      <Check className="h-2.5 w-2.5" />
                    </div>
                    <span>Custom</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="h-3.5 w-3.5 rounded border border-blue-500 bg-blue-500/10 flex items-center justify-center text-blue-600">
                      <Check className="h-2.5 w-2.5" />
                    </div>
                    <span>View Only</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="h-3.5 w-3.5 rounded border border-slate-200 bg-slate-50 flex-shrink-0" />
                    <span>No Access</span>
                  </div>
                </div>
              </div>

              {/* Permissions Matrix Grid Table */}
              {loadingModules ? (
                <div className="flex flex-col items-center justify-center py-16 space-y-2">
                  <Loader2 className="h-6 w-6 text-blue-600 animate-spin" />
                  <p className="text-xs text-slate-400 font-semibold">Loading system modules & permissions...</p>
                </div>
              ) : (
                <div className="border border-slate-200 rounded-xl overflow-x-auto overflow-y-auto max-h-[480px] shadow-xs scrollbar-thin">
                  <table className="w-full text-left border-collapse min-w-[700px]">
                    <thead className="sticky top-0 z-20 bg-slate-100 shadow-xs border-b border-slate-200">
                      <tr className="bg-slate-100 text-[10px] font-extrabold text-slate-700 uppercase">
                        <th className="py-3 px-4 w-52 bg-slate-100 sticky top-0 z-20 font-extrabold tracking-wider text-slate-700">MODULE</th>
                        <th className="py-3 px-2 text-center w-16 bg-slate-100 sticky top-0 z-20 font-extrabold tracking-wider text-slate-700">ALL</th>
                        {(["view", "create", "edit", "delete", "assign", "approve", "export", "print"] as PermissionAction[]).map((action) => {
                          const meta = ACTION_META[action];
                          return (
                            <th key={action} className="py-3 px-2 text-center bg-slate-100 sticky top-0 z-20">
                              <span className={`inline-block px-2 py-0.5 rounded-full text-[9px] font-extrabold border ${meta.color}`}>
                                {meta.label}
                              </span>
                            </th>
                          );
                        })}
                        <th className="py-3 px-2 w-10 bg-slate-100 sticky top-0 z-20" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {filteredPermissions.length === 0 ? (
                        <tr>
                          <td colSpan={11} className="py-8 text-center text-slate-400 font-semibold">
                            No active modules found.
                          </td>
                        </tr>
                      ) : (
                        filteredPermissions.map((perm) => {
                          const Icon = MODULE_ICONS[perm.module] || Shield;
                          const catalog = perm.catalogPermissions || [];
                          const { granted, total } = getModuleGrantedTotal(perm);
                          const isAllSelected = total > 0 && granted === total;
                          const isExpanded = expandedModules.has(perm.module);

                          return (
                            <React.Fragment key={perm.module}>
                              <tr className={cn("transition-colors", isExpanded ? "bg-[#eef4ff]/80" : "hover:bg-slate-50/50")}>
                                <td className="py-3 px-4">
                                  <div className="flex items-center gap-3">
                                    <div className="h-8 w-8 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center flex-shrink-0">
                                      <Icon className="h-4 w-4 text-indigo-600" />
                                    </div>
                                    <div className="min-w-0">
                                      <p className="font-bold text-slate-700">{perm.module}</p>
                                      <p className="text-[9.5px] text-slate-400 font-semibold">{perm.subText}</p>
                                    </div>
                                  </div>
                                </td>

                                {/* All Button */}
                                <td className="py-3 px-2 text-center">
                                  {perm.allowedActions.length > 0 || catalog.length > 0 ? (
                                    <button
                                      type="button"
                                      onClick={() => handleToggleAll(perm.module)}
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
                                  ) : (
                                    <div className="flex justify-center">
                                      <span className="text-slate-300 font-bold text-sm">—</span>
                                    </div>
                                  )}
                                </td>

                                {(["view", "create", "edit", "delete", "assign", "approve", "export", "print"] as PermissionAction[]).map((action) => {
                                  const isApplicable = perm.allowedActions.includes(action);
                                  const matchingCatalog = catalog.filter(
                                    (p) => deriveActionVerb(p.actionKey, p.name) === action
                                  );
                                  const matchingEnabled = matchingCatalog.filter(
                                    (p) => Boolean(perm.actionPermissions?.[p.actionKey])
                                  ).length;
                                  const isPartial =
                                    matchingCatalog.length > 1 &&
                                    matchingEnabled > 0 &&
                                    matchingEnabled < matchingCatalog.length;
                                  const isChecked =
                                    matchingCatalog.length > 0
                                      ? matchingEnabled === matchingCatalog.length
                                      : Boolean(perm.permissions[action]);

                                  return (
                                    <td key={action} className="py-3 px-3 text-center">
                                      {isApplicable ? (
                                        <MatrixCheckbox
                                          checked={isChecked}
                                          partial={isPartial}
                                          onClick={() => handleToggle(perm.module, action)}
                                          title={
                                            matchingCatalog.length > 0
                                              ? `${matchingCatalog.map((m) => m.name).join(", ")}`
                                              : action
                                          }
                                        />
                                      ) : (
                                        <div className="flex justify-center">
                                          <span className="text-slate-300 font-bold text-sm">—</span>
                                        </div>
                                      )}
                                    </td>
                                  );
                                })}

                                <td className="py-3 px-2 text-center w-10">
                                  {catalog.length > 0 ? (
                                    <button
                                      type="button"
                                      onClick={() => handleToggleExpandModule(perm.module)}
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
                                      moduleName={perm.module}
                                      catalog={catalog}
                                      actionPermissions={perm.actionPermissions}
                                      onToggleActionKey={(actionKey) => handleToggleActionKey(perm.module, actionKey)}
                                    />
                                  </td>
                                </tr>
                              )}
                            </React.Fragment>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* STEP 3: Review & Save */}
          {currentStep === 3 && (
            <div className="space-y-5">
              <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wide">Review Template</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Left Card: Template Information */}
                <div className="rounded-xl border border-slate-100 bg-white p-5 space-y-4 shadow-sm">
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-50 pb-2">
                    Template Information
                  </h4>
                  <div className="space-y-3.5 text-xs">
                    <div className="flex">
                      <span className="w-36 text-slate-450 font-bold">Template Name</span>
                      <span className="mr-3 text-slate-400 font-semibold">:</span>
                      <span className="font-bold text-slate-700 flex-1">{name}</span>
                    </div>
                    <div className="flex">
                      <span className="w-36 text-slate-450 font-bold">Description</span>
                      <span className="mr-3 text-slate-400 font-semibold">:</span>
                      <span className="font-semibold text-slate-600 flex-1">{description || "-"}</span>
                    </div>
                    <div className="flex">
                      <span className="w-36 text-slate-450 font-bold">Status</span>
                      <span className="mr-3 text-slate-400 font-semibold">:</span>
                      <span
                        className={cn(
                          "inline-flex items-center rounded-full px-2 py-0.5 text-[9.5px] font-bold",
                          status === "Active"
                            ? "bg-emerald-500/10 text-emerald-600"
                            : "bg-rose-500/10 text-rose-600"
                        )}
                      >
                        {status}
                      </span>
                    </div>
                    <div className="flex">
                      <span className="w-36 text-slate-450 font-bold">Total Modules</span>
                      <span className="mr-3 text-slate-400 font-semibold">:</span>
                      <span className="font-bold text-slate-700">{summary.totalModules}</span>
                    </div>
                    <div className="flex">
                      <span className="w-36 text-slate-450 font-bold">Total Permissions</span>
                      <span className="mr-3 text-slate-400 font-semibold">:</span>
                      <span className="font-bold text-slate-700">{summary.totalPermissions}</span>
                    </div>
                  </div>
                </div>

                {/* Right Card: Permission Summary */}
                <div className="rounded-xl border border-slate-100 bg-white p-5 space-y-4 shadow-sm">
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-50 pb-2">
                    Permission Summary
                  </h4>
                  <div className="space-y-3.5 text-xs">
                    <div className="flex items-center">
                      <div className="flex items-center gap-1.5 w-36">
                        <div className="h-4 w-4 rounded border border-emerald-500 bg-emerald-500/10 flex items-center justify-center text-emerald-600 flex-shrink-0">
                          <Check className="h-3 w-3" />
                        </div>
                        <span className="text-slate-450 font-bold">Full Access</span>
                      </div>
                      <span className="mr-3 text-slate-400 font-semibold">:</span>
                      <span className="font-bold text-slate-700">{summary.fullAccessCount}</span>
                    </div>

                    <div className="flex items-center">
                      <div className="flex items-center gap-1.5 w-36">
                        <div className="h-4 w-4 rounded border border-purple-500 bg-purple-500/10 flex items-center justify-center text-purple-600 flex-shrink-0">
                          <Check className="h-3 w-3" />
                        </div>
                        <span className="text-slate-450 font-bold">Custom Access</span>
                      </div>
                      <span className="mr-3 text-slate-400 font-semibold">:</span>
                      <span className="font-bold text-slate-700">{summary.customAccessCount}</span>
                    </div>

                    <div className="flex items-center">
                      <div className="flex items-center gap-1.5 w-36">
                        <div className="h-4 w-4 rounded border border-blue-500 bg-blue-500/10 flex items-center justify-center text-blue-600 flex-shrink-0">
                          <Check className="h-3 w-3" />
                        </div>
                        <span className="text-slate-450 font-bold">View Only</span>
                      </div>
                      <span className="mr-3 text-slate-400 font-semibold">:</span>
                      <span className="font-bold text-slate-700">{summary.viewOnlyCount}</span>
                    </div>

                    <div className="flex items-center">
                      <div className="flex items-center gap-1.5 w-36">
                        <div className="h-4 w-4 rounded border border-slate-200 bg-slate-50 flex-shrink-0" />
                        <span className="text-slate-450 font-bold">No Access</span>
                      </div>
                      <span className="mr-3 text-slate-400 font-semibold">:</span>
                      <span className="font-bold text-slate-700">{summary.noAccessCount}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Modal Footer Controls */}
        <div className="flex items-center justify-between border-t border-slate-100 px-6 py-4 flex-shrink-0 bg-slate-50/50">
          {currentStep === 1 ? (
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
          ) : (
            <button
              type="button"
              onClick={handleBack}
              className="rounded-lg border border-slate-200 bg-white px-5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors"
            >
              Back
            </button>
          )}

          {currentStep < 3 ? (
            <button
              type="button"
              onClick={handleNext}
              className="rounded-lg bg-indigo-600 px-5 py-2 text-xs font-bold text-white hover:bg-indigo-700 transition-colors shadow shadow-indigo-500/10"
            >
              Next Step &rarr;
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              className="rounded-lg bg-indigo-600 px-5 py-2 text-xs font-bold text-white hover:bg-indigo-700 transition-colors shadow shadow-indigo-500/10"
            >
              Save & Submit
            </button>
          )}
        </div>

      </div>
    </div>,
    document.body
  );
}
