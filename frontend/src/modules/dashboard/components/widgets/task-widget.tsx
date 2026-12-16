"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight, CheckSquare, Clock, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCRMStore } from "@/store/use-crm-store";
import { getUrlPathFromView } from "@/lib/route-utils";
import { DashboardTasksResponse } from "../../types/dashboard.types";
import { formatDateDisplay } from "../../utils/dashboard-format";
import { DashboardWidgetSkeleton } from "../dashboard-widget-skeleton";
import { DashboardErrorState } from "../dashboard-error-state";

interface TaskWidgetProps {
  title?: string;
  data: DashboardTasksResponse | null;
  loading?: boolean;
  error?: string | null;
  onRefresh?: () => void;
}

const PRIORITY_BADGE: Record<string, string> = {
  high: "bg-rose-50 text-rose-700 border-rose-200",
  medium: "bg-amber-50 text-amber-700 border-amber-200",
  low: "bg-slate-100 text-slate-600 border-slate-200",
};

export function TaskWidget({
  title = "Pending Tasks & Reminders",
  data,
  loading = false,
  error,
  onRefresh,
}: TaskWidgetProps) {
  const activePanel = useCRMStore((state) => state.activePanel);

  if (loading && !data) {
    return <DashboardWidgetSkeleton type="task" className="h-full" />;
  }

  if (!data && error) {
    return (
      <DashboardErrorState
        compact
        title="Unable to load pending tasks"
        message={error}
        onRetry={onRefresh}
      />
    );
  }

  const items = data?.items || [];
  const unavailable = data?.unavailableCategories || [];

  return (
    <div
      className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col h-full"
      data-widget-key="dashboard.pending_tasks"
    >
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2 min-w-0">
          <div className="h-8 w-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
            <CheckSquare className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-slate-900 truncate">{title}</h3>
            <p className="text-[11px] text-slate-500">
              {items.length > 0
                ? `${items.length} action item(s) requiring attention`
                : "No pending action items"}
            </p>
          </div>
        </div>
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50"
            title="Refresh pending tasks"
            aria-label="Refresh pending tasks"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-500">
          You are all caught up across your authorized queues.
        </div>
      ) : (
        <div className="divide-y divide-slate-100 overflow-y-auto max-h-[320px] pr-1 mt-1">
          {items.map((task) => {
            const href = getUrlPathFromView(task.targetView || task.module, activePanel);
            const pBadge = PRIORITY_BADGE[task.priority] || PRIORITY_BADGE.low;

            return (
              <Link
                key={task.id}
                href={href}
                className="flex items-start justify-between gap-3 py-3 hover:bg-slate-50/80 rounded-xl px-2 -mx-2 transition-colors group"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={cn(
                        "inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium border capitalize",
                        pBadge,
                      )}
                    >
                      {task.status}
                    </span>
                    <span className="text-xs font-medium text-slate-900 truncate">
                      {task.title}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 truncate">{task.subtitle}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0 text-[11px] text-slate-400 pt-0.5">
                  {task.dueDate && <span>{formatDateDisplay(task.dueDate)}</span>}
                  <ArrowUpRight className="h-3.5 w-3.5 text-slate-300 group-hover:text-[#635BDB] transition-colors" />
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {unavailable.length > 0 && (
        <div className="mt-3 pt-3 border-t border-slate-100 space-y-1.5">
          {unavailable.map((cat) => (
            <div
              key={cat.key}
              className="flex items-start gap-2 rounded-xl bg-slate-50 border border-slate-200/80 px-3 py-2 text-[11px] text-slate-600"
            >
              <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-medium text-slate-700">{cat.label}:</span>{" "}
                <span>Not available yet — {cat.reason}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

