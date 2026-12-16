"use client";

import React, { useState, useEffect } from "react";
import { Calendar } from "lucide-react";
import {
  DashboardDateFilterValue,
  DashboardDatePreset,
} from "../types/dashboard.types";
import {
  DASHBOARD_DATE_PRESET_LABELS,
  validateCustomDateRange,
} from "../utils/dashboard-format";

interface DashboardDateFilterProps {
  value: DashboardDateFilterValue;
  supportedRanges: readonly DashboardDatePreset[];
  onChange: (next: DashboardDateFilterValue) => void;
  disabled?: boolean;
}

const DEFAULT_SUPPORTED: readonly DashboardDatePreset[] = [
  "today",
  "yesterday",
  "this_week",
  "last_7_days",
  "this_month",
  "last_month",
  "this_year",
  "custom",
];

export function DashboardDateFilter({
  value,
  supportedRanges,
  onChange,
  disabled = false,
}: DashboardDateFilterProps) {
  const ranges = supportedRanges?.length > 0 ? supportedRanges : DEFAULT_SUPPORTED;
  const [draftStart, setDraftStart] = useState(value.startDate || "");
  const [draftEnd, setDraftEnd] = useState(value.endDate || "");
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    setDraftStart(value.startDate || "");
    setDraftEnd(value.endDate || "");
  }, [value.startDate, value.endDate]);

  const handlePresetChange = (preset: DashboardDatePreset) => {
    setValidationError(null);
    if (preset === "custom") {
      if (draftStart && draftEnd) {
        const err = validateCustomDateRange({
          dateRange: "custom",
          startDate: draftStart,
          endDate: draftEnd,
        });
        if (err) {
          setValidationError(err);
          return;
        }
        onChange({ dateRange: "custom", startDate: draftStart, endDate: draftEnd });
      } else {
        const todayStr = new Date().toISOString().slice(0, 10);
        const startStr = `${todayStr.slice(0, 8)}01`;
        setDraftStart(startStr);
        setDraftEnd(todayStr);
        onChange({ dateRange: "custom", startDate: startStr, endDate: todayStr });
      }
      return;
    }

    onChange({ dateRange: preset });
  };

  const handleApplyCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const candidate: DashboardDateFilterValue = {
      dateRange: "custom",
      startDate: draftStart,
      endDate: draftEnd,
    };
    const err = validateCustomDateRange(candidate);
    if (err) {
      setValidationError(err);
      return;
    }
    setValidationError(null);
    onChange(candidate);
  };

  return (
    <div className="flex flex-col items-stretch sm:items-end gap-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex items-center">
          <Calendar className="h-3.5 w-3.5 text-slate-500 absolute left-3 pointer-events-none" />
          <select
            aria-label="Dashboard date range"
            disabled={disabled}
            value={value.dateRange}
            onChange={(e) => handlePresetChange(e.target.value as DashboardDatePreset)}
            className="h-9 rounded-xl border border-slate-200 bg-white pl-8 pr-8 text-xs font-medium text-slate-700 hover:border-slate-300 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 disabled:opacity-60 cursor-pointer"
          >
            {ranges.map((preset) => (
              <option key={preset} value={preset}>
                {DASHBOARD_DATE_PRESET_LABELS[preset] || preset}
              </option>
            ))}
          </select>
        </div>

        {value.dateRange === "custom" && (
          <form onSubmit={handleApplyCustom} className="flex flex-wrap items-center gap-1.5">
            <input
              type="date"
              aria-label="Custom start date"
              value={draftStart}
              onChange={(e) => {
                setDraftStart(e.target.value);
                setValidationError(null);
              }}
              className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none"
            />
            <span className="text-xs text-slate-400">to</span>
            <input
              type="date"
              aria-label="Custom end date"
              value={draftEnd}
              onChange={(e) => {
                setDraftEnd(e.target.value);
                setValidationError(null);
              }}
              className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={disabled}
              className="h-9 rounded-xl bg-indigo-600 text-white px-3 text-xs font-medium hover:bg-indigo-700 transition-colors cursor-pointer disabled:opacity-60"
            >
              Apply
            </button>
          </form>
        )}
      </div>

      {validationError && (
        <p className="text-[11px] font-medium text-rose-600">{validationError}</p>
      )}
    </div>
  );
}

