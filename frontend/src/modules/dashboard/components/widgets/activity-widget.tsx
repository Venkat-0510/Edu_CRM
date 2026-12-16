"use client";

import React from "react";
import Link from "next/link";
import { Activity, ArrowUpRight, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCRMStore } from "@/store/use-crm-store";
import { getUrlPathFromView } from "@/lib/route-utils";
import { DashboardActivitiesResponse } from "../../types/dashboard.types";
import { formatRelativeTimestamp } from "../../utils/dashboard-format";
import { DashboardWidgetSkeleton } from "../dashboard-widget-skeleton";
import { DashboardErrorState } from "../dashboard-error-state";

interface ActivityWidgetProps {
  title?: string;
  data: DashboardActivitiesResponse | null;
  loading?: boolean;
  error?: string | null;
  onRefresh?: () => void;
}

const MODULE_PILL: Record<string, string> = {
  leads: "bg-blue-50 text-blue-700 border-blue-200",
  followups: "bg-amber-50 text-amber-700 border-amber-200",
  counseling: "bg-violet-50 text-violet-700 border-violet-200",
  admissions: "bg-emerald-50 text-emerald-700 border-emerald-200",
  students: "bg-cyan-50 text-cyan-700 border-cyan-200",
  finance: "bg-indigo-50 text-indigo-700 border-indigo-200",
  documents: "bg-sky-50 text-sky-700 border-sky-200",
  whatsapp: "bg-green-50 text-green-700 border-green-200",
};

export function ActivityWidget({
  title = "Recent Activities",
  data,
  loading = false,
  error,
  onRefresh,
}: ActivityWidgetProps) {
  const activePanel = useCRMStore((state) => state.activePanel);

  if (loading && !data) {
    return <DashboardWidgetSkeleton type="activity" className="h-full" />;
  }

  if (!data && error) {
    return (
      <DashboardErrorState
        compact
        title="Unable to load recent activities"
        message={error}
        onRetry={onRefresh}
      />
    );
  }

  const items = data?.items || [];
  const timezone = data?.dateWindow?.timezone;

  return (
    <div
      className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col h-full"
      data-widget-key="dashboard.recent_activities"
    >
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2 min-w-0">
          <div className="h-8 w-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
            <Activity className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-slate-900 truncate">{title}</h3>
            <p className="text-[11px] text-slate-500">
              {items.length > 0
                ? `${items.length} recent authorized event(s)`
                : "No recent activity in authorized modules"}
            </p>
          </div>
        </div>
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50"
            title="Refresh activities"
            aria-label="Refresh recent activities"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="py-10 text-center text-xs text-slate-500">
          No activities recorded for the selected date range.
        </div>
      ) : (
        <div className="divide-y divide-slate-100 overflow-y-auto max-h-[360px] pr-1 mt-1">
          {items.map((item) => {
            const href = getUrlPathFromView(item.targetView || item.module, activePanel);
            const pillClass =
              MODULE_PILL[item.module] || "bg-slate-100 text-slate-700 border-slate-200";

            return (
              <Link
                key={item.id}
                href={href}
                className="flex items-start justify-between gap-3 py-3 hover:bg-slate-50/80 rounded-xl px-2 -mx-2 transition-colors group"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={cn(
                        "inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium border capitalize",
                        pillClass,
                      )}
                    >
                      {item.module}
                    </span>
                    <span className="text-xs font-medium text-slate-900 truncate">
                      {item.title}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 truncate">{item.description}</p>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                    <span>{item.branch}</span>
                    {item.actor && (
                      <>
                        <span>•</span>
                        <span>{item.actor}</span>
                      </>
                    )}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0 text-[11px] text-slate-400">
                  <span>{formatRelativeTimestamp(item.timestamp, timezone)}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-slate-300 group-hover:text-[#635BDB] transition-colors" />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

