import { Test, TestingModule } from '@nestjs/testing';
import { BroadcastService } from '../services/broadcast.service';
import { BroadcastAudienceService } from '../services/broadcast-audience.service';
import { BroadcastQueueService } from '../services/broadcast-queue.service';
import { PrismaService } from '../../../../database/prisma.service';
import { CampaignCategoryEnum, CreateBroadcastDto } from '../dto/broadcast.dto';
import { BadRequestException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { WhatsAppService } from '../../whatsapp/services/whatsapp.service';

describe('BroadcastService', () => {
  let service: BroadcastService;
  let audienceService: any;
  let queueService: any;
  let prisma: any;

  const mockOrgId = 'org-uuid-1';
  const mockBranchId = 'branch-uuid-1';
  const mockUserId = 'user-uuid-1';

  const mockCampaign = {
    id: 'campaign-uuid-1',
    organizationId: mockOrgId,
    branchId: mockBranchId,
    name: 'Diwali Offer Announcement',
    status: 'DRAFT',
    campaignCategory: 'MARKETING',
    templateId: 'tpl-1',
    templateNameSnapshot: 'diwali_special_2026',
    templateLanguage: 'en',
    templateCategorySnapshot: 'MARKETING',
    totalRecipients: 0,
    queuedCount: 0,
    sentCount: 0,
    deliveredCount: 0,
    readCount: 0,
    failedCount: 0,
    cancelledCount: 0,
    createdById: mockUserId,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    prisma = {
      broadcastCampaign: {
        create: jest.fn().mockResolvedValue(mockCampaign),
        findUnique: jest.fn().mockImplementation(({ where }) => {
          if (where.id === 'campaign-uuid-1') {
            return Promise.resolve(mockCampaign);
          }
          return Promise.resolve(null);
        }),
        findFirst: jest.fn().mockImplementation(({ where }) => {
          if (where.id === 'campaign-uuid-1' && where.organizationId === mockOrgId) {
            return Promise.resolve(mockCampaign);
          }
          return Promise.resolve(null);
        }),
        findMany: jest.fn().mockResolvedValue([mockCampaign]),
        count: jest.fn().mockResolvedValue(1),
        update: jest.fn().mockImplementation(({ where, data }) => {
          return Promise.resolve({ ...mockCampaign, ...data });
        }),
        aggregate: jest.fn().mockResolvedValue({
          _sum: {
            sentCount: 10,
            deliveredCount: 9,
            readCount: 5,
            failedCount: 1,
          },
        }),
      },
      broadcastRecipient: {
        createMany: jest.fn().mockResolvedValue({ count: 2 }),
        deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
        findMany: jest.fn().mockResolvedValue([]),
        findFirst: jest.fn().mockImplementation(({ where }) => {
          if (where.id === 'rec-1' || where.whatsappMessageId === 'wamid.12345') {
            return Promise.resolve({
              id: 'rec-1',
              campaignId: 'campaign-uuid-1',
              organizationId: mockOrgId,
              status: 'SENT',
              whatsappMessageId: 'wamid.12345',
            });
          }
          return Promise.resolve(null);
        }),
        count: jest.fn().mockResolvedValue(0),
        update: jest.fn().mockResolvedValue({}),
        updateMany: jest.fn().mockResolvedValue({ count: 2 }),
      },
      branch: {
        findFirst: jest.fn().mockResolvedValue({
          id: mockBranchId,
          organizationId: mockOrgId,
          name: 'Bangalore Main',
        }),
      },
      whatsappTemplate: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'tpl-1',
          name: 'diwali_special_2026',
          status: 'APPROVED',
          bodyText: 'Hello {{1}}, welcome to V-Tech.',
        }),
      },
    };

    audienceService = {
      resolveAudience: jest.fn().mockResolvedValue({
        totalMatched: 2,
        eligibleRecipients: [
          { contactId: 'lead-1', recipientName: 'Student A', phoneNumber: '919876543210' },
          { contactId: 'lead-2', recipientName: 'Student B', phoneNumber: '919876543211' },
        ],
        excludedRecipients: [],
        duplicatesRemoved: 0,
      }),
    };

    queueService = {
      processCampaign: jest.fn().mockResolvedValue(undefined),
      retryRecipient: jest.fn().mockResolvedValue(true),
      syncCampaignCounters: jest.fn().mockResolvedValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BroadcastService,
        { provide: PrismaService, useValue: prisma },
        {
          provide: WhatsAppService,
          useValue: {
            getStatus: jest.fn(),
            getIntegration: jest.fn().mockResolvedValue({
              id: 'int-1',
              branchId: mockBranchId,
              organizationId: mockOrgId,
              status: 'CONNECTED',
              phoneNumberId: 'phone-id-123',
              accessToken: 'EAAB_token',
              hasAccessToken: true,
            }),
            validateTemplateForSending: jest.fn().mockReturnValue(true),
          },
        },
        { provide: BroadcastAudienceService, useValue: audienceService },
        { provide: BroadcastQueueService, useValue: queueService },
      ],
    }).compile();

    service = module.get<BroadcastService>(BroadcastService);
  });

  describe('createCampaign', () => {
    it('should create a campaign draft with tenant isolation', async () => {
      const dto: CreateBroadcastDto = {
        name: 'Diwali Offer Announcement',
        campaignCategory: CampaignCategoryEnum.MARKETING,
        templateId: 'tpl-1',
        templateNameSnapshot: 'diwali_special_2026',
        templateLanguage: 'en',
      };

      const result = await service.createCampaign(mockOrgId, mockBranchId, mockUserId, dto);

      expect(result).toBeDefined();
      expect(prisma.broadcastCampaign.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            organizationId: mockOrgId,
            branchId: mockBranchId,
            status: 'DRAFT',
            name: dto.name,
          }),
        }),
      );
    });
  });

  describe('authorization', () => {
    it('should throw NotFoundException if user belongs to a different organization', async () => {
      await expect(
        service.getCampaignById('campaign-uuid-1', 'foreign-org-uuid', mockBranchId),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException if campaign belongs to another branch', async () => {
      await expect(
        service.getCampaignById('campaign-uuid-1', mockOrgId, 'different-branch-uuid'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw NotFoundException if campaign does not exist', async () => {
      await expect(
        service.getCampaignById('non-existent-campaign', mockOrgId, mockBranchId),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('launchCampaign', () => {
    it('should transition campaign to QUEUED and trigger queue service', async () => {
      const result = await service.launchCampaign(
        'campaign-uuid-1',
        mockOrgId,
        mockBranchId,
        mockUserId,
      );

      expect(audienceService.resolveAudience).toHaveBeenCalled();
      expect(prisma.broadcastRecipient.deleteMany).toHaveBeenCalled();
      expect(prisma.broadcastRecipient.createMany).toHaveBeenCalled();
      expect(prisma.broadcastCampaign.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'campaign-uuid-1' },
          data: expect.objectContaining({
            status: 'QUEUED',
            totalRecipients: 2,
            queuedCount: 2,
          }),
        }),
      );
    });

    it('should prevent launching an already COMPLETED campaign', async () => {
      prisma.broadcastCampaign.findUnique.mockResolvedValue({
        ...mockCampaign,
        status: 'COMPLETED',
      });

      await expect(
        service.launchCampaign('campaign-uuid-1', mockOrgId, mockBranchId, mockUserId),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('cancelCampaign', () => {
    it('should cancel QUEUED or PROCESSING campaign and mark remaining recipients as CANCELLED', async () => {
      prisma.broadcastCampaign.findUnique.mockResolvedValue({
        ...mockCampaign,
        status: 'PROCESSING',
      });

      const result = await service.cancelCampaign('campaign-uuid-1', mockOrgId, mockBranchId);

      expect(prisma.broadcastCampaign.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'campaign-uuid-1' },
          data: expect.objectContaining({
            status: 'CANCELLED',
          }),
        }),
      );
    });
  });

  describe('duplicateCampaign', () => {
    it('should duplicate an existing campaign into a clean DRAFT with zero counters', async () => {
      const result = await service.duplicateCampaign(
        'campaign-uuid-1',
        mockOrgId,
        mockBranchId,
        mockUserId,
      );

      expect(prisma.broadcastCampaign.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            status: 'DRAFT',
            totalRecipients: 0,
            name: 'Diwali Offer Announcement (Copy)',
          }),
        }),
      );
    });
  });

  describe('retryRecipient', () => {
    it('should retry a failed recipient message', async () => {
      const result = await service.retryRecipient(
        'campaign-uuid-1',
        'rec-1',
        mockOrgId,
        mockBranchId,
      );

      expect(queueService.retryRecipient).toHaveBeenCalledWith('rec-1', mockOrgId);
      expect(result.success).toBe(true);
    });
  });

  describe('handleStatusWebhook', () => {
    it('should update recipient and campaign counters on delivered status', async () => {
      await service.handleStatusWebhook({
        id: 'wamid.12345',
        status: 'delivered',
        timestamp: '1729760000',
      });

      expect(prisma.broadcastRecipient.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'rec-1' },
          data: expect.objectContaining({
            status: 'DELIVERED',
          }),
        }),
      );
      expect(queueService.syncCampaignCounters).toHaveBeenCalledWith('campaign-uuid-1');
    });
  });
});
