import {
  ConfiguredDashboardWidget,
  DashboardDateFilterValue,
  DashboardDatePreset,
  DashboardDateWindowMeta,
  DashboardScopeMeta,
} from "../types/dashboard.types";

/**
 * Excludes Quick Actions widgets from Dynamic Dashboard rendering and customization.
 */
export function filterDisplayWidgets(
  widgets: ConfiguredDashboardWidget[] | undefined | null,
): ConfiguredDashboardWidget[] {
  if (!widgets || widgets.length === 0) return [];
  return widgets.filter(
    (widget) =>
      widget.type !== "quick_action" && widget.key !== "dashboard.quick_actions",
  );
}

export const DASHBOARD_DATE_PRESET_LABELS: Record<DashboardDatePreset, string> = {
  today: "Today",
  yesterday: "Yesterday",
  this_week: "This Week",
  last_7_days: "Last 7 Days",
  this_month: "This Month",
  last_month: "Last Month",
  this_year: "This Year",
  custom: "Custom Date Range",
};

export function formatPresetLabel(preset?: DashboardDatePreset | string): string {
  if (!preset) return "This Month";
  return (
    DASHBOARD_DATE_PRESET_LABELS[preset as DashboardDatePreset] ||
    preset.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
  );
}

export function formatMetricValue(
  value: number | null | undefined,
  valueFormat?: "number" | "currency" | "percentage",
  preFormatted?: string,
): string {
  if (value === null || value === undefined) {
    return "Not available";
  }
  if (preFormatted && String(preFormatted).trim() !== "") {
    return preFormatted;
  }

  const num = Number(value);
  if (Number.isNaN(num)) return "Not available";

  if (valueFormat === "currency") {
    const abs = Math.abs(num);
    const sign = num < 0 ? "-" : "";
    if (abs >= 10_000_000) {
      return `${sign}₹${(abs / 10_000_000).toFixed(2)} Cr`;
    }
    if (abs >= 100_000) {
      return `${sign}₹${(abs / 100_000).toFixed(2)} L`;
    }
    return `${sign}₹${abs.toLocaleString("en-IN")}`;
  }

  if (valueFormat === "percentage") {
    return `${num.toFixed(1)}%`;
  }

  return num.toLocaleString("en-IN");
}

export function formatDateDisplay(isoOrYmd?: string): string {
  if (!isoOrYmd) return "";
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoOrYmd.trim());
  if (match) {
    const dt = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
    return dt.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });
  }
  const dt = new Date(isoOrYmd);
  if (Number.isNaN(dt.getTime())) return isoOrYmd;
  return dt.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateWindowLabel(window?: DashboardDateWindowMeta | null): string {
  if (!window) return "";
  const start = formatDateDisplay(window.startDate);
  const end = formatDateDisplay(window.endDate);
  const rangeStr = start && end && start !== end ? `${start} – ${end}` : start || end;
  return window.timezone ? `${rangeStr} (${window.timezone})` : rangeStr;
}

export function formatScopeLabel(scope?: DashboardScopeMeta | null): string {
  if (!scope) return "Authorized Workspace";
  if (scope.scopeType === "assigned") {
    const roleLabel =
      scope.assignedRole === "telecaller"
        ? "Telecaller Assigned"
        : scope.assignedRole === "counselor"
          ? "Counselor Assigned"
          : "My Assigned";
    return scope.branchName ? `${roleLabel} • ${scope.branchName}` : roleLabel;
  }
  if (scope.scopeType === "branch") {
    return scope.branchName ? `Branch: ${scope.branchName}` : "Assigned Branch";
  }
  if (scope.scopeType === "organization") {
    return scope.branchName ? `Organization • ${scope.branchName}` : "Organization-wide";
  }
  return "Self Scope";
}

export function formatRelativeTimestamp(timestamp?: string, timezone?: string): string {
  if (!timestamp) return "";
  const dt = new Date(timestamp);
  if (Number.isNaN(dt.getTime())) return timestamp;

  const diffMs = Date.now() - dt.getTime();
  const diffMin = Math.floor(diffMs / 60_000);
  if (diffMin >= 0 && diffMin < 1) return "Just now";
  if (diffMin >= 1 && diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr >= 1 && diffHr < 24) return `${diffHr}h ago`;

  try {
    return dt.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      ...(timezone ? { timeZone: timezone } : {}),
    });
  } catch {
    return dt.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
  }
}

export function validateCustomDateRange(filter: DashboardDateFilterValue): string | null {
  if (filter.dateRange !== "custom") return null;
  if (!filter.startDate || !filter.endDate) {
    return "Please select both start and end dates.";
  }
  if (filter.startDate > filter.endDate) {
    return "Start date cannot be after end date.";
  }
  return null;
}

