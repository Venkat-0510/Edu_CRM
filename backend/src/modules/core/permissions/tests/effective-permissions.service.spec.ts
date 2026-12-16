import { Test, TestingModule } from '@nestjs/testing';
import { StatusEnum } from '@prisma/client';
import { EffectivePermissionsService } from '../services/effective-permissions.service';
import { PrismaService } from '../../../../database/prisma.service';

describe('EffectivePermissionsService', () => {
  let service: EffectivePermissionsService;
  let mockCatalogModules: any[];

  beforeEach(async () => {
    mockCatalogModules = [
      {
        id: 'mod-dash',
        name: 'Dashboard',
        status: StatusEnum.ACTIVE,
        deletedAt: null,
        permissions: [
          {
            id: 'p-dash-view',
            name: 'View Dashboard',
            actionKey: 'dashboard.view',
            description: 'View dashboard',
            isDefault: true,
            status: StatusEnum.ACTIVE,
            deletedAt: null,
          },
          {
            id: 'p-dash-export',
            name: 'Export Dashboard',
            actionKey: 'dashboard.export',
            description: 'Export dashboard',
            isDefault: false,
            status: StatusEnum.ACTIVE,
            deletedAt: null,
          },
        ],
      },
      {
        id: 'mod-leads',
        name: 'Leads',
        status: StatusEnum.ACTIVE,
        deletedAt: null,
        permissions: [
          {
            id: 'p-leads-view',
            name: 'View Leads',
            actionKey: 'leads.view',
            description: 'View leads',
            isDefault: true,
            status: StatusEnum.ACTIVE,
            deletedAt: null,
          },
          {
            id: 'p-leads-create',
            name: 'Create Lead',
            actionKey: 'leads.create',
            description: 'Create leads',
            isDefault: true,
            status: StatusEnum.ACTIVE,
            deletedAt: null,
          },
          {
            id: 'p-leads-edit',
            name: 'Edit Lead',
            actionKey: 'leads.edit',
            description: 'Edit leads',
            isDefault: true,
            status: StatusEnum.ACTIVE,
            deletedAt: null,
          },
          {
            id: 'p-leads-delete',
            name: 'Delete Lead',
            actionKey: 'leads.delete',
            description: 'Delete leads',
            isDefault: false,
            status: StatusEnum.ACTIVE,
            deletedAt: null,
          },
          {
            id: 'p-leads-assign',
            name: 'Assign Lead',
            actionKey: 'leads.assign',
            description: 'Assign leads',
            isDefault: false,
            status: StatusEnum.ACTIVE,
            deletedAt: null,
          },
          {
            id: 'p-leads-export',
            name: 'Export Leads',
            actionKey: 'leads.export',
            description: 'Export leads',
            isDefault: false,
            status: StatusEnum.ACTIVE,
            deletedAt: null,
          },
          {
            id: 'p-leads-score',
            name: 'Calculate AI Score',
            actionKey: 'leads.ai_score',
            description: 'Custom non-standard action key',
            isDefault: false,
            status: StatusEnum.ACTIVE,
            deletedAt: null,
          },
        ],
      },
      {
        id: 'mod-fin',
        name: 'Finance',
        status: StatusEnum.ACTIVE,
        deletedAt: null,
        permissions: [
          {
            id: 'p-fin-view',
            name: 'View Finance',
            actionKey: 'finance.view',
            description: 'View ledger',
            isDefault: true,
            status: StatusEnum.ACTIVE,
            deletedAt: null,
          },
          {
            id: 'p-fin-collect',
            name: 'Collect Fee',
            actionKey: 'finance.collect_fee',
            description: 'Collect payment',
            isDefault: true,
            status: StatusEnum.ACTIVE,
            deletedAt: null,
          },
          {
            id: 'p-fin-refund',
            name: 'Issue Refund',
            actionKey: 'finance.refund',
            description: 'Issue refund',
            isDefault: false,
            status: StatusEnum.ACTIVE,
            deletedAt: null,
          },
          {
            id: 'p-fin-inactive',
            name: 'Deprecated Finance Key',
            actionKey: 'finance.legacy_export',
            description: 'Inactive key should never grant',
            isDefault: false,
            status: StatusEnum.INACTIVE,
            deletedAt: null,
          },
        ],
      },
      {
        id: 'mod-doc',
        name: 'Documents',
        status: StatusEnum.ACTIVE,
        deletedAt: null,
        permissions: [
          {
            id: 'p-doc-view',
            name: 'View Documents',
            actionKey: 'documents.view',
            description: 'View docs',
            isDefault: true,
            status: StatusEnum.ACTIVE,
            deletedAt: null,
          },
          {
            id: 'p-doc-create',
            name: 'Upload Document',
            actionKey: 'documents.create',
            description: 'Upload docs',
            isDefault: true,
            status: StatusEnum.ACTIVE,
            deletedAt: null,
          },
          {
            id: 'p-doc-verify',
            name: 'Verify Document',
            actionKey: 'documents.verify',
            description: 'Verify docs',
            isDefault: false,
            status: StatusEnum.ACTIVE,
            deletedAt: null,
          },
          {
            id: 'p-doc-reject',
            name: 'Reject Document',
            actionKey: 'documents.reject',
            description: 'Reject docs',
            isDefault: false,
            status: StatusEnum.ACTIVE,
            deletedAt: null,
          },
        ],
      },
      {
        id: 'mod-disabled',
        name: 'ArchivedModule',
        status: StatusEnum.INACTIVE,
        deletedAt: null,
        permissions: [
          {
            id: 'p-arch-view',
            name: 'View Archived',
            actionKey: 'archived.view',
            description: 'Inactive module permission',
            isDefault: false,
            status: StatusEnum.ACTIVE,
            deletedAt: null,
          },
        ],
      },
    ];

    const prismaMock = {
      systemModule: {
        findMany: jest.fn().mockImplementation(async () => mockCatalogModules),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EffectivePermissionsService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<EffectivePermissionsService>(EffectivePermissionsService);
  });

  it('inherits permissions cleanly from assigned PermissionTemplate', async () => {
    const user = {
      id: 'u-telecaller',
      status: StatusEnum.ACTIVE,
      deletedAt: null,
      designation: 'Telecaller',
      permissionTemplate: {
        id: 'tpl-telecaller',
        name: 'Telecaller',
        status: StatusEnum.ACTIVE,
        deletedAt: null,
        modules: [
          { module: 'Dashboard', permissions: { view: true, export: false } },
          { module: 'Leads', permissions: { view: true, create: true, edit: true, delete: false, assign: false } },
        ],
      },
      customPermissions: null,
    };

    const res = await service.resolveForUser(user);

    expect(res.grantedSet.has('dashboard.view')).toBe(true);
    expect(res.grantedSet.has('leads.view')).toBe(true);
    expect(res.grantedSet.has('leads.create')).toBe(true);
    expect(res.grantedSet.has('leads.edit')).toBe(true);
    expect(res.grantedSet.has('leads.delete')).toBe(false);
    expect(res.grantedSet.has('leads.assign')).toBe(false);
    expect(res.grantedSet.has('finance.view')).toBe(false);
    expect(res.moduleAccess.leads).toBe(true);
    expect(Boolean(res.moduleAccess.finance)).toBe(false);
  });

  it('gives zero permissions for 0-module custom template (never falls back to legacy Telecaller)', async () => {
    const user = {
      id: 'u-empty',
      status: StatusEnum.ACTIVE,
      deletedAt: null,
      designation: 'mmmm',
      role: 'mmmm',
      permissionTemplate: {
        id: 'tpl-empty',
        name: 'mmmm',
        status: StatusEnum.ACTIVE,
        deletedAt: null,
        modules: [],
      },
      customPermissions: null,
    };

    const res = await service.resolveForUser(user);
    expect(res.permissions).toEqual([]);
    expect(res.sidebar).toEqual(['help', 'notifications']);
    expect(res.grantedSet.has('leads.view')).toBe(false);
    expect(res.grantedSet.has('dashboard.view')).toBe(false);
  });

  it('applies custom allow and explicit custom deny overrides without falling back to template', async () => {
    const user = {
      id: 'u-custom',
      status: StatusEnum.ACTIVE,
      deletedAt: null,
      designation: 'Accountant',
      permissionTemplate: {
        id: 'tpl-acc',
        name: 'Accountant',
        status: StatusEnum.ACTIVE,
        deletedAt: null,
        modules: [
          {
            module: 'Finance',
            permissions: { view: true, create: true, approve: true },
            actionPermissions: {
              'finance.view': true,
              'finance.collect_fee': true,
              'finance.refund': true,
            },
          },
          {
            module: 'Leads',
            permissions: { view: false, create: false },
          },
        ],
      },
      customPermissions: [
        {
          module: 'Finance',
          permissions: { view: true, create: true, approve: true },
          actionPermissions: {
            'finance.refund': false, // explicit deny must block even though template has true!
          },
        },
        {
          module: 'Leads',
          permissions: { view: true },
          actionPermissions: {
            'leads.ai_score': true, // arbitrary custom non-verb DB permission key!
          },
        },
      ],
    };

    const res = await service.resolveForUser(user);

    // Unset keys in Finance inherit from template
    expect(res.grantedSet.has('finance.view')).toBe(true);
    expect(res.grantedSet.has('finance.collect_fee')).toBe(true);

    // Explicitly denied in custom override -> MUST remain false (CUSTOM_DENIED)
    expect(res.grantedSet.has('finance.refund')).toBe(false);
    const refundEntry = res.entries.find((e) => e.actionKey === 'finance.refund');
    expect(refundEntry?.source).toBe('CUSTOM_DENIED');

    // Explicitly allowed custom non-standard key
    expect(res.grantedSet.has('leads.view')).toBe(true);
    expect(res.grantedSet.has('leads.ai_score')).toBe(true);
    const aiScoreEntry = res.entries.find((e) => e.actionKey === 'leads.ai_score');
    expect(aiScoreEntry?.source).toBe('CUSTOM_ALLOWED');
  });

  it('blocks inactive permissions and inactive modules even for Super Admin', async () => {
    const superAdmin = {
      id: 'u-super',
      email: 'admin@vtech.com',
      status: StatusEnum.ACTIVE,
      deletedAt: null,
      designation: 'Super Admin',
      role: 'SUPER_ADMIN',
    };

    const res = await service.resolveForUser(superAdmin);

    expect(res.isSuperAdmin).toBe(true);
    expect(res.grantedSet.has('leads.view')).toBe(true);
    expect(res.grantedSet.has('finance.refund')).toBe(true);

    const inactiveSet = new Set(res.inactiveCatalogKeys);
    expect(service.hasPermission(res.grantedSet, 'finance.legacy_export', inactiveSet)).toBe(false);
    expect(service.hasPermission(res.grantedSet, 'archived.view', inactiveSet)).toBe(false);
    expect(res.grantedSet.has('finance.legacy_export')).toBe(false);
    expect(res.grantedSet.has('archived.view')).toBe(false);
  });

  it('supports canonical synonyms via hasPermission helper', async () => {
    const user = {
      id: 'u-syn',
      status: StatusEnum.ACTIVE,
      deletedAt: null,
      designation: 'Counselor',
      permissionTemplate: {
        id: 'tpl-syn',
        name: 'Counselor',
        status: StatusEnum.ACTIVE,
        deletedAt: null,
        modules: [
          {
            module: 'Leads',
            permissions: { view: true, create: true },
          },
          {
            module: 'Documents',
            permissions: { view: true, create: true },
          },
          {
            module: 'Finance',
            permissions: { create: true },
          },
        ],
      },
      customPermissions: null,
    };

    const res = await service.resolveForUser(user);
    const inactiveSet = new Set(res.inactiveCatalogKeys);

    expect(service.hasPermission(res.grantedSet, 'lead.create', inactiveSet)).toBe(true);
    expect(service.hasPermission(res.grantedSet, 'document.upload', inactiveSet)).toBe(true);
    expect(service.hasPermission(res.grantedSet, 'finance.collect', inactiveSet)).toBe(true);
    expect(service.hasPermission(res.grantedSet, 'lead.delete', inactiveSet)).toBe(false);
  });

  it('returns empty grantedSet for inactive or deleted users', async () => {
    const inactiveUser = {
      id: 'u-inactive',
      status: StatusEnum.INACTIVE,
      deletedAt: null,
      designation: 'Super Admin',
    };
    const deletedUser = {
      id: 'u-deleted',
      status: StatusEnum.ACTIVE,
      deletedAt: new Date(),
      designation: 'Super Admin',
    };

    const r1 = await service.resolveForUser(inactiveUser);
    const r2 = await service.resolveForUser(deletedUser);

    expect(r1.permissions).toEqual([]);
    expect(r1.isSuperAdmin).toBe(false);
    expect(r2.permissions).toEqual([]);
    expect(r2.isSuperAdmin).toBe(false);
  });

  describe('Subscription module entitlement integration', () => {
    it('preserves existing module access for legacy plans without moduleEntitlements even when features contain arbitrary labels', async () => {
      const legacyPrismaMock = {
        systemModule: {
          findMany: jest.fn().mockImplementation(async () => mockCatalogModules),
        },
        subscription: {
          findMany: jest.fn().mockResolvedValue([
            {
              id: 'sub-legacy',
              status: 'ACTIVE',
              planId: 'plan-starter',
              plan: {
                id: 'plan-starter',
                name: 'Starter',
                status: StatusEnum.ACTIVE,
                deletedAt: null,
                features: ['1 Branch', 'Lead Management'], // deliberately lacks Finance/Documents text
                moduleEntitlements: null, // legacy plan!
              },
            },
          ]),
        },
      };

      const mod = await Test.createTestingModule({
        providers: [
          EffectivePermissionsService,
          { provide: PrismaService, useValue: legacyPrismaMock },
        ],
      }).compile();
      const subService = mod.get<EffectivePermissionsService>(EffectivePermissionsService);

      const accountant = {
        id: 'u-legacy-acc',
        organizationId: 'org-1',
        status: StatusEnum.ACTIVE,
        deletedAt: null,
        designation: 'Accountant',
        permissionTemplate: {
          id: 'tpl-acc',
          name: 'Accountant',
          status: StatusEnum.ACTIVE,
          deletedAt: null,
          modules: [
            { module: 'Finance', permissions: { view: true, create: true } },
            { module: 'Documents', permissions: { view: true } },
          ],
        },
        customPermissions: null,
      };

      const res = await subService.resolveForUser(accountant);
      expect(res.subscription.mode).toBe('LEGACY_PRESERVED');
      expect(res.subscription.isRestricted).toBe(false);
      expect(res.grantedSet.has('finance.view')).toBe(true);
      expect(res.grantedSet.has('documents.view')).toBe(true);
    });

    it('enforces explicit canonical moduleEntitlements for new plans without keyword matching', async () => {
      const explicitPrismaMock = {
        systemModule: {
          findMany: jest.fn().mockImplementation(async () => mockCatalogModules),
        },
        subscription: {
          findMany: jest.fn().mockResolvedValue([
            {
              id: 'sub-new',
              status: 'ACTIVE',
              planId: 'plan-leads-only',
              plan: {
                id: 'plan-leads-only',
                name: 'Leads Starter Pro',
                status: StatusEnum.ACTIVE,
                deletedAt: null,
                features: ['Finance Suite Unlimited', 'Documents Archive'], // marketing copy must NOT authorize!
                moduleEntitlements: ['dashboard', 'leads'], // explicit canonical entitlements
              },
            },
          ]),
        },
      };

      const mod = await Test.createTestingModule({
        providers: [
          EffectivePermissionsService,
          { provide: PrismaService, useValue: explicitPrismaMock },
        ],
      }).compile();
      const subService = mod.get<EffectivePermissionsService>(EffectivePermissionsService);

      const staffUser = {
        id: 'u-scoped',
        organizationId: 'org-2',
        status: StatusEnum.ACTIVE,
        deletedAt: null,
        designation: 'Counselor',
        permissionTemplate: {
          id: 'tpl-multi',
          name: 'Counselor',
          status: StatusEnum.ACTIVE,
          deletedAt: null,
          modules: [
            { module: 'Dashboard', permissions: { view: true } },
            { module: 'Leads', permissions: { view: true, create: true } },
            { module: 'Finance', permissions: { view: true, create: true } },
            { module: 'Documents', permissions: { view: true } },
          ],
        },
        customPermissions: null,
      };

      const res = await subService.resolveForUser(staffUser);
      expect(res.subscription.mode).toBe('EXPLICIT_ENTITLEMENTS');
      expect(res.subscription.isRestricted).toBe(true);
      expect(res.grantedSet.has('dashboard.view')).toBe(true);
      expect(res.grantedSet.has('leads.view')).toBe(true);
      expect(res.grantedSet.has('leads.create')).toBe(true);
      expect(res.grantedSet.has('finance.view')).toBe(false);
      expect(res.grantedSet.has('documents.view')).toBe(false);
      expect(res.entries.find((e) => e.actionKey === 'finance.view')?.source).toBe(
        'SUBSCRIPTION_RESTRICTED',
      );
    });

    it('blocks tenant modules when subscription status is EXPIRED or SUSPENDED while exempting platform owners', async () => {
      const suspendedPrismaMock = {
        systemModule: {
          findMany: jest.fn().mockImplementation(async () => mockCatalogModules),
        },
        subscription: {
          findMany: jest.fn().mockResolvedValue([
            {
              id: 'sub-exp',
              status: 'SUSPENDED',
              planId: 'plan-1',
              plan: {
                id: 'plan-1',
                name: 'Enterprise',
                status: StatusEnum.ACTIVE,
                deletedAt: null,
                moduleEntitlements: null,
              },
            },
          ]),
        },
      };

      const mod = await Test.createTestingModule({
        providers: [
          EffectivePermissionsService,
          { provide: PrismaService, useValue: suspendedPrismaMock },
        ],
      }).compile();
      const subService = mod.get<EffectivePermissionsService>(EffectivePermissionsService);

      const tenantUser = {
        id: 'u-suspended',
        organizationId: 'org-3',
        status: StatusEnum.ACTIVE,
        deletedAt: null,
        designation: 'Branch Admin',
      };
      const platformOwner = {
        id: 'u-crafzio',
        organizationId: 'org-3',
        status: StatusEnum.ACTIVE,
        deletedAt: null,
        designation: 'crafzio_admin',
      };

      const tenantRes = await subService.resolveForUser(tenantUser);
      expect(tenantRes.subscription.mode).toBe('SUBSCRIPTION_INACTIVE');
      expect(tenantRes.grantedSet.size).toBe(0);

      const ownerRes = await subService.resolveForUser(platformOwner);
      expect(ownerRes.subscription.mode).toBe('PLATFORM_EXEMPT');
      expect(ownerRes.isPlatformOwner).toBe(true);
      expect(ownerRes.grantedSet.has('leads.view')).toBe(true);
    });
  });
});

