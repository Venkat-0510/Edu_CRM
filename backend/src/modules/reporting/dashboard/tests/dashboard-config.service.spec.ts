import { BadRequestException, ForbiddenException, ValidationPipe } from '@nestjs/common';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { StatusEnum } from '@prisma/client';
import * as supertest from 'supertest';
const request = (supertest as any).default || supertest;

import { PrismaService } from '../../../../database/prisma.service';
import { EffectivePermissionsService } from '../../../core/permissions/services/effective-permissions.service';
import { JwtAuthGuard } from '../../../core/auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../core/auth/guards/permissions.guard';
import { DashboardConfigService } from '../dashboard-config.service';
import { DashboardController } from '../dashboard.controller';
import { DashboardDataService } from '../dashboard-data.service';
import { DashboardService } from '../dashboard.service';

const JWT_SECRET = 'test_dashboard_phase2_jwt_secret';

function buildFullSystemCatalog() {
  const specs = [
    { name: 'Dashboard', actions: ['dashboard.view', 'dashboard.export'] },
    {
      name: 'Lead Management',
      actions: [
        'leads.view',
        'leads.create',
        'leads.edit',
        'leads.delete',
        'leads.assign',
        'leads.export',
      ],
    },
    {
      name: 'Follow-ups',
      actions: ['followups.view', 'followups.create', 'followups.edit', 'followups.delete'],
    },
    {
      name: 'Counseling',
      actions: ['counseling.view', 'counseling.create', 'counseling.edit', 'counseling.approve'],
    },
    {
      name: 'Admissions',
      actions: ['admissions.view', 'admissions.create', 'admissions.edit', 'admissions.approve'],
    },
    {
      name: 'Students',
      actions: ['students.view', 'students.create', 'students.edit'],
    },
    {
      name: 'Finance',
      actions: [
        'finance.view',
        'finance.collect_fee',
        'finance.edit_payment',
        'finance.refund',
        'finance.export_reports',
      ],
    },
    {
      name: 'Documents',
      actions: ['documents.view', 'documents.create', 'documents.verify', 'documents.reject'],
    },
    {
      name: 'WhatsApp',
      actions: ['whatsapp.view', 'whatsapp.send_message'],
    },
    {
      name: 'Meetings',
      actions: ['meetings.view', 'meetings.create'],
    },
    {
      name: 'Tasks & Calendar',
      actions: ['tasks.view', 'tasks.create'],
    },
    {
      name: 'Reports & Analytics',
      actions: ['reports.view', 'reports.export_excel'],
    },
  ];

  return specs.map((spec, idx) => ({
    id: `mod-${idx}`,
    name: spec.name,
    status: StatusEnum.ACTIVE,
    deletedAt: null,
    permissions: spec.actions.map((actionKey, pIdx) => ({
      id: `perm-${idx}-${pIdx}`,
      name: actionKey,
      actionKey,
      description: actionKey,
      isDefault: true,
      status: StatusEnum.ACTIVE,
      deletedAt: null,
    })),
  }));
}

