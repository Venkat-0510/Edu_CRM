"use client";

import React, { useState } from "react";
import {
  Bell,
  Check,
  CheckCheck,
  Search,
  Filter,
  RefreshCw,
  Info,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Clock,
  Zap,
  Trash2,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Plus,
  Send,
  X,
  Smartphone,
  MessageSquare,
  Mail,
  Phone,
  Shield,
  Table,
  Layers,
  GraduationCap,
  DollarSign,
  UserCheck,
  FileCheck2,
  Briefcase,
  HelpCircle,
  Sparkles,
} from "lucide-react";
import { useNotifications } from "@/hooks/use-notifications";
import { CRMNotification, NotificationType, NotificationPriority, NotificationChannel } from "@/types/notification";
import { cn } from "@/lib/utils";
import { useCRMStore } from "@/store/use-crm-store";
import { toast } from "sonner";

interface NotificationsCenterViewProps {
  onNavigate?: (view: string) => void;
}

// 7 CRM Role Definitions from Specification
const CRM_ROLES_INFO = [
  {
    role: "Super Admin",
    description: "Platform-level administration",
    icon: Shield,
    color: "text-rose-600 bg-rose-50 border-rose-200",
    notifications: [
      "Important system alerts and notification delivery failures",
      "Organization or branch administration events, where configured",
      "Permission changes and security-related alerts",
      "Platform-level reports and operational summaries, if authorized",
    ],
  },
  {
    role: "Branch Admin",
    description: "Branch operations and supervision",
    icon: Briefcase,
    color: "text-indigo-600 bg-indigo-50 border-indigo-200",
    notifications: [
      "Missed follow-ups escalated after the configured delay",
      "User deactivation notifications",
      "Permission-change notifications, where enabled",
      "Daily lead, admission, and payment summaries",
      "Pending follow-ups, missing documents, and operational alerts",
      "Branch performance reports",
    ],
  },
  {
    role: "Telecaller",
    description: "Lead contact and follow-up",
    icon: Phone,
    color: "text-blue-600 bg-blue-50 border-blue-200",
    notifications: [
      "New lead assigned",
      "Lead reassigned to the telecaller",
      "Follow-up due or overdue",
      "Follow-up rescheduled or updated",
      "Potential duplicate lead detected",
      "Reminder to complete a pending follow-up",
    ],
  },
  {
    role: "Counselor",
    description: "Counseling and admission progression",
    icon: UserCheck,
    color: "text-purple-600 bg-purple-50 border-purple-200",
    notifications: [
      "Qualified lead referred by telecaller",
      "Counseling session assigned or scheduled",
      "Upcoming meeting reminder",
      "Counseling completed and admission task created",
      "Scholarship recommendation or decision requiring action",
      "Missing student documents",
      "Follow-up task or meeting update",
    ],
  },
  {
    role: "Admission Executive",
    description: "Admission processing",
    icon: GraduationCap,
    color: "text-teal-600 bg-teal-50 border-teal-200",
    notifications: [
      "New admission task received after counseling approval",
      "New admission created",
      "Admission documents pending verification",
      "Admission approved or rejected",
      "Student document checklist updated",
      "Admission progress requires attention",
    ],
  },
  {
    role: "Accountant",
    description: "Fees, payments, and refunds",
    icon: DollarSign,
    color: "text-emerald-600 bg-emerald-50 border-emerald-200",
    notifications: [
      "New admission created and fee setup required",
      "Payment received",
      "Receipt generated",
      "Refund approved",
      "Outstanding fee or payment discrepancy requiring attention",
      "Daily payment summary and monthly revenue report",
    ],
  },
  {
    role: "Document Verification Team",
    description: "Document review and verification",
    icon: FileCheck2,
    color: "text-amber-600 bg-amber-50 border-amber-200",
    notifications: [
      "New document uploaded and ready for verification",
      "Document resubmitted for review",
      "Verification task pending",
      "Document verification completed or rejected, where supported by the workflow",
    ],
  },
];

