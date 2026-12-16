import { Test, TestingModule } from '@nestjs/testing';
import { BroadcastAudienceService } from '../services/broadcast-audience.service';
import { PrismaService } from '../../../../database/prisma.service';

describe('BroadcastAudienceService', () => {
  let service: BroadcastAudienceService;
  let prisma: any;

  const mockOrgId = 'org-uuid-1';
  const mockBranchId = 'branch-uuid-1';

  beforeEach(async () => {
    prisma = {
      lead: {
        findMany: jest.fn(),
      },
      whatsAppOptOut: {
        findMany: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BroadcastAudienceService,
        {
          provide: PrismaService,
          useValue: prisma,
        },
      ],
    }).compile();

    service = module.get<BroadcastAudienceService>(BroadcastAudienceService);
  });

  describe('resolveAudience', () => {
    it('should filter eligible recipients, normalize phone numbers, and exclude invalid phones', async () => {
      const mockLeads = [
        {
          id: 'lead-1',
          firstName: 'Priya',
          lastName: 'Sharma',
          mobile: '9876543210',
          whatsapp: null,
          status: 'NEW',
          course: 'Full Stack Web Dev',
          branchId: mockBranchId,
        },
        {
          id: 'lead-2',
          firstName: 'Rahul',
          lastName: 'Verma',
          mobile: '+91 9812345678',
          whatsapp: null,
          status: 'NEW',
          course: 'Data Science',
          branchId: mockBranchId,
        },
        {
          id: 'lead-3',
          firstName: 'Invalid',
          lastName: 'Lead',
          mobile: '1234', // Too short
          whatsapp: null,
          status: 'NEW',
          course: null,
          branchId: mockBranchId,
        },
      ];

      prisma.lead.findMany.mockResolvedValue(mockLeads);
      prisma.whatsAppOptOut.findMany.mockResolvedValue([]);

      const result = await service.resolveAudience(mockOrgId, mockBranchId, {
        requireConsent: false,
      });

      expect(result.totalMatched).toBe(3);
      expect(result.eligibleRecipients).toHaveLength(2);
      expect(result.excludedRecipients).toHaveLength(1);
      expect(result.excludedRecipients[0].reason).toBe('INVALID_PHONE');
      expect(result.eligibleRecipients[0].phoneNumber).toBe('919876543210');
      expect(result.eligibleRecipients[1].phoneNumber).toBe('919812345678');
    });

    it('should exclude contacts who opted out from WhatsApp messaging', async () => {
      const mockLeads = [
        {
          id: 'lead-1',
          firstName: 'Opted In',
          lastName: 'Lead',
          mobile: '9876543210',
          whatsapp: null,
          status: 'NEW',
          branchId: mockBranchId,
        },
        {
          id: 'lead-2',
          firstName: 'Opted Out',
          lastName: 'Lead',
          mobile: '9123456789',
          whatsapp: null,
          status: 'NEW',
          branchId: mockBranchId,
        },
      ];

      prisma.lead.findMany.mockResolvedValue(mockLeads);
      prisma.whatsAppOptOut.findMany.mockResolvedValue([
        { phoneNumber: '919123456789', organizationId: mockOrgId },
      ]);

      const result = await service.resolveAudience(mockOrgId, mockBranchId, {
        requireConsent: true,
      });

      expect(result.totalMatched).toBe(2);
      expect(result.eligibleRecipients).toHaveLength(1);
      expect(result.excludedRecipients).toHaveLength(1);
      expect(result.excludedRecipients[0].reason).toBe('OPTED_OUT');
      expect(result.eligibleRecipients[0].contactId).toBe('lead-1');
    });

    it('should deduplicate contacts with the same phone number within the audience', async () => {
      const mockLeads = [
        {
          id: 'lead-1',
          firstName: 'Lead',
          lastName: 'Entry A',
          mobile: '9876543210',
          whatsapp: null,
          branchId: mockBranchId,
        },
        {
          id: 'lead-2',
          firstName: 'Lead',
          lastName: 'Entry B',
          mobile: '+91-9876543210',
          whatsapp: null,
          branchId: mockBranchId,
        },
      ];

      prisma.lead.findMany.mockResolvedValue(mockLeads);
      prisma.whatsAppOptOut.findMany.mockResolvedValue([]);

      const result = await service.resolveAudience(mockOrgId, mockBranchId, {
        requireConsent: false,
      });

      expect(result.totalMatched).toBe(2);
      expect(result.eligibleRecipients).toHaveLength(1);
      expect(result.duplicatesRemoved).toBe(1);
      expect(result.excludedRecipients).toHaveLength(1);
      expect(result.excludedRecipients[0].reason).toBe('DUPLICATE_NUMBER');
    });
  });
});
