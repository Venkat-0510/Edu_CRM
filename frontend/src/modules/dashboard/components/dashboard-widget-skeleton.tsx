"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { DashboardWidgetType } from "../types/dashboard.types";

interface DashboardWidgetSkeletonProps {
  type?: DashboardWidgetType;
  className?: string;
}

export function DashboardWidgetSkeleton({
  type = "kpi",
  className,
}: DashboardWidgetSkeletonProps) {
  if (type === "chart") {
    return (
      <div
        className={cn(
          "bg-white border border-slate-200 rounded-2xl p-5 space-y-4 animate-pulse",
          className,
        )}
        aria-busy="true"
        aria-label="Loading chart widget"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-2 flex-1">
            <div className="h-4 w-40 rounded-md bg-slate-200" />
            <div className="h-3 w-28 rounded-md bg-slate-100" />
          </div>
          <div className="h-6 w-20 rounded-full bg-slate-100" />
        </div>
        <div className="h-56 w-full rounded-xl bg-slate-100/80 flex items-end gap-3 p-4">
          <div className="flex-1 h-1/3 bg-slate-200/80 rounded-t-md" />
          <div className="flex-1 h-2/3 bg-slate-200/80 rounded-t-md" />
          <div className="flex-1 h-1/2 bg-slate-200/80 rounded-t-md" />
          <div className="flex-1 h-4/5 bg-slate-200/80 rounded-t-md" />
          <div className="flex-1 h-3/5 bg-slate-200/80 rounded-t-md" />
          <div className="flex-1 h-2/5 bg-slate-200/80 rounded-t-md" />
        </div>
      </div>
    );
  }

  if (type === "activity" || type === "task") {
    return (
      <div
        className={cn(
          "bg-white border border-slate-200 rounded-2xl p-5 space-y-4 animate-pulse",
          className,
        )}
        aria-busy="true"
      >
        <div className="flex items-center justify-between">
          <div className="h-4 w-36 rounded-md bg-slate-200" />
          <div className="h-4 w-16 rounded-md bg-slate-100" />
        </div>
        <div className="space-y-3">
          {[0, 1, 2, 3].map((idx) => (
            <div key={idx} className="flex items-start gap-3 p-2.5 rounded-xl border border-slate-100">
              <div className="h-8 w-8 rounded-lg bg-slate-200 shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 w-3/4 rounded bg-slate-200" />
                <div className="h-3 w-1/2 rounded bg-slate-100" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "bg-white border border-slate-200 rounded-2xl p-5 space-y-3 animate-pulse",
        className,
      )}
      aria-busy="true"
      aria-label="Loading KPI widget"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="h-3.5 w-28 rounded bg-slate-200" />
        <div className="h-5 w-14 rounded-full bg-slate-100" />
      </div>
      <div className="h-8 w-24 rounded-lg bg-slate-200" />
      <div className="h-3 w-36 rounded bg-slate-100" />
    </div>
  );
}

