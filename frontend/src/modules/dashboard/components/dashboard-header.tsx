"use client";

import React from "react";
import { RefreshCw, SlidersHorizontal, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DashboardDateFilterValue,
  DashboardDatePreset,
  DashboardDateWindowMeta,
  DashboardScopeMeta,
} from "../types/dashboard.types";
import {
  formatDateWindowLabel,
  formatScopeLabel,
} from "../utils/dashboard-format";
import { DashboardDateFilter } from "./dashboard-date-filter";

interface DashboardHeaderProps {
  userName: string;
  roleLabel: string;
  scope?: DashboardScopeMeta | null;
  dateWindow?: DashboardDateWindowMeta | null;
  dateFilter: DashboardDateFilterValue;
  supportedRanges: readonly DashboardDatePreset[];
  lastUpdatedAt: Date | null;
  refreshing?: boolean;
  socketConnected?: boolean;
  canCustomize?: boolean;
  onDateChange: (next: DashboardDateFilterValue) => void;
  onRefresh: () => void;
  onOpenLayoutEditor: () => void;
}

export function DashboardHeader({
  userName,
  roleLabel,
  scope,
  dateWindow,
  dateFilter,
  supportedRanges,
  lastUpdatedAt,
  refreshing = false,
  socketConnected = false,
  canCustomize = true,
  onDateChange,
  onRefresh,
  onOpenLayoutEditor,
}: DashboardHeaderProps) {
  const windowLabel = formatDateWindowLabel(dateWindow);
  const scopeLabel = formatScopeLabel(scope);
  const lastUpdatedText = lastUpdatedAt
    ? lastUpdatedAt.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : null;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
      <div className="space-y-1.5 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-slate-900 truncate">
            Welcome back, {userName}
          </h1>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#F0EFFF] text-[#635BDB] border border-[#E8E6FF] px-2.5 py-0.5 text-[11px] font-semibold">
            <ShieldCheck className="h-3 w-3" />
            {roleLabel}
          </span>
          {socketConnected && (
            <span
              className="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 text-[10px] font-medium"
              title="Connected for targeted real-time dashboard updates"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
          <span>{scopeLabel}</span>
          {windowLabel && (
            <>
              <span className="text-slate-300">•</span>
              <span>{windowLabel}</span>
            </>
          )}
          {lastUpdatedText && (
            <>
              <span className="text-slate-300">•</span>
              <span>Last updated {lastUpdatedText}</span>
            </>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <DashboardDateFilter
          value={dateFilter}
          supportedRanges={supportedRanges}
          onChange={onDateChange}
          disabled={refreshing}
        />

        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          className="h-9 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-60"
          title="Refresh dashboard"
        >
          <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin")} />
          <span className="hidden sm:inline">Refresh</span>
        </button>

        {canCustomize && (
          <button
            type="button"
            onClick={onOpenLayoutEditor}
            className="h-9 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 text-white px-3.5 text-xs font-medium hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Customize</span>
          </button>
        )}
      </div>
    </div>
  );
}

