import { useCRMStore } from '@/store/use-crm-store';

export function getAuthToken(): string | null {
  try {
    const storeToken = useCRMStore.getState().token;
    if (storeToken) return storeToken;
  } catch {
    // Store may not be ready during SSR/bootstrap
  }
  if (typeof window !== 'undefined') {
    return localStorage.getItem('token');
  }
  return null;
}

export function getAuthHeaders(extra?: HeadersInit): Record<string, string> {
  const token = getAuthToken();
  const merged: Record<string, string> = {};

  if (extra instanceof Headers) {
    extra.forEach((value, key) => {
      merged[key] = value;
    });
  } else if (Array.isArray(extra)) {
    extra.forEach(([key, value]) => {
      merged[key] = value;
    });
  } else if (extra) {
    Object.assign(merged, extra);
  }

  if (token && !merged.Authorization && !merged.authorization) {
    merged.Authorization = `Bearer ${token}`;
  }
  return merged;
}

export async function apiFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const headers = getAuthHeaders(init.headers);
  const response = await fetch(input, {
    ...init,
    headers,
  });

  if (response.status === 401 && typeof window !== 'undefined') {
    const urlStr =
      typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    if (!urlStr.includes('/auth/login')) {
      try {
        useCRMStore.getState().logout();
      } catch {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      }
    }
  }

  return response;
}
