import { Test, TestingModule } from '@nestjs/testing';
import { WhatsAppService } from '../services/whatsapp.service';
import { PrismaService } from '../../../../database/prisma.service';
import { BadRequestException } from '@nestjs/common';
import { encryptSecret } from '../../../../common/utils/crypto.util';
import * as crypto from 'crypto';

describe('WA-07: WhatsApp Opt-Out & Compliance (DNC) Test Suite', () => {
  let service: WhatsAppService;
  let prisma: any;
  let fetchMock: jest.SpyInstance;

  const mockOrgId = 'org-uuid-test-1';
  const mockBranchId = '7f258702-b58d-4e7c-b08f-710c359250aa';
  const mockPhoneNumberId = '987654321012345';
  const mockAppSecret = 'meta_test_app_secret_xyz123';
  const mockAccessToken = 'EAAB_test_token_optout_sync';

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
      whatsAppOptOut: {
        findFirst: jest.fn().mockImplementation(({ where }) => {
          const endsWithVal = where?.phoneNumber?.endsWith || (typeof where?.phoneNumber === 'string' ? where.phoneNumber : null);
          if (endsWithVal && '9876543210'.endsWith(endsWithVal)) {
            return Promise.resolve({
              id: 'opt-out-1',
              organizationId: mockOrgId,
              phoneNumber: '9876543210',
              reason: 'USER_STOP',
            });
          }
          return Promise.resolve(null);
        }),
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'opt-out-1',
            organizationId: mockOrgId,
            phoneNumber: '9876543210',
            reason: 'USER_STOP',
            optedOutAt: new Date('2026-11-12T10:00:00Z'),
          },
        ]),
        upsert: jest.fn().mockImplementation(({ create, update }) =>
          Promise.resolve({
            id: 'opt-out-created',
            ...create,
            ...update,
          }),
        ),
        deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      whatsAppMessage: {
        create: jest.fn().mockResolvedValue({ id: 'msg-1' }),
        findFirst: jest.fn().mockResolvedValue(null),
      },
      user: {
        findFirst: jest.fn().mockResolvedValue({ id: 'user-system-1' }),
      },
      lead: {
        findFirst: jest.fn().mockResolvedValue(null),
        count: jest.fn().mockResolvedValue(5),
        create: jest.fn().mockResolvedValue({ id: 'lead-auto-1', leadNumber: 'LEAD-WA-1006' }),
      },
      leadOccurrence: {
        create: jest.fn().mockResolvedValue({ id: 'occ-auto-1' }),
      },
      whatsAppConversationState: {
        upsert: jest.fn().mockResolvedValue({}),
        findFirst: jest.fn().mockResolvedValue(null),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WhatsAppService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<WhatsAppService>(WhatsAppService);

    fetchMock = jest.spyOn(global, 'fetch').mockImplementation((_url: any) => {
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => ({ messages: [{ id: 'wamid.123' }] }),
      } as any);
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('1. Opt-Out Status Checking (isOptedOut)', () => {
    it('should return true for an opted-out phone number', async () => {
      const isBlocked = await service.isOptedOut('919876543210', mockOrgId);
      expect(isBlocked).toBe(true);
      expect(prisma.whatsAppOptOut.findFirst).toHaveBeenCalled();
    });

    it('should return false for an active non-opted-out phone number', async () => {
      const isBlocked = await service.isOptedOut('911122334455', mockOrgId);
      expect(isBlocked).toBe(false);
    });
  });

  describe('2. DNC Send Enforcement (sendMessage & sendTemplateMessage)', () => {
    it('should block 1:1 message sending to opted-out numbers with BadRequestException', async () => {
      await expect(
        service.sendMessage(mockBranchId, '919876543210', 'Special Discount Offer!'),
      ).rejects.toThrow(BadRequestException);

      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('should block template message sending to opted-out numbers with BadRequestException', async () => {
      await expect(
        service.sendTemplateMessage(mockBranchId, '919876543210', 'fee_reminder', {}, undefined, mockOrgId),
      ).rejects.toThrow(BadRequestException);

      expect(fetchMock).not.toHaveBeenCalled();
    });
  });

  describe('3. Inbound STOP and START Keyword Processing', () => {
    it('should register opt-out on inbound STOP keyword and send confirmation', async () => {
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
                      id: 'wamid.stop.001',
                      timestamp: '1731436500',
                      text: { body: 'STOP' },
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

      expect(prisma.whatsAppOptOut.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            organizationId_phoneNumber: {
              organizationId: mockOrgId,
              phoneNumber: '9876543210',
            },
          },
          create: expect.objectContaining({
            phoneNumber: '9876543210',
            reason: 'KEYWORD_STOP',
          }),
        }),
      );
    });

    it('should remove opt-out on inbound START keyword', async () => {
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
                      id: 'wamid.start.001',
                      timestamp: '1731436600',
                      text: { body: 'START' },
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

      expect(prisma.whatsAppOptOut.deleteMany).toHaveBeenCalledWith({
        where: {
          organizationId: mockOrgId,
          phoneNumber: '9876543210',
        },
      });
    });
  });

  describe('4. Opt-Out Management APIs', () => {
    it('should add number to opt-out list via addOptOut', async () => {
      const res = await service.addOptOut(mockOrgId, '919876543210', 'Requested via phone call');
      expect(res.phoneNumber).toBe('9876543210');
      expect(prisma.whatsAppOptOut.upsert).toHaveBeenCalled();
    });

    it('should remove number from opt-out list via removeOptOut', async () => {
      const res = await service.removeOptOut(mockOrgId, '919876543210');
      expect(res.success).toBe(true);
      expect(prisma.whatsAppOptOut.deleteMany).toHaveBeenCalled();
    });

    it('should return opt-outs list via getOptOuts', async () => {
      const list = await service.getOptOuts(mockOrgId);
      expect(list.length).toBe(1);
      expect(list[0].phoneNumber).toBe('9876543210');
    });
  });
});
