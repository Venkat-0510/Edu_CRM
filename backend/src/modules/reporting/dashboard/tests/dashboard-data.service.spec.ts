import { INestApplication, ForbiddenException, ValidationPipe } from '@nestjs/common';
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
import { AdmissionsService } from '../../../admissions/admissions/admissions.service';
import { StudentsService } from '../../../admissions/students/students.service';
import { FinanceService } from '../../../finance/fees/finance.service';
import { DocumentsService } from '../../../admissions/documents/documents.service';
import { WhatsAppService } from '../../../communication/whatsapp/services/whatsapp.service';
import { LeadsController } from '../../../crm/leads/leads.controller';
import { DashboardEventsService } from '../../../../websocket/dashboard-events.service';
import { NotificationGateway } from '../../../../websocket/notification.gateway';
import { DashboardConfigService } from '../dashboard-config.service';
import { DashboardDataService } from '../dashboard-data.service';
import { DashboardController } from '../dashboard.controller';
import { DashboardService } from '../dashboard.service';
import { DASHBOARD_WIDGET_REGISTRY } from '../dashboard-widget-registry';

const JWT_SECRET = 'test_dashboard_phase3_jwt_secret';

function buildCatalog() {
  const specs = [
    { name: 'Dashboard', actions: ['dashboard.view', 'dashboard.export'] },
    {
      name: 'Lead Management',
      actions: ['leads.view', 'leads.create', 'leads.edit', 'leads.delete', 'leads.assign'],
    },
    { name: 'Follow-ups', actions: ['followups.view', 'followups.create', 'followups.edit'] },
    {
      name: 'Counseling',
      actions: ['counseling.view', 'counseling.create', 'counseling.edit', 'counseling.approve'],
    },
    {
      name: 'Admissions',
      actions: ['admissions.view', 'admissions.create', 'admissions.edit', 'admissions.approve'],
    },
    { name: 'Students', actions: ['students.view', 'students.create'] },
    {
      name: 'Finance',
      actions: ['finance.view', 'finance.collect_fee', 'finance.refund', 'finance.edit_payment'],
    },
    { name: 'Documents', actions: ['documents.view', 'documents.create', 'documents.verify'] },
    { name: 'WhatsApp', actions: ['whatsapp.view', 'whatsapp.send_message'] },
    { name: 'Meetings', actions: ['meetings.view', 'meetings.create'] },
    { name: 'Tasks & Calendar', actions: ['tasks.view', 'tasks.create'] },
    { name: 'Reports & Analytics', actions: ['reports.view', 'reports.export_excel'] },
  ];

  return specs.map((spec, idx) => ({
    id: `mod-${idx}`,
    name: spec.name,
    status: StatusEnum.ACTIVE,
    deletedAt: null,
    permissions: spec.actions.map((actionKey, pIdx) => ({
      id: `p-${idx}-${pIdx}`,
      name: actionKey,
      actionKey,
      description: actionKey,
      isDefault: true,
      status: StatusEnum.ACTIVE,
      deletedAt: null,
    })),
  }));
}

