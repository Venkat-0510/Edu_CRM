"use client";

import React from "react";
import { AlertCircle, Camera } from "lucide-react";
import {
  DataSourceStatus,
  DateFilterBehavior,
} from "../../types/dashboard.types";

interface WidgetStatusBadgesProps {
  dataSourceStatus?: DataSourceStatus;
  dateFilterBehavior?: DateFilterBehavior;
  dataSource?: string;
}

export function WidgetStatusBadges({
  dataSourceStatus,
  dateFilterBehavior,
  dataSource,
}: WidgetStatusBadgesProps) {
  const isPartial = dataSourceStatus === "PARTIAL";
  const isSnapshot = dateFilterBehavior === "lifetime_snapshot";

  if (!isPartial && !isSnapshot) return null;

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {isPartial && (
        <span
          className="group relative inline-flex items-center gap-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 text-[10px] font-medium cursor-help"
          title={`Partial data: reads persisted backend records (${dataSource || "CRM store"}); local browser-only changes are excluded.`}
        >
          <AlertCircle className="h-3 w-3 shrink-0" />
          <span>Partial data</span>
          <span
            role="tooltip"
            className="pointer-events-none opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity absolute bottom-full right-0 mb-1.5 w-56 rounded-lg bg-slate-900 text-white text-[11px] leading-snug p-2.5 shadow-lg z-30 text-left font-normal"
          >
            Aggregates persisted backend records ({dataSource || "lead store"}). Unsynced browser-local state is not included.
          </span>
        </span>
      )}

      {isSnapshot && (
        <span
          className="group relative inline-flex items-center gap-1 rounded-full bg-slate-100 text-slate-600 border border-slate-200 px-2 py-0.5 text-[10px] font-medium cursor-help"
          title="Snapshot metric: reflects current/today state and does not change with the selected date range filter."
        >
          <Camera className="h-3 w-3 shrink-0" />
          <span>Snapshot</span>
          <span
            role="tooltip"
            className="pointer-events-none opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity absolute bottom-full right-0 mb-1.5 w-52 rounded-lg bg-slate-900 text-white text-[11px] leading-snug p-2.5 shadow-lg z-30 text-left font-normal"
          >
            Live snapshot metric — the selected date filter does not alter this figure.
          </span>
        </span>
      )}
    </div>
  );
}