describe('DashboardConfigService & Permission-Driven Dashboard Config API', () => {
  let configService: DashboardConfigService;
  let catalogModules: any[];
  let subscriptionRecord: any;
  let preferencesStore: Map<string, any>;
  let usersStore: Map<string, any>;

  const createPrismaMock = () => ({
    systemModule: {
      findMany: jest.fn().mockImplementation(async () => catalogModules),
    },
    subscription: {
      findMany: jest
        .fn()
        .mockImplementation(async () => (subscriptionRecord ? [subscriptionRecord] : [])),
    },
    user: {
      findFirst: jest.fn().mockImplementation(async ({ where }: any) => {
        return usersStore.get(where?.id) || null;
      }),
    },
    permissionTemplate: {
      findFirst: jest.fn().mockResolvedValue(null),
    },
    userDashboardPreference: {
      findUnique: jest.fn().mockImplementation(async ({ where }: any) => {
        return preferencesStore.get(where?.userId) || null;
      }),
      upsert: jest.fn().mockImplementation(async ({ where, create, update }: any) => {
        const existing = preferencesStore.get(where.userId);
        const next = existing
          ? { ...existing, ...update, updatedAt: new Date() }
          : { id: `pref-${where.userId}`, ...create, createdAt: new Date(), updatedAt: new Date() };
        preferencesStore.set(where.userId, next);
        return next;
      }),
    },
  });

  beforeEach(async () => {
    catalogModules = buildFullSystemCatalog();
    subscriptionRecord = {
      id: 'sub-legacy-1',
      status: 'ACTIVE',
      planId: 'plan-enterprise',
      plan: {
        id: 'plan-enterprise',
        name: 'Enterprise',
        status: StatusEnum.ACTIVE,
        deletedAt: null,
        features: ['Up to 20 Branches', 'Multi-tenant Isolation'],
        moduleEntitlements: null, // Legacy plan default
      },
    };
    preferencesStore = new Map();
    usersStore = new Map();

    const prismaMock = createPrismaMock();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DashboardConfigService,
        EffectivePermissionsService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    configService = module.get<DashboardConfigService>(DashboardConfigService);
  });

  describe('Panel type preservation & Dynamic routing discrimination', () => {
    it('preserves CrafZio Platform, Organization Super Admin, Branch Admin, and lead_entry_user kiosk panels while routing regular roles & Lead Entry Executive template to DYNAMIC', async () => {
      const platformOwner = {
        id: 'u-platform',
        organizationId: 'org-1',
        status: StatusEnum.ACTIVE,
        deletedAt: null,
        designation: 'CRAFZIO_ADMIN',
      };
      const superAdmin = {
        id: 'u-super',
        organizationId: 'org-1',
        status: StatusEnum.ACTIVE,
        deletedAt: null,
        designation: 'Super Admin',
      };
      const branchAdmin = {
        id: 'u-branch',
        organizationId: 'org-1',
        status: StatusEnum.ACTIVE,
        deletedAt: null,
        designation: 'Branch Admin',
      };
      const kioskUser = {
        id: 'u-kiosk',
        organizationId: 'org-1',
        status: StatusEnum.ACTIVE,
        deletedAt: null,
        designation: 'lead_entry_user',
        permissionTemplate: {
          id: 'tpl-le',
          name: 'Lead Entry',
          status: StatusEnum.ACTIVE,
          deletedAt: null,
          modules: [{ module: 'Lead Management', permissions: { view: true, create: true } }],
        },
      };
      const leadEntryExec = {
        id: 'u-le-exec',
        organizationId: 'org-1',
        status: StatusEnum.ACTIVE,
        deletedAt: null,
        designation: 'Lead Entry Executive',
        permissionTemplate: {
          id: 'tpl-lee',
          name: 'Lead Entry Executive',
          status: StatusEnum.ACTIVE,
          deletedAt: null,
          modules: [{ module: 'Lead Management', permissions: { view: true, create: true } }],
        },
      };
      const futureCustomRole = {
        id: 'u-custom-future',
        organizationId: 'org-1',
        status: StatusEnum.ACTIVE,
        deletedAt: null,
        designation: 'Regional Placement Coordinator',
        permissionTemplate: {
          id: 'tpl-future',
          name: 'Regional Placement Coordinator',
          status: StatusEnum.ACTIVE,
          deletedAt: null,
          modules: [{ module: 'Students', permissions: { view: true } }],
        },
      };

      expect((await configService.getDashboardConfig(platformOwner)).dashboardType).toBe('CRAFZIO_PLATFORM');
      expect((await configService.getDashboardConfig(superAdmin)).dashboardType).toBe('SUPER_ADMIN');
      expect((await configService.getDashboardConfig(branchAdmin)).dashboardType).toBe('BRANCH_ADMIN');
      expect((await configService.getDashboardConfig(kioskUser)).dashboardType).toBe('LEAD_ENTRY_PORTAL');

      const leeConfig = await configService.getDashboardConfig(leadEntryExec);
      expect(leeConfig.dashboardType).toBe('DYNAMIC');
      expect(leeConfig.authorizedModules).toEqual(['leads']);

      const customConfig = await configService.getDashboardConfig(futureCustomRole);
      expect(customConfig.dashboardType).toBe('DYNAMIC');
      expect(customConfig.authorizedModules).toEqual(['students']);
      expect(customConfig.widgets.every((w) => w.module === 'students' || w.module === 'dashboard')).toBe(true);
    });
  });

  describe('Permission & Action-Level Filtering (Users A, B, C, D)', () => {
    it('User A (leads.view=true, leads.create=false, finance.view=false) gets lead widgets without finance or Add Lead quick action', async () => {
      const userA = {
        id: 'user-a',
        organizationId: 'org-1',
        status: StatusEnum.ACTIVE,
        deletedAt: null,
        designation: 'Lead Viewer',
        permissionTemplate: {
          id: 'tpl-a',
          name: 'Lead Viewer',
          status: StatusEnum.ACTIVE,
          deletedAt: null,
          modules: [
            { module: 'Dashboard', permissions: { view: true } },
            { module: 'Lead Management', permissions: { view: true, create: false, assign: false } },
          ],
        },
      };

      const cfg = await configService.getDashboardConfig(userA);
      const keys = cfg.widgets.map((w) => w.key);
      const actionKeys = cfg.quickActions.map((a) => a.key);

      expect(cfg.dashboardType).toBe('DYNAMIC');
      expect(cfg.hasAnyModuleAccess).toBe(true);
      expect(keys).toContain('leads.total');
      expect(keys).toContain('leads.status_distribution');
      expect(keys).toContain('dashboard.recent_activities');
      expect(keys.some((k) => k.startsWith('finance.'))).toBe(false);
      expect(actionKeys).not.toContain('leads.create');
      expect(keys).not.toContain('dashboard.quick_actions');
    });

    it('User B (counseling.view+create, admissions.view, finance.view=false) shows counseling + admissions widgets and Schedule Counseling, hides Approve Admission & finance', async () => {
      const userB = {
        id: 'user-b',
        organizationId: 'org-1',
        status: StatusEnum.ACTIVE,
        deletedAt: null,
        designation: 'Counselor',
        permissionTemplate: {
          id: 'tpl-b',
          name: 'Counselor Custom',
          status: StatusEnum.ACTIVE,
          deletedAt: null,
          modules: [
            { module: 'Counseling', permissions: { view: true, create: true } },
            { module: 'Admissions', permissions: { view: true, approve: false, create: false } },
          ],
        },
      };

      const cfg = await configService.getDashboardConfig(userB);
      const keys = cfg.widgets.map((w) => w.key);
      const actionKeys = cfg.quickActions.map((a) => a.key);
      const taskKeys = cfg.authorizedTaskCategories.map((t) => t.key);

      expect(keys).toContain('counseling.today');
      expect(keys).toContain('counseling.performance');
      expect(keys).toContain('admissions.total');
      expect(keys).toContain('admissions.conversion_trend');
      expect(keys.some((k) => k.startsWith('finance.'))).toBe(false);

      expect(actionKeys).toContain('counseling.create');
      expect(actionKeys).not.toContain('admissions.create');
      expect(actionKeys).not.toContain('admissions.approve');
      // Admissions pending approval task queue requires admissions.approve action permission!
      expect(taskKeys).toContain('counseling.upcoming');
      expect(taskKeys).not.toContain('admissions.pending_approval');
    });

    it('User C (finance.view + finance.collect_fee, finance.refund=false) shows finance KPIs/charts and Collect Fee, hides Process Refund', async () => {
      const userC = {
        id: 'user-c',
        organizationId: 'org-1',
        status: StatusEnum.ACTIVE,
        deletedAt: null,
        designation: 'Accountant',
        permissionTemplate: {
          id: 'tpl-c',
          name: 'Accountant Custom',
          status: StatusEnum.ACTIVE,
          deletedAt: null,
          modules: [
            {
              module: 'Finance',
              actionPermissions: {
                'finance.view': true,
                'finance.collect_fee': true,
                'finance.refund': false,
              },
            },
          ],
        },
      };

      const cfg = await configService.getDashboardConfig(userC);
      const keys = cfg.widgets.map((w) => w.key);
      const actionKeys = cfg.quickActions.map((a) => a.key);

      expect(keys).toContain('finance.total_collection');
      expect(keys).toContain('finance.collection_trend');
      expect(actionKeys).toContain('finance.collect_fee');
      expect(actionKeys).not.toContain('finance.refund');
      expect(cfg.authorizedTaskCategories.map((t) => t.key)).toContain('finance.pending_collection');
    });

    it('User D (zero business-module view permissions, even with dashboard.view=true) gets clean Access Restricted state and zero widgets', async () => {
      const userDWithDashOnly = {
        id: 'user-d1',
        organizationId: 'org-1',
        status: StatusEnum.ACTIVE,
        deletedAt: null,
        designation: 'Restricted Staff',
        permissionTemplate: {
          id: 'tpl-d1',
          name: 'Empty Dash Only',
          status: StatusEnum.ACTIVE,
          deletedAt: null,
          modules: [{ module: 'Dashboard', permissions: { view: true } }],
        },
      };
      const userDAllEmpty = {
        id: 'user-d2',
        organizationId: 'org-1',
        status: StatusEnum.ACTIVE,
        deletedAt: null,
        designation: 'No Access Role',
        permissionTemplate: {
          id: 'tpl-d2',
          name: 'Zero Role',
          status: StatusEnum.ACTIVE,
          deletedAt: null,
          modules: [],
        },
      };

      for (const userD of [userDWithDashOnly, userDAllEmpty]) {
        const cfg = await configService.getDashboardConfig(userD);
        expect(cfg.dashboardType).toBe('DYNAMIC');
        expect(cfg.hasAnyModuleAccess).toBe(false);
        expect(cfg.authorizedModules).toEqual([]);
        expect(cfg.widgets).toEqual([]);
        expect(cfg.quickActions).toEqual([]);
        expect(cfg.authorizedActivitySources).toEqual([]);
        expect(cfg.authorizedTaskCategories).toEqual([]);
        expect(cfg.emptyState).toEqual({
          code: 'ACCESS_RESTRICTED',
          title: 'Access Restricted',
          message: expect.stringContaining('do not have access'),
          helpLabel: 'Help & Support',
          helpView: 'help',
        });
      }
    });

    it('respects custom allow and explicit custom deny overrides inside widget & action resolution', async () => {
      const userCustom = {
        id: 'u-custom-override',
        organizationId: 'org-1',
        status: StatusEnum.ACTIVE,
        deletedAt: null,
        designation: 'Telecaller',
        permissionTemplate: {
          id: 'tpl-tel',
          name: 'Telecaller',
          status: StatusEnum.ACTIVE,
          deletedAt: null,
          modules: [
            { module: 'Lead Management', permissions: { view: true, create: true } },
            { module: 'Documents', permissions: { view: false, verify: false } },
          ],
        },
        customPermissions: [
          {
            module: 'Lead Management',
            actionPermissions: { 'leads.create': false }, // explicit deny!
          },
          {
            module: 'Documents',
            actionPermissions: { 'documents.view': true, 'documents.verify': true }, // explicit grant!
          },
        ],
      };

      const cfg = await configService.getDashboardConfig(userCustom);
      const keys = cfg.widgets.map((w) => w.key);
      const actionKeys = cfg.quickActions.map((a) => a.key);

      expect(keys).toContain('leads.total');
      expect(keys).toContain('documents.pending_verification');
      expect(actionKeys).not.toContain('leads.create');
      expect(actionKeys).toContain('documents.verify');
    });
  });

  describe('Subscription Module Gating', () => {
    it('hides widgets and quick actions for modules omitted from explicit plan moduleEntitlements', async () => {
      subscriptionRecord = {
        id: 'sub-leads-followups',
        status: 'ACTIVE',
        planId: 'plan-custom-1',
        plan: {
          id: 'plan-custom-1',
          name: 'Telecalling Suite',
          status: StatusEnum.ACTIVE,
          deletedAt: null,
          features: ['Finance Included Promo Label'], // marketing text must NOT unlock finance
          moduleEntitlements: ['dashboard', 'leads', 'followups'],
        },
      };

      const staffUser = {
        id: 'u-sub-check',
        organizationId: 'org-2',
        status: StatusEnum.ACTIVE,
        deletedAt: null,
        designation: 'Operations Coordinator',
        permissionTemplate: {
          id: 'tpl-ops',
          name: 'Ops Coordinator',
          status: StatusEnum.ACTIVE,
          deletedAt: null,
          modules: [
            { module: 'Lead Management', permissions: { view: true, create: true } },
            { module: 'Finance', permissions: { view: true, create: true } },
            { module: 'Documents', permissions: { view: true } },
          ],
        },
      };

      const cfg = await configService.getDashboardConfig(staffUser);
      expect(cfg.subscription.mode).toBe('EXPLICIT_ENTITLEMENTS');
      expect(cfg.authorizedModules).toEqual(['leads']);
      expect(cfg.widgets.some((w) => w.key === 'leads.total')).toBe(true);
      expect(cfg.widgets.some((w) => w.module === 'finance')).toBe(false);
      expect(cfg.widgets.some((w) => w.module === 'documents')).toBe(false);
      expect(cfg.quickActions.map((q) => q.key)).toEqual(['leads.create']);

      await expect(configService.assertAndResolveWidget(staffUser, 'finance.total_collection')).rejects.toThrow(
        ForbiddenException,
      );
      await expect(configService.assertAndResolveWidget(staffUser, 'leads.total')).resolves.toBeDefined();
    });

    it('returns SUBSCRIPTION_INACTIVE empty state when organization subscription is suspended', async () => {
      subscriptionRecord.status = 'SUSPENDED';

      const staffUser = {
        id: 'u-susp',
        organizationId: 'org-3',
        status: StatusEnum.ACTIVE,
        deletedAt: null,
        designation: 'Counselor',
        permissionTemplate: {
          id: 'tpl-c',
          name: 'Counselor',
          status: StatusEnum.ACTIVE,
          deletedAt: null,
          modules: [{ module: 'Lead Management', permissions: { view: true } }],
        },
      };

      const cfg = await configService.getDashboardConfig(staffUser);
      expect(cfg.hasAnyModuleAccess).toBe(false);
      expect(cfg.widgets).toEqual([]);
      expect(cfg.emptyState?.code).toBe('SUBSCRIPTION_INACTIVE');
    });
  });

  describe('User Dashboard Preferences & Security Isolation', () => {
    it('merges authorized layout preferences, strips revoked widget preferences, and prevents privilege escalation', async () => {
      const userId = 'u-pref-test';
      const userWithLeadsOnly = {
        id: userId,
        organizationId: 'org-1',
        status: StatusEnum.ACTIVE,
        deletedAt: null,
        designation: 'Telecaller',
        permissionTemplate: {
          id: 'tpl-tel',
          name: 'Telecaller',
          status: StatusEnum.ACTIVE,
          deletedAt: null,
          modules: [{ module: 'Lead Management', permissions: { view: true } }],
        },
      };

      // Simulate stale preference row containing a previously permitted finance widget
      preferencesStore.set(userId, {
        id: 'pref-1',
        userId,
        defaultDateRange: 'last_7_days',
        layout: [
          { widgetKey: 'finance.total_collection', visible: true, order: 1, size: 'small' },
          { widgetKey: 'leads.open', visible: true, order: 2, size: 'medium' },
          { widgetKey: 'leads.total', visible: false, order: 3, size: 'small' },
        ],
      });

      const cfg = await configService.getDashboardConfig(userWithLeadsOnly);
      expect(cfg.defaultDateRange).toBe('last_7_days');
      // Revoked finance widget must NOT appear in merged output
      expect(cfg.widgets.some((w) => w.key === 'finance.total_collection')).toBe(false);
      // Saved ordering & sizing apply to authorized leads.open and leads.total
      expect(cfg.widgets[0].key).toBe('leads.open');
      expect(cfg.widgets[0].size).toBe('medium');
      expect(cfg.widgets[1].key).toBe('leads.total');
      expect(cfg.widgets[1].visible).toBe(false);

      // Update preferences: attempting to save unauthorized finance.total_collection must strip it
      const updated = await configService.updatePreferences(userWithLeadsOnly, {
        defaultDateRange: 'this_week',
        layout: [
          { widgetKey: 'finance.total_collection', visible: true, order: 1, size: 'small' },
          { widgetKey: 'leads.total', visible: true, order: 1, size: 'small' },
        ],
      });
      expect(updated.defaultDateRange).toBe('this_week');
      expect(updated.widgets.some((w) => w.key === 'finance.total_collection')).toBe(false);
      expect(preferencesStore.get(userId).layout.some((l: any) => l.widgetKey === 'finance.total_collection')).toBe(
        false,
      );

      // Reset to default restores defaults
      const reset = await configService.updatePreferences(userWithLeadsOnly, {
        resetToDefault: true,
      });
      expect(reset.defaultDateRange).toBe('this_month');
      expect(preferencesStore.get(userId).layout).toEqual([]);

      // Rejects bogus keys and unsupported widget sizes
      await expect(
        configService.updatePreferences(userWithLeadsOnly, {
          layout: [{ widgetKey: 'unknown.hack', visible: true, order: 1 }],
        }),
      ).rejects.toThrow(BadRequestException);

      await expect(
        configService.updatePreferences(userWithLeadsOnly, {
          layout: [{ widgetKey: 'leads.total', visible: true, order: 1, size: 'full' }],
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('HTTP Dashboard Controller Config & Preferences Endpoints', () => {
    let app: INestApplication;
    let jwtService: JwtService;

    beforeEach(async () => {
      const zeroUserId = '11111111-1111-4111-8111-111111111111';
      const telecallerId = '22222222-2222-4222-8222-222222222222';
      const branchAdminId = '33333333-3333-4333-8333-333333333333';
      const superAdminId = '44444444-4444-4444-8444-444444444444';

      usersStore.set(zeroUserId, {
        id: zeroUserId,
        email: 'zero@vtech.com',
        firstName: 'Zero',
        lastName: 'User',
        organizationId: 'org-1',
        branchId: 'branch-1',
        branch: { id: 'branch-1', branchName: 'Main' },
        designation: 'Empty Custom Role',
        status: StatusEnum.ACTIVE,
        deletedAt: null,
        permissionTemplate: {
          id: 'tpl-zero',
          name: 'Empty Custom Role',
          status: StatusEnum.ACTIVE,
          deletedAt: null,
          modules: [],
        },
        customPermissions: null,
      });

      usersStore.set(telecallerId, {
        id: telecallerId,
        email: 'tele@vtech.com',
        firstName: 'Tele',
        lastName: 'Caller',
        organizationId: 'org-1',
        branchId: 'branch-1',
        branch: { id: 'branch-1', branchName: 'Main' },
        designation: 'Telecaller',
        status: StatusEnum.ACTIVE,
        deletedAt: null,
        permissionTemplate: {
          id: 'tpl-tel',
          name: 'Telecaller',
          status: StatusEnum.ACTIVE,
          deletedAt: null,
          modules: [
            { module: 'Dashboard', permissions: { view: true } },
            { module: 'Lead Management', permissions: { view: true, create: true } },
          ],
        },
        customPermissions: null,
      });

      usersStore.set(branchAdminId, {
        id: branchAdminId,
        email: 'ba@vtech.com',
        firstName: 'Branch',
        lastName: 'Admin',
        organizationId: 'org-1',
        branchId: 'branch-1',
        branch: { id: 'branch-1', branchName: 'Main' },
        designation: 'Branch Admin',
        status: StatusEnum.ACTIVE,
        deletedAt: null,
        permissionTemplate: {
          id: 'tpl-ba',
          name: 'Branch Admin',
          status: StatusEnum.ACTIVE,
          deletedAt: null,
          modules: [{ module: 'Dashboard', permissions: { view: true } }],
        },
        customPermissions: null,
      });

      usersStore.set(superAdminId, {
        id: superAdminId,
        email: 'sa@vtech.com',
        firstName: 'Super',
        lastName: 'Admin',
        organizationId: 'org-1',
        branchId: null,
        branch: null,
        designation: 'Super Admin',
        status: StatusEnum.ACTIVE,
        deletedAt: null,
        permissionTemplate: null,
        customPermissions: null,
      });

      const prismaMock = createPrismaMock();

      const moduleRef = await Test.createTestingModule({
        imports: [
          JwtModule.register({ secret: JWT_SECRET, signOptions: { expiresIn: '1h' } }),
        ],
        controllers: [DashboardController],
        providers: [
          DashboardConfigService,
          EffectivePermissionsService,
          JwtAuthGuard,
          PermissionsGuard,
          { provide: PrismaService, useValue: prismaMock },
          {
            provide: ConfigService,
            useValue: { get: (k: string) => (k === 'jwt.secret' ? JWT_SECRET : undefined) },
          },
          {
            provide: DashboardService,
            useValue: {
              getDashboardStats: jest.fn().mockResolvedValue({ success: true, data: { totalLeads: 5 } }),
            },
          },
          {
            provide: DashboardDataService,
            useValue: {},
          },
        ],
      }).compile();

      app = moduleRef.createNestApplication();
      app.setGlobalPrefix('api/v1');
      app.useGlobalPipes(
        new ValidationPipe({
          whitelist: true,
          transform: true,
          forbidNonWhitelisted: true,
        }),
      );
      await app.init();
      jwtService = moduleRef.get<JwtService>(JwtService);
    });

    afterEach(async () => {
      if (app) await app.close();
    });

    it('restricts GET /stats and GET /branch-stats to admin roles while allowing valid admin dashboards and rejecting Telecallers/zero-module users', async () => {
      const zeroToken = jwtService.sign({ sub: '11111111-1111-4111-8111-111111111111' });
      const teleToken = jwtService.sign({ sub: '22222222-2222-4222-8222-222222222222' });
      const baToken = jwtService.sign({ sub: '33333333-3333-4333-8333-333333333333' });
      const saToken = jwtService.sign({ sub: '44444444-4444-4444-8444-444444444444' });

      const configRes = await request(app.getHttpServer())
        .get('/api/v1/dashboard/config')
        .set('Authorization', `Bearer ${zeroToken}`)
        .expect(200);

      expect(configRes.body.success).toBe(true);
      expect(configRes.body.data.dashboardType).toBe('DYNAMIC');
      expect(configRes.body.data.hasAnyModuleAccess).toBe(false);
      expect(configRes.body.data.widgets).toEqual([]);
      expect(configRes.body.data.emptyState.code).toBe('ACCESS_RESTRICTED');

      // Zero-module and Telecaller tokens are rejected on admin-only legacy stats endpoints
      await request(app.getHttpServer())
        .get('/api/v1/dashboard/stats')
        .set('Authorization', `Bearer ${zeroToken}`)
        .expect(403);

      await request(app.getHttpServer())
        .get('/api/v1/dashboard/stats')
        .set('Authorization', `Bearer ${teleToken}`)
        .expect(403);

      await request(app.getHttpServer())
        .get('/api/v1/dashboard/branch-stats')
        .set('Authorization', `Bearer ${teleToken}`)
        .expect(403);

      // Branch Admin & Super Admin dashboards remain accessible
      const baStatsRes = await request(app.getHttpServer())
        .get('/api/v1/dashboard/branch-stats')
        .set('Authorization', `Bearer ${baToken}`)
        .expect(200);
      expect(baStatsRes.body.success).toBe(true);

      const saStatsRes = await request(app.getHttpServer())
        .get('/api/v1/dashboard/stats')
        .set('Authorization', `Bearer ${saToken}`)
        .expect(200);
      expect(saStatsRes.body.success).toBe(true);
    });

    it('validates DTOs strictly and persists preferences via PATCH /api/v1/dashboard/preferences', async () => {
      const teleToken = jwtService.sign({ sub: '22222222-2222-4222-8222-222222222222' });

      await request(app.getHttpServer())
        .patch('/api/v1/dashboard/preferences')
        .set('Authorization', `Bearer ${teleToken}`)
        .send({ defaultDateRange: 'invalid_range' })
        .expect(400);

      const patchRes = await request(app.getHttpServer())
        .patch('/api/v1/dashboard/preferences')
        .set('Authorization', `Bearer ${teleToken}`)
        .send({
          defaultDateRange: 'last_7_days',
          layout: [{ widgetKey: 'leads.open', visible: true, order: 1, size: 'medium' }],
        })
        .expect(200);

      expect(patchRes.body.success).toBe(true);
      expect(patchRes.body.data.defaultDateRange).toBe('last_7_days');
      expect(patchRes.body.data.widgets[0].key).toBe('leads.open');
      expect(patchRes.body.data.widgets[0].size).toBe('medium');
    });
  });
});

