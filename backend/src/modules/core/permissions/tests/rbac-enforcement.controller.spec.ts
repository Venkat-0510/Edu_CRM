import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { StatusEnum } from '@prisma/client';
import * as supertest from 'supertest';
const request = (supertest as any).default || supertest;
import { EffectivePermissionsService } from '../services/effective-permissions.service';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PrismaService } from '../../../../database/prisma.service';
import { FinanceController } from '../../../finance/fees/finance.controller';
import { FinanceService } from '../../../finance/fees/finance.service';
import { LeadsController } from '../../../crm/leads/leads.controller';
import { LeadEntryRepository } from '../../../crm/lead-entry/lead-entry.repository';
import { NotificationsService } from '../../../communication/notifications/services/notifications.service';
import { NotificationGateway } from '../../../../websocket/notification.gateway';
import { AdmissionsService } from '../../../admissions/admissions/admissions.service';
import { AdmissionsController } from '../../../admissions/admissions/admissions.controller';
import { DocumentsController } from '../../../admissions/documents/documents.controller';
import { DocumentsService } from '../../../admissions/documents/documents.service';
import { BranchesController } from '../../branches/controllers/branches.controller';
import { BranchesService } from '../../branches/services/branches.service';
import { CrafzioController } from '../../../crafzio/controllers/crafzio.controller';
import { CrafzioService } from '../../../crafzio/services/crafzio.service';
import { AuthController } from '../../auth/controllers/auth.controller';
import { AuthService } from '../../auth/services/auth.service';
import { UsersService } from '../../users/services/users.service';

const JWT_SECRET = 'test_rbac_jwt_secret_2026';

