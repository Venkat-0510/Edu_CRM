import React from "react";
import { toast } from "sonner";
import { useCRMStore } from "@/store/use-crm-store";

let audioCtx: AudioContext | null = null;

/**
 * Synthesizes the authentic WhatsApp incoming chime using the Web Audio API.
 * High-performance, low-latency, zero external network dependency.
 */
export const playWhatsAppNotificationSound = () => {
  try {
    if (typeof window === "undefined") return;
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;

    if (!audioCtx) {
      audioCtx = new AudioContextClass();
    }

    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }

    const ctx = audioCtx;
    const now = ctx.currentTime;

    // First harmonic tone: E6 (1318.51 Hz)
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(1318.51, now);

    gain1.gain.setValueAtTime(0, now);
    gain1.gain.linearRampToValueAtTime(0.25, now + 0.015);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc1.connect(gain1);
    gain1.connect(ctx.destination);

    osc1.start(now);
    osc1.stop(now + 0.18);

    // Second harmonic tone: B6 (1975.53 Hz) - 75ms delayed bright chime
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(1975.53, now + 0.075);

    gain2.gain.setValueAtTime(0, now);
    gain2.gain.setValueAtTime(0, now + 0.075);
    gain2.gain.linearRampToValueAtTime(0.28, now + 0.09);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.40);

    osc2.connect(gain2);
    gain2.connect(ctx.destination);

    osc2.start(now + 0.075);
    osc2.stop(now + 0.42);
  } catch (err) {
    console.warn("Unable to play WhatsApp notification sound:", err);
  }
};

// Global map of recent notifications: canonicalKey -> timestamp (ms) to debounce duplicates
const recentNotifiedMap = new Map<string, number>();

// Global set of notified keys to prevent duplicate audio/toast/bell notifications
export const globalNotifiedMsgKeys = new Set<string>();

/**
 * Dispatches an incoming WhatsApp reply notification:
 * 1. Plays WhatsApp chime sound
 * 2. Displays Sonner toast with preview and "View Chat" action
 * 3. Adds notification to CRM bell store
 * 4. Displays Native OS Desktop Notification (if permitted)
 */
export const notifyIncomingWhatsAppMessage = ({
  senderName,
  messageText,
  phone,
  key,
}: {
  senderName: string;
  messageText: string;
  phone: string;
  key: string;
}) => {
  const cleanPhone = (phone || "").replace(/\D/g, "").slice(-10);
  const cleanText = (messageText || "").trim().toLowerCase();
  const now = Date.now();

  // Canonical fingerprint independent of caller key prefix
  const canonicalKey = `${cleanPhone}_${cleanText}`;

  // 1. Check explicit caller key
  if (key && globalNotifiedMsgKeys.has(key)) return;

  // 2. Check canonical fingerprint within a 15-second debounce window
  const lastTime = recentNotifiedMap.get(canonicalKey);
  if (lastTime && now - lastTime < 15000) {
    if (key) globalNotifiedMsgKeys.add(key);
    return;
  }

  // Register notification
  if (key) globalNotifiedMsgKeys.add(key);
  recentNotifiedMap.set(canonicalKey, now);

  // Evict stale cache items (> 60s)
  if (recentNotifiedMap.size > 200) {
    const cutoff = now - 60000;
    recentNotifiedMap.forEach((time, k) => {
      if (time < cutoff) recentNotifiedMap.delete(k);
    });
  }

  // 1. Play audio chime
  playWhatsAppNotificationSound();

  // Clean raw JSON template/media strings if present
  let displayBody = messageText;
  try {
    if (displayBody.startsWith("{") && displayBody.includes('"text"')) {
      const parsed = JSON.parse(displayBody);
      displayBody = parsed.text || "New media message";
    }
  } catch {}

  const truncated = displayBody.length > 80 ? displayBody.slice(0, 80) + "..." : displayBody;

  // 2. Sonner Toast Notification with explicit ID so identical/overlapping toasts never stack
  const toastId = `wa-toast-${cleanPhone}`;
  toast.info(`WhatsApp from ${senderName}`, {
    id: toastId, // Guarantees at most ONE active toast per contact, updating instead of stacking
    description: truncated,
    duration: 6000,
    action: {
      label: "View Chat",
      onClick: () => {
        if (typeof window !== "undefined") {
          sessionStorage.setItem("crm_active_whatsapp_phone", phone);
          const currentPath = window.location.pathname;
          if (!currentPath.includes("/whatsapp")) {
            const destPath = currentPath.includes("/telecaller")
              ? "/modules/telecaller/whatsapp"
              : "/modules/admin/whatsapp";
            window.location.href = destPath;
          }
        }
      },
    },
  });

  // 3. Add to global CRM notification store (updates header bell count)
  useCRMStore.getState().addNotification({
    title: `WhatsApp Reply: ${senderName}`,
    message: truncated,
    priority: "high",
  });

  // 4. Native OS Desktop Notification
  try {
    if (typeof window !== "undefined" && "Notification" in window) {
      if (Notification.permission === "granted") {
        new Notification(`WhatsApp: ${senderName}`, {
          body: truncated,
          icon: "https://upload.wikimedia.org/wikipedia/commons/6/6b/WhatsApp.svg",
          tag: `wa-${cleanPhone}`,
        });
      }
    }
  } catch (e) {
    // ignore
  }
};

