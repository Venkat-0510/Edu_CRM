"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  clearDashboardApiCache,
  fetchDashboardConfig,
  updateDashboardPreferences,
} from "../services/dashboard-api.service";
import {
  DashboardConfigPayload,
  DashboardDatePreset,
  DashboardLayoutItemInput,
  UpdateDashboardPreferencesInput,
} from "../types/dashboard.types";

interface UseDashboardConfigOptions {
  enabled?: boolean;
}

export function useDashboardConfig({ enabled = true }: UseDashboardConfigOptions = {}) {
  const [config, setConfig] = useState<DashboardConfigPayload | null>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(enabled));
  const [error, setError] = useState<string | null>(null);
  const [savingPreferences, setSavingPreferences] = useState<boolean>(false);

  const abortRef = useRef<AbortController | null>(null);
  const seqRef = useRef(0);
  const hasConfigRef = useRef(false);

  const loadConfig = useCallback(
    async (forceRefresh = false) => {
      if (!enabled) {
        setLoading(false);
        return null;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      const reqId = ++seqRef.current;

      setLoading((prev) => prev || !hasConfigRef.current);
      setError(null);

      try {
        const result = await fetchDashboardConfig({
          signal: controller.signal,
          forceRefresh,
        });
        if (controller.signal.aborted || reqId !== seqRef.current) return null;
        hasConfigRef.current = true;
        setConfig(result);
        return result;
      } catch (err: unknown) {
        const errName = err instanceof Error ? err.name : undefined;
        const errMsg = err instanceof Error ? err.message : undefined;
        if (errName === "AbortError" || controller.signal.aborted) return null;
        if (reqId !== seqRef.current) return null;
        setError(errMsg || "Failed to load dashboard configuration");
        return null;
      } finally {
        if (reqId === seqRef.current) {
          setLoading(false);
        }
      }
    },
    [enabled],
  );

  useEffect(() => {
    if (!enabled) {
      abortRef.current?.abort();
      hasConfigRef.current = false;
      setConfig(null);
      setLoading(false);
      return;
    }

    loadConfig(false);
    return () => {
      abortRef.current?.abort();
    };
  }, [enabled, loadConfig]);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;
    const handlePermChange = () => {
      clearDashboardApiCache();
      loadConfig(true);
    };
    window.addEventListener("user_permissions_updated", handlePermChange);
    window.addEventListener("crm_user_role_updated", handlePermChange);
    return () => {
      window.removeEventListener("user_permissions_updated", handlePermChange);
      window.removeEventListener("crm_user_role_updated", handlePermChange);
    };
  }, [enabled, loadConfig]);

  const savePreferences = useCallback(
    async (input: {
      layout?: DashboardLayoutItemInput[];
      defaultDateRange?: DashboardDatePreset;
    }): Promise<DashboardConfigPayload | null> => {
      if (!config) return null;
      setSavingPreferences(true);
      try {
        const authorizedMap = new Map(config.widgets.map((w) => [w.key, w]));
        const sanitizedLayout = input.layout
          ?.filter((item) => authorizedMap.has(item.widgetKey))
          .map((item, idx) => {
            const def = authorizedMap.get(item.widgetKey)!;
            const validSize =
              item.size && def.supportedSizes.includes(item.size)
                ? item.size
                : def.size;
            return {
              widgetKey: item.widgetKey,
              visible: def.customizable ? Boolean(item.visible) : def.defaultVisible,
              order: Number.isFinite(item.order) ? item.order : idx + 1,
              size: validSize,
            };
          });

        const payload: UpdateDashboardPreferencesInput = {};
        if (sanitizedLayout !== undefined) payload.layout = sanitizedLayout;
        if (input.defaultDateRange) payload.defaultDateRange = input.defaultDateRange;

        const updated = await updateDashboardPreferences(payload);
        setConfig(updated);
        return updated;
      } finally {
        setSavingPreferences(false);
      }
    },
    [config],
  );

  const resetPreferences = useCallback(async (): Promise<DashboardConfigPayload | null> => {
    setSavingPreferences(true);
    try {
      const updated = await updateDashboardPreferences({ resetToDefault: true });
      setConfig(updated);
      return updated;
    } finally {
      setSavingPreferences(false);
    }
  }, []);

  return {
    config,
    loading,
    error,
    reloadConfig: () => loadConfig(true),
    savingPreferences,
    savePreferences,
    resetPreferences,
  };
}

