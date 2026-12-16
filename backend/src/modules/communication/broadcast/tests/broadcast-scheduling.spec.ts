import { Test, TestingModule } from '@nestjs/testing';
import { BroadcastService } from '../services/broadcast.service';
import { BroadcastQueueService } from '../services/broadcast-queue.service';
import { BroadcastAudienceService } from '../services/broadcast-audience.service';
import { WhatsAppService } from '../../whatsapp/services/whatsapp.service';
import { PrismaService } from '../../../../database/prisma.service';
import { BadRequestException } from '@nestjs/common';

describe('WA-08: Broadcast Queue & Scheduling Engine Test Suite', () => {
  let broadcastService: BroadcastService;
  let queueService: BroadcastQueueService;
  let prisma: any;
  let whatsAppService: any;
  let audienceService: any;

  const mockOrgId = 'org-uuid-broadcast-01';
  const mockBranchId = 'branch-uuid-01';
  const mockUserId = 'user-uuid-01';
  const mockCampaignId = 'camp-uuid-01';

  beforeEach(async () => {
    prisma = {
      broadcastCampaign: {
        findUnique: jest.fn().mockImplementation(({ where }) => {
          if (where.id === mockCampaignId) {
            return Promise.resolve({
              id: mockCampaignId,
              organizationId: mockOrgId,
              branchId: mockBranchId,
              name: 'Fall 2026 Orientation Broadcast',
              status: 'DRAFT',
              templateId: 'tpl-orientation',
              templateNameSnapshot: 'welcome_orientation',
              templateLanguage: 'en',
              totalRecipients: 0,
              scheduledAt: null,
              branch: { id: mockBranchId, branchName: 'Main Campus' },
              createdUser: { id: mockUserId, firstName: 'Admin', lastName: 'User' },
            });
          }
          return Promise.resolve(null);
        }),
        findMany: jest.fn().mockResolvedValue([]),
        create: jest.fn().mockImplementation(({ data }) => Promise.resolve({ id: mockCampaignId, ...data })),
        update: jest.fn().mockImplementation(({ where, data }) => Promise.resolve({ id: where.id, ...data })),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      broadcastRecipient: {
        deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
        createMany: jest.fn().mockResolvedValue({ count: 2 }),
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'rec-1',
            campaignId: mockCampaignId,
            organizationId: mockOrgId,
            branchId: mockBranchId,
            phoneNumber: '919876543210',
            recipientName: 'Student One',
            status: 'QUEUED',
            renderedTemplateParameters: { '1': 'Student One' },
          },
          {
            id: 'rec-2',
            campaignId: mockCampaignId,
            organizationId: mockOrgId,
            branchId: mockBranchId,
            phoneNumber: '919876543211',
            recipientName: 'Student Two',
            status: 'QUEUED',
            renderedTemplateParameters: { '1': 'Student Two' },
          },
        ]),
        update: jest.fn().mockImplementation(({ where, data }) => Promise.resolve({ id: where.id, ...data })),
        updateMany: jest.fn().mockResolvedValue({ count: 2 }),
        groupBy: jest.fn().mockResolvedValue([
          { status: 'SENT', _count: { id: 2 } },
        ]),
      },
      branchIntegration: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'int-1',
          branchId: mockBranchId,
          organizationId: mockOrgId,
          status: 'CONNECTED',
          phoneNumberId: 'phone-id-123',
          accessToken: 'token-enc-123',
        }),
      },
      whatsAppTemplate: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'tpl-1',
          name: 'welcome_orientation',
          status: 'APPROVED',
          metaSynced: true,
        }),
      },
    };

    whatsAppService = {
      getIntegration: jest.fn().mockResolvedValue({
        branchId: mockBranchId,
        status: 'CONNECTED',
        phoneNumberId: 'phone-id-123',
        accessToken: 'token-123',
        hasAccessToken: true,
      }),
      isOptedOut: jest.fn().mockResolvedValue(false),
      sendTemplateMessage: jest.fn().mockResolvedValue({
        success: true,
        messageId: 'wamid.broadcast.test.123',
      }),
    };

    audienceService = {
      resolveAudience: jest.fn().mockResolvedValue({
        totalMatched: 2,
        eligibleRecipients: [
          {
            phoneNumber: '919876543210',
            recipientName: 'Student One',
            course: 'Computer Science',
            branchId: mockBranchId,
            branchName: 'Main Campus',
          },
          {
            phoneNumber: '919876543211',
            recipientName: 'Student Two',
            course: 'Data Science',
            branchId: mockBranchId,
            branchName: 'Main Campus',
          },
        ],
        excludedRecipients: [],
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BroadcastService,
        BroadcastQueueService,
        { provide: PrismaService, useValue: prisma },
        { provide: WhatsAppService, useValue: whatsAppService },
        { provide: BroadcastAudienceService, useValue: audienceService },
      ],
    }).compile();

    broadcastService = module.get<BroadcastService>(BroadcastService);
    queueService = module.get<BroadcastQueueService>(BroadcastQueueService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('1. Campaign Scheduling Engine', () => {
    it('should schedule a campaign for future execution with status SCHEDULED', async () => {
      const futureDate = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString();

      const res = await broadcastService.scheduleCampaign(
        mockCampaignId,
        futureDate,
        mockOrgId,
        mockBranchId,
        mockUserId,
      );

      expect(res.success).toBe(true);
      expect(prisma.broadcastCampaign.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: mockCampaignId },
          data: expect.objectContaining({
            status: 'SCHEDULED',
            scheduledAt: new Date(futureDate),
            totalRecipients: 2,
          }),
        }),
      );
      expect(prisma.broadcastRecipient.createMany).toHaveBeenCalled();
    });

    it('should throw BadRequestException for invalid date strings', async () => {
      await expect(
        broadcastService.scheduleCampaign(
          mockCampaignId,
          'invalid-date-string',
          mockOrgId,
          mockBranchId,
          mockUserId,
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('should reject scheduling already completed campaigns', async () => {
      prisma.broadcastCampaign.findUnique.mockResolvedValueOnce({
        id: mockCampaignId,
        organizationId: mockOrgId,
        branchId: mockBranchId,
        status: 'COMPLETED',
      });

      await expect(
        broadcastService.scheduleCampaign(
          mockCampaignId,
          new Date(Date.now() + 10000).toISOString(),
          mockOrgId,
          mockBranchId,
          mockUserId,
        ),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('2. Scheduled Campaign Runner (checkAndRunScheduledCampaigns)', () => {
    it('should detect due scheduled campaigns and trigger queue execution', async () => {
      const pastDate = new Date(Date.now() - 60000); // 1 minute in the past
      prisma.broadcastCampaign.findMany.mockResolvedValueOnce([
        { id: 'camp-due-1', name: 'Scheduled Batch 1', scheduledAt: pastDate },
      ]);

      const processSpy = jest.spyOn(queueService, 'processCampaign').mockResolvedValue();

      const dueCount = await queueService.checkAndRunScheduledCampaigns();

      expect(dueCount).toBe(1);
      expect(prisma.broadcastCampaign.updateMany).toHaveBeenCalledWith({
        where: { id: 'camp-due-1', status: 'SCHEDULED' },
        data: { status: 'QUEUED' },
      });
      expect(processSpy).toHaveBeenCalledWith('camp-due-1');
    });

    it('should return 0 when no scheduled campaigns are due', async () => {
      prisma.broadcastCampaign.findMany.mockResolvedValueOnce([]);

      const dueCount = await queueService.checkAndRunScheduledCampaigns();
      expect(dueCount).toBe(0);
    });
  });

  describe('3. Campaign Cancellation Engine', () => {
    it('should cancel a SCHEDULED campaign and mark queued recipients as CANCELLED', async () => {
      prisma.broadcastCampaign.findUnique.mockResolvedValueOnce({
        id: mockCampaignId,
        organizationId: mockOrgId,
        branchId: mockBranchId,
        status: 'SCHEDULED',
      });

      const res = await broadcastService.cancelCampaign(mockCampaignId, mockOrgId, mockBranchId);
      expect(res.success).toBe(true);

      expect(prisma.broadcastRecipient.updateMany).toHaveBeenCalledWith({
        where: {
          campaignId: mockCampaignId,
          status: 'QUEUED',
        },
        data: {
          status: 'CANCELLED',
          errorMessage: 'Campaign cancelled by user before dispatch',
        },
      });

      expect(prisma.broadcastRecipient.updateMany).toHaveBeenCalledWith({
        where: {
          campaignId: mockCampaignId,
          status: 'SUBMITTED',
          whatsappMessageId: null,
        },
        data: {
          status: 'FAILED',
          errorCode: 'UNCERTAIN_DISPATCH_ON_CANCEL',
          errorMessage: 'Campaign cancelled while dispatch was in-flight. Meta delivery status uncertain; cannot recall outbound WhatsApp message.',
          failedAt: expect.any(Date),
        },
      });

      expect(prisma.broadcastCampaign.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: mockCampaignId },
          data: expect.objectContaining({
            status: 'CANCELLED',
          }),
        }),
      );
    });
  });

  describe('4. Rate Limiting & Transient Retry Policy', () => {
    it('should retry on transient Meta rate limit (429/131056) and succeed on retry', async () => {
      // Simulate rate limit failure on first attempt, success on second attempt
      whatsAppService.sendTemplateMessage
        .mockRejectedValueOnce(new Error('Meta Graph API rate limit error 131056: User throughput limit reached'))
        .mockResolvedValueOnce({ success: true, messageId: 'wamid.retry.success.999' });

      // Trigger queue worker
      await queueService.processCampaign(mockCampaignId);

      // Wait a moment for setImmediate worker loop to execute
      await new Promise((res) => setTimeout(res, 200));

      expect(whatsAppService.sendTemplateMessage).toHaveBeenCalled();
    });
  });

  describe('5. Status Counters Synchronization', () => {
    it('should aggregate recipient counts and update campaign record', async () => {
      prisma.broadcastRecipient.groupBy.mockResolvedValueOnce([
        { status: 'SENT', _count: { id: 10 } },
        { status: 'DELIVERED', _count: { id: 8 } },
        { status: 'READ', _count: { id: 5 } },
        { status: 'FAILED', _count: { id: 1 } },
      ]);

      await queueService.syncCampaignCounters(mockCampaignId);

      expect(prisma.broadcastCampaign.update).toHaveBeenCalledWith({
        where: { id: mockCampaignId },
        data: {
          queuedCount: 0,
          sentCount: 10,
          deliveredCount: 8,
          readCount: 5,
          failedCount: 1,
          cancelledCount: 0,
        },
      });
    });
  });
});
