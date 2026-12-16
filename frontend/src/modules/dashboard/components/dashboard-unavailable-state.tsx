"use client";

import React from "react";
import { Clock, Info } from "lucide-react";
import { cn } from "@/lib/utils";
import { DateFilterBehavior } from "../types/dashboard.types";

interface DashboardUnavailableStateProps {
  title: string;
  module: string;
  reason?: string;
  dateFilterBehavior?: DateFilterBehavior;
  compact?: boolean;
  className?: string;
}

export function DashboardUnavailableState({
  title,
  module,
  reason = "This backend data source is not available yet.",
  compact = false,
  className,
}: DashboardUnavailableStateProps) {
  return (
    <div
      className={cn(
        "bg-white border border-slate-200 rounded-2xl flex flex-col justify-between",
        compact ? "p-4 space-y-2" : "p-5 space-y-3 h-full",
        className,
      )}
      data-testid="widget-unavailable-state"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-0.5 min-w-0">
          <h3 className="text-xs font-semibold text-slate-700 truncate" title={title}>
            {title}
          </h3>
          <p className="text-[11px] text-slate-400 uppercase tracking-wide">{module}</p>
        </div>
        <span className="inline-flex items-center gap-1 shrink-0 rounded-full bg-slate-100 text-slate-600 border border-slate-200 px-2 py-0.5 text-[10px] font-medium">
          <Clock className="h-3 w-3" />
          Not available yet
        </span>
      </div>

      <div className="flex items-start gap-2 rounded-xl bg-slate-50 border border-slate-200/80 p-3">
        <Info className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
        <p className="text-xs text-slate-600 leading-relaxed">{reason}</p>
      </div>

      <p className="text-[11px] text-slate-400">
        No data source connected — displayed honestly instead of showing zero.
      </p>
    </div>
  );
}