describe('RBAC End-to-End Controller & Guard Enforcement (HTTP)', () => {
  let app: INestApplication;
  let jwtService: JwtService;
  let usersStore: Map<string, any>;

  const catalogModules = [
    {
      id: 'mod-leads',
      name: 'Leads',
      status: StatusEnum.ACTIVE,
      deletedAt: null,
      permissions: [
        { id: 'pl-view', name: 'View Leads', actionKey: 'leads.view', status: StatusEnum.ACTIVE, isDefault: true, deletedAt: null },
        { id: 'pl-create', name: 'Create Lead', actionKey: 'leads.create', status: StatusEnum.ACTIVE, isDefault: true, deletedAt: null },
        { id: 'pl-add', name: 'Add Single Lead', actionKey: 'leads.add_single', status: StatusEnum.ACTIVE, isDefault: true, deletedAt: null },
        { id: 'pl-edit', name: 'Edit Lead', actionKey: 'leads.edit', status: StatusEnum.ACTIVE, isDefault: true, deletedAt: null },
        { id: 'pl-delete', name: 'Delete Lead', actionKey: 'leads.delete', status: StatusEnum.ACTIVE, isDefault: false, deletedAt: null },
        { id: 'pl-assign', name: 'Assign Lead', actionKey: 'leads.assign', status: StatusEnum.ACTIVE, isDefault: false, deletedAt: null },
      ],
    },
    {
      id: 'mod-counsel',
      name: 'Counseling',
      status: StatusEnum.ACTIVE,
      deletedAt: null,
      permissions: [
        { id: 'pc-view', name: 'View Counseling', actionKey: 'counseling.view', status: StatusEnum.ACTIVE, isDefault: true, deletedAt: null },
        { id: 'pc-create', name: 'Schedule Counseling', actionKey: 'counseling.create', status: StatusEnum.ACTIVE, isDefault: true, deletedAt: null },
        { id: 'pc-edit', name: 'Edit Counseling', actionKey: 'counseling.edit', status: StatusEnum.ACTIVE, isDefault: true, deletedAt: null },
      ],
    },
    {
      id: 'mod-adm',
      name: 'Admissions',
      status: StatusEnum.ACTIVE,
      deletedAt: null,
      permissions: [
        { id: 'pa-view', name: 'View Admissions', actionKey: 'admissions.view', status: StatusEnum.ACTIVE, isDefault: true, deletedAt: null },
        { id: 'pa-create', name: 'Create Admission', actionKey: 'admissions.create', status: StatusEnum.ACTIVE, isDefault: true, deletedAt: null },
        { id: 'pa-edit', name: 'Edit Admission', actionKey: 'admissions.edit', status: StatusEnum.ACTIVE, isDefault: true, deletedAt: null },
        { id: 'pa-approve', name: 'Approve Admission', actionKey: 'admissions.approve', status: StatusEnum.ACTIVE, isDefault: false, deletedAt: null },
        { id: 'pa-delete', name: 'Delete Admission', actionKey: 'admissions.delete', status: StatusEnum.ACTIVE, isDefault: false, deletedAt: null },
      ],
    },
    {
      id: 'mod-docs',
      name: 'Documents',
      status: StatusEnum.ACTIVE,
      deletedAt: null,
      permissions: [
        { id: 'pd-view', name: 'View Documents', actionKey: 'documents.view', status: StatusEnum.ACTIVE, isDefault: true, deletedAt: null },
        { id: 'pd-create', name: 'Upload Document', actionKey: 'documents.create', status: StatusEnum.ACTIVE, isDefault: true, deletedAt: null },
        { id: 'pd-verify', name: 'Verify Document', actionKey: 'documents.verify', status: StatusEnum.ACTIVE, isDefault: false, deletedAt: null },
        { id: 'pd-reject', name: 'Reject Document', actionKey: 'documents.reject', status: StatusEnum.ACTIVE, isDefault: false, deletedAt: null },
        { id: 'pd-delete', name: 'Delete Document', actionKey: 'documents.delete', status: StatusEnum.ACTIVE, isDefault: false, deletedAt: null },
      ],
    },
    {
      id: 'mod-fin',
      name: 'Finance',
      status: StatusEnum.ACTIVE,
      deletedAt: null,
      permissions: [
        { id: 'pf-view', name: 'View Finance', actionKey: 'finance.view', status: StatusEnum.ACTIVE, isDefault: true, deletedAt: null },
        { id: 'pf-collect', name: 'Collect Fee', actionKey: 'finance.collect_fee', status: StatusEnum.ACTIVE, isDefault: true, deletedAt: null },
        { id: 'pf-edit', name: 'Edit Payment', actionKey: 'finance.edit_payment', status: StatusEnum.ACTIVE, isDefault: false, deletedAt: null },
        { id: 'pf-refund', name: 'Refund Payment', actionKey: 'finance.refund', status: StatusEnum.ACTIVE, isDefault: false, deletedAt: null },
        { id: 'pf-delete', name: 'Delete Payment', actionKey: 'finance.delete', status: StatusEnum.ACTIVE, isDefault: false, deletedAt: null },
      ],
    },
    {
      id: 'mod-branch',
      name: 'Branches',
      status: StatusEnum.ACTIVE,
      deletedAt: null,
      permissions: [
        { id: 'pb-view', name: 'View Branches', actionKey: 'branches.view', status: StatusEnum.ACTIVE, isDefault: true, deletedAt: null },
      ],
    },
  ];

  const templates = {
    accountant: {
      id: 'tpl-accountant',
      name: 'Accountant',
      status: StatusEnum.ACTIVE,
      deletedAt: null,
      modules: [
        {
          module: 'Finance',
          permissions: { view: true, create: true, edit: true, approve: false, delete: false },
          actionPermissions: {
            'finance.view': true,
            'finance.collect_fee': true,
            'finance.edit_payment': true,
            'finance.refund': false,
            'finance.delete': false,
          },
        },
      ],
    },
    telecaller: {
      id: 'tpl-telecaller',
      name: 'Telecaller',
      status: StatusEnum.ACTIVE,
      deletedAt: null,
      modules: [
        {
          module: 'Leads',
          permissions: { view: true, create: true, edit: true, delete: false, assign: false },
        },
      ],
    },
    counselor: {
      id: 'tpl-counselor',
      name: 'Counselor',
      status: StatusEnum.ACTIVE,
      deletedAt: null,
      modules: [
        {
          module: 'Leads',
          permissions: { view: true, create: false, edit: true, delete: false, assign: false },
        },
        {
          module: 'Counseling',
          permissions: { view: true, create: true, edit: true },
        },
        {
          module: 'Branches',
          permissions: { view: true },
        },
      ],
    },
    admissionExec: {
      id: 'tpl-adm-exec',
      name: 'Admission Executive',
      status: StatusEnum.ACTIVE,
      deletedAt: null,
      modules: [
        {
          module: 'Admissions',
          permissions: { view: true, create: true, edit: true, approve: true, delete: false },
        },
        {
          module: 'Documents',
          permissions: { view: true, create: true, approve: true, delete: false },
          actionPermissions: {
            'documents.view': true,
            'documents.create': true,
            'documents.verify': true,
            'documents.reject': false,
            'documents.delete': false,
          },
        },
      ],
    },
    zeroModule: {
      id: 'tpl-zero',
      name: 'Zero Modules Role',
      status: StatusEnum.ACTIVE,
      deletedAt: null,
      modules: [],
    },
  };

  const signToken = (userId: string) =>
    jwtService.sign({ sub: userId, email: `${userId}@vtech.local` });

  beforeAll(async () => {
    usersStore = new Map<string, any>([
      [
        'u-accountant',
        {
          id: 'u-accountant',
          email: 'accountant@vtech.local',
          firstName: 'Asha',
          lastName: 'Accountant',
          designation: 'Accountant',
          role: 'Accountant',
          organizationId: 'org-1',
          branchId: 'branch-1',
          branch: { id: 'branch-1', branchName: 'V-TECH SOLUTIONS', organizationId: 'org-1' },
          organization: { id: 'org-1', name: 'V-TECH', code: 'VTECH' },
          status: StatusEnum.ACTIVE,
          deletedAt: null,
          permissionTemplate: templates.accountant,
          customPermissions: null,
        },
      ],
      [
        'u-telecaller',
        {
          id: 'u-telecaller',
          email: 'telecaller@vtech.local',
          firstName: 'Tara',
          lastName: 'Telecaller',
          designation: 'Telecaller',
          role: 'Telecaller',
          organizationId: 'org-1',
          branchId: 'branch-1',
          branch: { id: 'branch-1', branchName: 'V-TECH SOLUTIONS', organizationId: 'org-1' },
          organization: { id: 'org-1', name: 'V-TECH', code: 'VTECH' },
          status: StatusEnum.ACTIVE,
          deletedAt: null,
          permissionTemplate: templates.telecaller,
          customPermissions: null,
        },
      ],
      [
        'u-counselor',
        {
          id: 'u-counselor',
          email: 'counselor@vtech.local',
          firstName: 'Kiran',
          lastName: 'Counselor',
          designation: 'Counselor',
          role: 'Counselor',
          organizationId: 'org-1',
          branchId: 'branch-1',
          branch: { id: 'branch-1', branchName: 'V-TECH SOLUTIONS', organizationId: 'org-1' },
          organization: { id: 'org-1', name: 'V-TECH', code: 'VTECH' },
          status: StatusEnum.ACTIVE,
          deletedAt: null,
          permissionTemplate: templates.counselor,
          customPermissions: null,
        },
      ],
      [
        'u-adm-exec',
        {
          id: 'u-adm-exec',
          email: 'adm@vtech.local',
          firstName: 'Arjun',
          lastName: 'Admission',
          designation: 'Admission Executive',
          role: 'Admission Executive',
          organizationId: 'org-1',
          branchId: 'branch-1',
          branch: { id: 'branch-1', branchName: 'V-TECH SOLUTIONS', organizationId: 'org-1' },
          organization: { id: 'org-1', name: 'V-TECH', code: 'VTECH' },
          status: StatusEnum.ACTIVE,
          deletedAt: null,
          permissionTemplate: templates.admissionExec,
          customPermissions: null,
        },
      ],
      [
        'u-zero',
        {
          id: 'u-zero',
          email: 'zero@vtech.local',
          firstName: 'Zero',
          lastName: 'User',
          designation: 'Custom Trainee',
          role: 'Custom Trainee',
          organizationId: 'org-1',
          branchId: 'branch-1',
          branch: { id: 'branch-1', branchName: 'V-TECH SOLUTIONS', organizationId: 'org-1' },
          organization: { id: 'org-1', name: 'V-TECH', code: 'VTECH' },
          status: StatusEnum.ACTIVE,
          deletedAt: null,
          permissionTemplate: templates.zeroModule,
          customPermissions: null,
        },
      ],
      [
        'u-inactive',
        {
          id: 'u-inactive',
          email: 'inactive@vtech.local',
          firstName: 'Inactive',
          lastName: 'User',
          designation: 'Super Admin',
          role: 'SUPER_ADMIN',
          organizationId: 'org-1',
          branchId: 'branch-1',
          status: StatusEnum.INACTIVE,
          deletedAt: null,
          permissionTemplate: null,
          customPermissions: null,
        },
      ],
      [
        'u-super-admin',
        {
          id: 'u-super-admin',
          email: 'super@vtech.local',
          firstName: 'Super',
          lastName: 'Admin',
          designation: 'Super Admin',
          role: 'SUPER_ADMIN',
          organizationId: 'org-1',
          branchId: null,
          organization: { id: 'org-1', name: 'V-TECH', code: 'VTECH' },
          status: StatusEnum.ACTIVE,
          deletedAt: null,
          permissionTemplate: null,
          customPermissions: null,
        },
      ],
      [
        'u-crafzio',
        {
          id: 'u-crafzio',
          email: 'crafzio@crafzio.local',
          firstName: 'Crafzio',
          lastName: 'Owner',
          designation: 'CRAFZIO_ADMIN',
          role: 'CRAFZIO_ADMIN',
          organizationId: null,
          branchId: null,
          status: StatusEnum.ACTIVE,
          deletedAt: null,
          permissionTemplate: null,
          customPermissions: null,
        },
      ],
    ]);

    const branchesDb: Record<string, any> = {
      'branch-1': { id: 'branch-1', branchName: 'V-TECH SOLUTIONS', branchCode: 'VT', organizationId: 'org-1' },
      'branch-2': { id: 'branch-2', branchName: 'VSFGC', branchCode: 'VS', organizationId: 'org-1' },
      'org2-branch': { id: 'org2-branch', branchName: 'ORG2 Campus', branchCode: 'O2', organizationId: 'org-2' },
    };

    const prismaMock: any = {
      user: {
        findFirst: jest.fn().mockImplementation(async ({ where }: any) => {
          return usersStore.get(where?.id) || null;
        }),
        findMany: jest.fn().mockResolvedValue([
          { id: 'u-counselor', firstName: 'Kiran', lastName: 'Counselor', designation: 'Counselor' },
        ]),
      },
      permissionTemplate: {
        findFirst: jest.fn().mockResolvedValue(null),
      },
      systemModule: {
        findMany: jest.fn().mockResolvedValue(catalogModules),
      },
      branch: {
        findUnique: jest.fn().mockImplementation(async ({ where }: any) => {
          return where?.id ? branchesDb[where.id] || null : null;
        }),
        findFirst: jest.fn().mockImplementation(async ({ where }: any) => {
          const id = where?.id;
          if (id && branchesDb[id]) return branchesDb[id];
          return Object.values(branchesDb).find((b) =>
            where?.OR?.some((cond: any) => cond.id === b.id || cond.branchName?.equals?.toLowerCase() === b.branchName.toLowerCase()),
          ) || null;
        }),
        findMany: jest.fn().mockResolvedValue(Object.values(branchesDb)),
      },
      organization: {
        findFirst: jest.fn().mockResolvedValue({ id: 'org-1', name: 'V-TECH', code: 'VTECH' }),
      },
      leadEntry: {
        create: jest.fn().mockImplementation(async ({ data }: any) => ({ id: 'le-1', ...data })),
      },
      lead: {
        findMany: jest.fn().mockResolvedValue([]),
        findFirst: jest.fn().mockResolvedValue({
          id: 'lead-1',
          leadNumber: 'LD-1',
          organizationId: 'org-1',
          branchId: 'branch-1',
          preferredBranch: 'V-TECH SOLUTIONS',
        }),
        create: jest.fn().mockImplementation(async ({ data }: any) => ({
          id: 'lead-created-1',
          leadNumber: data.leadNumber || 'LD-99',
          ...data,
        })),
        update: jest.fn().mockImplementation(async ({ where, data }: any) => ({
          id: where.id,
          ...data,
        })),
      },
      counselingSession: {
        create: jest.fn().mockResolvedValue({ id: 'cs-1' }),
      },
      auditLog: {
        create: jest.fn().mockResolvedValue({ id: 'log-1' }),
      },
    };

    const financeServiceMock = {
      getPayments: jest.fn().mockResolvedValue([{ id: 'p-1', branch: 'V-TECH SOLUTIONS', organizationId: 'org-1', amount: 15000 }]),
      getPaymentById: jest.fn().mockResolvedValue({ id: 'p-1', branch: 'V-TECH SOLUTIONS', organizationId: 'org-1', amount: 15000 }),
      recordPayment: jest.fn().mockImplementation(async (p: any) => ({ id: 'p-new', ...p })),
      updatePayment: jest.fn().mockResolvedValue({ id: 'p-1', updated: true }),
      refundPayment: jest.fn().mockResolvedValue({ id: 'p-1', refunded: true }),
      deletePayment: jest.fn().mockResolvedValue({ deleted: true }),
    };

    const admissionsServiceMock = {
      listAdmissions: jest.fn().mockResolvedValue([]),
      getAdmissionById: jest.fn().mockResolvedValue({ id: 'adm-1', branch: 'V-TECH SOLUTIONS', organizationId: 'org-1', status: 'IN_PROGRESS' }),
      approveAdmission: jest.fn().mockResolvedValue({ id: 'adm-1', status: 'APPROVED' }),
      deleteAdmission: jest.fn().mockResolvedValue({ deleted: true }),
    };

    const documentsServiceMock = {
      listDocuments: jest.fn().mockResolvedValue([]),
      getDocumentScopeMeta: jest.fn().mockResolvedValue({ organizationId: 'org-1', branch: 'V-TECH SOLUTIONS' }),
      verifyDocument: jest.fn().mockResolvedValue({ id: 'doc-1', status: 'VERIFIED' }),
      rejectDocument: jest.fn().mockResolvedValue({ id: 'doc-1', status: 'REJECTED' }),
      deleteDocument: jest.fn().mockResolvedValue({ deleted: true }),
    };

    const branchesServiceMock = {
      findOne: jest.fn().mockImplementation(async (id: string) => branchesDb[id] || branchesDb['branch-1']),
      findAll: jest.fn().mockResolvedValue({ items: [branchesDb['branch-1']], total: 1 }),
    };

    const crafzioServiceMock = {
      getDashboardData: jest.fn().mockResolvedValue({ totalOrgs: 2 }),
      listOrganizations: jest.fn().mockResolvedValue([{ id: 'org-1', name: 'V-TECH' }]),
    };

    const module: TestingModule = await Test.createTestingModule({
      imports: [JwtModule.register({ secret: JWT_SECRET })],
      controllers: [
        FinanceController,
        LeadsController,
        AdmissionsController,
        DocumentsController,
        BranchesController,
        CrafzioController,
        AuthController,
      ],
      providers: [
        EffectivePermissionsService,
        JwtAuthGuard,
        PermissionsGuard,
        { provide: ConfigService, useValue: { get: (k: string) => (k === 'jwt.secret' ? JWT_SECRET : undefined) } },
        { provide: PrismaService, useValue: prismaMock },
        { provide: FinanceService, useValue: financeServiceMock },
        { provide: AdmissionsService, useValue: admissionsServiceMock },
        { provide: DocumentsService, useValue: documentsServiceMock },
        { provide: BranchesService, useValue: branchesServiceMock },
        { provide: CrafzioService, useValue: crafzioServiceMock },
        {
          provide: AuthService,
          useFactory: (eff: EffectivePermissionsService) => ({
            validateUser: jest.fn(),
            login: jest.fn(),
            buildProfileWithPermissions: async (u: any) => {
              const res = await eff.resolveForUser(u);
              return {
                ...u,
                permissions: res.permissions,
                moduleAccess: res.moduleAccess,
              };
            },
          }),
          inject: [EffectivePermissionsService],
        },
        {
          provide: UsersService,
          useValue: { findById: jest.fn().mockImplementation(async (id: string) => usersStore.get(id)) },
        },
        {
          provide: LeadEntryRepository,
          useValue: {
            createLead: jest.fn(),
            findAll: jest.fn().mockResolvedValue({ items: [], total: 0 }),
            getLeadsWithOccurrences: jest.fn().mockResolvedValue([]),
          },
        },
        { provide: NotificationsService, useValue: { createNotification: jest.fn().mockResolvedValue({ id: 'n-1' }) } },
        { provide: NotificationGateway, useValue: { emitToUser: jest.fn(), emitToAll: jest.fn() } },
      ],
    }).compile();

    jest.spyOn(LeadsController, 'saveAssignmentsToFile').mockImplementation(() => {});
    jest.spyOn(LeadsController, 'saveLeadsCacheToFile').mockImplementation(() => {});

    app = module.createNestApplication();
    await app.init();
    jwtService = module.get(JwtService);
  });

  afterAll(async () => {
    LeadsController.importedLeadsStore = LeadsController.importedLeadsStore.filter(
      (l) => l.id !== 'lead-1' && l.studentName !== 'New Lead',
    );
    jest.restoreAllMocks();
    await app.close();
  });

  describe('Security & Scope Isolation', () => {
    it('rejects unauthenticated or invalid JWT requests with HTTP 401 (no Super Admin fallback)', async () => {
      await request(app.getHttpServer()).get('/leads').expect(401);
      await request(app.getHttpServer())
        .post('/finance/payments')
        .set('Authorization', 'Bearer invalid.jwt.token')
        .send({ amount: 500 })
        .expect(401);
      await request(app.getHttpServer()).get('/auth/me').expect(401);
    });

    it('rejects inactive user accounts even with a validly signed JWT (HTTP 401)', async () => {
      const token = signToken('u-inactive');
      await request(app.getHttpServer())
        .get('/leads')
        .set('Authorization', `Bearer ${token}`)
        .expect(401);
    });

    it('restricts Crafzio platform owner routes from Tenant Super Admin (HTTP 403 -> CRAFZIO 200)', async () => {
      await request(app.getHttpServer())
        .get('/crafzio/dashboard')
        .set('Authorization', `Bearer ${signToken('u-super-admin')}`)
        .expect(403);

      await request(app.getHttpServer())
        .get('/crafzio/dashboard')
        .set('Authorization', `Bearer ${signToken('u-crafzio')}`)
        .expect(200);
    });

    it('blocks cross-branch and cross-organization access with HTTP 403', async () => {
      const counselorToken = signToken('u-counselor');
      await request(app.getHttpServer())
        .get('/branches/branch-2')
        .set('Authorization', `Bearer ${counselorToken}`)
        .expect(403);

      await request(app.getHttpServer())
        .get('/branches/branch-1')
        .set('Authorization', `Bearer ${counselorToken}`)
        .expect(200);

      // Organization isolation: org-1 Super Admin cannot access org-2 branch
      const superToken = signToken('u-super-admin');
      await request(app.getHttpServer())
        .get('/branches/org2-branch')
        .set('Authorization', `Bearer ${superToken}`)
        .expect(403);
    });
  });

  describe('Role Enforcement Matrix', () => {
    it('Test 1 (Accountant): allows finance.view & collect_fee, denies finance.refund / finance.delete / leads.create', async () => {
      const token = signToken('u-accountant');

      await request(app.getHttpServer())
        .get('/finance/payments')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      await request(app.getHttpServer())
        .post('/finance/payments')
        .set('Authorization', `Bearer ${token}`)
        .send({ studentName: 'Test', amount: 1000 })
        .expect(201);

      await request(app.getHttpServer())
        .post('/finance/payments/p-1/refund')
        .set('Authorization', `Bearer ${token}`)
        .send({ amount: 500 })
        .expect(403);

      await request(app.getHttpServer())
        .delete('/finance/payments/p-1')
        .set('Authorization', `Bearer ${token}`)
        .expect(403);

      await request(app.getHttpServer())
        .post('/leads')
        .set('Authorization', `Bearer ${token}`)
        .send({ studentName: 'Lead', mobile: '9999999999' })
        .expect(403);
    });

    it('Test 2 (Telecaller): allows leads.view & leads.create, denies leads.delete & leads.assign', async () => {
      const token = signToken('u-telecaller');

      await request(app.getHttpServer())
        .get('/leads')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      await request(app.getHttpServer())
        .post('/leads')
        .set('Authorization', `Bearer ${token}`)
        .send({ studentName: 'New Lead', mobile: '9876543210' })
        .expect(201);

      await request(app.getHttpServer())
        .delete('/leads/lead-1')
        .set('Authorization', `Bearer ${token}`)
        .expect(403);

      await request(app.getHttpServer())
        .post('/leads/assign')
        .set('Authorization', `Bearer ${token}`)
        .send({ leadIds: ['lead-1'], assignedTo: 'u-counselor' })
        .expect(403);
    });

    it('Test 3 (Counselor): allows counseling.create, denies leads.delete & finance.refund', async () => {
      const token = signToken('u-counselor');

      await request(app.getHttpServer())
        .post('/leads/lead-1/schedule-counseling')
        .set('Authorization', `Bearer ${token}`)
        .send({ counselor: 'Kiran Counselor' })
        .expect(200);

      await request(app.getHttpServer())
        .delete('/leads/lead-1')
        .set('Authorization', `Bearer ${token}`)
        .expect(403);

      await request(app.getHttpServer())
        .post('/finance/payments/p-1/refund')
        .set('Authorization', `Bearer ${token}`)
        .send({ amount: 100 })
        .expect(403);
    });

    it('Test 4 (Admission Executive): allows admissions.approve & documents.verify, denies reject / delete / finance.refund', async () => {
      const token = signToken('u-adm-exec');

      await request(app.getHttpServer())
        .post('/admissions/adm-1/approve')
        .set('Authorization', `Bearer ${token}`)
        .expect(201);

      await request(app.getHttpServer())
        .post('/documents/doc-1/verify')
        .set('Authorization', `Bearer ${token}`)
        .send({ notes: 'Verified' })
        .expect(201);

      await request(app.getHttpServer())
        .post('/documents/doc-1/reject')
        .set('Authorization', `Bearer ${token}`)
        .send({ rejectionReason: 'Blurry' })
        .expect(403);

      await request(app.getHttpServer())
        .delete('/admissions/adm-1')
        .set('Authorization', `Bearer ${token}`)
        .expect(403);

      await request(app.getHttpServer())
        .delete('/documents/doc-1')
        .set('Authorization', `Bearer ${token}`)
        .expect(403);

      await request(app.getHttpServer())
        .post('/finance/payments/p-1/refund')
        .set('Authorization', `Bearer ${token}`)
        .send({ amount: 500 })
        .expect(403);
    });

    it('Test 5 & 7 (Zero-module, custom allow/deny precedence & live reflection without re-login)', async () => {
      const zeroToken = signToken('u-zero');

      // Zero-module custom role must NEVER inherit Telecaller leads.view fallback!
      await request(app.getHttpServer())
        .get('/leads')
        .set('Authorization', `Bearer ${zeroToken}`)
        .expect(403);

      // Grant live custom permission to u-zero without re-issuing JWT
      const zeroUser = usersStore.get('u-zero');
      zeroUser.customPermissions = [
        {
          module: 'Leads',
          permissions: { view: true },
          actionPermissions: { 'leads.view': true },
        },
      ];

      await request(app.getHttpServer())
        .get('/leads')
        .set('Authorization', `Bearer ${zeroToken}`)
        .expect(200);

      // Live /auth/me immediately returns updated permissions without re-login
      const meRes = await request(app.getHttpServer())
        .get('/auth/me')
        .set('Authorization', `Bearer ${zeroToken}`)
        .expect(200);
      expect(meRes.body.permissions).toContain('leads.view');

      // Verify explicit DENY override blocks Accountant from finance.collect_fee even though template grants it!
      const accToken = signToken('u-accountant');
      const accUser = usersStore.get('u-accountant');
      accUser.customPermissions = [
        {
          module: 'Finance',
          permissions: { view: true, create: false },
          actionPermissions: { 'finance.collect_fee': false },
        },
      ];

      await request(app.getHttpServer())
        .post('/finance/payments')
        .set('Authorization', `Bearer ${accToken}`)
        .send({ amount: 500 })
        .expect(403);

      // Reset to template restores collect_fee immediately!
      accUser.customPermissions = null;
      await request(app.getHttpServer())
        .post('/finance/payments')
        .set('Authorization', `Bearer ${accToken}`)
        .send({ amount: 500 })
        .expect(201);
    });
  });
});

