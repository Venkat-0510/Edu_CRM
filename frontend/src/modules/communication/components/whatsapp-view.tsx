"use client";

import React, { useState, useEffect } from "react";
import {
  MessageSquare,
  Search,
  Send,
  Paperclip,
  CheckCheck,
  Phone,
  MoreVertical,
  User,
  Calendar,
  CreditCard,
  Clock,
  Sparkles,
  FileText,
  Download,
  Play,
  Smile,
  Mic,
  File,
  Building2,
  Lock,
  Plus,
  ExternalLink,
  X,
  Info,
  CircleDot,
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
  CheckCircle2,
  ShieldCheck,
  Check,
  Loader2,
  UserPlus,
  VolumeX,
  Star,
  FileDown,
  XCircle,
  Flag,
  Ban,
  Trash2,
  AlertCircle,
  ArrowLeft,
  ZoomIn,
  ZoomOut,
  RotateCw,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Eraser,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useCRMStore } from "@/store/use-crm-store";
import { hasActionPermission } from "@/lib/use-permissions";
import { WhatsAppTemplatesView } from "./whatsapp-templates-view";
import { WhatsAppBroadcastView } from "./whatsapp-broadcast-view";
import { openWhatsAppChat, formatWhatsAppNumber, WhatsAppIcon } from "@/lib/whatsapp";
import {
  playWhatsAppNotificationSound,
  notifyIncomingWhatsAppMessage,
  requestDesktopNotificationPermission,
} from "@/lib/whatsapp-notifications";

interface ChatContact {
  id: string;
  name: string;
  phone: string;
  lastMessage: string;
  timestamp: string;
  rawTimestamp?: number;
  lastLeadMessageTimestamp?: string | number | null;
  unreadCount: number;
  category: "Lead" | "Student" | "Follow-up";
  statusTag: string;
  statusColor: string;
  course: string;
  branch: string;
  assignedTo?: string;
  tags?: string[];
}

interface ChatMessage {
  id: string;
  sender: "user" | "contact";
  senderName?: string;
  text?: string;
  time: string;
  rawTimestamp?: number;
  timestamp?: string;
  status?: "sent" | "delivered" | "read" | "failed";
  errorMessage?: string;
  media?: {
    type: "IMAGE" | "VIDEO" | "DOCUMENT" | "AUDIO" | "TEXT";
    url?: string;
    filename?: string;
    text?: string;
  } | null;
  buttons?: Array<{
    id?: string;
    type: string;
    text: string;
    url?: string;
    phone?: string;
  }> | null;
  attachment?: { name: string; size: string; type: string };
  audioDuration?: string;
}

export function formatWhatsAppChatDate(dateInput?: Date | string | number | null): string {
  if (!dateInput) return "TODAY";
  const date = new Date(dateInput);
  if (isNaN(date.getTime())) return "TODAY";

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate());

  const diffMs = today.getTime() - target.getTime();
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays <= 0) {
    return "TODAY";
  }
  if (diffDays === 1) {
    return "YESTERDAY";
  }
  if (diffDays > 1 && diffDays < 7) {
    return date.toLocaleDateString("en-US", { weekday: "long" }).toUpperCase();
  }

  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

export function formatWhatsAppSidebarTimestamp(dateInput?: Date | string | number | null): string {
  if (!dateInput) return "";
  const date = new Date(dateInput);
  if (isNaN(date.getTime())) return "";

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate());

  const diffMs = today.getTime() - target.getTime();
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays <= 0) {
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
  }
  if (diffDays === 1) {
    return "Yesterday";
  }
  if (diffDays > 1 && diffDays < 7) {
    return date.toLocaleDateString("en-US", { weekday: "short" });
  }

  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

