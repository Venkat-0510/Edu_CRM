"use client";

import { apiFetch } from "@/lib/api-client";
import { useCRMStore } from "@/store/use-crm-store";
import {
  DashboardActivitiesResponse,
  DashboardConfigPayload,
  DashboardDateFilterValue,
  DashboardSectionType,
  DashboardSingleWidgetResponse,
  DashboardSummaryResponse,
  DashboardTasksResponse,
  UpdateDashboardPreferencesInput,
} from "../types/dashboard.types";

const CACHE_TTL_MS = 30_000;
const MAX_CACHE_ENTRIES = 200;

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
  tags: string[];
}

const cacheStore = new Map<string, CacheEntry<any>>();
const inFlightStore = new Map<string, Promise<any>>();

let listenersRegistered = false;

function ensureCacheResetListeners() {
  if (listenersRegistered || typeof window === "undefined") return;
  listenersRegistered = true;

  const handleClear = () => clearDashboardApiCache();
  window.addEventListener("crm_user_logged_out", handleClear);
  window.addEventListener("user_permissions_updated", handleClear);
  window.addEventListener("crm_user_role_updated", handleClear);
}

export function getDashboardApiBaseUrl(): string {
  if (typeof window !== "undefined") {
    const isLocalhost =
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";
    const useDevMode =
      isLocalhost || localStorage.getItem("system_use_ngrok") !== "true";
    const envNgrok = process.env.NEXT_PUBLIC_NGROK_URL || "";
    const ngrokUrl = localStorage.getItem("system_ngrok_url") || envNgrok;

    if (!useDevMode && ngrokUrl) {
      return `${ngrokUrl.replace(/\/$/, "")}/api/v1`;
    }
  }
  return process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}`;
}

function getUserScopePrefix(): string {
  try {
    const user = useCRMStore.getState().user;
    return [
      user?.id || user?.sub || "anon",
      user?.organizationId || "no-org",
      user?.branchId || "no-branch",
      user?.permissionTemplateId || user?.permissionTemplate?.id || user?.designation || "",
    ].join(":");
  } catch {
    return "anon";
  }
}

export function clearDashboardApiCache(): void {
  cacheStore.clear();
  inFlightStore.clear();
}

export function invalidateDashboardApiCache(options?: {
  widgetKeys?: string[];
  sections?: DashboardSectionType[];
  all?: boolean;
}): void {
  if (!options || options.all) {
    cacheStore.clear();
    return;
  }

  const targetTags = new Set<string>();
  for (const key of options.widgetKeys || []) {
    targetTags.add(`widget:${key}`);
  }
  for (const sec of options.sections || []) {
    targetTags.add(`section:${sec}`);
  }

  if (targetTags.size === 0) return;

  for (const [cacheKey, entry] of cacheStore.entries()) {
    if (entry.tags.some((t) => targetTags.has(t))) {
      cacheStore.delete(cacheKey);
    }
  }
}

function setCacheEntry<T>(key: string, data: T, tags: string[]): void {
  if (cacheStore.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = cacheStore.keys().next().value;
    if (oldestKey) cacheStore.delete(oldestKey);
  }
  cacheStore.set(key, {
    data,
    expiresAt: Date.now() + CACHE_TTL_MS,
    tags,
  });
}

function getCacheEntry<T>(key: string): T | null {
  const existing = cacheStore.get(key);
  if (!existing) return null;
  if (existing.expiresAt <= Date.now()) {
    cacheStore.delete(key);
    return null;
  }
  return existing.data as T;
}

export function buildDateQueryParams(
  filter?: Partial<DashboardDateFilterValue>,
  extra?: Record<string, string | number | undefined>,
): string {
  const params = new URLSearchParams();
  if (filter?.dateRange) {
    params.set("dateRange", filter.dateRange);
  }
  if (filter?.dateRange === "custom" && filter.startDate && filter.endDate) {
    params.set("startDate", filter.startDate);
    params.set("endDate", filter.endDate);
  }
  if (extra) {
    for (const [k, v] of Object.entries(extra)) {
      if (v !== undefined && v !== null && String(v).trim() !== "") {
        params.set(k, String(v));
      }
    }
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

async function fetchJson<T>(
  url: string,
  cacheKey: string,
  tags: string[],
  options?: {
    signal?: AbortSignal;
    forceRefresh?: boolean;
  },
): Promise<T> {
  ensureCacheResetListeners();

  if (!options?.forceRefresh) {
    const cached = getCacheEntry<T>(cacheKey);
    if (cached !== null) {
      return cached;
    }
  }

  const canDedupe = !options?.forceRefresh && !options?.signal;
  if (canDedupe && inFlightStore.has(cacheKey)) {
    return inFlightStore.get(cacheKey)!;
  }

  const execPromise = (async () => {
    const res = await apiFetch(url, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
      signal: options?.signal,
    });

    const payload = await res.json().catch(() => null);
    if (!res.ok) {
      const msg =
        (Array.isArray(payload?.message) ? payload.message[0] : payload?.message) ||
        `Request failed (${res.status})`;
      const err: any = new Error(msg);
      err.status = res.status;
      throw err;
    }

    const result = (payload?.data !== undefined ? payload.data : payload) as T;
    setCacheEntry(cacheKey, result, tags);
    return result;
  })();

  if (canDedupe) {
    inFlightStore.set(cacheKey, execPromise);
    try {
      return await execPromise;
    } finally {
      inFlightStore.delete(cacheKey);
    }
  }

  return execPromise;
}

export async function fetchDashboardConfig(options?: {
  signal?: AbortSignal;
  forceRefresh?: boolean;
}): Promise<DashboardConfigPayload> {
  const baseUrl = getDashboardApiBaseUrl();
  const cacheKey = `${getUserScopePrefix()}|config`;
  return fetchJson<DashboardConfigPayload>(
    `${baseUrl}/dashboard/config`,
    cacheKey,
    ["config"],
    options,
  );
}

export async function updateDashboardPreferences(
  input: UpdateDashboardPreferencesInput,
): Promise<DashboardConfigPayload> {
  ensureCacheResetListeners();
  const baseUrl = getDashboardApiBaseUrl();
  const res = await apiFetch(`${baseUrl}/dashboard/preferences`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  const payload = await res.json().catch(() => null);
  if (!res.ok) {
    const msg =
      (Array.isArray(payload?.message) ? payload.message[0] : payload?.message) ||
      `Failed to save preferences (${res.status})`;
    const err: any = new Error(msg);
    err.status = res.status;
    throw err;
  }

  const config = (payload?.data !== undefined ? payload.data : payload) as DashboardConfigPayload;
  const cacheKey = `${getUserScopePrefix()}|config`;
  setCacheEntry(cacheKey, config, ["config"]);
  return config;
}

export async function fetchDashboardSummary(
  filter: DashboardDateFilterValue,
  options?: { signal?: AbortSignal; forceRefresh?: boolean },
): Promise<DashboardSummaryResponse> {
  const baseUrl = getDashboardApiBaseUrl();
  const qs = buildDateQueryParams(filter);
  const cacheKey = `${getUserScopePrefix()}|summary|${qs}`;
  return fetchJson<DashboardSummaryResponse>(
    `${baseUrl}/dashboard/summary${qs}`,
    cacheKey,
    ["section:kpis", "section:charts"],
    options,
  );
}

export async function fetchDashboardWidget(
  widgetKey: string,
  filter: DashboardDateFilterValue,
  options?: { signal?: AbortSignal; forceRefresh?: boolean },
): Promise<DashboardSingleWidgetResponse> {
  const baseUrl = getDashboardApiBaseUrl();
  const qs = buildDateQueryParams(filter);
  const cacheKey = `${getUserScopePrefix()}|widget:${widgetKey}|${qs}`;
  return fetchJson<DashboardSingleWidgetResponse>(
    `${baseUrl}/dashboard/widgets/${encodeURIComponent(widgetKey)}${qs}`,
    cacheKey,
    [`widget:${widgetKey}`, "section:kpis", "section:charts"],
    options,
  );
}

export async function fetchDashboardActivities(
  filter: DashboardDateFilterValue,
  options?: { limit?: number; signal?: AbortSignal; forceRefresh?: boolean },
): Promise<DashboardActivitiesResponse> {
  const baseUrl = getDashboardApiBaseUrl();
  const qs = buildDateQueryParams(filter, { limit: options?.limit ?? 15 });
  const cacheKey = `${getUserScopePrefix()}|activities|${qs}`;
  return fetchJson<DashboardActivitiesResponse>(
    `${baseUrl}/dashboard/activities${qs}`,
    cacheKey,
    ["section:activities", "widget:dashboard.recent_activities"],
    options,
  );
}

export async function fetchDashboardTasks(
  options?: { limit?: number; signal?: AbortSignal; forceRefresh?: boolean },
): Promise<DashboardTasksResponse> {
  const baseUrl = getDashboardApiBaseUrl();
  const qs = buildDateQueryParams(undefined, { limit: options?.limit ?? 20 });
  const cacheKey = `${getUserScopePrefix()}|tasks|${qs}`;
  return fetchJson<DashboardTasksResponse>(
    `${baseUrl}/dashboard/tasks${qs}`,
    cacheKey,
    ["section:tasks", "widget:dashboard.pending_tasks"],
    options,
  );
}

