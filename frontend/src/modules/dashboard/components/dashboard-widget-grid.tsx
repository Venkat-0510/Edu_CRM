"use client";

import React from "react";
import { cn } from "@/lib/utils";
import {
  ConfiguredDashboardWidget,
  DashboardActivitiesResponse,
  DashboardDateWindowMeta,
  DashboardTasksResponse,
  DashboardWidgetDataResult,
  DashboardWidgetSize,
} from "../types/dashboard.types";
import { filterDisplayWidgets } from "../utils/dashboard-format";
import { DashboardWidgetRenderer } from "./dashboard-widget-renderer";
import { DashboardWidgetSkeleton } from "./dashboard-widget-skeleton";
import { DashboardEmptyState } from "./dashboard-empty-state";

interface DashboardWidgetGridProps {
  widgets: ConfiguredDashboardWidget[];
  widgetsByKey: Record<string, DashboardWidgetDataResult>;
  dateWindow?: DashboardDateWindowMeta | null;
  summaryLoading?: boolean;
  widgetLoadingMap?: Record<string, boolean>;
  widgetErrorMap?: Record<string, string>;
  activitiesData?: DashboardActivitiesResponse | null;
  activitiesLoading?: boolean;
  activitiesError?: string | null;
  tasksData?: DashboardTasksResponse | null;
  tasksLoading?: boolean;
  tasksError?: string | null;
  onRefreshWidget?: (widgetKey: string) => void;
  onRefreshActivities?: () => void;
  onRefreshTasks?: () => void;
  onOpenLayoutEditor?: () => void;
}

const SIZE_COL_CLASSES: Record<DashboardWidgetSize, string> = {
  small: "col-span-1 sm:col-span-1 lg:col-span-3",
  medium: "col-span-1 sm:col-span-2 lg:col-span-6",
  large: "col-span-1 sm:col-span-2 lg:col-span-12",
  full: "col-span-1 sm:col-span-2 lg:col-span-12",
};

export function DashboardWidgetGrid({
  widgets,
  widgetsByKey,
  dateWindow,
  summaryLoading = false,
  widgetLoadingMap = {},
  widgetErrorMap = {},
  activitiesData = null,
  activitiesLoading = false,
  activitiesError = null,
  tasksData = null,
  tasksLoading = false,
  tasksError = null,
  onRefreshWidget,
  onRefreshActivities,
  onRefreshTasks,
  onOpenLayoutEditor,
}: DashboardWidgetGridProps) {
  const displayableWidgets = filterDisplayWidgets(widgets);
  const orderedVisible = [...displayableWidgets]
    .filter((w) => w.visible)
    .sort((a, b) => a.order - b.order);

  const kpiWidgets = orderedVisible.filter((w) => w.type === "kpi");
  const chartWidgets = orderedVisible.filter((w) => w.type === "chart");
  const feedWidgets = orderedVisible.filter(
    (w) => w.type === "activity" || w.type === "task",
  );

  if (orderedVisible.length === 0) {
    return (
      <DashboardEmptyState
        actionLabel={
          displayableWidgets.length > 0 && onOpenLayoutEditor
            ? "Customize Layout"
            : undefined
        }
        onAction={onOpenLayoutEditor}
      />
    );
  }

  return (
    <div className="space-y-5">
      {/* KPIs grid */}
      {kpiWidgets.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4">
          {kpiWidgets.map((widget) => {
            const colClass = SIZE_COL_CLASSES[widget.size] || SIZE_COL_CLASSES.small;
            const widgetData = widgetsByKey[widget.key];
            const isWidgetLoading = summaryLoading || Boolean(widgetLoadingMap[widget.key]);

            return (
              <div key={widget.key} className={cn("min-w-0", colClass)}>
                {isWidgetLoading && !widgetData ? (
                  <DashboardWidgetSkeleton type="kpi" className="h-full" />
                ) : (
                  <DashboardWidgetRenderer
                    configWidget={widget}
                    data={widgetData}
                    dateWindow={dateWindow}
                    loading={isWidgetLoading}
                    error={widgetErrorMap[widget.key]}
                    onRefreshWidget={onRefreshWidget}
                  />
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Charts responsive grid */}
      {chartWidgets.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 grid-flow-row-dense">
          {chartWidgets.map((widget) => {
            const colClass = SIZE_COL_CLASSES[widget.size] || SIZE_COL_CLASSES.medium;
            const widgetData = widgetsByKey[widget.key];
            const isWidgetLoading = summaryLoading || Boolean(widgetLoadingMap[widget.key]);

            return (
              <div key={widget.key} className={cn("min-w-0", colClass)}>
                {isWidgetLoading && !widgetData ? (
                  <DashboardWidgetSkeleton type="chart" className="h-full" />
                ) : (
                  <DashboardWidgetRenderer
                    configWidget={widget}
                    data={widgetData}
                    dateWindow={dateWindow}
                    loading={isWidgetLoading}
                    error={widgetErrorMap[widget.key]}
                    onRefreshWidget={onRefreshWidget}
                  />
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Pending Tasks & Recent Activities side-by-side */}
      {feedWidgets.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {feedWidgets.map((widget) => {
            const colClass =
              feedWidgets.length === 1 || widget.size === "full"
                ? "col-span-1 lg:col-span-12"
                : "col-span-1 lg:col-span-6";

            return (
              <div key={widget.key} className={cn("min-w-0", colClass)}>
                <DashboardWidgetRenderer
                  configWidget={widget}
                  activitiesData={activitiesData}
                  activitiesLoading={activitiesLoading}
                  activitiesError={activitiesError}
                  tasksData={tasksData}
                  tasksLoading={tasksLoading}
                  tasksError={tasksError}
                  onRefreshActivities={onRefreshActivities}
                  onRefreshTasks={onRefreshTasks}
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

