"use client";

import { useEffect, useRef, useState } from "react";
import type { Socket } from "socket.io-client";
import { useCRMStore } from "@/store/use-crm-store";
import {
  DashboardInvalidationPayload,
  DashboardSectionType,
} from "../types/dashboard.types";

function getDashboardSocketBaseUrl(): string {
  if (typeof window !== "undefined") {
    const isLocalhost =
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";
    const useDevMode =
      isLocalhost || localStorage.getItem("system_use_ngrok") !== "true";
    const envNgrok = process.env.NEXT_PUBLIC_NGROK_URL || "";
    const ngrokUrl = localStorage.getItem("system_ngrok_url") || envNgrok;
    if (!useDevMode && ngrokUrl) {
      return ngrokUrl.replace(/\/$/, "");
    }
  }
  return process.env.NEXT_PUBLIC_WS_URL || `${(process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1").replace(/\/api\/v1\/?$/, "")}`;
}

interface UseDashboardSocketOptions {
  enabled: boolean;
  authorizedWidgetKeys: string[];
  onInvalidate: (widgetKeys: string[], sections: DashboardSectionType[]) => void;
}

export function useDashboardSocket({
  enabled,
  authorizedWidgetKeys,
  onInvalidate,
}: UseDashboardSocketOptions) {
  const token = useCRMStore((state) => state.token);
  const user = useCRMStore((state) => state.user);
  const [connected, setConnected] = useState(false);

  const onInvalidateRef = useRef(onInvalidate);
  onInvalidateRef.current = onInvalidate;

  const authorizedKeySetRef = useRef(new Set(authorizedWidgetKeys));
  authorizedKeySetRef.current = new Set(authorizedWidgetKeys);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") {
      setConnected(false);
      return;
    }

    const authToken = token || localStorage.getItem("token");
    if (!authToken) {
      setConnected(false);
      return;
    }

    let isMounted = true;
    let socket: Socket | null = null;
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;
    const pendingKeys = new Set<string>();
    const pendingSections = new Set<DashboardSectionType>();

    const flushInvalidations = () => {
      debounceTimer = null;
      if (!isMounted) return;
      const keys = Array.from(pendingKeys);
      const sections = Array.from(pendingSections);
      pendingKeys.clear();
      pendingSections.clear();
      if (keys.length > 0 || sections.length > 0) {
        onInvalidateRef.current(keys, sections);
      }
    };

    const connectSocket = async () => {
      try {
        const { io } = await import("socket.io-client");
        if (!isMounted) return;

        const base = getDashboardSocketBaseUrl();
        socket = io(`${base}/notifications`, {
          transports: ["websocket", "polling"],
          auth: { token: authToken },
        });

        socket.on("connect", () => {
          if (isMounted) setConnected(true);
        });

        socket.on("disconnect", () => {
          if (isMounted) setConnected(false);
        });

        socket.on("dashboard:invalidate", (payload: DashboardInvalidationPayload) => {
          if (!payload || !isMounted) return;

          // Never treat a socket event as permission authorization: intersect against backend-authorized widget keys
          for (const key of payload.widgetKeys || []) {
            if (authorizedKeySetRef.current.has(key)) {
              pendingKeys.add(key);
            }
          }
          for (const sec of payload.sections || []) {
            pendingSections.add(sec);
          }

          if (pendingKeys.size === 0 && pendingSections.size === 0) {
            return;
          }

          if (debounceTimer) clearTimeout(debounceTimer);
          debounceTimer = setTimeout(flushInvalidations, 250);
        });
      } catch {
        if (isMounted) setConnected(false);
      }
    };

    connectSocket();

    return () => {
      isMounted = false;
      setConnected(false);
      if (debounceTimer) {
        clearTimeout(debounceTimer);
        debounceTimer = null;
      }
      pendingKeys.clear();
      pendingSections.clear();
      if (socket) {
        socket.off("dashboard:invalidate");
        socket.disconnect();
      }
    };
  }, [enabled, token, user?.id, user?.organizationId, user?.branchId]);

  return { connected };
}

