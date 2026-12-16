"use client";

import React, { useState, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { apiFetch } from "@/lib/api-client";
import { WhatsAppAutomationsModal } from "./whatsapp-automations-modal";
import {
  FileText,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  XCircle,
  Eye,
  Send,
  Trash2,
  Edit3,
  RefreshCw,
  Globe,
  Sparkles,
  ChevronRight,
  ChevronLeft,
  X,
  Info,
  SlidersHorizontal,
  Bold,
  Italic,
  Strikethrough,
  Code,
  Smile,
  Type,
  Image as ImageIcon,
  MousePointerClick,
  Layers,
  Check,
  User,
  MessageSquare,
  Building2,
  ShieldCheck,
  Video,
  Music,
  Upload,
  Play,
  PhoneCall,
  ExternalLink,
  Volume2,
  Paperclip,
  CheckCheck,
  GripVertical,
  CreditCard,
  AlignLeft,
  Smartphone,
  Monitor,
  Link as LinkIcon
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useCRMStore } from "@/store/use-crm-store";
import { hasActionPermission } from "@/lib/use-permissions";

export interface TemplateButton {
  id?: string;
  type: "QUICK_REPLY" | "PHONE_NUMBER" | "URL";
  text: string;
  phone?: string;
  url?: string;
}

export interface MediaHeaderConfig {
  type: "IMAGE" | "VIDEO" | "DOCUMENT" | "AUDIO" | "TEXT";
  format?: "IMAGE" | "VIDEO" | "DOCUMENT" | "AUDIO" | "TEXT";
  url?: string;
  filename?: string;
  text?: string;
}

export interface WhatsAppTemplateItem {
  id: string;
  name: string;
  category: "Utility" | "Marketing" | "Authentication";
  language: string;
  status: "Approved" | "Pending Review" | "Rejected" | "Draft";
  description?: string;
  templateType: "Text Only" | "Media Header" | "Interactive" | "Multi-section";
  bodyText: string;
  footerText?: string;
  variables?: string[];
  buttons?: TemplateButton[];
  mediaHeader?: MediaHeaderConfig | null;
  metaComponents?: any;
  branchId?: string;
  metaSynced?: boolean;
  rejectedReason?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export function WhatsAppTemplatesView() {
  const token = useCRMStore((state) => state.token);
  const user = useCRMStore((state) => state.user);
  const canCreateTpl = hasActionPermission(user, "whatsapp.create_template");
  const canEditTpl = hasActionPermission(user, "whatsapp.edit_template");
  const canDeleteTpl = hasActionPermission(user, "whatsapp.delete_template");
  const canSendTpl = hasActionPermission(user, "whatsapp.send_template_message");
  const activePanel = useCRMStore((state) => state.activePanel);
  const selectedBranchId = useCRMStore((state) => state.selectedBranchId);
  const setSelectedBranch = useCRMStore((state) => state.setSelectedBranch);
  const organizations = useCRMStore((state) => state.organizations);

  const [templates, setTemplates] = useState<WhatsAppTemplateItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);

  const isSuperAdmin =
    activePanel === "SUPER_ADMIN" ||
    user?.role === "SUPER_ADMIN" ||
    (user?.designation || "").toLowerCase().includes("super admin") ||
    user?.email === "admin@vtech.com";

  const isSpecificBranchSelected =
    selectedBranchId &&
    selectedBranchId !== "branch-all" &&
    selectedBranchId !== "all" &&
    selectedBranchId !== "All Branches";

  const effectiveBranchId = isSuperAdmin
    ? (isSpecificBranchSelected ? selectedBranchId : "")
    : (user?.branchId && user.branchId !== "branch-all" ? user.branchId : selectedBranchId);

  const availableBranches = organizations?.[0]?.branches?.filter((b) => b.id !== "branch-all") || [
    { id: "b-main", name: "Bangalore Main (B-MAIN)" },
    { id: "b-raj", name: "Rajajinagar Branch (B-RAJ)" },
    { id: "b-kor", name: "Koramangala Branch (B-KOR)" }
  ];

  // Filters & Tabs state
  const [activeStatusTab, setActiveStatusTab] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [languageFilter, setLanguageFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  // Selection state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Modal states
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isAutomationsOpen, setIsAutomationsOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<WhatsAppTemplateItem | null>(null);
  const [viewingTemplate, setViewingTemplate] = useState<WhatsAppTemplateItem | null>(null);
  const [usingTemplate, setUsingTemplate] = useState<WhatsAppTemplateItem | null>(null);
  const [isGuidelinesOpen, setIsGuidelinesOpen] = useState(false);

  // Fetch templates from backend API
  const fetchTemplates = useCallback(async () => {
    if (!token || !effectiveBranchId) return;
    setIsLoading(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/whatsapp/templates?branchId=${effectiveBranchId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          "x-branch-id": effectiveBranchId
        }
      });
      if (res.ok) {
        const result = await res.json();
        if (result.success && Array.isArray(result.data)) {
          setTemplates(result.data);
        }
      }
    } catch (e) {
      console.error("Failed to fetch templates:", e);
    } finally {
      setIsLoading(false);
    }
  }, [token, effectiveBranchId]);

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  // Sync templates directly from Meta WABA
  const handleSyncMeta = async () => {
    if (!token || !effectiveBranchId) return;
    setIsSyncing(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/whatsapp/templates/sync?branchId=${effectiveBranchId}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "x-branch-id": effectiveBranchId
        }
      });
      const result = await res.json();
      if (res.ok && result.success) {
        toast.success(`Successfully synced ${result.count || 0} templates from Meta!`);
        fetchTemplates();
      } else {
        toast.error(result.message || "Failed to sync templates from Meta API.");
      }
    } catch (e) {
      toast.error("Network error syncing templates from Meta API");
    } finally {
      setIsSyncing(false);
    }
  };

  // Delete Template handler
  const handleDeleteTemplate = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete template "${name}"?`)) return;
    if (!effectiveBranchId) return;
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/whatsapp/templates/${id}?branchId=${effectiveBranchId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
          "x-branch-id": effectiveBranchId
        }
      });
      if (res.ok) {
        toast.success(`Template "${name}" deleted successfully.`);
        fetchTemplates();
      } else {
        toast.error("Failed to delete template");
      }
    } catch (e) {
      toast.error("Error deleting template");
    }
  };

  // Filtering Logic
  const filteredTemplates = templates.filter((tpl) => {
    // Search filter
    const matchesSearch =
      tpl.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (tpl.bodyText || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (tpl.description || "").toLowerCase().includes(searchQuery.toLowerCase());

    // Status Tab filter
    let matchesTab = true;
    if (activeStatusTab === "Approved") matchesTab = tpl.status === "Approved";
    else if (activeStatusTab === "Pending") matchesTab = tpl.status === "Pending Review";
    else if (activeStatusTab === "Rejected") matchesTab = tpl.status === "Rejected";
    else if (activeStatusTab === "Draft") matchesTab = tpl.status === "Draft";

    // Dropdown filters
    let matchesCat = categoryFilter === "All" || tpl.category === categoryFilter;
    let matchesLang = languageFilter === "All" || tpl.language === languageFilter;
    let matchesStatusDropdown = statusFilter === "All" || tpl.status === statusFilter;

    return matchesSearch && matchesTab && matchesCat && matchesLang && matchesStatusDropdown;
  });

  // Counts for tabs
  const counts = {
    all: templates.length,
    approved: templates.filter((t) => t.status === "Approved").length,
    pending: templates.filter((t) => t.status === "Pending Review").length,
    rejected: templates.filter((t) => t.status === "Rejected").length,
    draft: templates.filter((t) => t.status === "Draft").length
  };

  // Checkbox Selection Helpers
  const toggleSelectAll = () => {
    if (selectedIds.size === filteredTemplates.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredTemplates.map((t) => t.id)));
    }
  };

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  // If Super Admin and no specific branch is selected, prompt for branch selection
  if (isSuperAdmin && !isSpecificBranchSelected) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs">
          <div className="flex items-center gap-3.5">
            <div className="h-11 w-11 rounded-2xl bg-amber-500 text-white flex items-center justify-center shadow-md shadow-amber-500/20 flex-shrink-0">
              <Building2 className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-extrabold text-slate-900 tracking-tight">WhatsApp Templates Workspace</h1>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-50 text-amber-700 border border-amber-200">
                  <ShieldCheck className="h-3 w-3 text-amber-600" />
                  Super Admin View
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Branch selection required. Please select a specific branch to view and manage message templates.
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-8 shadow-2xs text-center flex flex-col items-center justify-center max-w-3xl mx-auto space-y-6 my-6">
          <div className="h-16 w-16 rounded-3xl bg-blue-50 text-blue-600 flex items-center justify-center shadow-inner">
            <Building2 className="h-8 w-8" />
          </div>

          <div className="space-y-2 max-w-md">
            <h2 className="text-lg font-black text-slate-900">Select a Branch to Access Templates</h2>
            <p className="text-xs text-slate-500 font-medium leading-relaxed">
              As Super Admin, please choose a branch to manage its custom and Meta-approved WhatsApp message templates.
            </p>
          </div>

          <div className="w-full max-w-xs space-y-2">
            <label className="text-xs font-bold text-slate-700 block text-left">Choose Branch:</label>
            <select
              value={selectedBranchId || "branch-all"}
              onChange={(e) => {
                if (e.target.value !== "branch-all") {
                  setSelectedBranch(e.target.value);
                }
              }}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-xs font-bold text-slate-800 shadow-2xs focus:outline-none focus:border-blue-600 cursor-pointer"
            >
              <option value="branch-all" disabled>-- Select a Branch --</option>
              {availableBranches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full pt-4">
            {availableBranches.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setSelectedBranch(b.id)}
                className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 hover:bg-blue-50/60 hover:border-blue-300 transition-all text-left flex flex-col justify-between space-y-3 cursor-pointer group"
              >
                <div className="flex items-center justify-between">
                  <span className="h-8 w-8 rounded-xl bg-white border border-slate-200 text-slate-600 flex items-center justify-center font-extrabold text-xs shadow-2xs group-hover:bg-blue-600 group-hover:text-white transition-colors">
                    {b.name.slice(0, 2).toUpperCase()}
                  </span>
                  <span className="text-[10px] font-extrabold text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity">
                    Open &rarr;
                  </span>
                </div>
                <div>
                  <h4 className="text-xs font-extrabold text-slate-800 group-hover:text-blue-900">{b.name}</h4>
                  <p className="text-[10.5px] text-slate-500 font-medium mt-0.5">Manage templates</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs">
        <div className="flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shadow-md shadow-emerald-500/20 flex-shrink-0">
            <MessageSquare className="h-6 w-6 fill-current" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-extrabold text-slate-900 tracking-tight">WhatsApp Templates</h1>
            </div>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Create, manage and use message templates for official WhatsApp communication.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsGuidelinesOpen(true)}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer"
          >
            <Info className="h-4 w-4 text-slate-500" />
            <span>Template Guidelines</span>
          </button>

          {canCreateTpl && (
            <>
              <button
                type="button"
                onClick={handleSyncMeta}
                disabled={isSyncing}
                className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={cn("h-4 w-4 text-emerald-600", isSyncing && "animate-spin")} />
                <span>{isSyncing ? "Syncing..." : "Sync from Meta"}</span>
              </button>

              <button
                type="button"
                onClick={() => setIsAutomationsOpen(true)}
                className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition-colors shadow-sm cursor-pointer"
              >
                <Clock className="h-4 w-4" />
                <span>Automated Scheduler</span>
              </button>

              <button
                type="button"
                onClick={() => setIsCreateModalOpen(true)}
                className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 transition-colors shadow-md shadow-blue-600/20 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Create Template</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Main Container Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 space-y-3">
        {/* Status Tabs + Search & Filters */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1 xl:pb-0">
          <button
            type="button"
            onClick={() => setActiveStatusTab("All")}
            className={cn(
              "flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer whitespace-nowrap border",
              activeStatusTab === "All"
                ? "bg-blue-600 text-white border-blue-600 shadow-2xs"
                : "bg-slate-50 text-slate-600 border-slate-200/80 hover:bg-slate-100"
            )}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>All Templates</span>
            <span
              className={cn(
                "px-1.5 py-0.5 rounded-full text-[10px]",
                activeStatusTab === "All" ? "bg-white/20 text-white" : "bg-slate-200 text-slate-700"
              )}
            >
              {counts.all}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveStatusTab("Approved")}
            className={cn(
              "flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer whitespace-nowrap border",
              activeStatusTab === "Approved"
                ? "bg-emerald-600 text-white border-emerald-600 shadow-2xs"
                : "bg-emerald-50/70 text-emerald-700 border-emerald-200/80 hover:bg-emerald-100/70"
            )}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>Approved</span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-emerald-200/80 text-emerald-800 font-extrabold">
              {counts.approved}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveStatusTab("Pending")}
            className={cn(
              "flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer whitespace-nowrap border",
              activeStatusTab === "Pending"
                ? "bg-amber-600 text-white border-amber-600 shadow-2xs"
                : "bg-amber-50/70 text-amber-700 border-amber-200/80 hover:bg-amber-100/70"
            )}
          >
            <Clock className="h-3.5 w-3.5" />
            <span>Pending</span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-amber-200/80 text-amber-800 font-extrabold">
              {counts.pending}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveStatusTab("Rejected")}
            className={cn(
              "flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer whitespace-nowrap border",
              activeStatusTab === "Rejected"
                ? "bg-rose-600 text-white border-rose-600 shadow-2xs"
                : "bg-rose-50/70 text-rose-700 border-rose-200/80 hover:bg-rose-100/70"
            )}
          >
            <XCircle className="h-3.5 w-3.5" />
            <span>Rejected</span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-rose-200/80 text-rose-800 font-extrabold">
              {counts.rejected}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveStatusTab("Draft")}
            className={cn(
              "flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer whitespace-nowrap border",
              activeStatusTab === "Draft"
                ? "bg-slate-700 text-white border-slate-700 shadow-2xs"
                : "bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200"
            )}
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Draft</span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-slate-200 text-slate-700 font-extrabold">
              {counts.draft}
            </span>
          </button>
        </div>
        </div>

        {/* Filter Controls Row */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <input
              type="text"
              placeholder="Search templates by name, category or content..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-9 pr-4 py-2 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white transition-colors"
            />
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
          </div>

          {/* Filter Dropdowns */}
          <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:border-blue-500"
            >
              <option value="All">All Categories</option>
              <option value="Utility">Utility</option>
              <option value="Marketing">Marketing</option>
              <option value="Authentication">Authentication</option>
            </select>

            <select
              value={languageFilter}
              onChange={(e) => setLanguageFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:border-blue-500"
            >
              <option value="All">All Languages</option>
              <option value="en">English (en)</option>
              <option value="es">Spanish (es)</option>
              <option value="hi">Hindi (hi)</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:border-blue-500"
            >
              <option value="All">All Status</option>
              <option value="Approved">Approved</option>
              <option value="Pending Review">Pending Review</option>
              <option value="Rejected">Rejected</option>
              <option value="Draft">Draft</option>
            </select>

            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setCategoryFilter("All");
                setLanguageFilter("All");
                setStatusFilter("All");
                setActiveStatusTab("All");
              }}
              className="flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Data Table Area */}
        <div className="border border-slate-200/80 rounded-xl overflow-x-auto overflow-y-auto max-h-[calc(100vh-380px)] min-h-[300px] shadow-2xs relative bg-white scroll-smooth">
          {isLoading ? (
            <div className="py-16 text-center text-slate-400">
              <RefreshCw className="h-7 w-7 animate-spin mx-auto mb-2 text-blue-500" />
              <p className="text-xs font-bold text-slate-600">Loading WhatsApp templates...</p>
            </div>
          ) : filteredTemplates.length === 0 ? (
            /* Empty State */
            <div className="py-16 px-6 text-center flex flex-col items-center justify-center bg-slate-50/50">
              <div className="h-14 w-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3 shadow-2xs">
                <Sparkles className="h-7 w-7" />
              </div>
              <h3 className="text-sm font-black text-slate-800">No WhatsApp Templates Found</h3>
              <p className="text-xs text-slate-500 max-w-sm mt-1 mb-5 font-medium leading-relaxed">
                You haven't created any templates yet. Click <strong className="text-slate-700">"+ Create Template"</strong> to design your message template, or <strong className="text-slate-700">"Sync from Meta"</strong> to import existing templates from your official WABA account.
              </p>
              {canCreateTpl && (
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleSyncMeta}
                    disabled={isSyncing}
                    className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition-colors shadow-2xs cursor-pointer"
                  >
                    <RefreshCw className={cn("h-4 w-4 text-emerald-600", isSyncing && "animate-spin")} />
                    <span>Sync from Meta</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsCreateModalOpen(true)}
                    className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 transition-colors shadow-md shadow-blue-600/20 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Create Template</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 z-10 bg-slate-50 border-b border-slate-200 shadow-2xs">
                <tr className="bg-slate-50 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                  <th className="p-3.5 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={selectedIds.size === filteredTemplates.length && filteredTemplates.length > 0}
                      onChange={toggleSelectAll}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                  </th>
                  <th className="p-3.5">Template Name</th>
                  <th className="p-3.5">Components</th>
                  <th className="p-3.5">Category</th>
                  <th className="p-3.5">Language</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5">Created At</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredTemplates.map((tpl) => {
                  const isSelected = selectedIds.has(tpl.id);
                  return (
                    <tr
                      key={tpl.id}
                      className={cn(
                        "hover:bg-slate-50/80 transition-colors",
                        isSelected && "bg-blue-50/40"
                      )}
                    >
                      <td className="p-3.5 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelect(tpl.id)}
                          className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        />
                      </td>

                      <td className="p-3.5">
                        <div className="font-extrabold text-slate-900 font-mono text-[12.5px] flex items-center gap-1.5">
                          <span>{tpl.name}</span>
                          {tpl.metaSynced && (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                              Meta Sync
                            </span>
                          )}
                          {tpl.mediaHeader && (
                            <span className="text-[9.5px] font-bold px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 border border-slate-200">
                              {tpl.mediaHeader.type}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 line-clamp-1 max-w-md mt-0.5 font-medium">
                          {tpl.bodyText}
                        </p>
                      </td>

                      <td className="p-3.5">
                        <div className="flex flex-wrap items-center gap-1.5 max-w-xs">
                          {tpl.mediaHeader && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                              {tpl.mediaHeader.type === "IMAGE" && <ImageIcon className="h-2.5 w-2.5" />}
                              {tpl.mediaHeader.type === "VIDEO" && <Video className="h-2.5 w-2.5" />}
                              {tpl.mediaHeader.type === "DOCUMENT" && <FileText className="h-2.5 w-2.5" />}
                              <span>{tpl.mediaHeader.type.charAt(0) + tpl.mediaHeader.type.slice(1).toLowerCase()} Header</span>
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                            <FileText className="h-2.5 w-2.5" />
                            <span>Body{tpl.bodyText && /\{\{\d+\}\}/.test(tpl.bodyText) ? ` (${(tpl.bodyText.match(/\{\{\d+\}\}/g) || []).length} vars)` : ""}</span>
                          </span>
                          {tpl.footerText && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                              <span>Footer</span>
                            </span>
                          )}
                          {tpl.buttons && tpl.buttons.length > 0 && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                              <MousePointerClick className="h-2.5 w-2.5" />
                              <span>{tpl.buttons[0]?.type === "QUICK_REPLY" ? "Quick Reply" : "CTA"} ({tpl.buttons.length})</span>
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="p-3.5">
                        <span
                          className={cn(
                            "inline-flex items-center px-2.5 py-0.5 rounded-md text-[10.5px] font-extrabold border",
                            tpl.category === "Utility"
                              ? "bg-purple-50 text-purple-700 border-purple-200"
                              : tpl.category === "Marketing"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-amber-50 text-amber-700 border-amber-200"
                          )}
                        >
                          {tpl.category}
                        </span>
                      </td>

                      <td className="p-3.5">
                        <span className="inline-flex items-center gap-1 text-slate-600 font-semibold">
                          <Globe className="h-3.5 w-3.5 text-slate-400" />
                          {tpl.language}
                        </span>
                      </td>

                      <td className="p-3.5">
                        {tpl.status === "Approved" && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                            Approved
                          </span>
                        )}
                        {tpl.status === "Pending Review" && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold bg-amber-50 text-amber-700 border border-amber-200">
                            <Clock className="h-3 w-3 text-amber-600" />
                            Pending Review
                          </span>
                        )}
                        {tpl.status === "Rejected" && (
                          <div>
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold bg-rose-50 text-rose-700 border border-rose-200">
                              <XCircle className="h-3 w-3 text-rose-600" />
                              Rejected
                            </span>
                            {tpl.rejectedReason && (
                              <span className="block text-[9.5px] text-rose-600 font-medium mt-0.5 max-w-[120px] truncate" title={tpl.rejectedReason}>
                                {tpl.rejectedReason}
                              </span>
                            )}
                          </div>
                        )}
                        {tpl.status === "Draft" && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold bg-slate-100 text-slate-600 border border-slate-200">
                            Draft
                          </span>
                        )}
                      </td>

                      <td className="p-3.5 text-slate-500 font-semibold whitespace-nowrap">
                        {new Date(tpl.createdAt).toLocaleDateString([], {
                          day: "2-digit",
                          month: "short",
                          year: "numeric"
                        })}
                      </td>

                      <td className="p-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setViewingTemplate(tpl)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-bold text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5 text-slate-500" />
                            <span>View</span>
                          </button>

                          {canEditTpl && (
                            <button
                              type="button"
                              onClick={() => setEditingTemplate(tpl)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-bold text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer"
                              title="Edit Template"
                            >
                              <Edit3 className="h-3.5 w-3.5 text-slate-500" />
                              <span>Edit</span>
                            </button>
                          )}

                          {canSendTpl && (
                            <button
                              type="button"
                              onClick={() => setUsingTemplate(tpl)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-bold hover:bg-blue-100 transition-colors cursor-pointer"
                            >
                              <Send className="h-3.5 w-3.5 text-blue-600" />
                              <span>Use</span>
                            </button>
                          )}

                          {canDeleteTpl && (
                            <button
                              type="button"
                              onClick={() => handleDeleteTemplate(tpl.id, tpl.name)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                              title="Delete Template"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer Pagination Bar */}
        {filteredTemplates.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 text-xs text-slate-500 font-medium">
            <div>
              Showing <span className="font-extrabold text-slate-800">1</span> to{" "}
              <span className="font-extrabold text-slate-800">{filteredTemplates.length}</span> of{" "}
              <span className="font-extrabold text-slate-800">{filteredTemplates.length}</span> templates
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-300 opacity-50 cursor-not-allowed"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  className="h-8 w-8 rounded-lg bg-blue-600 text-white font-extrabold text-xs flex items-center justify-center shadow-2xs"
                >
                  1
                </button>
                <button
                  type="button"
                  disabled
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-300 opacity-50 cursor-not-allowed"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <select className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-bold text-slate-700">
                <option value="10">10 / page</option>
                <option value="25">25 / page</option>
                <option value="50">50 / page</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* CREATE TEMPLATE MODAL WIZARD */}
      {isCreateModalOpen && (
        <CreateTemplateModal
          onClose={() => setIsCreateModalOpen(false)}
          onCreated={() => {
            setIsCreateModalOpen(false);
            fetchTemplates();
          }}
          token={token}
          effectiveBranchId={effectiveBranchId}
        />
      )}

      {/* EDIT TEMPLATE MODAL WIZARD */}
      {editingTemplate && (
        <CreateTemplateModal
          initialTemplate={editingTemplate}
          onClose={() => setEditingTemplate(null)}
          onCreated={() => {
            setEditingTemplate(null);
            fetchTemplates();
          }}
          token={token}
          effectiveBranchId={effectiveBranchId}
        />
      )}

      {/* VIEW TEMPLATE PREVIEW MODAL */}
      {viewingTemplate && (
        <ViewTemplateModal
          template={viewingTemplate}
          onClose={() => setViewingTemplate(null)}
        />
      )}

      {/* USE TEMPLATE SENDER MODAL */}
      {usingTemplate && (
        <UseTemplateModal
          template={usingTemplate}
          onClose={() => setUsingTemplate(null)}
          token={token}
          effectiveBranchId={effectiveBranchId}
        />
      )}

      {/* GUIDELINES MODAL */}
      <WhatsAppAutomationsModal
        isOpen={isAutomationsOpen}
        onClose={() => setIsAutomationsOpen(false)}
        templates={templates}
      />

      {isGuidelinesOpen && (
        <GuidelinesModal onClose={() => setIsGuidelinesOpen(false)} />
      )}
    </div>
  );
}

/* =========================================================================
   REUSABLE WHATSAPP CHAT BUBBLE PREVIEW
   ========================================================================= */
const VERIFIED_PRESETS = {
  IMAGE: [
    {
      label: "V-TECHNO Academy Official",
      url: "/images/vtech_header.png",
      filename: "vtech_header.png",
      specs: "640 × 320 • 78 KB"
    },
    {
      label: "Campus Banner",
      url: "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&auto=format&fit=crop&q=80",
      filename: "Campus_Graduation_Banner.jpg",
      specs: "800 × 533 • 92 KB"
    },
    {
      label: "Students Group",
      url: "https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=800&auto=format&fit=crop&q=80",
      filename: "Students_Group_Poster.jpg",
      specs: "800 × 533 • 85 KB"
    },
    {
      label: "College Building",
      url: "https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=80",
      filename: "University_Campus_Building.jpg",
      specs: "800 × 533 • 89 KB"
    }
  ],
  VIDEO: [
    {
      label: "Campus Tour Clip",
      url: "https://www.w3schools.com/html/mov_bbb.mp4",
      filename: "Campus_Orientation_Tour.mp4"
    }
  ],
  DOCUMENT: [
    {
      label: "Admissions Prospectus (PDF)",
      url: `${(process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1").replace(/\/api\/v1\/?$/, "")}/uploads/whatsapp/default_document.pdf`,
      filename: "Admissions_Prospectus_2026.pdf"
    }
  ],
  AUDIO: [
    {
      label: "Voice Greeting",
      url: "https://www.w3schools.com/html/horse.ogg",
      filename: "Counselor_Voice_Greeting.mp3"
    }
  ]
};

