"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  Bell,
  Check,
  CheckCheck,
  Info,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Clock,
  ArrowRight,
  ExternalLink,
  Trash2,
  Zap
} from "lucide-react";
import { useNotifications } from "@/hooks/use-notifications";
import { CRMNotification, NotificationType, NotificationPriority } from "@/types/notification";
import { cn } from "@/lib/utils";

interface NotificationBellDropdownProps {
  onNavigate?: (view: string) => void;
  className?: string;
  align?: "left" | "right" | "rail";
}

export function NotificationBellDropdown({ onNavigate, className, align = "right" }: NotificationBellDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"ALL" | "UNREAD">("ALL");
  const dropdownRef = useRef<HTMLDivElement>(null);

  const {
    notifications,
    unreadCount,
    loading,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearAllNotifications,
    refresh,
  } = useNotifications({ limit: 15 });

  // Refresh latest notifications whenever dropdown is opened
  useEffect(() => {
    if (isOpen) {
      refresh();
    }
  }, [isOpen, refresh]);

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const filteredNotifications = notifications.filter((n) => {
    if (activeTab === "UNREAD") return n.status === "UNREAD";
    return true;
  });

  const handleNotificationClick = async (notif: CRMNotification) => {
    if (notif.status === "UNREAD") {
      await markAsRead(notif.id);
    }

    setIsOpen(false);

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
          followups: "followups",
        };
        const targetView = entityViewMap[notif.relatedEntity.toLowerCase()] || notif.relatedEntity;
        onNavigate(targetView);
        return;
      }

      if (notif.actionUrl) {
        const clean = notif.actionUrl.replace(/^\//, "").split("?")[0];
        onNavigate(clean || "notifications");
        return;
      }
    }

    if (onNavigate) {
      onNavigate("notifications");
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

  const getTypeBg = (type: NotificationType) => {
    switch (type) {
      case "SUCCESS":
        return "bg-emerald-50 border-emerald-200";
      case "WARNING":
        return "bg-amber-50 border-amber-200";
      case "ERROR":
        return "bg-rose-50 border-rose-200";
      case "REMINDER":
        return "bg-purple-50 border-purple-200";
      case "ALERT":
        return "bg-orange-50 border-orange-200";
      case "INFO":
      default:
        return "bg-blue-50 border-blue-200";
    }
  };

  const getPriorityBadge = (priority: NotificationPriority) => {
    switch (priority) {
      case "HIGH":
        return (
          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-rose-100 text-rose-700">
            High
          </span>
        );
      case "MEDIUM":
        return (
          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700">
            Med
          </span>
        );
      case "LOW":
      default:
        return (
          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
            Low
          </span>
        );
    }
  };

  const formatTimeAgo = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffSec = Math.floor(diffMs / 1000);
      const diffMin = Math.floor(diffSec / 60);
      const diffHr = Math.floor(diffMin / 60);
      const diffDays = Math.floor(diffHr / 24);

      if (diffSec < 60) return "Just now";
      if (diffMin < 60) return `${diffMin}m ago`;
      if (diffHr < 24) return `${diffHr}h ago`;
      if (diffDays === 1) return "Yesterday";
      if (diffDays < 7) return `${diffDays}d ago`;
      return date.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
    } catch {
      return "Recently";
    }
  };

  return (
    <div className={cn("relative inline-block text-left", className)} ref={dropdownRef}>
      {/* Bell Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "relative flex items-center justify-center rounded-xl transition-all focus:outline-none cursor-pointer",
          align === "rail"
            ? "h-10 w-10 text-slate-400 hover:text-white hover:bg-slate-800/80"
            : "p-2 text-slate-600 hover:bg-slate-100 hover:text-[#635BDB]",
          isOpen && (align === "rail" ? "bg-[#635BDB] text-white shadow-md shadow-[#635BDB]/30" : "bg-slate-100 text-[#635BDB] ring-2 ring-[#635BDB]/20")
        )}
        title="Notifications"
        aria-label="View notifications"
      >
        <Bell className="h-5 w-5 transition-transform duration-200 active:scale-95" />
        {unreadCount > 0 && (
          <span className={cn(
            "absolute -top-1 -right-1 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white shadow-sm ring-2 animate-in zoom-in-50",
            align === "rail" ? "ring-slate-950" : "ring-white"
          )}>
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className={cn(
          "w-80 sm:w-96 rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/15 z-[100] overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150",
          align === "rail" ? "fixed left-[70px] top-12" : align === "left" ? "absolute left-0 mt-2" : "absolute right-0 mt-2"
        )}>
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-4 py-3">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-slate-800">Notifications</h3>
              {unreadCount > 0 ? (
                <span className="rounded-full bg-[#F0EFFF] px-2 py-0.5 text-[11px] font-bold text-[#635BDB] border border-[#E8E6FF]">
                  {unreadCount} new
                </span>
              ) : (
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-600">
                  All caught up
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    markAllAsRead();
                  }}
                  className="flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:text-indigo-700 transition-colors cursor-pointer"
                  title="Mark all as read"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  <span>Mark all read</span>
                </button>
              )}
              {notifications.length > 0 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    clearAllNotifications();
                  }}
                  className="flex items-center gap-1 text-[11px] font-semibold text-rose-500 hover:text-rose-700 transition-colors cursor-pointer"
                  title="Clear all notifications"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Clear</span>
                </button>
              )}
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-2 bg-white">
            <button
              onClick={() => setActiveTab("ALL")}
              className={cn(
                "rounded-lg px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer",
                activeTab === "ALL"
                  ? "bg-slate-900 text-white shadow-sm"
                  : "text-slate-500 hover:bg-slate-100 hover:text-slate-700",
              )}
            >
              All ({notifications.length})
            </button>
            <button
              onClick={() => setActiveTab("UNREAD")}
              className={cn(
                "rounded-lg px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5",
                activeTab === "UNREAD"
                  ? "bg-slate-900 text-white shadow-sm"
                  : "text-slate-500 hover:bg-slate-100 hover:text-slate-700",
              )}
            >
              <span>Unread</span>
              {unreadCount > 0 && (
                <span
                  className={cn(
                    "flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold",
                    activeTab === "UNREAD" ? "bg-white text-slate-900" : "bg-rose-500 text-white",
                  )}
                >
                  {unreadCount}
                </span>
              )}
            </button>
          </div>

          {/* Notification Items List */}
          <div className="max-h-[380px] overflow-y-auto divide-y divide-slate-100">
            {loading && notifications.length === 0 ? (
              <div className="space-y-3 p-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex gap-3 animate-pulse">
                    <div className="h-9 w-9 rounded-xl bg-slate-200" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-3 w-3/4 rounded bg-slate-200" />
                      <div className="h-2.5 w-full rounded bg-slate-100" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredNotifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-8 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 mb-2.5">
                  <Bell className="h-6 w-6" />
                </div>
                <p className="text-xs font-bold text-slate-700">No notifications found</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {activeTab === "UNREAD"
                    ? "You don't have any unread notifications right now."
                    : "When new system activities occur, they will show up here."}
                </p>
              </div>
            ) : (
              filteredNotifications.map((notif) => {
                const isUnread = notif.status === "UNREAD";
                return (
                  <div
                    key={notif.id}
                    onClick={() => handleNotificationClick(notif)}
                    className={cn(
                      "group relative flex items-start gap-3 p-3.5 transition-colors cursor-pointer hover:bg-slate-50",
                      isUnread && "bg-indigo-50/30",
                    )}
                  >
                    {/* Unread indicator dot */}
                    {isUnread && (
                      <span className="absolute top-4 left-1.5 h-1.5 w-1.5 rounded-full bg-indigo-600" />
                    )}

                    {/* Icon container */}
                    <div
                      className={cn(
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-transform group-hover:scale-105",
                        getTypeBg(notif.notificationType),
                      )}
                    >
                      {getTypeIcon(notif.notificationType)}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1 mb-0.5">
                        <span
                          className={cn(
                            "text-xs truncate font-semibold",
                            isUnread ? "text-slate-900 font-bold" : "text-slate-700",
                          )}
                        >
                          {notif.title}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {getPriorityBadge(notif.priority)}
                          <span className="text-[10px] text-slate-400">
                            {formatTimeAgo(notif.createdAt)}
                          </span>
                        </div>
                      </div>

                      <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                        {notif.message}
                      </p>

                      {/* Related entity badge */}
                      {notif.relatedEntity && (
                        <div className="mt-1.5 flex items-center gap-2">
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md hover:bg-indigo-100 transition-colors">
                            <ExternalLink className="h-2.5 w-2.5" />
                            <span className="capitalize">{notif.relatedEntity}</span>
                            {notif.entityId && <span>#{notif.entityId}</span>}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Hover action: mark read or delete */}
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 shrink-0 ml-1">
                      {isUnread && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            markAsRead(notif.id);
                          }}
                          className="p-1 rounded-md hover:bg-slate-200 text-slate-500 hover:text-indigo-600 transition-colors"
                          title="Mark as read"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteNotification(notif.id);
                        }}
                        className="p-1 rounded-md hover:bg-rose-100 text-slate-400 hover:text-rose-600 transition-colors"
                        title="Delete notification"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer View All Button */}
          <div className="border-t border-slate-100 bg-slate-50/80 p-2 text-center">
            <button
              onClick={() => {
                setIsOpen(false);
                if (onNavigate) {
                  onNavigate("notifications");
                }
              }}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold text-indigo-600 hover:bg-white hover:shadow-xs transition-all cursor-pointer"
            >
              <span>View all in Notification Centre</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
