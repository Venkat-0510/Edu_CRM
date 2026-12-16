import { Test, TestingModule } from '@nestjs/testing';
import { WhatsAppService } from '../services/whatsapp.service';
import { PrismaService } from '../../../../database/prisma.service';
import { encryptSecret } from '../../../../common/utils/crypto.util';
import * as crypto from 'crypto';

describe('WA-03: Webhook Hardening & Inbound Media Processing Test Suite', () => {
  let service: WhatsAppService;
  let prisma: any;
  let fetchMock: jest.SpyInstance;

  const mockOrgId = 'org-uuid-test-1';
  const mockBranchId = '7f258702-b58d-4e7c-b08f-710c359250aa';
  const mockPhoneNumberId = '987654321012345';
  const mockAppSecret = 'meta_test_app_secret_xyz123';
  const mockAccessToken = 'EAAB_test_token_media_sync';

  beforeEach(async () => {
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
        findFirst: jest.fn().mockResolvedValue(null),
        count: jest.fn().mockResolvedValue(10),
        create: jest.fn().mockImplementation(({ data }) =>
          Promise.resolve({
            id: 'lead-auto-1',
            ...data,
          }),
        ),
      },
      leadOccurrence: {
        create: jest.fn().mockResolvedValue({ id: 'occ-1' }),
      },
      user: {
        findFirst: jest.fn().mockResolvedValue({ id: 'user-branch-owner-1' }),
      },
      broadcastRecipient: {
        findFirst: jest.fn().mockResolvedValue(null),
        update: jest.fn().mockResolvedValue({}),
        groupBy: jest.fn().mockResolvedValue([]),
      },
      broadcastCampaign: {
        update: jest.fn().mockResolvedValue({}),
      },
      whatsAppMessage: {
        findFirst: jest.fn().mockResolvedValue(null),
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
        findMany: jest.fn().mockResolvedValue([]),
        deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WhatsAppService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<WhatsAppService>(WhatsAppService);

    // Mock fetch for Meta Media API
    fetchMock = jest.spyOn(global, 'fetch').mockImplementation((url: any) => {
      const urlStr = String(url);
      if (urlStr.includes('/media-meta-id-123')) {
        // Step A: metadata lookup
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            url: 'https://lookaside.fbsbx.com/whatsapp_business/attachments/binary-stream-url',
            mime_type: 'image/jpeg',
            file_size: 45000,
            id: 'media-meta-id-123',
          }),
        } as any);
      }
      if (urlStr.includes('lookaside.fbsbx.com')) {
        // Step B: binary stream download
        return Promise.resolve({
          ok: true,
          status: 200,
          arrayBuffer: async () => Buffer.from('fake-jpeg-binary-image-data-2026'),
        } as any);
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => ({ id: 'wamid.HBgL...' }),
      } as any);
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('1. Inbound Media Downloading & Persistence', () => {
    it('should download inbound image from Meta Media API and persist mediaUrl, mediaType, and deliveryStatus in PostgreSQL', async () => {
      const payload = {
        object: 'whatsapp_business_account',
        entry: [
          {
            changes: [
              {
                value: {
                  messaging_product: 'whatsapp',
                  metadata: {
                    display_phone_number: '15551234567',
                    phone_number_id: mockPhoneNumberId,
                  },
                  contacts: [
                    {
                      profile: { name: 'Kavya Sharma' },
                      wa_id: '919876543210',
                    },
                  ],
                  messages: [
                    {
                      from: '919876543210',
                      id: 'wamid.inbound.media.001',
                      timestamp: '1731435800',
                      type: 'image',
                      image: {
                        caption: 'High school marksheet photo',
                        mime_type: 'image/jpeg',
                        sha256: 'sha256xyz...',
                        id: 'media-meta-id-123',
                      },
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

      const result = await service.handleWebhookPayload(payload, rawBody, validHeader);
      expect(result.success).toBe(true);
      expect(result.processed).toBe(1);

      // Verify whatsAppMessage creation with media fields
      expect(prisma.whatsAppMessage.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            branchId: mockBranchId,
            leadPhone: '919876543210',
            sender: 'LEAD',
            messageText: 'High school marksheet photo',
            messageId: 'wamid.inbound.media.001',
            mediaType: 'IMAGE',
            mediaMimeType: 'image/jpeg',
            metaMediaId: 'media-meta-id-123',
            deliveryStatus: 'DELIVERED',
          }),
        }),
      );

      const createdCall = prisma.whatsAppMessage.create.mock.calls[0][0];
      expect(createdCall.data.mediaUrl).toBeDefined();
      expect(createdCall.data.mediaUrl).toContain('/uploads/whatsapp/inbound-');
      expect(createdCall.data.mediaUrl).toContain('.jpg');
    });

    it('should gracefully handle media download failure without crashing webhook processing', async () => {
      fetchMock.mockImplementationOnce(() =>
        Promise.resolve({
          ok: false,
          status: 404,
          json: async () => ({ error: { message: 'Media not found' } }),
        } as any),
      );

      const payload = {
        object: 'whatsapp_business_account',
        entry: [
          {
            changes: [
              {
                value: {
                  messaging_product: 'whatsapp',
                  metadata: { phone_number_id: mockPhoneNumberId },
                  messages: [
                    {
                      from: '919876543210',
                      id: 'wamid.inbound.media.fail',
                      timestamp: '1731435800',
                      type: 'document',
                      document: {
                        caption: 'Syllabus.pdf',
                        filename: 'Syllabus.pdf',
                        mime_type: 'application/pdf',
                        id: 'nonexistent-media-id',
                      },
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

      const result = await service.handleWebhookPayload(payload, rawBody, validHeader);
      expect(result.success).toBe(true);
      expect(result.processed).toBe(1);

      expect(prisma.whatsAppMessage.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            messageId: 'wamid.inbound.media.fail',
            mediaType: 'DOCUMENT',
            metaMediaId: 'nonexistent-media-id',
          }),
        }),
      );
    });
  });

  describe('2. Webhook Status Receipts & Message Deduplication', () => {
    it('should update 1:1 message deliveryStatus and timestamps upon receiving Meta status callbacks', async () => {
      prisma.whatsAppMessage.findFirst.mockResolvedValueOnce({
        id: 'msg-agent-uuid-1',
        messageId: 'wamid.sent.001',
        deliveryStatus: 'SENT',
      });

      const payload = {
        object: 'whatsapp_business_account',
        entry: [
          {
            changes: [
              {
                value: {
                  statuses: [
                    {
                      id: 'wamid.sent.001',
                      status: 'delivered',
                      timestamp: '1731435900',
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

      const result = await service.handleWebhookPayload(payload, rawBody, validHeader);
      expect(result.success).toBe(true);

      expect(prisma.whatsAppMessage.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'msg-agent-uuid-1' },
          data: expect.objectContaining({
            deliveryStatus: 'DELIVERED',
            deliveredAt: new Date(1731435900 * 1000),
          }),
        }),
      );
    });

    it('should skip duplicate inbound messages when messageId already exists', async () => {
      prisma.whatsAppMessage.findFirst.mockResolvedValueOnce({
        id: 'msg-already-persisted-1',
        messageId: 'wamid.duplicate.001',
      });

      const payload = {
        object: 'whatsapp_business_account',
        entry: [
          {
            changes: [
              {
                value: {
                  metadata: { phone_number_id: mockPhoneNumberId },
                  messages: [
                    {
                      from: '919876543210',
                      id: 'wamid.duplicate.001',
                      timestamp: '1731435800',
                      text: { body: 'Duplicate ping' },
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

      const result = await service.handleWebhookPayload(payload, rawBody, validHeader);
      expect(result.success).toBe(true);
      expect(result.processed).toBe(0);
      expect(prisma.whatsAppMessage.create).not.toHaveBeenCalled();
    });
  });

  describe('3. Chat History Media Formatting (getChatHistory)', () => {
    it('should format stored media columns and delivery statuses into frontend ChatMessage structure', async () => {
      prisma.whatsAppMessage.findMany.mockResolvedValueOnce([
        {
          id: 'msg-1',
          messageId: 'wamid-1',
          branchId: mockBranchId,
          leadPhone: '919876543210',
          sender: 'LEAD',
          messageText: 'Check my marksheet',
          mediaType: 'IMAGE',
          mediaUrl: 'http://localhost:3001/uploads/whatsapp/inbound-1731435800.jpg',
          mediaFilename: 'marksheet.jpg',
          deliveryStatus: 'DELIVERED',
          timestamp: new Date('2026-11-12T10:00:00Z'),
        },
        {
          id: 'msg-2',
          messageId: 'wamid-2',
          branchId: mockBranchId,
          leadPhone: '919876543210',
          sender: 'AGENT',
          messageText: '{"senderName":"Arun Kumar","text":"Received!","buttons":[]}',
          mediaType: null,
          mediaUrl: null,
          deliveryStatus: 'READ',
          timestamp: new Date('2026-11-12T10:05:00Z'),
        },
      ]);

      const history = await service.getChatHistory(mockBranchId, '9876543210');
      expect(history.length).toBe(2);

      // Lead inbound image
      expect(history[0].sender).toBe('LEAD');
      expect(history[0].media).toEqual({
        type: 'IMAGE',
        url: 'http://localhost:3001/uploads/whatsapp/inbound-1731435800.jpg',
        filename: 'marksheet.jpg',
      });

      // Agent reply with status 'read' and senderName 'Arun Kumar'
      expect(history[1].sender).toBe('AGENT');
      expect(history[1].senderName).toBe('Arun Kumar');
      expect(history[1].text).toBe('Received!');
      expect(history[1].status).toBe('read');
    });
  });
});
