"use client";

import React from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

interface DashboardErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  compact?: boolean;
  className?: string;
}

export function DashboardErrorState({
  title = "Unable to load dashboard data",
  message = "Something went wrong while fetching analytics from the server.",
  onRetry,
  compact = false,
  className,
}: DashboardErrorStateProps) {
  return (
    <div
      className={cn(
        "bg-white border border-rose-200 rounded-2xl flex flex-col items-center justify-center text-center",
        compact ? "p-5 space-y-2.5" : "p-8 space-y-3",
        className,
      )}
      role="alert"
    >
      <div className="h-10 w-10 rounded-xl bg-rose-50 text-rose-600 border border-rose-100 flex items-center justify-center">
        <AlertTriangle className="h-5 w-5" />
      </div>
      <div className="space-y-1 max-w-md">
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        <p className="text-xs text-slate-600 leading-relaxed">{message}</p>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 text-white text-xs font-semibold px-4 py-2 hover:bg-rose-700 transition-colors cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Retry</span>
        </button>
      )}
    </div>
  );
}

