"use client";

import React from "react";
import {
  ConfiguredDashboardWidget,
  DashboardActivitiesResponse,
  DashboardDateWindowMeta,
  DashboardTasksResponse,
  DashboardWidgetDataResult,
} from "../types/dashboard.types";
import { KpiWidget } from "./widgets/kpi-widget";
import { BarChartWidget } from "./widgets/bar-chart-widget";
import { LineChartWidget } from "./widgets/line-chart-widget";
import { AreaChartWidget } from "./widgets/area-chart-widget";
import { PieChartWidget } from "./widgets/pie-chart-widget";
import { ActivityWidget } from "./widgets/activity-widget";
import { TaskWidget } from "./widgets/task-widget";

interface DashboardWidgetRendererProps {
  configWidget: ConfiguredDashboardWidget;
  data?: DashboardWidgetDataResult;
  dateWindow?: DashboardDateWindowMeta | null;
  loading?: boolean;
  error?: string;
  activitiesData?: DashboardActivitiesResponse | null;
  activitiesLoading?: boolean;
  activitiesError?: string | null;
  tasksData?: DashboardTasksResponse | null;
  tasksLoading?: boolean;
  tasksError?: string | null;
  onRefreshWidget?: (widgetKey: string) => void;
  onRefreshActivities?: () => void;
  onRefreshTasks?: () => void;
}

export function DashboardWidgetRenderer({
  configWidget,
  data,
  dateWindow,
  loading = false,
  error,
  activitiesData = null,
  activitiesLoading = false,
  activitiesError = null,
  tasksData = null,
  tasksLoading = false,
  tasksError = null,
  onRefreshWidget,
  onRefreshActivities,
  onRefreshTasks,
}: DashboardWidgetRendererProps) {
  if (configWidget.type === "kpi") {
    return (
      <KpiWidget
        configWidget={configWidget}
        data={data}
        dateWindow={dateWindow}
        loading={loading}
        error={error}
        onRefresh={onRefreshWidget}
      />
    );
  }

  if (configWidget.type === "chart") {
    const chartProps = {
      configWidget,
      data,
      dateWindow,
      loading,
      error,
      onRefresh: onRefreshWidget,
    };

    switch (configWidget.chartType) {
      case "pie":
        return <PieChartWidget {...chartProps} />;
      case "area":
        return <AreaChartWidget {...chartProps} />;
      case "line":
        return <LineChartWidget {...chartProps} />;
      case "bar":
      case "funnel":
      default:
        return <BarChartWidget {...chartProps} />;
    }
  }

  if (configWidget.type === "activity") {
    return (
      <ActivityWidget
        title={configWidget.title}
        data={activitiesData}
        loading={activitiesLoading}
        error={activitiesError}
        onRefresh={onRefreshActivities}
      />
    );
  }

  if (configWidget.type === "task") {
    return (
      <TaskWidget
        title={configWidget.title}
        data={tasksData}
        loading={tasksLoading}
        error={tasksError}
        onRefresh={onRefreshTasks}
      />
    );
  }

  return null;
}