export function getMessageDateKey(msg: ChatMessage): string {
  const raw = msg.rawTimestamp || (msg.timestamp ? new Date(msg.timestamp).getTime() : null);
  if (raw && !isNaN(raw)) {
    const d = new Date(raw);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function get24HourWindowInfo(
  contact?: ChatContact | null,
  thread?: ChatMessage[]
): {
  text: string;
  isExpired: boolean;
  tooltip: string;
  remainingMs: number;
} {
  if (!contact) {
    return {
      text: "24h",
      isExpired: false,
      tooltip: "24h WhatsApp Service Window active",
      remainingMs: 24 * 60 * 60 * 1000,
    };
  }

  let lastInboundTime: number | null = null;

  // 1. Inspect recent messages in thread for latest incoming message from lead
  if (thread && thread.length > 0) {
    for (let i = thread.length - 1; i >= 0; i--) {
      const msg = thread[i];
      if (msg.sender === "contact") {
        const raw = msg.rawTimestamp || (msg.timestamp ? new Date(msg.timestamp).getTime() : null);
        if (raw && !isNaN(raw) && raw > 0) {
          lastInboundTime = raw;
          break;
        }
      }
    }
  }

  // 2. Check contact's lastLeadMessageTimestamp from getChats API
  if (!lastInboundTime && contact.lastLeadMessageTimestamp) {
    const parsed = new Date(contact.lastLeadMessageTimestamp).getTime();
    if (!isNaN(parsed) && parsed > 0) {
      lastInboundTime = parsed;
    }
  }

  // 3. Fallback to rawTimestamp if contact is an active chat or lead interaction
  if (!lastInboundTime && contact.rawTimestamp && contact.rawTimestamp > 0) {
    lastInboundTime = contact.rawTimestamp;
  }

  const now = Date.now();
  const window24h = 24 * 60 * 60 * 1000; // 24 hours in milliseconds

  let remainingMs = 0;
  if (lastInboundTime) {
    const elapsed = now - lastInboundTime;
    remainingMs = window24h - elapsed;
  } else {
    // Fresh lead / newly assigned: full 24h window
    remainingMs = window24h;
  }

  if (remainingMs <= 0) {
    return {
      text: "0h",
      isExpired: true,
      tooltip: "WhatsApp 24h Customer Service Window expired. Send a pre-approved template message to re-engage this lead.",
      remainingMs: 0,
    };
  }

  const hours = Math.ceil(remainingMs / (1000 * 60 * 60));
  let text = "24h";
  if (hours >= 24) {
    text = "24h";
  } else if (hours >= 1) {
    text = `${hours}h`;
  } else {
    const minutes = Math.max(1, Math.floor(remainingMs / (1000 * 60)));
    text = `${minutes}m`;
  }

  return {
    text,
    isExpired: false,
    tooltip: `${text} remaining in the 24h WhatsApp service window to chat directly with this lead`,
    remainingMs,
  };
}

export function WhatsAppWindowBadge({
  contact,
  thread,
  size = "md",
  className,
}: {
  contact?: ChatContact | null;
  thread?: ChatMessage[];
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const windowInfo = get24HourWindowInfo(contact, thread);

  const sizeClasses =
    size === "sm"
      ? "text-[9px] px-1 py-0 min-w-[22px] h-[15px] -bottom-0.5 -right-1 border"
      : size === "lg"
        ? "text-[12px] px-2.5 py-0.5 min-w-[34px] h-[22px] -bottom-1 -right-1.5 border-2"
        : "text-[10px] px-1.5 py-0 min-w-[27px] h-[17px] -bottom-1 -right-1 border-[1.5px]";

  return (
    <div
      title={windowInfo.tooltip}
      className={cn(
        "absolute z-10 flex items-center justify-center rounded-full font-black tracking-tight shadow-xs select-none pointer-events-auto leading-none",
        sizeClasses,
        windowInfo.isExpired
          ? "bg-[#1f2937] text-amber-400 border-amber-500/60"
          : "bg-[#054640] text-[#25d366] border-[#00a884]",
        className
      )}
    >
      <span>{windowInfo.text}</span>
    </div>
  );
}

const WHATSAPP_WALLPAPER_URL = "/images/whatsapp-chat-bg.png";

export function WhatsAppTick({
  status = "sent",
  errorMessage,
}: {
  status?: "sent" | "delivered" | "read" | "failed" | string;
  errorMessage?: string;
}) {
  if (status === "failed") {
    return (
      <span
        title={errorMessage || "Message not delivered by Meta"}
        className="inline-flex items-center ml-1 text-rose-500 shrink-0 cursor-help"
        aria-label={errorMessage || "Failed"}
      >
        <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="block text-rose-500">
          <circle cx="8" cy="8" r="7" />
          <line x1="8" y1="4" x2="8" y2="8.5" />
          <circle cx="8" cy="11.5" r="0.5" fill="currentColor" />
        </svg>
      </span>
    );
  }

  if (status === "read") {
    // Double Blue Tick (WhatsApp official vibrant sky-blue: #53bdeb)
    return (
      <span title="Read" className="inline-flex items-center ml-1 text-[#53bdeb] shrink-0" aria-label="Read">
        <svg viewBox="0 0 16 11" width="16" height="11" fill="currentColor" className="block">
          <path d="M11.12 0.33L5.48 5.97L3.38 3.87A0.75 0.75 0 1 0 2.32 4.93L4.95 7.56A0.75 0.75 0 0 0 6.01 7.56L12.18 1.39A0.75 0.75 0 1 0 11.12 0.33Z" />
          <path d="M15.12 0.33L9.48 5.97L8.63 5.12A0.75 0.75 0 1 0 7.57 6.18L8.95 7.56A0.75 0.75 0 0 0 10.01 7.56L16.18 1.39A0.75 0.75 0 0 0 15.12 0.33Z" />
        </svg>
      </span>
    );
  }

  if (status === "delivered") {
    // Double Gray Tick (WhatsApp delivered receipt: #8696a0)
    return (
      <span title="Delivered" className="inline-flex items-center ml-1 text-[#8696a0] shrink-0" aria-label="Delivered">
        <svg viewBox="0 0 16 11" width="16" height="11" fill="currentColor" className="block">
          <path d="M11.12 0.33L5.48 5.97L3.38 3.87A0.75 0.75 0 1 0 2.32 4.93L4.95 7.56A0.75 0.75 0 0 0 6.01 7.56L12.18 1.39A0.75 0.75 0 1 0 11.12 0.33Z" />
          <path d="M15.12 0.33L9.48 5.97L8.63 5.12A0.75 0.75 0 1 0 7.57 6.18L8.95 7.56A0.75 0.75 0 0 0 10.01 7.56L16.18 1.39A0.75 0.75 0 0 0 15.12 0.33Z" />
        </svg>
      </span>
    );
  }

  // Single Gray Tick (WhatsApp sent receipt: #8696a0)
  return (
    <span title="Sent" className="inline-flex items-center ml-1 text-[#8696a0] shrink-0" aria-label="Sent">
      <svg viewBox="0 0 12 11" width="12" height="11" fill="currentColor" className="block">
        <path d="M11.12 0.33L5.48 5.97L3.38 3.87A0.75 0.75 0 1 0 2.32 4.93L4.95 7.56A0.75 0.75 0 0 0 6.01 7.56L12.18 1.39A0.75 0.75 0 1 0 11.12 0.33Z" />
      </svg>
    </span>
  );
}

const getAvatarBg = (name: string) => {
  const colors = [
    "bg-emerald-600 text-white",
    "bg-teal-600 text-white",
    "bg-cyan-600 text-white",
    "bg-blue-600 text-white",
    "bg-indigo-600 text-white",
    "bg-violet-600 text-white",
    "bg-purple-600 text-white",
    "bg-rose-600 text-white",
    "bg-amber-600 text-white",
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
};

const isLeadAssignedToUser = (lead: any, currentUser: any): boolean => {
  if (!currentUser) return false;

  const uName = (currentUser.name || `${currentUser.firstName || ""} ${currentUser.lastName || ""}`).trim().toLowerCase();
  const uFirstName = (currentUser.firstName || uName.split(" ")[0] || "").trim().toLowerCase();
  const uLastName = (currentUser.lastName || (uName.split(" ").length > 1 ? uName.split(" ").slice(1).join(" ") : "")).trim().toLowerCase();
  const uEmail = (currentUser.email || "").toLowerCase().trim();
  const uEmailPrefix = uEmail ? uEmail.split("@")[0] : "";
  const uEmp = (currentUser.employeeId || currentUser.employeeCode || "").toLowerCase().trim();
  const uUsername = (currentUser.username || "").toLowerCase().trim();
  const uId = (currentUser.id || "").toLowerCase().trim();

  const extractVal = (v: any): string => {
    if (!v) return "";
    if (typeof v === "string") return v.toLowerCase().trim();
    if (typeof v === "object") {
      return `${v.name || ""} ${v.fullName || ""} ${v.username || ""} ${v.email || ""} ${v.id || ""}`.toLowerCase().trim();
    }
    return String(v).toLowerCase().trim();
  };

  const assignedFields = [
    extractVal(lead.assignedTo),
    extractVal(lead.assignedTelecaller),
    extractVal(lead.telecaller),
    extractVal(lead.telecallerName),
    extractVal(lead.assignedToId),
    extractVal(lead.telecallerId),
    extractVal(lead.assignedCounselor),
    extractVal(lead.counselor),
    extractVal(lead.counselorName),
    extractVal(lead.counselorId),
    extractVal(lead.assignedUser),
  ].filter(Boolean);

  if (assignedFields.length === 0) return false;

  const normStr = (s: string) => s.replace(/(.)\1+/g, "$1").toLowerCase().trim();

  return assignedFields.some((fieldStr) => {
    if (
      !fieldStr ||
      fieldStr === "unassigned" ||
      fieldStr === "-" ||
      fieldStr === "counselor" ||
      fieldStr === "telecaller" ||
      fieldStr === "counseling dept"
    ) {
      return false;
    }

    if (uId && (fieldStr === uId || fieldStr.includes(uId))) return true;
    if (uName && (fieldStr.includes(uName) || uName.includes(fieldStr))) return true;
    if (uFirstName && uFirstName.length >= 3 && (fieldStr.includes(uFirstName) || uFirstName.includes(fieldStr))) return true;
    if (uLastName && uLastName.length >= 3 && (fieldStr.includes(uLastName) || uLastName.includes(fieldStr))) return true;
    if (uUsername && (fieldStr.includes(uUsername) || uUsername.includes(fieldStr))) return true;
    if (uEmail && (fieldStr.includes(uEmail) || (uEmailPrefix && uEmailPrefix.length >= 3 && fieldStr.includes(uEmailPrefix)))) return true;
    if (uEmp && (fieldStr.includes(uEmp) || uEmp.includes(fieldStr))) return true;

    // Fuzzy matching for slight typo/spelling variants (e.g. "rajuu" vs "raju")
    if (uFirstName && uFirstName.length >= 4) {
      const normU = normStr(uFirstName);
      const normF = normStr(fieldStr);
      if (normU.length >= 4 && (normF.includes(normU) || normU.includes(normF))) return true;
    }

    return false;
  });
};

const loadDynamicContacts = (currentUser?: any, isRestrictedRole?: boolean): ChatContact[] => {
  if (typeof window === "undefined") return [];
  try {
    const leads: any[] = JSON.parse(localStorage.getItem("system_leads_list") || "[]");
    const students: any[] = JSON.parse(localStorage.getItem("system_students_list") || "[]");

    const contacts: ChatContact[] = [];
    const seen = new Set<string>();

    try {
      const activeLeadStr = sessionStorage.getItem("crm_active_whatsapp_le ad");
      if (activeLeadStr) {
        const al = JSON.parse(activeLeadStr);
        const name = al.studentName || al.name || "Lead";
        const phone = al.mobile || al.phone || al.whatsapp || "";
        const clean = phone.replace(/\D/g, "").slice(-10);
        const id = al.id || al.leadId || `chat-${clean}`;
        if (clean && !seen.has(clean)) {
          seen.add(clean);
          contacts.push({
            id,
            name,
            phone,
            lastMessage: al.notes || `Inquiry for ${al.interestedCourse || al.course || "course"}`,
            timestamp: "Just now",
            unreadCount: 0,
            category: "Lead",
            statusTag: al.status || "Open",
            statusColor: "bg-blue-50 text-blue-600 border-blue-200",
            course: al.interestedCourse || al.course || "General",
            branch: al.branch || "V-TECH",
            assignedTo: al.assignedTo || (currentUser?.name || "Telecaller"),
            tags: ["Lead", al.interestedCourse || al.course || "Course"]
          });
        }
      }
    } catch (e) { }

    const deletedSet = new Set<string>(JSON.parse(localStorage.getItem("crm_deleted_leads_set") || "[]"));
    leads.forEach((l, i) => {
      if ((l.id && deletedSet.has(l.id)) || (l.leadId && deletedSet.has(l.leadId))) {
        return;
      }
      if (isRestrictedRole && !isLeadAssignedToUser(l, currentUser)) {
        return;
      }
      const name = l.studentName || l.name || "Lead";
      const phone = l.mobile || l.phone || "";
      const clean = phone.replace(/\D/g, "").slice(-10);
      const id = l.id || l.leadId || `lead-${i}`;
      if (clean && !seen.has(clean)) {
        seen.add(clean);
        contacts.push({
          id,
          name,
          phone,
          lastMessage: l.notes || `Hi, I am interested in ${l.interestedCourse || "course"} details.`,
          timestamp: l.createdDate || "Today, 10:24 AM",
          unreadCount: 0,
          category: "Lead",
          statusTag: l.status || "New Lead",
          statusColor: "bg-blue-50 text-blue-600 border-blue-200",
          course: l.interestedCourse || "BCA",
          branch: l.branch || "Main Branch",
          assignedTo: l.assignedTo || (currentUser?.name || "Telecaller"),
          tags: ["Interested", l.interestedCourse || "BCA"]
        });
      }
    });

    if (!isRestrictedRole) {
      students.forEach((s, i) => {
        const name = s.name || s.studentName || "Student";
        const phone = s.mobile || s.phone || "";
        const id = s.id || `std-${i}`;
        if (phone && !seen.has(phone)) {
          seen.add(phone);
          contacts.push({
            id,
            name,
            phone,
            lastMessage: `Student ID ${s.studentId || "Active"} inquiry`,
            timestamp: s.joiningDate || "Yesterday",
            unreadCount: 0,
            category: "Student",
            statusTag: s.status || "Enrolled",
            statusColor: "bg-emerald-50 text-emerald-600 border-emerald-200",
            course: s.course || "General",
            branch: s.branch || "Main Branch",
            assignedTo: s.counselor || "Admissions Office",
            tags: ["Enrolled", s.course || "Student"]
          });
        }
      });
    }

    return contacts;
  } catch (e) {
    return [];
  }
};

const QUICK_EMOJIS = [
  "👍", "👋", "🙏", "😊", "🎓", "📚", "✅", "📞", "💬", "📅",
  "🎯", "🚀", "💡", "🔔", "❓", "🤝", "⭐", "💯", "🏫", "📝"
];

export function WhatsAppView({ initialTab = "chats" }: { initialTab?: "chats" | "templates" | "broadcast" } = {}) {
  const [activeTab, setActiveTab] = useState<"chats" | "templates" | "broadcast">(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);
  const token = useCRMStore((state) => state.token);
  const user = useCRMStore((state) => state.user);
  const activePanel = useCRMStore((state) => state.activePanel);
  const canSendMsg = hasActionPermission(user, "whatsapp.send_message");
  const canSendTpl = hasActionPermission(user, "whatsapp.send_template_message");
  const canManageTpl = hasActionPermission(user, "whatsapp.create_template");
  const canManageContacts = hasActionPermission(user, "whatsapp.manage_contacts");
  const canDeleteChat =
    hasActionPermission(user, "whatsapp.delete_template") ||
    hasActionPermission(user, "whatsapp.manage_settings");
  const canExportChat =
    hasActionPermission(user, "whatsapp.export") ||
    hasActionPermission(user, "reports.export");
  const canBroadcast = canManageTpl || canSendTpl || canManageContacts;
  const selectedBranchId = useCRMStore((state) => state.selectedBranchId);
  const setSelectedBranch = useCRMStore((state) => state.setSelectedBranch);
  const organizations = useCRMStore((state) => state.organizations);

  const isSuperAdmin =
    activePanel === "SUPER_ADMIN" ||
    user?.role === "SUPER_ADMIN" ||
    (user?.designation || "").toLowerCase().includes("super admin") ||
    user?.email === "admin@vtech.com";

  const isTelecallerPanel =
    activePanel === "TELECALLER" ||
    (typeof window !== "undefined" && window.location.pathname.includes("/telecaller")) ||
    Boolean((user?.designation || user?.roleTemplate || user?.role || "").toLowerCase().includes("telecaller"));

  const isCounselorPanel =
    activePanel === "COUNSELOR" ||
    (typeof window !== "undefined" && (window.location.pathname.includes("/counsilor") || window.location.pathname.includes("/counselor"))) ||
    Boolean((user?.designation || user?.roleTemplate || user?.role || "").toLowerCase().includes("counsel"));

  // In Telecaller panel or Counselor panel: strictly restrict contacts & chats to assigned leads only (unless Super Admin)
  const isRestrictedRole = (isTelecallerPanel || isCounselorPanel) && !isSuperAdmin;

  const [contacts, setContacts] = useState<ChatContact[]>(() =>
    loadDynamicContacts(user, isRestrictedRole)
  );

  const [isApiConnected, setIsApiConnected] = useState(false);
  const [businessName, setBusinessName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [existingTemplates, setExistingTemplates] = useState<any[]>([]);

  // WhatsApp Web layout toggles
  const [showContactInfo, setShowContactInfo] = useState(false);
  const [showAttachMenu, setShowAttachMenu] = useState(false);

  // Auto-tick WhatsApp 24h messaging window countdown badges every 60s
  const [, setWindowTick] = useState(0);
  React.useEffect(() => {
    const timer = setInterval(() => setWindowTick((t) => t + 1), 60000);
    return () => clearInterval(timer);
  }, []);

  // WhatsApp Attachment handlers & states
  const docInputRef = React.useRef<HTMLInputElement>(null);
  const mediaInputRef = React.useRef<HTMLInputElement>(null);
  const [pendingAttachment, setPendingAttachment] = useState<{
    file: File;
    type: "DOCUMENT" | "IMAGE" | "VIDEO";
    previewUrl?: string;
    filename: string;
    size: string;
  } | null>(null);
  const [attachmentCaption, setAttachmentCaption] = useState("");
  const [isSendingAttachment, setIsSendingAttachment] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showAttachEmojiPicker, setShowAttachEmojiPicker] = useState(false);

  // WhatsApp 3-dots More Options menu & supported CRM features
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const moreMenuRef = React.useRef<HTMLDivElement>(null);
  const [showInChatSearch, setShowInChatSearch] = useState(false);
  const [chatSearchQuery, setChatSearchQuery] = useState("");
  const [mutedContacts, setMutedContacts] = useState<Set<string>>(new Set());
  const [starredContacts, setStarredContacts] = useState<Set<string>>(new Set());
  const [showBusinessDetailsModal, setShowBusinessDetailsModal] = useState(false);
  const [showEditContactModal, setShowEditContactModal] = useState(false);
  const [contactEditForm, setContactEditForm] = useState({
    name: "",
    phone: "",
    course: "",
    status: "New Lead",
    branch: "",
  });


  // Close more options dropdown on outside click
  React.useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setShowMoreMenu(false);
      }
    };
    if (showMoreMenu) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showMoreMenu]);

  // Floating Down Arrow Button & Scroll to Bottom
  const chatScrollRef = React.useRef<HTMLDivElement>(null);
  const messagesEndRef = React.useRef<HTMLDivElement>(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const isInitialContactLoadRef = React.useRef<boolean>(true);
  const previousContactIdRef = React.useRef<string | null>(null);

  const handleChatScroll = () => {
    if (!chatScrollRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = chatScrollRef.current;
    setShowScrollBottom(scrollHeight - scrollTop - clientHeight > 80);
  };

  const scrollToBottom = (behavior?: ScrollBehavior | React.MouseEvent) => {
    const scrollBeh: ScrollBehavior = typeof behavior === "string" ? behavior : "smooth";
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTo({
        top: chatScrollRef.current.scrollHeight,
        behavior: scrollBeh,
      });
      setShowScrollBottom(false);
    }
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: scrollBeh });
    }
  };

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

  const currentBranchName = availableBranches.find((b) => b.id === effectiveBranchId)?.name || user?.branchName || "Main Branch";

  const currentUserName = React.useMemo(() => {
    let name = user?.name || "";
    if (!name && (user?.firstName || user?.lastName)) {
      name = [user?.firstName, user?.lastName].filter(Boolean).join(" ").trim();
    }
    if (!name) {
      try {
        const stored = JSON.parse(localStorage.getItem("user") || "null");
        if (stored?.name) name = stored.name;
        else if (stored?.firstName || stored?.lastName) {
          name = [stored?.firstName, stored?.lastName].filter(Boolean).join(" ").trim();
        }
      } catch { }
    }
    return name || "Hari";
  }, [user]);

  // Fetch integration status for selected branch
  React.useEffect(() => {
    const fetchStatus = async () => {
      if (!token || !effectiveBranchId) return;
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/whatsapp/integration?branchId=${effectiveBranchId}`, {
          headers: {
            Authorization: `Bearer ${token}`,
            "x-branch-id": effectiveBranchId
          }
        });
        if (res.ok) {
          const result = await res.json();
          if (result.success && result.data) {
            setIsApiConnected(result.data.status === "CONNECTED");
            setBusinessName(result.data.businessName || "WhatsApp Business");
            setPhoneNumber(result.data.phoneNumberId || "");
          } else {
            setIsApiConnected(false);
          }
        }
      } catch (e) {
        console.error("Failed to load integration status", e);
      }
    };
    fetchStatus();
  }, [token, effectiveBranchId]);

  // Fetch existing templates for selected branch
  React.useEffect(() => {
    const fetchTemplates = async () => {
      if (!token || !effectiveBranchId) {
        setExistingTemplates([]);
        return;
      }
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
            setExistingTemplates(result.data);
          } else {
            setExistingTemplates([]);
          }
        }
      } catch (e) {
        setExistingTemplates([]);
      }
    };
    fetchTemplates();
  }, [token, effectiveBranchId, activeTab]);

  const [selectedContactId, setSelectedContactId] = useState<string>("");
  const selectedContactIdRef = React.useRef(selectedContactId);
  React.useEffect(() => {
    selectedContactIdRef.current = selectedContactId;
  }, [selectedContactId]);

  const chatLastMsgRef = React.useRef<Map<string, string>>(new Map());
  const initialChatsLoadedRef = React.useRef(false);
  const historySeenMsgIdsRef = React.useRef<Set<string>>(new Set());
  const historyInitializedContactsRef = React.useRef<Set<string>>(new Set());

  // Request browser desktop notification permissions on mount
  React.useEffect(() => {
    requestDesktopNotificationPermission();
  }, []);

  const handleSelectContact = React.useCallback((contactId: string, phone?: string) => {
    setSelectedContactId(contactId);
    setShowContactInfo(false);
    const cleanPhone = phone ? phone.replace(/\D/g, "").slice(-10) : contactId.replace(/\D/g, "").slice(-10);
    if (typeof window !== "undefined") {
      const targetParam = cleanPhone || contactId;
      const url = new URL(window.location.href);
      url.searchParams.set("chat", targetParam);
      window.history.pushState({ contactId }, "", url.toString());
    }
    setContacts((prev) =>
      prev.map((c) => {
        const cClean = c.phone ? c.phone.replace(/\D/g, "").slice(-10) : "";
        const isMatch = c.id === contactId || (cleanPhone && cClean && cClean === cleanPhone) || (cleanPhone && c.id.includes(cleanPhone));
        return isMatch ? { ...c, unreadCount: 0 } : c;
      })
    );
    if (effectiveBranchId && cleanPhone) {
      fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/whatsapp/chats/${cleanPhone}/read?branchId=${effectiveBranchId}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "x-branch-id": effectiveBranchId,
        },
      }).catch(() => { });
    }
  }, [effectiveBranchId, token]);

  // Restore active WhatsApp chat from URL search params on mount / page refresh
  React.useEffect(() => {
    if (typeof window === "undefined" || contacts.length === 0) return;
    const searchParams = new URLSearchParams(window.location.search);
    const targetChat = searchParams.get("chat") || searchParams.get("phone") || searchParams.get("id");
    if (targetChat && !selectedContactId) {
      const cleanTarget = targetChat.replace(/\D/g, "").slice(-10);
      const match = contacts.find(
        (c) =>
          c.id === targetChat ||
          (cleanTarget && c.phone?.replace(/\D/g, "").slice(-10) === cleanTarget)
      );
      if (match) {
        handleSelectContact(match.id, match.phone);
      }
    }
  }, [contacts, selectedContactId, handleSelectContact]);

  // Handle browser Back/Forward navigation for WhatsApp chats (popstate)
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const handlePopState = () => {
      const searchParams = new URLSearchParams(window.location.search);
      const targetChat = searchParams.get("chat") || searchParams.get("phone") || searchParams.get("id");
      if (!targetChat) {
        setSelectedContactId("");
      } else if (contacts.length > 0) {
        const cleanTarget = targetChat.replace(/\D/g, "").slice(-10);
        const match = contacts.find(
          (c) =>
            c.id === targetChat ||
            (cleanTarget && c.phone?.replace(/\D/g, "").slice(-10) === cleanTarget)
        );
        if (match) handleSelectContact(match.id, match.phone);
      }
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [contacts, handleSelectContact]);

  // Listen for real-time chat read updates to immediately clear unread badge across tabs/clients
  React.useEffect(() => {
    const handleRemoteRead = (e: any) => {
      const readPhone = e?.detail?.phone?.replace(/\D/g, "").slice(-10);
      if (readPhone) {
        setContacts((prev) =>
          prev.map((c) => {
            const cClean = c.phone?.replace(/\D/g, "").slice(-10);
            return cClean === readPhone ? { ...c, unreadCount: 0 } : c;
          })
        );
      }
    };
    window.addEventListener("crm_whatsapp_chat_read", handleRemoteRead);
    return () => window.removeEventListener("crm_whatsapp_chat_read", handleRemoteRead);
  }, []);

  // Load chat contacts for selected branch
  React.useEffect(() => {
    if (!token || !effectiveBranchId) return;
    const loadAllContacts = async () => {
      try {
        const queryParams = new URLSearchParams({ branch: effectiveBranchId });
        if (isRestrictedRole && (user?.name || user?.id)) {
          queryParams.set("assignedTo", user.name || user.id);
        }

        const leadsRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/leads?${queryParams.toString()}`, {
          headers: {
            Authorization: `Bearer ${token}`,
            "x-branch-id": effectiveBranchId
          }
        });

        let crmContacts: ChatContact[] = [];
        if (leadsRes.ok) {
          const result = await leadsRes.json();
          if (result.success && result.data) {
            const imported = result.data.importedLeads || [];
            const assigned = result.data.assignedLeads || [];
            const assignmentsMap = result.data.assignments || {};

            const allLeads = [...assigned, ...imported];
            const deletedSet = new Set<string>(JSON.parse(localStorage.getItem("crm_deleted_leads_set") || "[]"));
            const seenKeys = new Set<string>();
            const filteredRawLeads: any[] = [];

            allLeads.forEach((l: any) => {
              if ((l.id && deletedSet.has(l.id)) || (l.leadId && deletedSet.has(l.leadId))) return;
              const key = l.id || l.leadId || l.mobile;
              if (key && seenKeys.has(key)) return;
              if (key) seenKeys.add(key);

              const assignment = assignmentsMap[l.id] || assignmentsMap[l.leadId];
              const enrichedLead = assignment ? { ...l, assignedTo: assignment.assignedTo } : l;

              if (isRestrictedRole) {
                // In Telecaller / Counselor panel: ONLY display leads assigned to this specific telecaller / counselor
                if (isLeadAssignedToUser(enrichedLead, user)) {
                  filteredRawLeads.push(enrichedLead);
                }
              } else {
                filteredRawLeads.push(enrichedLead);
              }
            });

            crmContacts = filteredRawLeads.map((l: any, i: number) => ({
              id: l.id || l.leadId || `lead-${i}`,
              name: l.studentName || l.name || "Lead",
              phone: l.mobile || l.phone || "",
              lastMessage: `Inquiry for ${l.interestedCourse || "Course"}`,
              timestamp: l.createdDate || "Today",
              rawTimestamp: new Date(l.createdDate).getTime() || 0,
              unreadCount: 0,
              category: "Lead",
              statusTag: l.status || "New Lead",
              statusColor: "bg-blue-50 text-blue-600 border-blue-200",
              course: l.interestedCourse || "BCA",
              branch: l.branch || currentBranchName,
              assignedTo: l.assignedTo || (isRestrictedRole ? user?.name : "Counselor"),
              tags: ["Interested", l.interestedCourse || "BCA"]
            }));
          }
        }

        const assignedPhoneSet = new Set<string>();
        crmContacts.forEach((c) => {
          const clean = c.phone.replace(/\D/g, "").slice(-10);
          if (clean) assignedPhoneSet.add(clean);
        });

        const chatsRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/whatsapp/chats?branchId=${effectiveBranchId}`, {
          headers: {
            Authorization: `Bearer ${token}`,
            "x-branch-id": effectiveBranchId
          }
        });

        const activeChatsMap = new Map<string, any>();
        if (chatsRes.ok) {
          const chatResult = await chatsRes.json();
          if (chatResult.success && Array.isArray(chatResult.data)) {
            chatResult.data.forEach((c: any) => {
              const clean = (c.leadPhone || "").replace(/\D/g, "").slice(-10);
              if (!clean) return;
              activeChatsMap.set(clean, c);

              const currentKey = `${c.latestMessage}_${c.timestamp}`;
              const prevKey = chatLastMsgRef.current.get(clean);

              // Check if a new incoming reply arrived from receiver
              // In restricted telecaller view, only notify if message belongs to one of their assigned leads
              if (initialChatsLoadedRef.current) {
                if (prevKey && prevKey !== currentKey && c.sender === "LEAD") {
                  // Do not show popup notification if user already has this exact contact chat open on screen
                  const isCurrentOpenChat =
                    selectedContactIdRef.current &&
                    (selectedContactIdRef.current === c.id ||
                      selectedContactIdRef.current.includes(clean));

                  if (!isCurrentOpenChat && (!isRestrictedRole || assignedPhoneSet.has(clean))) {
                    const senderName = c.leadName || `WhatsApp (+${c.leadPhone})`;
                    notifyIncomingWhatsAppMessage({
                      senderName,
                      messageText: c.latestMessage || "New message",
                      phone: c.leadPhone,
                      key: `wa_msg_${clean}_${currentKey}`,
                    });
                  }
                }
              }
              chatLastMsgRef.current.set(clean, currentKey);
            });
            initialChatsLoadedRef.current = true;
          }
        }

        const uniqueMap = new Map<string, ChatContact>();

        crmContacts.forEach((c) => {
          const clean = c.phone.replace(/\D/g, "").slice(-10);
          if (!clean) return;

          const chat = activeChatsMap.get(clean);
          if (chat) {
            let timeStr = c.timestamp;
            let rawTime = 0;
            if (chat.timestamp) {
              const date = new Date(chat.timestamp);
              rawTime = date.getTime();
              timeStr = formatWhatsAppSidebarTimestamp(chat.timestamp);
            }

            const activePhoneClean = selectedContactIdRef.current ? selectedContactIdRef.current.replace(/\D/g, "").slice(-10) : "";
            const isSelected = Boolean(
              selectedContactIdRef.current && (
                selectedContactIdRef.current === c.id ||
                (clean && activePhoneClean && clean === activePhoneClean) ||
                (clean && selectedContactIdRef.current.includes(clean))
              )
            );
            let unread = isSelected ? 0 : (Number(chat.unreadCount) || 0);

            uniqueMap.set(clean, {
              ...c,
              lastMessage: chat.latestMessage || c.lastMessage,
              timestamp: timeStr,
              rawTimestamp: rawTime,
              lastLeadMessageTimestamp: chat.lastLeadMessageTimestamp || (chat.sender === "LEAD" ? chat.timestamp : null),
              unreadCount: unread,
            });
          } else {
            uniqueMap.set(clean, {
              ...c,
              rawTimestamp: new Date(c.timestamp).getTime() || 0,
              lastLeadMessageTimestamp: null,
              unreadCount: 0,
            });
          }
        });

        // Only add unassigned / miscellaneous branch chats if NOT in restricted telecaller / counselor role
        if (!isRestrictedRole) {
          activeChatsMap.forEach((chat, clean) => {
            if (!uniqueMap.has(clean)) {
              const date = chat.timestamp ? new Date(chat.timestamp) : new Date();
              const timeStr = formatWhatsAppSidebarTimestamp(chat.timestamp);

              const cid = `chat-${chat.leadPhone}`;
              const activePhoneClean = selectedContactIdRef.current ? selectedContactIdRef.current.replace(/\D/g, "").slice(-10) : "";
              const isSelected = Boolean(
                selectedContactIdRef.current && (
                  selectedContactIdRef.current === cid ||
                  (clean && activePhoneClean && clean === activePhoneClean) ||
                  (clean && selectedContactIdRef.current.includes(clean))
                )
              );
              const unread = isSelected ? 0 : (Number(chat.unreadCount) || 0);

              uniqueMap.set(clean, {
                id: cid,
                name: chat.leadName || `WhatsApp Contact (${chat.leadPhone})`,
                phone: chat.leadPhone,
                lastMessage: chat.latestMessage || "Active Chat",
                timestamp: timeStr,
                rawTimestamp: date.getTime(),
                lastLeadMessageTimestamp: chat.lastLeadMessageTimestamp || (chat.sender === "LEAD" ? chat.timestamp : null),
                unreadCount: unread,
                category: "Follow-up",
                statusTag: "Active Chat",
                statusColor: "bg-emerald-50 text-emerald-600 border-emerald-200",
                course: "WhatsApp Chat",
                branch: currentBranchName,
                assignedTo: "Counseling Dept",
                tags: ["WhatsApp"],
              });
            }
          });
        }

        const localContacts = loadDynamicContacts(user, isRestrictedRole);
        localContacts.forEach((c) => {
          const clean = c.phone.replace(/\D/g, "").slice(-10);
          const targetClean = (typeof window !== "undefined" ? sessionStorage.getItem("crm_active_whatsapp_phone") : "")?.replace(/\D/g, "").slice(-10);
          if (isRestrictedRole && clean !== targetClean && !isLeadAssignedToUser(c, user)) {
            return;
          }
          if (clean && !uniqueMap.has(clean)) {
            uniqueMap.set(clean, {
              ...c,
              rawTimestamp: clean === targetClean ? Date.now() : 0,
              unreadCount: 0,
            });
          }
        });

        const sorted = Array.from(uniqueMap.values()).sort((a, b) => {
          const diff = (b.rawTimestamp || 0) - (a.rawTimestamp || 0);
          if (diff !== 0) return diff;
          return a.name.localeCompare(b.name) || a.id.localeCompare(b.id);
        });

        setContacts((prev) => {
          if (prev.length === sorted.length) {
            const isIdentical = prev.every((p, idx) => {
              const s = sorted[idx];
              return (
                p.id === s.id &&
                p.lastMessage === s.lastMessage &&
                p.timestamp === s.timestamp &&
                p.unreadCount === s.unreadCount
              );
            });
            if (isIdentical) {
              return prev;
            }
          }
          return sorted;
        });
      } catch (err) {
        console.error("Failed to load contacts for WhatsApp panel:", err);
      }
    };

    loadAllContacts();
    const interval = setInterval(loadAllContacts, 4000);
    return () => clearInterval(interval);
  }, [token, effectiveBranchId, currentBranchName, isRestrictedRole, user]);

  // Listen for immediate open contact event (when user clicks WhatsApp icon on a lead row)
  React.useEffect(() => {
    const handleOpenContactEvent = (e: any) => {
      const targetPhone = e?.detail?.phone || "";
      const cleanTarget = targetPhone.replace(/\D/g, "").slice(-10);
      if (!cleanTarget) return;

      const leadData = e?.detail?.lead;
      const match = contacts.find((c) => c.phone.replace(/\D/g, "").slice(-10) === cleanTarget);

      if (match) {
        handleSelectContact(match.id, match.phone);
        sessionStorage.removeItem("crm_active_whatsapp_phone");
      } else {
        const newContact: ChatContact = {
          id: leadData?.id || leadData?.leadId || `chat-${cleanTarget}`,
          name: leadData?.studentName || leadData?.name || `Contact (+91 ${cleanTarget})`,
          phone: leadData?.mobile || targetPhone,
          lastMessage: leadData?.notes || `Inquiry for ${leadData?.interestedCourse || "course"}`,
          timestamp: "Just now",
          rawTimestamp: Date.now(),
          unreadCount: 0,
          category: "Lead",
          statusTag: leadData?.status || "Open",
          statusColor: "bg-blue-50 text-blue-600 border-blue-200",
          course: leadData?.interestedCourse || "General Inquiry",
          branch: leadData?.branch || currentBranchName,
          assignedTo: leadData?.assignedTo || (user?.name || "Counselor"),
          tags: ["WhatsApp", "Lead"],
        };

        setContacts((prev) => [newContact, ...prev.filter((c) => c.phone.replace(/\D/g, "").slice(-10) !== cleanTarget)]);
        handleSelectContact(newContact.id, newContact.phone);
      }
    };

    window.addEventListener("crm_open_whatsapp_contact", handleOpenContactEvent);
    return () => window.removeEventListener("crm_open_whatsapp_contact", handleOpenContactEvent);
  }, [contacts, handleSelectContact, currentBranchName, user]);

  React.useEffect(() => {
    try {
      const targetPhone = typeof window !== "undefined" ? sessionStorage.getItem("crm_active_whatsapp_phone") : null;
      if (targetPhone) {
        const cleanTarget = targetPhone.replace(/\D/g, "").slice(-10);
        if (cleanTarget) {
          const match = contacts.find((c) => c.phone.replace(/\D/g, "").slice(-10) === cleanTarget);
          if (match) {
            handleSelectContact(match.id, match.phone);
            sessionStorage.removeItem("crm_active_whatsapp_phone");
            return;
          } else {
            // If contact is not yet in contacts array, synthesize and select it immediately
            let activeLead: any = null;
            try {
              const alStr = sessionStorage.getItem("crm_active_whatsapp_lead");
              if (alStr) activeLead = JSON.parse(alStr);
            } catch (e) { }

            const newContact: ChatContact = {
              id: activeLead?.id || activeLead?.leadId || `chat-${cleanTarget}`,
              name: activeLead?.studentName || activeLead?.name || `Contact (+91 ${cleanTarget})`,
              phone: activeLead?.mobile || targetPhone,
              lastMessage: activeLead?.notes || `Inquiry for ${activeLead?.interestedCourse || "course"}`,
              timestamp: "Just now",
              rawTimestamp: Date.now(),
              unreadCount: 0,
              category: "Lead",
              statusTag: activeLead?.status || "Open",
              statusColor: "bg-blue-50 text-blue-600 border-blue-200",
              course: activeLead?.interestedCourse || "General Inquiry",
              branch: activeLead?.branch || currentBranchName,
              assignedTo: activeLead?.assignedTo || (user?.name || "Counselor"),
              tags: ["WhatsApp", "Lead"],
            };

            setContacts((prev) => [newContact, ...prev.filter((c) => c.phone.replace(/\D/g, "").slice(-10) !== cleanTarget)]);
            handleSelectContact(newContact.id, newContact.phone);
            return;
          }
        }
      }
    } catch (e) { }

    if (selectedContactId) {
      const existsById = contacts.some((c) => c.id === selectedContactId);
      const cleanSelected = selectedContactId.replace(/\D/g, "").slice(-10);
      const matchedContact = existsById
        ? contacts.find((c) => c.id === selectedContactId)
        : cleanSelected && cleanSelected.length >= 7
          ? contacts.find(
            (c) =>
              c.phone.replace(/\D/g, "").slice(-10) === cleanSelected ||
              c.id.startsWith(selectedContactId) ||
              selectedContactId.startsWith(c.id)
          )
          : null;

      if (!matchedContact) {
        setSelectedContactId("");
      } else if (matchedContact.id !== selectedContactId) {
        setSelectedContactId(matchedContact.id);
      }
    }
  }, [contacts, selectedContactId, handleSelectContact, currentBranchName, user]);

  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<"All" | "Unread" | "Lead" | "Student" | "Follow-up">("All");
  const [messageInput, setMessageInput] = useState("");
  const [messages, setMessages] = useState<Record<string, ChatMessage[]>>({});

  // When switching contacts, mark as initial load so it auto-scrolls to the newest (last) message
  React.useEffect(() => {
    if (selectedContactId !== previousContactIdRef.current) {
      previousContactIdRef.current = selectedContactId;
      isInitialContactLoadRef.current = true;
      if (chatScrollRef.current) {
        chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
        setShowScrollBottom(false);
      }
    }
  }, [selectedContactId]);

  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    leadDetails: true,
    recentNotes: false,
    followUps: false,
    meetings: false,
    admissions: false,
    files: false,
  });

  const toggleSection = (section: string) => {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const selectedContact = React.useMemo(() => {
    if (!selectedContactId) return null;
    const directMatch = contacts.find((c) => c.id === selectedContactId);
    if (directMatch) return directMatch;

    const cleanId = selectedContactId.replace(/\D/g, "").slice(-10);
    return (
      contacts.find((c) => {
        const cClean = c.phone.replace(/\D/g, "").slice(-10);
        return (
          (cleanId && cleanId.length >= 7 && cClean === cleanId) ||
          (c.id && (c.id.startsWith(selectedContactId) || selectedContactId.startsWith(c.id)))
        );
      }) || null
    );
  }, [contacts, selectedContactId]);

  const activeMessages = selectedContact
    ? messages[selectedContact.id] || messages[selectedContactId] || []
    : [];
  const displayMessages = chatSearchQuery.trim()
    ? activeMessages.filter((msg) => {
      const q = chatSearchQuery.toLowerCase();
      return (
        (msg.text && msg.text.toLowerCase().includes(q)) ||
        (msg.media?.filename && msg.media.filename.toLowerCase().includes(q)) ||
        (msg.time && msg.time.toLowerCase().includes(q))
      );
    })
    : activeMessages;
  const unreadTotal = contacts.reduce((sum, c) => sum + c.unreadCount, 0);

  // Auto-scroll chat feed to bottom (newest message) like normal WhatsApp
  React.useEffect(() => {
    if (!chatScrollRef.current) return;

    if (isInitialContactLoadRef.current) {
      // Instant snap to bottom on initial contact open
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
      setShowScrollBottom(false);

      const frameId = requestAnimationFrame(() => {
        if (chatScrollRef.current) {
          chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
          setShowScrollBottom(false);
        }
      });

      const timer = setTimeout(() => {
        if (chatScrollRef.current) {
          chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
          setShowScrollBottom(false);
        }
        isInitialContactLoadRef.current = false;
      }, 100);

      return () => {
        cancelAnimationFrame(frameId);
        clearTimeout(timer);
      };
    } else {
      // If already inside the chat and messages update, auto-scroll only if user is near bottom
      const { scrollTop, scrollHeight, clientHeight } = chatScrollRef.current;
      if (scrollHeight - scrollTop - clientHeight < 250) {
        chatScrollRef.current.scrollTo({
          top: scrollHeight,
          behavior: "smooth",
        });
        setShowScrollBottom(false);
      }
    }
  }, [displayMessages, selectedContactId]);

  // In-page Lightbox Image Preview state and handlers
  const [previewImage, setPreviewImage] = useState<{
    url: string;
    filename?: string;
    senderName?: string;
    time?: string;
    caption?: string;
  } | null>(null);
  const [activeImageIndex, setActiveImageIndex] = useState<number>(-1);
  const [imageZoom, setImageZoom] = useState<number>(1);
  const [imageRotation, setImageRotation] = useState<number>(0);

  // All image messages in current conversation for gallery navigation
  const chatImageMessages = React.useMemo(() => {
    return activeMessages.filter(
      (m) =>
        (m.media?.type === "IMAGE" && m.media?.url) ||
        (m.media?.type === "DOCUMENT" &&
          m.media?.url &&
          /\.(png|jpe?g|webp|gif|svg)$/i.test(m.media.filename || ""))
    );
  }, [activeMessages]);

  const openImagePreview = React.useCallback(
    (msg: ChatMessage, effectiveSrc?: string) => {
      const imgUrl = effectiveSrc || msg.media?.url || "";
      const index = chatImageMessages.findIndex(
        (m) =>
          m.id === msg.id ||
          (m.media?.url && m.media.url === (msg.media?.url || effectiveSrc))
      );
      setActiveImageIndex(index >= 0 ? index : 0);
      setPreviewImage({
        url: imgUrl,
        filename: msg.media?.filename || "Photo",
        senderName:
          msg.senderName ||
          (msg.sender === "user"
            ? (currentUserName || "You")
            : selectedContact?.name),
        time: msg.time,
        caption: msg.text,
      });
      setImageZoom(1);
      setImageRotation(0);
    },
    [chatImageMessages, currentUserName, selectedContact?.name]
  );

  const closeImagePreview = React.useCallback(() => {
    setPreviewImage(null);
    setActiveImageIndex(-1);
    setImageZoom(1);
    setImageRotation(0);
  }, []);

  const goToPrevImage = React.useCallback(() => {
    if (activeImageIndex > 0) {
      const nextIdx = activeImageIndex - 1;
      const prevMsg = chatImageMessages[nextIdx];
      setActiveImageIndex(nextIdx);
      setPreviewImage({
        url: prevMsg.media?.url || "",
        filename: prevMsg.media?.filename || "Photo",
        senderName:
          prevMsg.senderName ||
          (prevMsg.sender === "user"
            ? (currentUserName || "You")
            : selectedContact?.name),
        time: prevMsg.time,
        caption: prevMsg.text,
      });
      setImageZoom(1);
      setImageRotation(0);
    }
  }, [activeImageIndex, chatImageMessages, currentUserName, selectedContact?.name]);

  const goToNextImage = React.useCallback(() => {
    if (activeImageIndex < chatImageMessages.length - 1) {
      const nextIdx = activeImageIndex + 1;
      const nextMsg = chatImageMessages[nextIdx];
      setActiveImageIndex(nextIdx);
      setPreviewImage({
        url: nextMsg.media?.url || "",
        filename: nextMsg.media?.filename || "Photo",
        senderName:
          nextMsg.senderName ||
          (nextMsg.sender === "user"
            ? (currentUserName || "You")
            : selectedContact?.name),
        time: nextMsg.time,
        caption: nextMsg.text,
      });
      setImageZoom(1);
      setImageRotation(0);
    }
  }, [activeImageIndex, chatImageMessages, currentUserName, selectedContact?.name]);

  const handleDownloadImage = React.useCallback(
    async (url: string, filename?: string) => {
      try {
        const res = await fetch(url, { mode: "cors" });
        if (!res.ok) throw new Error("CORS or network failed");
        const blob = await res.blob();
        const blobUrl = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = blobUrl;
        a.download = filename || "whatsapp-image.jpg";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(blobUrl);
        toast.success("Image downloaded");
      } catch {
        const a = document.createElement("a");
        a.href = url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.download = filename || "whatsapp-image.jpg";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }
    },
    []
  );

  // Keyboard navigation & body scroll locking for preview modal
  React.useEffect(() => {
    if (!previewImage) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeImagePreview();
      } else if (e.key === "ArrowLeft") {
        goToPrevImage();
      } else if (e.key === "ArrowRight") {
        goToNextImage();
      } else if (e.key === "+" || e.key === "=") {
        setImageZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))));
      } else if (e.key === "-" || e.key === "_") {
        setImageZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))));
      } else if (e.key === "0") {
        setImageZoom(1);
        setImageRotation(0);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [previewImage, closeImagePreview, goToPrevImage, goToNextImage]);

  const filteredContacts = contacts
    .filter((c) => {
      const matchesSearch = c.name.toLowerCase().includes(searchQuery.toLowerCase()) || c.phone.includes(searchQuery);
      let matchesFilter = true;
      if (activeFilter === "Unread") matchesFilter = c.unreadCount > 0;
      else if (activeFilter !== "All") matchesFilter = c.category === activeFilter;
      return matchesSearch && matchesFilter;
    })
    .sort((a, b) => {
      const cleanA = a.phone.replace(/\D/g, "").slice(-10);
      const cleanB = b.phone.replace(/\D/g, "").slice(-10);
      const aStarred = starredContacts.has(a.id) || (cleanA && starredContacts.has(cleanA));
      const bStarred = starredContacts.has(b.id) || (cleanB && starredContacts.has(cleanB));
      if (aStarred && !bStarred) return -1;
      if (!aStarred && bStarred) return 1;
      return 0;
    });

  const fetchHistory = React.useCallback(async () => {
    if (!token || !selectedContact?.phone || !effectiveBranchId) return;
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/whatsapp/chats/${selectedContact.phone}?branchId=${effectiveBranchId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          "x-branch-id": effectiveBranchId
        }
      });
      if (res.ok) {
        const result = await res.json();
        if (result.success && result.data) {
          const mapped: ChatMessage[] = result.data.map((m: any) => {
            let text = m.messageText || "";
            let media = null;
            let buttons = null;
            let senderName = m.senderName || m.userName || m.agentName;
            try {
              if (text && typeof text === "string" && text.startsWith("{") && (text.includes('"media"') || text.includes('"buttons"') || text.includes('"senderName"'))) {
                const parsed = JSON.parse(text);
                text = parsed.text || "";
                media = parsed.media || null;
                buttons = parsed.buttons || null;
                if (parsed.senderName) {
                  senderName = parsed.senderName;
                }
              }
            } catch { }

            return {
              id: m.id,
              sender: m.sender === "LEAD" ? "contact" : "user",
              senderName: senderName || (m.sender !== "LEAD" ? (selectedContact?.assignedTo || currentUserName) : undefined),
              text,
              media: m.media || media,
              buttons: m.buttons || buttons,
              time: new Date(m.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false }),
              rawTimestamp: new Date(m.timestamp).getTime(),
              timestamp: m.timestamp,
              status: m.status || (m.sender === "AGENT" ? "sent" : undefined),
            };
          });

          // Check for new incoming replies from the receiver
          if (mapped.length > 0) {
            const isFirstLoadForThisContact = !historyInitializedContactsRef.current.has(selectedContactId);
            if (isFirstLoadForThisContact) {
              mapped.forEach((m) => {
                if (m.sender === "contact") historySeenMsgIdsRef.current.add(m.id);
              });
              historyInitializedContactsRef.current.add(selectedContactId);
            } else {
              let hasNewIncomingInOpenChat = false;
              mapped.forEach((m) => {
                if (m.sender === "contact" && !historySeenMsgIdsRef.current.has(m.id)) {
                  historySeenMsgIdsRef.current.add(m.id);
                  hasNewIncomingInOpenChat = true;
                }
              });
              if (hasNewIncomingInOpenChat) {
                playWhatsAppNotificationSound();
              }
            }

            // Immediately mark chat as read in backend
            const cleanPhone = selectedContact.phone.replace(/\D/g, "").slice(-10);
            if (cleanPhone) {
              fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/whatsapp/chats/${cleanPhone}/read?branchId=${effectiveBranchId}`, {
                method: "POST",
                headers: {
                  Authorization: `Bearer ${token}`,
                  "x-branch-id": effectiveBranchId,
                },
              }).catch(() => { });
            }

            // Update contact row in sidebar with newest message in-place without swapping positions
            const lastM = mapped[mapped.length - 1];
            const lastLeadM = [...mapped].reverse().find((m) => m.sender === "contact");
            setContacts((prev) => {
              const target = prev.find(
                (c) => c.id === selectedContactId || (cleanPhone && c.phone?.replace(/\D/g, "").slice(-10) === cleanPhone)
              );
              if (!target) return prev;
              const newMsg =
                lastM.text ||
                (lastM.media
                  ? lastM.media.type === "IMAGE"
                    ? "📷 Photo"
                    : lastM.media.type === "VIDEO"
                      ? "🎥 Video"
                      : `📄 ${lastM.media.filename || "Document"}`
                  : target.lastMessage);
              const updatedLastLeadTime = lastLeadM?.timestamp || target.lastLeadMessageTimestamp;
              if (
                target.lastMessage === newMsg &&
                target.timestamp === lastM.time &&
                target.unreadCount === 0 &&
                target.lastLeadMessageTimestamp === updatedLastLeadTime
              ) {
                return prev;
              }
              return prev.map((c) => {
                const cClean = c.phone?.replace(/\D/g, "").slice(-10);
                const isMatch = c.id === selectedContactId || (cleanPhone && cClean && cClean === cleanPhone);
                return isMatch
                  ? {
                    ...c,
                    lastMessage: newMsg,
                    timestamp: formatWhatsAppSidebarTimestamp(lastM.timestamp || lastM.rawTimestamp) || lastM.time,
                    lastLeadMessageTimestamp: updatedLastLeadTime,
                    unreadCount: 0,
                  }
                  : c;
              });
            });
          }

          setMessages((prev) => {
            const existing = prev[selectedContactId] || [];
            // Preserve progressive status for recently sent local messages
            const merged = mapped.map((serverMsg) => {
              const localMsg = existing.find(
                (e) => e.id === serverMsg.id || (e.text === serverMsg.text && e.sender === "user")
              );
              if (localMsg && (localMsg.status === "sent" || localMsg.status === "delivered") && serverMsg.status === "read") {
                const age = Date.now() - (Number(localMsg.id.replace(/\D/g, "")) || 0);
                if (age < 2200) {
                  return { ...serverMsg, status: localMsg.status };
                }
              }
              return serverMsg;
            });
            return {
              ...prev,
              [selectedContactId]: merged
            };
          });
        }
      }
    } catch (e) {
      console.error("Failed to load chat history", e);
    }
  }, [token, selectedContactId, selectedContact?.phone, selectedContact?.name, effectiveBranchId]);

  React.useEffect(() => {
    fetchHistory();
    const interval = setInterval(fetchHistory, 3500);
    return () => clearInterval(interval);
  }, [fetchHistory]);

  const sendDirectTextMessage = async (textToSend: string) => {
    if (!selectedContactId || !selectedContact || !textToSend || !effectiveBranchId) return;

    const tempId = `msg-${Date.now()}`;

    // 1. Instantly display Single Gray Tick (sent) in UI
    const nowMs = Date.now();
    const optimisticMsg: ChatMessage = {
      id: tempId,
      sender: "user",
      senderName: currentUserName,
      text: textToSend,
      time: new Date(nowMs).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false }),
      rawTimestamp: nowMs,
      timestamp: new Date(nowMs).toISOString(),
      status: "sent",
    };

    setMessages((prev) => ({
      ...prev,
      [selectedContactId]: [...(prev[selectedContactId] || []), optimisticMsg]
    }));
    setTimeout(() => scrollToBottom("smooth"), 30);

    setContacts((prev) =>
      prev.map((c) =>
        c.id === selectedContactId
          ? {
            ...c,
            lastMessage: textToSend,
            timestamp: optimisticMsg.time,
          }
          : c
      )
    );

    // 2. Transition from Single Gray Tick (sent) -> Double Gray Tick (delivered) after short realistic delay
    setTimeout(() => {
      setMessages((prev) => {
        const list = prev[selectedContactId] || [];
        return {
          ...prev,
          [selectedContactId]: list.map((m) =>
            m.id === tempId && m.status === "sent" ? { ...m, status: "delivered" } : m
          )
        };
      });
    }, 1500);

    if (!isApiConnected) {
      toast.info("Opening WhatsApp Web to send your message directly...");
      openWhatsAppChat({
        phone: selectedContact.phone,
        name: selectedContact.name,
        message: textToSend,
      });
      return;
    }

    const payload = {
      to: selectedContact.phone,
      text: textToSend,
      senderName: currentUserName,
    };

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/whatsapp/send?branchId=${effectiveBranchId}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          "x-branch-id": effectiveBranchId
        },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        toast.success("WhatsApp message sent successfully!");
        setTimeout(() => fetchHistory(), 1200);
      } else {
        const err = await res.json().catch(() => ({}));
        toast.error(err.message || "Failed to send WhatsApp message");
      }
    } catch (e) {
      toast.error("Network error sending WhatsApp message");
    }
  };

  const handleSendMessage = async () => {
    if (!selectedContactId || !messageInput.trim() || !effectiveBranchId) return;
    const textToSend = messageInput.trim();
    setMessageInput("");
    await sendDirectTextMessage(textToSend);
  };


  const handleDocumentSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) {
      toast.error("Document exceeds 50MB limit");
      return;
    }
    const sizeStr = file.size > 1024 * 1024
      ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
      : `${Math.round(file.size / 1024)} KB`;

    const previewUrl = URL.createObjectURL(file);
    setPendingAttachment({
      file,
      type: "DOCUMENT",
      filename: file.name,
      size: sizeStr,
      previewUrl,
    });
    setAttachmentCaption("");
    e.target.value = "";
  };

  const handleMediaSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) {
      toast.error("Media exceeds 50MB limit");
      return;
    }
    const isVideo = file.type.startsWith("video/");
    const sizeStr = file.size > 1024 * 1024
      ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
      : `${Math.round(file.size / 1024)} KB`;

    const previewUrl = URL.createObjectURL(file);
    setPendingAttachment({
      file,
      type: isVideo ? "VIDEO" : "IMAGE",
      filename: file.name,
      size: sizeStr,
      previewUrl,
    });
    setAttachmentCaption("");
    e.target.value = "";
  };

  const handleSendPendingAttachment = async () => {
    if (!pendingAttachment || !selectedContactId || !selectedContact || !effectiveBranchId || isSendingAttachment) return;

    const { file, type, filename, previewUrl } = pendingAttachment;
    const captionText = attachmentCaption.trim();

    // Close modal
    setPendingAttachment(null);
    setAttachmentCaption("");
    setIsSendingAttachment(true);

    const tempId = `media-${Date.now()}`;

    // 1. Instantly display in UI with Single Gray Tick (sent)
    const nowMs = Date.now();
    const optimisticMsg: ChatMessage = {
      id: tempId,
      sender: "user",
      senderName: currentUserName,
      text: captionText,
      media: {
        type,
        url: previewUrl,
        filename,
      },
      time: new Date(nowMs).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false }),
      rawTimestamp: nowMs,
      timestamp: new Date(nowMs).toISOString(),
      status: "sent",
    };

    setMessages((prev) => ({
      ...prev,
      [selectedContactId]: [...(prev[selectedContactId] || []), optimisticMsg],
    }));
    setTimeout(() => scrollToBottom("smooth"), 30);

    // Update last message in sidebar in-place without re-sorting
    setContacts((prev) =>
      prev.map((c) =>
        c.id === selectedContactId
          ? {
            ...c,
            lastMessage: captionText || (type === "IMAGE" ? "📷 Photo" : type === "VIDEO" ? "🎥 Video" : `📄 ${filename}`),
            timestamp: optimisticMsg.time,
          }
          : c
      )
    );

    // 2. Transition from Single Gray Tick (sent) -> Double Gray Tick (delivered)
    setTimeout(() => {
      setMessages((prev) => {
        const list = prev[selectedContactId] || [];
        return {
          ...prev,
          [selectedContactId]: list.map((m) =>
            m.id === tempId && m.status === "sent" ? { ...m, status: "delivered" } : m
          ),
        };
      });
    }, 1500);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("to", selectedContact.phone);
      if (captionText) formData.append("caption", captionText);
      formData.append("type", type);
      formData.append("senderName", currentUserName);

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/whatsapp/send-media?branchId=${effectiveBranchId}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "x-branch-id": effectiveBranchId,
        },
        body: formData,
      });

      if (res.ok) {
        toast.success(`${type === "DOCUMENT" ? "Document" : type === "VIDEO" ? "Video" : "Photo"} sent successfully!`);
        setTimeout(() => fetchHistory(), 1200);
      } else {
        const err = await res.json().catch(() => ({}));
        toast.error(err.message || `Failed to send ${type.toLowerCase()}`);
      }
    } catch (e: any) {
      toast.error("Network error sending attachment");
    } finally {
      setIsSendingAttachment(false);
    }
  };

  const handleToggleStar = (contactId: string, phone: string) => {
    const clean = phone.replace(/\D/g, "").slice(-10);
    const isStarred = starredContacts.has(contactId) || (clean && starredContacts.has(clean));
    setStarredContacts((prev) => {
      const next = new Set(prev);
      if (isStarred) {
        next.delete(contactId);
        if (clean) next.delete(clean);
        toast.info("Removed from Favorites");
      } else {
        next.add(contactId);
        if (clean) next.add(clean);
        toast.success("Added to Favorites (Pinned to top)");
      }
      return next;
    });
    setShowMoreMenu(false);
  };

  const handleToggleMute = (contactId: string, phone: string) => {
    const clean = phone.replace(/\D/g, "").slice(-10);
    const isMuted = mutedContacts.has(contactId) || (clean && mutedContacts.has(clean));
    setMutedContacts((prev) => {
      const next = new Set(prev);
      if (isMuted) {
        next.delete(contactId);
        if (clean) next.delete(clean);
        toast.info("Notifications unmuted");
      } else {
        next.add(contactId);
        if (clean) next.add(clean);
        toast.info("Notifications muted for this chat");
      }
      return next;
    });
    setShowMoreMenu(false);
  };

  const handleExportChat = () => {
    if (!selectedContact) return;
    setShowMoreMenu(false);

    const msgs = messages[selectedContactId] || [];
    const lines: string[] = [
      "==============================================================",
      "V-TECH EDUCATION CRM - WHATSAPP CHAT EXPORT",
      `Exported On: ${new Date().toLocaleString()}`,
      `Student / Lead: ${selectedContact.name}`,
      `Phone Number: ${selectedContact.phone}`,
      `Interested Course: ${selectedContact.course}`,
      `Branch: ${selectedContact.branch}`,
      `Assigned Counselor: ${selectedContact.assignedTo || user?.name || "Counselor"}`,
      `Total Messages: ${msgs.length}`,
      "==============================================================\n",
    ];

    if (msgs.length === 0) {
      lines.push("(No message history recorded for this contact)");
    } else {
      msgs.forEach((m) => {
        const sender = m.sender === "user" ? "Counselor (CRM)" : selectedContact.name;
        let line = `[${m.time}] ${sender}: `;
        if (m.media) {
          line += `[Attachment: ${m.media.type} - ${m.media.filename || "file"}] `;
        }
        if (m.text) {
          line += m.text;
        }
        lines.push(line);
      });
    }

    const content = lines.join("\n");
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `WhatsApp_Chat_${selectedContact.name.replace(/[^a-zA-Z0-9]/g, "_")}_${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("Chat exported successfully!");
  };

  const handleCloseChat = () => {
    setSelectedContactId("");
    setShowMoreMenu(false);
    setShowInChatSearch(false);
    setChatSearchQuery("");
    toast.info("Chat closed");
  };

  const handleClearChat = async () => {
    if (!selectedContact) return;
    setShowMoreMenu(false);

    const confirmClear = window.confirm(
      `Clear chat history with ${selectedContact.name}? This will remove messages from this view.`
    );
    if (!confirmClear) return;

    setMessages((prev) => ({
      ...prev,
      [selectedContactId]: [],
    }));

    setContacts((prev) =>
      prev.map((c) =>
        c.id === selectedContactId
          ? { ...c, lastMessage: "Chat cleared", unreadCount: 0 }
          : c
      )
    );

    if (effectiveBranchId) {
      try {
        await fetch(
          `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/whatsapp/chats/${selectedContact.phone}?branchId=${effectiveBranchId}`,
          {
            method: "DELETE",
            headers: {
              Authorization: `Bearer ${token}`,
              "x-branch-id": effectiveBranchId,
            },
          }
        );
      } catch { }
    }
    toast.success("Chat history cleared");
  };

  const handleDeleteChat = async () => {
    if (!selectedContact) return;
    setShowMoreMenu(false);

    const confirmDelete = window.confirm(
      `Delete conversation with ${selectedContact.name}? This will remove all messages and close this chat.`
    );
    if (!confirmDelete) return;

    const phoneToDelete = selectedContact.phone;
    const contactIdToDelete = selectedContactId;

    setMessages((prev) => {
      const copy = { ...prev };
      delete copy[contactIdToDelete];
      return copy;
    });

    setSelectedContactId("");

    if (effectiveBranchId) {
      try {
        await fetch(
          `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/whatsapp/chats/${phoneToDelete}?branchId=${effectiveBranchId}`,
          {
            method: "DELETE",
            headers: {
              Authorization: `Bearer ${token}`,
              "x-branch-id": effectiveBranchId,
            },
          }
        );
      } catch { }
    }
    toast.success("Chat deleted successfully");
  };

  const handleBlockContact = () => {
    if (!selectedContact) return;
    setShowMoreMenu(false);

    const confirmBlock = window.confirm(
      `Block ${selectedContact.name} (${selectedContact.phone})? They will be marked as Do Not Contact (DNC) in CRM.`
    );
    if (!confirmBlock) return;

    setContacts((prev) =>
      prev.map((c) =>
        c.id === selectedContactId
          ? {
            ...c,
            statusTag: "Blocked / DNC",
            statusColor: "bg-red-50 text-red-600 border-red-200",
            tags: Array.from(new Set([...(c.tags || []), "Blocked", "DNC"])),
          }
          : c
      )
    );
    toast.error(`${selectedContact.name} has been blocked (Do Not Contact)`);
  };

  const handleReportSpam = () => {
    if (!selectedContact) return;
    setShowMoreMenu(false);

    const confirmReport = window.confirm(
      `Report ${selectedContact.name} as spam? This will flag this contact and notify CRM administrators.`
    );
    if (!confirmReport) return;

    setContacts((prev) =>
      prev.map((c) =>
        c.id === selectedContactId
          ? {
            ...c,
            statusTag: "Spam / Fraud",
            statusColor: "bg-red-100 text-red-700 border-red-300",
            tags: Array.from(new Set([...(c.tags || []), "Spam", "Flagged"])),
          }
          : c
      )
    );
    toast.success(`Report submitted. ${selectedContact.name} flagged as Spam in CRM.`);
  };

  const handleOpenEditContact = () => {
    if (!selectedContact) return;
    setShowMoreMenu(false);
    setContactEditForm({
      name: selectedContact.name,
      phone: selectedContact.phone,
      course: selectedContact.course || "BCA",
      status: selectedContact.statusTag || "New Lead",
      branch: selectedContact.branch || currentBranchName,
    });
    setShowEditContactModal(true);
  };

  const handleSaveContactEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedContactId) return;

    setContacts((prev) =>
      prev.map((c) =>
        c.id === selectedContactId
          ? {
            ...c,
            name: contactEditForm.name.trim() || c.name,
            phone: contactEditForm.phone.trim() || c.phone,
            course: contactEditForm.course,
            statusTag: contactEditForm.status,
            branch: contactEditForm.branch,
          }
          : c
      )
    );

    setShowEditContactModal(false);
    toast.success("Contact details updated successfully!");
  };

  const handleSendTemplateObj = async (tpl: any) => {
    if (!selectedContact || !effectiveBranchId) return;

    if (!isApiConnected) {
      toast.error("Cannot send template. Please configure WhatsApp Integration in Settings first.");
      return;
    }

    const tempId = `tpl-msg-${Date.now()}`;
    let formattedText = tpl.bodyText || tpl.messageBody || `Template: ${tpl.name}`;
    const params: Record<string, string> = {
      "1": selectedContact.name || "Student",
      "2": selectedContact.course || "Course",
      "3": "ADM-" + (selectedContact.id ? String(selectedContact.id).slice(-4) : "2026"),
      "4": "2026-2027",
      "5": currentBranchName || "V-TECH Solutions",
    };
    Object.keys(params).forEach((key) => {
      formattedText = formattedText.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), params[key]);
    });

    // 1. Instantly display template with Single Gray Tick (sent) in UI
    const nowMs = Date.now();
    const optimisticTplMsg: ChatMessage = {
      id: tempId,
      sender: "user",
      senderName: currentUserName,
      text: formattedText,
      media: tpl.mediaHeader || null,
      buttons: tpl.buttons || null,
      time: new Date(nowMs).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false }),
      rawTimestamp: nowMs,
      timestamp: new Date(nowMs).toISOString(),
      status: "sent",
    };

    setMessages((prev) => ({
      ...prev,
      [selectedContactId]: [...(prev[selectedContactId] || []), optimisticTplMsg]
    }));

    setContacts((prev) =>
      prev.map((c) =>
        c.id === selectedContactId
          ? {
            ...c,
            lastMessage: formattedText,
            timestamp: optimisticTplMsg.time,
          }
          : c
      )
    );

    // 2. Transition from Single Gray Tick (sent) -> Double Gray Tick (delivered) after short realistic delay
    setTimeout(() => {
      setMessages((prev) => {
        const list = prev[selectedContactId] || [];
        return {
          ...prev,
          [selectedContactId]: list.map((m) =>
            m.id === tempId && m.status === "sent" ? { ...m, status: "delivered" } : m
          )
        };
      });
    }, 1500);

    try {
      const payload = {
        to: selectedContact.phone,
        templateName: tpl.name,
        templateId: tpl.id,
        languageCode: tpl.language || "en",
        parameters: params,
        senderName: currentUserName,
      };

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/whatsapp/send-template?branchId=${effectiveBranchId}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          "x-branch-id": effectiveBranchId
        },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        toast.success(`Template "${tpl.name}" sent to ${selectedContact.name}!`);
        setTimeout(() => fetchHistory(), 1200);
      } else {
        const err = await res.json();
        toast.error(err.message || `Failed to send template "${tpl.name}"`);
      }
    } catch (e) {
      toast.error("Network error sending template message");
    }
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
                <h1 className="text-base font-extrabold text-slate-900 tracking-tight">WhatsApp Workspace</h1>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-50 text-amber-700 border border-amber-200">
                  <ShieldCheck className="h-3 w-3 text-amber-600" />
                  Super Admin View
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Branch selection required. Please select a specific branch to access WhatsApp chats & settings.
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-8 shadow-2xs text-center flex flex-col items-center justify-center max-w-3xl mx-auto space-y-6 my-6">
          <div className="h-16 w-16 rounded-3xl bg-blue-50 text-blue-600 flex items-center justify-center shadow-inner">
            <Building2 className="h-8 w-8" />
          </div>

          <div className="space-y-2 max-w-md">
            <h2 className="text-lg font-black text-slate-900">Select a Branch to Access WhatsApp</h2>
            <p className="text-xs text-slate-500 font-medium leading-relaxed">
              As Super Admin, you can manage WhatsApp Business API accounts across all branches. Please select a branch from the list below or from the top header selector to view its active WhatsApp chats, credentials, and message templates.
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
                  <p className="text-[10.5px] text-slate-500 font-medium mt-0.5">Click to view WhatsApp chats</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full flex-1 flex flex-col min-h-0">
      {activeTab === "templates" ? (
        <div className="flex-1 flex flex-col min-h-0 overflow-y-auto pr-1 space-y-4 pb-8">
          <div className="flex items-center justify-between bg-white px-4 py-3 rounded-xl border border-slate-200 shadow-2xs shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab("chats")}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              &larr; Back to WhatsApp Chats
            </button>
            <span className="text-xs font-semibold text-slate-500">WhatsApp Message Templates</span>
          </div>
          <div className="flex-1 min-h-0">
            <WhatsAppTemplatesView />
          </div>
        </div>
      ) : activeTab === "broadcast" ? (
        <div className="flex-1 flex flex-col min-h-0 overflow-y-auto pr-1 pb-8">
          <WhatsAppBroadcastView
            onBackToChats={() => {
              setActiveTab("chats");
              window.dispatchEvent(new CustomEvent("crm_view_change", { detail: "whatsapp" }));
            }}
          />
        </div>
      ) : (
        /* Authentic WhatsApp Web Main Container */
        <div className="h-[calc(100vh-80px)] min-h-[500px] w-full bg-white rounded-xl sm:rounded-2xl border border-[#d1d7db] shadow-xs flex overflow-hidden">

          {/* ========================================================
              LEFT PANE: WhatsApp Contacts List & Search
          ======================================================== */}
          <div className={cn(
            "w-full md:w-[390px] lg:w-[420px] shrink-0 md:border-r border-[#e9edef] flex flex-col bg-white h-full",
            selectedContact && selectedContactId ? "hidden md:flex" : "flex"
          )}>

            {/* 1. Left Header (#f0f2f5) */}
            <div className="h-[60px] bg-[#f0f2f5] px-4 flex items-center justify-between border-b border-[#e9edef] shrink-0">
              <div className="flex items-center gap-2 shrink-0" title="WhatsApp">
                <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-7 w-7" aria-label="WhatsApp">
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M16 3C8.82 3 3 8.82 3 16c0 2.29.6 4.53 1.74 6.5L3 29l6.68-1.75A12.94 12.94 0 0 0 16 29c7.18 0 13-5.82 13-13S23.18 3 16 3Z"
                    fill="#25D366"
                  />
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M12.56 9.88c-.28-.62-.57-.63-.84-.64h-.72c-.25 0-.65.09-.99.47-.34.37-1.3 1.27-1.3 3.1s1.33 3.6 1.52 3.85c.19.25 2.57 4.12 6.35 5.61 3.14 1.24 3.78.99 4.46.93.68-.06 2.2-.9 2.51-1.77.31-.87.31-1.61.22-1.77-.09-.15-.34-.25-.71-.43-.37-.19-2.2-1.08-2.54-1.21-.34-.12-.59-.19-.84.19-.25.37-.96 1.21-1.18 1.46-.22.25-.43.28-.81.09-.37-.19-1.57-.58-3-1.85-1.11-.99-1.86-2.21-2.08-2.58-.22-.37-.02-.57.17-.76.17-.17.37-.43.56-.65.19-.22.25-.37.37-.62.12-.25.06-.47-.03-.65-.09-.19-.82-2.02-1.15-2.76Z"
                    fill="#FFFFFF"
                  />
                </svg>
                <span className="text-sm font-bold text-[#111b21] tracking-tight">
                  WhatsApp
                </span>
              </div>
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="hidden sm:block min-w-0 text-right">
                  <p className="text-[13px] font-semibold text-[#111b21] leading-tight truncate max-w-[120px] md:max-w-[160px]">
                    {user?.name || "V-Tech Agent"}
                  </p>
                  <p className="text-[11px] text-[#667781] leading-tight">My Status</p>
                </div>
                <div className="h-10 w-10 rounded-full bg-[#00a884] text-white flex items-center justify-center font-bold text-sm shadow-xs cursor-pointer shrink-0">
                  {user?.name ? user.name.slice(0, 2).toUpperCase() : "VT"}
                </div>
              </div>
            </div>

            {/* 2. WhatsApp Search Bar & Filter Chips */}
            <div className="p-2.5 bg-white border-b border-[#e9edef] space-y-2 shrink-0">
              {/* Search Box */}
              <div className="relative flex items-center bg-[#f0f2f5] rounded-lg px-3 py-1.5 focus-within:bg-white focus-within:shadow-xs focus-within:ring-1 focus-within:ring-[#00a884] transition-all">
                <Search className="h-4 w-4 text-[#54656f] shrink-0 mr-3" />
                <input
                  type="text"
                  placeholder="Search or start new chat"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-transparent text-[14px] text-[#111b21] placeholder-[#8696a0] focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="p-0.5 text-[#54656f] hover:text-[#111b21]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              {/* Filter Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5 pt-0.5">
                {(["All", "Unread", "Lead", "Student", "Follow-up"] as const).map((filter) => {
                  const label =
                    filter === "Unread"
                      ? `Unread ${unreadTotal > 0 ? `(${unreadTotal})` : ""}`
                      : filter === "Lead"
                        ? "Leads"
                        : filter === "Student"
                          ? "Students"
                          : filter === "Follow-up"
                            ? "Follow-ups"
                            : "All";
                  const isSelected = activeFilter === filter;
                  return (
                    <button
                      key={filter}
                      type="button"
                      onClick={() => setActiveFilter(filter)}
                      className={cn(
                        "px-3 py-1 rounded-full text-[12.5px] cursor-pointer transition-all whitespace-nowrap",
                        isSelected
                          ? "bg-[#d9fdd3] text-[#008069] font-medium border border-[#00a884]/40"
                          : "bg-[#f0f2f5] text-[#54656f] hover:bg-[#e9edef]"
                      )}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. WhatsApp Contact List Rows (72px height) */}
            <div className="flex-1 overflow-y-auto divide-y divide-[#f0f2f5] bg-white scrollbar-thin">
              {filteredContacts.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center p-6 text-center text-[#8696a0]">
                  <User className="h-10 w-10 text-[#d1d7db] mb-2" />
                  <p className="text-[14px] font-medium text-[#111b21]">No chats found</p>
                  <p className="text-[12px] text-[#8696a0] mt-1 max-w-[200px]">
                    {searchQuery
                      ? `No contacts matching "${searchQuery}".`
                      : isRestrictedRole
                        ? "No leads assigned to you."
                        : "No contacts available for this branch."}
                  </p>
                </div>
              ) : (
                filteredContacts.map((contact, idx) => {
                  const isSelected = contact.id === selectedContactId;
                  const initials = contact.name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .toUpperCase()
                    .slice(0, 2);

                  const thread = messages[contact.id] || [];
                  const lastMsg = thread.length > 0 ? thread[thread.length - 1] : null;
                  const isOutgoing = lastMsg ? lastMsg.sender === "user" : false;
                  let displayPreview = lastMsg
                    ? (lastMsg.text || (lastMsg.media?.filename ? `📎 ${lastMsg.media.filename}` : "Media message"))
                    : contact.lastMessage;

                  if (displayPreview && typeof displayPreview === "string" && displayPreview.startsWith("{") && displayPreview.includes('"text"')) {
                    try {
                      const parsed = JSON.parse(displayPreview);
                      displayPreview = parsed.text || (parsed.media?.filename ? `📎 ${parsed.media.filename}` : "Template message");
                    } catch { }
                  }

                  return (
                    <div
                      key={`${contact.id || "c"}-${idx}`}
                      onClick={() => handleSelectContact(contact.id, contact.phone)}
                      className={cn(
                        "h-[72px] px-3.5 flex items-center gap-3 cursor-pointer transition-colors relative group",
                        isSelected ? "bg-[#f0f2f5]" : "hover:bg-[#f5f6f6]"
                      )}
                    >
                      {/* Avatar with 24h WhatsApp Session Window Badge */}
                      <div className="relative shrink-0">
                        <div
                          className={cn(
                            "h-12 w-12 rounded-full shrink-0 flex items-center justify-center font-bold text-sm shadow-xs",
                            getAvatarBg(contact.name)
                          )}
                        >
                          {initials}
                        </div>
                        <WhatsAppWindowBadge contact={contact} thread={thread} size="md" />
                      </div>

                      {/* Content Area */}
                      <div className="flex-1 min-w-0 pr-1">
                        {/* Top line: Name and Time */}
                        <div className="flex items-center justify-between gap-1 mb-0.5">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-[16px] text-[#111b21] font-normal truncate">
                              {contact.name}
                            </span>
                            {(starredContacts.has(contact.id) || starredContacts.has(contact.phone.replace(/\D/g, "").slice(-10))) && (
                              <Star className="h-3.5 w-3.5 fill-[#eab308] text-[#eab308] shrink-0" />
                            )}
                            {(mutedContacts.has(contact.id) || mutedContacts.has(contact.phone.replace(/\D/g, "").slice(-10))) && (
                              <VolumeX className="h-3.5 w-3.5 text-[#8696a0] shrink-0" />
                            )}
                            <span className="text-[10px] text-[#008069] bg-[#00a884]/10 px-1.5 py-0.2 rounded font-medium shrink-0">
                              {contact.category}
                            </span>
                          </div>
                          <span
                            className={cn(
                              "text-[12px] shrink-0 font-normal",
                              contact.unreadCount > 0 ? "text-[#00a884] font-medium" : "text-[#667781]"
                            )}
                          >
                            {lastMsg?.time || contact.timestamp}
                          </span>
                        </div>

                        {/* Bottom line: Last message preview & unread badge */}
                        <div className="flex items-center justify-between gap-1">
                          <p className="text-[13.5px] text-[#667781] truncate font-normal flex items-center gap-1">
                            {isOutgoing && <WhatsAppTick status={lastMsg?.status || "sent"} errorMessage={lastMsg?.errorMessage} />}
                            <span className="truncate">{displayPreview}</span>
                          </p>

                          {contact.unreadCount > 0 && (
                            <span className="h-5 min-w-[20px] px-1.5 rounded-full bg-[#25d366] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                              {contact.unreadCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* ========================================================
              MIDDLE PANE: Active WhatsApp Chat Window (#efeae2)
          ======================================================== */}
          {!selectedContact || !selectedContactId || contacts.length === 0 ? (
            <div className="flex-1 hidden md:flex bg-[#f0f2f5] flex-col items-center justify-center p-8 text-center border-b-[6px] border-[#00a884]">
              <div className="h-20 w-20 rounded-full bg-[#ffffff] text-[#00a884] flex items-center justify-center shadow-md mb-4 ring-8 ring-[#00a884]/10">
                <MessageSquare className="h-10 w-10 fill-current" />
              </div>
              <h2 className="text-[26px] font-light text-[#41525d]">WhatsApp Web CRM</h2>
              <p className="text-[14px] text-[#8696a0] max-w-[420px] mt-2 leading-relaxed">
                Send and receive WhatsApp messages with leads and students directly synced with Meta WhatsApp Business API.
              </p>
              <div className="mt-4 px-4 py-2 bg-white/80 border border-[#d1d7db]/70 rounded-xl text-[12.5px] font-semibold text-[#54656f] shadow-2xs">
                Select a chat from the contacts list to start messaging
              </div>
              <div className="mt-8 flex items-center gap-2 text-[12.5px] text-[#8696a0]">
                <Lock className="h-3.5 w-3.5 text-[#8696a0]" /> End-to-end encrypted
              </div>
            </div>
          ) : (
            <div className={cn(
              "flex-1 flex flex-col bg-[#efeae2] relative overflow-hidden min-w-0 h-full",
              selectedContact && selectedContactId ? "flex w-full" : "hidden md:flex"
            )}>

              {/* 1. Chat Header Bar (#f0f2f5) */}
              <div className="h-[60px] bg-[#f0f2f5] px-3 sm:px-4 flex items-center justify-between border-b border-[#e9edef] shrink-0 z-10">
                {/* Contact info toggle trigger & Mobile Back Button */}
                <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedContactId("");
                      setShowContactInfo(false);
                    }}
                    className="md:hidden p-1.5 -ml-1 text-[#54656f] hover:text-[#111b21] hover:bg-black/5 rounded-full transition-colors cursor-pointer shrink-0"
                    title="Back to contacts list"
                  >
                    <ArrowLeft className="h-5 w-5" />
                  </button>
                  <div
                    onClick={() => setShowContactInfo(!showContactInfo)}
                    className="flex items-center gap-2 sm:gap-3 cursor-pointer hover:opacity-90 transition-opacity min-w-0"
                  >
                  <div className="relative shrink-0">
                    <div
                      className={cn(
                        "h-10 w-10 rounded-full flex items-center justify-center font-bold text-sm shadow-xs shrink-0",
                        getAvatarBg(selectedContact.name)
                      )}
                    >
                      {selectedContact.name
                        .split(" ")
                        .map((n) => n[0])
                        .join("")
                        .toUpperCase()
                        .slice(0, 2)}
                    </div>
                    <WhatsAppWindowBadge contact={selectedContact} thread={activeMessages} size="sm" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-[16px] font-medium text-[#111b21] truncate leading-tight">
                      {selectedContact.name}
                    </h3>
                    <p className="text-[12.5px] text-[#667781] leading-tight truncate">
                      online • {selectedContact.course} ({selectedContact.phone})
                    </p>
                  </div>
                </div>
                </div>

                {/* Right Action Icons */}
                <div className="flex items-center gap-1.5 text-[#54656f]">
                  {(() => {
                    const winInfo = get24HourWindowInfo(selectedContact, activeMessages);
                    const totalMins = Math.floor(Math.max(0, winInfo.remainingMs) / 60000);
                    const hrs = String(Math.floor(totalMins / 60)).padStart(2, "0");
                    const mins = String(totalMins % 60).padStart(2, "0");
                    return (
                      <div
                        title={winInfo.tooltip}
                        className="flex items-center gap-1 px-2 py-1 rounded-full bg-white/80 border border-[#e9edef] text-[12px] font-medium text-[#54656f] tabular-nums select-none"
                      >
                        <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="12" cy="13" r="8" />
                          <path d="M12 9v4l2 2" />
                          <path d="M5 3 2 6" />
                          <path d="m22 6-3-3" />
                          <path d="M10 2h4" />
                        </svg>
                        <span>{hrs}:{mins}</span>
                      </div>
                    );
                  })()}

                  <button
                    type="button"
                    title="Search in chat"
                    onClick={() => setShowInChatSearch(!showInChatSearch)}
                    className={cn(
                      "p-2 rounded-full transition-colors cursor-pointer",
                      showInChatSearch ? "bg-[#00a884]/15 text-[#008069]" : "hover:bg-[#00000010]"
                    )}
                  >
                    <Search className="h-5 w-5" />
                  </button>

                  {/* 3-Dots More Options Menu */}
                  <div className="relative" ref={moreMenuRef}>
                    <button
                      type="button"
                      title="More options"
                      onClick={() => setShowMoreMenu(!showMoreMenu)}
                      className={cn(
                        "p-2 rounded-full transition-colors cursor-pointer",
                        showMoreMenu ? "bg-[#d1d7db] text-[#111b21]" : "hover:bg-[#00000010]"
                      )}
                    >
                      <MoreVertical className="h-5 w-5" />
                    </button>

                    {showMoreMenu && (
                      <div className="absolute right-0 top-11 w-60 bg-white rounded-xl shadow-2xl border border-[#e9edef] py-1 z-50 animate-in fade-in zoom-in-95 duration-100 divide-y divide-[#f0f2f5] select-none text-[13.5px]">
                        {/* 1. Contact & Business */}
                        <div className="py-1">
                          {(canManageContacts || hasActionPermission(user, "leads.edit")) && (
                            <button
                              type="button"
                              onClick={handleOpenEditContact}
                              className="w-full px-4 py-2 flex items-center gap-3 text-left hover:bg-[#f5f6f6] transition-colors text-[#111b21] cursor-pointer"
                            >
                              <UserPlus className="h-4 w-4 text-[#54656f]" />
                              <span>Add / Edit contact</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setShowMoreMenu(false);
                              setShowContactInfo(true);
                            }}
                            className="w-full px-4 py-2 flex items-center gap-3 text-left hover:bg-[#f5f6f6] transition-colors text-[#111b21] cursor-pointer"
                          >
                            <Info className="h-4 w-4 text-[#54656f]" />
                            <span>Contact info</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setShowMoreMenu(false);
                              setShowBusinessDetailsModal(true);
                            }}
                            className="w-full px-4 py-2 flex items-center gap-3 text-left hover:bg-[#f5f6f6] transition-colors text-[#111b21] cursor-pointer"
                          >
                            <Building2 className="h-4 w-4 text-[#54656f]" />
                            <span>Business details</span>
                          </button>
                        </div>

                        {/* 2. Search & Preferences */}
                        <div className="py-1">
                          <button
                            type="button"
                            onClick={() => {
                              setShowMoreMenu(false);
                              setShowInChatSearch(true);
                            }}
                            className="w-full px-4 py-2 flex items-center gap-3 text-left hover:bg-[#f5f6f6] transition-colors text-[#111b21] cursor-pointer"
                          >
                            <Search className="h-4 w-4 text-[#54656f]" />
                            <span>Search messages</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleMute(selectedContact.id, selectedContact.phone)}
                            className="w-full px-4 py-2 flex items-center gap-3 text-left hover:bg-[#f5f6f6] transition-colors text-[#111b21] cursor-pointer"
                          >
                            <VolumeX className="h-4 w-4 text-[#54656f]" />
                            <span>
                              {mutedContacts.has(selectedContact.id) || mutedContacts.has(selectedContact.phone.replace(/\D/g, "").slice(-10))
                                ? "Unmute notifications"
                                : "Mute notifications"}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleStar(selectedContact.id, selectedContact.phone)}
                            className="w-full px-4 py-2 flex items-center gap-3 text-left hover:bg-[#f5f6f6] transition-colors text-[#111b21] cursor-pointer"
                          >
                            <Star className={cn("h-4 w-4", (starredContacts.has(selectedContact.id) || starredContacts.has(selectedContact.phone.replace(/\D/g, "").slice(-10))) ? "fill-[#eab308] text-[#eab308]" : "text-[#54656f]")} />
                            <span>
                              {(starredContacts.has(selectedContact.id) || starredContacts.has(selectedContact.phone.replace(/\D/g, "").slice(-10)))
                                ? "Remove from Favorites"
                                : "Add to Favorites"}
                            </span>
                          </button>
                        </div>

                        {/* 3. Export & Close */}
                        <div className="py-1">
                          {canExportChat && (
                            <button
                              type="button"
                              onClick={handleExportChat}
                              className="w-full px-4 py-2 flex items-center gap-3 text-left hover:bg-[#f5f6f6] transition-colors text-[#111b21] cursor-pointer"
                            >
                              <FileDown className="h-4 w-4 text-[#54656f]" />
                              <span>Export chat (.txt)</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={handleCloseChat}
                            className="w-full px-4 py-2 flex items-center gap-3 text-left hover:bg-[#f5f6f6] transition-colors text-[#111b21] cursor-pointer"
                          >
                            <XCircle className="h-4 w-4 text-[#54656f]" />
                            <span>Close chat</span>
                          </button>
                        </div>

                        {/* 4. Moderation & Cleanup */}
                        <div className="py-1">
                          <button
                            type="button"
                            onClick={handleReportSpam}
                            className="w-full px-4 py-2 flex items-center gap-3 text-left hover:bg-[#fef2f2] transition-colors text-[#ea4335] cursor-pointer"
                          >
                            <Flag className="h-4 w-4" />
                            <span>Report spam</span>
                          </button>
                          <button
                            type="button"
                            onClick={handleBlockContact}
                            className="w-full px-4 py-2 flex items-center gap-3 text-left hover:bg-[#fef2f2] transition-colors text-[#ea4335] cursor-pointer"
                          >
                            <Ban className="h-4 w-4" />
                            <span>Block contact</span>
                          </button>
                          {canDeleteChat && (
                            <>
                              <button
                                type="button"
                                onClick={handleClearChat}
                                className="w-full px-4 py-2 flex items-center gap-3 text-left hover:bg-[#fef2f2] transition-colors text-[#ea4335] cursor-pointer"
                              >
                                <Eraser className="h-4 w-4" />
                                <span>Clear chat</span>
                              </button>
                              <button
                                type="button"
                                onClick={handleDeleteChat}
                                className="w-full px-4 py-2 flex items-center gap-3 text-left hover:bg-[#fef2f2] transition-colors text-[#ea4335] cursor-pointer"
                              >
                                <Trash2 className="h-4 w-4" />
                                <span>Delete chat</span>
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* In-Chat Message Search Bar */}
              {showInChatSearch && (
                <div className="bg-[#f0f2f5] px-4 py-2 border-b border-[#e9edef] flex items-center gap-2 animate-in slide-in-from-top-2 duration-150 shrink-0">
                  <Search className="h-4 w-4 text-[#54656f]" />
                  <input
                    type="text"
                    autoFocus
                    placeholder="Search in this conversation..."
                    value={chatSearchQuery}
                    onChange={(e) => setChatSearchQuery(e.target.value)}
                    className="flex-1 bg-white rounded-md px-3 py-1.5 text-[13px] text-[#111b21] placeholder-[#8696a0] focus:outline-none border border-[#d1d7db]"
                  />
                  {chatSearchQuery && (
                    <span className="text-[11px] text-[#667781] px-1.5 font-medium whitespace-nowrap">
                      {displayMessages.length} match{displayMessages.length !== 1 ? "es" : ""}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setShowInChatSearch(false);
                      setChatSearchQuery("");
                    }}
                    className="p-1 rounded-full text-[#54656f] hover:text-[#111b21] hover:bg-[#00000010] cursor-pointer"
                    title="Close search"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}

              {/* 2. Chat Feed Area (Authentic Doodle Background with Floating Scroll Down Button) */}
              <div className="relative flex-1 min-h-0 flex flex-col">
                <div
                  ref={chatScrollRef}
                  onScroll={handleChatScroll}
                  className="flex-1 overflow-y-auto px-6 py-4 space-y-3 scrollbar-thin"
                  style={{
                    backgroundColor: "#efeae2",
                    backgroundImage: `url("${WHATSAPP_WALLPAPER_URL}")`,
                    backgroundRepeat: "repeat",
                    backgroundSize: "420px",
                    backgroundPosition: "center",
                  }}
                >
                  {/* WhatsApp End-to-End Encryption Notice */}
                  <div className="flex justify-center my-2">
                    <div className="bg-[#ffeecd] border border-[#f5e2b8] text-[#54656f] text-[12px] px-3.5 py-1.5 rounded-lg max-w-md text-center shadow-xs flex items-center justify-center gap-2 leading-snug">
                      <Lock className="h-3.5 w-3.5 text-[#54656f] shrink-0" />
                      <span>
                        Messages and calls are end-to-end encrypted. No one outside of this chat can read or listen to them.
                      </span>
                    </div>
                  </div>

                  {/* Messages Stream */}
                  {displayMessages.length === 0 ? (
                    activeMessages.length > 0 ? (
                      <div className="py-12 flex flex-col items-center justify-center text-center text-[#667781] space-y-2">
                        <Search className="h-8 w-8 text-[#8696a0]" />
                        <p className="text-[14px]">No messages found matching &quot;{chatSearchQuery}&quot;</p>
                        <button
                          type="button"
                          onClick={() => setChatSearchQuery("")}
                          className="text-[12px] text-[#008069] font-semibold hover:underline cursor-pointer"
                        >
                          Clear search
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center my-8 text-center px-4 select-none">
                        <div className="bg-[#ffffff] border border-[#e9edef] text-[#54656f] px-4 py-2.5 rounded-xl text-xs shadow-2xs max-w-md mb-3">
                          🔒 Messages and calls are end-to-end encrypted. No prior messages found in this chat.
                        </div>
                        <p className="text-xs text-[#667781]">
                          Select an approved template below or type a message to start communicating with <span className="font-semibold text-[#111b21]">{selectedContact.name}</span>.
                        </p>
                      </div>
                    )
                  ) : (
                    displayMessages.map((msg, index) => {
                      const isUser = msg.sender === "user";
                      const dateKey = getMessageDateKey(msg);
                      const prevDateKey = index > 0 ? getMessageDateKey(displayMessages[index - 1]) : null;
                      const showDateDivider = index === 0 || dateKey !== prevDateKey;
                      const dateLabel = formatWhatsAppChatDate(msg.rawTimestamp || msg.timestamp);

                      return (
                        <React.Fragment key={msg.id}>
                          {showDateDivider && (
                            <div className="flex justify-center my-3 select-none">
                              <span className="bg-white shadow-[0_1px_0.5px_rgba(11,20,26,.13)] px-3 py-1 rounded-lg text-[12px] font-medium text-[#54656f] uppercase tracking-wide">
                                {dateLabel}
                              </span>
                            </div>
                          )}
                          <div className={cn("flex", isUser ? "justify-end" : "justify-start")}>
                            <div
                              className={cn(
                                "rounded-lg shadow-[0_1px_0.5px_rgba(11,20,26,.13)] max-w-[88%] sm:max-w-[70%] p-2 px-3 relative text-[14.2px] leading-relaxed",
                                isUser
                                  ? "bg-[#d9fdd3] text-[#111b21] rounded-tr-none"
                                  : "bg-white text-[#111b21] rounded-tl-none"
                              )}
                            >
                              {/* Bubble Tails */}
                              {isUser ? (
                                <svg
                                  viewBox="0 0 8 13"
                                  height="13"
                                  width="8"
                                  className="absolute top-0 -right-2 text-[#d9fdd3] fill-current pointer-events-none"
                                >
                                  <path opacity="0.13" d="M5.188 1H0v11.193l6.467-8.625C7.526 2.156 6.958 1 5.188 1z" />
                                  <path fill="currentColor" d="M5.188 0H0v11.193l6.467-8.625C7.526 1.156 6.958 0 5.188 0z" />
                                </svg>
                              ) : (
                                <svg
                                  viewBox="0 0 8 13"
                                  height="13"
                                  width="8"
                                  className="absolute top-0 -left-2 text-white fill-current scale-x-[-1] pointer-events-none"
                                >
                                  <path opacity="0.13" d="M5.188 1H0v11.193l6.467-8.625C7.526 2.156 6.958 1 5.188 1z" />
                                  <path fill="currentColor" d="M5.188 0H0v11.193l6.467-8.625C7.526 1.156 6.958 0 5.188 0z" />
                                </svg>
                              )}

                              {/* Replier User Header */}
                              {isUser && (
                                <div className="flex items-center gap-1.5 mb-1 font-semibold text-[13px] text-[#008069] select-none">
                                  <svg viewBox="0 0 448 512" className="w-3.5 h-3.5 fill-[#008069] shrink-0 inline-block" aria-hidden="true">
                                    <path d="M224 256c70.7 0 128-57.3 128-128S294.7 0 224 0 96 57.3 96 128s57.3 128 128 128zm95.8 32.6L272 480l-32-136 32-56h-96l32 56-32 136-47.8-191.4C56.9 292 0 350.3 0 422.4V464c0 26.5 21.5 48 48 48h352c26.5 0 48-21.5 48-48v-41.6c0-72.1-56.9-130.4-128.2-133.8z" />
                                  </svg>
                                  <span className="truncate max-w-[200px]">
                                    {msg.senderName || selectedContact?.assignedTo || currentUserName || "Hari"}
                                  </span>
                                </div>
                              )}

                              {/* Media Header: Image */}
                              {msg.media && msg.media.type === "IMAGE" && msg.media.url && (
                                <div className="mb-2 rounded-lg overflow-hidden border border-[#00000010] shadow-xs bg-black/5 group relative">
                                  <img
                                    src={
                                      msg.media.url.startsWith("/uploads/")
                                        ? `${(process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1").replace(/\/api\/v1\/?$/, "")}${msg.media.url}`
                                        : msg.media.url
                                    }
                                    alt={msg.media.filename || "Attached Image"}
                                    className="w-full max-h-[320px] object-cover block cursor-pointer hover:opacity-95 transition-opacity"
                                    title="Click to open image preview"
                                    onClick={(e) =>
                                      openImagePreview(
                                        msg,
                                        (e.currentTarget as HTMLImageElement).src
                                      )
                                    }
                                    onError={(e) => {
                                      const target = e.currentTarget;
                                      if (target.src.includes("/uploads/") && !target.src.includes(`${(process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1").replace(/\/api\/v1\/?$/, "")}`)) {
                                        target.src = `${(process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1").replace(/\/api\/v1\/?$/, "")}` + target.src.substring(target.src.indexOf("/uploads/"));
                                      }
                                    }}
                                  />
                                  <div
                                    onClick={(e) => {
                                      const img = e.currentTarget.parentElement?.querySelector(
                                        "img"
                                      ) as HTMLImageElement;
                                      openImagePreview(msg, img?.src);
                                    }}
                                    className="absolute inset-0 bg-black/0 group-hover:bg-black/15 transition-all duration-200 cursor-pointer flex items-center justify-center opacity-0 group-hover:opacity-100 pointer-events-auto"
                                    title="Click to view full image in preview"
                                  >
                                    <span className="bg-black/70 text-white text-[11.5px] font-medium px-2.5 py-1 rounded-full backdrop-blur-xs flex items-center gap-1.5 shadow-md transform translate-y-1 group-hover:translate-y-0 transition-transform select-none">
                                      <Maximize2 className="h-3 w-3" /> Preview
                                    </span>
                                  </div>
                                </div>
                              )}

                              {/* Media Header: Video */}
                              {msg.media && msg.media.type === "VIDEO" && msg.media.url && (
                                <div className="mb-2 rounded-lg overflow-hidden border border-[#00000010] shadow-xs bg-black">
                                  <video src={msg.media.url} controls className="w-full max-h-[280px] object-cover" />
                                </div>
                              )}

                              {/* Media Header: Document (WhatsApp Web style card) */}
                              {msg.media && msg.media.type === "DOCUMENT" && (() => {
                                const ext = (msg.media.filename || "").split(".").pop()?.toUpperCase() || "DOC";
                                const isPdf = ext === "PDF";
                                const isWord = ["DOC", "DOCX"].includes(ext);
                                const isExcel = ["XLS", "XLSX", "CSV"].includes(ext);
                                const isImgDoc = ["PNG", "JPG", "JPEG", "WEBP", "GIF"].includes(ext);
                                const iconBg = isPdf ? "bg-[#ea4335]" : isWord ? "bg-[#2b579a]" : isExcel ? "bg-[#217346]" : isImgDoc ? "bg-[#00a884]" : "bg-[#7f66ff]";

                                return (
                                  <div
                                    onClick={() => {
                                      if (msg.media?.url) {
                                        if (isImgDoc) {
                                          openImagePreview(msg, msg.media.url);
                                        } else {
                                          window.open(msg.media.url, "_blank");
                                        }
                                      }
                                    }}
                                    className={cn(
                                      "mb-2 bg-[#0000000a] p-2.5 rounded-lg flex items-center gap-3 border border-[#0000000d] transition-colors",
                                      msg.media.url && "cursor-pointer hover:bg-[#00000012]"
                                    )}
                                  >
                                    <div className={cn("h-10 w-10 rounded-lg text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs", iconBg)}>
                                      <FileText className="h-5 w-5" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <p className="font-semibold text-[#111b21] text-[13.5px] truncate">
                                        {msg.media.filename || "Document.pdf"}
                                      </p>
                                      <p className="text-[11px] text-[#667781]">
                                        Document Attachment • {ext}
                                      </p>
                                    </div>
                                    {msg.media.url && (
                                      <a
                                        href={msg.media.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        onClick={(e) => e.stopPropagation()}
                                        className="p-2 rounded-full border border-[#00000020] text-[#54656f] hover:bg-white hover:text-[#111b21] transition-colors shrink-0"
                                        title={`Download ${msg.media.filename || "Document"}`}
                                      >
                                        <Download className="h-4 w-4" />
                                      </a>
                                    )}
                                  </div>
                                );
                              })()}

                              {/* Media Header: Audio */}
                              {msg.media && msg.media.type === "AUDIO" && (
                                <div className="mb-2 flex items-center gap-3 bg-[#0000000a] p-2 rounded-lg border border-[#0000000d]">
                                  <button
                                    type="button"
                                    onClick={() => toast.info("Playing audio clip...")}
                                    className="h-9 w-9 rounded-full bg-[#00a884] text-white flex items-center justify-center shrink-0 shadow-xs"
                                  >
                                    <Play className="h-4 w-4 fill-current ml-0.5" />
                                  </button>
                                  <div className="flex-1">
                                    <p className="text-[11px] font-semibold text-[#111b21]">
                                      {msg.media.filename || "Voice message"}
                                    </p>
                                    {msg.media.url && <audio controls src={msg.media.url} className="w-full h-6 mt-1" />}
                                  </div>
                                </div>
                              )}

                              {/* Text Content */}
                              {msg.text && (
                                <div className="whitespace-pre-line leading-relaxed font-normal text-[#111b21] break-words">
                                  {msg.text}
                                </div>
                              )}

                              {/* Timestamp and Checkmarks (rendered before buttons so buttons sit flush at bottom) */}
                              <div className={cn("flex items-center justify-end gap-1 text-[11px] text-[#667781] select-none", msg.buttons && msg.buttons.length > 0 ? "mt-1.5 mb-1.5" : "mt-1")}>
                                <span>{msg.time}</span>
                                {isUser && <WhatsAppTick status={msg.status} errorMessage={msg.errorMessage} />}
                              </div>

                              {/* Failure banner with exact Meta reason & Web button */}
                              {isUser && msg.status === "failed" && (
                                <div className="mt-1 pt-1.5 border-t border-rose-200/60 flex items-center justify-between gap-1.5 text-[11px] text-rose-600 font-medium">
                                  <span className="truncate flex items-center gap-1" title={msg.errorMessage}>
                                    <span className="h-1.5 w-1.5 rounded-full bg-rose-500 shrink-0 inline-block" />
                                    {msg.errorMessage || "Delivery failed by Meta"}
                                  </span>
                                  {selectedContact?.phone && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        openWhatsAppChat({
                                          phone: selectedContact.phone,
                                          name: selectedContact.name,
                                          message: msg.text,
                                        });
                                      }}
                                      className="shrink-0 text-emerald-600 hover:text-emerald-700 underline font-semibold flex items-center gap-0.5 cursor-pointer ml-1 text-[10.5px]"
                                      title="Open in WhatsApp Web to deliver directly"
                                    >
                                      <ExternalLink className="h-2.5 w-2.5" />
                                      Open Web
                                    </button>
                                  )}
                                </div>
                              )}

                              {/* WhatsApp Interactive Action Buttons (Stacked at absolute bottom of bubble) */}
                              {msg.buttons && msg.buttons.length > 0 && (
                                <div className="border-t border-[#00000012] -mx-3 -mb-2 divide-y divide-[#00000012] rounded-b-lg overflow-hidden bg-black/[0.02]">
                                  {msg.buttons.map((btn, bIdx) => (
                                    <div
                                      key={btn.id || bIdx}
                                      className="w-full py-2.5 px-3 hover:bg-[#00000006] active:bg-[#0000000c] text-[#00a884] font-medium text-[13.5px] flex items-center justify-center gap-2 transition-colors cursor-pointer select-none"
                                    >
                                      {btn.type === "PHONE_NUMBER" && <Phone className="h-3.5 w-3.5 text-[#00a884]" />}
                                      {btn.type === "URL" && <ExternalLink className="h-3.5 w-3.5 text-[#00a884]" />}
                                      {btn.type === "QUICK_REPLY" && <MessageSquare className="h-3.5 w-3.5 text-[#00a884]" />}
                                      <span>{btn.text}</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </React.Fragment>
                      );
                    })
                  )}
                  {/* Anchor to scroll directly to the last message */}
                  <div ref={messagesEndRef} className="h-0 w-0 pointer-events-none" />
                </div>

                {/* Floating Down Arrow Button */}
                {showScrollBottom && (
                  <button
                    type="button"
                    onClick={scrollToBottom}
                    className="absolute bottom-4 right-6 z-20 h-10 w-10 rounded-full bg-white shadow-lg border border-[#d1d7db] flex items-center justify-center text-[#54656f] hover:text-[#111b21] hover:bg-[#f5f6f6] transition-all transform hover:scale-105 active:scale-95 animate-in fade-in zoom-in-90 duration-150 cursor-pointer"
                    title="Go to bottom"
                  >
                    <ChevronDown className="h-5 w-5 stroke-[2.5]" />
                  </button>
                )}
              </div>

              {/* 3. WhatsApp Quick Templates Bar */}
              {(canSendTpl || canManageTpl) && (
                <div className="px-4 py-2 bg-[#f0f2f5]/95 border-t border-[#e9edef] flex items-center gap-2 overflow-x-auto scrollbar-none shrink-0">
                  <span className="text-[11.5px] font-medium text-[#54656f] flex items-center gap-1.5 whitespace-nowrap">
                    <Sparkles className="h-3.5 w-3.5 text-[#00a884]" /> Templates:
                  </span>
                  {existingTemplates.length === 0 ? (
                    <div className="flex items-center gap-2 text-[12px]">
                      <span className="text-[#8696a0]">No templates loaded.</span>
                      {canManageTpl && (
                        <button
                          type="button"
                          onClick={() => setActiveTab("templates")}
                          className="text-[#008069] font-semibold hover:underline cursor-pointer"
                        >
                          + Create Template
                        </button>
                      )}
                    </div>
                  ) : canSendTpl ? (
                    existingTemplates.map((tpl) => (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => handleSendTemplateObj(tpl)}
                        className="px-3 py-1 rounded-full bg-white hover:bg-[#d9fdd3] text-[#111b21] hover:text-[#008069] text-[12px] font-medium border border-[#d1d7db] shadow-2xs transition-colors whitespace-nowrap cursor-pointer flex items-center gap-1"
                      >
                        📄 {tpl.name}
                      </button>
                    ))
                  ) : (
                    <span className="text-[11.5px] text-[#8696a0]">Template sending disabled for this role.</span>
                  )}
                </div>
              )}

              {/* 4. WhatsApp Bottom Input Bar (#f0f2f5) */}
              {canSendMsg ? (
                <div className="h-[62px] bg-[#f0f2f5] px-2 sm:px-4 py-2 flex items-center gap-1.5 sm:gap-2.5 border-t border-[#e9edef] shrink-0 relative">
                  {/* Emoji Button */}
                  <div className="relative">
                    <button
                      type="button"
                      title="Emoji"
                      onClick={() => setShowEmojiPicker((prev) => !prev)}
                      className="p-2 rounded-full text-[#54656f] hover:text-[#111b21] transition-colors cursor-pointer"
                    >
                      <Smile className="h-6 w-6" />
                    </button>

                    {showEmojiPicker && (
                      <div className="absolute bottom-12 left-0 z-50 bg-white border border-slate-200 shadow-xl rounded-2xl p-3 w-72 grid grid-cols-5 gap-2 animate-in fade-in zoom-in-95">
                        {QUICK_EMOJIS.map((emoji) => (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => {
                              setMessageInput((prev: string) => prev + emoji);
                              setShowEmojiPicker(false);
                            }}
                            className="text-2xl hover:bg-slate-100 p-2 rounded-xl transition-transform hover:scale-125 cursor-pointer text-center"
                          >
                            {emoji}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Attachment (+) Button */}
                  <div className="relative">
                    <button
                      type="button"
                      title="Attach"
                      onClick={() => setShowAttachMenu(!showAttachMenu)}
                      className={cn(
                        "p-2 rounded-full transition-colors",
                        showAttachMenu ? "bg-[#d1d7db] text-[#111b21]" : "text-[#54656f] hover:text-[#111b21]"
                      )}
                    >
                      <Plus className={cn("h-6 w-6 transition-transform", showAttachMenu && "rotate-45")} />
                    </button>

                    {/* Attachment Popup Menu */}
                    {showAttachMenu && (
                      <div className="absolute bottom-12 left-0 w-48 bg-white rounded-xl shadow-xl border border-[#d1d7db] p-1.5 space-y-1 z-30 animate-in fade-in zoom-in-95 duration-150">
                        <button
                          type="button"
                          onClick={() => {
                            setShowAttachMenu(false);
                            docInputRef.current?.click();
                          }}
                          className="w-full flex items-center gap-3 px-3 py-2 text-[13px] text-[#111b21] hover:bg-[#f5f6f6] rounded-lg transition-colors text-left cursor-pointer"
                        >
                          <FileText className="h-4 w-4 text-[#7f66ff]" /> Document
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShowAttachMenu(false);
                            mediaInputRef.current?.click();
                          }}
                          className="w-full flex items-center gap-3 px-3 py-2 text-[13px] text-[#111b21] hover:bg-[#f5f6f6] rounded-lg transition-colors text-left cursor-pointer"
                        >
                          <ImageIcon className="h-4 w-4 text-[#007bfc]" /> Photos & Videos
                        </button>
                        {canSendTpl && (
                          <button
                            type="button"
                            onClick={() => {
                              setShowAttachMenu(false);
                              setActiveTab("templates");
                            }}
                            className="w-full flex items-center gap-3 px-3 py-2 text-[13px] text-[#111b21] hover:bg-[#f5f6f6] rounded-lg transition-colors text-left cursor-pointer"
                          >
                            <Sparkles className="h-4 w-4 text-[#00a884]" /> Send Template
                          </button>
                        )}
                      </div>
                    )}

                    {/* Hidden File Pickers */}
                    <input
                      type="file"
                      ref={docInputRef}
                      className="hidden"
                      accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/plain"
                      onChange={handleDocumentSelected}
                    />
                    <input
                      type="file"
                      ref={mediaInputRef}
                      className="hidden"
                      accept="image/*,video/*"
                      onChange={handleMediaSelected}
                    />
                  </div>

                  {/* Text Input Field */}
                  <input
                    type="text"
                    placeholder="Type a message"
                    value={messageInput}
                    onChange={(e) => setMessageInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
                    className="flex-1 min-w-0 bg-white rounded-lg px-3 sm:px-4 py-2 sm:py-2.5 text-sm sm:text-[15px] text-[#111b21] placeholder-[#8696a0] focus:outline-none shadow-2xs border border-transparent focus:border-[#00a884]/40 transition-colors"
                  />

                  {/* Right Action: Mic if empty, Green Send Button if typing */}
                  {messageInput.trim() ? (
                    <button
                      type="button"
                      onClick={handleSendMessage}
                      className="h-10 w-10 rounded-full bg-[#00a884] hover:bg-[#008f72] text-white flex items-center justify-center transition-transform hover:scale-105 active:scale-95 shadow-xs cursor-pointer shrink-0"
                      title="Send message"
                    >
                      <Send className="h-5 w-5 ml-0.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      title="Voice message"
                      onClick={() => toast.info("Voice message recording...")}
                      className="p-2 rounded-full text-[#54656f] hover:text-[#111b21] transition-colors"
                    >
                      <Mic className="h-6 w-6" />
                    </button>
                  )}
                </div>
              ) : (
                <div className="h-[52px] bg-[#f0f2f5] px-4 flex items-center justify-center gap-2 border-t border-[#e9edef] text-xs font-medium text-[#667781] shrink-0">
                  <Lock className="h-3.5 w-3.5" />
                  <span>Read-only chat view — messaging requires whatsapp.send_message permission.</span>
                </div>
              )}

              {/* 5. WhatsApp Web Media / Document Preview Overlay */}
              {pendingAttachment && (
                <div className="absolute inset-0 bg-[#efeae2] z-40 flex flex-col animate-in fade-in zoom-in-95 duration-150">
                  {/* Header */}
                  <div className="h-[60px] bg-[#008069] text-white px-5 flex items-center justify-between shrink-0 shadow-sm">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          if (pendingAttachment.previewUrl) URL.revokeObjectURL(pendingAttachment.previewUrl);
                          setPendingAttachment(null);
                        }}
                        className="p-1.5 rounded-full hover:bg-white/20 transition-colors cursor-pointer"
                        title="Discard attachment"
                      >
                        <X className="h-5 w-5" />
                      </button>
                      <div>
                        <p className="font-semibold text-[15px] leading-tight">
                          {pendingAttachment.type === "DOCUMENT"
                            ? "Send Document"
                            : pendingAttachment.type === "VIDEO"
                              ? "Send Video"
                              : "Send Photo"}
                        </p>
                        <p className="text-[12px] text-white/80 leading-tight">
                          To: {selectedContact.name} ({selectedContact.phone})
                        </p>
                      </div>
                    </div>
                    <div className="text-[12px] bg-white/20 px-2.5 py-1 rounded-full font-medium">
                      {pendingAttachment.size}
                    </div>
                  </div>

                  {/* Central Preview Area */}
                  <div
                    className="flex-1 flex flex-col items-center justify-center p-6 overflow-hidden relative"
                    style={{
                      backgroundColor: "#efeae2",
                      backgroundImage: `url("${WHATSAPP_WALLPAPER_URL}")`,
                      backgroundRepeat: "repeat",
                      backgroundSize: "420px",
                      backgroundPosition: "center",
                    }}
                  >
                    {pendingAttachment.type === "IMAGE" && pendingAttachment.previewUrl && (
                      <div className="max-w-[90%] max-h-[80%] rounded-xl overflow-hidden shadow-2xl border border-black/10 bg-black/5 flex items-center justify-center animate-in zoom-in-95 duration-200">
                        <img
                          src={pendingAttachment.previewUrl}
                          alt={pendingAttachment.filename}
                          className="max-h-[50vh] max-w-full object-contain rounded-xl"
                        />
                      </div>
                    )}

                    {pendingAttachment.type === "VIDEO" && pendingAttachment.previewUrl && (
                      <div className="max-w-[90%] max-h-[80%] rounded-xl overflow-hidden shadow-2xl border border-black/10 bg-black flex items-center justify-center animate-in zoom-in-95 duration-200">
                        <video
                          src={pendingAttachment.previewUrl}
                          controls
                          autoPlay
                          className="max-h-[50vh] max-w-full object-contain rounded-xl"
                        />
                      </div>
                    )}

                    {pendingAttachment.type === "DOCUMENT" && (
                      <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full border border-[#d1d7db] flex flex-col items-center text-center animate-in zoom-in-95 duration-200">
                        <div className="h-20 w-20 rounded-2xl bg-gradient-to-br from-[#7f66ff] to-[#5b45e0] text-white flex items-center justify-center shadow-lg mb-4">
                          <FileText className="h-10 w-10" />
                        </div>
                        <h4 className="font-semibold text-[16px] text-[#111b21] break-all mb-1 max-w-full px-2">
                          {pendingAttachment.filename}
                        </h4>
                        <p className="text-[13px] text-[#667781] font-medium">
                          {pendingAttachment.size} • {pendingAttachment.filename.split(".").pop()?.toUpperCase() || "DOCUMENT"}
                        </p>
                        <div className="mt-4 px-3 py-1.5 rounded-full bg-[#f0f2f5] text-[12px] text-[#54656f] font-medium border border-[#e9edef]">
                          Original file format preserved • Ready to send
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Bottom Caption Bar */}
                  <div className="bg-[#f0f2f5] px-4 py-3 border-t border-[#e9edef] flex items-center gap-3 shrink-0 shadow-xs relative">
                    <div className="relative">
                      <button
                        type="button"
                        title="Emoji"
                        onClick={() => setShowAttachEmojiPicker((prev) => !prev)}
                        className="p-2 rounded-full text-[#54656f] hover:text-[#111b21] transition-colors cursor-pointer"
                      >
                        <Smile className="h-6 w-6" />
                      </button>

                      {showAttachEmojiPicker && (
                        <div className="absolute bottom-12 left-0 z-50 bg-white border border-slate-200 shadow-xl rounded-2xl p-3 w-72 grid grid-cols-5 gap-2 animate-in fade-in zoom-in-95">
                          {QUICK_EMOJIS.map((emoji) => (
                            <button
                              key={emoji}
                              type="button"
                              onClick={() => {
                                setAttachmentCaption((prev) => prev + emoji);
                                setShowAttachEmojiPicker(false);
                              }}
                              className="text-2xl hover:bg-slate-100 p-2 rounded-xl transition-transform hover:scale-125 cursor-pointer text-center"
                            >
                              {emoji}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <input
                      type="text"
                      autoFocus
                      placeholder="Add a caption..."
                      value={attachmentCaption}
                      onChange={(e) => setAttachmentCaption(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          handleSendPendingAttachment();
                        } else if (e.key === "Escape") {
                          if (pendingAttachment.previewUrl) URL.revokeObjectURL(pendingAttachment.previewUrl);
                          setPendingAttachment(null);
                        }
                      }}
                      className="flex-1 bg-white rounded-lg px-4 py-2.5 text-[15px] text-[#111b21] placeholder-[#8696a0] focus:outline-none border border-transparent focus:border-[#00a884]/40 shadow-2xs transition-colors"
                    />

                    {canSendMsg && (
                      <button
                        type="button"
                        disabled={isSendingAttachment}
                        onClick={handleSendPendingAttachment}
                        className={cn(
                          "h-11 w-11 rounded-full bg-[#00a884] hover:bg-[#008f72] text-white flex items-center justify-center transition-transform hover:scale-105 active:scale-95 shadow-md cursor-pointer shrink-0",
                          isSendingAttachment && "opacity-70 cursor-not-allowed"
                        )}
                        title="Send"
                      >
                        {isSendingAttachment ? (
                          <Loader2 className="h-5 w-5 animate-spin" />
                        ) : (
                          <Send className="h-5 w-5 ml-0.5" />
                        )}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ========================================================
              RIGHT PANE: WhatsApp Web "Contact Info" Drawer
          ======================================================== */}
          {showContactInfo && selectedContact && (
            <div className="fixed inset-y-0 right-0 z-40 w-full sm:w-[340px] lg:static lg:w-[380px] shrink-0 border-l border-[#e9edef] flex flex-col bg-[#f0f2f5] shadow-2xl lg:shadow-none animate-in slide-in-from-right-4 duration-200">

              {/* Drawer Header (#f0f2f5) */}
              <div className="h-[60px] bg-[#f0f2f5] px-4 flex items-center gap-4 border-b border-[#e9edef] shrink-0">
                <button
                  type="button"
                  onClick={() => setShowContactInfo(false)}
                  className="p-1 rounded-full text-[#54656f] hover:text-[#111b21] hover:bg-[#00000010] transition-colors"
                  title="Close Contact Info"
                >
                  <X className="h-5 w-5" />
                </button>
                <h3 className="text-[16px] font-medium text-[#111b21]">Contact info</h3>
              </div>

              {/* Drawer Scrollable Body */}
              <div className="flex-1 overflow-y-auto p-3 space-y-3 scrollbar-thin">

                {/* 1. Large Profile Card */}
                <div className="bg-white rounded-xl p-6 flex flex-col items-center text-center shadow-2xs border border-[#e9edef]">
                  <div className="relative inline-block mx-auto">
                    <div
                      className={cn(
                        "h-24 w-24 rounded-full flex items-center justify-center font-bold text-2xl shadow-sm text-white",
                        getAvatarBg(selectedContact.name)
                      )}
                    >
                      {selectedContact.name
                        .split(" ")
                        .map((n) => n[0])
                        .join("")
                        .toUpperCase()
                        .slice(0, 2)}
                    </div>
                    <WhatsAppWindowBadge contact={selectedContact} thread={activeMessages} size="lg" />
                  </div>
                  <h4 className="text-[18px] font-semibold text-[#111b21] mt-3 leading-tight">
                    {selectedContact.name}
                  </h4>
                  <p className="text-[14px] text-[#667781] mt-1">{selectedContact.phone}</p>

                  <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5">
                    <span className="px-3 py-0.5 rounded-full text-[11px] font-bold bg-[#00a884]/10 text-[#008069] border border-[#00a884]/20">
                      {selectedContact.category} • {selectedContact.course}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#054640] text-[#25d366] border border-[#00a884]">
                      <Clock className="h-3 w-3" />
                      {get24HourWindowInfo(selectedContact, activeMessages).text} to chat
                    </span>
                  </div>
                </div>


                {/* 3. CRM Lead Details Accordion */}
                <div className="bg-white rounded-xl shadow-2xs border border-[#e9edef] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => toggleSection("leadDetails")}
                    className="w-full px-4 py-3 flex items-center justify-between text-[13px] font-semibold text-[#111b21] hover:bg-[#f5f6f6] transition-colors"
                  >
                    <span className="flex items-center gap-2">
                      <User className="h-4 w-4 text-[#00a884]" /> Lead CRM Details
                    </span>
                    {expandedSections.leadDetails ? (
                      <ChevronUp className="h-4 w-4 text-[#667781]" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-[#667781]" />
                    )}
                  </button>

                  {expandedSections.leadDetails && (
                    <div className="px-4 pb-3 pt-1 space-y-2.5 border-t border-[#f0f2f5] text-[12.5px]">
                      <div className="flex items-center justify-between">
                        <span className="text-[#667781]">Lead Status</span>
                        <span className="px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-[#00a884]/10 text-[#008069]">
                          {selectedContact.statusTag}
                        </span>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-[#667781]">Interested Course</span>
                        <span className="font-semibold text-[#111b21]">{selectedContact.course}</span>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-[#667781]">Assigned Counselor</span>
                        <span className="font-semibold text-[#111b21]">{selectedContact.assignedTo || "Priya"}</span>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-[#667781]">Branch</span>
                        <span className="font-semibold text-[#111b21]">{selectedContact.branch}</span>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-[#667781]">Tags</span>
                        <div className="flex items-center gap-1">
                          {(selectedContact.tags || ["Interested", selectedContact.course]).map((t, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 rounded text-[10px] font-medium bg-[#f0f2f5] text-[#111b21]"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-[#667781]">Last Interaction</span>
                        <span className="font-semibold text-[#111b21]">{selectedContact.timestamp}</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* 4. Notes & Follow-ups */}
                <div className="bg-white rounded-xl shadow-2xs border border-[#e9edef] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => toggleSection("recentNotes")}
                    className="w-full px-4 py-3 flex items-center justify-between text-[13px] font-semibold text-[#111b21] hover:bg-[#f5f6f6] transition-colors"
                  >
                    <span className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-[#00a884]" /> Recent Notes (1)
                    </span>
                    {expandedSections.recentNotes ? (
                      <ChevronUp className="h-4 w-4 text-[#667781]" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-[#667781]" />
                    )}
                  </button>

                  {expandedSections.recentNotes && (
                    <div className="px-4 pb-3 pt-1 border-t border-[#f0f2f5] text-[12.5px] space-y-1">
                      <p className="text-[#111b21]">Interested in admission. Requested fee structure and hostel info.</p>
                      <p className="text-[10px] text-[#8696a0]">Today, 10:00 AM • Counselor Note</p>
                    </div>
                  )}
                </div>

                {/* 5. Documents & Files */}
                <div className="bg-white rounded-xl shadow-2xs border border-[#e9edef] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => toggleSection("files")}
                    className="w-full px-4 py-3 flex items-center justify-between text-[13px] font-semibold text-[#111b21] hover:bg-[#f5f6f6] transition-colors"
                  >
                    <span className="flex items-center gap-2">
                      <File className="h-4 w-4 text-[#00a884]" /> Media & Documents (1)
                    </span>
                    {expandedSections.files ? (
                      <ChevronUp className="h-4 w-4 text-[#667781]" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-[#667781]" />
                    )}
                  </button>

                  {expandedSections.files && (
                    <div className="px-4 pb-3 pt-1 border-t border-[#f0f2f5] text-[12.5px]">
                      <div className="flex items-center justify-between p-2 bg-[#f0f2f5] rounded-lg">
                        <span className="font-semibold text-[#111b21] truncate max-w-[150px]">
                          {selectedContact.course} Brochure.pdf
                        </span>
                        <button
                          type="button"
                          onClick={() => toast.success("Downloading brochure...")}
                          className="text-[#008069] font-bold text-[11px] hover:underline"
                        >
                          Download
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* 6. Encryption Assurance Card */}
                <div className="bg-white rounded-xl p-3.5 shadow-2xs border border-[#e9edef] flex items-start gap-2.5 text-[#54656f]">
                  <Lock className="h-4 w-4 text-[#00a884] shrink-0 mt-0.5" />
                  <p className="text-[11.5px] leading-relaxed">
                    End-to-end encrypted with WhatsApp Business API. Your conversations are private and compliant.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Business Details Modal */}
      {showBusinessDetailsModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-150">
            <div className="bg-[#008069] text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Building2 className="h-5 w-5" />
                <h3 className="font-bold text-[16px]">WhatsApp Business Profile</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowBusinessDetailsModal(false)}
                className="p-1 rounded-full hover:bg-white/20 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-[13.5px]">
              <div className="flex items-center gap-3 p-3 bg-[#f0f2f5] rounded-xl border border-[#e9edef]">
                <div className="h-12 w-12 rounded-full bg-[#00a884] text-white flex items-center justify-center font-bold text-lg shrink-0 shadow-xs">
                  {businessName ? businessName.slice(0, 2).toUpperCase() : "VT"}
                </div>
                <div className="min-w-0">
                  <h4 className="font-bold text-[15px] text-[#111b21] truncate">
                    {businessName || "V-TECH Solutions"}
                  </h4>
                  <div className="flex items-center gap-1.5 text-[11px] text-[#008069] font-medium">
                    <ShieldCheck className="h-3.5 w-3.5 fill-current" />
                    Verified WhatsApp Business Account
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 text-slate-700 divide-y divide-slate-100">
                <div className="flex justify-between pt-2">
                  <span className="text-[#667781] font-medium">Branch</span>
                  <span className="font-semibold text-[#111b21]">{currentBranchName}</span>
                </div>
                <div className="flex justify-between pt-2">
                  <span className="text-[#667781] font-medium">Phone Number ID</span>
                  <span className="font-mono text-xs text-[#111b21] bg-slate-100 px-2 py-0.5 rounded">
                    {phoneNumber || "1226587657206887"}
                  </span>
                </div>
                <div className="flex justify-between pt-2">
                  <span className="text-[#667781] font-medium">API Integration</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#008069]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Meta Cloud API (Connected)
                  </span>
                </div>
                <div className="flex justify-between pt-2">
                  <span className="text-[#667781] font-medium">Account Quality</span>
                  <span className="font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full text-xs">
                    HIGH (Green)
                  </span>
                </div>
                <div className="flex justify-between pt-2">
                  <span className="text-[#667781] font-medium">Messaging Limit</span>
                  <span className="font-semibold text-[#111b21]">1k unique users / 24hrs</span>
                </div>
              </div>
            </div>

            <div className="bg-[#f0f2f5] px-5 py-3 border-t border-[#e9edef] flex justify-end">
              <button
                type="button"
                onClick={() => setShowBusinessDetailsModal(false)}
                className="px-4 py-2 rounded-xl bg-[#008069] hover:bg-[#00705b] text-white text-xs font-semibold shadow-xs cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Contact Modal */}
      {showEditContactModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-150">
            <div className="bg-[#008069] text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserPlus className="h-5 w-5" />
                <h3 className="font-bold text-[16px]">Add / Edit Contact</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowEditContactModal(false)}
                className="p-1 rounded-full hover:bg-white/20 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveContactEdit}>
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Student / Lead Name
                  </label>
                  <input
                    type="text"
                    required
                    value={contactEditForm.name}
                    onChange={(e) => setContactEditForm({ ...contactEditForm, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#00a884] focus:ring-2 focus:ring-[#00a884]/20 text-sm font-semibold shadow-2xs"
                    style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                    placeholder="Enter student full name"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    WhatsApp Mobile Number
                  </label>
                  <input
                    type="text"
                    required
                    value={contactEditForm.phone}
                    onChange={(e) => setContactEditForm({ ...contactEditForm, phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#00a884] focus:ring-2 focus:ring-[#00a884]/20 text-sm font-semibold shadow-2xs"
                    style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                    placeholder="e.g. 919876543210"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Interested Course
                    </label>
                    <select
                      value={contactEditForm.course}
                      onChange={(e) => setContactEditForm({ ...contactEditForm, course: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-[#00a884] focus:ring-2 focus:ring-[#00a884]/20 text-sm font-semibold shadow-2xs"
                      style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                    >
                      <option value="BCA">BCA</option>
                      <option value="B.Tech CS">B.Tech CS</option>
                      <option value="MBA">MBA</option>
                      <option value="MCA">MCA</option>
                      <option value="B.Com">B.Com</option>
                      <option value="Data Science">Data Science</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Lead Status
                    </label>
                    <select
                      value={contactEditForm.status}
                      onChange={(e) => setContactEditForm({ ...contactEditForm, status: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-[#00a884] focus:ring-2 focus:ring-[#00a884]/20 text-sm font-semibold shadow-2xs"
                      style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                    >
                      <option value="New Lead">New Lead</option>
                      <option value="Interested">Interested</option>
                      <option value="Follow-up">Follow-up</option>
                      <option value="Admitted">Admitted</option>
                      <option value="Blocked / DNC">Blocked / DNC</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Branch
                  </label>
                  <input
                    type="text"
                    value={contactEditForm.branch}
                    onChange={(e) => setContactEditForm({ ...contactEditForm, branch: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#00a884] focus:ring-2 focus:ring-[#00a884]/20 text-sm font-semibold shadow-2xs"
                    style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                    placeholder="Branch name"
                  />
                </div>
              </div>

              <div className="bg-[#f0f2f5] px-5 py-3 border-t border-[#e9edef] flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowEditContactModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-semibold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#008069] hover:bg-[#00705b] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                >
                  Save Contact
                </button>
              </div>
            </form>
          </div>
        </div>
      )}


      {/* In-Page Lightbox Image Preview Modal */}
      {previewImage && (
        <div
          className="fixed inset-0 z-[100] bg-black/92 backdrop-blur-md flex flex-col justify-between select-none animate-in fade-in duration-200"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeImagePreview();
          }}
        >
          {/* Top Bar Header */}
          <div className="flex items-center justify-between px-4 sm:px-6 py-3 bg-black/50 backdrop-blur-md border-b border-white/10 shrink-0 z-20">
            {/* Left: Sender details & message metadata */}
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-10 w-10 rounded-full bg-[#00a884] text-white flex items-center justify-center font-bold text-sm shadow-md shrink-0">
                {previewImage.senderName
                  ? previewImage.senderName.slice(0, 2).toUpperCase()
                  : "WA"}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h4 className="text-white font-semibold text-sm truncate">
                    {previewImage.senderName ||
                      selectedContact?.name ||
                      "WhatsApp Media"}
                  </h4>
                  {chatImageMessages.length > 1 && (
                    <span className="text-white/70 text-[11px] px-2 py-0.5 rounded-full bg-white/15 font-medium">
                      {activeImageIndex + 1} / {chatImageMessages.length}
                    </span>
                  )}
                </div>
                <p className="text-white/60 text-xs truncate">
                  {previewImage.time
                    ? `Sent at ${previewImage.time}`
                    : "Attached Photo"}
                  {previewImage.filename && ` • ${previewImage.filename}`}
                </p>
              </div>
            </div>

            {/* Right: Actions (Zoom, Rotate, Download, Fullscreen/External, Close) */}
            <div className="flex items-center gap-1 sm:gap-2">
              {/* Zoom Out */}
              <button
                type="button"
                onClick={() =>
                  setImageZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))
                }
                disabled={imageZoom <= 0.5}
                className="p-2 rounded-lg text-white/80 hover:text-white hover:bg-white/10 disabled:opacity-30 disabled:hover:bg-transparent transition-colors cursor-pointer"
                title="Zoom out (-)"
              >
                <ZoomOut className="h-4.5 w-4.5" />
              </button>

              {/* Zoom Percent / Reset */}
              <button
                type="button"
                onClick={() => {
                  setImageZoom(1);
                  setImageRotation(0);
                }}
                className="px-2.5 py-1 text-xs font-semibold text-white/90 hover:text-white bg-white/10 hover:bg-white/20 rounded-lg transition-colors cursor-pointer min-w-[56px] text-center"
                title="Reset zoom & rotation (0)"
              >
                {Math.round(imageZoom * 100)}%
              </button>

              {/* Zoom In */}
              <button
                type="button"
                onClick={() =>
                  setImageZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))))
                }
                disabled={imageZoom >= 3}
                className="p-2 rounded-lg text-white/80 hover:text-white hover:bg-white/10 disabled:opacity-30 disabled:hover:bg-transparent transition-colors cursor-pointer"
                title="Zoom in (+)"
              >
                <ZoomIn className="h-4.5 w-4.5" />
              </button>

              <div className="h-5 w-px bg-white/20 mx-1 hidden sm:block" />

              {/* Rotate */}
              <button
                type="button"
                onClick={() => setImageRotation((r) => (r + 90) % 360)}
                className="p-2 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                title="Rotate 90° clockwise"
              >
                <RotateCw className="h-4.5 w-4.5" />
              </button>

              {/* Download */}
              <button
                type="button"
                onClick={() =>
                  handleDownloadImage(previewImage.url, previewImage.filename)
                }
                className="p-2 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                title="Download image"
              >
                <Download className="h-4.5 w-4.5" />
              </button>

              {/* Open original in new tab (as secondary option) */}
              <a
                href={previewImage.url}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer inline-flex"
                title="Open original link in new tab"
              >
                <ExternalLink className="h-4.5 w-4.5" />
              </a>

              <div className="h-5 w-px bg-white/20 mx-1" />

              {/* Close */}
              <button
                type="button"
                onClick={closeImagePreview}
                className="p-2 rounded-lg text-white/80 hover:text-white hover:bg-red-500/20 hover:text-red-300 transition-colors cursor-pointer"
                title="Close (Esc)"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Center: Image Canvas with Navigation Arrows */}
          <div
            className="flex-1 relative flex items-center justify-center overflow-hidden p-4 select-none cursor-default"
            onClick={(e) => {
              if (e.target === e.currentTarget) closeImagePreview();
            }}
            onWheel={(e) => {
              if (e.deltaY < 0) {
                setImageZoom((z) => Math.min(3, Number((z + 0.15).toFixed(2))));
              } else {
                setImageZoom((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))));
              }
            }}
          >
            {/* Prev Button */}
            {chatImageMessages.length > 1 && activeImageIndex > 0 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goToPrevImage();
                }}
                className="absolute left-4 sm:left-6 z-20 p-3 rounded-full bg-black/60 hover:bg-black/85 text-white/90 hover:text-white border border-white/15 backdrop-blur-md shadow-2xl transition-all cursor-pointer group hover:scale-110 active:scale-95"
                title="Previous image (←)"
              >
                <ChevronLeft className="h-6 w-6 group-hover:-translate-x-0.5 transition-transform" />
              </button>
            )}

            {/* Displayed Image */}
            <div
              className="relative max-h-[82vh] max-w-[85vw] flex items-center justify-center transition-transform duration-150 ease-out"
              style={{
                transform: `scale(${imageZoom}) rotate(${imageRotation}deg)`,
              }}
              onDoubleClick={() => {
                setImageZoom((z) => (z > 1 ? 1 : 2));
              }}
            >
              <img
                src={previewImage.url}
                alt={previewImage.filename || "WhatsApp Image Preview"}
                className="max-h-[80vh] max-w-[85vw] w-auto h-auto object-contain rounded-xl shadow-2xl pointer-events-auto cursor-zoom-in"
                draggable={false}
                onError={(e) => {
                  const target = e.currentTarget as HTMLImageElement;
                  if (target.src.includes("/uploads/") && !target.src.includes(`${(process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1").replace(/\/api\/v1\/?$/, "")}`)) {
                    target.src = `${(process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1").replace(/\/api\/v1\/?$/, "")}` + target.src.substring(target.src.indexOf("/uploads/"));
                  }
                }}
              />
            </div>

            {/* Next Button */}
            {chatImageMessages.length > 1 &&
              activeImageIndex < chatImageMessages.length - 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    goToNextImage();
                  }}
                  className="absolute right-4 sm:right-6 z-20 p-3 rounded-full bg-black/60 hover:bg-black/85 text-white/90 hover:text-white border border-white/15 backdrop-blur-md shadow-2xl transition-all cursor-pointer group hover:scale-110 active:scale-95"
                  title="Next image (→)"
                >
                  <ChevronRight className="h-6 w-6 group-hover:translate-x-0.5 transition-transform" />
                </button>
              )}
          </div>

          {/* Bottom Area: Caption & Thumbnail Strip */}
          <div className="shrink-0 z-20 flex flex-col items-center gap-3 pb-4 pt-1 px-4">
            {/* Caption Pill */}
            {previewImage.caption && (
              <div className="bg-black/75 backdrop-blur-md border border-white/15 rounded-2xl px-5 py-2.5 max-w-2xl text-center shadow-2xl">
                <p className="text-white text-sm whitespace-pre-line leading-relaxed font-normal">
                  {previewImage.caption}
                </p>
              </div>
            )}

            {/* Multi-image thumbnail strip */}
            {chatImageMessages.length > 1 && (
              <div className="flex items-center justify-center gap-2 max-w-full overflow-x-auto py-1 px-2 bg-black/40 backdrop-blur-md rounded-2xl border border-white/10">
                {chatImageMessages.map((msgItem, idx) => (
                  <button
                    key={msgItem.id || idx}
                    type="button"
                    onClick={() => {
                      setActiveImageIndex(idx);
                      setPreviewImage({
                        url: msgItem.media?.url || "",
                        filename: msgItem.media?.filename || "Photo",
                        senderName:
                          msgItem.senderName ||
                          (msgItem.sender === "user"
                            ? (currentUserName || "You")
                            : selectedContact?.name),
                        time: msgItem.time,
                        caption: msgItem.text,
                      });
                      setImageZoom(1);
                      setImageRotation(0);
                    }}
                    className={cn(
                      "h-12 w-12 rounded-lg overflow-hidden border-2 transition-all shrink-0 cursor-pointer",
                      idx === activeImageIndex
                        ? "border-[#00a884] scale-105 shadow-md brightness-105"
                        : "border-transparent opacity-50 hover:opacity-100 hover:border-white/40"
                    )}
                  >
                    <img
                      src={msgItem.media?.url}
                      alt={msgItem.media?.filename || `Thumbnail ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
