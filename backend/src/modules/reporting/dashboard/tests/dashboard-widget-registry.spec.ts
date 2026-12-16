import {
  CANONICAL_MODULE_IDS,
  parseExplicitCanonicalEntitlements,
  resolveCanonicalModuleId,
} from '../../../core/permissions/constants/canonical-modules';
import {
  DASHBOARD_ACTIVITY_SOURCES,
  DASHBOARD_QUICK_ACTIONS,
  DASHBOARD_TASK_SOURCES,
  DASHBOARD_WIDGET_BY_KEY,
  DASHBOARD_WIDGET_REGISTRY,
} from '../dashboard-widget-registry';

describe('DashboardWidgetRegistry & Canonical Modules', () => {
  it('registers unique widget keys with valid module mappings and metadata', () => {
    const keys = DASHBOARD_WIDGET_REGISTRY.map((w) => w.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(DASHBOARD_WIDGET_BY_KEY.size).toBe(keys.length);

    for (const widget of DASHBOARD_WIDGET_REGISTRY) {
      expect(CANONICAL_MODULE_IDS).toContain(widget.module);
      expect(widget.title.trim().length).toBeGreaterThan(0);
      expect(widget.description.trim().length).toBeGreaterThan(0);
      expect(widget.dataEndpoint.startsWith('/api/v1/dashboard/')).toBe(true);
      expect(widget.dataProvider.trim().length).toBeGreaterThan(0);
      expect(widget.supportedSizes).toContain(widget.size);
      expect(widget.supportedScopes.length).toBeGreaterThan(0);
      expect(widget.supportedDateRanges.length).toBeGreaterThan(0);

      if (widget.type === 'kpi' || widget.type === 'chart') {
        expect(widget.requiredPermission).toBeTruthy();
        expect(widget.requiredPermission).toBe(`${widget.module}.view`);
      } else {
        expect(widget.requiredAnyPermissions?.length).toBeGreaterThan(0);
      }
    }
  });

  it('registers unique quick actions mapped to action-level permissions', () => {
    const actionKeys = DASHBOARD_QUICK_ACTIONS.map((a) => a.key);
    expect(new Set(actionKeys).size).toBe(actionKeys.length);

    for (const action of DASHBOARD_QUICK_ACTIONS) {
      expect(CANONICAL_MODULE_IDS).toContain(action.module);
      expect(action.requiredPermission).toContain('.');
      expect(action.requiredPermission).not.toMatch(/\.view$/);
      expect(action.targetView.trim().length).toBeGreaterThan(0);
    }
  });

  it('registers valid activity sources and action-aware task queues', () => {
    for (const src of DASHBOARD_ACTIVITY_SOURCES) {
      expect(CANONICAL_MODULE_IDS).toContain(src.module);
      expect(src.requiredPermission).toBe(`${src.module}.view`);
    }

    for (const task of DASHBOARD_TASK_SOURCES) {
      expect(CANONICAL_MODULE_IDS).toContain(task.module);
      expect(task.requiredPermissions.length).toBeGreaterThan(0);
    }
  });

  it('parses canonical module entitlements strictly without keyword guessing', () => {
    expect(parseExplicitCanonicalEntitlements(null)).toEqual({
      provided: false,
      validModules: [],
      invalidEntries: [],
    });

    const parsed = parseExplicitCanonicalEntitlements([
      'dashboard',
      'leads',
      'Follow-ups',
      'Tasks & Calendar',
      'Telecalling & Follow-ups', // free-text marketing string must NOT keyword-match
    ]);

    expect(parsed.provided).toBe(true);
    expect(parsed.validModules).toEqual(['dashboard', 'leads', 'followups', 'tasks']);
    expect(parsed.invalidEntries).toEqual(['Telecalling & Follow-ups']);

    expect(resolveCanonicalModuleId('Lead Management')).toBe('leads');
    expect(resolveCanonicalModuleId('Up to 20 Branches')).toBeNull();
  });
});