/**
 * Requests desktop notification permission on user interaction
 */
export const requestDesktopNotificationPermission = () => {
  try {
    if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  } catch (e) {}
};

// Global background listener hook for incoming WhatsApp replies
export const useWhatsAppGlobalListener = () => {
  const token = useCRMStore((state) => state.token);
  const user = useCRMStore((state) => state.user);
  const selectedBranchId = useCRMStore((state) => state.selectedBranchId);

  // Request desktop notification permission on user click
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const handleInteract = () => {
      requestDesktopNotificationPermission();
      window.removeEventListener("click", handleInteract);
    };
    window.addEventListener("click", handleInteract);
    return () => window.removeEventListener("click", handleInteract);
  }, []);

  const branchId =
    user?.branchId && user.branchId !== "branch-all" && user.branchId !== "all"
      ? user.branchId
      : selectedBranchId && selectedBranchId !== "branch-all" && selectedBranchId !== "all"
      ? selectedBranchId
      : "b-main";

  React.useEffect(() => {
    if (!token || !branchId) return;

    // Keep track of the last seen message signature for each contact
    if (typeof window !== "undefined" && !(window as any).__crm_wa_last_summary) {
      (window as any).__crm_wa_last_summary = new Map<string, string>();
    }
    const lastSummary: Map<string, string> =
      typeof window !== "undefined" ? (window as any).__crm_wa_last_summary : new Map();

    const checkChats = async () => {
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/whatsapp/chats?branchId=${branchId}`, {
          headers: {
            Authorization: `Bearer ${token}`,
            "x-branch-id": branchId,
          },
        });
        if (!res.ok) return;
        const result = await res.json();
        if (!result.success || !Array.isArray(result.data)) return;

        if (typeof window !== "undefined" && !(window as any).__crm_wa_init_done) {
          result.data.forEach((c: any) => {
            const clean = (c.leadPhone || "").replace(/\D/g, "").slice(-10);
            if (clean) {
              lastSummary.set(clean, `${c.latestMessage}_${c.timestamp}`);
            }
          });
          (window as any).__crm_wa_init_done = true;
          return;
        }

        result.data.forEach((c: any) => {
          const clean = (c.leadPhone || "").replace(/\D/g, "").slice(-10);
          if (!clean) return;
          const currentKey = `${c.latestMessage}_${c.timestamp}`;
          const prevKey = lastSummary.get(clean);

          if (prevKey && prevKey !== currentKey && c.sender === "LEAD") {
            // When user is actively on the WhatsApp view, WhatsAppView handles notifications for background contacts
            const isOnWhatsAppPage = typeof window !== "undefined" && window.location.pathname.includes("/whatsapp");
            if (!isOnWhatsAppPage) {
              const senderName = c.leadName || `WhatsApp (+${c.leadPhone})`;
              notifyIncomingWhatsAppMessage({
                senderName,
                messageText: c.latestMessage || "New message",
                phone: c.leadPhone,
                key: `wa_msg_${clean}_${currentKey}`,
              });
            }
          }

          lastSummary.set(clean, currentKey);
        });
      } catch (err) {
        // ignore
      }
    };

    checkChats();
    const interval = setInterval(checkChats, 5000);
    return () => clearInterval(interval);
  }, [token, branchId]);
};

