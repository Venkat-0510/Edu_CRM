import { apiFetch, getAuthToken } from "@/lib/api-client";

export type RolesCacheResource =
  | "system-modules"
  | "permission-templates"
  | "users"
  | "branches";

export const ROLES_API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}`;

export const DEFAULT_ROLES_CACHE_TTL_MS = 45_000;

interface CacheEntry {
  data: unknown;
  fetchedAt: number;
}

const valueCache = new Map<RolesCacheResource, CacheEntry>();
const inFlightRequests = new Map<RolesCacheResource, Promise<unknown>>();
const resourceGeneration = new Map<RolesCacheResource, number>();

let activeToken: string | null = null;

function ensureTokenScope(): string | null {
  const token = getAuthToken();
  if (!token) {
    if (activeToken !== null || valueCache.size > 0 || inFlightRequests.size > 0) {
      clearRolesCache();
    }
    activeToken = null;
    return null;
  }

  if (activeToken !== null && activeToken !== token) {
    // Drop cached admin data immediately if the authenticated session changed.
    clearRolesCache();
  }
  activeToken = token;
  return token;
}

function nextGeneration(resource: RolesCacheResource): number {
  const next = (resourceGeneration.get(resource) ?? 0) + 1;
  resourceGeneration.set(resource, next);
  return next;
}

export function clearRolesCache(): void {
  valueCache.clear();
  inFlightRequests.clear();
  (["system-modules", "permission-templates", "users", "branches"] as RolesCacheResource[]).forEach(
    (resource) => {
      nextGeneration(resource);
    }
  );
  activeToken = null;
}

export function invalidateRolesCache(resources?: RolesCacheResource[]): void {
  if (!resources || resources.length === 0) {
    clearRolesCache();
    return;
  }
  for (const resource of resources) {
    valueCache.delete(resource);
    inFlightRequests.delete(resource);
    nextGeneration(resource);
  }
}

export function getCachedRolesData<T>(
  resource: RolesCacheResource,
  ttlMs: number = DEFAULT_ROLES_CACHE_TTL_MS
): T | null {
  if (!ensureTokenScope()) return null;
  const entry = valueCache.get(resource);
  if (!entry) return null;
  if (Date.now() - entry.fetchedAt > ttlMs) {
    return null;
  }
  return entry.data as T;
}

export interface FetchRolesCacheOptions {
  forceRefresh?: boolean;
  ttlMs?: number;
}

export async function fetchRolesResourceCached<T>(
  resource: RolesCacheResource,
  fetcher: () => Promise<T>,
  options: FetchRolesCacheOptions = {}
): Promise<T> {
  const { forceRefresh = false, ttlMs = DEFAULT_ROLES_CACHE_TTL_MS } = options;
  const token = ensureTokenScope();

  if (!token) {
    return fetcher();
  }

  if (!forceRefresh) {
    const cached = getCachedRolesData<T>(resource, ttlMs);
    if (cached !== null) {
      return cached;
    }

    const existingInFlight = inFlightRequests.get(resource);
    if (existingInFlight) {
      return existingInFlight as Promise<T>;
    }
  } else {
    valueCache.delete(resource);
    inFlightRequests.delete(resource);
  }

  const gen = nextGeneration(resource);

  let requestPromise: Promise<T> | undefined;
  requestPromise = (async () => {
    try {
      const result = await fetcher();
      // Only populate cache if the token didn't change and the entry wasn't invalidated while in flight.
      if (
        getAuthToken() === token &&
        (resourceGeneration.get(resource) ?? 0) === gen
      ) {
        valueCache.set(resource, {
          data: result,
          fetchedAt: Date.now(),
        });
      }
      return result;
    } finally {
      if (inFlightRequests.get(resource) === requestPromise) {
        inFlightRequests.delete(resource);
      }
    }
  })();

  inFlightRequests.set(resource, requestPromise);
  return requestPromise;
}

interface ApiItemsEnvelope<T> {
  success?: boolean;
  data?: {
    items?: T[];
  };
}

export async function fetchRolesEndpointItems<T>(
  resource: RolesCacheResource,
  pathWithQuery: string,
  options?: FetchRolesCacheOptions
): Promise<{ ok: boolean; items: T[] }> {
  return fetchRolesResourceCached<{ ok: boolean; items: T[] }>(
    resource,
    async () => {
      const res = await apiFetch(`${ROLES_API_BASE_URL}${pathWithQuery}`).catch(() => null);
      if (!res || !res.ok) {
        return { ok: false, items: [] };
      }
      const json = (await res.json().catch(() => null)) as ApiItemsEnvelope<T> | null;
      const items = json?.success && Array.isArray(json.data?.items) ? json.data.items : [];
      return { ok: true, items };
    },
    options
  );
}

