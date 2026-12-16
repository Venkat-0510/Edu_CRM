import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import {
  BUSINESS_DASHBOARD_MODULE_IDS,
  CanonicalModuleId,
  SubscriptionEntitlementResult,
} from '../../core/permissions/constants/canonical-modules';
import {
  EffectivePermissionResult,
  EffectivePermissionsService,
} from '../../core/permissions/services/effective-permissions.service';
import {
  DASHBOARD_ACTIVITY_SOURCES,
  DASHBOARD_DATE_PRESETS,
  DASHBOARD_QUICK_ACTIONS,
  DASHBOARD_TASK_SOURCES,
  DASHBOARD_WIDGET_BY_KEY,
  DASHBOARD_WIDGET_REGISTRY,
  DashboardDatePreset,
  DashboardQuickActionDefinition,
  DashboardWidgetDefinition,
  DashboardWidgetSize,
  DashboardWidgetType,
  DateFilterBehavior,
  DashboardDataScope,
  DashboardChartVariant,
} from './dashboard-widget-registry';
import { UpdateDashboardPreferencesDto } from './dto/dashboard.dto';

export type ResolvedDashboardType =
  | 'CRAFZIO_PLATFORM'
  | 'SUPER_ADMIN'
  | 'BRANCH_ADMIN'
  | 'LEAD_ENTRY_PORTAL'
  | 'DYNAMIC';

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
    mode: SubscriptionEntitlementResult['mode'];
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

interface SavedLayoutEntry {
  widgetKey: string;
  visible: boolean;
  order: number;
  size?: DashboardWidgetSize;
}

