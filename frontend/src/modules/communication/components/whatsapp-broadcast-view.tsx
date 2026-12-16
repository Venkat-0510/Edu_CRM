"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Sparkles,
  Send,
  CheckCircle2,
  CheckCheck,
  Clock,
  XCircle,
  AlertCircle,
  Search,
  Filter,
  Plus,
  ArrowLeft,
  ArrowRight,
  RefreshCw,
  Copy,
  Download,
  Users,
  MessageSquare,
  FileText,
  ShieldCheck,
  Ban,
  Building2,
  Phone,
  Eye,
  RotateCcw,
  Info,
  Calendar,
  Layers,
  ChevronDown,
  Check,
  X,
  FileSpreadsheet,
  UploadCloud,
  FileUp,
  Trash2
} from "lucide-react";
import * as XLSX from "xlsx";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useCRMStore } from "@/store/use-crm-store";
import { hasActionPermission } from "@/lib/use-permissions";

// Base API URL configuration
const API_BASE = process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}`;

// ==========================================
// Types
// ==========================================

export type CampaignStatus =
  | "DRAFT"
  | "VALIDATING"
  | "READY"
  | "QUEUED"
  | "PROCESSING"
  | "PAUSED"
  | "SCHEDULED"
  | "COMPLETED"
  | "COMPLETED_WITH_ERRORS"
  | "CANCELLED"
  | "FAILED";

export type RecipientStatus =
  | "QUEUED"
  | "SUBMITTED"
  | "SENT"
  | "DELIVERED"
  | "READ"
  | "FAILED"
  | "CANCELLED"
  | "SKIPPED";

export interface BroadcastCampaignItem {
  id: string;
  name: string;
  description?: string | null;
  status: CampaignStatus;
  campaignCategory: string;
  whatsappBusinessAccountId?: string | null;
  phoneNumberId?: string | null;
  templateId?: string | null;
  templateNameSnapshot?: string | null;
  templateLanguage?: string | null;
  templateCategorySnapshot?: string | null;
  audienceFilter?: any;
  totalRecipients: number;
  queuedCount: number;
  sentCount: number;
  deliveredCount: number;
  readCount: number;
  failedCount: number;
  cancelledCount: number;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  startedAt?: string | null;
  scheduledAt?: string | null;
  completedAt?: string | null;
  branch?: { id: string; name: string; code: string } | null;
  createdBy?: { id: string; name: string; email: string } | null;
}

export interface BroadcastRecipientItem {
  id: string;
  campaignId: string;
  contactId?: string | null;
  phoneNumber: string;
  recipientName?: string | null;
  consentSnapshot: boolean;
  status: RecipientStatus;
  renderedTemplateParameters?: any;
  whatsappMessageId?: string | null;
  errorCode?: string | null;
  errorMessage?: string | null;
  queuedAt?: string | null;
  submittedAt?: string | null;
  sentAt?: string | null;
  deliveredAt?: string | null;
  readAt?: string | null;
  failedAt?: string | null;
  createdAt: string;
  branch?: { id: string; name: string; code: string } | null;
}

export interface AudiencePreviewResult {
  totalMatches?: number;
  totalMatched?: number;
  eligibleCount?: number;
  existingInCrmCount?: number;
  newContactsCount?: number;
  eligibleRecipients?: Array<{
    contactId?: string;
    recipientName: string;
    phoneNumber: string;
    course?: string;
    branchId?: string;
    branchName?: string;
    status?: string;
    isExistingInCrm?: boolean;
    existingLeadDetails?: any;
  }>;
  excludedCount?: number;
  excludedRecipients?: Array<{
    contactId?: string;
    recipientName: string;
    phoneNumber: string;
    reason: string;
  }>;
  duplicateCount?: number;
  duplicatesRemoved?: number;
  exclusionsBreakdown?: {
    optedOut: number;
    invalidPhone: number;
    duplicates: number;
  };
  sampleRecipients?: Array<{
    id: string;
    name: string;
    phone: string;
    status: string;
    course?: string;
    branchId?: string;
    isExistingInCrm?: boolean;
    existingLeadDetails?: any;
  }>;
  filterOptions?: {
    statuses?: string[];
    courses?: string[];
    sources?: string[];
    counselors?: Array<{ id: string; name: string }>;
  };
}

export interface OverviewStats {
  totalCampaigns: number;
  totalMessagesSent: number;
  totalDelivered: number;
  totalRead: number;
  totalFailed: number;
}

interface WhatsAppBroadcastViewProps {
  onBackToChats?: () => void;
}

export function WhatsAppBroadcastView({ onBackToChats }: WhatsAppBroadcastViewProps) {
  const token = useCRMStore((state) => state.token);
  const user = useCRMStore((state) => state.user);
  const canCreateBroadcast =
    hasActionPermission(user, "whatsapp.create_template") ||
    hasActionPermission(user, "whatsapp.send_template_message");
  const canCancelBroadcast =
    hasActionPermission(user, "whatsapp.edit_template") ||
    hasActionPermission(user, "whatsapp.send_template_message");
  const canSendBroadcast =
    hasActionPermission(user, "whatsapp.send_template_message") ||
    hasActionPermission(user, "whatsapp.send_message");
  const canExportBroadcast =
    hasActionPermission(user, "whatsapp.export") ||
    hasActionPermission(user, "reports.export");
  const activePanel = useCRMStore((state) => state.activePanel);
  const selectedBranchId = useCRMStore((state) => state.selectedBranchId);
  const organizations = useCRMStore((state) => state.organizations);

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
    ? isSpecificBranchSelected ? selectedBranchId : ""
    : user?.branchId && user.branchId !== "branch-all" ? user.branchId : selectedBranchId;

  // View state: "overview" | "create" | "details"
  const [currentSubView, setCurrentSubView] = useState<"overview" | "create" | "details">("overview");
  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(null);

  // Stats & Campaign list state
  const [overviewStats, setOverviewStats] = useState<OverviewStats>({
    totalCampaigns: 0,
    totalMessagesSent: 0,
    totalDelivered: 0,
    totalRead: 0,
    totalFailed: 0,
  });
  const [campaigns, setCampaigns] = useState<BroadcastCampaignItem[]>([]);
  const [totalCampaignsCount, setTotalCampaignsCount] = useState(0);
  const [isLoadingCampaigns, setIsLoadingCampaigns] = useState(true);
  const [campaignSearchQuery, setCampaignSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [page, setPage] = useState(1);
  const limit = 10;

  // Connected WhatsApp Phone / Status
  const [wabaPhone, setWabaPhone] = useState<string>("");
  const [wabaName, setWabaName] = useState<string>("");

  // ==========================================
  // Fetch Overview Stats & Campaigns List
  // ==========================================
  const fetchOverviewStats = useCallback(async () => {
    if (!token) return;
    try {
      const url = `${API_BASE}/broadcasts/overview-stats${
        effectiveBranchId ? `?branchId=${effectiveBranchId}` : ""
      }`;
      const res = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
          "x-branch-id": effectiveBranchId || "",
        },
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          setOverviewStats(json.data);
        }
      }
    } catch (e) {
      console.error("Failed to fetch overview stats", e);
    }
  }, [token, effectiveBranchId]);

  const fetchCampaigns = useCallback(async () => {
    if (!token) return;
    setIsLoadingCampaigns(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
      });
      if (campaignSearchQuery) params.append("search", campaignSearchQuery);
      if (statusFilter && statusFilter !== "ALL") params.append("status", statusFilter);
      if (effectiveBranchId) params.append("branchId", effectiveBranchId);

      const res = await fetch(`${API_BASE}/broadcasts?${params.toString()}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          "x-branch-id": effectiveBranchId || "",
        },
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          setCampaigns(json.data);
          setTotalCampaignsCount(json.pagination?.total || json.data.length);
        }
      }
    } catch (e) {
      console.error("Failed to fetch campaigns", e);
      toast.error("Failed to load broadcast campaigns");
    } finally {
      setIsLoadingCampaigns(false);
    }
  }, [token, effectiveBranchId, page, campaignSearchQuery, statusFilter]);

  // Fetch Meta WhatsApp status for branch
  useEffect(() => {
    if (!token || !effectiveBranchId) return;
    const fetchStatus = async () => {
      try {
        const res = await fetch(`${API_BASE}/whatsapp/integration?branchId=${effectiveBranchId}`, {
          headers: {
            Authorization: `Bearer ${token}`,
            "x-branch-id": effectiveBranchId,
          },
        });
        if (res.ok) {
          const json = await res.json();
          if (json.success && json.data) {
            if (json.data.status === "CONNECTED" && json.data.phoneNumber) {
              setWabaPhone(json.data.phoneNumber);
              setWabaName(json.data.businessName || "WhatsApp Business");
            } else {
              setWabaPhone("");
              setWabaName("");
            }
          }
        }
      } catch (e) {}
    };
    fetchStatus();
  }, [token, effectiveBranchId]);

  useEffect(() => {
    fetchOverviewStats();
    fetchCampaigns();
  }, [fetchOverviewStats, fetchCampaigns]);

  // Handle Cancel Campaign
  const handleCancelCampaign = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to cancel campaign "${name}"? Remaining queued messages will be cancelled.`)) {
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/broadcasts/${id}/cancel`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "x-branch-id": effectiveBranchId || "",
        },
      });
      const json = await res.json();
      if (res.ok && json.success) {
        toast.success(`Campaign "${name}" has been cancelled.`);
        fetchCampaigns();
        fetchOverviewStats();
      } else {
        toast.error(json.message || "Could not cancel campaign.");
      }
    } catch (e) {
      toast.error("Network error cancelling campaign.");
    }
  };

  // Handle Pause Campaign
  const handlePauseCampaign = async (id: string, name: string) => {
    try {
      const res = await fetch(`${API_BASE}/broadcasts/${id}/pause`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "x-branch-id": effectiveBranchId || "",
        },
      });
      const json = await res.json();
      if (res.ok && json.success) {
        toast.success(`Campaign "${name}" has been paused.`);
        fetchCampaigns();
        fetchOverviewStats();
      } else {
        toast.error(json.message || "Could not pause campaign.");
      }
    } catch (e) {
      toast.error("Network error pausing campaign.");
    }
  };

  // Handle Resume Campaign
  const handleResumeCampaign = async (id: string, name: string) => {
    try {
      const res = await fetch(`${API_BASE}/broadcasts/${id}/resume`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "x-branch-id": effectiveBranchId || "",
        },
      });
      const json = await res.json();
      if (res.ok && json.success) {
        toast.success(`Campaign "${name}" has been resumed.`);
        fetchCampaigns();
        fetchOverviewStats();
      } else {
        toast.error(json.message || "Could not resume campaign.");
      }
    } catch (e) {
      toast.error("Network error resuming campaign.");
    }
  };

  // Handle Duplicate Campaign
  const handleDuplicateCampaign = async (id: string, name: string) => {
    try {
      const res = await fetch(`${API_BASE}/broadcasts/${id}/duplicate`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "x-branch-id": effectiveBranchId || "",
        },
      });
      const json = await res.json();
      if (res.ok && json.success) {
        toast.success(`Campaign duplicated as draft "${json.data?.name}".`);
        fetchCampaigns();
      } else {
        toast.error(json.message || "Could not duplicate campaign.");
      }
    } catch (e) {
      toast.error("Network error duplicating campaign.");
    }
  };

  // Export Campaigns CSV
  const handleExportCampaigns = () => {
    if (campaigns.length === 0) {
      toast.info("No campaign data available to export.");
      return;
    }
    const headers = ["Name", "Status", "Category", "Template", "Audience", "Sent", "Delivered", "Read", "Failed", "Created At"];
    const rows = campaigns.map((c) => [
      `"${c.name.replace(/"/g, '""')}"`,
      c.status,
      c.campaignCategory,
      `"${c.templateNameSnapshot || ""}"`,
      c.totalRecipients,
      c.sentCount,
      c.deliveredCount,
      c.readCount,
      c.failedCount,
      new Date(c.createdAt).toLocaleString(),
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `whatsapp_campaigns_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Campaigns summary exported as CSV.");
  };

  // Status Badge Helper
  const renderStatusBadge = (status: CampaignStatus) => {
    switch (status) {
      case "COMPLETED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Completed
          </span>
        );
      case "PROCESSING":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 animate-pulse">
            <RefreshCw className="w-3.5 h-3.5 text-blue-600 animate-spin" /> Processing
          </span>
        );
      case "QUEUED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
            <Clock className="w-3.5 h-3.5 text-indigo-600" /> Queued
          </span>
        );
      case "PAUSED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            <Clock className="w-3.5 h-3.5 text-amber-600" /> Paused
          </span>
        );
      case "SCHEDULED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-violet-50 text-violet-700 border border-violet-200">
            <Calendar className="w-3.5 h-3.5 text-violet-600" /> Scheduled
          </span>
        );
      case "COMPLETED_WITH_ERRORS":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            <AlertCircle className="w-3.5 h-3.5 text-amber-600" /> Partial Delivery
          </span>
        );
      case "CANCELLED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-300">
            <Ban className="w-3.5 h-3.5 text-slate-500" /> Cancelled
          </span>
        );
      case "FAILED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-200">
            <XCircle className="w-3.5 h-3.5 text-red-600" /> Failed
          </span>
        );
      case "DRAFT":
      case "READY":
      case "VALIDATING":
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-50 text-slate-700 border border-slate-200">
            Draft
          </span>
        );
    }
  };

  return (
    <div className="w-full flex-1 flex flex-col min-h-0 bg-[#f8fafc] text-slate-900">
      {/* Top Banner Navigation */}
      <div className="bg-white border-b border-slate-200 px-6 py-3.5 flex items-center justify-between shadow-2xs shrink-0">
        <div className="flex items-center gap-3">
          {onBackToChats && (
            <button
              type="button"
              onClick={onBackToChats}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Chats
            </button>
          )}
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-emerald-50 text-[#00a884]">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-slate-900 leading-tight">
                WhatsApp Broadcast Campaigns
              </h1>
              <p className="text-[11px] text-slate-500">
                Official Meta Cloud API &bull; Verified Templates &bull; Real-time Delivery Tracking
              </p>
            </div>
          </div>
        </div>

        {/* Top Right Quick Stats / Phone */}
        <div className="flex items-center gap-3 text-xs">
          {wabaPhone && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50/70 text-emerald-800 border border-emerald-200/60 font-medium text-[11px]">
              <Phone className="w-3 h-3 text-emerald-600" />
              <span>{wabaPhone}</span>
              <span className="text-slate-400">&bull;</span>
              <span className="text-emerald-700 font-semibold">{wabaName || "Connected"}</span>
            </div>
          )}
          {currentSubView !== "overview" && (
            <button
              type="button"
              onClick={() => {
                setCurrentSubView("overview");
                setSelectedCampaignId(null);
                fetchCampaigns();
                fetchOverviewStats();
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            >
              Overview List
            </button>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
        {currentSubView === "overview" && (
          <>
            {/* 1. Summary Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs hover:shadow-xs transition-shadow">
                <div className="flex items-center justify-between text-slate-500 mb-2">
                  <span className="text-xs font-semibold">Total Campaigns</span>
                  <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600">
                    <Layers className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-2xl font-bold text-slate-900">{overviewStats.totalCampaigns}</div>
                <p className="text-[11px] text-slate-400 mt-1">Created in CRM</p>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs hover:shadow-xs transition-shadow">
                <div className="flex items-center justify-between text-slate-500 mb-2">
                  <span className="text-xs font-semibold">Messages Sent</span>
                  <div className="p-1.5 rounded-lg bg-blue-50 text-blue-600">
                    <Send className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-2xl font-bold text-blue-700">{overviewStats.totalMessagesSent}</div>
                <p className="text-[11px] text-slate-400 mt-1">Submitted to Meta</p>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs hover:shadow-xs transition-shadow">
                <div className="flex items-center justify-between text-slate-500 mb-2">
                  <span className="text-xs font-semibold">Delivered</span>
                  <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">
                    <CheckCheck className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-2xl font-bold text-emerald-700">{overviewStats.totalDelivered}</div>
                <p className="text-[11px] text-emerald-600 mt-1">
                  {overviewStats.totalMessagesSent > 0
                    ? `${Math.round((overviewStats.totalDelivered / overviewStats.totalMessagesSent) * 100)}% delivery rate`
                    : "0% delivery rate"}
                </p>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs hover:shadow-xs transition-shadow">
                <div className="flex items-center justify-between text-slate-500 mb-2">
                  <span className="text-xs font-semibold">Read</span>
                  <div className="p-1.5 rounded-lg bg-teal-50 text-teal-600">
                    <Eye className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-2xl font-bold text-teal-700">{overviewStats.totalRead}</div>
                <p className="text-[11px] text-slate-400 mt-1">Confirmed read receipts</p>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs hover:shadow-xs transition-shadow">
                <div className="flex items-center justify-between text-slate-500 mb-2">
                  <span className="text-xs font-semibold">Failed</span>
                  <div className="p-1.5 rounded-lg bg-rose-50 text-rose-600">
                    <AlertCircle className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-2xl font-bold text-rose-700">{overviewStats.totalFailed}</div>
                <p className="text-[11px] text-slate-400 mt-1">Permanent or API errors</p>
              </div>
            </div>

            {/* 2. Controls & Actions Bar */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                {/* Search */}
                <div className="relative flex-1 sm:w-64">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={campaignSearchQuery}
                    onChange={(e) => {
                      setCampaignSearchQuery(e.target.value);
                      setPage(1);
                    }}
                    placeholder="Search by campaign name..."
                    className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:bg-white focus:text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all shadow-2xs"
                  />
                  {campaignSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setCampaignSearchQuery("")}
                      className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Status Filter */}
                <div className="flex items-center gap-1.5">
                  <Filter className="w-3.5 h-3.5 text-slate-400" />
                  <select
                    value={statusFilter}
                    onChange={(e) => {
                      setStatusFilter(e.target.value);
                      setPage(1);
                    }}
                    className="text-xs py-1.5 px-2.5 rounded-lg border border-slate-300 bg-white text-slate-900 focus:bg-white focus:text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all shadow-2xs"
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="DRAFT">Draft</option>
                    <option value="QUEUED">Queued</option>
                    <option value="PROCESSING">Processing</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="COMPLETED_WITH_ERRORS">Partial Delivery</option>
                    <option value="CANCELLED">Cancelled</option>
                    <option value="FAILED">Failed</option>
                  </select>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2.5 w-full md:w-auto justify-end">
                <button
                  type="button"
                  onClick={() => {
                    fetchCampaigns();
                    fetchOverviewStats();
                  }}
                  title="Refresh campaigns"
                  className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
                {canExportBroadcast && (
                  <button
                    type="button"
                    onClick={handleExportCampaigns}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5 text-slate-500" />
                    <span>Export CSV</span>
                  </button>
                )}
                {canCreateBroadcast && (
                  <button
                    type="button"
                    onClick={() => setCurrentSubView("create")}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[#00a884] hover:bg-[#008f6f] shadow-2xs hover:shadow-xs transition-all cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Create Broadcast</span>
                  </button>
                )}
              </div>
            </div>

            {/* 3. Campaigns Table */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50/75 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
                      <th className="py-3 px-4">Campaign Name</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-3">Category</th>
                      <th className="py-3 px-3">Template</th>
                      <th className="py-3 px-3 text-center">Audience</th>
                      <th className="py-3 px-4">Delivery Progress</th>
                      <th className="py-3 px-3">Created</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">
                    {isLoadingCampaigns ? (
                      <tr>
                        <td colSpan={8} className="py-12 text-center text-slate-400">
                          <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-emerald-500" />
                          <span>Loading broadcast campaigns...</span>
                        </td>
                      </tr>
                    ) : campaigns.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-12 text-center text-slate-400">
                          <div className="max-w-xs mx-auto space-y-2">
                            <Sparkles className="w-8 h-8 text-slate-300 mx-auto" />
                            <p className="text-sm font-semibold text-slate-700">No campaigns found</p>
                            <p className="text-xs text-slate-400">
                              {campaignSearchQuery || statusFilter !== "ALL"
                                ? "No campaigns match your filter criteria."
                                : "Create your first WhatsApp broadcast campaign to reach your leads."}
                            </p>
                            <button
                              type="button"
                              onClick={() => setCurrentSubView("create")}
                              className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#00a884] hover:bg-[#008f6f]"
                            >
                              <Plus className="w-3.5 h-3.5" /> Create Broadcast
                            </button>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      campaigns.map((camp) => {
                        const deliveredTotal = camp.deliveredCount + camp.readCount;
                        const pct = camp.totalRecipients > 0 ? Math.round((deliveredTotal / camp.totalRecipients) * 100) : 0;
                        return (
                          <tr key={camp.id} className="hover:bg-slate-50/75 transition-colors">
                            <td className="py-3 px-4">
                              <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                                <span>{camp.name}</span>
                              </div>
                              {camp.description && (
                                <p className="text-[11px] text-slate-400 truncate max-w-xs">{camp.description}</p>
                              )}
                              {camp.branch && (
                                <span className="inline-block text-[10px] text-slate-400">
                                  {camp.branch.name}
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-3">{renderStatusBadge(camp.status)}</td>
                            <td className="py-3 px-3">
                              <span className="inline-block px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-600">
                                {camp.campaignCategory}
                              </span>
                            </td>
                            <td className="py-3 px-3">
                              <div className="text-slate-800 font-semibold">{camp.templateNameSnapshot || "N/A"}</div>
                              <span className="text-[10px] text-slate-400 uppercase font-mono">
                                {camp.templateLanguage || "en"}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-center">
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-800 font-bold">
                                <Users className="w-3 h-3 text-slate-500" />
                                {camp.totalRecipients}
                              </span>
                            </td>
                            <td className="py-3 px-4 min-w-[160px]">
                              <div className="flex items-center justify-between text-[11px] mb-1">
                                <span className="text-slate-500">
                                  {camp.sentCount} sent &bull; {camp.deliveredCount} del &bull; {camp.readCount} read
                                </span>
                                <span className="font-bold text-slate-700">{pct}%</span>
                              </div>
                              <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden flex">
                                <div
                                  style={{
                                    width: `${camp.totalRecipients > 0 ? (camp.readCount / camp.totalRecipients) * 100 : 0}%`,
                                  }}
                                  className="bg-teal-500 h-full"
                                  title={`Read: ${camp.readCount}`}
                                />
                                <div
                                  style={{
                                    width: `${camp.totalRecipients > 0 ? (camp.deliveredCount / camp.totalRecipients) * 100 : 0}%`,
                                  }}
                                  className="bg-emerald-500 h-full"
                                  title={`Delivered: ${camp.deliveredCount}`}
                                />
                                <div
                                  style={{
                                    width: `${camp.totalRecipients > 0 ? (camp.failedCount / camp.totalRecipients) * 100 : 0}%`,
                                  }}
                                  className="bg-rose-500 h-full"
                                  title={`Failed: ${camp.failedCount}`}
                                />
                              </div>
                            </td>
                            <td className="py-3 px-3 text-slate-500">
                              <div>{new Date(camp.createdAt).toLocaleDateString()}</div>
                              <span className="text-[10px] text-slate-400">
                                by {camp.createdBy?.name || "User"}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedCampaignId(camp.id);
                                    setCurrentSubView("details");
                                  }}
                                  title="View Campaign Details & Recipient Reports"
                                  className="px-2.5 py-1 rounded-md text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 transition-colors"
                                >
                                  Details
                                </button>
                                {canCancelBroadcast && (camp.status === "QUEUED" || camp.status === "PROCESSING") && (
                                  <button
                                    type="button"
                                    onClick={() => handlePauseCampaign(camp.id, camp.name)}
                                    title="Pause Campaign"
                                    className="px-2 py-1 rounded-md text-xs font-semibold text-amber-600 bg-amber-50 hover:bg-amber-100 transition-colors"
                                  >
                                    Pause
                                  </button>
                                )}
                                {canCancelBroadcast && camp.status === "PAUSED" && (
                                  <button
                                    type="button"
                                    onClick={() => handleResumeCampaign(camp.id, camp.name)}
                                    title="Resume Campaign"
                                    className="px-2 py-1 rounded-md text-xs font-semibold text-emerald-600 bg-emerald-50 hover:bg-emerald-100 transition-colors"
                                  >
                                    Resume
                                  </button>
                                )}
                                {canCancelBroadcast && (camp.status === "QUEUED" || camp.status === "PROCESSING" || camp.status === "SCHEDULED" || camp.status === "PAUSED") && (
                                  <button
                                    type="button"
                                    onClick={() => handleCancelCampaign(camp.id, camp.name)}
                                    title="Cancel In-Progress Campaign"
                                    className="px-2 py-1 rounded-md text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 transition-colors"
                                  >
                                    Cancel
                                  </button>
                                )}
                                {canCreateBroadcast && (
                                  <button
                                    type="button"
                                    onClick={() => handleDuplicateCampaign(camp.id, camp.name)}
                                    title="Duplicate as new draft"
                                    className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                                  >
                                    <Copy className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Table Pagination */}
              {totalCampaignsCount > limit && (
                <div className="p-3 bg-slate-50/75 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
                  <span>
                    Showing {(page - 1) * limit + 1} to {Math.min(page * limit, totalCampaignsCount)} of{" "}
                    {totalCampaignsCount} campaigns
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="px-2.5 py-1 rounded-md border border-slate-200 bg-white disabled:opacity-50 hover:bg-slate-50"
                    >
                      Previous
                    </button>
                    <span className="font-semibold text-slate-700 px-1">Page {page}</span>
                    <button
                      type="button"
                      disabled={page * limit >= totalCampaignsCount}
                      onClick={() => setPage((p) => p + 1)}
                      className="px-2.5 py-1 rounded-md border border-slate-200 bg-white disabled:opacity-50 hover:bg-slate-50"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {/* Create Broadcast Wizard */}
        {currentSubView === "create" && (
          <CreateBroadcastWizard
            effectiveBranchId={effectiveBranchId}
            token={token}
            onCancel={() => {
              setCurrentSubView("overview");
              fetchCampaigns();
              fetchOverviewStats();
            }}
            onCampaignLaunched={(newCampaignId) => {
              setSelectedCampaignId(newCampaignId);
              setCurrentSubView("details");
              fetchCampaigns();
              fetchOverviewStats();
            }}
          />
        )}

        {/* Campaign Details & Recipient Level Report */}
        {currentSubView === "details" && selectedCampaignId && (
          <CampaignDetailsView
            campaignId={selectedCampaignId}
            token={token}
            effectiveBranchId={effectiveBranchId}
            onBack={() => {
              setCurrentSubView("overview");
              setSelectedCampaignId(null);
              fetchCampaigns();
              fetchOverviewStats();
            }}
          />
        )}
      </div>
    </div>
  );
}

// ==========================================
// Subcomponent 1: Create Broadcast Wizard (5 Steps)
// ==========================================

interface CreateWizardProps {
  effectiveBranchId: string;
  token: string | null;
  onCancel: () => void;
  onCampaignLaunched: (campaignId: string) => void;
}

function CreateBroadcastWizard({ effectiveBranchId, token, onCancel, onCampaignLaunched }: CreateWizardProps) {
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4 | 5>(1);

  // Step 1: Campaign Details
  const [campaignName, setCampaignName] = useState("");
  const [description, setDescription] = useState("");
  const [campaignCategory, setCampaignCategory] = useState<"MARKETING" | "UTILITY" | "AUTHENTICATION">("MARKETING");
  const [connectedPhone, setConnectedPhone] = useState("");
  const [wabaConnected, setWabaConnected] = useState<boolean | null>(null);
  const [connectionMessage, setConnectionMessage] = useState<string>("");

  // Step 2: Audience Filter & Excel Source
  const [audienceSource, setAudienceSource] = useState<"CRM_LEADS" | "EXCEL_UPLOAD">("CRM_LEADS");
  const [uploadedFileName, setUploadedFileName] = useState<string>("");
  const [uploadedContacts, setUploadedContacts] = useState<any[]>([]);
  const [rawExcelRows, setRawExcelRows] = useState<any[]>([]);
  const [detectedHeaders, setDetectedHeaders] = useState<string[]>([]);
  const [selectedPhoneColumn, setSelectedPhoneColumn] = useState<string>("");
  const [selectedNameColumn, setSelectedNameColumn] = useState<string>("");
  const [selectedCourseColumn, setSelectedCourseColumn] = useState<string>("");
  const [saveAsLeads, setSaveAsLeads] = useState<boolean>(false);

  const [leadStatus, setLeadStatus] = useState<string>("ALL");
  const [courseInterest, setCourseInterest] = useState<string>("ALL");
  const [assignedUserId, setAssignedUserId] = useState<string>("ALL");
  const [leadSource, setLeadSource] = useState<string>("ALL");
  const [requireConsent, setRequireConsent] = useState(true);
  const [audienceSearch, setAudienceSearch] = useState("");

  const [audiencePreview, setAudiencePreview] = useState<AudiencePreviewResult | null>(null);
  const [isLoadingAudience, setIsLoadingAudience] = useState(false);
  const [selectedLeadIds, setSelectedLeadIds] = useState<string[]>([]);
  const [leadTableSearch, setLeadTableSearch] = useState<string>("");

  // Auto-sync selectedLeadIds when audience preview changes
  useEffect(() => {
    if (audiencePreview) {
      const eligible =
        audiencePreview.eligibleRecipients && audiencePreview.eligibleRecipients.length > 0
          ? audiencePreview.eligibleRecipients
          : audiencePreview.sampleRecipients || [];
      const allIds = eligible
        .map((r: any) => r.contactId || r.id || r.phoneNumber)
        .filter(Boolean);
      setSelectedLeadIds(allIds);
    }
  }, [audiencePreview]);

  // Lists for dropdowns
  const [courseList, setCourseList] = useState<Array<{ id: string; name: string }>>([]);
  const [userList, setUserList] = useState<Array<{ id: string; name: string }>>([]);
  const [sourceList, setSourceList] = useState<Array<{ id: string; name: string }>>([]);
  const [filterOptions, setFilterOptions] = useState<{
    statuses: string[];
    courses: string[];
    sources: string[];
    counselors: Array<{ id: string; name: string }>;
  }>({
    statuses: [
      "Open",
      "Admission Ready",
      "New",
      "Contacted",
      "Interested",
      "Prospect",
      "Application Submitted",
      "Admitted",
      "Enrolled",
      "Lost",
    ],
    courses: [],
    sources: [],
    counselors: [],
  });

  // Sync filter options if returned with preview calculation
  useEffect(() => {
    if (audiencePreview?.filterOptions) {
      const opts = audiencePreview.filterOptions;
      setFilterOptions((prev) => ({
        statuses: opts.statuses && opts.statuses.length > 0 ? opts.statuses : prev.statuses,
        courses: opts.courses && opts.courses.length > 0 ? opts.courses : prev.courses,
        sources: opts.sources && opts.sources.length > 0 ? opts.sources : prev.sources,
        counselors: opts.counselors && opts.counselors.length > 0 ? opts.counselors : prev.counselors,
      }));
    }
  }, [audiencePreview]);

  // Step 3: Message Template
  const [templates, setTemplates] = useState<any[]>([]);
  const [isLoadingTemplates, setIsLoadingTemplates] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<any | null>(null);
  const [templateVariables, setTemplateVariables] = useState<Record<string, string>>({});

  // Step 4 & 5: Review & Launch
  const [isValidating, setIsValidating] = useState(false);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [isLaunching, setIsLaunching] = useState(false);
  const [createdCampaignId, setCreatedCampaignId] = useState<string | null>(null);
  const [sendTiming, setSendTiming] = useState<"IMMEDIATE" | "SCHEDULED">("IMMEDIATE");
  const [scheduledDateTime, setScheduledDateTime] = useState<string>(() => {
    const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
    d.setHours(10, 0, 0, 0);
    return d.toISOString().slice(0, 16);
  });

  // Fetch Metadata for Filters (Courses, Users, Sources, WhatsApp status)
  useEffect(() => {
    if (!token) return;

    // Fetch branch WhatsApp status
    if (effectiveBranchId) {
      fetch(`${API_BASE}/whatsapp/integration?branchId=${effectiveBranchId}`, {
        headers: { Authorization: `Bearer ${token}`, "x-branch-id": effectiveBranchId },
      })
        .then((r) => r.json())
        .then((res) => {
          if (res.success && res.data) {
            const isConn = res.data.status === "CONNECTED" && Boolean(res.data.phoneNumber);
            setWabaConnected(isConn);
            if (isConn) {
              setConnectedPhone(res.data.phoneNumber);
              setConnectionMessage("");
            } else {
              setConnectedPhone("");
              setConnectionMessage(res.data.statusReason || "WhatsApp Cloud API is not connected for this branch.");
            }
          } else {
            setWabaConnected(false);
            setConnectionMessage("WhatsApp integration not found for this branch.");
          }
        })
        .catch(() => {
          setWabaConnected(false);
          setConnectionMessage("Failed to verify WhatsApp connection status.");
        });
    }

    // Fetch Audience Filter Options (Statuses, Courses, Counselors, Sources)
    const filterOptionsUrl = `${API_BASE}/broadcasts/filter-options${
      effectiveBranchId ? `?branchId=${effectiveBranchId}` : ""
    }`;
    fetch(filterOptionsUrl, {
      headers: {
        Authorization: `Bearer ${token}`,
        "x-branch-id": effectiveBranchId || "",
      },
    })
      .then((r) => r.json())
      .then((res) => {
        if (res.success && res.data) {
          setFilterOptions({
            statuses: res.data.statuses || [],
            courses: res.data.courses || [],
            sources: res.data.sources || [],
            counselors: res.data.counselors || [],
          });
          if (Array.isArray(res.data.courses)) {
            setCourseList(res.data.courses.map((c: string) => ({ id: c, name: c })));
          }
          if (Array.isArray(res.data.counselors)) {
            setUserList(res.data.counselors);
          }
          if (Array.isArray(res.data.sources)) {
            setSourceList(res.data.sources.map((s: string) => ({ id: s, name: s })));
          }
        }
      })
      .catch(() => {});

    // Fallback Fetch Users
    fetch(`${API_BASE}/users?limit=100`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((res) => {
        const rawList = Array.isArray(res.data) ? res.data : (res.data?.items || []);
        if (Array.isArray(rawList) && rawList.length > 0) {
          const parsed = rawList.map((u: any) => ({
            id: u.id,
            name: `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.name || u.email || 'Staff',
          }));
          setUserList((prev) => (prev.length > 0 ? prev : parsed));
          setFilterOptions((prev) => ({
            ...prev,
            counselors: prev.counselors.length > 0 ? prev.counselors : parsed,
          }));
        }
      })
      .catch(() => {});

    // Fallback Fetch Lead Sources
    fetch(`${API_BASE}/lead-sources`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((res) => {
        if (res.success && Array.isArray(res.data) && res.data.length > 0) {
          setSourceList(res.data);
          setFilterOptions((prev) => ({
            ...prev,
            sources: Array.from(new Set([...prev.sources, ...res.data.map((s: any) => s.name || s)])),
          }));
        }
      })
      .catch(() => {});
  }, [token, effectiveBranchId]);

  // Download Sample Template for Excel / CSV broadcast
  const handleDownloadSampleExcel = () => {
    try {
      const sampleRows = [
        { "Name": "Ramesh Kumar", "Mobile Number": "919876543210", "Course": "Java Full Stack Development" },
        { "Name": "Pooja Sharma", "Mobile Number": "919876543211", "Course": "Python Data Science" },
        { "Name": "Anil Verma", "Mobile Number": "9876543212", "Course": "Cloud DevOps" },
        { "Name": "Sneha Patel", "Mobile Number": "+91 98765 43213", "Course": "Web Development" }
      ];
      const worksheet = XLSX.utils.json_to_sheet(sampleRows);
      worksheet["!cols"] = [{ wch: 20 }, { wch: 22 }, { wch: 30 }];
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Contacts");
      XLSX.writeFile(workbook, "whatsapp_broadcast_contacts_sample.xlsx");
      toast.success("Sample Excel template downloaded!");
    } catch (e: any) {
      toast.error("Failed to generate sample Excel: " + e.message);
    }
  };

  // Preview uploaded contacts using backend validation engine
  const previewUploadedAudience = useCallback(async (contacts: any[]) => {
    if (!token) return;
    setIsLoadingAudience(true);
    try {
      const res = await fetch(`${API_BASE}/broadcasts/audience-preview`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          "x-branch-id": effectiveBranchId || "",
        },
        body: JSON.stringify({
          sourceType: "EXCEL_UPLOAD",
          uploadedContacts: contacts,
          requireConsent,
          branchId: effectiveBranchId,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          setAudiencePreview(json.data);
        }
      } else {
        const errJson = await res.json().catch(() => ({}));
        toast.error(errJson.message || "Failed to validate uploaded contacts.");
      }
    } catch (err: any) {
      console.error("Audience preview calculation error", err);
    } finally {
      setIsLoadingAudience(false);
    }
  }, [token, effectiveBranchId, requireConsent]);

  // Process rows after file read or column reassignment
  const processExcelRows = useCallback(async (rows: any[], phoneKey: string, nameKey?: string, courseKey?: string) => {
    const contacts = rows
      .map((row) => {
        const phoneVal = String(row[phoneKey] || "").trim();
        const nameVal = nameKey ? String(row[nameKey] || "").trim() : "";
        const courseVal = courseKey ? String(row[courseKey] || "").trim() : "";
        return {
          recipientName: nameVal || "Student",
          phoneNumber: phoneVal,
          course: courseVal || "General",
          customAttributes: row,
        };
      })
      .filter((c) => c.phoneNumber.length > 0);

    setUploadedContacts(contacts);

    if (contacts.length === 0) {
      toast.error("No phone numbers found under the selected column.");
      setAudiencePreview(null);
      return;
    }

    await previewUploadedAudience(contacts);
  }, [previewUploadedAudience]);

  // File upload change handler
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const data = evt.target?.result;
        const workbook = XLSX.read(data, { type: "array" });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const rows: any[] = XLSX.utils.sheet_to_json(worksheet, { defval: "" });

        if (!rows || rows.length === 0) {
          toast.error("The uploaded file does not contain any rows.");
          return;
        }

        const headers = Object.keys(rows[0] || {});
        if (headers.length === 0) {
          toast.error("No columns found in the uploaded file.");
          return;
        }

        const detectedPhone =
          headers.find((h) => /phone|mobile|whatsapp|contact|cell|number/i.test(h)) || headers[0];
        const detectedName =
          headers.find((h) => /name|student|candidate|client|recipient|customer/i.test(h)) || "";
        const detectedCourse =
          headers.find((h) => /course|interest|program|subject|remark|batch/i.test(h)) || "";

        setRawExcelRows(rows);
        setDetectedHeaders(headers);
        setUploadedFileName(file.name);
        setSelectedPhoneColumn(detectedPhone);
        setSelectedNameColumn(detectedName);
        setSelectedCourseColumn(detectedCourse);

        await processExcelRows(rows, detectedPhone, detectedName, detectedCourse);
        toast.success(`Successfully uploaded "${file.name}" with ${rows.length} rows.`);
      } catch (err: any) {
        toast.error("Failed to parse file: " + (err.message || "Invalid file format"));
      }
    };
    reader.readAsArrayBuffer(file);
    e.target.value = "";
  };

  const handleColumnChange = (phoneCol: string, nameCol: string, courseCol: string) => {
    setSelectedPhoneColumn(phoneCol);
    setSelectedNameColumn(nameCol);
    setSelectedCourseColumn(courseCol);
    if (rawExcelRows.length > 0 && phoneCol) {
      processExcelRows(rawExcelRows, phoneCol, nameCol, courseCol);
    }
  };

  // Fetch Audience Calculation on Filter Change
  const calculateAudience = useCallback(async () => {
    if (!token || audienceSource === "EXCEL_UPLOAD") return;
    setIsLoadingAudience(true);
    try {
      const params = new URLSearchParams();
      if (effectiveBranchId) params.append("branchId", effectiveBranchId);
      if (leadStatus !== "ALL") params.append("leadStatus", leadStatus);
      if (courseInterest !== "ALL") params.append("courseInterest", courseInterest);
      if (assignedUserId !== "ALL") params.append("assignedUserId", assignedUserId);
      if (leadSource !== "ALL") params.append("leadSource", leadSource);
      if (audienceSearch) params.append("search", audienceSearch);
      params.append("requireConsent", requireConsent.toString());

      const res = await fetch(`${API_BASE}/broadcasts/audience-preview?${params.toString()}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          "x-branch-id": effectiveBranchId || "",
        },
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          setAudiencePreview(json.data);
        }
      }
    } catch (e) {
      console.error("Audience preview calculation error", e);
    } finally {
      setIsLoadingAudience(false);
    }
  }, [token, effectiveBranchId, audienceSource, leadStatus, courseInterest, assignedUserId, leadSource, audienceSearch, requireConsent]);

  useEffect(() => {
    if (currentStep === 2) {
      if (audienceSource === "CRM_LEADS") {
        calculateAudience();
      } else if (audienceSource === "EXCEL_UPLOAD" && uploadedContacts.length > 0) {
        previewUploadedAudience(uploadedContacts);
      }
    }
  }, [currentStep, audienceSource, calculateAudience, previewUploadedAudience, uploadedContacts]);

  // Fetch Approved WhatsApp Templates in Step 3
  useEffect(() => {
    if (currentStep === 3 && token && effectiveBranchId) {
      setIsLoadingTemplates(true);
      fetch(`${API_BASE}/whatsapp/templates?branchId=${effectiveBranchId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          "x-branch-id": effectiveBranchId,
        },
      })
        .then((r) => r.json())
        .then((res) => {
          if (res.success && Array.isArray(res.data)) {
            // Only APPROVED templates are eligible for broadcast
            const approved = res.data.filter(
              (t: any) =>
                (t.status || "").toLowerCase() === "approved" || (t.status || "").toUpperCase() === "APPROVED"
            );
            setTemplates(approved);
          }
        })
        .catch((e) => {
          console.error("Template fetch failed", e);
          toast.error("Failed to load WhatsApp message templates");
        })
        .finally(() => {
          setIsLoadingTemplates(false);
        });
    }
  }, [currentStep, token, effectiveBranchId]);

  // Extract variables `{{1}}`, `{{2}}` from template body
  const requiredVariables = useMemo<string[]>(() => {
    if (!selectedTemplate?.bodyText) return [];
    const matches = selectedTemplate.bodyText.match(/\{\{(\d+)\}\}/g) || [];
    const unique = Array.from(new Set<string>(matches.map((m: string) => m.replace(/[\{\}]/g, ""))));
    return unique.sort((a, b) => Number(a) - Number(b));
  }, [selectedTemplate]);

  // Live rendered template preview text
  const renderedMessagePreview = useMemo(() => {
    if (!selectedTemplate?.bodyText) return "";
    let body = selectedTemplate.bodyText;
    const sampleRecip: any = audiencePreview?.eligibleRecipients?.[0] || audiencePreview?.sampleRecipients?.[0];
    requiredVariables.forEach((num) => {
      const mapped = templateVariables[num] || "";
      let displayVal = mapped;
      if (!mapped) {
        displayVal = `[Variable {{${num}}}]`;
      } else if (mapped === "{{lead.name}}") {
        displayVal = sampleRecip?.recipientName || (sampleRecip as any)?.name || "Ramesh Kumar";
      } else if (mapped === "{{lead.course}}") {
        displayVal = sampleRecip?.course || "Java Full Stack";
      } else if (mapped === "{{lead.phone}}") {
        displayVal = sampleRecip?.phoneNumber || (sampleRecip as any)?.phone || "+91 98765 43210";
      } else if (mapped === "{{branch.name}}") {
        displayVal = "V-TECH Solutions";
      } else if (mapped === "{{organization.name}}") {
        displayVal = "V-TECH Academy";
      } else if (rawExcelRows.length > 0 && rawExcelRows[0]?.[mapped] !== undefined) {
        displayVal = String(rawExcelRows[0][mapped] || `[${mapped}]`);
      }
      body = body.replace(new RegExp(`\\{\\{${num}\\}\\}`, "g"), displayVal);
    });
    return body;
  }, [selectedTemplate, requiredVariables, templateVariables, audiencePreview, rawExcelRows]);

  // Step 4 Validation Check
  const handleValidateStep4 = () => {
    const errors: string[] = [];
    if (!campaignName.trim()) errors.push("Campaign name is required.");
    if (wabaConnected === false || (!connectedPhone && wabaConnected !== true)) {
      errors.push("Cannot launch broadcast: WhatsApp Business API is disconnected. Please configure credentials in Settings -> Integrations.");
    }
    if (audienceSource === "EXCEL_UPLOAD" && (!uploadedContacts || uploadedContacts.length === 0)) {
      errors.push("Please upload an Excel or CSV file with contact numbers.");
    }
    const eligibleCount = audiencePreview?.eligibleCount ?? audiencePreview?.eligibleRecipients?.length ?? 0;
    if (eligibleCount === 0) {
      errors.push("Audience contains 0 eligible recipients. Please adjust your filters or file.");
    }
    if (!selectedTemplate) {
      errors.push("An approved WhatsApp message template must be selected.");
    }
    requiredVariables.forEach((v) => {
      if (!templateVariables[v] || !templateVariables[v].trim()) {
        errors.push(`Variable {{${v}}} has not been mapped.`);
      }
    });

    setValidationErrors(errors);
    return errors.length === 0;
  };

  // Step 5: Launch Campaign
  const handleLaunchCampaign = async () => {
    if (!token || !effectiveBranchId) {
      toast.error("Organization or branch authorization missing.");
      return;
    }
    if (!handleValidateStep4()) {
      toast.error("Please resolve the validation errors before launching.");
      return;
    }

    setIsLaunching(true);
    try {
      // 1. Create Campaign in DRAFT
      const payload = {
        name: campaignName.trim(),
        description: description.trim() || undefined,
        campaignCategory,
        branchId: effectiveBranchId,
        templateId: selectedTemplate.id,
        templateNameSnapshot: selectedTemplate.name,
        templateLanguage: selectedTemplate.language || "en",
        templateCategorySnapshot: selectedTemplate.category || campaignCategory,
        audienceFilter: {
          sourceType: audienceSource,
          uploadedContacts: audienceSource === "EXCEL_UPLOAD" ? uploadedContacts : undefined,
          saveAsLeads: audienceSource === "EXCEL_UPLOAD" ? saveAsLeads : undefined,
          leadStatus: audienceSource === "CRM_LEADS" && leadStatus !== "ALL" ? leadStatus : undefined,
          courseInterest: audienceSource === "CRM_LEADS" && courseInterest !== "ALL" ? courseInterest : undefined,
          assignedUserId: audienceSource === "CRM_LEADS" && assignedUserId !== "ALL" ? assignedUserId : undefined,
          leadSource: audienceSource === "CRM_LEADS" && leadSource !== "ALL" ? leadSource : undefined,
          requireConsent,
          templateVariables,
          selectedContactIds: selectedLeadIds,
        },
      };

      const createRes = await fetch(`${API_BASE}/broadcasts`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          "x-branch-id": effectiveBranchId,
        },
        body: JSON.stringify(payload),
      });

      const createJson = await createRes.json();
      if (!createRes.ok || !createJson.success) {
        const errorMsg = Array.isArray(createJson.message)
          ? createJson.message.join(", ")
          : createJson.message || "Failed to create campaign draft";
        throw new Error(errorMsg);
      }

      const campaignId = createJson.data?.id;
      setCreatedCampaignId(campaignId);

      // 2. Launch or Schedule Campaign
      const isScheduled = sendTiming === "SCHEDULED";
      const sendRes = await fetch(
        isScheduled
          ? `${API_BASE}/broadcasts/${campaignId}/schedule`
          : `${API_BASE}/broadcasts/${campaignId}/send`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            "x-branch-id": effectiveBranchId,
          },
          ...(isScheduled
            ? { body: JSON.stringify({ scheduledAt: new Date(scheduledDateTime).toISOString() }) }
            : {}),
        },
      );

      const sendJson = await sendRes.json();
      if (!sendRes.ok || !sendJson.success) {
        const errorMsg = Array.isArray(sendJson.message)
          ? sendJson.message.join(", ")
          : sendJson.message || "Failed to process campaign delivery";
        throw new Error(errorMsg);
      }

      if (isScheduled) {
        toast.success(`Broadcast campaign "${campaignName}" scheduled for ${new Date(scheduledDateTime).toLocaleString()}!`);
      } else {
        toast.success(`Broadcast campaign "${campaignName}" launched successfully!`);
      }
      onCampaignLaunched(campaignId);
    } catch (e: any) {
      console.error("Campaign launch error:", e);
      toast.error(e.message || "Failed to launch broadcast campaign");
    } finally {
      setIsLaunching(false);
    }
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden max-w-5xl mx-auto">
      {/* Wizard Header & Stepper */}
      <div className="border-b border-slate-200 bg-slate-50/75 p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Create WhatsApp Broadcast</h2>
            <p className="text-xs text-slate-500">Configure audience, select approved template, and launch</p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 5-Step Horizontal Breadcrumbs */}
        <div className="grid grid-cols-5 gap-2 text-center text-xs">
          {[
            { num: 1, label: "Details" },
            { num: 2, label: "Audience" },
            { num: 3, label: "Template" },
            { num: 4, label: "Review" },
            { num: 5, label: "Launch" },
          ].map((s) => {
            const isDone = currentStep > s.num;
            const isCurr = currentStep === s.num;
            return (
              <div
                key={s.num}
                className={cn(
                  "p-2 rounded-lg border font-semibold flex items-center justify-center gap-1.5 transition-all",
                  isCurr
                    ? "bg-white border-[#00a884] text-[#00a884] shadow-2xs"
                    : isDone
                    ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                    : "bg-slate-100/60 border-slate-200 text-slate-400"
                )}
              >
                <span
                  className={cn(
                    "w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold",
                    isCurr
                      ? "bg-[#00a884] text-white"
                      : isDone
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-200 text-slate-600"
                  )}
                >
                  {isDone ? <Check className="w-3 h-3" /> : s.num}
                </span>
                <span className="hidden sm:inline">{s.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Step Content */}
      <div className="p-6">
        {/* ==================================================== */}
        {/* STEP 1: CAMPAIGN DETAILS                             */}
        {/* ==================================================== */}
        {currentStep === 1 && (
          <div className="space-y-5 max-w-xl">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Campaign Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={campaignName}
                onChange={(e) => setCampaignName(e.target.value)}
                placeholder="e.g. November Batch Admissions Webinar Invite"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:bg-white focus:text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all shadow-2xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Internal Description (Optional)
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                placeholder="Brief internal context for counselors and admins..."
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:bg-white focus:text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all shadow-2xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                WhatsApp Business Account & Phone
              </label>
              <div className={cn(
                "p-3 rounded-lg border flex items-center gap-3",
                wabaConnected
                  ? "bg-emerald-50/50 border-emerald-200"
                  : wabaConnected === false
                  ? "bg-rose-50/50 border-rose-200"
                  : "bg-slate-50 border-slate-200"
              )}>
                <div className={cn(
                  "p-2 rounded-full",
                  wabaConnected
                    ? "bg-emerald-100 text-emerald-700"
                    : wabaConnected === false
                    ? "bg-rose-100 text-rose-700"
                    : "bg-slate-200 text-slate-600"
                )}>
                  <Phone className="w-4 h-4" />
                </div>
                <div className="flex-1">
                  <div className="text-xs font-bold flex items-center gap-2">
                    {wabaConnected ? (
                      <>
                        <span className="text-slate-900">{connectedPhone}</span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-100 text-emerald-800 font-bold">CONNECTED</span>
                      </>
                    ) : wabaConnected === false ? (
                      <>
                        <span className="text-rose-900 font-semibold">WhatsApp Cloud API Disconnected</span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] bg-rose-100 text-rose-800 font-bold">DISCONNECTED</span>
                      </>
                    ) : (
                      <span className="text-slate-500 font-medium">Checking WhatsApp integration status...</span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {wabaConnected
                      ? "Official WhatsApp Cloud WABA connected to current branch"
                      : (connectionMessage || "Configure credentials in Settings > Integrations to enable broadcast campaigns")}
                  </div>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Campaign Category / Purpose <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { id: "MARKETING", label: "Marketing", desc: "Offers, invitations, promotions" },
                  { id: "UTILITY", label: "Utility", desc: "Batch updates, reminders, receipts" },
                  { id: "AUTHENTICATION", label: "Authentication", desc: "OTP or verification codes" },
                ].map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCampaignCategory(cat.id as any)}
                    className={cn(
                      "p-3 rounded-lg border text-left transition-all",
                      campaignCategory === cat.id
                        ? "border-[#00a884] bg-emerald-50/40 text-slate-900 ring-1 ring-[#00a884]"
                        : "border-slate-200 bg-white hover:bg-slate-50 text-slate-600"
                    )}
                  >
                    <div className="font-bold text-xs">{cat.label}</div>
                    <div className="text-[10px] text-slate-400 mt-1 leading-tight">{cat.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ==================================================== */}
        {/* STEP 2: SELECT AUDIENCE                              */}
        {/* ==================================================== */}
        {currentStep === 2 && (
          <div className="space-y-6">
            {/* Top Source Switcher */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-200/80">
              <div>
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Target Audience Source
                </h3>
                <p className="text-[11px] text-slate-500">
                  Select whether to broadcast to existing CRM Leads or upload an external Excel/CSV list.
                </p>
              </div>

              <div className="inline-flex p-1 bg-slate-100 rounded-xl border border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setAudienceSource("CRM_LEADS");
                    setTimeout(() => calculateAudience(), 50);
                  }}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer",
                    audienceSource === "CRM_LEADS"
                      ? "bg-white text-emerald-800 shadow-2xs font-bold"
                      : "text-slate-600 hover:text-slate-900"
                  )}
                >
                  <Users className="w-3.5 h-3.5 text-emerald-600" />
                  CRM Leads
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAudienceSource("EXCEL_UPLOAD");
                    if (uploadedContacts.length > 0) {
                      previewUploadedAudience(uploadedContacts);
                    } else {
                      setAudiencePreview(null);
                    }
                  }}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer",
                    audienceSource === "EXCEL_UPLOAD"
                      ? "bg-white text-emerald-800 shadow-2xs font-bold"
                      : "text-slate-600 hover:text-slate-900"
                  )}
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                  Upload Excel / CSV
                </button>
              </div>
            </div>

            {audienceSource === "EXCEL_UPLOAD" ? (
              <div className="space-y-4">
                {/* File Upload Box */}
                {!uploadedFileName ? (
                  <div className="border-2 border-dashed border-emerald-300 hover:border-emerald-500 bg-emerald-50/40 rounded-2xl p-6 sm:p-8 text-center transition-colors">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-3 shadow-2xs">
                      <FileUp className="w-6 h-6" />
                    </div>
                    <div className="text-sm font-bold text-slate-800 mb-1">
                      Upload Excel or CSV Contacts Sheet
                    </div>
                    <p className="text-xs text-slate-500 max-w-md mx-auto mb-5">
                      Upload numbers of students or contacts who are not in the CRM. Supports .xlsx, .xls, and .csv files.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-3">
                      <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#00a884] hover:bg-[#008f6f] cursor-pointer shadow-sm transition-all">
                        <UploadCloud className="w-4 h-4" />
                        Choose Excel/CSV File
                        <input
                          type="file"
                          accept=".xlsx,.xls,.csv"
                          onChange={handleFileUpload}
                          className="hidden"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={handleDownloadSampleExcel}
                        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 shadow-2xs transition-all"
                      >
                        <Download className="w-3.5 h-3.5 text-emerald-600" />
                        Download Sample Template
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-4">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                          <FileSpreadsheet className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-900 flex items-center gap-2">
                            {uploadedFileName}
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                              {rawExcelRows.length} rows loaded
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500">
                            Columns mapped successfully. You can adjust column associations below.
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleDownloadSampleExcel}
                          className="text-[11px] font-medium text-slate-600 hover:text-emerald-700 flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer"
                        >
                          <Download className="w-3 h-3 text-emerald-600" /> Sample
                        </button>
                        <label className="text-[11px] font-medium text-emerald-700 hover:text-emerald-800 cursor-pointer flex items-center gap-1 px-2.5 py-1 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100/70">
                          <RotateCcw className="w-3 h-3" /> Change File
                          <input
                            type="file"
                            accept=".xlsx,.xls,.csv"
                            onChange={handleFileUpload}
                            className="hidden"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setUploadedFileName("");
                            setUploadedContacts([]);
                            setRawExcelRows([]);
                            setAudiencePreview(null);
                          }}
                          className="text-[11px] font-medium text-red-600 hover:text-red-700 flex items-center gap-1 px-2.5 py-1 rounded-lg border border-red-200 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" /> Remove
                        </button>
                      </div>
                    </div>

                    {/* Column Mapping Selector */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50/70 p-3 rounded-xl border border-slate-200/70">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          Phone / WhatsApp Number Column <span className="text-red-500">*</span>
                        </label>
                        <select
                          value={selectedPhoneColumn}
                          onChange={(e) =>
                            handleColumnChange(e.target.value, selectedNameColumn, selectedCourseColumn)
                          }
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white font-medium text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                        >
                          {detectedHeaders.map((h) => (
                            <option key={h} value={h}>
                              {h}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          Contact / Student Name Column
                        </label>
                        <select
                          value={selectedNameColumn}
                          onChange={(e) =>
                            handleColumnChange(selectedPhoneColumn, e.target.value, selectedCourseColumn)
                          }
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white font-medium text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                        >
                          <option value="">-- None (Default: "Student") --</option>
                          {detectedHeaders.map((h) => (
                            <option key={h} value={h}>
                              {h}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          Course / Custom Column
                        </label>
                        <select
                          value={selectedCourseColumn}
                          onChange={(e) =>
                            handleColumnChange(selectedPhoneColumn, selectedNameColumn, e.target.value)
                          }
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white font-medium text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                        >
                          <option value="">-- None (Default: "General") --</option>
                          {detectedHeaders.map((h) => (
                            <option key={h} value={h}>
                              {h}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Optional Auto-Save as Leads checkbox */}
                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="checkbox"
                        id="saveAsLeadsCheck"
                        checked={saveAsLeads}
                        onChange={(e) => setSaveAsLeads(e.target.checked)}
                        className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 h-4 w-4"
                      />
                      <label htmlFor="saveAsLeadsCheck" className="text-xs font-medium text-slate-700 cursor-pointer">
                        Also auto-create these contacts as new leads in the CRM database
                      </label>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="text-[11px] font-medium text-slate-500">
                    Filter CRM leads by status, course, assigned staff, or acquisition source:
                  </div>
                  {(leadStatus !== "ALL" ||
                    courseInterest !== "ALL" ||
                    assignedUserId !== "ALL" ||
                    leadSource !== "ALL") && (
                    <button
                      type="button"
                      onClick={() => {
                        setLeadStatus("ALL");
                        setCourseInterest("ALL");
                        setAssignedUserId("ALL");
                        setLeadSource("ALL");
                      }}
                      className="text-[11px] font-semibold text-emerald-600 hover:text-emerald-700 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <span>Reset Filters</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {/* Lead Status */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Lead Status
                      {leadStatus !== "ALL" && (
                        <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-emerald-100 text-emerald-800 font-medium">
                          Active
                        </span>
                      )}
                    </label>
                    <select
                      value={leadStatus}
                      onChange={(e) => setLeadStatus(e.target.value)}
                      className={cn(
                        "w-full px-2.5 py-1.5 text-xs rounded-lg border bg-white text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 transition-all shadow-2xs",
                        leadStatus !== "ALL"
                          ? "border-emerald-500 ring-1 ring-emerald-500/30 font-medium text-emerald-950"
                          : "border-slate-300"
                      )}
                    >
                      <option value="ALL">All Statuses</option>
                      {filterOptions.statuses.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Course Interest */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Course Interest
                      {courseInterest !== "ALL" && (
                        <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-emerald-100 text-emerald-800 font-medium">
                          Active
                        </span>
                      )}
                    </label>
                    <select
                      value={courseInterest}
                      onChange={(e) => setCourseInterest(e.target.value)}
                      className={cn(
                        "w-full px-2.5 py-1.5 text-xs rounded-lg border bg-white text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 transition-all shadow-2xs",
                        courseInterest !== "ALL"
                          ? "border-emerald-500 ring-1 ring-emerald-500/30 font-medium text-emerald-950"
                          : "border-slate-300"
                      )}
                    >
                      <option value="ALL">All Courses</option>
                      {filterOptions.courses.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Assigned User */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Assigned Counselor
                      {assignedUserId !== "ALL" && (
                        <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-emerald-100 text-emerald-800 font-medium">
                          Active
                        </span>
                      )}
                    </label>
                    <select
                      value={assignedUserId}
                      onChange={(e) => setAssignedUserId(e.target.value)}
                      className={cn(
                        "w-full px-2.5 py-1.5 text-xs rounded-lg border bg-white text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 transition-all shadow-2xs",
                        assignedUserId !== "ALL"
                          ? "border-emerald-500 ring-1 ring-emerald-500/30 font-medium text-emerald-950"
                          : "border-slate-300"
                      )}
                    >
                      <option value="ALL">All Staff</option>
                      {filterOptions.counselors.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Lead Source */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Lead Source
                      {leadSource !== "ALL" && (
                        <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-emerald-100 text-emerald-800 font-medium">
                          Active
                        </span>
                      )}
                    </label>
                    <select
                      value={leadSource}
                      onChange={(e) => setLeadSource(e.target.value)}
                      className={cn(
                        "w-full px-2.5 py-1.5 text-xs rounded-lg border bg-white text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 transition-all shadow-2xs",
                        leadSource !== "ALL"
                          ? "border-emerald-500 ring-1 ring-emerald-500/30 font-medium text-emerald-950"
                          : "border-slate-300"
                      )}
                    >
                      <option value="ALL">All Sources</option>
                      {filterOptions.sources.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* Consent Safeguard Toggle */}
            <div className="p-3 bg-amber-50/70 rounded-xl border border-amber-200/80 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-amber-600 shrink-0" />
                <div>
                  <div className="text-xs font-bold text-amber-900">Enforce WhatsApp Consent & Opt-Out Rules</div>
                  <div className="text-[11px] text-amber-700">
                    Contacts who have opted out or revoked messaging consent will be automatically excluded.
                  </div>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={requireConsent}
                  onChange={(e) => setRequireConsent(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-slate-300 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#00a884]"></div>
              </label>
            </div>

            {/* Live Calculation Cards & Sample List */}
            {(() => {
              const totalMatches = audiencePreview?.totalMatches ?? audiencePreview?.totalMatched ?? 0;
              const eligibleCount = audiencePreview?.eligibleCount ?? audiencePreview?.eligibleRecipients?.length ?? 0;
              const excludedCount = audiencePreview?.excludedCount ?? audiencePreview?.excludedRecipients?.length ?? 0;
              const duplicateCount = audiencePreview?.duplicateCount ?? audiencePreview?.duplicatesRemoved ?? 0;

              // Full list of all eligible recipients
              const allEligibleRecipients: Array<{
                id: string;
                name: string;
                phone: string;
                status: string;
                course: string;
                branchId: string;
                isExistingInCrm: boolean;
                existingLeadDetails?: any;
              }> =
                audiencePreview?.eligibleRecipients && audiencePreview.eligibleRecipients.length > 0
                  ? audiencePreview.eligibleRecipients.map((r: any) => ({
                      id: r.contactId || r.phoneNumber,
                      name: r.recipientName,
                      phone: r.phoneNumber,
                      status: r.status || "Eligible",
                      course: r.course || "",
                      branchId: r.branchId || "",
                      isExistingInCrm: Boolean(r.isExistingInCrm),
                      existingLeadDetails: r.existingLeadDetails,
                    }))
                  : (audiencePreview?.sampleRecipients || []).map((s) => ({
                      id: s.id,
                      name: s.name,
                      phone: s.phone,
                      status: s.status,
                      course: s.course || "",
                      branchId: s.branchId || "",
                      isExistingInCrm: Boolean(s.isExistingInCrm),
                      existingLeadDetails: s.existingLeadDetails,
                    }));

              // Filter by in-table search if user typed anything
              const displayRecipients = leadTableSearch.trim()
                ? allEligibleRecipients.filter(
                    (r) =>
                      (r.name || "").toLowerCase().includes(leadTableSearch.toLowerCase()) ||
                      (r.phone || "").includes(leadTableSearch) ||
                      (r.course || "").toLowerCase().includes(leadTableSearch.toLowerCase())
                  )
                : allEligibleRecipients;

              const isAllSelected =
                allEligibleRecipients.length > 0 &&
                allEligibleRecipients.every((r) => selectedLeadIds.includes(r.id));
              const isSomeSelected =
                selectedLeadIds.length > 0 && !isAllSelected;

              const toggleSelectAll = () => {
                if (isAllSelected) {
                  setSelectedLeadIds([]);
                } else {
                  setSelectedLeadIds(allEligibleRecipients.map((r) => r.id));
                }
              };

              const toggleLead = (id: string) => {
                setSelectedLeadIds((prev) =>
                  prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
                );
              };

              return (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                      <span className="text-[11px] font-semibold text-slate-500">Total Matches</span>
                      <div className="text-xl font-bold text-slate-900 mt-1">
                        {isLoadingAudience ? "..." : totalMatches}
                      </div>
                    </div>
                    <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-emerald-700">Eligible Recipients</span>
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200">
                          {selectedLeadIds.length}/{eligibleCount} Selected
                        </span>
                      </div>
                      <div className="text-xl font-bold text-emerald-700 mt-1">
                        {isLoadingAudience ? "..." : `${selectedLeadIds.length} Selected`}
                      </div>
                    </div>
                    <div className="p-3 bg-rose-50 rounded-xl border border-rose-200">
                      <span className="text-[11px] font-semibold text-rose-700">Excluded (Opt-Outs/Invalid)</span>
                      <div className="text-xl font-bold text-rose-700 mt-1">
                        {isLoadingAudience ? "..." : excludedCount}
                      </div>
                    </div>
                    <div className="p-3 bg-indigo-50 rounded-xl border border-indigo-200">
                      <span className="text-[11px] font-semibold text-indigo-700">Duplicates Removed</span>
                      <div className="text-xl font-bold text-indigo-700 mt-1">
                        {isLoadingAudience ? "..." : duplicateCount}
                      </div>
                    </div>
                  </div>

                  {/* Excel Specific CRM Lead Check Summary Banner */}
                  {audienceSource === "EXCEL_UPLOAD" && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-slate-50/80 rounded-xl border border-slate-200">
                      <div className="flex items-center justify-between p-2.5 bg-emerald-50/80 rounded-lg border border-emerald-200">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          <div>
                            <div className="text-xs font-bold text-emerald-900">Exists in CRM Database</div>
                            <div className="text-[10px] text-emerald-700 font-medium">Already registered as leads</div>
                          </div>
                        </div>
                        <span className="text-base font-extrabold text-emerald-800 font-mono">
                          {audiencePreview?.existingInCrmCount ?? allEligibleRecipients.filter((r) => r.isExistingInCrm).length}
                        </span>
                      </div>
                      <div className="flex items-center justify-between p-2.5 bg-blue-50/80 rounded-lg border border-blue-200">
                        <div className="flex items-center gap-2">
                          <Sparkles className="h-4 w-4 text-blue-600" />
                          <div>
                            <div className="text-xs font-bold text-blue-900">New Contacts (Not in CRM)</div>
                            <div className="text-[10px] text-blue-700 font-medium">External Excel numbers</div>
                          </div>
                        </div>
                        <span className="text-base font-extrabold text-blue-800 font-mono">
                          {audiencePreview?.newContactsCount ?? allEligibleRecipients.filter((r) => !r.isExistingInCrm).length}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Eligible Recipients Table with Selection */}
                  {allEligibleRecipients.length > 0 && (
                    <div className="space-y-2 mt-4">
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs font-bold text-slate-800">
                            Eligible Recipients ({allEligibleRecipients.length})
                          </h4>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                            {selectedLeadIds.length} of {allEligibleRecipients.length} Selected
                          </span>
                        </div>

                        {/* Search and Quick Action Buttons */}
                        <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
                          <input
                            type="text"
                            value={leadTableSearch}
                            onChange={(e) => setLeadTableSearch(e.target.value)}
                            placeholder="Filter in list..."
                            className="px-2.5 py-1 text-xs rounded-md border border-slate-300 bg-white placeholder:text-slate-400 focus:outline-hidden focus:ring-1 focus:ring-emerald-500 w-36 sm:w-44"
                          />
                          <div className="flex items-center gap-1.5 shrink-0 text-xs">
                            <button
                              type="button"
                              onClick={() => setSelectedLeadIds(allEligibleRecipients.map((r) => r.id))}
                              disabled={isAllSelected}
                              className="px-2 py-1 rounded border border-slate-200 bg-white text-[11px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                            >
                              Select All
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelectedLeadIds([])}
                              disabled={selectedLeadIds.length === 0}
                              className="px-2 py-1 rounded border border-slate-200 bg-white text-[11px] font-semibold text-slate-500 hover:text-rose-600 disabled:opacity-40 cursor-pointer"
                            >
                              Deselect All
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="rounded-lg border border-slate-200 overflow-hidden bg-white shadow-2xs">
                        <div className="max-h-[380px] overflow-y-auto">
                          <table className="w-full text-xs text-left">
                            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200 sticky top-0 z-10 shadow-2xs">
                              <tr>
                                <th className="py-2.5 px-3 w-10 text-center">
                                  <input
                                    type="checkbox"
                                    ref={(el) => {
                                      if (el) el.indeterminate = isSomeSelected;
                                    }}
                                    checked={isAllSelected}
                                    onChange={toggleSelectAll}
                                    className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300 cursor-pointer"
                                    title={isAllSelected ? "Deselect All" : "Select All"}
                                  />
                                </th>
                                <th className="py-2.5 px-3">Student Name</th>
                                <th className="py-2.5 px-3">Mobile Number</th>
                                <th className="py-2.5 px-3">Course</th>
                                <th className="py-2.5 px-3 text-right">Status</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {displayRecipients.length === 0 ? (
                                <tr>
                                  <td colSpan={5} className="py-6 text-center text-slate-400">
                                    No recipients match "{leadTableSearch}".
                                  </td>
                                </tr>
                              ) : (
                                displayRecipients.map((lead) => {
                                  const isChecked = selectedLeadIds.includes(lead.id);
                                  return (
                                    <tr
                                      key={lead.id}
                                      onClick={() => toggleLead(lead.id)}
                                      className={cn(
                                        "hover:bg-slate-50/80 transition-colors cursor-pointer select-none",
                                        isChecked && "bg-emerald-50/40 hover:bg-emerald-50/70"
                                      )}
                                    >
                                      <td
                                        className="py-2.5 px-3 w-10 text-center"
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        <input
                                          type="checkbox"
                                          checked={isChecked}
                                          onChange={() => toggleLead(lead.id)}
                                          className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300 cursor-pointer"
                                        />
                                      </td>
                                      <td className="py-2.5 px-3 font-semibold text-slate-800">
                                        <div className="flex items-center gap-2">
                                          <div className="w-5 h-5 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center text-[10px] font-bold shrink-0">
                                            {lead.name ? lead.name.charAt(0).toUpperCase() : "#"}
                                          </div>
                                          <span>{lead.name || "Lead"}</span>
                                        </div>
                                      </td>
                                      <td className="py-2.5 px-3 font-mono text-slate-600">
                                        {lead.phone ? `+${lead.phone.slice(0, 4)}...${lead.phone.slice(-3)}` : "N/A"}
                                      </td>
                                      <td className="py-2.5 px-3 text-slate-600">
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                          <span>{lead.course || "N/A"}</span>
                                          {lead.isExistingInCrm ? (
                                            <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                              In CRM
                                            </span>
                                          ) : audienceSource === "EXCEL_UPLOAD" ? (
                                            <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
                                              New
                                            </span>
                                          ) : null}
                                        </div>
                                      </td>
                                      <td className="py-2.5 px-3 text-right">
                                        <span
                                          className={cn(
                                            "px-2 py-0.5 rounded-full text-[10px] font-bold",
                                            isChecked
                                              ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                                              : "bg-slate-100 text-slate-500"
                                          )}
                                        >
                                          {isChecked ? "Selected" : "Excluded"}
                                        </span>
                                      </td>
                                    </tr>
                                  );
                                })
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        )}

        {/* ==================================================== */}
        {/* STEP 3: SELECT MESSAGE TEMPLATE                      */}
        {/* ==================================================== */}
        {currentStep === 3 && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column: Template Selection List */}
            <div className="lg:col-span-6 space-y-3">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Select Approved WhatsApp Template
              </h3>
              {isLoadingTemplates ? (
                <div className="p-8 text-center text-slate-400">
                  <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-emerald-500" />
                  <span>Loading templates from WhatsApp WABA...</span>
                </div>
              ) : templates.length === 0 ? (
                <div className="p-6 rounded-xl border border-dashed border-slate-300 text-center text-slate-400">
                  <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <p className="text-xs font-semibold text-slate-600">No approved templates found</p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Please approve templates in Meta Business Manager or WhatsApp Templates manager first.
                  </p>
                </div>
              ) : (
                <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                  {templates.map((tpl) => (
                    <div
                      key={tpl.id}
                      onClick={() => {
                        setSelectedTemplate(tpl);
                        // Reset variable map
                        setTemplateVariables({ "1": "{{lead.name}}" });
                      }}
                      className={cn(
                        "p-3 rounded-xl border text-left cursor-pointer transition-all",
                        selectedTemplate?.id === tpl.id
                          ? "border-[#00a884] bg-emerald-50/50 shadow-2xs ring-1 ring-[#00a884]"
                          : "border-slate-200 bg-white hover:bg-slate-50"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <div className="font-bold text-xs text-slate-900">{tpl.name}</div>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                          {tpl.status}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 line-clamp-2 mt-1.5">{tpl.bodyText}</p>
                      <div className="flex items-center gap-2 mt-2 text-[10px] text-slate-400">
                        <span>{tpl.category}</span>
                        <span>&bull;</span>
                        <span className="uppercase">{tpl.language}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Variable Mapping Section */}
              {selectedTemplate && requiredVariables.length > 0 && (
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/75 space-y-3 mt-4">
                  <h4 className="text-xs font-bold text-slate-800">Personalize Template Variables</h4>
                  <p className="text-[11px] text-slate-500">
                    Map Meta placeholder parameters to student lead fields:
                  </p>
                  <div className="space-y-2">
                    {requiredVariables.map((num) => (
                      <div key={num} className="flex items-center gap-2 text-xs">
                        <span className="w-12 font-mono font-bold text-emerald-700 bg-emerald-100/70 px-2 py-1 rounded text-center">
                          {`{{${num}}}`}
                        </span>
                        <select
                          value={templateVariables[num] || ""}
                          onChange={(e) =>
                            setTemplateVariables((prev) => ({ ...prev, [num]: e.target.value }))
                          }
                          className="flex-1 py-1.5 px-2.5 rounded-lg border border-slate-300 bg-white text-slate-900 focus:bg-white focus:text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all shadow-2xs"
                        >
                          <option value="">Select field...</option>
                          <optgroup label="Standard Contact Fields">
                            <option value="{{lead.name}}">Student / Contact Name</option>
                            <option value="{{lead.course}}">Course / Remark</option>
                            <option value="{{lead.phone}}">Mobile Number</option>
                            <option value="{{branch.name}}">Branch Name</option>
                            <option value="{{organization.name}}">Institution Name</option>
                          </optgroup>
                          {audienceSource === "EXCEL_UPLOAD" && detectedHeaders.length > 0 && (
                            <optgroup label="Uploaded Excel Columns">
                              {detectedHeaders.map((h) => (
                                <option key={h} value={h}>
                                  Column: {h}
                                </option>
                              ))}
                            </optgroup>
                          )}
                        </select>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: WhatsApp Live Message Bubble Preview */}
            <div className="lg:col-span-6">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
                Live WhatsApp Message Preview
              </h3>
              <div className="p-4 rounded-2xl bg-[#eae6df] border border-slate-300 min-h-[350px] flex flex-col justify-end">
                {selectedTemplate ? (
                  <div className="bg-[#d9fdd3] p-3 rounded-2xl rounded-tr-xs shadow-xs max-w-sm ml-auto space-y-2 text-slate-900">
                    {selectedTemplate.mediaHeader && (
                      <div className="h-28 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-700 text-xs font-bold">
                        [Header {selectedTemplate.mediaHeader.type || "Media"}]
                      </div>
                    )}
                    <p className="text-xs whitespace-pre-wrap leading-relaxed">
                      {renderedMessagePreview}
                    </p>
                    {selectedTemplate.footerText && (
                      <p className="text-[10px] text-slate-500 pt-1 border-t border-emerald-200/50">
                        {selectedTemplate.footerText}
                      </p>
                    )}
                    <div className="flex items-center justify-end gap-1 text-[9px] text-slate-500 pt-0.5">
                      <span>12:00 PM</span>
                      <CheckCheck className="w-3 h-3 text-slate-500" />
                    </div>
                  </div>
                ) : (
                  <div className="text-center text-slate-400 py-12">
                    <MessageSquare className="w-8 h-8 text-slate-400 mx-auto mb-2 opacity-50" />
                    <p className="text-xs">Select a template on the left to see live preview</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ==================================================== */}
        {/* STEP 4: REVIEW & VALIDATE                            */}
        {/* ==================================================== */}
        {currentStep === 4 && (
          <div className="space-y-5 max-w-2xl">
            <h3 className="text-sm font-bold text-slate-900">Pre-Launch Verification Checklist</h3>

            {validationErrors.length > 0 && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-red-600" />
                  Validation Requirements Missing:
                </div>
                <ul className="list-disc pl-5 space-y-0.5">
                  {validationErrors.map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="rounded-xl border border-slate-200 divide-y divide-slate-100 text-xs">
              <div className="p-3.5 flex justify-between">
                <span className="text-slate-500 font-semibold">Campaign Name:</span>
                <span className="font-bold text-slate-900">{campaignName}</span>
              </div>
              <div className="p-3.5 flex justify-between">
                <span className="text-slate-500 font-semibold">Purpose / Category:</span>
                <span className="font-bold text-emerald-700">{campaignCategory}</span>
              </div>
              <div className="p-3.5 flex justify-between">
                <span className="text-slate-500 font-semibold">Audience Source:</span>
                <span className="font-bold text-slate-800">
                  {audienceSource === "EXCEL_UPLOAD"
                    ? `Uploaded Sheet: ${uploadedFileName || "Excel / CSV"}`
                    : "CRM Filtered Leads"}
                </span>
              </div>
              {audienceSource === "EXCEL_UPLOAD" && (
                <div className="p-3.5 flex justify-between">
                  <span className="text-slate-500 font-semibold">Auto-Save as CRM Leads:</span>
                  <span className={cn("font-bold", saveAsLeads ? "text-emerald-700" : "text-slate-500")}>
                    {saveAsLeads ? "Enabled (Auto-creates new lead profiles)" : "Disabled (Broadcast only)"}
                  </span>
                </div>
              )}
              <div className="p-3.5 flex justify-between">
                <span className="text-slate-500 font-semibold">Template Name:</span>
                <span className="font-bold text-slate-900">{selectedTemplate?.name}</span>
              </div>
              <div className="p-3.5 flex justify-between">
                <span className="text-slate-500 font-semibold">Eligible Target Audience:</span>
                <span className="font-bold text-emerald-700">
                  {selectedLeadIds.length} of {audiencePreview?.eligibleCount ?? audiencePreview?.eligibleRecipients?.length ?? 0} Contacts Selected
                </span>
              </div>
              <div className="p-3.5 flex justify-between">
                <span className="text-slate-500 font-semibold">Consent & Opt-Out Policy:</span>
                <span className="font-bold text-slate-700">Enforced & Validated</span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 text-xs space-y-1">
              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                <Info className="w-4 h-4 text-blue-600" />
                Meta Policy Confirmation
              </div>
              <p className="text-[11px] text-slate-500">
                Messages will be submitted asynchronously through the Meta WhatsApp Cloud API via BullMQ with rate-limiting. Live delivery receipts (Sent, Delivered, Read) will be automatically tracked via webhooks.
              </p>
            </div>
          </div>
        )}

        {/* ==================================================== */}
        {/* STEP 5: CONFIRM & LAUNCH / SCHEDULE                  */}
        {/* ==================================================== */}
        {currentStep === 5 && (
          <div className="py-6 text-center max-w-md mx-auto space-y-4">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-[#00a884] flex items-center justify-center mx-auto">
              <Send className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Confirm Delivery Settings</h3>
              <p className="text-xs text-slate-500 mt-1">
                You are preparing <span className="font-bold text-slate-800">"{campaignName}"</span> for{" "}
                <span className="font-bold text-emerald-700">
                  {selectedLeadIds.length}
                </span>{" "}
                selected contacts.
              </p>
            </div>

            {/* Timing Options */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-left space-y-3">
              <label className="text-xs font-bold text-slate-700 block">Dispatch Timing</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSendTiming("IMMEDIATE")}
                  className={cn(
                    "p-2.5 rounded-lg border text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer",
                    sendTiming === "IMMEDIATE"
                      ? "bg-[#00a884] text-white border-[#00a884] shadow-xs"
                      : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"
                  )}
                >
                  <Send className="w-3.5 h-3.5" /> Send Now
                </button>
                <button
                  type="button"
                  onClick={() => setSendTiming("SCHEDULED")}
                  className={cn(
                    "p-2.5 rounded-lg border text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer",
                    sendTiming === "SCHEDULED"
                      ? "bg-violet-600 text-white border-violet-600 shadow-xs"
                      : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"
                  )}
                >
                  <Calendar className="w-3.5 h-3.5" /> Schedule Later
                </button>
              </div>

              {sendTiming === "SCHEDULED" && (
                <div className="pt-2 border-t border-slate-200 space-y-1">
                  <label className="text-[11px] font-semibold text-slate-600 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-violet-500" /> Target Date & Time
                  </label>
                  <input
                    type="datetime-local"
                    value={scheduledDateTime}
                    onChange={(e) => setScheduledDateTime(e.target.value)}
                    className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg bg-white text-slate-800 focus:outline-none focus:ring-1 focus:ring-violet-500"
                  />
                  <p className="text-[10px] text-slate-400">
                    The background scheduling engine will automatically dispatch the campaign when this time arrives.
                  </p>
                </div>
              )}
            </div>

            <div className="pt-2">
              <button
                type="button"
                disabled={isLaunching}
                onClick={handleLaunchCampaign}
                className={cn(
                  "w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs text-white shadow-xs disabled:opacity-50 cursor-pointer",
                  sendTiming === "SCHEDULED"
                    ? "bg-violet-600 hover:bg-violet-700"
                    : "bg-[#00a884] hover:bg-[#008f6f]"
                )}
              >
                {isLaunching ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    {sendTiming === "SCHEDULED" ? "Scheduling Campaign..." : "Launching to Meta Queue..."}
                  </>
                ) : sendTiming === "SCHEDULED" ? (
                  <>
                    <Calendar className="w-4 h-4" />
                    Schedule Broadcast Campaign
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    Confirm & Launch Now
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Wizard Footer Stepper Controls */}
      <div className="border-t border-slate-200 bg-slate-50/75 p-4 flex items-center justify-between">
        <button
          type="button"
          disabled={currentStep === 1 || isLaunching}
          onClick={() => setCurrentStep((s) => Math.max(1, s - 1) as any)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 bg-white hover:bg-slate-50 disabled:opacity-50"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Previous
        </button>

        {currentStep < 4 ? (
          <button
            type="button"
            onClick={() => {
              if (currentStep === 1 && !campaignName.trim()) {
                toast.error("Please enter a campaign name.");
                return;
              }
              const eligibleCount = audiencePreview?.eligibleCount ?? audiencePreview?.eligibleRecipients?.length ?? 0;
              if (currentStep === 2) {
                if (eligibleCount === 0) {
                  toast.error("No eligible recipients matching audience filters.");
                  return;
                }
                if (selectedLeadIds.length === 0) {
                  toast.error("Please select at least one recipient lead to proceed.");
                  return;
                }
              }
              if (currentStep === 3 && !selectedTemplate) {
                toast.error("Please select an approved WhatsApp message template.");
                return;
              }
              setCurrentStep((s) => Math.min(5, s + 1) as any);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#00a884] hover:bg-[#008f6f]"
          >
            Next <ArrowRight className="w-3.5 h-3.5" />
          </button>
        ) : currentStep === 4 ? (
          <button
            type="button"
            onClick={() => {
              if (handleValidateStep4()) {
                setCurrentStep(5);
              }
            }}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#00a884] hover:bg-[#008f6f]"
          >
            Proceed to Launch <ArrowRight className="w-3.5 h-3.5" />
          </button>
        ) : null}
      </div>
    </div>
  );
}

// ==========================================
// Subcomponent 2: Campaign Details & Recipient Reports
// ==========================================

interface DetailsViewProps {
  campaignId: string;
  token: string | null;
  effectiveBranchId: string;
  onBack: () => void;
}

function CampaignDetailsView({ campaignId, token, effectiveBranchId, onBack }: DetailsViewProps) {
  const user = useCRMStore((state) => state.user);
  const canSendBroadcast =
    hasActionPermission(user, "whatsapp.send_template_message") ||
    hasActionPermission(user, "whatsapp.send_message");
  const [campaign, setCampaign] = useState<BroadcastCampaignItem | null>(null);
  const [recipients, setRecipients] = useState<BroadcastRecipientItem[]>([]);
  const [totalRecipients, setTotalRecipients] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingRecipients, setIsLoadingRecipients] = useState(true);

  // Filters
  const [recipientStatusFilter, setRecipientStatusFilter] = useState<string>("ALL");
  const [recipientSearch, setRecipientSearch] = useState("");
  const [page, setPage] = useState(1);
  const limit = 15;

  // Fetch Campaign Details
  const fetchCampaign = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/broadcasts/${campaignId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          "x-branch-id": effectiveBranchId || "",
        },
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          setCampaign(json.data);
        }
      }
    } catch (e) {
      console.error("Failed to fetch campaign details", e);
    } finally {
      setIsLoading(false);
    }
  }, [token, campaignId, effectiveBranchId]);

  // Fetch Recipient Reports
  const fetchRecipients = useCallback(async () => {
    if (!token) return;
    setIsLoadingRecipients(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
      });
      if (recipientStatusFilter !== "ALL") params.append("status", recipientStatusFilter);
      if (recipientSearch) params.append("search", recipientSearch);

      const res = await fetch(
        `${API_BASE}/broadcasts/${campaignId}/recipients?${params.toString()}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "x-branch-id": effectiveBranchId || "",
          },
        }
      );
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          setRecipients(json.data);
          setTotalRecipients(json.pagination?.total || json.data.length);
        }
      }
    } catch (e) {
      console.error("Failed to fetch recipients", e);
    } finally {
      setIsLoadingRecipients(false);
    }
  }, [token, campaignId, effectiveBranchId, page, recipientStatusFilter, recipientSearch]);

  useEffect(() => {
    fetchCampaign();
  }, [fetchCampaign]);

  useEffect(() => {
    fetchRecipients();
  }, [fetchRecipients]);

  // Retry failed recipient
  const handleRetryRecipient = async (recipientId: string, name?: string | null) => {
    if (!confirm(`Retry sending message to ${name || "this recipient"}?`)) return;
    try {
      const res = await fetch(
        `${API_BASE}/broadcasts/${campaignId}/recipients/${recipientId}/retry`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "x-branch-id": effectiveBranchId || "",
          },
        }
      );
      const json = await res.json();
      if (res.ok && json.success) {
        toast.success("Recipient retry queued successfully.");
        fetchCampaign();
        fetchRecipients();
      } else {
        toast.error(json.message || "Failed to retry recipient.");
      }
    } catch (e) {
      toast.error("Network error retrying recipient.");
    }
  };

  // Retry all failed recipients
  const handleRetryAllFailed = async () => {
    if (!confirm(`Retry sending all failed messages for "${campaign?.name || 'this campaign'}"?`)) return;
    try {
      const res = await fetch(`${API_BASE}/broadcasts/${campaignId}/retry-failed`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "x-branch-id": effectiveBranchId || "",
        },
      });
      const json = await res.json();
      if (res.ok && json.success) {
        toast.success(json.message || "Eligible failed recipients queued for retry.");
        fetchCampaign();
        fetchRecipients();
      } else {
        toast.error(json.message || "Failed to retry failed recipients.");
      }
    } catch (e) {
      toast.error("Network error retrying failed recipients.");
    }
  };

  // Export Recipient Reports CSV
  const handleExportRecipients = () => {
    if (recipients.length === 0) {
      toast.info("No recipients to export.");
      return;
    }
    const headers = ["Name", "Phone", "Status", "Message ID", "Submitted At", "Delivered At", "Read At", "Error Message"];
    const rows = recipients.map((r) => [
      `"${(r.recipientName || "").replace(/"/g, '""')}"`,
      `"${r.phoneNumber}"`,
      r.status,
      `"${r.whatsappMessageId || ""}"`,
      r.submittedAt ? new Date(r.submittedAt).toLocaleString() : "",
      r.deliveredAt ? new Date(r.deliveredAt).toLocaleString() : "",
      r.readAt ? new Date(r.readAt).toLocaleString() : "",
      `"${(r.errorMessage || "").replace(/"/g, '""')}"`,
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `recipients_${campaign?.name || campaignId}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Recipients report exported as CSV.");
  };

  if (isLoading || !campaign) {
    return (
      <div className="p-12 text-center text-slate-400">
        <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-emerald-500" />
        <span>Loading campaign details...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Details Header Card */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900">{campaign.name}</h2>
                <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700">
                  {campaign.status}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Template: <span className="font-semibold text-slate-800">{campaign.templateNameSnapshot}</span> &bull;{" "}
                Category: <span className="font-semibold">{campaign.campaignCategory}</span> &bull; Created by{" "}
                <span className="font-semibold">{campaign.createdBy?.name || "Admin"}</span> on{" "}
                {new Date(campaign.createdAt).toLocaleDateString()}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                fetchCampaign();
                fetchRecipients();
              }}
              title="Refresh status"
              className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleExportRecipients}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" /> Export Recipients
            </button>
            {campaign.failedCount > 0 && (
              <button
                type="button"
                onClick={handleRetryAllFailed}
                title="Retry all failed messages for this campaign"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5 text-rose-600" /> Retry All Failed
              </button>
            )}
          </div>
        </div>

        {/* Real-time KPI Counters */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-2">
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
            <div className="text-[11px] font-semibold text-slate-500">Total Audience</div>
            <div className="text-lg font-bold text-slate-900 mt-0.5">{campaign.totalRecipients}</div>
          </div>
          <div className="p-3 bg-indigo-50 rounded-lg border border-indigo-200">
            <div className="text-[11px] font-semibold text-indigo-700">Queued</div>
            <div className="text-lg font-bold text-indigo-700 mt-0.5">{campaign.queuedCount}</div>
          </div>
          <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
            <div className="text-[11px] font-semibold text-blue-700">Sent</div>
            <div className="text-lg font-bold text-blue-700 mt-0.5">{campaign.sentCount}</div>
          </div>
          <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-200">
            <div className="text-[11px] font-semibold text-emerald-700">Delivered</div>
            <div className="text-lg font-bold text-emerald-700 mt-0.5">{campaign.deliveredCount}</div>
          </div>
          <div className="p-3 bg-teal-50 rounded-lg border border-teal-200">
            <div className="text-[11px] font-semibold text-teal-700">Read</div>
            <div className="text-lg font-bold text-teal-700 mt-0.5">{campaign.readCount}</div>
          </div>
          <div className="p-3 bg-rose-50 rounded-lg border border-rose-200">
            <div className="text-[11px] font-semibold text-rose-700">Failed</div>
            <div className="text-lg font-bold text-rose-700 mt-0.5">{campaign.failedCount}</div>
          </div>
        </div>
      </div>

      {/* Recipient-Level Report Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        {/* Recipient Filters Bar */}
        <div className="p-4 border-b border-slate-200 bg-slate-50/75 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            {/* Search */}
            <div className="relative flex-1 sm:w-60">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={recipientSearch}
                onChange={(e) => {
                  setRecipientSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search recipient name/phone..."
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:bg-white focus:text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all shadow-2xs"
              />
            </div>
            {/* Status Tabs */}
            <select
              value={recipientStatusFilter}
              onChange={(e) => {
                setRecipientStatusFilter(e.target.value);
                setPage(1);
              }}
              className="py-1.5 px-2.5 text-xs rounded-lg border border-slate-300 bg-white text-slate-900 focus:bg-white focus:text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all shadow-2xs"
            >
              <option value="ALL">All Statuses</option>
              <option value="QUEUED">Queued</option>
              <option value="SENT">Sent</option>
              <option value="DELIVERED">Delivered</option>
              <option value="READ">Read</option>
              <option value="FAILED">Failed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>

          <span className="text-xs text-slate-500">
            Total Recipients: <span className="font-bold text-slate-800">{totalRecipients}</span>
          </span>
        </div>

        {/* Recipients Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-2.5 px-4">Student Name</th>
                <th className="py-2.5 px-3">Phone Number</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Meta Message ID</th>
                <th className="py-2.5 px-3">Timeline</th>
                <th className="py-2.5 px-4">Failure Reason</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {isLoadingRecipients ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    <RefreshCw className="w-4 h-4 animate-spin mx-auto mb-1 text-emerald-500" />
                    <span>Loading recipients...</span>
                  </td>
                </tr>
              ) : recipients.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No recipients matching filter criteria.
                  </td>
                </tr>
              ) : (
                recipients.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/75 transition-colors">
                    <td className="py-2.5 px-4 font-semibold text-slate-900">
                      {rec.recipientName || "Lead"}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-600">
                      {rec.phoneNumber ? `+${rec.phoneNumber.slice(0, 4)}...${rec.phoneNumber.slice(-3)}` : "N/A"}
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={cn(
                          "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase",
                          rec.status === "DELIVERED"
                            ? "bg-emerald-100 text-emerald-800"
                            : rec.status === "READ"
                            ? "bg-teal-100 text-teal-800"
                            : rec.status === "SENT"
                            ? "bg-blue-100 text-blue-800"
                            : rec.status === "FAILED"
                            ? "bg-rose-100 text-rose-800"
                            : "bg-slate-100 text-slate-700"
                        )}
                      >
                        {rec.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500 max-w-[120px] truncate">
                      {rec.whatsappMessageId || "—"}
                    </td>
                    <td className="py-2.5 px-3 text-[11px] text-slate-500">
                      {rec.deliveredAt
                        ? `Del: ${new Date(rec.deliveredAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
                        : rec.sentAt
                        ? `Sent: ${new Date(rec.sentAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
                        : rec.submittedAt
                        ? `Sub: ${new Date(rec.submittedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
                        : "Queued"}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-rose-600 max-w-xs truncate">
                      {rec.errorMessage || "—"}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      {canSendBroadcast && rec.status === "FAILED" && (
                        <button
                          type="button"
                          onClick={() => handleRetryRecipient(rec.id, rec.recipientName)}
                          title="Retry failed message"
                          className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100"
                        >
                          <RotateCcw className="w-3 h-3" /> Retry
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalRecipients > limit && (
          <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
            <span>
              Showing {(page - 1) * limit + 1} to {Math.min(page * limit, totalRecipients)} of{" "}
              {totalRecipients} recipients
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-2.5 py-1 rounded-md border border-slate-200 bg-white disabled:opacity-50"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page * limit >= totalRecipients}
                onClick={() => setPage((p) => p + 1)}
                className="px-2.5 py-1 rounded-md border border-slate-200 bg-white disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
