"use client";

import { useCRMStore } from "@/store/use-crm-store";

export type ActivityActionType =
  | "CREATE"
  | "UPDATE"
  | "DELETE"
  | "SCHEDULE"
  | "DISPATCH"
  | "LOGIN"
  | "LOGOUT"
  | "EXPORT"
  | "SECURITY"
  | "ASSIGN"
  | "STATUS_CHANGE"
  | string;

export type ActivityEntityType =
  | "Lead"
  | "Counseling"
  | "Meeting"
  | "WhatsApp"
  | "Student"
  | "Admission"
  | "User"
  | "Roles & Permissions"
  | "Branch"
  | "Course"
  | "Fee Structure"
  | "Document"
  | string;

export interface SystemActivityLog {
  id: string;
  // 1. Action & Entity
  action: ActivityActionType;
  entity: ActivityEntityType;

  // 2. Activity Description
  description: string;
  details?: string;
  metadata?: Record<string, any>;

  // 3. User and IP
  userName: string;
  userEmail?: string;
  userRole: string;
  userId?: string;
  userAvatar?: string;
  ipAddress: string;

  // 4. Device & Specs
  deviceType: "Desktop" | "Laptop" | "Mobile" | "Tablet" | string;
  os: string;
  browser: string;
  deviceSpecs: string;
  resolution?: string;

  // 5. Timestamp
  timestamp: string;
  isoTimestamp: string;

  // Scoping
  branchId?: string;
  branchName: string;
}

/**
 * Detect client device, OS, browser, and hardware specs
 */
export function detectClientDeviceSpecs() {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return {
      deviceType: "Desktop",
      os: "Windows 11",
      browser: "Chrome 124.0",
      resolution: "1920×1080",
      deviceSpecs: "Windows 11 • Chrome 124.0 (1920×1080)",
      ipAddress: "182.72.194.10",
    };
  }

  const ua = navigator.userAgent;
  let os = "Windows 11";
  if (ua.includes("Windows NT 10.0")) os = "Windows 11";
  else if (ua.includes("Windows NT 6.3")) os = "Windows 8.1";
  else if (ua.includes("Windows NT 6.1")) os = "Windows 7";
  else if (ua.includes("Macintosh") || ua.includes("Mac OS X")) os = "macOS Sonoma";
  else if (ua.includes("Android")) os = "Android 14";
  else if (ua.includes("iPhone") || ua.includes("iPad")) os = "iOS 17.5";
  else if (ua.includes("Linux")) os = "Linux x86_64";

  let browser = "Chrome";
  let version = "124.0";
  if (ua.includes("Edg/")) {
    browser = "Edge";
    version = ua.match(/Edg\/([\d.]+)/)?.[1] || "124.0";
  } else if (ua.includes("Chrome/") && !ua.includes("Edg/")) {
    browser = "Chrome";
    version = ua.match(/Chrome\/([\d.]+)/)?.[1]?.split(".")?.[0] + ".0" || "124.0";
  } else if (ua.includes("Safari/") && !ua.includes("Chrome/")) {
    browser = "Safari";
    version = ua.match(/Version\/([\d.]+)/)?.[1] || "17.4";
  } else if (ua.includes("Firefox/")) {
    browser = "Firefox";
    version = ua.match(/Firefox\/([\d.]+)/)?.[1] || "125.0";
  }

  const browserStr = `${browser} ${version}`;

  // Screen resolution
  const width = window.screen?.width || window.innerWidth || 1920;
  const height = window.screen?.height || window.innerHeight || 1080;
  const resolution = `${width}×${height}`;

  // Device type
  let deviceType = "Desktop";
  if (/Mobile|Android|iP(hone|od)/i.test(ua)) {
    deviceType = "Mobile";
  } else if (/Tablet|iPad/i.test(ua) || (width >= 768 && width <= 1024)) {
    deviceType = "Tablet";
  } else if (width <= 1600) {
    deviceType = "Laptop";
  }

  const deviceSpecs = `${os} • ${browserStr} (${resolution})`;

  // IP Address resolution
  const cachedIp = localStorage.getItem("crm_client_ip") || "182.72.194.10";

  return {
    deviceType,
    os,
    browser: browserStr,
    resolution,
    deviceSpecs,
    ipAddress: cachedIp,
  };
}