// Section 2: Channel Matrix Definitions
const CHANNEL_MATRIX_ROWS = [
  { notification: "New lead assigned", inApp: "Yes", whatsapp: "Optional", sms: "No", email: "Optional" },
  { notification: "Follow-up reminder", inApp: "Yes", whatsapp: "Optional", sms: "Optional", email: "Optional" },
  { notification: "Meeting reminder", inApp: "Yes", whatsapp: "Yes", sms: "Yes", email: "Yes" },
  { notification: "Admission confirmation", inApp: "Yes", whatsapp: "Yes", sms: "Yes", email: "Yes" },
  { notification: "Payment received", inApp: "Yes", whatsapp: "Optional", sms: "Optional", email: "Receipt" },
  { notification: "Fee due reminder", inApp: "Yes", whatsapp: "Yes", sms: "Yes", email: "Yes" },
  { notification: "Document pending", inApp: "Yes", whatsapp: "Yes", sms: "Optional", email: "Yes" },
  { notification: "Password reset", inApp: "Yes (where appropriate)", whatsapp: "No by default", sms: "If configured", email: "Yes" },
  { notification: "User invitation", inApp: "Yes", whatsapp: "Optional", sms: "No", email: "Yes" },
  { notification: "Daily/weekly reports", inApp: "Yes", whatsapp: "Not specified", sms: "Not specified", email: "Yes" },
];

// Preset Templates for fast creation
const PRESET_TEMPLATES = [
  {
    role: "Telecaller",
    title: "New Lead Assigned",
    message: "Lead #LEAD-2041 (Aarav Sharma) for Full Stack Development has been assigned to you.",
    type: "INFO" as NotificationType,
    priority: "HIGH" as NotificationPriority,
    entity: "leads",
  },
  {
    role: "Telecaller",
    title: "Follow-up Due",
    message: "Scheduled follow-up with Sneha Patel for Data Science is due at 02:30 PM.",
    type: "REMINDER" as NotificationType,
    priority: "MEDIUM" as NotificationPriority,
    entity: "followups",
  },
  {
    role: "Counselor",
    title: "Upcoming Meeting Reminder",
    message: "Counseling meeting scheduled with Student Sneha Patel at 11:30 AM (Google Meet).",
    type: "REMINDER" as NotificationType,
    priority: "HIGH" as NotificationPriority,
    entity: "counseling",
  },
  {
    role: "Admission Executive",
    title: "New Admission Task",
    message: "Counseling completed for Aarav Sharma. Admission process task created for Full Stack.",
    type: "INFO" as NotificationType,
    priority: "HIGH" as NotificationPriority,
    entity: "admissions",
  },
  {
    role: "Accountant",
    title: "Fee Payment Received",
    message: "Payment of ₹25,000 received for Student Sneha Patel (Receipt #RCP-1049).",
    type: "SUCCESS" as NotificationType,
    priority: "HIGH" as NotificationPriority,
    entity: "finance",
  },
  {
    role: "Document Verification",
    title: "New Document Uploaded",
    message: "10th Marksheet and ID Proof uploaded for Student Sneha Patel awaiting review.",
    type: "INFO" as NotificationType,
    priority: "MEDIUM" as NotificationPriority,
    entity: "students",
  },
  {
    role: "Branch Admin",
    title: "Escalated: Missed Follow-up",
    message: "Follow-up for Lead #LEAD-2041 (Aarav Sharma) is overdue by 4 hours (Staff: Priya Singh).",
    type: "WARNING" as NotificationType,
    priority: "HIGH" as NotificationPriority,
    entity: "followups",
  },
  {
    role: "Super Admin",
    title: "Platform System Alert",
    message: "Platform alert: Database backup verified and multi-tenant security active.",
    type: "ALERT" as NotificationType,
    priority: "HIGH" as NotificationPriority,
    entity: "system",
  },
];

