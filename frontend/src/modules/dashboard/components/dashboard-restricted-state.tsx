"use client";

import React from "react";
import Link from "next/link";
import { ShieldAlert, CreditCard, LifeBuoy, RefreshCw } from "lucide-react";
import { useCRMStore } from "@/store/use-crm-store";
import { getUrlPathFromView } from "@/lib/route-utils";
import { DashboardEmptyState as BackendEmptyState } from "../types/dashboard.types";

interface DashboardRestrictedStateProps {
  emptyState: BackendEmptyState;
  onRetry?: () => void;
}

export function DashboardRestrictedState({
  emptyState,
  onRetry,
}: DashboardRestrictedStateProps) {
  const activePanel = useCRMStore((state) => state.activePanel);
  const isSubscriptionIssue = emptyState.code === "SUBSCRIPTION_INACTIVE";
  const helpHref = getUrlPathFromView(emptyState.helpView || "help", activePanel);

  return (
    <div
      className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-12 flex flex-col items-center justify-center text-center max-w-2xl mx-auto my-6 space-y-5"
      data-testid={`restricted-state-${emptyState.code}`}
    >
      <div
        className={
          isSubscriptionIssue
            ? "h-14 w-14 rounded-2xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center"
            : "h-14 w-14 rounded-2xl bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center"
        }
      >
        {isSubscriptionIssue ? (
          <CreditCard className="h-7 w-7" />
        ) : (
          <ShieldAlert className="h-7 w-7" />
        )}
      </div>

      <div className="space-y-2 max-w-md">
        <span
          className={
            isSubscriptionIssue
              ? "inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200"
              : "inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200"
          }
        >
          {isSubscriptionIssue ? "Subscription Status" : "Permission Access"}
        </span>
        <h2 className="text-lg font-semibold text-slate-900">{emptyState.title}</h2>
        <p className="text-sm text-slate-600 leading-relaxed">{emptyState.message}</p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
        <Link
          href={helpHref}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold px-4 py-2.5 hover:bg-indigo-700 transition-colors"
        >
          <LifeBuoy className="h-4 w-4" />
          <span>{emptyState.helpLabel || "Help & Support"}</span>
        </Link>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold px-4 py-2.5 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Check Again</span>
          </button>
        )}
      </div>
    </div>
  );
}