function FormattedWhatsAppContent({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <div className="space-y-1">
      {lines.map((line, lIdx) => {
        if (!line) return <div key={lIdx} className="h-1.5" />;
        const parts = line.split(/(\*[^*]+\*|_[^_]+_)/g);
        return (
          <p key={lIdx} className="leading-relaxed font-sans">
            {parts.map((p, pIdx) => {
              if (p.startsWith("*") && p.endsWith("*") && p.length > 2) {
                return (
                  <strong key={pIdx} className="font-extrabold text-slate-900">
                    {p.slice(1, -1)}
                  </strong>
                );
              }
              if (p.startsWith("_") && p.endsWith("_") && p.length > 2) {
                return (
                  <em key={pIdx} className="italic text-slate-800">
                    {p.slice(1, -1)}
                  </em>
                );
              }
              return <span key={pIdx}>{p}</span>;
            })}
          </p>
        );
      })}
    </div>
  );
}

function WhatsAppBubblePreview({
  bodyText,
  footerText,
  mediaHeader,
  buttons,
  time = "10:30 AM",
  sampleValues,
}: {
  bodyText: string;
  footerText?: string;
  mediaHeader?: MediaHeaderConfig | null;
  buttons?: TemplateButton[];
  time?: string;
  sampleValues?: Record<string, string>;
}) {
  let resolvedBody = bodyText || "Your message preview will appear here...";
  if (sampleValues) {
    Object.keys(sampleValues).forEach((num) => {
      if (sampleValues[num]) {
        resolvedBody = resolvedBody.replace(new RegExp(`\\{\\{\s*${num}\s*\\}\\}`, "g"), sampleValues[num]);
      }
    });
  }

  let resolvedHeaderText = mediaHeader?.text || "";
  if (sampleValues && resolvedHeaderText) {
    Object.keys(sampleValues).forEach((num) => {
      if (sampleValues[num]) {
        resolvedHeaderText = resolvedHeaderText.replace(new RegExp(`\\{\\{\s*${num}\s*\\}\\}`, "g"), sampleValues[num]);
      }
    });
  }

  return (
    <div className="w-full self-start">
      {/* WhatsApp Message Bubble Card matching mockup */}
      <div className="bg-white rounded-2xl shadow-md border border-slate-200/90 p-2 sm:p-2.5 space-y-2 relative">
        {/* Header Preview */}
        {mediaHeader && (() => {
          const headerType = (mediaHeader.type || mediaHeader.format || '').toUpperCase();
          return (
            <div>
              {headerType === "IMAGE" && (
                mediaHeader.url ? (
                  <div className="w-full rounded-xl overflow-hidden bg-slate-950 flex items-center justify-center border border-slate-100">
                    <img
                      key={mediaHeader.url.slice(0, 50)}
                      src={mediaHeader.url}
                      alt={mediaHeader.filename || "Header Image"}
                      className="w-full h-32 sm:h-36 object-cover"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).style.display = "none";
                      }}
                    />
                    {resolvedHeaderText && (
                      <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent px-3 py-1.5 text-white">
                        <p className="text-[11px] font-bold truncate">{resolvedHeaderText}</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="w-full h-28 bg-slate-100 rounded-xl flex flex-col items-center justify-center text-slate-400 gap-1 border border-slate-200">
                    <ImageIcon className="h-7 w-7 text-slate-300" />
                    <span className="text-[10px] font-bold">Image Header Preview</span>
                  </div>
                )
              )}

              {headerType === "VIDEO" && (
                mediaHeader.url ? (
                  <div className="relative w-full h-36 bg-black rounded-xl flex items-center justify-center overflow-hidden border border-slate-100">
                    <video src={mediaHeader.url} controls className="w-full h-full object-cover" />
                    {resolvedHeaderText && (
                      <div className="absolute top-0 inset-x-0 bg-gradient-to-b from-black/70 to-transparent p-2 text-white">
                        <p className="text-[11px] font-bold truncate">{resolvedHeaderText}</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="w-full h-28 bg-slate-900 rounded-xl flex flex-col items-center justify-center text-white/80 gap-1">
                    <Video className="h-7 w-7 text-slate-400" />
                    <span className="text-[10px] font-bold">Video Header Preview</span>
                  </div>
                )
              )}

              {headerType === "DOCUMENT" && (
                <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-lg bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center shrink-0">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-slate-800 truncate">
                      {mediaHeader.filename || "Sample_Document.pdf"}
                    </p>
                    <p className="text-[10px] text-slate-400 font-semibold">
                      {mediaHeader.url ? "Ready to download • PDF" : "PDF Document Preview"}
                    </p>
                  </div>
                </div>
              )}

              {headerType === "TEXT" && resolvedHeaderText && (
                <div className="px-1 pt-1 pb-0">
                  <p className="text-xs font-black text-slate-900 tracking-tight uppercase">
                    {resolvedHeaderText}
                  </p>
                </div>
              )}
            </div>
          );
        })()}

        {/* Body Text */}
        <div className="px-1.5 pt-0.5 space-y-1.5">
          <div
            className={cn(
              "text-[13px] leading-relaxed font-sans whitespace-pre-wrap",
              bodyText ? "text-slate-800 font-normal" : "text-slate-400 italic"
            )}
          >
            <FormattedWhatsAppContent text={resolvedBody} />
          </div>

          {/* Footer and Timestamp row matching mockup */}
          <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-slate-400 gap-2">
            <p className="text-[11px] font-normal truncate">
              {footerText || ""}
            </p>
            <span className="text-[10px] font-normal whitespace-nowrap ml-auto">
              {time}
            </span>
          </div>
        </div>

        {/* Buttons inside bubble card matching mockup */}
        {buttons && buttons.length > 0 && (
          <div className="space-y-1.5 pt-1 border-t border-slate-100">
            {buttons.map((b, i) => (
              <div
                key={b.id || i}
                className="w-full bg-white hover:bg-slate-50 transition-colors py-2 px-3 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-center gap-2 text-xs font-bold text-blue-600 text-center select-none cursor-pointer"
              >
                {b.type === "PHONE_NUMBER" && <PhoneCall className="h-3.5 w-3.5 text-blue-600" />}
                {b.type === "URL" && <ExternalLink className="h-3.5 w-3.5 text-blue-600" />}
                <span>{b.text || `Button ${i + 1}`}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* =========================================================================
   DYNAMIC COMPONENT-BASED WHATSAPP TEMPLATE BUILDER MODAL
   ========================================================================= */
function CreateTemplateModal({
  onClose,
  onCreated,
  token,
  effectiveBranchId,
  initialTemplate,
}: {
  onClose: () => void;
  onCreated: () => void;
  token: string | null;
  effectiveBranchId: string;
  initialTemplate?: WhatsAppTemplateItem | null;
}) {
  const isEditing = Boolean(initialTemplate?.id);

  // Template Details state
  const [name, setName] = useState(initialTemplate?.name || "");
  const [category, setCategory] = useState<"Utility" | "Marketing" | "Authentication">(
    (initialTemplate?.category as any) || "Utility"
  );
  const [language, setLanguage] = useState(initialTemplate?.language || "en");
  const [description, setDescription] = useState(
    initialTemplate?.description || ""
  );

  // Preview Device State
  const [previewDevice, setPreviewDevice] = useState<"mobile" | "desktop">("mobile");

  // Header Component State
  const [isHeaderEnabled, setIsHeaderEnabled] = useState<boolean>(
    initialTemplate ? Boolean(initialTemplate.mediaHeader) : false
  );
  const [headerFormat, setHeaderFormat] = useState<"IMAGE" | "TEXT" | "VIDEO" | "DOCUMENT">(
    (initialTemplate?.mediaHeader?.type as any) || "IMAGE"
  );
  const [headerText, setHeaderText] = useState(initialTemplate?.mediaHeader?.text || "");
  const [headerTextSample, setHeaderTextSample] = useState("");
  const [mediaUrl, setMediaUrl] = useState(
    initialTemplate?.mediaHeader?.url || ""
  );
  const [mediaFileName, setMediaFileName] = useState(
    initialTemplate?.mediaHeader?.filename || ""
  );
  const [mediaFileSpecs, setMediaFileSpecs] = useState(
    (initialTemplate?.mediaHeader as any)?.specs || ""
  );
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  // Body Component State
  const bodyTextareaRef = React.useRef<HTMLTextAreaElement | null>(null);
  const [bodyText, setBodyText] = useState(
    initialTemplate?.bodyText || ""
  );

  // Dynamic Sample Values State
  const [sampleValues, setSampleValues] = useState<Record<string, string>>(() => {
    if (initialTemplate?.variables && initialTemplate.variables.length > 0) {
      const map: Record<string, string> = {};
      initialTemplate.variables.forEach((v, idx) => {
        map[String(idx + 1)] = v;
      });
      return map;
    }
    return {};
  });

  // Footer Component State
  const [isFooterEnabled, setIsFooterEnabled] = useState<boolean>(
    initialTemplate ? Boolean(initialTemplate.footerText) : false
  );
  const [footerText, setFooterText] = useState(
    initialTemplate?.footerText ?? ""
  );

  // Buttons Component State
  const [isButtonsEnabled, setIsButtonsEnabled] = useState<boolean>(
    initialTemplate ? Boolean(initialTemplate.buttons && initialTemplate.buttons.length > 0) : false
  );
  const [buttonGroupType, setButtonGroupType] = useState<"QUICK_REPLY" | "CALL_TO_ACTION">(() => {
    if (initialTemplate?.buttons && initialTemplate.buttons.length > 0) {
      const hasCta = initialTemplate.buttons.some((b) => b.type === "URL" || b.type === "PHONE_NUMBER");
      return hasCta ? "CALL_TO_ACTION" : "QUICK_REPLY";
    }
    return "QUICK_REPLY";
  });

  const [buttons, setButtons] = useState<TemplateButton[]>(() => {
    if (initialTemplate?.buttons && initialTemplate.buttons.length > 0) {
      return initialTemplate.buttons;
    }
    return [];
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSavingDraft, setIsSavingDraft] = useState(false);

  // Detect variables in body text
  const detectedVariables = React.useMemo(() => {
    const regex = /\{\{(\d+)\}\}/g;
    const list: string[] = [];
    let match;
    while ((match = regex.exec(bodyText)) !== null) {
      if (!list.includes(match[1])) {
        list.push(match[1]);
      }
    }
    return list.sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
  }, [bodyText]);

  // Insert Variable into body at current cursor position
  const handleInsertVariable = () => {
    let nextNum = 1;
    if (detectedVariables.length > 0) {
      const highest = Math.max(...detectedVariables.map((n) => parseInt(n, 10)));
      nextNum = highest + 1;
    }
    const varTag = `{{${nextNum}}}`;

    const textarea = bodyTextareaRef.current;
    if (textarea) {
      const start = textarea.selectionStart || 0;
      const end = textarea.selectionEnd || 0;
      const before = bodyText.substring(0, start);
      const after = bodyText.substring(end);
      const newText = `${before}${varTag}${after}`;
      setBodyText(newText);
      setTimeout(() => {
        textarea.focus();
        textarea.setSelectionRange(start + varTag.length, start + varTag.length);
      }, 0);
    } else {
      setBodyText((prev) => `${prev} ${varTag}`);
    }

    setSampleValues((prev) => ({
      ...prev,
      [String(nextNum)]: prev[String(nextNum)] || "",
    }));
    toast.success(`Inserted ${varTag}`);
  };

  // Formatting helpers
  const handleWrapFormatting = (symbol: string) => {
    const textarea = bodyTextareaRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart || 0;
    const end = textarea.selectionEnd || 0;
    const selected = bodyText.substring(start, end);
    const wrapped = `${symbol}${selected || "text"}${symbol}`;
    const newText = bodyText.substring(0, start) + wrapped + bodyText.substring(end);
    setBodyText(newText);
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + 1, start + wrapped.length - 1);
    }, 0);
  };

  const handleInsertEmoji = (emoji: string) => {
    const textarea = bodyTextareaRef.current;
    if (!textarea) {
      setBodyText((prev) => `${prev} ${emoji}`);
      return;
    }
    const start = textarea.selectionStart || 0;
    const end = textarea.selectionEnd || 0;
    const newText = bodyText.substring(0, start) + emoji + bodyText.substring(end);
    setBodyText(newText);
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + emoji.length, start + emoji.length);
    }, 0);
  };

  // Media file upload handler
  const handleFileUpload = async (file: File) => {
    setIsUploadingMedia(true);
    setMediaFileName(file.name);
    const sizeKb = Math.round(file.size / 1024);
    setMediaFileSpecs(`${sizeKb} KB • Uploaded`);

    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/whatsapp/templates/media-upload?branchId=${effectiveBranchId}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "x-branch-id": effectiveBranchId,
          },
          body: formData,
        }
      );
      if (res.ok) {
        const data = await res.json();
        if (data.url) {
          setMediaUrl(data.url);
          toast.success(`Uploaded "${file.name}" successfully!`);
          return;
        }
      }
    } catch {
      // ignore
    } finally {
      setIsUploadingMedia(false);
    }

    // Local DataURL fallback
    const reader = new FileReader();
    reader.onload = (e) => {
      const res = e.target?.result as string;
      if (res) {
        setMediaUrl(res);
        toast.success(`Attached "${file.name}"!`);
      }
    };
    reader.readAsDataURL(file);
  };

  // Switch button group type
  const handleSwitchButtonGroupType = (newType: "QUICK_REPLY" | "CALL_TO_ACTION") => {
    setButtonGroupType(newType);
    if (newType === "QUICK_REPLY") {
      setButtons((prev) => {
        if (prev.length === 0) {
          return [{ id: `btn-${Date.now()}-1`, type: "QUICK_REPLY", text: "" }];
        }
        return prev.slice(0, 3).map((b) => ({
          id: b.id,
          type: "QUICK_REPLY" as const,
          text: b.text || "",
        }));
      });
    } else {
      setButtons((prev) => {
        if (prev.length === 0) {
          return [{ id: `btn-${Date.now()}-1`, type: "URL", text: "", url: "" }];
        }
        return prev.slice(0, 2).map((b) => ({
          id: b.id,
          type: (b.type === "PHONE_NUMBER" ? "PHONE_NUMBER" : "URL") as "URL" | "PHONE_NUMBER",
          text: b.text || "",
          url: b.url || "",
          phone: b.phone || "",
        }));
      });
    }
  };

  const handleAddButton = () => {
    if (buttonGroupType === "QUICK_REPLY") {
      if (buttons.length >= 3) {
        toast.error("Meta allows a maximum of 3 Quick Reply buttons.");
        return;
      }
      setButtons((prev) => [
        ...prev,
        { id: `btn-${Date.now()}`, type: "QUICK_REPLY", text: "" },
      ]);
    } else {
      if (buttons.length >= 2) {
        toast.error("Meta allows a maximum of 2 Call-to-Action buttons.");
        return;
      }
      setButtons((prev) => [
        ...prev,
        { id: `btn-${Date.now()}`, type: "URL", text: "", url: "" },
      ]);
    }
  };

  const handleRemoveButton = (index: number) => {
    setButtons((prev) => prev.filter((_, i) => i !== index));
  };

  // Submit / Draft Handlers
  const handleSave = async (isDraftMode: boolean) => {
    const cleanName = name.trim().toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_]/g, "");
    if (!cleanName) {
      toast.error("Template name is required.");
      return;
    }

    if (!isDraftMode) {
      if (!bodyText.trim()) {
        toast.error("Body text is required.");
        return;
      }
      if (bodyText.length > 1024) {
        toast.error("Body text cannot exceed 1024 characters.");
        return;
      }
      if (isFooterEnabled && footerText.length > 60) {
        toast.error("Footer text cannot exceed 60 characters.");
        return;
      }
    }

    if (isDraftMode) {
      setIsSavingDraft(true);
    } else {
      setIsSubmitting(true);
    }

    try {
      const activeHeader: MediaHeaderConfig | null = isHeaderEnabled
        ? {
            type: headerFormat,
            format: headerFormat,
            text: headerFormat === "TEXT" ? headerText.trim() : undefined,
            url: headerFormat !== "TEXT" ? mediaUrl : undefined,
            filename: headerFormat !== "TEXT" ? mediaFileName : undefined,
          }
        : null;

      const activeButtons = isButtonsEnabled ? buttons.filter((b) => b.text && b.text.trim()) : [];

      const payload = {
        name: cleanName,
        category,
        language,
        description: description.trim(),
        isDraft: isDraftMode,
        header: activeHeader,
        body: {
          text: bodyText,
          sampleValues: detectedVariables.map((n) => sampleValues[n] || `Sample ${n}`),
        },
        footer: isFooterEnabled && footerText.trim() ? { text: footerText.trim() } : null,
        buttons: {
          type: buttonGroupType,
          buttons: activeButtons,
        },
        sampleValues,
        // Backward-compatible fields
        bodyText,
        footerText: isFooterEnabled ? footerText.trim() : "",
        mediaHeader: activeHeader,
        variables: detectedVariables.map((n) => sampleValues[n] || `Sample ${n}`),
      };

      const url = isEditing
        ? `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/whatsapp/templates/${encodeURIComponent(initialTemplate!.id)}?branchId=${effectiveBranchId}`
        : `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/whatsapp/templates?branchId=${effectiveBranchId}`;
      const method = isEditing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          "x-branch-id": effectiveBranchId,
        },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        if (isDraftMode) {
          toast.success("Template saved as draft successfully!");
        } else {
          toast.success("Template submitted for Meta review successfully!");
        }
        onCreated();
      } else {
        let errorMsg = isDraftMode ? "Failed to save draft" : "Failed to submit template to Meta";
        try {
          const err = await res.json();
          errorMsg = err.message || errorMsg;
        } catch {
          const text = await res.text();
          if (text) errorMsg = text;
        }
        toast.error(errorMsg);
      }
    } catch {
      toast.error(isDraftMode ? "Network error saving draft" : "Network error submitting template");
    } finally {
      setIsSavingDraft(false);
      setIsSubmitting(false);
    }
  };

  // Media Header Preview object for Right side
  const currentPreviewMediaHeader: MediaHeaderConfig | null = isHeaderEnabled
    ? {
        type: headerFormat,
        text: headerText,
        url: mediaUrl,
        filename: mediaFileName,
      }
    : null;

  const modalContent = (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-2 sm:p-4 md:p-6 overflow-hidden">
      <div className="bg-white w-full max-w-7xl h-[94vh] max-h-[880px] rounded-3xl shadow-2xl border border-slate-200/90 flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Top Header Bar */}
        <div className="px-6 py-4 border-b border-slate-200/80 flex items-center justify-between bg-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-[#25D366] text-white flex items-center justify-center shrink-0 shadow-md shadow-emerald-500/20">
              <svg className="h-5 w-5 fill-white" viewBox="0 0 24 24">
                <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z" />
              </svg>
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900 tracking-tight">
                {isEditing ? "Edit WhatsApp Template" : "Create WhatsApp Template"}
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                Design your message template and submit it for official WhatsApp communication.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Main Content: 2-Column Responsive Layout */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden divide-y lg:divide-y-0 lg:divide-x divide-slate-200/80">
          {/* ===================================================================
              LEFT COLUMN: Template Details & Message Builder
              =================================================================== */}
          <div className="lg:col-span-7 overflow-y-auto p-5 sm:p-6 space-y-5 scrollbar-thin">
            {/* Card 1: Template Details */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4 shadow-2xs">
              <div className="flex items-center gap-2 text-slate-800">
                <div className="h-7 w-7 rounded-lg bg-blue-50 text-blue-600 border border-blue-200/70 flex items-center justify-center shrink-0">
                  <CreditCard className="h-4 w-4" />
                </div>
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">
                  Template Details
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Template Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) =>
                      setName(
                        e.target.value
                          .toLowerCase()
                          .replace(/\s+/g, "_")
                          .replace(/[^a-z0-9_]/g, "")
                      )
                    }
                    placeholder="admission_confirmation"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 font-mono"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Category <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-blue-600 cursor-pointer"
                  >
                    <option value="Utility">Utility</option>
                    <option value="Marketing">Marketing</option>
                    <option value="Authentication">Authentication</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Language <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-blue-600 cursor-pointer"
                  >
                    <option value="en">English (en)</option>
                    <option value="hi">Hindi (hi)</option>
                    <option value="te">Telugu (te)</option>
                    <option value="ta">Tamil (ta)</option>
                    <option value="kn">Kannada (kn)</option>
                    <option value="es">Spanish (es)</option>
                    <option value="ar">Arabic (ar)</option>
                    <option value="fr">French (fr)</option>
                    <option value="de">German (de)</option>
                  </select>
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-bold text-slate-700">
                    Description (Internal)
                  </label>
                  <span className="text-[11px] font-semibold text-slate-400">
                    {description.length}/200
                  </span>
                </div>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value.slice(0, 200))}
                  placeholder="Optional internal description for your team (e.g. Used for fee reminders)"
                  rows={2}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 resize-none leading-relaxed"
                />
              </div>
            </div>

            {/* Card 2: Message Builder */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4 shadow-2xs">
              <div>
                <div className="flex items-center gap-2 text-slate-800">
                  <div className="h-7 w-7 rounded-lg bg-blue-50 text-blue-600 border border-blue-200/70 flex items-center justify-center shrink-0">
                    <Layers className="h-4 w-4" />
                  </div>
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">
                    Message Builder
                  </h3>
                </div>
                <p className="text-xs text-slate-500 font-medium mt-1">
                  Add and configure the message components. The preview updates in real time.
                </p>
              </div>

              <div className="space-y-3.5">
                {/* 1. HEADER (OPTIONAL) */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <GripVertical className="h-4 w-4 text-slate-400 cursor-grab" />
                      <button
                        type="button"
                        onClick={() => setIsHeaderEnabled(!isHeaderEnabled)}
                        className={cn(
                          "w-9 h-5 rounded-full transition-colors relative cursor-pointer",
                          isHeaderEnabled ? "bg-blue-600" : "bg-slate-300"
                        )}
                      >
                        <span
                          className={cn(
                            "w-4 h-4 rounded-full bg-white transition-transform block absolute top-0.5",
                            isHeaderEnabled ? "left-4" : "left-0.5"
                          )}
                        />
                      </button>
                      <div className="h-6 w-6 rounded-md bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600">
                        {headerFormat === "TEXT" ? (
                          <Type className="h-3.5 w-3.5" />
                        ) : (
                          <ImageIcon className="h-3.5 w-3.5" />
                        )}
                      </div>
                      <span className="text-xs font-extrabold text-slate-800">
                        Header (Optional)
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        value={headerFormat}
                        onChange={(e) => setHeaderFormat(e.target.value as any)}
                        disabled={!isHeaderEnabled}
                        className="rounded-xl border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold text-slate-700 focus:outline-none focus:border-blue-600 cursor-pointer disabled:opacity-50"
                      >
                        <option value="IMAGE">Image</option>
                        <option value="TEXT">Text</option>
                        <option value="VIDEO">Video</option>
                        <option value="DOCUMENT">Document</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => setIsHeaderEnabled(false)}
                        className="p-1 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                        title="Remove Header"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {isHeaderEnabled && (
                    <div className="pt-1 space-y-2.5">
                      {headerFormat === "IMAGE" && (
                        mediaUrl ? (
                          <div className="bg-slate-50/70 rounded-xl p-3 border border-slate-200/80 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="h-12 w-28 rounded-lg overflow-hidden border border-slate-200 bg-slate-900 shrink-0">
                                <img
                                  src={mediaUrl}
                                  alt="header preview"
                                  className="w-full h-full object-cover"
                                  onError={(e) => {
                                    (e.currentTarget as HTMLImageElement).style.display = "none";
                                  }}
                                />
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-extrabold text-slate-900 truncate font-mono">
                                  {mediaFileName || "uploaded_image.png"}
                                </p>
                                <p className="text-[11px] text-slate-500 font-medium">
                                  {mediaFileSpecs || "Uploaded"}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <input
                                type="file"
                                ref={fileInputRef}
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  if (e.target.files?.[0]) handleFileUpload(e.target.files[0]);
                                }}
                              />
                              <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                disabled={isUploadingMedia}
                                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer"
                                title="Replace Image"
                              >
                                <Edit3 className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setMediaUrl("");
                                  setMediaFileName("");
                                  setMediaFileSpecs("");
                                }}
                                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                                title="Remove Image"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div
                            onClick={() => fileInputRef.current?.click()}
                            className="border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-xl p-4 text-center cursor-pointer transition-colors bg-slate-50/50 hover:bg-blue-50/30 group"
                          >
                            <input
                              type="file"
                              ref={fileInputRef}
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                if (e.target.files?.[0]) handleFileUpload(e.target.files[0]);
                              }}
                            />
                            <div className="flex flex-col items-center justify-center gap-1.5">
                              <div className="h-9 w-9 rounded-full bg-blue-50 group-hover:bg-blue-100 text-blue-600 flex items-center justify-center transition-colors">
                                <Upload className="h-4 w-4" />
                              </div>
                              <p className="text-xs font-bold text-slate-700">Click to upload header image</p>
                              <p className="text-[11px] text-slate-400">JPG, PNG up to 5MB (Sample for Meta review)</p>
                            </div>
                          </div>
                        )
                      )}

                      {headerFormat === "TEXT" && (
                        <div className="space-y-2">
                          <div className="flex justify-between items-center">
                            <input
                              type="text"
                              value={headerText}
                              onChange={(e) => setHeaderText(e.target.value.slice(0, 60))}
                              placeholder="e.g. Admission Announcement {{1}}"
                              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-600"
                            />
                            <span className="text-[11px] text-slate-400 ml-2 whitespace-nowrap">
                              {headerText.length}/60
                            </span>
                          </div>
                          {headerText.includes("{{1}}") && (
                            <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                              <label className="text-[11px] font-bold text-slate-700 block mb-1">
                                Header Variable Sample Value:
                              </label>
                              <input
                                type="text"
                                value={headerTextSample}
                                onChange={(e) => setHeaderTextSample(e.target.value)}
                                placeholder="e.g. Semester 2026"
                                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800"
                              />
                            </div>
                          )}
                        </div>
                      )}

                      {(headerFormat === "VIDEO" || headerFormat === "DOCUMENT") && (
                        mediaFileName ? (
                          <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              {headerFormat === "VIDEO" ? (
                                <Video className="h-5 w-5 text-blue-600" />
                              ) : (
                                <FileText className="h-5 w-5 text-rose-600" />
                              )}
                              <div>
                                <p className="text-xs font-bold text-slate-800">{mediaFileName}</p>
                                <p className="text-[10px] text-slate-400">
                                  {headerFormat === "VIDEO" ? "MP4 Video" : "PDF Document"}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <input
                                type="file"
                                ref={fileInputRef}
                                accept={headerFormat === "VIDEO" ? "video/mp4,video/*" : "application/pdf"}
                                className="hidden"
                                onChange={(e) => {
                                  if (e.target.files?.[0]) handleFileUpload(e.target.files[0]);
                                }}
                              />
                              <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                              >
                                Replace
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setMediaUrl("");
                                  setMediaFileName("");
                                  setMediaFileSpecs("");
                                }}
                                className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div
                            onClick={() => fileInputRef.current?.click()}
                            className="border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-xl p-4 text-center cursor-pointer transition-colors bg-slate-50/50 hover:bg-blue-50/30 group"
                          >
                            <input
                              type="file"
                              ref={fileInputRef}
                              accept={headerFormat === "VIDEO" ? "video/mp4,video/*" : "application/pdf"}
                              className="hidden"
                              onChange={(e) => {
                                if (e.target.files?.[0]) handleFileUpload(e.target.files[0]);
                              }}
                            />
                            <div className="flex flex-col items-center justify-center gap-1.5">
                              <div className="h-9 w-9 rounded-full bg-blue-50 group-hover:bg-blue-100 text-blue-600 flex items-center justify-center transition-colors">
                                <Upload className="h-4 w-4" />
                              </div>
                              <p className="text-xs font-bold text-slate-700">
                                Click to upload sample {headerFormat === "VIDEO" ? "video" : "document"}
                              </p>
                              <p className="text-[11px] text-slate-400">
                                {headerFormat === "VIDEO" ? "MP4 up to 16MB" : "PDF up to 10MB"}
                              </p>
                            </div>
                          </div>
                        )
                      )}
                    </div>
                  )}
                </div>

                {/* 2. BODY (REQUIRED) */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <GripVertical className="h-4 w-4 text-slate-400 cursor-grab" />
                      <div className="w-9 h-5 rounded-full bg-blue-600 relative opacity-90 cursor-not-allowed">
                        <span className="w-4 h-4 rounded-full bg-white block absolute top-0.5 left-4" />
                      </div>
                      <div className="h-6 w-6 rounded-md bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600">
                        <FileText className="h-3.5 w-3.5" />
                      </div>
                      <span className="text-xs font-extrabold text-slate-800">
                        Body (Required) <span className="text-rose-500">*</span>
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-400">
                        {bodyText.length}/1024
                      </span>
                      <button
                        type="button"
                        disabled
                        className="p-1 text-slate-300 cursor-not-allowed"
                        title="Body is required by WhatsApp"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <textarea
                    ref={bodyTextareaRef}
                    value={bodyText}
                    onChange={(e) => setBodyText(e.target.value.slice(0, 1024))}
                    rows={4}
                    placeholder="Enter your message text here... Use {{1}}, {{2}} for dynamic variables."
                    className="w-full rounded-xl border border-slate-300 bg-white p-3 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 leading-relaxed font-sans"
                  />

                  {/* Formatting Toolbar */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    <button
                      type="button"
                      onClick={handleInsertVariable}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 transition-colors cursor-pointer"
                    >
                      <span className="font-mono text-blue-600">&#123; &#125;</span>
                      <span>Add Variable</span>
                    </button>

                    <div className="h-4 w-px bg-slate-200 mx-1" />

                    <button
                      type="button"
                      onClick={() => handleWrapFormatting("*")}
                      className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 font-extrabold text-xs cursor-pointer"
                      title="Bold (*text*)"
                    >
                      <Bold className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleWrapFormatting("_")}
                      className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 italic text-xs cursor-pointer"
                      title="Italic (_text_)"
                    >
                      <Italic className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setBodyText((prev) => `${prev} https://vtech.edu`)}
                      className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer"
                      title="Insert Link"
                    >
                      <LinkIcon className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleInsertEmoji("😊")}
                      className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer"
                      title="Insert Emoji"
                    >
                      <Smile className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Dynamic Sample Values Editor */}
                  {detectedVariables.length > 0 && (
                    <div className="bg-slate-50/80 rounded-xl p-3 border border-slate-200 space-y-2.5 mt-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-extrabold uppercase text-slate-700 tracking-wider">
                          Sample Variable Values (for Meta Review & Preview)
                        </span>
                        <span className="text-[10px] text-slate-400 font-medium">
                          {detectedVariables.length} variable{detectedVariables.length > 1 ? "s" : ""}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {detectedVariables.map((vNum) => (
                          <div key={vNum} className="flex items-center gap-2">
                            <span className="px-2 py-1 rounded bg-white border border-slate-200 font-mono text-xs font-bold text-blue-600 shrink-0">
                              &#123;&#123;{vNum}&#125;&#125;
                            </span>
                            <input
                              type="text"
                              value={sampleValues[vNum] || ""}
                              onChange={(e) =>
                                setSampleValues((prev) => ({
                                  ...prev,
                                  [vNum]: e.target.value,
                                }))
                              }
                              placeholder={`Sample value for {{${vNum}}}`}
                              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 focus:outline-none focus:border-blue-600"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* 3. FOOTER (OPTIONAL) */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <GripVertical className="h-4 w-4 text-slate-400 cursor-grab" />
                      <button
                        type="button"
                        onClick={() => setIsFooterEnabled(!isFooterEnabled)}
                        className={cn(
                          "w-9 h-5 rounded-full transition-colors relative cursor-pointer",
                          isFooterEnabled ? "bg-blue-600" : "bg-slate-300"
                        )}
                      >
                        <span
                          className={cn(
                            "w-4 h-4 rounded-full bg-white transition-transform block absolute top-0.5",
                            isFooterEnabled ? "left-4" : "left-0.5"
                          )}
                        />
                      </button>
                      <div className="h-6 w-6 rounded-md bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600">
                        <AlignLeft className="h-3.5 w-3.5" />
                      </div>
                      <span className="text-xs font-extrabold text-slate-800">
                        Footer (Optional)
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-400">
                        {footerText.length}/60
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsFooterEnabled(false)}
                        className="p-1 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                        title="Remove Footer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {isFooterEnabled && (
                    <input
                      type="text"
                      value={footerText}
                      onChange={(e) => setFooterText(e.target.value.slice(0, 60))}
                      placeholder="e.g. Reply STOP to unsubscribe"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
                    />
                  )}
                </div>

                {/* 4. BUTTONS (OPTIONAL) */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3.5 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <GripVertical className="h-4 w-4 text-slate-400 cursor-grab" />
                      <button
                        type="button"
                        onClick={() => {
                          if (!isButtonsEnabled && buttons.length === 0) {
                            if (buttonGroupType === "QUICK_REPLY") {
                              setButtons([{ id: `btn-${Date.now()}`, type: "QUICK_REPLY", text: "" }]);
                            } else {
                              setButtons([{ id: `btn-${Date.now()}`, type: "URL", text: "", url: "" }]);
                            }
                          }
                          setIsButtonsEnabled(!isButtonsEnabled);
                        }}
                        className={cn(
                          "w-9 h-5 rounded-full transition-colors relative cursor-pointer",
                          isButtonsEnabled ? "bg-blue-600" : "bg-slate-300"
                        )}
                      >
                        <span
                          className={cn(
                            "w-4 h-4 rounded-full bg-white transition-transform block absolute top-0.5",
                            isButtonsEnabled ? "left-4" : "left-0.5"
                          )}
                        />
                      </button>
                      <div className="h-6 w-6 rounded-md bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600">
                        <MousePointerClick className="h-3.5 w-3.5" />
                      </div>
                      <span className="text-xs font-extrabold text-slate-800">
                        Buttons (Optional)
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-slate-500">
                        Button Type:
                      </span>
                      <select
                        value={buttonGroupType}
                        onChange={(e) => handleSwitchButtonGroupType(e.target.value as any)}
                        disabled={!isButtonsEnabled}
                        className="rounded-xl border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold text-slate-700 focus:outline-none focus:border-blue-600 cursor-pointer disabled:opacity-50"
                      >
                        <option value="QUICK_REPLY">Quick Reply</option>
                        <option value="CALL_TO_ACTION">Call to Action</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => setIsButtonsEnabled(false)}
                        className="p-1 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                        title="Remove Buttons"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {isButtonsEnabled && (
                    <div className="space-y-2.5 pt-1">
                      {buttons.length === 0 && (
                        <div className="text-center py-3 bg-slate-50 rounded-xl border border-dashed border-slate-300">
                          <p className="text-xs text-slate-500 mb-2">No buttons added yet.</p>
                          <button
                            type="button"
                            onClick={handleAddButton}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 transition-colors cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Add Button</span>
                          </button>
                        </div>
                      )}
                      {buttons.map((btn, index) => (
                        <div
                          key={btn.id || index}
                          className="flex items-center gap-2 bg-slate-50/70 p-2.5 rounded-xl border border-slate-200/80"
                        >
                          <GripVertical className="h-4 w-4 text-slate-400 cursor-grab shrink-0" />

                          {buttonGroupType === "CALL_TO_ACTION" && (
                            <select
                              value={btn.type}
                              onChange={(e) => {
                                const newType = e.target.value as "URL" | "PHONE_NUMBER";
                                setButtons((prev) =>
                                  prev.map((b, i) => (i === index ? { ...b, type: newType } : b))
                                );
                              }}
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-bold text-slate-700 shrink-0"
                            >
                              <option value="URL">URL</option>
                              <option value="PHONE_NUMBER">Phone</option>
                            </select>
                          )}

                          <input
                            type="text"
                            value={btn.text}
                            onChange={(e) => {
                              const val = e.target.value.slice(0, 25);
                              setButtons((prev) =>
                                prev.map((b, i) => (i === index ? { ...b, text: val } : b))
                              );
                            }}
                            placeholder={buttonGroupType === "QUICK_REPLY" ? "Button label" : "Action text"}
                            className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:border-blue-600"
                          />

                          {buttonGroupType === "CALL_TO_ACTION" && (
                            <input
                              type="text"
                              value={btn.type === "URL" ? btn.url || "" : btn.phone || ""}
                              onChange={(e) => {
                                const val = e.target.value;
                                setButtons((prev) =>
                                  prev.map((b, i) =>
                                    i === index
                                      ? btn.type === "URL"
                                        ? { ...b, url: val }
                                        : { ...b, phone: val }
                                      : b
                                  )
                                );
                              }}
                              placeholder={btn.type === "URL" ? "https://..." : "+91..."}
                              className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-blue-600 font-mono"
                            />
                          )}

                          <span className="text-[11px] font-bold text-slate-400 shrink-0">
                            {btn.text.length}/20
                          </span>

                          <button
                            type="button"
                            onClick={() => handleRemoveButton(index)}
                            className="p-1 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                            title="Delete button"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))}

                      {buttonGroupType === "QUICK_REPLY" && buttons.length < 3 && (
                        <button
                          type="button"
                          onClick={handleAddButton}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-blue-600 transition-colors cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Add Button (Max 3)</span>
                        </button>
                      )}

                      {buttonGroupType === "CALL_TO_ACTION" && buttons.length < 2 && (
                        <button
                          type="button"
                          onClick={handleAddButton}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-blue-600 transition-colors cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Add Button (Max 2)</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* ===================================================================
              RIGHT COLUMN: Message Preview
              =================================================================== */}
          <div className="lg:col-span-5 bg-slate-50/70 flex flex-col min-h-0">
            {/* Preview Header Bar */}
            <div className="px-5 py-3.5 border-b border-slate-200/80 flex items-center justify-between bg-white shrink-0">
              <div className="flex items-center gap-1.5 text-slate-800">
                <Eye className="h-4 w-4 text-blue-600" />
                <span className="text-xs font-extrabold tracking-tight">Message Preview</span>
                <Info className="h-3.5 w-3.5 text-slate-400 cursor-help" />
              </div>

              {/* Mobile / Desktop Device Switcher */}
              <div className="flex items-center bg-slate-100 p-0.5 rounded-xl border border-slate-200">
                <button
                  type="button"
                  onClick={() => setPreviewDevice("mobile")}
                  className={cn(
                    "flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer",
                    previewDevice === "mobile"
                      ? "bg-white text-slate-900 shadow-2xs"
                      : "text-slate-500 hover:text-slate-900"
                  )}
                >
                  <Smartphone className="h-3.5 w-3.5" />
                  <span>Mobile</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDevice("desktop")}
                  className={cn(
                    "flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer",
                    previewDevice === "desktop"
                      ? "bg-white text-slate-900 shadow-2xs"
                      : "text-slate-500 hover:text-slate-900"
                  )}
                >
                  <Monitor className="h-3.5 w-3.5" />
                  <span>Desktop</span>
                </button>
              </div>
            </div>

            {/* Live WhatsApp Wallpaper Canvas */}
            <div
              className="flex-1 overflow-y-auto p-4 sm:p-6 flex items-center justify-center"
              style={{
                backgroundColor: "#D7E8D6",
                backgroundImage: `url("data:image/svg+xml,%3Csvg width='80' height='80' viewBox='0 0 80 80' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%23c1d7c0' fill-opacity='0.45' fill-rule='evenodd'%3E%3Cpath d='M10 10h4v4h-4zm20 30h6v2h-6zm40 10h4v4h-4zm-50 20h8v2h-8zm30-10h6v6h-6zM35 5h2v6h-2zm30 35h4v4h-4zM15 50h4v4h-4z'/%3E%3Ccircle cx='25' cy='15' r='3'/%3E%3Ccircle cx='65' cy='25' r='2'/%3E%3Ccircle cx='15' cy='70' r='3'/%3E%3Ccircle cx='60' cy='65' r='2'/%3E%3Cpath d='M45 45c0-2.2 1.8-4 4-4s4 1.8 4 4-1.8 4-4 4-4-1.8-4-4zm-20 20c0-1.7 1.3-3 3-3s3 1.3 3 3-1.3 3-3 3-3-1.3-3-3z'/%3E%3C/g%3E%3C/svg%3E")`,
              }}
            >
              <div
                className={cn(
                  "w-full transition-all duration-200",
                  previewDevice === "mobile" ? "max-w-[360px]" : "max-w-[440px]"
                )}
              >
                <WhatsAppBubblePreview
                  bodyText={bodyText}
                  footerText={isFooterEnabled ? footerText : undefined}
                  mediaHeader={currentPreviewMediaHeader}
                  buttons={isButtonsEnabled ? buttons.filter((b) => b.text && b.text.trim()) : []}
                  time="10:30 AM"
                  sampleValues={sampleValues}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Modal Bottom Action Bar */}
        <div className="px-6 py-3.5 border-t border-slate-200/80 bg-white flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <p className="text-[11px] text-slate-400 font-medium">
            Compliant with Meta WhatsApp Business Cloud API v21.0 components specification.
          </p>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={() => handleSave(true)}
              disabled={isSavingDraft || isSubmitting}
              className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
            >
              {isSavingDraft ? "Saving..." : "Save as Draft"}
            </button>

            <button
              type="button"
              onClick={() => handleSave(false)}
              disabled={isSavingDraft || isSubmitting}
              className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 transition-colors shadow-md shadow-blue-600/20 cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  <span>Submitting...</span>
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  <span>Save &amp; Submit</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  if (typeof document === "undefined") return null;
  return createPortal(modalContent, document.body);
}

/* =========================================================================
   VIEW TEMPLATE MODAL
   ========================================================================= */
function ViewTemplateModal({
  template,
  onClose
}: {
  template: WhatsAppTemplateItem;
  onClose: () => void;
}) {
  const effectiveMediaHeader = template.mediaHeader || (() => {
    const metaHeaderComp = Array.isArray(template.metaComponents) 
      ? template.metaComponents.find((c: any) => c.type === 'HEADER')
      : null;
    if (metaHeaderComp && metaHeaderComp.format && metaHeaderComp.format !== 'TEXT') {
      return {
        type: metaHeaderComp.format as any,
        format: metaHeaderComp.format as any,
        url: metaHeaderComp.example?.header_handle?.[0] || '',
        filename: `${template.name}.${String(metaHeaderComp.format).toLowerCase()}`,
      };
    }
    return null;
  })();

  const effectiveTemplateType = (template.templateType && template.templateType !== 'Text Only')
    ? template.templateType
    : (effectiveMediaHeader ? "Media Header" : "Text Only");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 font-mono">{template.name}</h3>
            <p className="text-xs text-slate-500 font-medium">Template Details & Preview</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="grid grid-cols-4 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
            <div>
              <span className="text-[10px] text-slate-400 font-bold block">Type</span>
              <span className="font-extrabold text-slate-800 text-[11px]">{effectiveTemplateType}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 font-bold block">Category</span>
              <span className="font-extrabold text-slate-800">{template.category}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 font-bold block">Language</span>
              <span className="font-extrabold text-slate-800">{template.language}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 font-bold block">Status</span>
              <span className="font-extrabold text-emerald-600">{template.status}</span>
            </div>
          </div>

          <div
            className="bg-[#efeae2] p-4 rounded-xl border border-slate-200 flex flex-col justify-start"
            style={{
              backgroundImage: "url('/images/whatsapp-chat-bg.png')",
              backgroundRepeat: "repeat",
              backgroundSize: "360px",
              backgroundPosition: "center",
            }}
          >
            <p className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider mb-2">
              WhatsApp Chat Preview
            </p>
            <WhatsAppBubblePreview
              bodyText={template.bodyText}
              footerText={template.footerText}
              mediaHeader={effectiveMediaHeader}
              buttons={template.buttons}
            />
          </div>
        </div>

        <div className="px-6 py-3 border-t border-slate-200 bg-slate-50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-800 text-white text-xs font-bold hover:bg-slate-900 cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   USE TEMPLATE SENDER MODAL
   ========================================================================= */
function UseTemplateModal({
  template,
  onClose,
  token,
  effectiveBranchId
}: {
  template: WhatsAppTemplateItem;
  onClose: () => void;
  token: string | null;
  effectiveBranchId: string;
}) {
  const [recipientPhone, setRecipientPhone] = useState("");
  const [paramValues, setParamValues] = useState<Record<string, string>>({
    "1": "Rahul",
    "2": "BCA",
    "3": "ADM1234",
    "4": "2026-2029",
    "5": "Main Branch"
  });

  const [isSending, setIsSending] = useState(false);

  const renderFilledBodyText = () => {
    let preview = template.bodyText;
    Object.keys(paramValues).forEach((key) => {
      preview = preview.replace(new RegExp(`\\{\\{${key}\\}\\}`, "g"), paramValues[key]);
    });
    return preview;
  };

  const handleSend = async () => {
    if (!recipientPhone.trim()) {
      toast.error("Please enter recipient phone number.");
      return;
    }

    setIsSending(true);
    try {
      const targetBranch = template.branchId || effectiveBranchId;
      const payload = {
        to: recipientPhone.trim(),
        templateId: template.id,
        templateName: template.name,
        parameters: paramValues
      };

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/whatsapp/send-template?branchId=${targetBranch}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          "x-branch-id": targetBranch
        },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        toast.success(`Template message sent to ${recipientPhone}!`);
        onClose();
      } else {
        const err = await res.json();
        toast.error(err.message || "Failed to send template message");
      }
    } catch (e) {
      toast.error("Error sending template message");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-6 flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">Send Template Message</h3>
            <p className="text-xs text-slate-500 font-medium">Using template: <span className="font-mono text-blue-600 font-bold">{template.name}</span></p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto flex-1">
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1">
              Recipient Phone Number (with country code) <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. +91 9876543210"
              value={recipientPhone}
              onChange={(e) => setRecipientPhone(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-xs text-slate-800 font-semibold focus:outline-none focus:border-blue-500 focus:bg-white"
            />
          </div>

          {/* Dynamic parameter value inputs */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-800">Template Variable Values</label>
            {["1", "2", "3", "4", "5"].map((num) => (
              <div key={num} className="flex items-center gap-2">
                <span className="px-2 py-1 rounded bg-blue-50 text-blue-700 font-mono font-bold text-[10.5px] border border-blue-200">
                  {`{{${num}}}`}
                </span>
                <input
                  type="text"
                  value={paramValues[num] || ""}
                  onChange={(e) =>
                    setParamValues((prev) => ({ ...prev, [num]: e.target.value }))
                  }
                  className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-800 font-medium focus:outline-none focus:bg-white"
                />
              </div>
            ))}
          </div>

          {/* Live Bubble Preview */}
          <div
            className="bg-[#efeae2] p-4 rounded-xl border border-slate-200 flex flex-col justify-start"
            style={{
              backgroundImage: "url('/images/whatsapp-chat-bg.png')",
              backgroundRepeat: "repeat",
              backgroundSize: "360px",
              backgroundPosition: "center",
            }}
          >
            <p className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider mb-2">
              Live Outgoing Message Preview
            </p>
            <WhatsAppBubblePreview
              bodyText={renderFilledBodyText()}
              footerText={template.footerText}
              mediaHeader={template.mediaHeader}
              buttons={template.buttons}
            />
          </div>
        </div>

        <div className="px-6 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSend}
            disabled={isSending}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 shadow-md shadow-blue-600/20 disabled:opacity-50"
          >
            {isSending ? (
              <>
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                <span>Sending...</span>
              </>
            ) : (
              <>
                <Send className="h-3.5 w-3.5" />
                <span>Send WhatsApp Message</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   GUIDELINES MODAL
   ========================================================================= */
function GuidelinesModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-2">
            <Info className="h-5 w-5 text-blue-600" />
            <h3 className="text-base font-extrabold text-slate-900">WhatsApp Template Guidelines</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-3 text-xs text-slate-600 font-medium leading-relaxed">
          <p>
            • <strong>Template Names:</strong> Must contain only lowercase alphanumeric characters and underscores (e.g. <code>admission_confirmation</code>).
          </p>
          <p>
            • <strong>Variables:</strong> Represent dynamic values using numbers inside double curly brackets, e.g. <code>{"{{1}}"}</code> for name, <code>{"{{2}}"}</code> for course.
          </p>
          <p>
            • <strong>Categories:</strong>
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li><strong>Utility:</strong> Confirmations, billing, follow-ups, and operational alerts.</li>
            <li><strong>Marketing:</strong> Promotional offers, course announcements, and broadcasts.</li>
            <li><strong>Authentication:</strong> One-time passwords (OTPs) and security verification codes.</li>
          </ul>
        </div>

        <div className="px-6 py-3 border-t border-slate-200 bg-slate-50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
