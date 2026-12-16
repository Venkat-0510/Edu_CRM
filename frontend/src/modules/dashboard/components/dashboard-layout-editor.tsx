"use client";

import React, { useState, useEffect } from "react";
import {
  ArrowDown,
  ArrowUp,
  GripVertical,
  RotateCcw,
  Save,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  ConfiguredDashboardWidget,
  DashboardDatePreset,
  DashboardLayoutItemInput,
  DashboardWidgetSize,
} from "../types/dashboard.types";
import {
  DASHBOARD_DATE_PRESET_LABELS,
  filterDisplayWidgets,
} from "../utils/dashboard-format";

interface DashboardLayoutEditorProps {
  open: boolean;
  widgets: ConfiguredDashboardWidget[];
  defaultDateRange: DashboardDatePreset;
  supportedDateRanges: readonly DashboardDatePreset[];
  saving?: boolean;
  onClose: () => void;
  onSave: (input: {
    layout: DashboardLayoutItemInput[];
    defaultDateRange: DashboardDatePreset;
  }) => Promise<void>;
  onReset: () => Promise<void>;
}

interface EditableWidgetItem {
  widgetKey: string;
  title: string;
  module: string;
  type: string;
  visible: boolean;
  customizable: boolean;
  size: DashboardWidgetSize;
  supportedSizes: readonly DashboardWidgetSize[];
}

export function DashboardLayoutEditor({
  open,
  widgets,
  defaultDateRange,
  supportedDateRanges,
  saving = false,
  onClose,
  onSave,
  onReset,
}: DashboardLayoutEditorProps) {
  const [items, setItems] = useState<EditableWidgetItem[]>([]);
  const [draftDateRange, setDraftDateRange] =
    useState<DashboardDatePreset>(defaultDateRange);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const sorted = filterDisplayWidgets(widgets)
      .sort((a, b) => a.order - b.order)
      .map((w) => ({
        widgetKey: w.key,
        title: w.title,
        module: w.module,
        type: w.type,
        visible: w.visible,
        customizable: w.customizable,
        size: w.size,
        supportedSizes: w.supportedSizes,
      }));
    setItems(sorted);
    setDraftDateRange(defaultDateRange);
    setError(null);
  }, [open, widgets, defaultDateRange]);

  if (!open) return null;

  const moveItem = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= items.length || fromIndex === toIndex) return;
    setItems((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  };

  const toggleVisible = (index: number) => {
    setItems((prev) =>
      prev.map((item, idx) =>
        idx === index && item.customizable
          ? { ...item, visible: !item.visible }
          : item,
      ),
    );
  };

  const changeSize = (index: number, nextSize: DashboardWidgetSize) => {
    setItems((prev) =>
      prev.map((item, idx) => {
        if (idx !== index) return item;
        if (!item.supportedSizes.includes(nextSize)) return item;
        return { ...item, size: nextSize };
      }),
    );
  };

  const handleSave = async () => {
    setError(null);
    try {
      const layout: DashboardLayoutItemInput[] = items.map((item, index) => ({
        widgetKey: item.widgetKey,
        visible: item.visible,
        order: index + 1,
        size: item.size,
      }));
      await onSave({ layout, defaultDateRange: draftDateRange });
      onClose();
    } catch (err: any) {
      setError(err?.message || "Failed to save dashboard preferences");
    }
  };

  const handleReset = async () => {
    setError(null);
    try {
      await onReset();
      onClose();
    } catch (err: any) {
      setError(err?.message || "Failed to reset dashboard layout");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-end bg-slate-900/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Customize dashboard layout"
    >
      <div className="bg-white w-full max-w-lg h-full shadow-2xl border-l border-slate-200 flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Customize Dashboard
            </h2>
            <p className="text-xs text-slate-500">
              Show, hide, resize, and reorder your authorized widgets.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            aria-label="Close layout editor"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 border-b border-slate-100 bg-slate-50/70 space-y-2">
          <label
            htmlFor="default-date-range-select"
            className="block text-xs font-medium text-slate-700"
          >
            Default Date Range
          </label>
          <select
            id="default-date-range-select"
            value={draftDateRange}
            onChange={(e) =>
              setDraftDateRange(e.target.value as DashboardDatePreset)
            }
            className="w-full h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            {supportedDateRanges.map((preset) => (
              <option key={preset} value={preset}>
                {DASHBOARD_DATE_PRESET_LABELS[preset] || preset}
              </option>
            ))}
          </select>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-2">
          {items.map((item, idx) => (
            <div
              key={item.widgetKey}
              draggable
              onDragStart={() => setDragIndex(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragIndex !== null) {
                  moveItem(dragIndex, idx);
                  setDragIndex(null);
                }
              }}
              onDragEnd={() => setDragIndex(null)}
              className={cn(
                "flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs transition-colors",
                dragIndex === idx && "opacity-60 border-blue-400",
                !item.visible && "bg-slate-50/70 text-slate-500",
              )}
            >
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <GripVertical
                  className="h-4 w-4 text-slate-400 shrink-0 cursor-grab"
                  aria-hidden="true"
                />
                <input
                  type="checkbox"
                  checked={item.visible}
                  disabled={!item.customizable}
                  onChange={() => toggleVisible(idx)}
                  aria-label={`Toggle visibility for ${item.title}`}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-indigo-500 cursor-pointer disabled:opacity-50"
                />
                <div className="min-w-0">
                  <div className="font-medium text-slate-900 truncate">
                    {item.title}
                  </div>
                  <div className="text-[11px] text-slate-400 capitalize truncate">
                    {item.module} • {item.type.replace("_", " ")}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {item.supportedSizes.length > 1 && (
                  <select
                    aria-label={`Size for ${item.title}`}
                    value={item.size}
                    onChange={(e) =>
                      changeSize(idx, e.target.value as DashboardWidgetSize)
                    }
                    className="h-7 rounded-lg border border-slate-200 bg-slate-50 px-2 text-[11px] font-medium text-slate-700"
                  >
                    {item.supportedSizes.map((sz) => (
                      <option key={sz} value={sz}>
                        {sz}
                      </option>
                    ))}
                  </select>
                )}

                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveItem(idx, idx - 1)}
                  className="p-1 rounded-md border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-50 disabled:opacity-30 cursor-pointer"
                  aria-label={`Move ${item.title} up`}
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === items.length - 1}
                  onClick={() => moveItem(idx, idx + 1)}
                  className="p-1 rounded-md border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-50 disabled:opacity-30 cursor-pointer"
                  aria-label={`Move ${item.title} down`}
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {error && (
          <div className="mx-5 mb-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}

        <div className="px-5 py-4 border-t border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Default</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 text-white px-4 py-2 text-xs font-semibold hover:bg-indigo-700 transition-colors cursor-pointer disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{saving ? "Saving..." : "Save Layout"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