export function NotificationsCenterView({ onNavigate }: NotificationsCenterViewProps) {
  const {
    notifications,
    unreadCount,
    loading,
    error,
    total,
    totalPages,
    page,
    limit,
    statusFilter,
    typeFilter,
    priorityFilter,
    searchTerm,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    createNotification,
    refresh,
    setPage,
    setStatusFilter,
    setTypeFilter,
    setPriorityFilter,
    setSearch,
  } = useNotifications({ limit: 10 });

  const user = useCRMStore((state) => state.user);

  // Active top tab
  const [activeTab, setActiveTab] = useState<"stream" | "roles" | "channel-matrix">("stream");

  // Category filter
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");

  // Create notification modal state
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [formTitle, setFormTitle] = useState("");
  const [formMessage, setFormMessage] = useState("");
  const [formType, setFormType] = useState<NotificationType>("INFO");
  const [formPriority, setFormPriority] = useState<NotificationPriority>("MEDIUM");
  const [formRelatedEntity, setFormRelatedEntity] = useState<string>("leads");
  const [formChannel, setFormChannel] = useState<NotificationChannel>("IN_APP");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Quick preset loader
  const handleApplyPreset = (preset: typeof PRESET_TEMPLATES[0]) => {
    setFormTitle(preset.title);
    setFormMessage(preset.message);
    setFormType(preset.type);
    setFormPriority(preset.priority);
    setFormRelatedEntity(preset.entity);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || !formMessage.trim()) {
      toast.error("Please fill in both title and message");
      return;
    }

    setIsSubmitting(true);
    try {
      await createNotification({
        title: formTitle.trim(),
        message: formMessage.trim(),
        notificationType: formType,
        priority: formPriority,
        channel: formChannel,
        relatedEntity: formRelatedEntity || null,
        actionUrl: `/${formRelatedEntity || "dashboard"}`,
      });

      setFormTitle("");
      setFormMessage("");
      setCreateModalOpen(false);
    } catch {
      // Error handled in hook toast
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleNotificationClick = async (notif: CRMNotification) => {
    if (notif.status === "UNREAD") {
      await markAsRead(notif.id);
    }

    if (onNavigate) {
      if (notif.relatedEntity) {
        const entityViewMap: Record<string, string> = {
          leads: "leads",
          lead: "leads",
          admissions: "admissions",
          admission: "admissions",
          finance: "finance",
          fees: "finance",
          payment: "finance",
          students: "students",
          student: "students",
          users: "users",
          user: "users",
          whatsapp: "whatsapp",
          counseling: "counseling",
          followups: "leads",
          branches: "branches",
          system: "users",
        };
        const target = entityViewMap[notif.relatedEntity.toLowerCase()] || notif.relatedEntity;
        onNavigate(target);
        return;
      }

      if (notif.actionUrl) {
        const clean = notif.actionUrl.replace(/^\//, "").split("?")[0];
        onNavigate(clean || "dashboard");
      }
    }
  };

  const getTypeIcon = (type: NotificationType) => {
    switch (type) {
      case "SUCCESS":
        return <CheckCircle2 className="h-4 w-4 text-emerald-600" />;
      case "WARNING":
        return <AlertTriangle className="h-4 w-4 text-amber-600" />;
      case "ERROR":
        return <AlertCircle className="h-4 w-4 text-rose-600" />;
      case "REMINDER":
        return <Clock className="h-4 w-4 text-purple-600" />;
      case "ALERT":
        return <Zap className="h-4 w-4 text-orange-600" />;
      case "INFO":
      default:
        return <Info className="h-4 w-4 text-blue-600" />;
    }
  };

  const getTypeBadge = (type: NotificationType) => {
    switch (type) {
      case "SUCCESS":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "WARNING":
        return "bg-amber-50 text-amber-700 border-amber-200";
      case "ERROR":
        return "bg-rose-50 text-rose-700 border-rose-200";
      case "REMINDER":
        return "bg-purple-50 text-purple-700 border-purple-200";
      case "ALERT":
        return "bg-orange-50 text-orange-700 border-orange-200";
      case "INFO":
      default:
        return "bg-blue-50 text-blue-700 border-blue-200";
    }
  };

  const getPriorityBadge = (priority: NotificationPriority) => {
    switch (priority) {
      case "HIGH":
        return <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-rose-100 text-rose-700">High</span>;
      case "MEDIUM":
        return <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-amber-100 text-amber-700">Medium</span>;
      case "LOW":
      default:
        return <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">Low</span>;
    }
  };

  const getChannelBadge = (channel: NotificationChannel) => {
    switch (channel) {
      case "WHATSAPP":
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
            <MessageSquare className="h-3 w-3" />
            WhatsApp
          </span>
        );
      case "SMS":
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200">
            <Phone className="h-3 w-3" />
            SMS
          </span>
        );
      case "EMAIL":
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200">
            <Mail className="h-3 w-3" />
            Email
          </span>
        );
      case "IN_APP":
      default:
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200">
            <Smartphone className="h-3 w-3" />
            In-App
          </span>
        );
    }
  };

  const formatTimestamp = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateStr;
    }
  };

  // Filter notifications by category client-side
  const filteredNotifications = notifications.filter((notif) => {
    if (categoryFilter === "ALL") return true;
    if (categoryFilter === "LEADS") return notif.relatedEntity === "leads";
    if (categoryFilter === "FOLLOWUPS") return notif.relatedEntity === "followups";
    if (categoryFilter === "COUNSELING") return notif.relatedEntity === "counseling";
    if (categoryFilter === "ADMISSIONS") return notif.relatedEntity === "admissions";
    if (categoryFilter === "FINANCE") return notif.relatedEntity === "finance";
    if (categoryFilter === "DOCUMENTS") return notif.relatedEntity === "students";
    if (categoryFilter === "SYSTEM") return notif.relatedEntity === "system" || notif.relatedEntity === "users" || notif.relatedEntity === "branches";
    return true;
  });

  const highPriorityCount = notifications.filter((n) => n.priority === "HIGH").length;
  const readCount = notifications.filter((n) => n.status === "READ").length;

  return (
    <div className="h-full overflow-y-auto space-y-4 p-3.5 sm:p-5 pb-12 w-full max-w-full min-w-0 bg-[#F8FAFC]">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">Notification Centre</h1>
            <span className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 border border-emerald-200">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live Socket.IO
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Role-based multi-tenant alerts, channel routing, and history for {user?.email || "CRM User"}.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={() => refresh()}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-all shadow-xs cursor-pointer"
            title="Refresh notifications"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin text-indigo-600")} />
            <span>Refresh</span>
          </button>

          {unreadCount > 0 && (
            <button
              onClick={() => markAllAsRead()}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-all shadow-xs cursor-pointer"
            >
              <CheckCheck className="h-4 w-4 text-emerald-600" />
              <span>Mark all read</span>
            </button>
          )}

          <button
            onClick={() => setCreateModalOpen(true)}
            className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 transition-all shadow-md shadow-indigo-600/20 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Create Notification</span>
          </button>
        </div>
      </div>

      {/* Navigation Mode Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveTab("stream")}
          className={cn(
            "flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer",
            activeTab === "stream"
              ? "bg-slate-900 text-white shadow-xs"
              : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          )}
        >
          <Bell className="h-4 w-4" />
          <span>Activity Stream</span>
          {unreadCount > 0 && (
            <span className="flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-rose-500 text-[9px] font-bold text-white">
              {unreadCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab("roles")}
          className={cn(
            "flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer",
            activeTab === "roles"
              ? "bg-slate-900 text-white shadow-xs"
              : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          )}
        >
          <Layers className="h-4 w-4" />
          <span>7 CRM Roles Matrix</span>
        </button>

        <button
          onClick={() => setActiveTab("channel-matrix")}
          className={cn(
            "flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer",
            activeTab === "channel-matrix"
              ? "bg-slate-900 text-white shadow-xs"
              : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          )}
        >
          <Table className="h-4 w-4" />
          <span>Channel Routing (NADD)</span>
        </button>
      </div>

      {/* TAB 1: Activity Stream */}
      {activeTab === "stream" && (
        <div className="space-y-5 animate-in fade-in duration-150">
          {/* KPI Stats Overview */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Total Notifications</span>
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <Bell className="h-4 w-4" />
                </div>
              </div>
              <div className="text-2xl font-bold text-slate-900 mt-2">{total}</div>
              <p className="text-[11px] text-slate-400 mt-0.5">Stored in PostgreSQL</p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Unread Alerts</span>
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                  <AlertCircle className="h-4 w-4" />
                </div>
              </div>
              <div className="text-2xl font-bold text-rose-600 mt-2">{unreadCount}</div>
              <p className="text-[11px] text-slate-400 mt-0.5">Require user attention</p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">High Priority</span>
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                  <Zap className="h-4 w-4" />
                </div>
              </div>
              <div className="text-2xl font-bold text-amber-600 mt-2">{highPriorityCount}</div>
              <p className="text-[11px] text-slate-400 mt-0.5">Immediate action items</p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Read & Archived</span>
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <CheckCircle2 className="h-4 w-4" />
                </div>
              </div>
              <div className="text-2xl font-bold text-slate-800 mt-2">{readCount}</div>
              <p className="text-[11px] text-slate-400 mt-0.5">Rule 3: History & read status</p>
            </div>
          </div>

          {/* Role Category Selector Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            {[
              { id: "ALL", label: "All Records", icon: Layers },
              { id: "LEADS", label: "Leads (Telecaller)", icon: Phone },
              { id: "FOLLOWUPS", label: "Follow-ups", icon: Clock },
              { id: "COUNSELING", label: "Counseling (Counselor)", icon: UserCheck },
              { id: "ADMISSIONS", label: "Admissions (Exec)", icon: GraduationCap },
              { id: "FINANCE", label: "Finance (Accountant)", icon: DollarSign },
              { id: "DOCUMENTS", label: "Documents (Verifier)", icon: FileCheck2 },
              { id: "SYSTEM", label: "System & Ops (Admin)", icon: Shield },
            ].map((cat) => {
              const Icon = cat.icon;
              const isActive = categoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setCategoryFilter(cat.id)}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 transition-all cursor-pointer border",
                    isActive
                      ? "bg-indigo-600 text-white border-indigo-600 shadow-sm shadow-indigo-600/20"
                      : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>

          {/* Filter and Search Bar */}
          <div className="rounded-2xl border border-slate-200 bg-white p-3 sm:p-4 shadow-xs space-y-3">
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
              {/* Search Input */}
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search notifications by title, message, or record ID..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-2 text-xs text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-indigo-500 transition-all"
                />
                {searchTerm && (
                  <button
                    onClick={() => setSearch("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* Quick Status Pills */}
              <div className="flex items-center gap-1.5 border border-slate-200 p-1 rounded-xl bg-slate-50 self-start md:self-auto">
                <button
                  onClick={() => setStatusFilter("ALL")}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-xs font-bold transition-all cursor-pointer",
                    statusFilter === "ALL"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
                  )}
                >
                  All
                </button>
                <button
                  onClick={() => setStatusFilter("UNREAD")}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5",
                    statusFilter === "UNREAD"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
                  )}
                >
                  <span>Unread</span>
                  {unreadCount > 0 && (
                    <span className="flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-rose-500 text-[9px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>
                <button
                  onClick={() => setStatusFilter("READ")}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-xs font-bold transition-all cursor-pointer",
                    statusFilter === "READ"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
                  )}
                >
                  Read
                </button>
              </div>
            </div>

            {/* Secondary Filter Dropdowns */}
            <div className="flex items-center gap-2.5 pt-2 border-t border-slate-100 flex-wrap text-xs text-slate-600">
              <div className="flex items-center gap-1.5">
                <Filter className="h-3.5 w-3.5 text-slate-400" />
                <span className="font-semibold text-slate-500">Filter by:</span>
              </div>

              <select
                value={typeFilter || ""}
                onChange={(e) => setTypeFilter((e.target.value as NotificationType) || undefined)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-none focus:border-indigo-500 cursor-pointer"
              >
                <option value="">All Types</option>
                <option value="INFO">Information</option>
                <option value="SUCCESS">Success</option>
                <option value="WARNING">Warning</option>
                <option value="ERROR">Error</option>
                <option value="REMINDER">Reminder</option>
                <option value="ALERT">Alert</option>
              </select>

              <select
                value={priorityFilter || ""}
                onChange={(e) => setPriorityFilter((e.target.value as NotificationPriority) || undefined)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-none focus:border-indigo-500 cursor-pointer"
              >
                <option value="">All Priorities</option>
                <option value="HIGH">High Priority</option>
                <option value="MEDIUM">Medium Priority</option>
                <option value="LOW">Low Priority</option>
              </select>

              <div className="flex items-center gap-1.5 text-[11px] text-slate-400 ml-auto">
                <Shield className="h-3.5 w-3.5 text-emerald-600" />
                <span>Confidential Preview Masking Active (Rule 6)</span>
              </div>

              {(typeFilter || priorityFilter || searchTerm || categoryFilter !== "ALL") && (
                <button
                  onClick={() => {
                    setTypeFilter(undefined);
                    setPriorityFilter(undefined);
                    setSearch("");
                    setStatusFilter("ALL");
                    setCategoryFilter("ALL");
                  }}
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer ml-2"
                >
                  Reset Filters
                </button>
              )}
            </div>
          </div>

          {/* Notifications List View */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
            {loading && notifications.length === 0 ? (
              <div className="p-8 space-y-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="flex items-start gap-4 p-4 rounded-xl border border-slate-100 animate-pulse">
                    <div className="h-10 w-10 rounded-xl bg-slate-200" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 w-1/3 rounded bg-slate-200" />
                      <div className="h-3 w-3/4 rounded bg-slate-100" />
                      <div className="h-3 w-1/4 rounded bg-slate-100" />
                    </div>
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="flex flex-col items-center justify-center p-12 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 mb-3">
                  <AlertCircle className="h-6 w-6" />
                </div>
                <h3 className="text-sm font-bold text-slate-800">Failed to load notifications</h3>
                <p className="text-xs text-slate-500 mt-1 max-w-sm">{error}</p>
                <button
                  onClick={() => refresh()}
                  className="mt-4 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Retry Connection
                </button>
              </div>
            ) : filteredNotifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-16 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-slate-100 text-slate-400 mb-3">
                  <Bell className="h-8 w-8" />
                </div>
                <h3 className="text-base font-bold text-slate-800">No Notifications</h3>
                <p className="text-xs text-slate-500 mt-1 max-w-md">
                  {searchTerm || statusFilter !== "ALL" || typeFilter || priorityFilter || categoryFilter !== "ALL"
                    ? "No notifications match the active filter criteria. Try adjusting or clearing your filters."
                    : "You're all caught up! Real-time notifications for your CRM role will appear here automatically."}
                </p>
                <button
                  onClick={() => setCreateModalOpen(true)}
                  className="mt-5 flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 transition-colors shadow-sm cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Send Test Notification</span>
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {filteredNotifications.map((notif) => {
                  const isUnread = notif.status === "UNREAD";
                  return (
                    <div
                      key={notif.id}
                      onClick={() => handleNotificationClick(notif)}
                      className={cn(
                        "group relative flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 sm:p-5 transition-all cursor-pointer hover:bg-slate-50/80",
                        isUnread && "bg-indigo-50/20 border-l-4 border-indigo-600"
                      )}
                    >
                      <div className="flex items-start gap-3.5 min-w-0">
                        {/* Icon container */}
                        <div
                          className={cn(
                            "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border mt-0.5",
                            getTypeBadge(notif.notificationType)
                          )}
                        >
                          {getTypeIcon(notif.notificationType)}
                        </div>

                        {/* Content details */}
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className={cn(
                                "text-sm font-semibold",
                                isUnread ? "text-slate-900 font-bold" : "text-slate-800"
                              )}
                            >
                              {notif.title}
                            </span>
                            {getPriorityBadge(notif.priority)}
                            <span
                              className={cn(
                                "text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border",
                                getTypeBadge(notif.notificationType)
                              )}
                            >
                              {notif.notificationType}
                            </span>
                            {getChannelBadge(notif.channel)}
                          </div>

                          <p className="text-xs text-slate-600 leading-relaxed max-w-2xl">
                            {notif.message}
                          </p>

                          <div className="flex items-center gap-3 pt-0.5 text-[11px] text-slate-400">
                            <span>{formatTimestamp(notif.createdAt)}</span>

                            {notif.relatedEntity && (
                              <>
                                <span>•</span>
                                <span className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline">
                                  <ExternalLink className="h-3 w-3" />
                                  <span className="capitalize">{notif.relatedEntity}</span>
                                  {notif.entityId && <span>#{notif.entityId}</span>}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Actions column */}
                      <div className="flex items-center gap-2 sm:self-center shrink-0 ml-auto sm:ml-0 pt-2 sm:pt-0">
                        {isUnread && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              markAsRead(notif.id);
                            }}
                            className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                            title="Mark as read"
                          >
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                            <span className="hidden sm:inline">Mark Read</span>
                          </button>
                        )}

                        {notif.relatedEntity && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleNotificationClick(notif);
                            }}
                            className="flex items-center gap-1 rounded-lg bg-indigo-50 border border-indigo-100 px-2.5 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100 transition-colors cursor-pointer"
                            title="Open related CRM record (Rule 2)"
                          >
                            <span>Open Record</span>
                            <ExternalLink className="h-3 w-3" />
                          </button>
                        )}

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteNotification(notif.id);
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer"
                          title="Delete notification"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Pagination Bar */}
            {total > 0 && (
              <div className="flex flex-col sm:flex-row items-center justify-between border-t border-slate-100 bg-slate-50/70 px-4 py-3 gap-2">
                <span className="text-xs text-slate-500 font-medium">
                  Showing <span className="font-bold text-slate-700">{(page - 1) * limit + 1}</span> to{" "}
                  <span className="font-bold text-slate-700">{Math.min(page * limit, total)}</span> of{" "}
                  <span className="font-bold text-slate-700">{total}</span> notifications
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    disabled={page <= 1}
                    onClick={() => setPage(page - 1)}
                    className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-xs"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    <span>Prev</span>
                  </button>

                  <div className="flex items-center gap-1">
                    {Array.from({ length: totalPages }).map((_, idx) => {
                      const pNum = idx + 1;
                      return (
                        <button
                          key={pNum}
                          onClick={() => setPage(pNum)}
                          className={cn(
                            "h-7 w-7 rounded-lg text-xs font-bold transition-all cursor-pointer",
                            page === pNum
                              ? "bg-slate-900 text-white shadow-xs"
                              : "text-slate-600 hover:bg-slate-200/60"
                          )}
                        >
                          {pNum}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    disabled={page >= totalPages}
                    onClick={() => setPage(page + 1)}
                    className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-xs"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: 7 CRM Roles Matrix */}
      {activeTab === "roles" && (
        <div className="space-y-6 animate-in fade-in duration-150">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="text-base font-bold text-slate-900">CRM Role Notifications (Section 1)</h2>
            <p className="text-xs text-slate-500 mt-1">
              Specification of event triggers mapped to the 7 core CRM roles in V-TECH Education CRM.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {CRM_ROLES_INFO.map((item, idx) => {
              const RoleIcon = item.icon;
              return (
                <div
                  key={idx}
                  className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className={cn("p-2 rounded-xl border", item.color)}>
                          <RoleIcon className="h-4 w-4" />
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-slate-900">{item.role}</h3>
                          <p className="text-[11px] text-slate-400">{item.description}</p>
                        </div>
                      </div>
                      <span className="text-[11px] font-bold text-slate-400">#{idx + 1}</span>
                    </div>

                    <div className="border-t border-slate-100 pt-3">
                      <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-2">
                        Event Triggers:
                      </span>
                      <ul className="space-y-1.5 text-xs text-slate-600">
                        {item.notifications.map((notif, nIdx) => (
                          <li key={nIdx} className="flex items-start gap-1.5">
                            <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 mt-1.5 shrink-0" />
                            <span>{notif}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100 mt-4">
                    <button
                      onClick={() => {
                        setFormTitle(`${item.role} Event Notification`);
                        setFormMessage(item.notifications[0]);
                        setCreateModalOpen(true);
                      }}
                      className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-slate-50 hover:bg-indigo-50 text-slate-700 hover:text-indigo-600 border border-slate-200 hover:border-indigo-200 py-2 text-xs font-bold transition-all cursor-pointer"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Test {item.role} Event</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: Channel Matrix (Section 2) */}
      {activeTab === "channel-matrix" && (
        <div className="space-y-6 animate-in fade-in duration-150">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="text-base font-bold text-slate-900">Communication Channel Routing Matrix (Section 2)</h2>
            <p className="text-xs text-slate-500 mt-1">
              Four supported channels: In-App, WhatsApp, SMS, and Email. Optional markings are configuration-dependent.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50/90 text-slate-700 font-bold border-b border-slate-200 uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-3 px-4">Notification Event</th>
                    <th className="py-3 px-4">In-App</th>
                    <th className="py-3 px-4">WhatsApp</th>
                    <th className="py-3 px-4">SMS</th>
                    <th className="py-3 px-4">Email</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {CHANNEL_MATRIX_ROWS.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-4 font-semibold text-slate-900">{row.notification}</td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1 font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <Check className="h-3 w-3" />
                          {row.inApp}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 font-semibold px-2 py-0.5 rounded-md text-[11px]",
                            row.whatsapp === "Yes"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : row.whatsapp === "Optional"
                              ? "bg-blue-50 text-blue-700 border border-blue-200"
                              : "bg-slate-100 text-slate-500"
                          )}
                        >
                          {row.whatsapp}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 font-semibold px-2 py-0.5 rounded-md text-[11px]",
                            row.sms === "Yes"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : row.sms === "Optional" || row.sms.includes("configured")
                              ? "bg-amber-50 text-amber-700 border border-amber-200"
                              : "bg-slate-100 text-slate-500"
                          )}
                        >
                          {row.sms}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 font-semibold px-2 py-0.5 rounded-md text-[11px]",
                            row.email === "Yes" || row.email === "Receipt"
                              ? "bg-purple-50 text-purple-700 border border-purple-200"
                              : row.email === "Optional"
                              ? "bg-blue-50 text-blue-700 border border-blue-200"
                              : "bg-slate-100 text-slate-500"
                          )}
                        >
                          {row.email}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="bg-slate-50/60 p-4 border-t border-slate-100 text-xs text-slate-500 flex items-center gap-2">
              <HelpCircle className="h-4 w-4 text-slate-400 shrink-0" />
              <span>
                Channel choices marked Optional depend on provider configuration, user preferences, and applicable messaging rules.
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Create Notification Modal */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Send className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-800">Dispatch Notification</h3>
                  <p className="text-[11px] text-slate-400">Target responsible user with multi-tenant isolation</p>
                </div>
              </div>
              <button
                onClick={() => setCreateModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Quick Template Picker */}
            <div className="space-y-1.5 bg-slate-50 p-3 rounded-xl border border-slate-200">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">Quick Presets (Role Templates):</span>
                <span className="text-[10px] text-slate-400">Click to fill form</span>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {PRESET_TEMPLATES.map((p, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleApplyPreset(p)}
                    className="px-2 py-1 text-[11px] font-semibold bg-white border border-slate-200 rounded-lg hover:border-indigo-400 hover:text-indigo-600 transition-colors cursor-pointer"
                  >
                    {p.role}: {p.title}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Title *</label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g. New Lead Assigned or Fee Payment Received"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Message Text *</label>
                <textarea
                  required
                  rows={3}
                  value={formMessage}
                  onChange={(e) => setFormMessage(e.target.value)}
                  placeholder="Notification message content (sensitive card / passwords are automatically masked)..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Type</label>
                  <select
                    value={formType}
                    onChange={(e) => setFormType(e.target.value as NotificationType)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="INFO">Information</option>
                    <option value="SUCCESS">Success</option>
                    <option value="WARNING">Warning</option>
                    <option value="ERROR">Error</option>
                    <option value="REMINDER">Reminder</option>
                    <option value="ALERT">Alert</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Priority</label>
                  <select
                    value={formPriority}
                    onChange={(e) => setFormPriority(e.target.value as NotificationPriority)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="HIGH">High</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="LOW">Low</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Channel (Section 2)</label>
                  <select
                    value={formChannel}
                    onChange={(e) => setFormChannel(e.target.value as NotificationChannel)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="IN_APP">In-App (Standard)</option>
                    <option value="WHATSAPP">WhatsApp</option>
                    <option value="SMS">SMS</option>
                    <option value="EMAIL">Email</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Associated CRM Entity (Rule 2)</label>
                <select
                  value={formRelatedEntity}
                  onChange={(e) => setFormRelatedEntity(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:outline-none focus:border-indigo-500"
                >
                  <option value="leads">Lead Management (/leads)</option>
                  <option value="counseling">Counseling & Meetings (/counseling)</option>
                  <option value="admissions">Admissions (/admissions)</option>
                  <option value="students">Student Documents (/students)</option>
                  <option value="finance">Finance & Receipts (/finance)</option>
                  <option value="users">User Staff (/users)</option>
                  <option value="branches">Branch Operations (/branches)</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50 transition-all shadow-md shadow-indigo-600/20 cursor-pointer"
                >
                  {isSubmitting ? (
                    <span>Delivering...</span>
                  ) : (
                    <>
                      <Send className="h-3.5 w-3.5" />
                      <span>Send Notification</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
