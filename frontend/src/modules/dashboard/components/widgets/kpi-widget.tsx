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
import { DashboardUnavailableState } from "../dashboard-unavailable-state";
import { DashboardWidgetSkeleton } from "../dashboard-widget-skeleton";
import { WidgetStatusBadges } from "./widget-status-badges";

interface KpiWidgetProps {
  configWidget: ConfiguredDashboardWidget;
  data?: DashboardWidgetDataResult;
  dateWindow?: DashboardDateWindowMeta | null;
  loading?: boolean;
  error?: string;
  onRefresh?: (widgetKey: string) => void;
}

const MODULE_ACCENTS: Record<string, string> = {
  leads: "border-t-blue-500",
  followups: "border-t-amber-500",
  counseling: "border-t-violet-500",
  admissions: "border-t-emerald-500",
  students: "border-t-cyan-500",
  finance: "border-t-indigo-600",
  documents: "border-t-sky-500",
  whatsapp: "border-t-green-500",
  meetings: "border-t-slate-400",
  tasks: "border-t-slate-400",
};

export function KpiWidget({
  configWidget,
  data,
  dateWindow,
  loading = false,
  error,
  onRefresh,
}: KpiWidgetProps) {
  const activePanel = useCRMStore((state) => state.activePanel);

  if (loading && !data) {
    return <DashboardWidgetSkeleton type="kpi" className="h-full" />;
  }

  if (data && (!data.available || data.dataSourceStatus === "UNAVAILABLE" || data.value === null)) {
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
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-xs font-semibold text-slate-800">{configWidget.title}</h3>
          {onRefresh && (
            <button
              type="button"
              onClick={() => onRefresh(configWidget.key)}
              className="p-1 text-slate-400 hover:text-slate-700 rounded-lg transition-colors cursor-pointer"
              aria-label={`Retry ${configWidget.title}`}
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <p className="text-xs text-rose-600">{error}</p>
      </div>
    );
  }

  if (!data) {
    return (
      <DashboardUnavailableState
        title={configWidget.title}
        module={configWidget.module}
        reason="Metric unavailable for the current workspace."
      />
    );
  }

  const formatted = formatMetricValue(
    data.value,
    data.valueFormat || configWidget.valueFormat,
    data.formattedValue,
  );
  const targetView = data.targetView || configWidget.targetView;
  const targetHref = targetView ? getUrlPathFromView(targetView, activePanel) : null;
  const accentBorder = MODULE_ACCENTS[configWidget.module] || "border-t-slate-400";

  return (
    <div
      className={cn(
        "bg-white border border-slate-200 border-t-2 rounded-2xl p-4 sm:p-5 flex flex-col justify-between h-full transition-colors hover:border-slate-300",
        accentBorder,
      )}
      data-widget-key={configWidget.key}
      data-source-status={data.dataSourceStatus}
    >
      <div className="space-y-1.5">
        <div className="flex items-start justify-between gap-2">
          <h3
            className="text-xs font-semibold text-slate-700 leading-snug line-clamp-2"
            title={configWidget.title}
          >
            {configWidget.title}
          </h3>
          {onRefresh && (
            <button
              type="button"
              onClick={() => onRefresh(configWidget.key)}
              disabled={loading}
              className="p-1 -mr-1 -mt-0.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
              title="Refresh this metric"
              aria-label={`Refresh ${configWidget.title}`}
            >
              <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <span className="text-[11px] text-slate-400 capitalize">{configWidget.module}</span>
          <WidgetStatusBadges
            dataSourceStatus={data.dataSourceStatus}
            dateFilterBehavior={configWidget.dateFilterBehavior}
            dataSource={data.dataSource}
          />
        </div>
      </div>

      <div className="my-3">
        <div className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
          {formatted}
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
        <span className="truncate">
          {configWidget.dateFilterBehavior === "date_filtered"
            ? `Filtered: ${formatPresetLabel(dateWindow?.preset)}`
            : "Current snapshot"}
        </span>
        {targetHref && (
          <Link
            href={targetHref}
            className="inline-flex items-center gap-0.5 text-[#635BDB] hover:text-[#5148C7] font-medium shrink-0"
          >
            <span>Open</span>
            <ArrowUpRight className="h-3 w-3" />
          </Link>
        )}
      </div>
    </div>
  );
}