@Injectable()
export class DashboardConfigService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly effectivePermissionsService: EffectivePermissionsService,
  ) {}

  resolveDashboardType(user: any, effective: EffectivePermissionResult): ResolvedDashboardType {
    if (effective.isPlatformOwner) {
      return 'CRAFZIO_PLATFORM';
    }
    if (effective.isSuperAdmin) {
      return 'SUPER_ADMIN';
    }
    if (effective.isBranchAdmin) {
      return 'BRANCH_ADMIN';
    }
    const desigLower = String(user?.designation || '').toLowerCase().trim();
    if (desigLower === 'lead_entry_user') {
      return 'LEAD_ENTRY_PORTAL';
    }
    return 'DYNAMIC';
  }

  private hasPermissionForWidget(
    widget: DashboardWidgetDefinition,
    effective: EffectivePermissionResult,
    inactiveSet: Set<string>,
  ): boolean {
    if (
      !this.effectivePermissionsService.isModuleEnabledInSubscription(
        effective.subscription,
        widget.module,
      )
    ) {
      return false;
    }

    if (widget.requiredPermission) {
      return this.effectivePermissionsService.hasPermission(
        effective.grantedSet,
        widget.requiredPermission,
        inactiveSet,
      );
    }

    if (widget.requiredAnyPermissions && widget.requiredAnyPermissions.length > 0) {
      return widget.requiredAnyPermissions.some((key) =>
        this.effectivePermissionsService.hasPermission(effective.grantedSet, key, inactiveSet),
      );
    }

    return true;
  }

  private resolveAuthorizedSources(effective: EffectivePermissionResult, inactiveSet: Set<string>) {
    const subscriptionActive = effective.subscription.mode !== 'SUBSCRIPTION_INACTIVE';

    const quickActions = !subscriptionActive
      ? []
      : DASHBOARD_QUICK_ACTIONS.filter((action) => {
          if (
            !this.effectivePermissionsService.isModuleEnabledInSubscription(
              effective.subscription,
              action.module,
            )
          ) {
            return false;
          }
          return this.effectivePermissionsService.hasPermission(
            effective.grantedSet,
            action.requiredPermission,
            inactiveSet,
          );
        }).sort((a, b) => a.order - b.order);

    const authorizedActivitySources = !subscriptionActive
      ? []
      : DASHBOARD_ACTIVITY_SOURCES.filter((src) => {
          if (
            !this.effectivePermissionsService.isModuleEnabledInSubscription(
              effective.subscription,
              src.module,
            )
          ) {
            return false;
          }
          return this.effectivePermissionsService.hasPermission(
            effective.grantedSet,
            src.requiredPermission,
            inactiveSet,
          );
        }).map(({ key, label, module }) => ({ key, label, module }));

    const authorizedTaskCategories = !subscriptionActive
      ? []
      : DASHBOARD_TASK_SOURCES.filter((task) => {
          if (
            !this.effectivePermissionsService.isModuleEnabledInSubscription(
              effective.subscription,
              task.module,
            )
          ) {
            return false;
          }
          return task.requiredPermissions.every((perm) =>
            this.effectivePermissionsService.hasPermission(
              effective.grantedSet,
              perm,
              inactiveSet,
            ),
          );
        }).map(({ key, label, module, targetView }) => ({
          key,
          label,
          module,
          targetView,
        }));

    return {
      quickActions,
      authorizedActivitySources,
      authorizedTaskCategories,
    };
  }

  private resolveAuthorizedWidgets(
    effective: EffectivePermissionResult,
    inactiveSet: Set<string>,
    sources: {
      quickActions: DashboardQuickActionDefinition[];
      authorizedActivitySources: Array<{ key: string }>;
      authorizedTaskCategories: Array<{ key: string }>;
    },
  ): DashboardWidgetDefinition[] {
    if (effective.subscription.mode === 'SUBSCRIPTION_INACTIVE') {
      return [];
    }

    return DASHBOARD_WIDGET_REGISTRY.filter((widget) => {
      if (widget.key === 'dashboard.recent_activities') {
        return sources.authorizedActivitySources.length > 0;
      }
      if (widget.key === 'dashboard.pending_tasks') {
        return sources.authorizedTaskCategories.length > 0;
      }
      if (widget.key === 'dashboard.quick_actions') {
        return sources.quickActions.length > 0;
      }
      return this.hasPermissionForWidget(widget, effective, inactiveSet);
    });
  }

  private async loadUserPreference(userId: string | undefined): Promise<{
    layout: SavedLayoutEntry[];
    defaultDateRange: DashboardDatePreset;
  } | null> {
    if (!userId || !this.prisma) return null;
    const prefDelegate = (this.prisma as any).userDashboardPreference;
    if (!prefDelegate || typeof prefDelegate.findUnique !== 'function') {
      return null;
    }

    const row = await prefDelegate.findUnique({ where: { userId } });
    if (!row) return null;

    const rawLayout = Array.isArray(row.layout) ? row.layout : [];
    const layout: SavedLayoutEntry[] = [];
    for (const item of rawLayout) {
      if (!item || typeof item !== 'object' || typeof item.widgetKey !== 'string') continue;
      layout.push({
        widgetKey: item.widgetKey,
        visible: typeof item.visible === 'boolean' ? item.visible : true,
        order: typeof item.order === 'number' && Number.isFinite(item.order) ? item.order : 999,
        size: typeof item.size === 'string' ? (item.size as DashboardWidgetSize) : undefined,
      });
    }

    const dateRange: DashboardDatePreset = DASHBOARD_DATE_PRESETS.includes(row.defaultDateRange)
      ? row.defaultDateRange
      : 'this_month';

    return { layout, defaultDateRange: dateRange };
  }

  private mergeAuthorizedWidgetsWithPreference(
    authorizedWidgets: DashboardWidgetDefinition[],
    savedLayout: SavedLayoutEntry[] | undefined,
  ): ConfiguredDashboardWidget[] {
    const savedByKey = new Map<string, SavedLayoutEntry>();
    if (Array.isArray(savedLayout)) {
      for (const entry of savedLayout) {
        if (!savedByKey.has(entry.widgetKey)) {
          savedByKey.set(entry.widgetKey, entry);
        }
      }
    }

    const merged = authorizedWidgets.map((widget) => {
      // Preferences must never inject unauthorized widgets: we only lookup saved settings
      // for already-authorized widget keys.
      const saved = savedByKey.get(widget.key);
      const visible =
        saved && widget.customizable ? saved.visible : widget.defaultVisible;
      const size =
        saved?.size && widget.supportedSizes.includes(saved.size)
          ? saved.size
          : widget.size;
      const sortOrder = saved ? saved.order : 10000 + widget.defaultOrder;

      return {
        widget,
        sortOrder,
        visible,
        size,
      };
    });

    merged.sort((a, b) => {
      if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
      return a.widget.defaultOrder - b.widget.defaultOrder;
    });

    return merged.map((entry, idx) => ({
      key: entry.widget.key,
      title: entry.widget.title,
      description: entry.widget.description,
      module: entry.widget.module,
      requiredPermission: entry.widget.requiredPermission,
      type: entry.widget.type,
      ...(entry.widget.chartType ? { chartType: entry.widget.chartType } : {}),
      dataEndpoint: entry.widget.dataEndpoint,
      dataProvider: entry.widget.dataProvider,
      visible: entry.visible,
      defaultVisible: entry.widget.defaultVisible,
      order: idx + 1,
      size: entry.size,
      supportedSizes: entry.widget.supportedSizes,
      customizable: entry.widget.customizable,
      supportedDateFilters: entry.widget.supportedDateFilters,
      dateFilterBehavior: entry.widget.dateFilterBehavior,
      supportedDateRanges: entry.widget.supportedDateRanges,
      supportedScopes: entry.widget.supportedScopes,
      ...(entry.widget.valueFormat ? { valueFormat: entry.widget.valueFormat } : {}),
      ...(entry.widget.targetView ? { targetView: entry.widget.targetView } : {}),
    }));
  }

  async getDashboardConfig(
    user: any,
    preResolvedEffective?: EffectivePermissionResult,
  ): Promise<DashboardConfigPayload> {
    const effective =
      preResolvedEffective || (await this.effectivePermissionsService.resolveForUser(user));
    const dashboardType = this.resolveDashboardType(user, effective);
    const inactiveSet = new Set(effective.inactiveCatalogKeys || []);

    const sources = this.resolveAuthorizedSources(effective, inactiveSet);
    const authorizedWidgets = this.resolveAuthorizedWidgets(effective, inactiveSet, sources);

    const authorizedBusinessModules = BUSINESS_DASHBOARD_MODULE_IDS.filter((modId) => {
      if (
        !this.effectivePermissionsService.isModuleEnabledInSubscription(
          effective.subscription,
          modId,
        )
      ) {
        return false;
      }
      return authorizedWidgets.some((w) => w.module === modId) ||
        sources.quickActions.some((qa) => qa.module === modId);
    });

    // Enforce zero-business-module safety: even if only `dashboard.view` was set on a template,
    // a non-admin user with zero authorized business widgets or actions sees no widgets.
    const hasAnyModuleAccess =
      effective.subscription.mode !== 'SUBSCRIPTION_INACTIVE' &&
      (authorizedWidgets.length > 0 || sources.quickActions.length > 0);

    const finalAuthorizedWidgets = hasAnyModuleAccess ? authorizedWidgets : [];
    const userId = user?.id || user?.sub;
    const savedPref =
      dashboardType === 'DYNAMIC' ? await this.loadUserPreference(userId) : null;

    const configuredWidgets = this.mergeAuthorizedWidgetsWithPreference(
      finalAuthorizedWidgets,
      savedPref?.layout,
    );

    const emptyState: DashboardEmptyState | null = !hasAnyModuleAccess
      ? effective.subscription.mode === 'SUBSCRIPTION_INACTIVE'
        ? {
            code: 'SUBSCRIPTION_INACTIVE',
            title: 'Subscription Inactive',
            message:
              'Your organization subscription is currently inactive or suspended. Please contact your administrator or Help & Support.',
            helpLabel: 'Help & Support',
            helpView: 'help',
          }
        : {
            code: 'ACCESS_RESTRICTED',
            title: 'Access Restricted',
            message:
              'You currently do not have access to any CRM dashboard modules. Please contact your administrator or visit Help & Support.',
            helpLabel: 'Help & Support',
            helpView: 'help',
          }
      : null;

    return {
      dashboardType,
      hasAnyModuleAccess,
      defaultDateRange: savedPref?.defaultDateRange || 'this_month',
      supportedDateRanges: DASHBOARD_DATE_PRESETS,
      authorizedModules: authorizedBusinessModules,
      subscription: {
        mode: effective.subscription.mode,
        isRestricted: effective.subscription.isRestricted,
        status: effective.subscription.status,
        planId: effective.subscription.planId,
        planName: effective.subscription.planName,
        entitledModules: effective.subscription.entitledModules,
        restrictedModules: effective.subscription.restrictedModules,
      },
      widgets: configuredWidgets,
      quickActions: hasAnyModuleAccess ? sources.quickActions : [],
      authorizedActivitySources: hasAnyModuleAccess ? sources.authorizedActivitySources : [],
      authorizedTaskCategories: hasAnyModuleAccess ? sources.authorizedTaskCategories : [],
      emptyState,
    };
  }

  async assertAndResolveWidget(
    user: any,
    widgetKey: string,
    preResolvedEffective?: EffectivePermissionResult,
  ): Promise<{
    widget: DashboardWidgetDefinition;
    effective: EffectivePermissionResult;
  }> {
    const widget = DASHBOARD_WIDGET_BY_KEY.get(widgetKey);
    if (!widget) {
      throw new NotFoundException(`Dashboard widget '${widgetKey}' does not exist.`);
    }

    const effective =
      preResolvedEffective || (await this.effectivePermissionsService.resolveForUser(user));
    const inactiveSet = new Set(effective.inactiveCatalogKeys || []);
    const sources = this.resolveAuthorizedSources(effective, inactiveSet);
    const authorized = this.resolveAuthorizedWidgets(effective, inactiveSet, sources);

    if (!authorized.some((w) => w.key === widgetKey)) {
      throw new ForbiddenException(
        `Access denied for dashboard widget '${widgetKey}'. Required permission or subscription module is not granted.`,
      );
    }

    return { widget, effective };
  }

  async updatePreferences(
    user: any,
    dto: UpdateDashboardPreferencesDto,
    preResolvedEffective?: EffectivePermissionResult,
  ): Promise<DashboardConfigPayload> {
    const userId = user?.id || user?.sub;
    if (!userId) {
      throw new BadRequestException('Authenticated user identifier is required.');
    }

    const prefDelegate = (this.prisma as any)?.userDashboardPreference;
    if (!prefDelegate || typeof prefDelegate.upsert !== 'function') {
      throw new BadRequestException('Dashboard preference storage is unavailable.');
    }

    const effective =
      preResolvedEffective || (await this.effectivePermissionsService.resolveForUser(user));
    const inactiveSet = new Set(effective.inactiveCatalogKeys || []);
    const sources = this.resolveAuthorizedSources(effective, inactiveSet);
    const authorizedWidgets = this.resolveAuthorizedWidgets(effective, inactiveSet, sources);
    const authorizedKeySet = new Set(authorizedWidgets.map((w) => w.key));

    let nextLayout: SavedLayoutEntry[] | undefined;

    if (dto.resetToDefault) {
      nextLayout = [];
    } else if (dto.layout !== undefined) {
      const seen = new Set<string>();
      const sanitized: SavedLayoutEntry[] = [];

      for (const item of dto.layout) {
        const def = DASHBOARD_WIDGET_BY_KEY.get(item.widgetKey);
        if (!def) {
          throw new BadRequestException(`Unknown dashboard widget key '${item.widgetKey}'.`);
        }
        if (item.size && !def.supportedSizes.includes(item.size)) {
          throw new BadRequestException(
            `Widget '${item.widgetKey}' does not support size '${item.size}'.`,
          );
        }
        // Only persist entries for widgets currently authorized for this user
        if (!authorizedKeySet.has(item.widgetKey) || seen.has(item.widgetKey)) {
          continue;
        }
        seen.add(item.widgetKey);
        sanitized.push({
          widgetKey: item.widgetKey,
          visible: def.customizable ? item.visible : def.defaultVisible,
          order: item.order,
          size: item.size && def.supportedSizes.includes(item.size) ? item.size : def.size,
        });
      }

      nextLayout = sanitized;
    }

    const nextDateRange: DashboardDatePreset | undefined = dto.resetToDefault
      ? dto.defaultDateRange ?? 'this_month'
      : dto.defaultDateRange;

    const existing =
      typeof prefDelegate.findUnique === 'function'
        ? await prefDelegate.findUnique({ where: { userId } })
        : null;

    await prefDelegate.upsert({
      where: { userId },
      create: {
        userId,
        layout: nextLayout ?? [],
        defaultDateRange: nextDateRange ?? 'this_month',
      },
      update: {
        ...(nextLayout !== undefined ? { layout: nextLayout } : {}),
        ...(nextDateRange !== undefined
          ? { defaultDateRange: nextDateRange }
          : existing
            ? {}
            : { defaultDateRange: 'this_month' }),
      },
    });

    return this.getDashboardConfig(user, effective);
  }
}

