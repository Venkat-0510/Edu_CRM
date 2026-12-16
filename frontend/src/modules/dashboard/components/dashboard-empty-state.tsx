"use client";

import React from "react";
import { LayoutGrid, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

interface DashboardEmptyStateProps {
  title?: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  compact?: boolean;
  className?: string;
}

export function DashboardEmptyState({
  title = "No widgets currently visible",
  message = "All authorized dashboard widgets are currently hidden in your saved layout preferences.",
  actionLabel,
  onAction,
  compact = false,
  className,
}: DashboardEmptyStateProps) {
  return (
    <div
      className={cn(
        "bg-white border border-dashed border-slate-300 rounded-2xl text-center flex flex-col items-center justify-center",
        compact ? "p-6 space-y-2" : "p-10 space-y-3",
        className,
      )}
    >
      <div className="h-11 w-11 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center">
        <LayoutGrid className="h-5 w-5" />
      </div>
      <div className="space-y-1 max-w-md">
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        <p className="text-xs text-slate-500 leading-relaxed">{message}</p>
      </div>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 text-white text-xs font-medium px-4 py-2 hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>{actionLabel}</span>
        </button>
      )}
    </div>
  );
}

