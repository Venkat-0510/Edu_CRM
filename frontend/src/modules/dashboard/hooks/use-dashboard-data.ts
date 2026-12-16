"use client";

import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import {
  fetchDashboardActivities,
  fetchDashboardSummary,
  fetchDashboardTasks,
  fetchDashboardWidget,
  invalidateDashboardApiCache,
} from "../services/dashboard-api.service";
import {
  DashboardActivitiesResponse,
  DashboardConfigPayload,
  DashboardDateFilterValue,
  DashboardSectionType,
  DashboardSummaryResponse,
  DashboardTasksResponse,
  DashboardWidgetDataResult,
} from "../types/dashboard.types";
import { validateCustomDateRange } from "../utils/dashboard-format";

interface UseDashboardDataOptions {
  config: DashboardConfigPayload | null;
  enabled?: boolean;
}

export function useDashboardData({ config, enabled = true }: UseDashboardDataOptions) {
  const [dateFilter, setDateFilter] = useState<DashboardDateFilterValue>({
    dateRange: "this_month",
  });
  const [dateInitialized, setDateInitialized] = useState(false);

  const [summary, setSummary] = useState<DashboardSummaryResponse | null>(null);
  const [activities, setActivities] = useState<DashboardActivitiesResponse | null>(null);
  const [tasks, setTasks] = useState<DashboardTasksResponse | null>(null);

  const [summaryLoading, setSummaryLoading] = useState(false);
  const [activitiesLoading, setActivitiesLoading] = useState(false);
  const [tasksLoading, setTasksLoading] = useState(false);

  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [activitiesError, setActivitiesError] = useState<string | null>(null);
  const [tasksError, setTasksError] = useState<string | null>(null);

  const [widgetLoadingMap, setWidgetLoadingMap] = useState<Record<string, boolean>>({});
  const [widgetErrorMap, setWidgetErrorMap] = useState<Record<string, string>>({});
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date | null>(null);

  const mainAbortRef = useRef<AbortController | null>(null);
  const seqRef = useRef(0);
  const inFlightWidgetsRef = useRef<Set<string>>(new Set());
  const dateFilterRef = useRef(dateFilter);
  dateFilterRef.current = dateFilter;

  // Sync initial defaultDateRange once config arrives
  useEffect(() => {
    if (!config) {
      setDateInitialized(false);
      return;
    }
    if (!dateInitialized) {
      setDateFilter({ dateRange: config.defaultDateRange || "this_month" });
      setDateInitialized(true);
    }
  }, [config, dateInitialized]);

  const canFetchDynamicData = Boolean(
    enabled &&
      config &&
      config.dashboardType === "DYNAMIC" &&
      config.hasAnyModuleAccess &&
      dateInitialized,
  );

  const authorizedWidgetKeySet = useMemo(
    () => new Set((config?.widgets || []).map((w) => w.key)),
    [config],
  );

  const visibleWidgetsByKey = useMemo(
    () => new Map((config?.widgets || []).map((w) => [w.key, w])),
    [config],
  );

  const hasActivitiesAccess = useMemo(
    () =>
      Boolean(
        canFetchDynamicData &&
          (config?.authorizedActivitySources?.length || 0) > 0 &&
          visibleWidgetsByKey.get("dashboard.recent_activities")?.visible !== false,
      ),
    [canFetchDynamicData, config?.authorizedActivitySources, visibleWidgetsByKey],
  );

  const hasTasksAccess = useMemo(
    () =>
      Boolean(
        canFetchDynamicData &&
          (config?.authorizedTaskCategories?.length || 0) > 0 &&
          visibleWidgetsByKey.get("dashboard.pending_tasks")?.visible !== false,
      ),
    [canFetchDynamicData, config?.authorizedTaskCategories, visibleWidgetsByKey],
  );

  const loadAllSections = useCallback(
    async (filterToUse: DashboardDateFilterValue, forceRefresh = false) => {
      if (!canFetchDynamicData) {
        mainAbortRef.current?.abort();
        setSummary(null);
        setActivities(null);
        setTasks(null);
        setSummaryLoading(false);
        setActivitiesLoading(false);
        setTasksLoading(false);
        return;
      }

      const rangeError = validateCustomDateRange(filterToUse);
      if (rangeError) {
        setSummaryError(rangeError);
        return;
      }

      mainAbortRef.current?.abort();
      const controller = new AbortController();
      mainAbortRef.current = controller;
      const reqId = ++seqRef.current;

      setSummaryLoading(true);
      setSummaryError(null);
      if (hasActivitiesAccess) {
        setActivitiesLoading(true);
        setActivitiesError(null);
      } else {
        setActivities({ items: [], authorizedSources: [], dateWindow: { preset: filterToUse.dateRange, timezone: "Asia/Kolkata", startDate: "", endDate: "" } });
        setActivitiesLoading(false);
      }

      if (hasTasksAccess) {
        setTasksLoading(true);
        setTasksError(null);
      } else {
        setTasks({ items: [], authorizedCategories: [], unavailableCategories: [] });
        setTasksLoading(false);
      }

      const summaryPromise = fetchDashboardSummary(filterToUse, {
        signal: controller.signal,
        forceRefresh,
      })
        .then((res) => {
          if (controller.signal.aborted || reqId !== seqRef.current) return;
          setSummary(res);
          setWidgetErrorMap({});
          setLastUpdatedAt(new Date());
        })
        .catch((err: any) => {
          if (err?.name === "AbortError" || controller.signal.aborted) return;
          if (reqId !== seqRef.current) return;
          setSummaryError(err?.message || "Failed to load dashboard metrics");
        })
        .finally(() => {
          if (reqId === seqRef.current) setSummaryLoading(false);
        });

      const activitiesPromise = hasActivitiesAccess
        ? fetchDashboardActivities(filterToUse, {
            limit: 15,
            signal: controller.signal,
            forceRefresh,
          })
            .then((res) => {
              if (controller.signal.aborted || reqId !== seqRef.current) return;
              setActivities(res);
            })
            .catch((err: any) => {
              if (err?.name === "AbortError" || controller.signal.aborted) return;
              if (reqId !== seqRef.current) return;
              setActivitiesError(err?.message || "Failed to load recent activities");
            })
            .finally(() => {
              if (reqId === seqRef.current) setActivitiesLoading(false);
            })
        : Promise.resolve();

      const tasksPromise = hasTasksAccess
        ? fetchDashboardTasks({
            limit: 20,
            signal: controller.signal,
            forceRefresh,
          })
            .then((res) => {
              if (controller.signal.aborted || reqId !== seqRef.current) return;
              setTasks(res);
            })
            .catch((err: any) => {
              if (err?.name === "AbortError" || controller.signal.aborted) return;
              if (reqId !== seqRef.current) return;
              setTasksError(err?.message || "Failed to load pending tasks");
            })
            .finally(() => {
              if (reqId === seqRef.current) setTasksLoading(false);
            })
        : Promise.resolve();

      await Promise.all([summaryPromise, activitiesPromise, tasksPromise]);
    },
    [canFetchDynamicData, hasActivitiesAccess, hasTasksAccess],
  );

  useEffect(() => {
    loadAllSections(dateFilter, false);
    return () => {
      mainAbortRef.current?.abort();
    };
  }, [loadAllSections, dateFilter]);

  const refreshWidget = useCallback(
    async (widgetKey: string, forceRefresh = true) => {
      if (!canFetchDynamicData || !authorizedWidgetKeySet.has(widgetKey)) {
        return;
      }
      if (inFlightWidgetsRef.current.has(widgetKey)) {
        return;
      }

      inFlightWidgetsRef.current.add(widgetKey);
      setWidgetLoadingMap((prev) => ({ ...prev, [widgetKey]: true }));
      setWidgetErrorMap((prev) => {
        if (!prev[widgetKey]) return prev;
        const copy = { ...prev };
        delete copy[widgetKey];
        return copy;
      });

      const requestedFilter = dateFilterRef.current;

      try {
        const res = await fetchDashboardWidget(widgetKey, requestedFilter, {
          forceRefresh,
        });

        // Prevent stale widget responses from overwriting newer date filter selections
        if (
          dateFilterRef.current.dateRange !== requestedFilter.dateRange ||
          dateFilterRef.current.startDate !== requestedFilter.startDate ||
          dateFilterRef.current.endDate !== requestedFilter.endDate
        ) {
          return;
        }

        const updatedWidget: DashboardWidgetDataResult = res.widget;
        setSummary((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            widgetsByKey: {
              ...prev.widgetsByKey,
              [widgetKey]: updatedWidget,
            },
            kpis:
              updatedWidget.type === "kpi"
                ? prev.kpis.some((k) => k.key === widgetKey)
                  ? prev.kpis.map((k) => (k.key === widgetKey ? updatedWidget : k))
                  : [...prev.kpis, updatedWidget]
                : prev.kpis,
            charts:
              updatedWidget.type === "chart"
                ? prev.charts.some((c) => c.key === widgetKey)
                  ? prev.charts.map((c) => (c.key === widgetKey ? updatedWidget : c))
                  : [...prev.charts, updatedWidget]
                : prev.charts,
          };
        });
        setLastUpdatedAt(new Date());
      } catch (err: any) {
        setWidgetErrorMap((prev) => ({
          ...prev,
          [widgetKey]: err?.message || "Failed to refresh widget",
        }));
      } finally {
        inFlightWidgetsRef.current.delete(widgetKey);
        setWidgetLoadingMap((prev) => ({ ...prev, [widgetKey]: false }));
      }
    },
    [canFetchDynamicData, authorizedWidgetKeySet],
  );

  // Lazy-fetch any newly toggled visible kpi/chart widget not yet present in widgetsByKey
  useEffect(() => {
    if (!canFetchDynamicData || !summary || summaryLoading) return;
    const missingVisible = (config?.widgets || []).filter(
      (w) =>
        w.visible &&
        (w.type === "kpi" || w.type === "chart") &&
        !summary.widgetsByKey[w.key] &&
        !inFlightWidgetsRef.current.has(w.key) &&
        !widgetErrorMap[w.key],
    );
    if (missingVisible.length > 0) {
      missingVisible.forEach((w) => {
        refreshWidget(w.key, false);
      });
    }
  }, [canFetchDynamicData, config?.widgets, summary, summaryLoading, widgetErrorMap, refreshWidget]);

  const handleTargetedInvalidation = useCallback(
    async (widgetKeys: string[], sections: DashboardSectionType[]) => {
      if (!canFetchDynamicData) return;

      invalidateDashboardApiCache({ widgetKeys, sections });

      // Refresh ONLY visible & authorized KPI/Chart widgets affected by event
      const visibleWidgetRefreshTargets = widgetKeys.filter((k) => {
        const w = visibleWidgetsByKey.get(k);
        return Boolean(w && w.visible && (w.type === "kpi" || w.type === "chart"));
      });

      const ops: Promise<any>[] = visibleWidgetRefreshTargets.map((k) =>
        refreshWidget(k, true),
      );

      if (sections.includes("activities") && hasActivitiesAccess) {
        const reqFilter = dateFilterRef.current;
        setActivitiesLoading(true);
        ops.push(
          fetchDashboardActivities(reqFilter, { limit: 15, forceRefresh: true })
            .then((res) => {
              if (dateFilterRef.current.dateRange === reqFilter.dateRange) {
                setActivities(res);
                setActivitiesError(null);
              }
            })
            .catch((err: any) => {
              setActivitiesError(err?.message || "Failed to refresh activities");
            })
            .finally(() => setActivitiesLoading(false)),
        );
      }

      if (sections.includes("tasks") && hasTasksAccess) {
        setTasksLoading(true);
        ops.push(
          fetchDashboardTasks({ limit: 20, forceRefresh: true })
            .then((res) => {
              setTasks(res);
              setTasksError(null);
            })
            .catch((err: any) => {
              setTasksError(err?.message || "Failed to refresh tasks");
            })
            .finally(() => setTasksLoading(false)),
        );
      }

      await Promise.all(ops);
      setLastUpdatedAt(new Date());
    },
    [canFetchDynamicData, visibleWidgetsByKey, hasActivitiesAccess, hasTasksAccess, refreshWidget],
  );

  const changeDateFilter = useCallback((nextFilter: DashboardDateFilterValue) => {
    setDateInitialized(true);
    setDateFilter(nextFilter);
  }, []);

  const rangeValidationError = validateCustomDateRange(dateFilter);
  const initialSummaryPending = Boolean(
    enabled &&
      config &&
      config.dashboardType === "DYNAMIC" &&
      config.hasAnyModuleAccess &&
      !summary &&
      !summaryError &&
      !rangeValidationError,
  );

  return {
    dateFilter,
    changeDateFilter,
    summary,
    activities,
    tasks,
    summaryLoading: summaryLoading || initialSummaryPending,
    activitiesLoading:
      activitiesLoading ||
      Boolean(
        initialSummaryPending &&
          (config?.authorizedActivitySources?.length || 0) > 0,
      ),
    tasksLoading:
      tasksLoading ||
      Boolean(
        initialSummaryPending &&
          (config?.authorizedTaskCategories?.length || 0) > 0,
      ),
    summaryError,
    activitiesError,
    tasksError,
    widgetLoadingMap,
    widgetErrorMap,
    lastUpdatedAt,
    refreshAll: () => {
      invalidateDashboardApiCache({ all: true });
      return loadAllSections(dateFilterRef.current, true);
    },
    refreshWidget,
    refreshActivities: () => {
      if (!hasActivitiesAccess) return;
      setActivitiesLoading(true);
      fetchDashboardActivities(dateFilterRef.current, { limit: 15, forceRefresh: true })
        .then((res) => {
          setActivities(res);
          setActivitiesError(null);
        })
        .catch((err: any) => setActivitiesError(err?.message || "Failed to load activities"))
        .finally(() => setActivitiesLoading(false));
    },
    refreshTasks: () => {
      if (!hasTasksAccess) return;
      setTasksLoading(true);
      fetchDashboardTasks({ limit: 20, forceRefresh: true })
        .then((res) => {
          setTasks(res);
          setTasksError(null);
        })
        .catch((err: any) => setTasksError(err?.message || "Failed to load tasks"))
        .finally(() => setTasksLoading(false));
    },
    handleTargetedInvalidation,
  };
}

