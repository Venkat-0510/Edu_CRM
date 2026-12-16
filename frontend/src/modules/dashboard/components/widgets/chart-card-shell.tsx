"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCRMStore } from "@/store/use-crm-store";
import { getUrlPathFromView } from "@/lib/route-utils";
import {
  ConfiguredDashboardWidget,
  DashboardDateWindowMeta,
  DashboardWidgetDataResult,
} from "../../types/dashboard.types";
import { formatMetricValue, formatPresetLabel } from "../../utils/dashboard-format";
import { DashboardWidgetSkeleton } from "../dashboard-widget-skeleton";
import { DashboardUnavailableState } from "../dashboard-unavailable-state";
import { WidgetStatusBadges } from "./widget-status-badges";

interface ChartCardShellProps {
  configWidget: ConfiguredDashboardWidget;
  data?: DashboardWidgetDataResult;
  dateWindow?: DashboardDateWindowMeta | null;
  loading?: boolean;
  error?: string;
  onRefresh?: (widgetKey: string) => void;
  children: React.ReactNode;
}

export function ChartCardShell({
  configWidget,
  data,
  dateWindow,
  loading = false,
  error,
  onRefresh,
  children,
}: ChartCardShellProps) {
  const activePanel = useCRMStore((state) => state.activePanel);

  if (loading && !data) {
    return <DashboardWidgetSkeleton type="chart" className="h-full" />;
  }

  if (data && (!data.available || data.dataSourceStatus === "UNAVAILABLE")) {
    return (
      <DashboardUnavailableState
        title={data.title || configWidget.title}
        module={configWidget.module}
        reason={data.reason}
        dateFilterBehavior={configWidget.dateFilterBehavior}
      />
    );
  }

  if (!data && error) {
    return (
      <div className="bg-white border border-rose-200 rounded-2xl p-5 flex flex-col justify-between h-full space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900">{configWidget.title}</h3>
          {onRefresh && (
            <button
              type="button"
              onClick={() => onRefresh(configWidget.key)}
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              aria-label={`Retry ${configWidget.title}`}
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          )}
        </div>
        <p className="text-xs text-rose-600">{error}</p>
      </div>
    );
  }

  const targetView = data?.targetView || configWidget.targetView;
  const targetHref = targetView ? getUrlPathFromView(targetView, activePanel) : null;
  const summaryFormat =
    configWidget.module === "finance" ? "currency" : configWidget.valueFormat || "number";

  return (
    <div
      className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col justify-between h-full"
      data-widget-key={configWidget.key}
      data-source-status={data?.dataSourceStatus}
    >
      <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-slate-100">
        <div className="min-w-0 space-y-0.5">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-slate-900 truncate" title={configWidget.title}>
              {configWidget.title}
            </h3>
            {data && data.value !== null && data.value !== undefined && (
              <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md tabular-nums">
                {formatMetricValue(data.value, summaryFormat, data.formattedValue)}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500">
            {configWidget.dateFilterBehavior === "date_filtered"
              ? `Range: ${formatPresetLabel(dateWindow?.preset)}`
              : "Current breakdown snapshot (not date-filtered)"}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <WidgetStatusBadges
            dataSourceStatus={data?.dataSourceStatus}
            dateFilterBehavior={configWidget.dateFilterBehavior}
            dataSource={data?.dataSource}
          />
          {onRefresh && (
            <button
              type="button"
              onClick={() => onRefresh(configWidget.key)}
              disabled={loading}
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50"
              title="Refresh chart"
              aria-label={`Refresh ${configWidget.title}`}
            >
              <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
            </button>
          )}
          {targetHref && (
            <Link
              href={targetHref}
              className="inline-flex items-center gap-0.5 text-xs font-medium text-[#635BDB] hover:text-[#5148C7] px-1.5 py-1 rounded-lg hover:bg-[#F0EFFF]"
            >
              <span>View</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>

      <div className="pt-4 flex-1 min-h-[240px] w-full">{children}</div>
    </div>
  );
}

