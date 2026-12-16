"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import type { Socket } from "socket.io-client";
import { CRMNotification, NotificationQueryParams } from "@/types/notification";
import { notificationService } from "@/services/notification.service";
import { useCRMStore } from "@/store/use-crm-store";
import { toast } from "sonner";

function getSocketUrl(): string {
  if (typeof window !== "undefined") {
    const isLocalhost = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
    const useDevMode = isLocalhost || localStorage.getItem("system_use_ngrok") !== "true";
    const envNgrok = process.env.NEXT_PUBLIC_NGROK_URL || "";
    const ngrokUrl = localStorage.getItem("system_ngrok_url") || envNgrok;

    if (!useDevMode && ngrokUrl) {
      return ngrokUrl.replace(/\/$/, "");
    }
  }
  return process.env.NEXT_PUBLIC_WS_URL || `${(process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1").replace(/\/api\/v1\/?$/, "")}`;
}

export function useNotifications(initialParams: NotificationQueryParams = {}) {
  const [notifications, setNotifications] = useState<CRMNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [params, setParams] = useState<NotificationQueryParams>({
    page: 1,
    limit: 10,
    status: "ALL",
    ...initialParams,
  });

  const socketRef = useRef<Socket | null>(null);
  const user = useCRMStore((state) => state.user);
  const token = useCRMStore((state) => state.token);
  const selectedBranchId = useCRMStore((state) => state.selectedBranchId);

  // Fetch notifications from API
  const fetchNotifications = useCallback(
    async (queryParams?: NotificationQueryParams) => {
      setLoading(true);
      setError(null);
      try {
        const activeParams = queryParams ? { ...params, ...queryParams } : params;
        const res = await notificationService.getNotifications(activeParams);
        setNotifications(res.items);
        setTotal(res.total);
        setTotalPages(res.totalPages);
        setUnreadCount(res.unreadCount);
      } catch (err: any) {
        setError(err.message || "Failed to load notifications");
      } finally {
        setLoading(false);
      }
    },
    [params],
  );

  // Socket.IO real-time listener setup (browser client-side only)
  useEffect(() => {
    if (typeof window === "undefined") return;

    let isMounted = true;
    let socket: Socket | null = null;

    const initSocket = async () => {
      try {
        const { io } = await import("socket.io-client");
        if (!isMounted) return;

        const socketBase = getSocketUrl();
        const authToken = token || localStorage.getItem("token");
        if (!authToken) return;

        socket = io(`${socketBase}/notifications`, {
          transports: ["websocket", "polling"],
          auth: { token: authToken },
          query: {
            userId: user?.id,
            orgId: user?.organizationId,
            branchId: user?.branchId,
          },
        });

        socketRef.current = socket;

        socket.on("connect", () => {
          if (user?.id) {
            socket?.emit("join:user", { userId: user.id });
          }
          const targetBranch = selectedBranchId || user?.branchId || (typeof window !== "undefined" ? localStorage.getItem("selected_branch_id") : null);
          if (targetBranch && targetBranch !== "all" && targetBranch !== "branch-all" && targetBranch !== "All Branches") {
            socket?.emit("join:branch", { branchId: targetBranch });
          }
        });

        socket.on("notification:new", (newNotif: CRMNotification) => {
          setNotifications((prev) => [newNotif, ...prev]);
          setUnreadCount((prev) => prev + 1);
          setTotal((prev) => prev + 1);

          toast.info(newNotif.title, {
            description: newNotif.message,
            duration: 5000,
          });

          if (typeof window !== "undefined") {
            window.dispatchEvent(new CustomEvent("crm_notification_received", { detail: newNotif }));
          }
        });

        socket.on("notification:read", ({ id }: { id: string }) => {
          setNotifications((prev) =>
            prev.map((n) => (n.id === id ? { ...n, status: "READ", readAt: new Date().toISOString() } : n)),
          );
          setUnreadCount((prev) => Math.max(0, prev - 1));
        });

        socket.on("notification:read-all", () => {
          setNotifications((prev) =>
            prev.map((n) => ({ ...n, status: "READ", readAt: new Date().toISOString() })),
          );
          setUnreadCount(0);
        });

        socket.on("notification:count", ({ count }: { count: number }) => {
          setUnreadCount(count);
        });

        socket.on("permissions:updated", (payload: any) => {
          if (
            !payload?.userId ||
            !user?.id ||
            payload.userId === user.id ||
            payload.scope === "global"
          ) {
            useCRMStore.getState().refreshSessionPermissions();
          }
          if (typeof window !== "undefined") {
            window.dispatchEvent(
              new CustomEvent("permission_templates_updated", { detail: payload }),
            );
            window.dispatchEvent(
              new CustomEvent("system_modules_updated", { detail: payload }),
            );
            window.dispatchEvent(
              new CustomEvent("system_users_updated", { detail: payload }),
            );
          }
        });

        socket.on("crm:event", (payload: any) => {
          if (typeof window === "undefined") return;
          const entity = String(payload?.entity || "").toLowerCase();
          const event = String(payload?.event || "").toLowerCase();

          if (entity === "lead" || entity === "leads" || event.startsWith("lead.")) {
            window.dispatchEvent(new CustomEvent("leads_updated", { detail: payload }));
            if (event === "lead.created") {
              window.dispatchEvent(new CustomEvent("crm_lead_created", { detail: payload }));
            }
          }
          if (entity === "counseling" || event.startsWith("counseling.")) {
            window.dispatchEvent(new CustomEvent("counseling_updated", { detail: payload }));
            window.dispatchEvent(new CustomEvent("leads_updated", { detail: payload }));
          }
          if (entity === "followup" || entity === "followups" || event.startsWith("followup.")) {
            window.dispatchEvent(new CustomEvent("followups_updated", { detail: payload }));
            window.dispatchEvent(new CustomEvent("tasks_updated", { detail: payload }));
            window.dispatchEvent(new CustomEvent("leads_updated", { detail: payload }));
          }
          if (entity === "admission" || entity === "admissions" || event.startsWith("admission.")) {
            window.dispatchEvent(new CustomEvent("admissions_updated", { detail: payload }));
            window.dispatchEvent(new CustomEvent("leads_updated", { detail: payload }));
            window.dispatchEvent(new CustomEvent("students_updated", { detail: payload }));
            window.dispatchEvent(new CustomEvent("dashboard_updated", { detail: payload }));
          }
          if (entity === "student" || entity === "students" || event.startsWith("student.")) {
            window.dispatchEvent(new CustomEvent("students_updated", { detail: payload }));
            window.dispatchEvent(new CustomEvent("admissions_updated", { detail: payload }));
          }
          if (entity === "payment" || entity === "finance" || event.startsWith("payment.")) {
            window.dispatchEvent(new CustomEvent("finance_updated", { detail: payload }));
            window.dispatchEvent(new CustomEvent("admissions_updated", { detail: payload }));
            window.dispatchEvent(new CustomEvent("dashboard_updated", { detail: payload }));
          }
          if (entity === "user" || entity === "users" || event.startsWith("user.")) {
            window.dispatchEvent(new CustomEvent("users_updated", { detail: payload }));
            window.dispatchEvent(new CustomEvent("system_users_updated", { detail: payload }));
            if (event === "user.created") {
              window.dispatchEvent(new CustomEvent("crm_user_created", { detail: payload }));
            }
          }
          if (entity === "branch" || entity === "branches" || event.startsWith("branch.")) {
            window.dispatchEvent(new CustomEvent("branches_updated", { detail: payload }));
            window.dispatchEvent(new CustomEvent("system_branches_updated", { detail: payload }));
          }
          if (entity === "task" || entity === "tasks" || event.startsWith("task.")) {
            window.dispatchEvent(new CustomEvent("tasks_updated", { detail: payload }));
          }
          if (entity === "master" || entity === "masters") {
            window.dispatchEvent(new CustomEvent("crm_masters_updated", { detail: payload }));
            window.dispatchEvent(new CustomEvent("academic_masters_updated", { detail: payload }));
          }

          window.dispatchEvent(new CustomEvent("crm_data_synchronized", { detail: payload }));
        });

        socket.on("dashboard:invalidate", (payload: any) => {
          if (typeof window === "undefined") return;
          window.dispatchEvent(new CustomEvent("dashboard_updated", { detail: payload }));
          if (payload?.modules && Array.isArray(payload.modules)) {
            if (payload.modules.includes("leads")) {
              window.dispatchEvent(new CustomEvent("leads_updated", { detail: payload }));
            }
            if (payload.modules.includes("counseling")) {
              window.dispatchEvent(new CustomEvent("counseling_updated", { detail: payload }));
            }
            if (payload.modules.includes("followups")) {
              window.dispatchEvent(new CustomEvent("followups_updated", { detail: payload }));
              window.dispatchEvent(new CustomEvent("tasks_updated", { detail: payload }));
            }
            if (payload.modules.includes("admissions")) {
              window.dispatchEvent(new CustomEvent("admissions_updated", { detail: payload }));
            }
            if (payload.modules.includes("finance")) {
              window.dispatchEvent(new CustomEvent("finance_updated", { detail: payload }));
            }
            if (payload.modules.includes("students")) {
              window.dispatchEvent(new CustomEvent("students_updated", { detail: payload }));
            }
          }
        });

        socket.on("whatsapp:chat:read", (payload: any) => {
          if (typeof window !== "undefined") {
            window.dispatchEvent(new CustomEvent("crm_whatsapp_chat_read", { detail: payload }));
          }
        });
      } catch (err) {
        console.warn("Could not establish notification websocket connection:", err);
      }
    };

    initSocket();

    const handleBranchSwitch = (e: any) => {
      const bId = e?.detail?.branchId || e?.detail;
      if (bId && bId !== "all" && bId !== "branch-all" && bId !== "All Branches") {
        socketRef.current?.emit("join:branch", { branchId: bId });
      }
    };
    window.addEventListener("branch_switched", handleBranchSwitch);
    window.addEventListener("branch_changed", handleBranchSwitch);

    return () => {
      isMounted = false;
      window.removeEventListener("branch_switched", handleBranchSwitch);
      window.removeEventListener("branch_changed", handleBranchSwitch);
      if (socket) {
        socket.disconnect();
      }
    };
  }, [user?.id, user?.organizationId, user?.branchId, selectedBranchId, token]);

  // Initial fetch and on filter/page change
  useEffect(() => {
    fetchNotifications();
  }, [params.page, params.status, params.notificationType, params.priority, params.search]);

  // Periodic polling & window focus refresh to ensure notifications are never missed
  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleFocus = () => {
      fetchNotifications();
    };

    const handleCustomRefresh = () => {
      fetchNotifications();
    };

    window.addEventListener("focus", handleFocus);
    window.addEventListener("crm_notification_refresh", handleCustomRefresh);
    window.addEventListener("leads_updated", handleCustomRefresh);

    const interval = setInterval(() => {
      fetchNotifications();
    }, 20000);

    return () => {
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("crm_notification_refresh", handleCustomRefresh);
      window.removeEventListener("leads_updated", handleCustomRefresh);
      clearInterval(interval);
    };
  }, [fetchNotifications]);

  // Actions
  const markAsRead = async (id: string) => {
    try {
      // Optimistic update
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, status: "READ", readAt: new Date().toISOString() } : n)),
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));

      await notificationService.markAsRead(id);
    } catch (err: any) {
      toast.error(`Error marking notification as read: ${err.message}`);
      fetchNotifications();
    }
  };

  const markAllAsRead = async () => {
    try {
      // Optimistic update
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, status: "READ", readAt: new Date().toISOString() })),
      );
      setUnreadCount(0);

      await notificationService.markAllAsRead();
      toast.success("All notifications marked as read");
    } catch (err: any) {
      toast.error(`Error marking all as read: ${err.message}`);
      fetchNotifications();
    }
  };

  const deleteNotification = async (id: string) => {
    try {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      setTotal((prev) => Math.max(0, prev - 1));
      await notificationService.deleteNotification(id);
      toast.success("Notification deleted");
    } catch (err: any) {
      toast.error(`Failed to delete notification: ${err.message}`);
      fetchNotifications();
    }
  };

  const clearAllNotifications = async () => {
    try {
      setNotifications([]);
      setTotal(0);
      setUnreadCount(0);
      await notificationService.clearAllNotifications();
      toast.success("All notifications removed");
    } catch (err: any) {
      toast.error(`Failed to clear notifications: ${err.message}`);
      fetchNotifications();
    }
  };

  const createNotification = async (data: Partial<CRMNotification>) => {
    try {
      const created = await notificationService.createNotification(data);
      toast.success("Notification created successfully");
      fetchNotifications();
      return created;
    } catch (err: any) {
      toast.error(`Failed to create notification: ${err.message}`);
      throw err;
    }
  };

  const setPage = (page: number) => {
    setParams((prev) => ({ ...prev, page }));
  };

  const setStatusFilter = (status: "ALL" | "UNREAD" | "READ") => {
    setParams((prev) => ({ ...prev, status, page: 1 }));
  };

  const setTypeFilter = (type?: CRMNotification["notificationType"]) => {
    setParams((prev) => ({ ...prev, notificationType: type, page: 1 }));
  };

  const setPriorityFilter = (priority?: CRMNotification["priority"]) => {
    setParams((prev) => ({ ...prev, priority, page: 1 }));
  };

  const setSearch = (search: string) => {
    setParams((prev) => ({ ...prev, search, page: 1 }));
  };

  return {
    notifications,
    unreadCount,
    loading,
    error,
    total,
    totalPages,
    page: params.page || 1,
    limit: params.limit || 10,
    statusFilter: params.status || "ALL",
    typeFilter: params.notificationType,
    priorityFilter: params.priority,
    searchTerm: params.search || "",
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearAllNotifications,
    createNotification,
    refresh: fetchNotifications,
    setPage,
    setStatusFilter,
    setTypeFilter,
    setPriorityFilter,
    setSearch,
  };
}