// Asynchronously resolve real public IP without blocking
if (typeof window !== "undefined") {
  fetch("https://api.ipify.org?format=json")
    .then((r) => r.json())
    .then((d) => {
      if (d?.ip) {
        localStorage.setItem("crm_client_ip", d.ip);
      }
    })
    .catch(() => {});
}

/**
 * Format date for human readability
 */
export function formatActivityTimestamp(date: Date = new Date()): string {
  const d = new Date(date);
  const day = d.getDate().toString().padStart(2, "0");
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const month = months[d.getMonth()];
  const year = d.getFullYear();

  let hours = d.getHours();
  const minutes = d.getMinutes().toString().padStart(2, "0");
  const ampm = hours >= 12 ? "PM" : "AM";
  hours = hours % 12;
  hours = hours ? hours : 12;

  return `${day} ${month} ${year}, ${hours}:${minutes} ${ampm}`;
}

const STORAGE_KEY = "crm_system_activity_logs";

/**
 * Filter out any legacy mock/dummy activities from stored array
 */
function sanitizeStoredActivities(list: any[]): SystemActivityLog[] {
  if (!Array.isArray(list)) return [];
  return list.filter((l) => {
    if (!l) return false;
    // Strip dummy IDs (e.g. act-101 .. act-108)
    if (typeof l.id === "string" && /^act-10[1-9]$/.test(l.id)) return false;
    // Strip dummy mock contents
    const text = `${l.description || ""} ${l.details || ""}`.toLowerCase();
    if (
      text.includes("ld-2026-904") ||
      text.includes("divya hegde") ||
      text.includes("sangamesh unibavi") ||
      text.includes("successfully logged into the crm portal") ||
      text.includes("assigned to bangalore branch operations team")
    ) {
      return false;
    }
    return true;
  });
}

/**
 * Deduplicate activity logs by exact ID, localId, and semantic action/entity/user/target within a 5-minute time window.
 */
export function deduplicateActivityLogs(logs: SystemActivityLog[]): SystemActivityLog[] {
  if (!Array.isArray(logs) || logs.length === 0) return [];

  const seenIds = new Set<string>();
  const seenSemanticKeys = new Map<string, number>(); // key -> index in result
  const result: SystemActivityLog[] = [];

  for (const log of logs) {
    if (!log) continue;

    // 1. Direct ID check
    if (log.id) {
      if (seenIds.has(log.id)) continue;
      seenIds.add(log.id);
    }
    if ((log as any).localId) {
      if (seenIds.has((log as any).localId)) continue;
      seenIds.add((log as any).localId);
    }

    // 2. Semantic matching signature
    const action = (log.action || "").toUpperCase().trim();
    const entity = (log.entity || "").toLowerCase().trim();
    const user = (log.userEmail || log.userName || "").toLowerCase().trim();

    // Extract core subject/identifier from description (e.g. "LEAD-3293" or "Rahul Gowda" or general description)
    const rawDesc = (log.description || "").toLowerCase().trim();
    const leadCodeMatch = rawDesc.match(/lead-[\w\d]+/i)?.[0];
    const ident = leadCodeMatch || rawDesc.slice(0, 50);

    const semanticPrefix = `${action}|${entity}|${user}|${ident}`;

    // Get timestamp in milliseconds
    const timeMs = new Date(log.isoTimestamp || log.timestamp).getTime();

    // Check if an existing log matches this semantic prefix within 5 minutes
    let isDup = false;
    for (const [key, existingIdx] of seenSemanticKeys.entries()) {
      if (key.startsWith(semanticPrefix)) {
        const existingLog = result[existingIdx];
        const existingTimeMs = new Date(existingLog.isoTimestamp || existingLog.timestamp).getTime();

        const timeDiff = Math.abs(timeMs - existingTimeMs);
        // If within 5 minutes (300,000 ms), treat as same activity
        if (isNaN(timeDiff) || timeDiff < 5 * 60 * 1000) {
          isDup = true;

          // Merge richer details into existing log if existing log lacks them
          if (!existingLog.details && log.details) {
            existingLog.details = log.details;
          } else if (
            existingLog.details &&
            existingLog.details.includes("Device: ") &&
            log.details &&
            !log.details.includes("Device: ")
          ) {
            existingLog.details = log.details;
          }

          break;
        }
      }
    }

    if (isDup) continue;

    // Register unique semantic key
    seenSemanticKeys.set(`${semanticPrefix}|${timeMs}`, result.length);
    result.push(log);
  }

  return result;
}

