import { CRMNotification, NotificationQueryParams, NotificationsListResponse } from "@/types/notification";
import { useCRMStore } from "@/store/use-crm-store";

function getBaseApiUrl(): string {
  if (typeof window !== "undefined") {
    const isLocalhost = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
    const useDevMode = isLocalhost || localStorage.getItem("system_use_ngrok") !== "true";
    const envNgrok = process.env.NEXT_PUBLIC_NGROK_URL || "";
    const ngrokUrl = localStorage.getItem("system_ngrok_url") || envNgrok;

    if (!useDevMode && ngrokUrl) {
      return `${ngrokUrl.replace(/\/$/, "")}/api/v1`;
    }
  }
  return process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}`;
}

function getAuthHeaders(): HeadersInit {
  const token = typeof window !== "undefined" ? useCRMStore.getState().token || localStorage.getItem("token") : null;
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    "ngrok-skip-browser-warning": "true",
  };
}

export const notificationService = {
  async getNotifications(params: NotificationQueryParams = {}): Promise<NotificationsListResponse> {
    const baseUrl = getBaseApiUrl();
    const query = new URLSearchParams();
    if (params.page) query.set("page", String(params.page));
    if (params.limit) query.set("limit", String(params.limit));
    if (params.status && params.status !== "ALL") query.set("status", params.status);
    if (params.notificationType) query.set("notificationType", params.notificationType);
    if (params.priority) query.set("priority", params.priority);
    if (params.search) query.set("search", params.search);

    const url = `${baseUrl}/notifications${query.toString() ? `?${query.toString()}` : ""}`;
    const res = await fetch(url, {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (!res.ok) {
      throw new Error(`Failed to fetch notifications: ${res.statusText}`);
    }

    const json = await res.json();
    return json.data;
  },

  async getUnreadCount(): Promise<number> {
    const baseUrl = getBaseApiUrl();
    const res = await fetch(`${baseUrl}/notifications/unread-count`, {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (!res.ok) return 0;
    const json = await res.json();
    return json?.data?.count ?? 0;
  },

  async getNotificationById(id: string): Promise<CRMNotification> {
    const baseUrl = getBaseApiUrl();
    const res = await fetch(`${baseUrl}/notifications/${id}`, {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (!res.ok) {
      throw new Error(`Notification not found: ${res.statusText}`);
    }

    const json = await res.json();
    return json.data;
  },

  async markAsRead(id: string): Promise<CRMNotification> {
    const baseUrl = getBaseApiUrl();
    const res = await fetch(`${baseUrl}/notifications/${id}/read`, {
      method: "PATCH",
      headers: getAuthHeaders(),
    });

    if (!res.ok) {
      throw new Error(`Failed to mark notification as read: ${res.statusText}`);
    }

    const json = await res.json();
    return json.data;
  },

  async markAllAsRead(): Promise<{ success: boolean; count: number }> {
    const baseUrl = getBaseApiUrl();
    const res = await fetch(`${baseUrl}/notifications/read-all`, {
      method: "PATCH",
      headers: getAuthHeaders(),
    });

    if (!res.ok) {
      throw new Error(`Failed to mark all notifications as read: ${res.statusText}`);
    }

    const json = await res.json();
    return json.data;
  },

  async createNotification(data: Partial<CRMNotification>): Promise<CRMNotification> {
    const baseUrl = getBaseApiUrl();
    const res = await fetch(`${baseUrl}/notifications`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || "Failed to create notification");
    }

    const json = await res.json();
    return json.data;
  },

  async deleteNotification(id: string): Promise<void> {
    const baseUrl = getBaseApiUrl();
    const res = await fetch(`${baseUrl}/notifications/${id}`, {
      method: "DELETE",
      headers: getAuthHeaders(),
    });

    if (!res.ok) {
      throw new Error(`Failed to delete notification: ${res.statusText}`);
    }
  },

  async clearAllNotifications(): Promise<{ success: boolean; count: number }> {
    const baseUrl = getBaseApiUrl();
    const res = await fetch(`${baseUrl}/notifications/clear-all`, {
      method: "DELETE",
      headers: getAuthHeaders(),
    });

    if (!res.ok) {
      throw new Error(`Failed to clear all notifications: ${res.statusText}`);
    }

    const json = await res.json();
    return json.data;
  },

  async seedSampleNotifications(): Promise<{ created: number }> {
    const baseUrl = getBaseApiUrl();
    const res = await fetch(`${baseUrl}/notifications/seed-sample`, {
      method: "POST",
      headers: getAuthHeaders(),
    });

    if (!res.ok) return { created: 0 };
    const json = await res.json();
    return json.data;
  },
};
