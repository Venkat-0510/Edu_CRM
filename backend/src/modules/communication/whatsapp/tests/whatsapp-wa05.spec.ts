import { Test, TestingModule } from '@nestjs/testing';
import { WhatsAppService } from '../services/whatsapp.service';
import { PrismaService } from '../../../../database/prisma.service';
import { NotificationGateway } from '../../../../websocket/notification.gateway';
import { encryptSecret } from '../../../../common/utils/crypto.util';
import * as crypto from 'crypto';

describe('WA-05: Real-Time Messaging & WebSockets Test Suite', () => {
  let service: WhatsAppService;
  let prisma: any;
  let gateway: Partial<NotificationGateway>;
  let fetchMock: jest.SpyInstance;

  const mockOrgId = 'org-uuid-test-1';
  const mockBranchId = '7f258702-b58d-4e7c-b08f-710c359250aa';
  const mockPhoneNumberId = '987654321012345';
  const mockAppSecret = 'meta_test_app_secret_xyz123';
  const mockAccessToken = 'EAAB_test_token_socket_sync';

  beforeEach(async () => {
    gateway = {
      sendToBranch: jest.fn(),
      sendToOrg: jest.fn(),
      sendToUser: jest.fn(),
      broadcast: jest.fn(),
    };

    prisma = {
      branchIntegration: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'int-1',
          branchId: mockBranchId,
          organizationId: mockOrgId,
          provider: 'whatsapp',
          accessToken: encryptSecret(mockAccessToken),
          appSecret: encryptSecret(mockAppSecret),
          phoneNumberId: mockPhoneNumberId,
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
      lead: {
        findFirst: jest.fn().mockResolvedValue({ id: 'lead-existing-1', mobile: '919876543210' }),
      },
      whatsAppMessage: {
        findFirst: jest.fn().mockImplementation(({ where }) => {
          if (where.messageId === 'wamid.existing.status.001') {
            return Promise.resolve({
              id: 'msg-agent-db-1',
              messageId: 'wamid.existing.status.001',
              branchId: mockBranchId,
              deliveryStatus: 'SENT',
            });
          }
          return Promise.resolve(null);
        }),
        create: jest.fn().mockImplementation(({ data }) =>
          Promise.resolve({
            id: 'msg-created-db-1',
            ...data,
          }),
        ),
        update: jest.fn().mockImplementation(({ where, data }) =>
          Promise.resolve({
            id: where.id,
            ...data,
          }),
        ),
      },
      whatsAppConversationState: {
        upsert: jest.fn().mockResolvedValue({ id: 'state-1' }),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WhatsAppService,
        { provide: PrismaService, useValue: prisma },
        { provide: NotificationGateway, useValue: gateway },
      ],
    }).compile();

    service = module.get<WhatsAppService>(WhatsAppService);

    fetchMock = jest.spyOn(global, 'fetch').mockImplementation((_url: any) => {
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => ({
          messages: [{ id: 'wamid.sent.socket.101' }],
        }),
      } as any);
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('1. Outbound Message Socket Emission (sendMessage)', () => {
    it('should emit whatsapp:message:new to branch and organization rooms on outbound message send', async () => {
      const result = await service.sendMessage(
        mockBranchId,
        '919876543210',
        'Hello from counselor',
        undefined,
        undefined,
        'Counselor Ram',
      );

      expect(result.success).toBe(true);
      expect(gateway.sendToBranch).toHaveBeenCalledWith(
        mockBranchId,
        'whatsapp:message:new',
        expect.objectContaining({
          branchId: mockBranchId,
          phone: '919876543210',
          message: expect.objectContaining({
            text: 'Hello from counselor',
            sender: 'user',
            senderName: 'Counselor Ram',
            status: 'sent',
          }),
        }),
      );
      expect(gateway.sendToOrg).toHaveBeenCalledWith(
        mockOrgId,
        'whatsapp:message:new',
        expect.any(Object),
      );
    });
  });

  describe('2. Inbound Message Socket Emission (handleWebhookPayload)', () => {
    it('should emit whatsapp:message:new to branch room on inbound customer message', async () => {
      const payload = {
        object: 'whatsapp_business_account',
        entry: [
          {
            changes: [
              {
                value: {
                  messaging_product: 'whatsapp',
                  metadata: { phone_number_id: mockPhoneNumberId },
                  contacts: [{ profile: { name: 'Pooja Hegde' }, wa_id: '919876543210' }],
                  messages: [
                    {
                      from: '919876543210',
                      id: 'wamid.inbound.socket.202',
                      timestamp: '1731436000',
                      text: { body: 'When does the BCA batch start?' },
                    },
                  ],
                },
              },
            ],
          },
        ],
      };

      const rawBody = Buffer.from(JSON.stringify(payload), 'utf8');
      const validHmac = crypto.createHmac('sha256', mockAppSecret).update(rawBody).digest('hex');
      const validHeader = `sha256=${validHmac}`;

      const res = await service.handleWebhookPayload(payload, rawBody, validHeader);
      expect(res.success).toBe(true);

      expect(gateway.sendToBranch).toHaveBeenCalledWith(
        mockBranchId,
        'whatsapp:message:new',
        expect.objectContaining({
          branchId: mockBranchId,
          phone: '919876543210',
          message: expect.objectContaining({
            text: 'When does the BCA batch start?',
            sender: 'contact',
            senderName: 'Pooja Hegde',
            status: 'delivered',
          }),
        }),
      );
    });
  });

  describe('3. Message Status Update Emission', () => {
    it('should emit whatsapp:message:status to branch room when message receipt is received', async () => {
      const payload = {
        object: 'whatsapp_business_account',
        entry: [
          {
            changes: [
              {
                value: {
                  statuses: [
                    {
                      id: 'wamid.existing.status.001',
                      status: 'read',
                      timestamp: '1731436100',
                      recipient_id: '919876543210',
                    },
                  ],
                },
              },
            ],
          },
        ],
      };

      const rawBody = Buffer.from(JSON.stringify(payload), 'utf8');
      const validHmac = crypto.createHmac('sha256', mockAppSecret).update(rawBody).digest('hex');
      const validHeader = `sha256=${validHmac}`;

      const res = await service.handleWebhookPayload(payload, rawBody, validHeader);
      expect(res.success).toBe(true);

      expect(gateway.sendToBranch).toHaveBeenCalledWith(
        mockBranchId,
        'whatsapp:message:status',
        expect.objectContaining({
          branchId: mockBranchId,
          messageId: 'wamid.existing.status.001',
          status: 'read',
          deliveryStatus: 'READ',
        }),
      );
    });
  });

  describe('4. Chat Read Event Emission (markChatAsRead)', () => {
    it('should emit whatsapp:chat:read to branch and organization rooms', async () => {
      const res = await service.markChatAsRead(mockBranchId, '919876543210', mockOrgId);
      expect(res.success).toBe(true);

      expect(gateway.sendToBranch).toHaveBeenCalledWith(
        mockBranchId,
        'whatsapp:chat:read',
        expect.objectContaining({
          branchId: mockBranchId,
          phone: '9876543210',
        }),
      );
      expect(gateway.sendToOrg).toHaveBeenCalledWith(
        mockOrgId,
        'whatsapp:chat:read',
        expect.objectContaining({
          organizationId: mockOrgId,
          phone: '9876543210',
        }),
      );
    });
  });
});

