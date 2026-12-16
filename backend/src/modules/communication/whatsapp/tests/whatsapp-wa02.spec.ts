import { Test, TestingModule } from '@nestjs/testing';
import { WhatsAppService } from '../services/whatsapp.service';
import { PrismaService } from '../../../../database/prisma.service';
import { BadRequestException } from '@nestjs/common';
import { encryptSecret } from '../../../../common/utils/crypto.util';

describe('WA-02: WhatsApp Template System & Meta Sync Test Suite', () => {
  let service: WhatsAppService;
  let prisma: any;
  let fetchMock: jest.SpyInstance;

  const mockOrgId = 'org-uuid-test-1';
  const mockBranchId = '7f258702-b58d-4e7c-b08f-710c359250aa';
  const mockWabaId = '109876543210987';
  const mockAccessToken = 'EAAB_test_token_meta_sync';

  beforeEach(async () => {
    prisma = {
      branchIntegration: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'int-1',
          branchId: mockBranchId,
          organizationId: mockOrgId,
          provider: 'whatsapp',
          accessToken: encryptSecret(mockAccessToken),
          whatsappBusinessAccountId: mockWabaId,
          phoneNumberId: '987654321012345',
          status: 'CONNECTED',
          graphApiVersion: 'v21.0',
        }),
      },
      branch: {
        findFirst: jest.fn().mockResolvedValue({
          id: mockBranchId,
          branchName: 'Main Campus',
          organizationId: mockOrgId,
        }),
      },
      whatsAppTemplate: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'tpl-db-1',
            name: 'welcome_orientation',
            category: 'MARKETING',
            language: 'en',
            status: 'APPROVED',
            rejectedReason: null,
            bodyText: 'Welcome {{1}} to our college!',
            headerType: 'NONE',
            headerContent: null,
            footerText: 'V-Tech Education',
            buttons: [{ type: 'QUICK_REPLY', text: 'Confirm' }],
            variables: ['Student Name'],
            metaSynced: true,
            branchId: mockBranchId,
            organizationId: mockOrgId,
            createdAt: new Date('2026-11-01T10:00:00Z'),
            updatedAt: new Date('2026-11-01T10:00:00Z'),
          },
        ]),
        findFirst: jest.fn().mockImplementation(({ where }) => {
          if (where.name === 'welcome_orientation' || where.id === 'tpl-db-1') {
            return Promise.resolve({
              id: 'tpl-db-1',
              name: 'welcome_orientation',
              category: 'MARKETING',
              language: 'en',
              status: 'APPROVED',
              rejectedReason: null,
              bodyText: 'Welcome {{1}} to our college!',
              headerType: 'NONE',
              headerContent: null,
              footerText: 'V-Tech Education',
              buttons: [{ type: 'QUICK_REPLY', text: 'Confirm' }],
              variables: ['Student Name'],
              metaSynced: true,
              branchId: mockBranchId,
              organizationId: mockOrgId,
              createdAt: new Date('2026-11-01T10:00:00Z'),
              updatedAt: new Date('2026-11-01T10:00:00Z'),
            });
          }
          return Promise.resolve(null);
        }),
        create: jest.fn().mockImplementation(({ data }) =>
          Promise.resolve({
            id: 'tpl-new-db-id',
            ...data,
            createdAt: new Date(),
            updatedAt: new Date(),
          }),
        ),
        update: jest.fn().mockImplementation(({ where, data }) =>
          Promise.resolve({
            id: where.id,
            name: 'welcome_orientation',
            category: data.category || 'MARKETING',
            language: 'en',
            status: data.status || 'APPROVED',
            rejectedReason: null,
            bodyText: data.bodyText || 'Updated body',
            headerType: 'NONE',
            headerContent: null,
            footerText: data.footerText !== undefined ? data.footerText : 'V-Tech Education',
            buttons: data.buttons || [],
            variables: data.variables || [],
            metaSynced: false,
            branchId: mockBranchId,
            organizationId: mockOrgId,
            createdAt: new Date(),
            updatedAt: new Date(),
          }),
        ),
        delete: jest.fn().mockResolvedValue({ id: 'tpl-db-1' }),
        upsert: jest.fn().mockImplementation(({ where, create, update }) =>
          Promise.resolve({
            id: 'tpl-upserted-id',
            ...create,
            ...update,
            createdAt: new Date(),
            updatedAt: new Date(),
          }),
        ),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WhatsAppService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<WhatsAppService>(WhatsAppService);

    fetchMock = jest.spyOn(global, 'fetch').mockImplementation((_url: any, _options: any) => {
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => ({ id: 'meta-template-id-9988' }),
      } as any);
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('1. Template Retrieval & Branch Scoping', () => {
    it('should query PostgreSQL for templates scoped by branch and organization', async () => {
      const templates = await service.getTemplates(mockBranchId, mockOrgId);
      expect(prisma.whatsAppTemplate.findMany).toHaveBeenCalledWith({
        where: {
          organizationId: mockOrgId,
          OR: [
            { branchId: null },
            { branchId: mockBranchId },
          ],
        },
        orderBy: [{ metaSynced: 'desc' }, { createdAt: 'desc' }],
      });
      expect(templates.length).toBeGreaterThanOrEqual(1);
      expect(templates[0].name).toBe('welcome_orientation');
      expect(templates[0].category).toBe('Marketing');
      expect(templates[0].status).toBe('Approved');
    });
  });

  describe('2. Template Creation & Meta Submission', () => {
    it('should validate template name requirement', async () => {
      await expect(service.createTemplate(mockBranchId, { name: '' }, mockOrgId)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should clean name, submit template to Meta API, and persist record in PostgreSQL', async () => {
      const result = await service.createTemplate(
        mockBranchId,
        {
          name: 'Course Info 2026!',
          category: 'UTILITY',
          language: 'en',
          bodyText: 'Hello {{1}}, here is your course schedule.',
          footerText: 'V-Tech Admissions',
          variables: ['Candidate'],
        },
        mockOrgId,
        'user-uuid-creator',
      );

      // Meta submission was attempted
      expect(fetchMock).toHaveBeenCalled();
      const [calledUrl, calledOptions] = fetchMock.mock.calls[0];
      expect(calledUrl).toContain(`/${mockWabaId}/message_templates`);
      expect(calledOptions.method).toBe('POST');
      const sentMetaBody = JSON.parse(calledOptions.body);
      expect(sentMetaBody.name).toBe('course_info_2026_');
      expect(sentMetaBody.category).toBe('UTILITY');
      expect(sentMetaBody.components[0].type).toBe('BODY');
      expect(sentMetaBody.components[0].example.body_text[0]).toEqual(['Candidate']);

      // Stored in DB
      expect(prisma.whatsAppTemplate.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            name: 'course_info_2026_',
            category: 'UTILITY',
            createdById: 'user-uuid-creator',
            organizationId: mockOrgId,
          }),
        }),
      );

      expect(result.name).toBe('course_info_2026_');
    });
  });

  describe('3. Template Updating (PATCH)', () => {
    it('should update template in PostgreSQL and in-memory store', async () => {
      const updateResult = await service.updateTemplate(
        mockBranchId,
        'tpl-db-1',
        {
          bodyText: 'Updated body text {{1}}',
          footerText: 'Updated Footer',
        },
        mockOrgId,
      );

      expect(updateResult.success).toBe(true);
      expect(prisma.whatsAppTemplate.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'tpl-db-1' },
          data: expect.objectContaining({
            bodyText: 'Updated body text {{1}}',
            footerText: 'Updated Footer',
          }),
        }),
      );
    });
  });

  describe('4. Template Deletion & Meta Graph Deletion', () => {
    it('should delete template from PostgreSQL and invoke Meta API delete if metaSynced', async () => {
      const deleteResult = await service.deleteTemplate(mockBranchId, 'tpl-db-1', mockOrgId);

      expect(deleteResult.success).toBe(true);
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining(`/${mockWabaId}/message_templates?name=welcome_orientation`),
        expect.objectContaining({ method: 'DELETE' }),
      );
      expect(prisma.whatsAppTemplate.delete).toHaveBeenCalledWith({
        where: { id: 'tpl-db-1' },
      });
    });
  });

  describe('5. Meta Template Synchronization (syncTemplatesFromMeta)', () => {
    it('should throw BadRequestException if WhatsApp integration is not configured', async () => {
      prisma.branchIntegration.findFirst.mockResolvedValueOnce(null);
      await expect(service.syncTemplatesFromMeta(mockBranchId, mockOrgId)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should fetch Meta templates and upsert them into PostgreSQL', async () => {
      fetchMock.mockImplementationOnce(() =>
        Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            data: [
              {
                id: '2324458705032376',
                name: 'fee_reminder_meta',
                status: 'APPROVED',
                category: 'UTILITY',
                language: 'en_US',
                components: [
                  { type: 'BODY', text: 'Dear {{1}}, your semester fee is due on {{2}}.' },
                  { type: 'FOOTER', text: 'V-Tech Finance' },
                ],
              },
            ],
          }),
        } as any),
      );

      const syncResult = await service.syncTemplatesFromMeta(mockBranchId, mockOrgId);
      expect(syncResult.success).toBe(true);
      expect(syncResult.count).toBe(1);

      expect(prisma.whatsAppTemplate.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            organizationId_name_language: {
              organizationId: mockOrgId,
              name: 'fee_reminder_meta',
              language: 'en_US',
            },
          },
          create: expect.objectContaining({
            name: 'fee_reminder_meta',
            status: 'APPROVED',
            metaSynced: true,
            metaTemplateId: '2324458705032376',
          }),
        }),
      );
    });
  });
});
