import { Test, TestingModule } from '@nestjs/testing';
import { WhatsAppService } from '../services/whatsapp.service';
import { PrismaService } from '../../../../database/prisma.service';
import { NotFoundException, BadRequestException } from '@nestjs/common';

describe('WA-06: Contact Management & Lead Association Test Suite', () => {
  let service: WhatsAppService;
  let prisma: any;

  const mockOrgId = 'org-uuid-test-1';
  const mockBranchId = '7f258702-b58d-4e7c-b08f-710c359250aa';

  beforeEach(async () => {
    prisma = {
      branch: {
        findFirst: jest.fn().mockResolvedValue({
          id: mockBranchId,
          branchName: 'Main Campus',
          organizationId: mockOrgId,
        }),
      },
      whatsAppMessage: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'msg-1',
            messageId: 'wamid-1',
            branchId: mockBranchId,
            leadPhone: '919876543210',
            sender: 'LEAD',
            messageText: 'I would like to apply for MCA program',
            timestamp: new Date('2026-11-12T10:00:00Z'),
          },
        ]),
      },
      whatsAppConversationState: {
        findMany: jest.fn().mockResolvedValue([]),
        upsert: jest.fn().mockImplementation(({ create, update }) =>
          Promise.resolve({
            id: 'state-1',
            ...create,
            ...update,
          }),
        ),
      },
      lead: {
        findMany: jest.fn().mockImplementation(({ where }) => {
          if (where.OR) {
            return Promise.resolve([
              {
                id: 'lead-uuid-1',
                leadNumber: 'LEAD-101',
                firstName: 'Vikram',
                lastName: 'Aditya',
                mobile: '919876543210',
                email: 'vikram@example.com',
                interestedCourse: 'MCA',
                status: 'Open',
                assignedCounselor: { id: 'user-counselor-1', firstName: 'Ram', lastName: 'Sharma' },
              },
            ]);
          }
          return Promise.resolve([]);
        }),
        findFirst: jest.fn().mockImplementation(({ where }) => {
          if (where.id === 'lead-uuid-1') {
            return Promise.resolve({
              id: 'lead-uuid-1',
              leadNumber: 'LEAD-101',
              firstName: 'Vikram',
              lastName: 'Aditya',
              mobile: '919876543210',
              assignedUserId: 'user-counselor-1',
            });
          }
          return Promise.resolve(null);
        }),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WhatsAppService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<WhatsAppService>(WhatsAppService);
  });

  describe('1. PostgreSQL Lead Association in getChats', () => {
    it('should query PostgreSQL for leads matching chat phone and enrich contact preview', async () => {
      const chats = await service.getChats(mockBranchId, mockOrgId);
      expect(chats.length).toBe(1);

      const chat = chats[0];
      expect(chat.leadId).toBe('lead-uuid-1');
      expect(chat.leadNumber).toBe('LEAD-101');
      expect(chat.leadName).toBe('Vikram Aditya');
      expect(chat.course).toBe('MCA');
      expect(chat.statusTag).toBe('Open');
      expect(chat.assignedTo).toBe('Ram Sharma');
    });
  });

  describe('2. Lead Search for Chat Association (searchLeads)', () => {
    it('should search leads by query text and return formatted results', async () => {
      const results = await service.searchLeads(mockBranchId, 'Vikram', mockOrgId);
      expect(results.length).toBe(1);
      expect(results[0].leadNumber).toBe('LEAD-101');
      expect(results[0].name).toBe('Vikram Aditya');
      expect(results[0].course).toBe('MCA');
    });

    it('should return empty array if query string is empty', async () => {
      const results = await service.searchLeads(mockBranchId, '   ', mockOrgId);
      expect(results).toEqual([]);
      expect(prisma.lead.findMany).not.toHaveBeenCalled();
    });
  });

  describe('3. Linking Chat Phone to CRM Lead (linkChatToLead)', () => {
    it('should link chat phone to specified lead and update conversation state', async () => {
      const linkResult = await service.linkChatToLead(mockBranchId, '919876543210', 'lead-uuid-1', mockOrgId);
      expect(linkResult.success).toBe(true);
      expect(linkResult.lead.id).toBe('lead-uuid-1');

      expect(prisma.whatsAppConversationState.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            uniq_whatsapp_conv_state_org_phone: {
              organizationId: mockOrgId,
              phone: '9876543210',
            },
          },
          create: expect.objectContaining({
            assignedUserId: 'user-counselor-1',
          }),
        }),
      );
    });

    it('should throw NotFoundException if lead does not exist in organization', async () => {
      await expect(
        service.linkChatToLead(mockBranchId, '919876543210', 'nonexistent-lead-id', mockOrgId),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException if phone number is invalid', async () => {
      await expect(
        service.linkChatToLead(mockBranchId, 'abc', 'lead-uuid-1', mockOrgId),
      ).rejects.toThrow(BadRequestException);
    });
  });
});