describe('DashboardDataService, Multi-Tenant Security & Phase 3 APIs', () => {
  let app: INestApplication;
  let jwtService: JwtService;
  let dataService: DashboardDataService;
  let eventsService: DashboardEventsService;

  let usersStore: Map<string, any>;
  let subscriptionRecord: any;
  let mockDbLeads: any[];
  let mockBranches: any[];
  let mockAdmissions: any[];
  let mockStudents: any[];
  let mockPayments: any[];
  let mockDocuments: any[];
  let mockWhatsAppMessages: any[];
  let mockBroadcastRecipients: any[];
  let mockChatsByBranch: Record<string, any[]>;
  let mockGatewayEmissions: Array<{ roomType: string; roomId?: string; event: string; payload: any }>;

  const ORG_1 = '11111111-1111-4111-8111-000000000001';
  const ORG_2 = '22222222-2222-4222-8222-000000000002';
  const BRANCH_1 = 'b1111111-1111-4111-8111-000000000001';
  const BRANCH_2 = 'b2222222-2222-4222-8222-000000000002';
  const BRANCH_ORG2 = 'b3333333-3333-4333-8333-000000000003';

  beforeEach(async () => {
    LeadsController.importedLeadsStore = [];
    (LeadsController as any).assignmentsStore = new Map();
    LeadsController.deletedLeadIds = new Set();

    const now = new Date();
    const todayIso = now.toISOString();
    const todayYmd = todayIso.slice(0, 10);

    mockBranches = [
      { id: BRANCH_1, organizationId: ORG_1, branchName: 'V-TECH SOLUTIONS', branchCode: 'VG3', deletedAt: null },
      { id: BRANCH_2, organizationId: ORG_1, branchName: 'VVFGC', branchCode: 'VG1', deletedAt: null },
      { id: BRANCH_ORG2, organizationId: ORG_2, branchName: 'Org2 Campus', branchCode: 'O2B1', deletedAt: null },
    ];

    mockDbLeads = [
      {
        id: 'lead-1',
        leadNumber: 'LEAD-1001',
        firstName: 'Kavya',
        lastName: 'Ramesh',
        status: 'Open',
        leadSource: 'Website',
        organizationId: ORG_1,
        branchId: BRANCH_1,
        preferredBranch: 'V-TECH SOLUTIONS',
        remarks: 'Assigned to arun naik',
        createdAt: now,
        updatedAt: now,
        branch: { branchName: 'V-TECH SOLUTIONS' },
      },
      {
        id: 'lead-2',
        leadNumber: 'LEAD-1002',
        firstName: 'Rohan',
        lastName: 'K',
        status: 'Counseling Scheduled',
        leadSource: 'Referral',
        organizationId: ORG_1,
        branchId: BRANCH_1,
        preferredBranch: 'V-TECH SOLUTIONS',
        remarks: 'Assigned to vishnu p',
        createdAt: now,
        updatedAt: now,
        branch: { branchName: 'V-TECH SOLUTIONS' },
      },
      {
        id: 'lead-3',
        leadNumber: 'LEAD-1003',
        firstName: 'Sneha',
        lastName: 'M',
        status: 'Converted',
        leadSource: 'Walk-in',
        organizationId: ORG_1,
        branchId: BRANCH_1,
        preferredBranch: 'V-TECH SOLUTIONS',
        remarks: 'Assigned to Ram s',
        createdAt: now,
        updatedAt: now,
        branch: { branchName: 'V-TECH SOLUTIONS' },
      },
      {
        id: 'lead-branch2',
        leadNumber: 'LEAD-2001',
        firstName: 'OtherBranch',
        lastName: 'Lead',
        status: 'Open',
        leadSource: 'Website',
        organizationId: ORG_1,
        branchId: BRANCH_2,
        preferredBranch: 'VVFGC',
        remarks: 'Assigned to arun naik',
        createdAt: now,
        updatedAt: now,
        branch: { branchName: 'VVFGC' },
      },
      {
        id: 'lead-org2',
        leadNumber: 'LEAD-9001',
        firstName: 'ForeignOrg',
        lastName: 'Lead',
        status: 'Open',
        leadSource: 'Website',
        organizationId: ORG_2,
        branchId: BRANCH_ORG2,
        preferredBranch: 'Org2 Campus',
        remarks: 'Assigned to arun naik',
        createdAt: now,
        updatedAt: now,
        branch: { branchName: 'Org2 Campus' },
      },
    ];

    (LeadsController as any).assignmentsStore.set('lead-1', {
      assignedTo: 'arun naik',
      assignedToRole: 'Telecaller',
      telecaller: 'arun naik',
      assignedTelecaller: 'arun naik',
      counselor: 'Unassigned',
    });
    (LeadsController as any).assignmentsStore.set('lead-2', {
      assignedTo: 'Ram s',
      assignedToRole: 'Counselor',
      telecaller: 'vishnu p',
      assignedTelecaller: 'vishnu p',
      counselor: 'Ram s',
    });
    (LeadsController as any).assignmentsStore.set('lead-3', {
      assignedTo: 'Ram s',
      assignedToRole: 'Counselor',
      telecaller: 'arun naik',
      assignedTelecaller: 'arun naik',
      counselor: 'Ram s',
    });

    LeadsController.importedLeadsStore = [
      {
        id: 'lead-1',
        leadId: 'LEAD-1001',
        status: 'Follow-up',
        followUpDate: todayYmd,
        followUpStatus: 'Pending',
        organizationId: ORG_1,
        branchId: BRANCH_1,
        branch: 'V-TECH SOLUTIONS',
      },
      {
        id: 'lead-2',
        leadId: 'LEAD-1002',
        status: 'Counseling Scheduled',
        counselingDate: todayYmd,
        counselingStatus: 'Scheduled',
        isCounselingCompleted: false,
        followUpDate: '2026-11-01', // overdue when today > 2026-11-01
        followUpStatus: 'Pending',
        organizationId: ORG_1,
        branchId: BRANCH_1,
        branch: 'V-TECH SOLUTIONS',
      },
      {
        id: 'lead-3',
        leadId: 'LEAD-1003',
        status: 'Converted',
        counselingDate: todayYmd,
        counselingStatus: 'Completed',
        isCounselingCompleted: true,
        completedAt: todayIso,
        organizationId: ORG_1,
        branchId: BRANCH_1,
        branch: 'V-TECH SOLUTIONS',
      },
    ];

    mockAdmissions = [
      {
        id: 'adm-1',
        admissionNo: 'ADM-1',
        studentName: 'Sneha M',
        course: 'BCA',
        branch: 'V-TECH SOLUTIONS',
        organizationId: ORG_1,
        status: 'New',
        admissionDate: todayYmd,
        totalFee: 50000,
        paidAmount: 10000,
        pendingAmount: 40000,
        feeStatus: 'Partial',
        installments: [{ id: 'i1', dueDate: '2026-10-01', pendingAmount: 15000, status: 'Overdue' }],
        paymentHistory: [{ id: 'rc1', receiptNo: 'RCPT-1', date: todayYmd, amount: 10000, collectedBy: 'Acc' }],
      },
      {
        id: 'adm-2',
        admissionNo: 'ADM-2',
        studentName: 'Approved Student',
        course: 'MBA',
        branch: 'V-TECH SOLUTIONS',
        organizationId: ORG_1,
        status: 'Approved',
        admissionDate: todayYmd,
        approvedAt: todayIso,
        totalFee: 60000,
        paidAmount: 60000,
        pendingAmount: 0,
        feeStatus: 'Paid',
        installments: [],
        paymentHistory: [{ id: 'rc2', receiptNo: 'RCPT-2', date: todayYmd, amount: 60000, collectedBy: 'Acc' }],
      },
      {
        id: 'adm-branch2',
        admissionNo: 'ADM-B2',
        studentName: 'Branch2 Student',
        course: 'BCA',
        branch: 'VVFGC',
        organizationId: ORG_1,
        status: 'New',
        admissionDate: todayYmd,
        totalFee: 40000,
        paidAmount: 0,
        pendingAmount: 40000,
        feeStatus: 'Pending',
        installments: [],
        paymentHistory: [],
      },
      {
        id: 'adm-org2',
        admissionNo: 'ADM-ORG2',
        studentName: 'Org2 Student',
        course: 'BSc',
        branch: 'Org2 Campus',
        organizationId: ORG_2,
        status: 'Approved',
        admissionDate: todayYmd,
        totalFee: 90000,
        paidAmount: 90000,
        pendingAmount: 0,
        feeStatus: 'Paid',
        installments: [],
        paymentHistory: [],
      },
    ];

    mockStudents = [
      { id: 'std-1', studentId: 'STD-1', name: 'Approved Student', course: 'MBA', branch: 'V-TECH SOLUTIONS', organizationId: ORG_1, status: 'Active', joiningDate: todayYmd },
      { id: 'std-b2', studentId: 'STD-2', name: 'Branch2 Student', course: 'BCA', branch: 'VVFGC', organizationId: ORG_1, status: 'Active', joiningDate: todayYmd },
    ];

    mockPayments = [
      {
        id: 'pmt-1',
        receiptNo: 'RCPT-1',
        admissionNo: 'ADM-1',
        studentName: 'Sneha M',
        branch: 'V-TECH SOLUTIONS',
        organizationId: ORG_1,
        totalFee: 50000,
        paidAmount: 10000,
        pendingAmount: 40000,
        paymentStatus: 'Partial',
        paymentDate: todayYmd,
        installments: [{ id: 'i1', dueDate: '2026-10-01', pendingAmount: 15000, status: 'Overdue' }],
        receipts: [
          { id: 'r1', receiptNo: 'RCPT-1', receiptDate: todayYmd, amount: 12000, collectedBy: 'Acc' },
          { id: 'r2', receiptNo: 'REF-1', receiptDate: todayYmd, amount: -2000, collectedBy: 'Acc' },
        ],
        refunds: [],
      },
      {
        id: 'pmt-b2',
        receiptNo: 'RCPT-B2',
        admissionNo: 'ADM-B2',
        studentName: 'Branch2 Student',
        branch: 'VVFGC',
        organizationId: ORG_1,
        totalFee: 40000,
        paidAmount: 5000,
        pendingAmount: 35000,
        paymentStatus: 'Partial',
        paymentDate: todayYmd,
        installments: [],
        receipts: [{ id: 'rb2', receiptNo: 'RCPT-B2', receiptDate: todayYmd, amount: 5000, collectedBy: 'Acc' }],
        refunds: [],
      },
    ];

    mockDocuments = [
      {
        id: 'doc-1',
        admissionNo: 'ADM-1',
        studentName: 'Sneha M',
        documentName: '10th Marks Card',
        branch: 'V-TECH SOLUTIONS',
        organizationId: ORG_1,
        uploadStatus: 'Uploaded',
        verificationStatus: 'Pending',
        uploadedAt: todayIso,
      },
      {
        id: 'doc-2',
        admissionNo: 'ADM-2',
        studentName: 'Approved Student',
        documentName: 'TC',
        branch: 'V-TECH SOLUTIONS',
        organizationId: ORG_1,
        uploadStatus: 'Uploaded',
        verificationStatus: 'Verified',
        uploadedAt: todayIso,
        verifiedAt: todayIso,
      },
      {
        id: 'doc-b2',
        admissionNo: 'ADM-B2',
        studentName: 'Branch2 Student',
        documentName: 'Aadhaar',
        branch: 'VVFGC',
        organizationId: ORG_1,
        uploadStatus: 'Uploaded',
        verificationStatus: 'Pending',
        uploadedAt: todayIso,
      },
    ];

    mockWhatsAppMessages = [
      { id: 'wa-1', branchId: BRANCH_1, leadPhone: '9845012345', sender: 'AGENT', timestamp: now, branch: { branchName: 'V-TECH SOLUTIONS' } },
      { id: 'wa-2', branchId: BRANCH_1, leadPhone: '9845099999', sender: 'LEAD', timestamp: now, branch: { branchName: 'V-TECH SOLUTIONS' } },
      { id: 'wa-b2', branchId: BRANCH_2, leadPhone: '9845088888', sender: 'LEAD', timestamp: now, branch: { branchName: 'VVFGC' } },
    ];
    mockBroadcastRecipients = [
      { id: 'br-1', organizationId: ORG_1, branchId: BRANCH_1, status: 'FAILED', createdAt: now },
      { id: 'br-2', organizationId: ORG_1, branchId: BRANCH_1, status: 'READ', createdAt: now },
    ];
    mockChatsByBranch = {
      [BRANCH_1]: [{ leadPhone: '9845099999', leadName: 'Inbound Lead', unreadCount: 1, timestamp: now }],
      [BRANCH_2]: [{ leadPhone: '9845088888', leadName: 'B2 Lead', unreadCount: 1, timestamp: now }],
    };

    subscriptionRecord = {
      id: 'sub-1',
      status: 'ACTIVE',
      planId: 'plan-ent',
      plan: {
        id: 'plan-ent',
        name: 'Enterprise',
        status: StatusEnum.ACTIVE,
        deletedAt: null,
        moduleEntitlements: null, // legacy preserved default
      },
    };

    usersStore = new Map<string, any>([
      [
        'u-telecaller',
        {
          id: 'u-telecaller',
          email: 'arun@vg.com',
          firstName: 'arun',
          lastName: 'naik',
          organizationId: ORG_1,
          branchId: BRANCH_1,
          branch: { id: BRANCH_1, branchName: 'V-TECH SOLUTIONS' },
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
              { module: 'Follow-ups', permissions: { view: true, create: true } },
            ],
          },
          customPermissions: null,
        },
      ],
      [
        'u-counselor',
        {
          id: 'u-counselor',
          email: 'ram@vg.com',
          firstName: 'Ram',
          lastName: 's',
          organizationId: ORG_1,
          branchId: BRANCH_1,
          branch: { id: BRANCH_1, branchName: 'V-TECH SOLUTIONS' },
          designation: 'Counselor',
          status: StatusEnum.ACTIVE,
          deletedAt: null,
          permissionTemplate: {
            id: 'tpl-cns',
            name: 'Counselor',
            status: StatusEnum.ACTIVE,
            deletedAt: null,
            modules: [
              { module: 'Dashboard', permissions: { view: true } },
              { module: 'Counseling', permissions: { view: true, create: true } },
              { module: 'Admissions', permissions: { view: true } },
            ],
          },
          customPermissions: null,
        },
      ],
      [
        'u-accountant',
        {
          id: 'u-accountant',
          email: 'acc@vg.com',
          firstName: 'Meera',
          lastName: 'Rao',
          organizationId: ORG_1,
          branchId: BRANCH_1,
          branch: { id: BRANCH_1, branchName: 'V-TECH SOLUTIONS' },
          designation: 'Accountant',
          status: StatusEnum.ACTIVE,
          deletedAt: null,
          permissionTemplate: {
            id: 'tpl-acc',
            name: 'Accountant',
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
          customPermissions: null,
        },
      ],
      [
        'u-adm-exec',
        {
          id: 'u-adm-exec',
          email: 'adm@vg.com',
          firstName: 'Kiran',
          lastName: 'Kumar',
          organizationId: ORG_1,
          branchId: BRANCH_1,
          branch: { id: BRANCH_1, branchName: 'V-TECH SOLUTIONS' },
          designation: 'Admission Executive',
          status: StatusEnum.ACTIVE,
          deletedAt: null,
          permissionTemplate: {
            id: 'tpl-adm',
            name: 'Admission Executive',
            status: StatusEnum.ACTIVE,
            deletedAt: null,
            modules: [
              { module: 'Admissions', permissions: { view: true, create: true, approve: true } },
              { module: 'Students', permissions: { view: true } },
              { module: 'Documents', permissions: { view: true, approve: true } },
            ],
          },
          customPermissions: null,
        },
      ],
      [
        'u-custom',
        {
          id: 'u-custom',
          email: 'custom@vg.com',
          firstName: 'Custom',
          lastName: 'Ops',
          organizationId: ORG_1,
          branchId: BRANCH_1,
          branch: { id: BRANCH_1, branchName: 'V-TECH SOLUTIONS' },
          designation: 'WhatsApp & Meetings Ops',
          status: StatusEnum.ACTIVE,
          deletedAt: null,
          permissionTemplate: {
            id: 'tpl-custom',
            name: 'Custom Ops',
            status: StatusEnum.ACTIVE,
            deletedAt: null,
            modules: [
              { module: 'WhatsApp', permissions: { view: true } },
              { module: 'Meetings', permissions: { view: true } },
              { module: 'Tasks & Calendar', permissions: { view: true } },
            ],
          },
          customPermissions: [
            { module: 'Students', actionPermissions: { 'students.view': true } },
            { module: 'WhatsApp', actionPermissions: { 'whatsapp.send_message': false } }, // explicit deny
          ],
        },
      ],
      [
        'u-zero',
        {
          id: 'u-zero',
          email: 'zero@vg.com',
          firstName: 'Zero',
          lastName: 'User',
          organizationId: ORG_1,
          branchId: BRANCH_1,
          branch: { id: BRANCH_1, branchName: 'V-TECH SOLUTIONS' },
          designation: 'New Staff',
          status: StatusEnum.ACTIVE,
          deletedAt: null,
          permissionTemplate: {
            id: 'tpl-zero',
            name: 'Zero Role',
            status: StatusEnum.ACTIVE,
            deletedAt: null,
            modules: [],
          },
          customPermissions: null,
        },
      ],
      [
        'u-super-org2',
        {
          id: 'u-super-org2',
          email: 'super@org2.com',
          firstName: 'Org2',
          lastName: 'Admin',
          organizationId: ORG_2,
          branchId: null,
          designation: 'Super Admin',
          status: StatusEnum.ACTIVE,
          deletedAt: null,
        },
      ],
    ]);

    const filterLeadsWhere = (leads: any[], where: any = {}) =>
      leads.filter((l) => {
        if (where.deletedAt === null && l.deletedAt) return false;
        if (where.organizationId && l.organizationId !== where.organizationId) return false;
        if (where.branchId && l.branchId !== where.branchId) return false;
        if (where.createdAt?.gte && new Date(l.createdAt) < new Date(where.createdAt.gte)) return false;
        if (where.createdAt?.lte && new Date(l.createdAt) > new Date(where.createdAt.lte)) return false;
        return true;
      });

    const prismaMock = {
      systemModule: { findMany: jest.fn().mockResolvedValue(buildCatalog()) },
      subscription: {
        findMany: jest.fn().mockImplementation(async () => (subscriptionRecord ? [subscriptionRecord] : [])),
      },
      organization: {
        findFirst: jest.fn().mockResolvedValue({ timezone: 'Asia/Kolkata' }),
      },
      crafzioSetting: {
        findFirst: jest.fn().mockResolvedValue({ defaultTimezone: 'Asia/Kolkata' }),
      },
      branch: {
        findMany: jest.fn().mockImplementation(async ({ where }: any = {}) =>
          mockBranches.filter((b) => !where?.organizationId || b.organizationId === where.organizationId),
        ),
      },
      permissionTemplate: {
        findFirst: jest.fn().mockResolvedValue(null),
      },
      user: {
        findFirst: jest.fn().mockImplementation(async ({ where }: any) => usersStore.get(where?.id) || null),
      },
      userDashboardPreference: {
        findUnique: jest.fn().mockResolvedValue(null),
      },
      lead: {
        findMany: jest.fn().mockImplementation(async ({ where }: any = {}) => filterLeadsWhere(mockDbLeads, where)),
        count: jest.fn().mockImplementation(async ({ where }: any = {}) => filterLeadsWhere(mockDbLeads, where).length),
        groupBy: jest.fn().mockImplementation(async ({ where }: any = {}) => {
          const rows = filterLeadsWhere(mockDbLeads, where);
          const map = new Map<string, number>();
          rows.forEach((r) => map.set(r.status, (map.get(r.status) || 0) + 1));
          return Array.from(map.entries()).map(([status, cnt]) => ({ status, _count: { _all: cnt } }));
        }),
      },
      whatsAppMessage: {
        groupBy: jest.fn().mockImplementation(async ({ where }: any = {}) => {
          const filtered = mockWhatsAppMessages.filter((m) => {
            if (where?.branchId?.in && !where.branchId.in.includes(m.branchId)) return false;
            return true;
          });
          const counts = new Map<string, number>();
          filtered.forEach((m) => counts.set(m.sender, (counts.get(m.sender) || 0) + 1));
          return Array.from(counts.entries()).map(([sender, cnt]) => ({ sender, _count: { _all: cnt } }));
        }),
        findMany: jest.fn().mockImplementation(async ({ where }: any = {}) =>
          mockWhatsAppMessages.filter((m) => !where?.branchId?.in || where.branchId.in.includes(m.branchId)),
        ),
      },
      broadcastRecipient: {
        groupBy: jest.fn().mockImplementation(async ({ where }: any = {}) => {
          const filtered = mockBroadcastRecipients.filter((r) => {
            if (where?.organizationId && r.organizationId !== where.organizationId) return false;
            if (where?.branchId?.in && !where.branchId.in.includes(r.branchId)) return false;
            return true;
          });
          const counts = new Map<string, number>();
          filtered.forEach((r) => counts.set(r.status, (counts.get(r.status) || 0) + 1));
          return Array.from(counts.entries()).map(([status, cnt]) => ({ status, _count: { _all: cnt } }));
        }),
      },
    };

    mockGatewayEmissions = [];
    const mockGateway: Partial<NotificationGateway> = {
      sendToUser: (id, event, payload) => mockGatewayEmissions.push({ roomType: 'user', roomId: id, event, payload }),
      sendToBranch: (id, event, payload) => mockGatewayEmissions.push({ roomType: 'branch', roomId: id, event, payload }),
      sendToOrg: (id, event, payload) => mockGatewayEmissions.push({ roomType: 'org', roomId: id, event, payload }),
      sendToOrgAdmins: (id, event, payload) => mockGatewayEmissions.push({ roomType: 'org-admins', roomId: id, event, payload }),
      broadcast: (event, payload) => mockGatewayEmissions.push({ roomType: 'broadcast', event, payload }),
    };

    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [JwtModule.register({ secret: JWT_SECRET, signOptions: { expiresIn: '1h' } })],
      controllers: [DashboardController],
      providers: [
        DashboardConfigService,
        DashboardDataService,
        EffectivePermissionsService,
        JwtAuthGuard,
        PermissionsGuard,
        { provide: PrismaService, useValue: prismaMock },
        { provide: ConfigService, useValue: { get: (k: string) => (k === 'jwt.secret' ? JWT_SECRET : undefined) } },
        {
          provide: DashboardService,
          useValue: { getDashboardStats: jest.fn().mockResolvedValue({ success: true, data: { legacy: true } }) },
        },
        {
          provide: AdmissionsService,
          useValue: { getAdmissions: jest.fn().mockImplementation(async () => mockAdmissions) },
        },
        {
          provide: StudentsService,
          useValue: { getStudents: jest.fn().mockImplementation(async () => mockStudents) },
        },
        {
          provide: FinanceService,
          useValue: { getPayments: jest.fn().mockImplementation(async () => mockPayments) },
        },
        {
          provide: DocumentsService,
          useValue: { getAllDocuments: jest.fn().mockImplementation(async () => ({ items: mockDocuments })) },
        },
        {
          provide: WhatsAppService,
          useValue: { getChats: jest.fn().mockImplementation(async (bId: string) => mockChatsByBranch[bId] || []) },
        },
        {
          provide: DashboardEventsService,
          useFactory: () => new DashboardEventsService(mockGateway as NotificationGateway),
        },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }));
    await app.init();

    jwtService = moduleRef.get<JwtService>(JwtService);
    dataService = moduleRef.get<DashboardDataService>(DashboardDataService);
    eventsService = moduleRef.get<DashboardEventsService>(DashboardEventsService);
  });

  afterEach(async () => {
    if (app) await app.close();
  });

  it('telecaller receives ONLY leads and follow-ups assigned to them in their branch (assigned-user + branch isolation)', async () => {
    const token = jwtService.sign({ sub: 'u-telecaller' });

    const res = await request(app.getHttpServer())
      .get('/api/v1/dashboard/summary')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    const data = res.body.data;
    expect(data.scope.scopeType).toBe('assigned');
    expect(data.scope.assignedRole).toBe('telecaller');
    expect(data.authorizedModules).toEqual(['leads', 'followups']);
    // arun naik is assigned to lead-1 and lead-3 in Branch 1 (NOT lead-2/vishnu, NOT lead-branch2, NOT lead-org2)
    expect(data.widgetsByKey['leads.total'].value).toBe(2);
    expect(data.widgetsByKey['leads.total'].dataSourceStatus).toBe('REAL');
    expect(data.widgetsByKey['followups.today'].dataSourceStatus).toBe('PARTIAL');
    expect(data.widgetsByKey['finance.total_collection']).toBeUndefined();
    expect(data.quickActions.map((q: any) => q.key)).toEqual(['leads.create', 'followups.create']);

    // Unauthorized widget access rejected with 403
    await request(app.getHttpServer())
      .get('/api/v1/dashboard/widgets/finance.total_collection')
      .set('Authorization', `Bearer ${token}`)
      .expect(403);
  });

  it('counselor receives assigned counseling + branch admissions without finance or unassigned leads', async () => {
    const token = jwtService.sign({ sub: 'u-counselor' });

    const res = await request(app.getHttpServer())
      .get('/api/v1/dashboard/summary')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    const data = res.body.data;
    expect(data.scope.assignedRole).toBe('counselor');
    expect(data.authorizedModules).toEqual(['counseling', 'admissions']);
    // Ram s is assigned to lead-2 (Scheduled) and lead-3 (Completed) in Branch 1
    expect(data.widgetsByKey['counseling.pending'].value).toBe(1);
    expect(data.widgetsByKey['counseling.completed'].value).toBe(1);
    // Branch 1 admissions only (adm-1, adm-2; excludes Branch 2 and Org 2)
    expect(data.widgetsByKey['admissions.total'].value).toBe(2);
    expect(data.widgetsByKey['admissions.approved'].value).toBe(1);
    expect(data.widgetsByKey['finance.total_collection']).toBeUndefined();
  });

  it('accountant receives real finance KPIs, charts, action-gated quick actions, and pending collection tasks', async () => {
    const token = jwtService.sign({ sub: 'u-accountant' });

    const [summaryRes, tasksRes] = await Promise.all([
      request(app.getHttpServer())
        .get('/api/v1/dashboard/summary')
        .set('Authorization', `Bearer ${token}`)
        .expect(200),
      request(app.getHttpServer())
        .get('/api/v1/dashboard/tasks')
        .set('Authorization', `Bearer ${token}`)
        .expect(200),
    ]);

    const data = summaryRes.body.data;
    expect(data.authorizedModules).toEqual(['finance']);
    // Net positive receipts in Branch 1: 12000 from pmt-1 + 60000 from adm-2 = 72000 (excludes Branch 2 and Org 2)
    expect(data.widgetsByKey['finance.total_collection'].value).toBe(72000);
    expect(data.widgetsByKey['finance.refunds'].value).toBe(2000);
    expect(data.widgetsByKey['finance.pending_fees'].value).toBe(40000);
    expect(data.widgetsByKey['finance.overdue_fees'].value).toBe(15000);
    // finance.collect_fee = true, finance.refund = false (action-level isolation on quick actions)
    expect(data.quickActions.map((q: any) => q.key)).toEqual(['finance.collect_fee']);

    expect(tasksRes.body.data.items.some((t: any) => t.category === 'finance.pending_collection')).toBe(true);
  });

  it('admission executive receives real branch-scoped admissions, students, documents, and action-gated approval tasks', async () => {
    const token = jwtService.sign({ sub: 'u-adm-exec' });

    const [summaryRes, tasksRes, activitiesRes] = await Promise.all([
      request(app.getHttpServer())
        .get('/api/v1/dashboard/summary')
        .set('Authorization', `Bearer ${token}`)
        .expect(200),
      request(app.getHttpServer())
        .get('/api/v1/dashboard/tasks')
        .set('Authorization', `Bearer ${token}`)
        .expect(200),
      request(app.getHttpServer())
        .get('/api/v1/dashboard/activities')
        .set('Authorization', `Bearer ${token}`)
        .expect(200),
    ]);

    const data = summaryRes.body.data;
    expect(data.widgetsByKey['admissions.total'].value).toBe(2);
    expect(data.widgetsByKey['admissions.pending'].value).toBe(1);
    expect(data.widgetsByKey['students.active'].value).toBe(1);
    expect(data.widgetsByKey['documents.pending_verification'].value).toBe(1);
    expect(data.widgetsByKey['documents.verified'].value).toBe(1);

    const taskCats = tasksRes.body.data.items.map((t: any) => t.category);
    expect(taskCats).toContain('admissions.pending_approval');
    expect(taskCats).toContain('documents.pending_verification');

    const actMods = activitiesRes.body.data.items.map((i: any) => i.module);
    expect(actMods).not.toContain('finance');
    expect(actMods).not.toContain('leads');
  });

  it('custom role + overrides + explicitly unavailable meetings/tasks report UNAVAILABLE honestly instead of fake zeros', async () => {
    const token = jwtService.sign({ sub: 'u-custom' });

    const [summaryRes, widgetRes, tasksRes] = await Promise.all([
      request(app.getHttpServer())
        .get('/api/v1/dashboard/summary')
        .set('Authorization', `Bearer ${token}`)
        .expect(200),
      request(app.getHttpServer())
        .get('/api/v1/dashboard/widgets/whatsapp.messages_sent')
        .set('Authorization', `Bearer ${token}`)
        .expect(200),
      request(app.getHttpServer())
        .get('/api/v1/dashboard/tasks')
        .set('Authorization', `Bearer ${token}`)
        .expect(200),
    ]);

    const data = summaryRes.body.data;
    // Students granted via CUSTOM_ALLOWED override
    expect(data.widgetsByKey['students.total'].value).toBe(1);
    // WhatsApp Send explicitly denied via custom override
    expect(data.quickActions.map((q: any) => q.key)).not.toContain('whatsapp.send_message');
    // Unavailable sources never return fake 0
    expect(data.widgetsByKey['meetings.today']).toMatchObject({
      available: false,
      dataSourceStatus: 'UNAVAILABLE',
      value: null,
    });
    expect(data.widgetsByKey['tasks.pending']).toMatchObject({
      available: false,
      dataSourceStatus: 'UNAVAILABLE',
      value: null,
    });

    // Broadcast READ + AGENT direct message = 2 sent (scoped to Branch 1)
    expect(widgetRes.body.data.widget.value).toBe(2);

    const unavailableTaskKeys = tasksRes.body.data.unavailableCategories.map((c: any) => c.key);
    expect(unavailableTaskKeys).toContain('meetings.today');
    expect(unavailableTaskKeys).toContain('tasks.open');
  });

  it('zero-module user gets clean ACCESS_RESTRICTED summary, empty tasks/activities, and 403 on all widget data endpoints', async () => {
    const token = jwtService.sign({ sub: 'u-zero' });

    const [sumRes, actRes, tskRes] = await Promise.all([
      request(app.getHttpServer()).get('/api/v1/dashboard/summary').set('Authorization', `Bearer ${token}`).expect(200),
      request(app.getHttpServer()).get('/api/v1/dashboard/activities').set('Authorization', `Bearer ${token}`).expect(200),
      request(app.getHttpServer()).get('/api/v1/dashboard/tasks').set('Authorization', `Bearer ${token}`).expect(200),
    ]);

    expect(sumRes.body.data.hasAnyModuleAccess).toBe(false);
    expect(sumRes.body.data.emptyState.code).toBe('ACCESS_RESTRICTED');
    expect(sumRes.body.data.kpis).toEqual([]);
    expect(actRes.body.data.items).toEqual([]);
    expect(tskRes.body.data.items).toEqual([]);

    await request(app.getHttpServer())
      .get('/api/v1/dashboard/widgets/leads.total')
      .set('Authorization', `Bearer ${token}`)
      .expect(403);
  });

  it('rejects cross-organization, cross-branch, and cross-user spoofing attempts with 403 Forbidden', async () => {
    const teleToken = jwtService.sign({ sub: 'u-telecaller' });
    const org2Token = jwtService.sign({ sub: 'u-super-org2' });

    // Cross-branch attempt by branch staff
    await request(app.getHttpServer())
      .get(`/api/v1/dashboard/summary?branchId=${BRANCH_2}`)
      .set('Authorization', `Bearer ${teleToken}`)
      .expect(403);

    // Cross-organization attempt
    await request(app.getHttpServer())
      .get(`/api/v1/dashboard/summary?organizationId=${ORG_2}`)
      .set('Authorization', `Bearer ${teleToken}`)
      .expect(403);

    // Cross-user assignedTo spoofing attempt by telecaller
    await request(app.getHttpServer())
      .get('/api/v1/dashboard/summary?assignedTo=vishnu')
      .set('Authorization', `Bearer ${teleToken}`)
      .expect(403);

    // Org2 Super Admin attempting to access Org1 branch
    await request(app.getHttpServer())
      .get(`/api/v1/dashboard/summary?branchId=${BRANCH_1}`)
      .set('Authorization', `Bearer ${org2Token}`)
      .expect(403);

    // Org2 Super Admin must NEVER see Org1 data
    const org2Res = await request(app.getHttpServer())
      .get('/api/v1/dashboard/summary')
      .set('Authorization', `Bearer ${org2Token}`)
      .expect(200);
    expect(org2Res.body.data.widgetsByKey['leads.total'].value).toBe(1); // Only LEAD-9001
    expect(org2Res.body.data.widgetsByKey['admissions.total'].value).toBe(1); // Only ADM-ORG2
  });

  it('enforces explicit canonical subscription entitlements across summary and single-widget endpoints', async () => {
    subscriptionRecord = {
      id: 'sub-custom-plan',
      status: 'ACTIVE',
      planId: 'plan-leads-only',
      plan: {
        id: 'plan-leads-only',
        name: 'Admissions Only Plan',
        status: StatusEnum.ACTIVE,
        deletedAt: null,
        moduleEntitlements: ['admissions'], // excludes finance, documents, students
      },
    };

    const admToken = jwtService.sign({ sub: 'u-adm-exec' });
    const res = await request(app.getHttpServer())
      .get('/api/v1/dashboard/summary')
      .set('Authorization', `Bearer ${admToken}`)
      .expect(200);

    expect(res.body.data.authorizedModules).toEqual(['admissions']);
    expect(res.body.data.widgetsByKey['students.total']).toBeUndefined();
    expect(res.body.data.widgetsByKey['documents.total']).toBeUndefined();

    await request(app.getHttpServer())
      .get('/api/v1/dashboard/widgets/documents.total')
      .set('Authorization', `Bearer ${admToken}`)
      .expect(403);
  });

  it('caches keyed metrics per scope/window and busts only affected modules on targeted Socket.IO invalidation events without PII', async () => {
    const token = jwtService.sign({ sub: 'u-adm-exec' });

    const r1 = await request(app.getHttpServer())
      .get('/api/v1/dashboard/widgets/admissions.total')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(r1.body.data.widget.value).toBe(2);

    // Mutate mockAdmissions directly without invalidation -> served from cache (still 2)
    mockAdmissions.push({
      id: 'adm-3',
      admissionNo: 'ADM-3',
      studentName: 'New Candidate',
      branch: 'V-TECH SOLUTIONS',
      organizationId: ORG_1,
      status: 'New',
      admissionDate: new Date().toISOString().slice(0, 10),
    });

    const rCached = await request(app.getHttpServer())
      .get('/api/v1/dashboard/widgets/admissions.total')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(rCached.body.data.widget.value).toBe(2);

    // Emit targeted Socket.IO invalidation event -> bumps admissions epoch & emits zero-PII room event
    const emitted = eventsService.emitInvalidation({
      event: 'admission.created',
      organizationId: ORG_1,
      branchId: BRANCH_1,
    });

    expect(emitted.widgetKeys).toContain('admissions.total');
    expect(mockGatewayEmissions.some((e) => e.roomType === 'broadcast')).toBe(false);
    expect(mockGatewayEmissions.some((e) => e.roomType === 'branch' && e.roomId === BRANCH_1)).toBe(true);
    expect(mockGatewayEmissions.some((e) => e.roomType === 'org-admins' && e.roomId === ORG_1)).toBe(true);
    // Must never contain business PII fields
    expect(JSON.stringify(emitted)).not.toContain('New Candidate');

    const rFresh = await request(app.getHttpServer())
      .get('/api/v1/dashboard/widgets/admissions.total')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(rFresh.body.data.widget.value).toBe(3);
  });

  it('accounts for all 49 registered widgets across REAL, PARTIAL, and UNAVAILABLE sources without throwing', async () => {
    const superAdminOrg1 = {
      id: 'u-all-49',
      email: 'admin@vg.com',
      organizationId: ORG_1,
      designation: 'Super Admin',
      status: StatusEnum.ACTIVE,
      deletedAt: null,
    };

    const summary = await dataService.getSummary(superAdminOrg1, { dateRange: 'this_month' });
    const kpiChartWidgets = DASHBOARD_WIDGET_REGISTRY.filter((w) => w.type === 'kpi' || w.type === 'chart');
    for (const w of kpiChartWidgets) {
      expect(summary.widgetsByKey[w.key]).toBeDefined();
      expect(['REAL', 'PARTIAL', 'UNAVAILABLE']).toContain(summary.widgetsByKey[w.key].dataSourceStatus);
    }

    // Also test composite widgets directly
    const actW = await dataService.getWidgetData(superAdminOrg1, 'dashboard.recent_activities', {});
    const tskW = await dataService.getWidgetData(superAdminOrg1, 'dashboard.pending_tasks', {});
    const qaW = await dataService.getWidgetData(superAdminOrg1, 'dashboard.quick_actions', {});

    expect(actW.widget.dataSourceStatus).toBe('REAL');
    expect(tskW.widget.dataSourceStatus).toBe('REAL');
    expect(qaW.widget.dataSourceStatus).toBe('REAL');
  });
});

