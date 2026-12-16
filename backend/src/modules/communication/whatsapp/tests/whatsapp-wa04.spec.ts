import { Test, TestingModule } from '@nestjs/testing';
import { WhatsAppService } from '../services/whatsapp.service';
import { PrismaService } from '../../../../database/prisma.service';

describe('WA-04: Chat Persistence, Status Receipts & Read State Test Suite', () => {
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
      whatsAppConversationState: {
        findMany: jest.fn().mockResolvedValue([
          {
            organizationId: mockOrgId,
            branchId: mockBranchId,
            phone: '9876543210',
            lastReadAt: new Date('2026-11-12T10:00:00Z'),
            isPinned: true,
            isArchived: false,
            unreadCount: 0,
          },
        ]),
        upsert: jest.fn().mockImplementation(({ create, update }) =>
          Promise.resolve({
            id: 'conv-state-1',
            ...create,
            ...update,
          }),
        ),
      },
      whatsAppMessage: {
        findMany: jest.fn().mockImplementation(({ where }) => {
          if (where.leadPhone?.endsWith) {
            return Promise.resolve([
              {
                id: 'msg-1',
                messageId: 'wamid-sent-only',
                branchId: mockBranchId,
                leadPhone: '919876543210',
                sender: 'AGENT',
                messageText: 'Hello student',
                deliveryStatus: 'SENT',
                timestamp: new Date(Date.now() - 30000), // 30 seconds ago
              },
              {
                id: 'msg-2',
                messageId: 'wamid-delivered',
                branchId: mockBranchId,
                leadPhone: '919876543210',
                sender: 'AGENT',
                messageText: 'Follow up',
                deliveryStatus: 'DELIVERED',
                timestamp: new Date(Date.now() - 10000),
              },
            ]);
          }
          // For getChats
          return Promise.resolve([
            {
              id: 'msg-lead-new',
              messageId: 'wamid-inbound-1',
              branchId: mockBranchId,
              leadPhone: '919876543210',
              sender: 'LEAD',
              messageText: 'I need details',
              timestamp: new Date('2026-11-12T10:15:00Z'), // After lastReadAt (10:00:00Z)
            },
            {
              id: 'msg-lead-old',
              messageId: 'wamid-inbound-0',
              branchId: mockBranchId,
              leadPhone: '919876543210',
              sender: 'LEAD',
              messageText: 'Earlier inquiry',
              timestamp: new Date('2026-11-12T09:30:00Z'), // Before lastReadAt
            },
          ]);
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

  describe('1. Read State Persistence in PostgreSQL (markChatAsRead)', () => {
    it('should upsert conversation state with organizationId and normalized phone', async () => {
      const result = await service.markChatAsRead(mockBranchId, '+91 98765 43210', mockOrgId);
      expect(result.success).toBe(true);

      expect(prisma.whatsAppConversationState.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            uniq_whatsapp_conv_state_org_phone: {
              organizationId: mockOrgId,
              phone: '9876543210',
            },
          },
          create: expect.objectContaining({
            organizationId: mockOrgId,
            phone: '9876543210',
            unreadCount: 0,
          }),
          update: expect.objectContaining({
            unreadCount: 0,
          }),
        }),
      );
    });
  });

  describe('2. Accurate Unread Calculation & Conversation State in getChats', () => {
    it('should calculate unread messages after lastReadAt from PostgreSQL and return pinned status', async () => {
      const chats = await service.getChats(mockBranchId, mockOrgId);
      expect(chats.length).toBe(1);
      const chat = chats[0];

      // Only msg-lead-new is after 10:00:00Z, so unreadCount must be 1
      expect(chat.unreadCount).toBe(1);
      expect(chat.isPinned).toBe(true);
      expect(chat.isArchived).toBe(false);
    });
  });

  describe('3. True Status Receipts Without Fake 15s Timer', () => {
    it('should preserve SENT status even after 30 seconds instead of fake delivered fallback', async () => {
      const history = await service.getChatHistory(mockBranchId, '9876543210');
      expect(history.length).toBe(2);

      // 30 seconds old, but deliveryStatus is SENT -> must be 'sent', NOT 'delivered'
      expect(history[0].status).toBe('sent');

      // deliveryStatus is DELIVERED -> must be 'delivered'
      expect(history[1].status).toBe('delivered');
    });
  });
});