/**
 * Get all tracked system activity logs (strictly genuine live activities, zero mock/seed data)
 */
export function getSystemActivityLogs(): SystemActivityLog[] {
  if (typeof window === "undefined") return [];

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const sanitized = sanitizeStoredActivities(parsed);
      const deduplicated = deduplicateActivityLogs(sanitized);
      // If mock entries or duplicates were found and pruned, update storage immediately
      if (deduplicated.length !== parsed.length) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(deduplicated));
      }
      return deduplicated;
    }
    return [];
  } catch (e) {
    console.warn("Failed to load activity logs from storage:", e);
    return [];
  }
}

/**
 * Clear all tracked activity logs from storage
 */
export function clearAllActivityLogs(): void {
  if (typeof window !== "undefined") {
    try {
      localStorage.removeItem(STORAGE_KEY);
      window.dispatchEvent(
        new CustomEvent("crm_activity_logged", {
          detail: null,
        })
      );
    } catch (e) {
      console.warn("Failed to clear activity logs:", e);
    }
  }
}

let lastActivitySignature = "";
let lastActivityTime = 0;

/**
 * Record a new activity in the system
 */
export function trackSystemActivity(entry: Partial<SystemActivityLog>): SystemActivityLog {
  const specs = detectClientDeviceSpecs();
  const now = new Date();

  let user: any = null;
  try {
    user = useCRMStore.getState().user;
  } catch {}

  const userName =
    entry.userName ||
    (user ? `${user.firstName || ""} ${user.lastName || ""}`.trim() || user.name || user.email : "Prem (Branch Admin)");
  const userRole =
    entry.userRole || user?.roleTemplate || user?.designation || user?.role || "Branch Admin";
  const userEmail = entry.userEmail || user?.email || "user@vtech.com";
  const branchName =
    entry.branchName || user?.branchName || user?.branch || "V-TECH SOLUTIONS";

  // Prevent duplicate execution within 2000ms
  const nowTime = now.getTime();
  const signature = `${entry.action || ""}|${entry.entity || ""}|${entry.description || ""}|${userEmail}`;
  if (signature === lastActivitySignature && nowTime - lastActivityTime < 2000) {
    const existing = getSystemActivityLogs();
    return existing[0] || ({} as SystemActivityLog);
  }
  lastActivitySignature = signature;
  lastActivityTime = nowTime;

  const newLog: SystemActivityLog = {
    id: entry.id || `live-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    action: entry.action || "UPDATE",
    entity: entry.entity || "System",
    description: entry.description || "Activity recorded in CRM",
    details: entry.details,
    metadata: entry.metadata,
    userName,
    userEmail,
    userRole,
    userId: entry.userId || user?.id,
    userAvatar: user?.profilePhoto,
    ipAddress: entry.ipAddress || specs.ipAddress,
    deviceType: entry.deviceType || specs.deviceType,
    os: entry.os || specs.os,
    browser: entry.browser || specs.browser,
    resolution: entry.resolution || specs.resolution,
    deviceSpecs: entry.deviceSpecs || specs.deviceSpecs,
    timestamp: entry.timestamp || formatActivityTimestamp(now),
    isoTimestamp: entry.isoTimestamp || now.toISOString(),
    branchId: entry.branchId || user?.branchId,
    branchName,
  };

  if (typeof window !== "undefined") {
    try {
      const existing = getSystemActivityLogs();
      const updated = deduplicateActivityLogs([newLog, ...existing]).slice(0, 300); // Keep latest 300 activities
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));

      // Dispatch custom event so UI immediately updates
      window.dispatchEvent(
        new CustomEvent("crm_activity_logged", {
          detail: newLog,
        })
      );
    } catch (e) {
      console.warn("Error saving activity log:", e);
    }

    // Post to backend asynchronously with structured details
    try {
      const token = useCRMStore.getState().token;
      fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/users/activity/record`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          action: `${newLog.action} • ${newLog.entity}`,
          details: `${newLog.description} ::: ${newLog.details || ""} ::: Device: ${newLog.deviceSpecs} ::: LocalId: ${newLog.id}`,
          ipAddress: newLog.ipAddress,
        }),
      }).catch(() => {});
    } catch {}
  }

  return newLog;
}
