"use client";

import React from "react";
import { RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CatalogActionPermission } from "@/mock/role-mock";
import type { MatrixCellState } from "@/lib/use-permissions";

export function MatrixCheckbox({
  checked,
  partial = false,
  disabled = false,
  onClick,
  title,
}: {
  checked: boolean;
  partial?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  title?: string;
}) {
  return (
    <button
      type="button"
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      title={title}
      className={cn(
        "h-5 w-5 rounded-[5px] border transition-all mx-auto flex items-center justify-center",
        checked
          ? "bg-[#0b5cff] border-[#0b5cff] text-white shadow-2xs"
          : partial
          ? "bg-blue-50 border-blue-500 text-blue-600"
          : "bg-white border-slate-300 text-transparent",
        disabled
          ? "cursor-default opacity-85"
          : "cursor-pointer hover:border-blue-500 active:scale-95"
      )}
    >
      {checked ? (
        <svg
          className="h-3.5 w-3.5 text-white stroke-[3]"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
      ) : partial ? (
        <span className="block h-0.5 w-2.5 rounded-full bg-indigo-600" />
      ) : null}
    </button>
  );
}

const COMPACT_SOURCE_TAG: Partial<Record<MatrixCellState, { label: string; className: string }>> = {
  CUSTOM_ALLOWED: {
    label: "Custom +",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  CUSTOM_DENIED: {
    label: "Denied",
    className: "bg-rose-50 text-rose-600 border-rose-200",
  },
};

export function GranularActionsPanel({
  moduleName,
  catalog,
  actionPermissions,
  onToggleActionKey,
  readonly = false,
  actionStates,
  onRevertActionKey,
}: {
  moduleName: string;
  catalog: CatalogActionPermission[];
  actionPermissions?: Record<string, boolean>;
  onToggleActionKey: (actionKey: string) => void;
  readonly?: boolean;
  actionStates?: Map<string, { allowed: boolean; templateAllowed: boolean; source: MatrixCellState }>;
  onRevertActionKey?: (actionKey: string, templateAllowed: boolean) => void;
}) {
  return (
    <div className="bg-[#f4f7fb] px-5 py-4 border-t border-slate-200/70">
      <div className="text-[12.5px] font-bold text-slate-800 mb-3">
        {moduleName} &ndash; Actions ({catalog.length})
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {catalog.map((cat) => {
          const active = Boolean(actionPermissions?.[cat.actionKey]);
          const evalInfo = actionStates?.get(cat.actionKey);
          const source = evalInfo?.source;
          const isCustomOverride = source === "CUSTOM_ALLOWED" || source === "CUSTOM_DENIED";
          const sourceTag = source ? COMPACT_SOURCE_TAG[source] : undefined;

          return (
            <div
              key={cat.id || cat.actionKey}
              className={cn(
                "flex items-center justify-between gap-2 rounded-lg border bg-white px-3.5 py-2.5 shadow-2xs transition-colors",
                source === "CUSTOM_DENIED"
                  ? "border-rose-200"
                  : "border-slate-200/90 hover:border-blue-300"
              )}
            >
              <button
                type="button"
                disabled={readonly}
                onClick={() => !readonly && onToggleActionKey(cat.actionKey)}
                title={cat.description || cat.name}
                className={cn(
                  "flex items-center gap-2.5 min-w-0 flex-1 text-left",
                  readonly ? "cursor-default" : "cursor-pointer"
                )}
              >
                <span
                  className={cn(
                    "h-[18px] w-[18px] rounded-[5px] border flex items-center justify-center flex-shrink-0 transition-colors",
                    active
                      ? "bg-[#0b5cff] border-[#0b5cff] text-white"
                      : "bg-white border-slate-300 text-transparent"
                  )}
                >
                  {active && (
                    <svg
                      className="h-3 w-3 text-white stroke-[3]"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </span>
                <span
                  className={cn(
                    "text-xs font-medium text-slate-800 truncate",
                    source === "CUSTOM_DENIED" && "line-through text-rose-700"
                  )}
                >
                  {cat.name}
                </span>
              </button>

              {sourceTag && (
                <div className="flex items-center gap-1 flex-shrink-0">
                  <span
                    className={cn(
                      "text-[9px] font-bold px-1.5 py-0.5 rounded border",
                      sourceTag.className
                    )}
                  >
                    {sourceTag.label}
                  </span>
                  {!readonly && isCustomOverride && evalInfo && onRevertActionKey && (
                    <button
                      type="button"
                      onClick={() => onRevertActionKey(cat.actionKey, evalInfo.templateAllowed)}
                      title="Revert to template default"
                      className="p-0.5 rounded hover:bg-slate-100 text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      <RotateCcw className="h-3 w-3" />
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

