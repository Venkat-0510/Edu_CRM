"use client";

import React, { useMemo } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import {
  ConfiguredDashboardWidget,
  DashboardDateWindowMeta,
  DashboardWidgetDataResult,
} from "../../types/dashboard.types";
import { formatMetricValue } from "../../utils/dashboard-format";
import { ChartCardShell } from "./chart-card-shell";

interface ChartWidgetProps {
  configWidget: ConfiguredDashboardWidget;
  data?: DashboardWidgetDataResult;
  dateWindow?: DashboardDateWindowMeta | null;
  loading?: boolean;
  error?: string;
  onRefresh?: (widgetKey: string) => void;
}

const AREA_COLORS = ["#635BDB", "#10B981", "#F59E0B"];

export function AreaChartWidget(props: ChartWidgetProps) {
  const { data, configWidget } = props;
  const isCurrency = configWidget.module === "finance" || configWidget.valueFormat === "currency";

  const { rows, seriesKeys } = useMemo(() => {
    const raw = data?.series || [];
    const keySet = new Set<string>();
    const normalized = raw.map((pt) => {
      const obj: Record<string, any> = {
        name: pt.label || pt.key || "",
      };
      if (pt.series && Object.keys(pt.series).length > 0) {
        for (const [k, v] of Object.entries(pt.series)) {
          keySet.add(k);
          obj[k] = Number(v || 0);
        }
      } else {
        keySet.add("value");
        obj.value = Number(pt.value || 0);
        if (typeof pt.secondaryValue === "number") {
          keySet.add("secondary");
          obj.secondary = pt.secondaryValue;
        }
      }
      return obj;
    });
    return { rows: normalized, seriesKeys: Array.from(keySet) };
  }, [data?.series]);

  return (
    <ChartCardShell {...props}>
      {rows.length === 0 ? (
        <div className="h-60 flex items-center justify-center text-xs text-slate-400">
          No trend data recorded for the selected period.
        </div>
      ) : (
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={rows} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: "#64748b" }}
                axisLine={{ stroke: "#e2e8f0" }}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "#64748b" }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => (isCurrency ? formatMetricValue(v, "currency") : String(v))}
                width={isCurrency ? 64 : 40}
              />
              <Tooltip
                formatter={(val: any, name: string) => [
                  isCurrency ? formatMetricValue(Number(val), "currency") : Number(val).toLocaleString("en-IN"),
                  name === "value" ? configWidget.title : name.replace(/\b\w/g, (c) => c.toUpperCase()),
                ]}
                contentStyle={{
                  fontSize: "12px",
                  borderRadius: "10px",
                  border: "1px solid #e2e8f0",
                }}
              />
              {seriesKeys.length > 1 && <Legend wrapperStyle={{ fontSize: "11px" }} />}
              {seriesKeys.map((k, idx) => {
                const color = AREA_COLORS[idx % AREA_COLORS.length];
                return (
                  <Area
                    key={k}
                    type="monotone"
                    dataKey={k}
                    name={k === "value" ? configWidget.title : k.replace(/\b\w/g, (c) => c.toUpperCase())}
                    stroke={color}
                    fill={color}
                    fillOpacity={0.12}
                    strokeWidth={2}
                  />
                );
              })}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartCardShell>
  );
}

