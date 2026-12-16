export type CanonicalModuleId =
  | 'dashboard'
  | 'leads'
  | 'followups'
  | 'counseling'
  | 'admissions'
  | 'students'
  | 'finance'
  | 'documents'
  | 'whatsapp'
  | 'meetings'
  | 'tasks'
  | 'reports'
  | 'masters'
  | 'users'
  | 'roles'
  | 'branches'
  | 'settings'
  | 'integrations'
  | 'audit';

export type ResolvedDashboardType =
  | 'CRAFZIO_PLATFORM'
  | 'SUPER_ADMIN'
  | 'BRANCH_ADMIN'
  | 'LEAD_ENTRY_PORTAL'
  | 'DYNAMIC';

export type DashboardDatePreset =
  | 'today'
  | 'yesterday'
  | 'this_week'
  | 'last_7_days'
  | 'this_month'
  | 'last_month'
  | 'this_year'
  | 'custom';

export type DashboardWidgetSize = 'small' | 'medium' | 'large' | 'full';
export type DashboardWidgetType = 'kpi' | 'chart' | 'activity' | 'task' | 'quick_action';
export type DashboardChartVariant = 'pie' | 'area' | 'bar' | 'funnel' | 'line';
export type DashboardDataScope = 'organization' | 'branch' | 'assigned' | 'self';
export type DateFilterBehavior = 'date_filtered' | 'lifetime_snapshot';
export type DataSourceStatus = 'REAL' | 'PARTIAL' | 'UNAVAILABLE';

export interface ConfiguredDashboardWidget {
  key: string;
  title: string;
  description: string;
  module: CanonicalModuleId;
  requiredPermission: string | null;
  type: DashboardWidgetType;
  chartType?: DashboardChartVariant;
  dataEndpoint: string;
  dataProvider: string;
  visible: boolean;
  defaultVisible: boolean;
  order: number;
  size: DashboardWidgetSize;
  supportedSizes: readonly DashboardWidgetSize[];
  customizable: boolean;
  supportedDateFilters: boolean;
  dateFilterBehavior: DateFilterBehavior;
  supportedDateRanges: readonly DashboardDatePreset[];
  supportedScopes: readonly DashboardDataScope[];
  valueFormat?: 'number' | 'currency' | 'percentage';
  targetView?: string;
}

export interface DashboardQuickActionDefinition {
  key: string;
  label: string;
  description: string;
  module: CanonicalModuleId;
  requiredPermission: string;
  targetView: string;
  actionType: 'navigate' | 'open_create_modal';
  order: number;
}

export interface DashboardEmptyState {
  code: 'ACCESS_RESTRICTED' | 'SUBSCRIPTION_INACTIVE';
  title: string;
  message: string;
  helpLabel: string;
  helpView: string;
}

export interface DashboardConfigPayload {
  dashboardType: ResolvedDashboardType;
  hasAnyModuleAccess: boolean;
  defaultDateRange: DashboardDatePreset;
  supportedDateRanges: readonly DashboardDatePreset[];
  authorizedModules: CanonicalModuleId[];
  subscription: {
    mode:
      | 'PLATFORM_EXEMPT'
      | 'LEGACY_NO_SUBSCRIPTION'
      | 'LEGACY_PRESERVED'
      | 'EXPLICIT_ENTITLEMENTS'
      | 'SUBSCRIPTION_INACTIVE';
    isRestricted: boolean;
    status: string | null;
    planId: string | null;
    planName: string | null;
    entitledModules: CanonicalModuleId[];
    restrictedModules: CanonicalModuleId[];
  };
  widgets: ConfiguredDashboardWidget[];
  quickActions: DashboardQuickActionDefinition[];
  authorizedActivitySources: Array<{
    key: string;
    label: string;
    module: CanonicalModuleId;
  }>;
  authorizedTaskCategories: Array<{
    key: string;
    label: string;
    module: CanonicalModuleId;
    targetView: string;
  }>;
  emptyState: DashboardEmptyState | null;
}

