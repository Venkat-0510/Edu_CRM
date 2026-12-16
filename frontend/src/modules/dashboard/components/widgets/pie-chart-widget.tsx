"use client";

import React, { useMemo } from "react";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from "recharts";
import {
  ConfiguredDashboardWidget,
  DashboardDateWindowMeta,
  DashboardWidgetDataResult,
} from "../../types/dashboard.types";
import { ChartCardShell } from "./chart-card-shell";

interface ChartWidgetProps {
  configWidget: ConfiguredDashboardWidget;
  data?: DashboardWidgetDataResult;
  dateWindow?: DashboardDateWindowMeta | null;
  loading?: boolean;
  error?: string;
  onRefresh?: (widgetKey: string) => void;
}

const PIE_COLORS = [
  "#635BDB",
  "#10B981",
  "#F59E0B",
  "#EF4444",
  "#8B5CF6",
  "#06B6D4",
  "#64748B",
];

export function PieChartWidget(props: ChartWidgetProps) {
  const { data } = props;

  const slices = useMemo(() => {
    return (data?.series || [])
      .map((s) => ({ name: s.label || s.key || "Other", value: Number(s.value || 0) }))
      .filter((s) => s.value >= 0);
  }, [data?.series]);

  const total = useMemo(
    () => slices.reduce((sum, s) => sum + s.value, 0),
    [slices],
  );

  return (
    <ChartCardShell {...props}>
      {slices.length === 0 || total === 0 ? (
        <div className="h-60 flex items-center justify-center text-xs text-slate-400">
          No category records available for the selected range.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={slices}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={80}
                  paddingAngle={2}
                >
                  {slices.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={PIE_COLORS[idx % PIE_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val: any) => Number(val).toLocaleString("en-IN")}
                  contentStyle={{
                    fontSize: "12px",
                    borderRadius: "10px",
                    border: "1px solid #e2e8f0",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {slices.map((item, idx) => {
              const pct = total > 0 ? Math.round((item.value / total) * 100) : 0;
              return (
                <div
                  key={item.name}
                  className="flex items-center justify-between gap-2 text-xs py-1 border-b border-slate-100 last:border-b-0"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                    />
                    <span className="text-slate-700 truncate">{item.name}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 tabular-nums">
                    <span className="font-semibold text-slate-900">
                      {item.value.toLocaleString("en-IN")}
                    </span>
                    <span className="text-[11px] text-slate-400 w-9 text-right">
                      {pct}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </ChartCardShell>
  );
}

