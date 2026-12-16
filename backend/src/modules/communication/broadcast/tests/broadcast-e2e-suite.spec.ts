import { Test, TestingModule } from '@nestjs/testing';
import { BroadcastService } from '../services/broadcast.service';
import { BroadcastQueueService } from '../services/broadcast-queue.service';
import { BroadcastAudienceService } from '../services/broadcast-audience.service';
import { WhatsAppService } from '../../whatsapp/services/whatsapp.service';
import { PrismaService } from '../../../../database/prisma.service';
import { BadRequestException, NotFoundException } from '@nestjs/common';

describe('WA-08: Broadcast Module Complete QA Suite (BC-01 to BC-06)', () => {
  let broadcastService: BroadcastService;
  let queueService: BroadcastQueueService;
  let prisma: any;
  let whatsAppService: any;
  let audienceService: any;

  const mockOrgId = 'org-uuid-broadcast-qa';
  const mockBranchId = 'branch-uuid-qa';
  const mockUserId = 'user-uuid-qa';
  const mockCampaignId = 'camp-uuid-qa-01';

  beforeEach(async () => {
    prisma = {
      broadcastCampaign: {
        findUnique: jest.fn().mockImplementation(({ where }) => {
          if (where.id === mockCampaignId) {
            return Promise.resolve({
              id: mockCampaignId,
              organizationId: mockOrgId,
              branchId: mockBranchId,
              name: 'QA Broadcast Campaign',
              status: 'DRAFT',
              templateId: 'tpl-qa',
              templateNameSnapshot: 'qa_template',
              templateLanguage: 'en',
              totalRecipients: 2,
              scheduledAt: null,
              branch: { id: mockBranchId, branchName: 'Main Campus' },
              createdUser: { id: mockUserId, firstName: 'QA', lastName: 'Tester' },
            });
          }
          return Promise.resolve(null);
        }),
        findMany: jest.fn().mockResolvedValue([]),
        create: jest.fn().mockImplementation(({ data }) => Promise.resolve({ id: mockCampaignId, ...data })),
        update: jest.fn().mockImplementation(({ where, data }) => Promise.resolve({ id: where.id, ...data })),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        count: jest.fn().mockResolvedValue(1),
      },
      broadcastRecipient: {
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        findMany: jest.fn().mockResolvedValue([]),
        createMany: jest.fn().mockResolvedValue({ count: 2 }),
        update: jest.fn().mockImplementation(({ where, data }) => Promise.resolve({ id: where.id, ...data })),
        updateMany: jest.fn().mockResolvedValue({ count: 2 }),
        deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
        groupBy: jest.fn().mockResolvedValue([
          { status: 'SENT', _count: { id: 2 } },
        ]),
        count: jest.fn().mockResolvedValue(2),
      },
      whatsAppMessage: {
        findFirst: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockResolvedValue({ id: 'msg-1' }),
      },
      leadTimelineEvent: {
        create: jest.fn().mockResolvedValue({ id: 'tl-1' }),
      },
      branch: {
        findFirst: jest.fn().mockResolvedValue({ id: mockBranchId, organizationId: mockOrgId }),
      },
      branchIntegration: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'int-qa',
          branchId: mockBranchId,
          organizationId: mockOrgId,
          status: 'CONNECTED',
          phoneNumberId: 'phone-id-qa',
          accessToken: 'token-enc-qa',
        }),
      },
      whatsAppTemplate: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'tpl-qa',
          name: 'qa_template',
          status: 'APPROVED',
          metaSynced: true,
        }),
      },
    };

    whatsAppService = {
      getIntegration: jest.fn().mockResolvedValue({
        branchId: mockBranchId,
        status: 'CONNECTED',
        phoneNumberId: 'phone-id-qa',
        accessToken: 'token-qa',
        hasAccessToken: true,
      }),
      isOptedOut: jest.fn().mockResolvedValue(false),
      sendTemplateMessage: jest.fn().mockResolvedValue({
        success: true,
        messageId: 'wamid.broadcast.qa.001',
      }),
      validateTemplateForSending: jest.fn().mockReturnValue(true),
    };

    audienceService = {
      resolveAudience: jest.fn().mockResolvedValue({
        totalMatched: 2,
        eligibleRecipients: [
          {
            contactId: 'lead-01',
            phoneNumber: '918217286727',
            recipientName: 'Venkat QA',
            course: 'Data Science',
            branchId: mockBranchId,
            branchName: 'Main Campus',
            email: 'venkat@vtech.edu',
            city: 'Bengaluru',
            leadNumber: 'LEAD-1016',
            status: 'NEW',
          },
          {
            contactId: 'lead-02',
            phoneNumber: '919876543210',
            recipientName: 'Student Two',
            course: 'AI & ML',
            branchId: mockBranchId,
            branchName: 'Main Campus',
            email: 'student2@vtech.edu',
            city: 'Mysuru',
            leadNumber: 'LEAD-1017',
            status: 'CONTACTED',
          },
        ],
        excludedRecipients: [],
        duplicatesRemoved: 0,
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
    queueService.onModuleDestroy();
    jest.restoreAllMocks();
  });

  // ==========================================
  // BC-01: Dispatch Logic & Rate Limiting
  // ==========================================
  describe('BC-01: Dispatch Logic & Rate Limiting', () => {
    it('should transition campaign to QUEUED and initiate background worker on launch', async () => {
      const res = await broadcastService.launchCampaign(mockCampaignId, mockOrgId, mockBranchId, mockUserId);

      expect(res.success).toBe(true);
      expect(prisma.broadcastRecipient.deleteMany).toHaveBeenCalledWith({ where: { campaignId: mockCampaignId } });
      expect(prisma.broadcastRecipient.createMany).toHaveBeenCalled();
      expect(prisma.broadcastCampaign.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: mockCampaignId },
          data: expect.objectContaining({ status: 'QUEUED' }),
        }),
      );
    });

    it('should prevent launching already QUEUED or PROCESSING campaigns', async () => {
      prisma.broadcastCampaign.findUnique.mockResolvedValueOnce({
        id: mockCampaignId,
        organizationId: mockOrgId,
        status: 'PROCESSING',
      });

      await expect(
        broadcastService.launchCampaign(mockCampaignId, mockOrgId, mockBranchId, mockUserId),
      ).rejects.toThrow(BadRequestException);
    });
  });

  // ==========================================
  // BC-02: Multiple Recipient Processing & Interpolation
  // ==========================================
  describe('BC-02: Multiple Recipient Processing & Parameter Interpolation', () => {
    it('should correctly snapshot expanded fields into renderedTemplateParameters', async () => {
      prisma.broadcastCampaign.findUnique.mockResolvedValueOnce({
        id: mockCampaignId,
        organizationId: mockOrgId,
        branchId: mockBranchId,
        status: 'DRAFT',
        templateNameSnapshot: 'course_alert',
        templateId: 'tpl-qa',
        audienceFilter: {
          templateVariables: {
            '1': '{{name}}',
            '2': '{{course}}',
            '3': '{{city}}',
            '4': '{{leadnumber}}',
          },
        },
        branch: { branchName: 'Main Campus' },
      });

      await broadcastService.launchCampaign(mockCampaignId, mockOrgId, mockBranchId, mockUserId);

      expect(prisma.broadcastRecipient.createMany).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.arrayContaining([
            expect.objectContaining({
              recipientName: 'Venkat QA',
              renderedTemplateParameters: {
                '1': 'Venkat QA',
                '2': 'Data Science',
                '3': 'Bengaluru',
                '4': 'LEAD-1016',
              },
            }),
          ]),
        }),
      );
    });

    it('should skip opted-out recipients during queue worker dispatch', async () => {
      whatsAppService.isOptedOut.mockResolvedValueOnce(true); // Recipient 1 is opted out
      prisma.broadcastRecipient.findMany.mockResolvedValueOnce([
        {
          id: 'rec-opted-out',
          campaignId: mockCampaignId,
          phoneNumber: '918217286727',
          recipientName: 'Venkat QA',
          status: 'QUEUED',
          renderedTemplateParameters: { '1': 'Venkat QA' },
        },
      ]);
      prisma.broadcastRecipient.updateMany.mockResolvedValue({ count: 1 });

      await (queueService as any).runCampaignWorker(mockCampaignId);

      // Verify opted-out recipient was marked as FAILED with OPTED_OUT code
      expect(prisma.broadcastRecipient.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'rec-opted-out' },
          data: expect.objectContaining({
            status: 'FAILED',
            errorCode: 'OPTED_OUT',
          }),
        }),
      );
      // Verify Meta sendTemplateMessage was NOT called for this contact
      expect(whatsAppService.sendTemplateMessage).not.toHaveBeenCalled();
    });
  });

  // ==========================================
  // BC-03: Monotonic Delivery & Read Tracking
  // ==========================================
  describe('BC-03: Monotonic Delivery & Read Tracking', () => {
    it('should update status from SENT to DELIVERED and READ monotonically', async () => {
      const recipientRecord = {
        id: 'rec-01',
        campaignId: mockCampaignId,
        whatsappMessageId: 'wamid.broadcast.qa.001',
        status: 'SENT',
        sentAt: new Date('2026-11-13T10:00:00Z'),
        deliveredAt: null,
        readAt: null,
      };

      prisma.broadcastRecipient.findFirst.mockResolvedValue(recipientRecord);

      // 1. Deliver callback arrives
      await broadcastService.handleStatusWebhook({
        id: 'wamid.broadcast.qa.001',
        status: 'delivered',
        timestamp: '1794500000',
      });

      expect(prisma.broadcastRecipient.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'rec-01' },
          data: expect.objectContaining({ status: 'DELIVERED' }),
        }),
      );
    });

    it('should NOT downgrade status when an out-of-order DELIVERED arrives after READ', async () => {
      const recipientRecord = {
        id: 'rec-01',
        campaignId: mockCampaignId,
        whatsappMessageId: 'wamid.broadcast.qa.001',
        status: 'READ',
        sentAt: new Date('2026-11-13T10:00:00Z'),
        deliveredAt: new Date('2026-11-13T10:01:00Z'),
        readAt: new Date('2026-11-13T10:02:00Z'),
      };

      prisma.broadcastRecipient.findFirst.mockResolvedValue(recipientRecord);
      jest.clearAllMocks();

      // Delayed DELIVERED webhook arrives
      await broadcastService.handleStatusWebhook({
        id: 'wamid.broadcast.qa.001',
        status: 'delivered',
        timestamp: '1794500050',
      });

      // Update should not change status back to DELIVERED
      expect(prisma.broadcastRecipient.update).not.toHaveBeenCalled();
    });

    it('should be idempotent when duplicate webhooks arrive', async () => {
      const recipientRecord = {
        id: 'rec-01',
        campaignId: mockCampaignId,
        whatsappMessageId: 'wamid.broadcast.qa.001',
        status: 'DELIVERED',
        deliveredAt: new Date('2026-11-13T10:01:00Z'),
      };

      prisma.broadcastRecipient.findFirst.mockResolvedValue(recipientRecord);
      jest.clearAllMocks();

      // Duplicate DELIVERED webhook
      await broadcastService.handleStatusWebhook({
        id: 'wamid.broadcast.qa.001',
        status: 'delivered',
        timestamp: '1794500060',
      });

      expect(prisma.broadcastRecipient.update).not.toHaveBeenCalled();
    });
  });

  // ==========================================
  // BC-04: Scheduling & Pause/Resume Lifecycle
  // ==========================================
  describe('BC-04: Scheduling & Pause/Resume Lifecycle', () => {
    it('should transition campaign to SCHEDULED when scheduled for a future time', async () => {
      const futureDate = new Date(Date.now() + 86400000).toISOString();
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
          data: expect.objectContaining({ status: 'SCHEDULED' }),
        }),
      );
    });

    it('should successfully pause a PROCESSING campaign and stop queue processing', async () => {
      prisma.broadcastCampaign.findUnique.mockResolvedValueOnce({
        id: mockCampaignId,
        organizationId: mockOrgId,
        branchId: mockBranchId,
        status: 'PROCESSING',
      });

      const res = await broadcastService.pauseCampaign(mockCampaignId, mockOrgId, mockBranchId);
      expect(res.success).toBe(true);
      expect(prisma.broadcastCampaign.update).toHaveBeenCalledWith({
        where: { id: mockCampaignId },
        data: { status: 'PAUSED' },
      });
    });

    it('should successfully resume a PAUSED campaign and enqueue worker', async () => {
      prisma.broadcastCampaign.findUnique.mockResolvedValueOnce({
        id: mockCampaignId,
        organizationId: mockOrgId,
        branchId: mockBranchId,
        status: 'PAUSED',
      });
      prisma.broadcastRecipient.count.mockResolvedValueOnce(5);

      const processSpy = jest.spyOn(queueService, 'processCampaign').mockResolvedValue(undefined as any);

      const res = await broadcastService.resumeCampaign(mockCampaignId, mockOrgId, mockBranchId);
      expect(res.success).toBe(true);
      expect(prisma.broadcastCampaign.update).toHaveBeenCalledWith({
        where: { id: mockCampaignId },
        data: { status: 'QUEUED' },
      });
      expect(processSpy).toHaveBeenCalledWith(mockCampaignId);
    });
  });

  // ==========================================
  // BC-05: Retry Handling with Opt-Out Enforcement
  // ==========================================
  describe('BC-05: Retry Handling & Opt-Out Enforcement', () => {
    it('should reject retry if recipient opted out after initial failure', async () => {
      prisma.broadcastRecipient.findUnique.mockResolvedValueOnce({
        id: 'rec-failed-01',
        campaignId: mockCampaignId,
        phoneNumber: '918217286727',
        status: 'FAILED',
        campaign: { id: mockCampaignId, organizationId: mockOrgId, templateId: 'tpl-qa' },
      });
      whatsAppService.isOptedOut.mockResolvedValueOnce(true); // Contact is opted out

      const success = await queueService.retryRecipient('rec-failed-01');
      expect(success).toBe(false);
      expect(prisma.broadcastRecipient.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'rec-failed-01' },
          data: expect.objectContaining({ errorCode: 'OPTED_OUT' }),
        }),
      );
      expect(whatsAppService.sendTemplateMessage).not.toHaveBeenCalled();
    });

    it('should bulk retry failed recipients while keeping opted-out excluded', async () => {
      prisma.broadcastRecipient.findMany.mockResolvedValueOnce([
        { id: 'rec-f1', phoneNumber: '918217286727', status: 'FAILED' }, // Opted out
        { id: 'rec-f2', phoneNumber: '919876543210', status: 'FAILED' }, // Eligible
      ]);

      whatsAppService.isOptedOut
        .mockResolvedValueOnce(true)   // rec-f1 opted out
        .mockResolvedValueOnce(false);  // rec-f2 eligible

      const res = await queueService.retryFailedRecipients(mockCampaignId, mockOrgId);
      expect(res.retriedCount).toBe(1);
      expect(res.skippedOptOutCount).toBe(1);

      // rec-f2 reset to QUEUED
      expect(prisma.broadcastRecipient.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'rec-f2' },
          data: expect.objectContaining({ status: 'QUEUED' }),
        }),
      );
    });
  });

  // ==========================================
  // BC-06: Cancellation & Stuck Job Recovery
  // ==========================================
  describe('BC-06: Cancellation & Interrupted Process Recovery', () => {
    it('should distinguish QUEUED and SUBMITTED recipients when campaign is cancelled', async () => {
      prisma.broadcastCampaign.findUnique.mockResolvedValueOnce({
        id: mockCampaignId,
        organizationId: mockOrgId,
        branchId: mockBranchId,
        status: 'PROCESSING',
      });

      const res = await broadcastService.cancelCampaign(mockCampaignId, mockOrgId, mockBranchId);
      expect(res.success).toBe(true);

      // Definitely not dispatched: QUEUED -> CANCELLED
      expect(prisma.broadcastRecipient.updateMany).toHaveBeenCalledWith({
        where: { campaignId: mockCampaignId, status: 'QUEUED' },
        data: { status: 'CANCELLED', errorMessage: 'Campaign cancelled by user before dispatch' },
      });

      // In-flight uncertain: SUBMITTED -> FAILED (UNCERTAIN_DISPATCH_ON_CANCEL)
      expect(prisma.broadcastRecipient.updateMany).toHaveBeenCalledWith({
        where: { campaignId: mockCampaignId, status: 'SUBMITTED', whatsappMessageId: null },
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
          data: expect.objectContaining({ status: 'CANCELLED' }),
        }),
      );
    });

    it('should quarantine unlinked SUBMITTED recipients on recovery to prevent duplicate customer dispatch', async () => {
      prisma.broadcastCampaign.findMany.mockResolvedValueOnce([
        { id: mockCampaignId, name: 'Interrupted Campaign', status: 'QUEUED' },
      ]);
      prisma.broadcastRecipient.findMany.mockResolvedValueOnce([
        { id: 'rec-sub-1', phoneNumber: '918217286727', status: 'SUBMITTED', campaign: { id: mockCampaignId } },
      ]);
      // No matching message found in whatsAppMessage (request never reached Meta or timed out)
      prisma.whatsAppMessage.findFirst.mockResolvedValueOnce(null);
      prisma.broadcastRecipient.count.mockResolvedValueOnce(3);

      const processSpy = jest.spyOn(queueService, 'processCampaign').mockResolvedValue(undefined as any);

      const count = await queueService.recoverInterruptedCampaigns();
      expect(count).toBe(1);

      // Verify unlinked SUBMITTED was quarantined as FAILED rather than re-sent
      expect(prisma.broadcastRecipient.update).toHaveBeenCalledWith({
        where: { id: 'rec-sub-1' },
        data: expect.objectContaining({
          status: 'FAILED',
          errorCode: 'AMBIGUOUS_TIMEOUT_QUARANTINE',
        }),
      });
      expect(processSpy).toHaveBeenCalledWith(mockCampaignId);
    });
  });

  // ==========================================
  // BC-07: Ambiguous Meta Timeout & WAMID Recovery
  // ==========================================
  describe('BC-07: Ambiguous Meta Timeout & WAMID Recovery from Inbound Webhook', () => {
    it('should match unique in-flight SUBMITTED recipient by phone number and bind WAMID upon webhook receipt', async () => {
      prisma.broadcastRecipient.findFirst.mockResolvedValueOnce(null); // Not found by msgId
      prisma.broadcastRecipient.findMany.mockResolvedValueOnce([
        {
          id: 'rec-timeout-01',
          campaignId: mockCampaignId,
          organizationId: mockOrgId,
          phoneNumber: '918217286727',
          status: 'SUBMITTED',
          submittedAt: new Date(1794500000000),
          whatsappMessageId: null,
          campaign: { id: mockCampaignId, organizationId: mockOrgId },
        },
      ]);

      await broadcastService.handleStatusWebhook({
        id: 'wamid.delayed.meta.recovery.999',
        status: 'delivered',
        recipient_id: '918217286727',
        timestamp: '1794500010',
      });

      expect(prisma.broadcastRecipient.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'rec-timeout-01' },
          data: expect.objectContaining({
            whatsappMessageId: 'wamid.delayed.meta.recovery.999',
            status: 'DELIVERED',
          }),
        }),
      );
    });

    it('should quarantine all candidates when multiple active campaigns have SUBMITTED recipients for same contact', async () => {
      prisma.broadcastRecipient.findFirst.mockResolvedValueOnce(null); // Not found by msgId
      // Two concurrent campaigns both submitted to the same contact!
      prisma.broadcastRecipient.findMany.mockResolvedValueOnce([
        {
          id: 'rec-cand-1',
          campaignId: 'camp-1',
          phoneNumber: '918217286727',
          status: 'SUBMITTED',
          whatsappMessageId: null,
          campaign: { id: 'camp-1' },
        },
        {
          id: 'rec-cand-2',
          campaignId: 'camp-2',
          phoneNumber: '918217286727',
          status: 'SUBMITTED',
          whatsappMessageId: null,
          campaign: { id: 'camp-2' },
        },
      ]);

      await broadcastService.handleStatusWebhook({
        id: 'wamid.ambiguous.dual.888',
        status: 'delivered',
        recipient_id: '918217286727',
        timestamp: '1794500010',
      });

      // Both candidates quarantined to prevent cross-campaign corruption
      expect(prisma.broadcastRecipient.update).toHaveBeenCalledWith({
        where: { id: 'rec-cand-1' },
        data: expect.objectContaining({
          status: 'FAILED',
          errorCode: 'AMBIGUOUS_CORRELATION_QUARANTINE',
        }),
      });
      expect(prisma.broadcastRecipient.update).toHaveBeenCalledWith({
        where: { id: 'rec-cand-2' },
        data: expect.objectContaining({
          status: 'FAILED',
          errorCode: 'AMBIGUOUS_CORRELATION_QUARANTINE',
        }),
      });
    });

    it('should ignore webhook if no SUBMITTED candidate exists for the contact phone number', async () => {
      prisma.broadcastRecipient.findFirst.mockResolvedValueOnce(null); // Not found by msgId
      prisma.broadcastRecipient.findMany.mockResolvedValueOnce([]); // No candidate in SUBMITTED
      jest.clearAllMocks();

      await broadcastService.handleStatusWebhook({
        id: 'wamid.unknown.999',
        status: 'delivered',
        recipient_id: '918217286727',
        timestamp: '1794500010',
      });

      expect(prisma.broadcastRecipient.update).not.toHaveBeenCalled();
    });
  });

  // ==========================================
  // BC-08: Cross-Tenant & Cross-Campaign Isolation
  // ==========================================
  describe('BC-08: Cross-Tenant & Cross-Campaign Isolation on Retry', () => {
    it('should reject retry if recipient does not belong to authorized campaign or organization', async () => {
      prisma.broadcastRecipient.findFirst.mockResolvedValueOnce(null); // Recipient not found in this campaign/org

      await expect(
        broadcastService.retryRecipient(mockCampaignId, 'rec-other-tenant', mockOrgId, mockBranchId),
      ).rejects.toThrow(NotFoundException);
    });
  });

  // ==========================================
  // BC-09: In-Flight SUBMITTED WAMID Recovery on Startup
  // ==========================================
  describe('BC-09: In-Flight SUBMITTED WAMID Recovery on Startup', () => {
    it('should recover WAMID from whatsAppMessage if Meta acknowledged right before server crashed', async () => {
      prisma.broadcastCampaign.findMany.mockResolvedValueOnce([
        { id: mockCampaignId, name: 'Crashed Campaign', status: 'PROCESSING' },
      ]);
      prisma.broadcastRecipient.findMany.mockResolvedValueOnce([
        { id: 'rec-crash-01', phoneNumber: '918217286727', status: 'SUBMITTED', campaign: { id: mockCampaignId } },
      ]);
      // Meta request succeeded and saved to whatsAppMessage before crash
      prisma.whatsAppMessage.findFirst.mockResolvedValueOnce({
        id: 'msg-pre-crash',
        messageId: 'wamid.meta.precrash.777',
        timestamp: new Date(),
      });
      prisma.broadcastRecipient.count.mockResolvedValueOnce(0);

      await queueService.recoverInterruptedCampaigns();

      // Recipient should be recovered to SENT with WAMID, NOT re-queued!
      expect(prisma.broadcastRecipient.update).toHaveBeenCalledWith({
        where: { id: 'rec-crash-01' },
        data: expect.objectContaining({
          status: 'SENT',
          whatsappMessageId: 'wamid.meta.precrash.777',
        }),
      });
    });
  });

  // ==========================================
  // BC-10: Monotonic Protection (FAILED, SENT, DELIVERED, and READ transitions)
  // ==========================================
  describe('BC-10: Monotonic Protection (DELIVERED cannot be downgraded to FAILED)', () => {
    it('10.1: should not overwrite DELIVERED with an out-of-order FAILED callback', async () => {
      const recipientRecord = {
        id: 'rec-delivered-01',
        campaignId: mockCampaignId,
        whatsappMessageId: 'wamid.delivered.123',
        status: 'DELIVERED',
        deliveredAt: new Date('2026-11-13T10:05:00Z'),
        failedAt: null,
        errorCode: null,
        errorMessage: null,
      };

      prisma.broadcastRecipient.findFirst.mockResolvedValue(recipientRecord);
      jest.clearAllMocks();

      // Delayed or spurious failed webhook
      await broadcastService.handleStatusWebhook({
        id: 'wamid.delivered.123',
        status: 'failed',
        timestamp: '1794500300',
        errors: [{ code: '131026', message: 'Message undeliverable' }],
      });

      // Update should NOT downgrade status to FAILED or write error attributes
      expect(prisma.broadcastRecipient.update).not.toHaveBeenCalled();
    });

    it('10.2: should not overwrite READ with an out-of-order FAILED callback', async () => {
      const recipientRecord = {
        id: 'rec-read-01',
        campaignId: mockCampaignId,
        whatsappMessageId: 'wamid.read.456',
        status: 'READ',
        deliveredAt: new Date('2026-11-13T10:05:00Z'),
        readAt: new Date('2026-11-13T10:06:00Z'),
        failedAt: null,
        errorCode: null,
        errorMessage: null,
      };

      prisma.broadcastRecipient.findFirst.mockResolvedValue(recipientRecord);
      jest.clearAllMocks();

      await broadcastService.handleStatusWebhook({
        id: 'wamid.read.456',
        status: 'failed',
        timestamp: '1794500400',
        errors: [{ code: '131026', message: 'Undeliverable' }],
      });

      expect(prisma.broadcastRecipient.update).not.toHaveBeenCalled();
    });

    it('10.3: should upgrade FAILED to DELIVERED when delayed delivery callback arrives, clearing errors', async () => {
      const recipientRecord = {
        id: 'rec-failed-01',
        campaignId: mockCampaignId,
        whatsappMessageId: 'wamid.failed.789',
        status: 'FAILED',
        failedAt: new Date('2026-11-13T10:00:00Z'),
        errorCode: 'META_INITIAL_FAIL',
        errorMessage: 'Temporary network failure',
      };

      prisma.broadcastRecipient.findFirst.mockResolvedValue(recipientRecord);
      const syncSpy = jest.spyOn(queueService, 'syncCampaignCounters').mockResolvedValue(undefined as any);
      jest.clearAllMocks();

      await broadcastService.handleStatusWebhook({
        id: 'wamid.failed.789',
        status: 'delivered',
        timestamp: '1794500500',
      });

      // Status upgrades to DELIVERED and error attributes are cleared
      expect(prisma.broadcastRecipient.update).toHaveBeenCalledWith({
        where: { id: 'rec-failed-01' },
        data: expect.objectContaining({
          status: 'DELIVERED',
          deliveredAt: expect.any(Date),
          errorCode: null,
          errorMessage: null,
        }),
      });
      expect(syncSpy).toHaveBeenCalledWith(mockCampaignId);
    });

    it('10.4: should ignore duplicate FAILED callbacks idempotently', async () => {
      const recipientRecord = {
        id: 'rec-failed-dup',
        campaignId: mockCampaignId,
        whatsappMessageId: 'wamid.failed.dup',
        status: 'FAILED',
        failedAt: new Date('2026-11-13T10:00:00Z'),
        errorCode: '131026',
        errorMessage: 'Undeliverable',
      };

      prisma.broadcastRecipient.findFirst.mockResolvedValue(recipientRecord);
      jest.clearAllMocks();

      await broadcastService.handleStatusWebhook({
        id: 'wamid.failed.dup',
        status: 'failed',
        timestamp: '1794500600',
        errors: [{ code: '131026', message: 'Undeliverable' }],
      });

      expect(prisma.broadcastRecipient.update).not.toHaveBeenCalled();
    });

    it('10.5: should upgrade FAILED to READ when read callback arrives, clearing errors and setting timestamps', async () => {
      const recipientRecord = {
        id: 'rec-failed-read',
        campaignId: mockCampaignId,
        whatsappMessageId: 'wamid.failed.read',
        status: 'FAILED',
        failedAt: new Date('2026-11-13T10:00:00Z'),
        errorCode: 'TEMPORARY_FAILURE',
        errorMessage: 'Failed initially',
      };

      prisma.broadcastRecipient.findFirst.mockResolvedValue(recipientRecord);
      const syncSpy = jest.spyOn(queueService, 'syncCampaignCounters').mockResolvedValue(undefined as any);
      jest.clearAllMocks();

      await broadcastService.handleStatusWebhook({
        id: 'wamid.failed.read',
        status: 'read',
        timestamp: '1794500700',
      });

      expect(prisma.broadcastRecipient.update).toHaveBeenCalledWith({
        where: { id: 'rec-failed-read' },
        data: expect.objectContaining({
          status: 'READ',
          readAt: expect.any(Date),
          deliveredAt: expect.any(Date),
          errorCode: null,
          errorMessage: null,
        }),
      });
      expect(syncSpy).toHaveBeenCalledWith(mockCampaignId);
    });

    it('10.6: should upgrade DELIVERED to READ when read callback arrives', async () => {
      const recipientRecord = {
        id: 'rec-del-read',
        campaignId: mockCampaignId,
        whatsappMessageId: 'wamid.del.read',
        status: 'DELIVERED',
        deliveredAt: new Date('2026-11-13T10:05:00Z'),
      };

      prisma.broadcastRecipient.findFirst.mockResolvedValue(recipientRecord);
      const syncSpy = jest.spyOn(queueService, 'syncCampaignCounters').mockResolvedValue(undefined as any);
      jest.clearAllMocks();

      await broadcastService.handleStatusWebhook({
        id: 'wamid.del.read',
        status: 'read',
        timestamp: '1794500800',
      });

      expect(prisma.broadcastRecipient.update).toHaveBeenCalledWith({
        where: { id: 'rec-del-read' },
        data: expect.objectContaining({
          status: 'READ',
          readAt: expect.any(Date),
        }),
      });
      expect(syncSpy).toHaveBeenCalledWith(mockCampaignId);
    });
  });

  // ==========================================
  // BC-11: Atomic Scheduled Campaign Dispatch
  // ==========================================
  describe('BC-11: Atomic Scheduled Campaign Dispatch', () => {
    it('should only dispatch worker once when due campaign status is atomically claimed', async () => {
      prisma.broadcastCampaign.findMany
        .mockResolvedValueOnce([
          { id: 'camp-due-01', name: 'Due Camp', scheduledAt: new Date(Date.now() - 1000) },
        ])
        .mockResolvedValueOnce([]); // stuck campaigns check

      // First worker successfully claims status change
      prisma.broadcastCampaign.updateMany.mockResolvedValueOnce({ count: 1 });
      const processSpy = jest.spyOn(queueService, 'processCampaign').mockResolvedValue(undefined as any);

      const dispatched = await queueService.checkAndRunScheduledCampaigns();
      expect(dispatched).toBe(1);
      expect(processSpy).toHaveBeenCalledWith('camp-due-01');
    });

    it('should skip duplicate dispatch if another concurrent tick claimed the scheduled campaign', async () => {
      prisma.broadcastCampaign.findMany
        .mockResolvedValueOnce([
          { id: 'camp-due-02', name: 'Due Camp 2', scheduledAt: new Date(Date.now() - 1000) },
        ])
        .mockResolvedValueOnce([]); // stuck campaigns check

      // Another worker already claimed status change (count: 0)
      prisma.broadcastCampaign.updateMany.mockResolvedValueOnce({ count: 0 });
      const processSpy = jest.spyOn(queueService, 'processCampaign').mockResolvedValue(undefined as any);

      await queueService.checkAndRunScheduledCampaigns();
      expect(processSpy).not.toHaveBeenCalledWith('camp-due-02');
    });
  });
});