export interface WidgetChartPoint {
  label: string;
  key?: string;
  value?: number;
  secondaryValue?: number;
  series?: Record<string, number>;
}

export interface DashboardWidgetDataResult {
  key: string;
  title: string;
  module: CanonicalModuleId;
  type: DashboardWidgetType;
  chartType?: DashboardChartVariant;
  size: DashboardWidgetSize;
  available: boolean;
  dataSourceStatus: DataSourceStatus;
  dataSource: string;
  reason?: string;
  value: number | null;
  formattedValue?: string;
  valueFormat?: 'number' | 'currency' | 'percentage';
  dateFilterBehavior: DateFilterBehavior;
  supportedDateFilters: boolean;
  series?: WidgetChartPoint[];
  meta?: Record<string, any>;
  targetView?: string;
}

export interface DashboardDateWindowMeta {
  preset: DashboardDatePreset;
  timezone: string;
  startDate: string;
  endDate: string;
  todayDate?: string;
}

export interface DashboardScopeMeta {
  scopeType: DashboardDataScope;
  branchId: string | null;
  branchName: string | null;
  assignedRole: 'telecaller' | 'counselor' | null;
}

export interface DashboardSummaryResponse {
  dashboardType: ResolvedDashboardType;
  hasAnyModuleAccess: boolean;
  emptyState: DashboardEmptyState | null;
  dateWindow: DashboardDateWindowMeta;
  scope: DashboardScopeMeta;
  authorizedModules: CanonicalModuleId[];
  kpis: DashboardWidgetDataResult[];
  charts: DashboardWidgetDataResult[];
  widgetsByKey: Record<string, DashboardWidgetDataResult>;
  quickActions: DashboardQuickActionDefinition[];
}

export interface DashboardSingleWidgetResponse {
  widget: DashboardWidgetDataResult;
  dateWindow: DashboardDateWindowMeta;
  scope: DashboardScopeMeta;
}

export interface DashboardActivityItem {
  id: string;
  module: CanonicalModuleId;
  type: string;
  title: string;
  description: string;
  timestamp: string;
  branch: string;
  actor?: string;
  targetView: string;
  entityId?: string;
}

export interface DashboardActivitiesResponse {
  items: DashboardActivityItem[];
  authorizedSources: Array<{
    key: string;
    label: string;
    module: CanonicalModuleId;
  }>;
  dateWindow: DashboardDateWindowMeta;
}

export interface DashboardTaskItem {
  id: string;
  category: string;
  module: CanonicalModuleId;
  title: string;
  subtitle: string;
  priority: 'high' | 'medium' | 'low';
  dueDate?: string;
  status: string;
  branch?: string;
  targetView: string;
  entityId?: string;
}

export interface DashboardTasksResponse {
  items: DashboardTaskItem[];
  authorizedCategories: Array<{
    key: string;
    label: string;
    module: CanonicalModuleId;
    targetView: string;
  }>;
  unavailableCategories: Array<{
    key: string;
    label: string;
    status: 'UNAVAILABLE';
    reason: string;
  }>;
}

export interface DashboardDateFilterValue {
  dateRange: DashboardDatePreset;
  startDate?: string;
  endDate?: string;
}

export interface DashboardLayoutItemInput {
  widgetKey: string;
  visible: boolean;
  order: number;
  size?: DashboardWidgetSize;
}

export interface UpdateDashboardPreferencesInput {
  layout?: DashboardLayoutItemInput[];
  defaultDateRange?: DashboardDatePreset;
  resetToDefault?: boolean;
}

export type DashboardInvalidationEventType =
  | 'lead.created'
  | 'lead.updated'
  | 'followup.completed'
  | 'counseling.completed'
  | 'admission.created'
  | 'payment.collected'
  | 'document.verified';

export type DashboardSectionType = 'kpis' | 'charts' | 'activities' | 'tasks';

export interface DashboardInvalidationPayload {
  event: DashboardInvalidationEventType;
  modules: CanonicalModuleId[];
  widgetKeys: string[];
  sections: DashboardSectionType[];
  timestamp: string;
}

