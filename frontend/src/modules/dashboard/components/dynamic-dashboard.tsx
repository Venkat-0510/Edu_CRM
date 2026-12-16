"use client";

import React, { useMemo, useState } from "react";
import { toast } from "sonner";
import { useCRMStore } from "@/store/use-crm-store";
import { useDashboardConfig } from "../hooks/use-dashboard-config";
import { useDashboardData } from "../hooks/use-dashboard-data";
import { useDashboardSocket } from "../hooks/use-dashboard-socket";
import { DashboardHeader } from "./dashboard-header";
import { DashboardWidgetGrid } from "./dashboard-widget-grid";
import { DashboardRestrictedState } from "./dashboard-restricted-state";
import { DashboardErrorState } from "./dashboard-error-state";
import { DashboardWidgetSkeleton } from "./dashboard-widget-skeleton";
import { DashboardLayoutEditor } from "./dashboard-layout-editor";
import { filterDisplayWidgets } from "../utils/dashboard-format";
import {
  DashboardDatePreset,
  DashboardLayoutItemInput,
} from "../types/dashboard.types";

export function DynamicDashboard() {
  const user = useCRMStore((state) => state.user);
  const [layoutEditorOpen, setLayoutEditorOpen] = useState(false);

  const {
    config,
    loading: configLoading,
    error: configError,
    reloadConfig,
    savingPreferences,
    savePreferences,
    resetPreferences,
  } = useDashboardConfig({ enabled: true });

  const {
    dateFilter,
    changeDateFilter,
    summary,
    activities,
    tasks,
    summaryLoading,
    activitiesLoading,
    tasksLoading,
    summaryError,
    activitiesError,
    tasksError,
    widgetLoadingMap,
    widgetErrorMap,
    lastUpdatedAt,
    refreshAll,
    refreshWidget,
    refreshActivities,
    refreshTasks,
    handleTargetedInvalidation,
  } = useDashboardData({
    config,
    enabled: Boolean(config?.dashboardType === "DYNAMIC"),
  });

  const displayWidgets = useMemo(
    () => filterDisplayWidgets(config?.widgets),
    [config?.widgets],
  );

  const authorizedWidgetKeys = useMemo(
    () => displayWidgets.map((w) => w.key),
    [displayWidgets],
  );

  const { connected: socketConnected } = useDashboardSocket({
    enabled: Boolean(
      config?.dashboardType === "DYNAMIC" && config.hasAnyModuleAccess,
    ),
    authorizedWidgetKeys,
    onInvalidate: handleTargetedInvalidation,
  });

  const userName = user
    ? `${user.firstName || ""} ${user.lastName || ""}`.trim() ||
      user.name ||
      user.email ||
      "User"
    : "User";

  const roleLabel =
    user?.permissionTemplate?.name ||
    user?.roleTemplate ||
    user?.designation ||
    user?.role ||
    "Staff";

  if (configLoading && !config) {
    return (
      <div className="space-y-5 max-w-[1600px] mx-auto w-full">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 h-24 animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="lg:col-span-3">
              <DashboardWidgetSkeleton type="kpi" />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-6">
            <DashboardWidgetSkeleton type="chart" />
          </div>
          <div className="lg:col-span-6">
            <DashboardWidgetSkeleton type="chart" />
          </div>
        </div>
      </div>
    );
  }

  if (configError && !config) {
    return (
      <div className="max-w-3xl mx-auto py-8">
        <DashboardErrorState
          title="Unable to load dashboard configuration"
          message={configError}
          onRetry={reloadConfig}
        />
      </div>
    );
  }

  if (!config) {
    return null;
  }

  if (!config.hasAnyModuleAccess && config.emptyState) {
    return (
      <DashboardRestrictedState
        emptyState={config.emptyState}
        onRetry={reloadConfig}
      />
    );
  }

  const handleSaveLayout = async (input: {
    layout: DashboardLayoutItemInput[];
    defaultDateRange: DashboardDatePreset;
  }) => {
    const updated = await savePreferences(input);
    if (updated?.defaultDateRange) {
      changeDateFilter({ dateRange: updated.defaultDateRange });
    }
    toast.success("Dashboard layout saved.");
  };

  const handleResetLayout = async () => {
    const updated = await resetPreferences();
    if (updated?.defaultDateRange) {
      changeDateFilter({ dateRange: updated.defaultDateRange });
    }
    toast.success("Dashboard layout reset to defaults.");
  };

  return (
    <div
      className="space-y-5 max-w-[1600px] mx-auto w-full min-w-0"
      data-testid="dynamic-dashboard"
    >
      <DashboardHeader
        userName={userName}
        roleLabel={roleLabel}
        scope={summary?.scope}
        dateWindow={summary?.dateWindow}
        dateFilter={dateFilter}
        supportedRanges={config.supportedDateRanges}
        lastUpdatedAt={lastUpdatedAt}
        refreshing={summaryLoading || activitiesLoading || tasksLoading}
        socketConnected={socketConnected}
        canCustomize={displayWidgets.length > 0}
        onDateChange={changeDateFilter}
        onRefresh={refreshAll}
        onOpenLayoutEditor={() => setLayoutEditorOpen(true)}
      />

      {summaryError && !summary ? (
        <DashboardErrorState
          title="Unable to aggregate dashboard metrics"
          message={summaryError}
          onRetry={refreshAll}
        />
      ) : (
        <DashboardWidgetGrid
          widgets={displayWidgets}
          widgetsByKey={summary?.widgetsByKey || {}}
          dateWindow={summary?.dateWindow}
          summaryLoading={summaryLoading}
          widgetLoadingMap={widgetLoadingMap}
          widgetErrorMap={widgetErrorMap}
          activitiesData={activities}
          activitiesLoading={activitiesLoading}
          activitiesError={activitiesError}
          tasksData={tasks}
          tasksLoading={tasksLoading}
          tasksError={tasksError}
          onRefreshWidget={(key) => refreshWidget(key, true)}
          onRefreshActivities={refreshActivities}
          onRefreshTasks={refreshTasks}
          onOpenLayoutEditor={() => setLayoutEditorOpen(true)}
        />
      )}

      <DashboardLayoutEditor
        open={layoutEditorOpen}
        widgets={displayWidgets}
        defaultDateRange={config.defaultDateRange}
        supportedDateRanges={config.supportedDateRanges}
        saving={savingPreferences}
        onClose={() => setLayoutEditorOpen(false)}
        onSave={handleSaveLayout}
        onReset={handleResetLayout}
      />
    </div>
  );
}

