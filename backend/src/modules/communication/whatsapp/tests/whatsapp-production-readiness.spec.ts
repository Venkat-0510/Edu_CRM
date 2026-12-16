import { Test, TestingModule } from '@nestjs/testing';
import { WhatsAppService } from '../services/whatsapp.service';
import { WhatsAppController } from '../controllers/whatsapp.controller';
import { BroadcastService } from '../../broadcast/services/broadcast.service';
import { BroadcastQueueService } from '../../broadcast/services/broadcast-queue.service';
import { BroadcastAudienceService } from '../../broadcast/services/broadcast-audience.service';
import { PrismaService } from '../../../../database/prisma.service';
import { NotificationGateway } from '../../../../websocket/notification.gateway';
import { UnauthorizedException, ForbiddenException, BadRequestException, NotFoundException } from '@nestjs/common';
import {
  encryptSecret,
  decryptSecret,
  isEncryptedSecret,
  maskSecret,
  verifyMetaWebhookSignature,
} from '../../../../common/utils/crypto.util';
import * as crypto from 'crypto';

describe('FINAL PRODUCTION READINESS AUDIT: WhatsApp & Broadcast Module', () => {
  let whatsAppService: WhatsAppService;
  let broadcastService: BroadcastService;
  let queueService: BroadcastQueueService;
  let prisma: any;
  let gateway: any;

  const testEncryptionKey = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
  const testAppSecret = 'meta_audit_app_secret_999';
  const testVerifyToken = 'audit_webhook_verify_token_xyz';
  const testAccessToken = 'EAAB_test_access_token_for_audit';
  const testPhoneNumberId = '109876543210987';

  const orgAId = '11111111-1111-1111-1111-111111111111';
  const branchAId = 'aaaa1111-aaaa-1111-aaaa-111111111111';

  const orgBId = '22222222-2222-2222-2222-222222222222';
  const branchBId = 'bbbb2222-bbbb-2222-bbbb-222222222222';

  beforeAll(() => {
    process.env.WHATSAPP_ENCRYPTION_KEY = testEncryptionKey;
    process.env.WHATSAPP_ENFORCE_WEBHOOK_SIGNATURE = 'true';
  });

  beforeEach(async () => {
    prisma = {
      branchIntegration: {
        findFirst: jest.fn().mockImplementation(({ where }) => {
          if (where.organizationId === orgAId || where.branchId === branchAId || where.phoneNumberId === testPhoneNumberId || where.provider === 'whatsapp') {
            return Promise.resolve({
              id: 'int-org-a',
              organizationId: orgAId,
              branchId: branchAId,
              provider: 'whatsapp',
              accessToken: encryptSecret(testAccessToken),
              verifyToken: encryptSecret(testVerifyToken),
              appSecret: encryptSecret(testAppSecret),
              phoneNumberId: testPhoneNumberId,
              status: 'CONNECTED',
              graphApiVersion: 'v21.0',
            });
          }
          if (where.organizationId === orgBId || where.branchId === branchBId) {
            return Promise.resolve({
              id: 'int-org-b',
              organizationId: orgBId,
              branchId: branchBId,
              provider: 'whatsapp',
              accessToken: encryptSecret('EAAB_org_b_token'),
              verifyToken: encryptSecret('verify_token_org_b'),
              appSecret: encryptSecret('secret_org_b'),
              phoneNumberId: '222222222222222',
              status: 'CONNECTED',
              graphApiVersion: 'v21.0',
            });
          }
          return Promise.resolve(null);
        }),
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'int-org-a',
            branchId: branchAId,
            verifyToken: encryptSecret(testVerifyToken),
          },
        ]),
      },
      branch: {
        findFirst: jest.fn().mockImplementation(({ where }) => {
          if (where.id === branchAId && where.organizationId === orgAId) {
            return Promise.resolve({ id: branchAId, branchName: 'Branch A', organizationId: orgAId });
          }
          if (where.id === branchBId && where.organizationId === orgBId) {
            return Promise.resolve({ id: branchBId, branchName: 'Branch B', organizationId: orgBId });
          }
          return Promise.resolve(null);
        }),
      },
      broadcastCampaign: {
        findUnique: jest.fn().mockImplementation(({ where }) => {
          if (where.id === 'camp-org-a') {
            return Promise.resolve({
              id: 'camp-org-a',
              organizationId: orgAId,
              branchId: branchAId,
              name: 'Org A Broadcast',
              status: 'QUEUED',
              templateId: 'welcome_orientation',
              templateNameSnapshot: 'welcome_orientation',
              templateLanguage: 'en',
              branch: { branchName: 'Branch A' },
            });
          }
          if (where.id === 'camp-org-b') {
            return Promise.resolve({
              id: 'camp-org-b',
              organizationId: orgBId,
              branchId: branchBId,
              name: 'Org B Broadcast',
              status: 'DRAFT',
              templateId: 'tpl-b',
              templateNameSnapshot: 'tpl-b',
            });
          }
          return Promise.resolve(null);
        }),
        findMany: jest.fn().mockResolvedValue([]),
        update: jest.fn().mockImplementation(({ where, data }) => Promise.resolve({ id: where.id, ...data })),
      },
      broadcastRecipient: {
        findMany: jest.fn().mockResolvedValue([]),
        count: jest.fn().mockResolvedValue(0),
        update: jest.fn().mockImplementation(({ where, data }) => Promise.resolve({ id: where.id, ...data })),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        groupBy: jest.fn().mockResolvedValue([{ status: 'SENT', _count: { id: 1 } }]),
      },
      whatsAppMessage: {
        findFirst: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockResolvedValue({ id: 'msg-audit-1' }),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      whatsAppOptOut: {
        findFirst: jest.fn().mockResolvedValue(null),
      },
      user: {
        findFirst: jest.fn().mockResolvedValue({ id: 'user-system' }),
      },
    };

    gateway = {
      sendToUser: jest.fn(),
      sendToBranch: jest.fn(),
      sendToOrg: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WhatsAppService,
        BroadcastService,
        BroadcastQueueService,
        {
          provide: BroadcastAudienceService,
          useValue: { resolveAudience: jest.fn().mockResolvedValue({ eligibleRecipients: [] }) },
        },
        { provide: PrismaService, useValue: prisma },
        { provide: NotificationGateway, useValue: gateway },
      ],
    }).compile();

    whatsAppService = module.get<WhatsAppService>(WhatsAppService);
    broadcastService = module.get<BroadcastService>(BroadcastService);
    queueService = module.get<BroadcastQueueService>(BroadcastQueueService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  // ==============================================================
  // 1. WEBHOOK SECURITY AUDIT
  // ==============================================================
  describe('1. Webhook Security Verification', () => {
    it('should verify webhook challenge when token matches configured branch verifyToken', async () => {
      const isVerified = await whatsAppService.verifyWebhook(testVerifyToken);
      expect(isVerified).toBe(true);
    });

    it('should reject challenge when verify token does not match', async () => {
      const isVerified = await whatsAppService.verifyWebhook('wrong_token');
      expect(isVerified).toBe(false);
    });

    it('should reject webhook payload with 401 when signature header is missing in production fail-closed mode', async () => {
      const payload = { object: 'whatsapp_business_account', entry: [] };
      const rawBody = Buffer.from(JSON.stringify(payload), 'utf8');

      await expect(whatsAppService.handleWebhookPayload(payload, rawBody, undefined)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should reject webhook payload with 401 when HMAC signature is invalid', async () => {
      const payload = { object: 'whatsapp_business_account', entry: [] };
      const rawBody = Buffer.from(JSON.stringify(payload), 'utf8');
      const badSignature = 'sha256=1111111111111111111111111111111111111111111111111111111111111111';

      await expect(whatsAppService.handleWebhookPayload(payload, rawBody, badSignature)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should accept webhook payload when HMAC-SHA256 signature is valid', async () => {
      const payload = {
        object: 'whatsapp_business_account',
        entry: [
          {
            id: 'WABA_123',
            changes: [
              {
                field: 'messages',
                value: {
                  messaging_product: 'whatsapp',
                  metadata: {
                    display_phone_number: '1234567890',
                    phone_number_id: testPhoneNumberId,
                  },
                },
              },
            ],
          },
        ],
      };
      const rawBody = Buffer.from(JSON.stringify(payload), 'utf8');
      const hmac = crypto.createHmac('sha256', testAppSecret).update(rawBody).digest('hex');
      const validSignature = `sha256=${hmac}`;

      const res = await whatsAppService.handleWebhookPayload(payload, rawBody, validSignature);
      expect(res.success).toBe(true);
    });
  });

  // ==============================================================
  // 2. CREDENTIAL ENCRYPTION AUDIT
  // ==============================================================
  describe('2. Credential Encryption & Masking Verification', () => {
    it('should encrypt and decrypt secrets cleanly with AES-256-GCM', () => {
      const secret = 'EAAB_test_sensitive_meta_token_123';
      const encrypted = encryptSecret(secret);

      expect(encrypted).not.toBe(secret);
      expect(isEncryptedSecret(encrypted)).toBe(true);
      expect(encrypted?.startsWith('enc:v1:')).toBe(true);

      const decrypted = decryptSecret(encrypted);
      expect(decrypted).toBe(secret);
    });

    it('should be idempotent: encrypting an already encrypted secret returns it unchanged', () => {
      const secret = 'EAAB_test_token';
      const enc1 = encryptSecret(secret);
      const enc2 = encryptSecret(enc1);

      expect(enc2).toBe(enc1);
    });

    it('should never expose plain text credentials in API responses (sanitizeIntegrationForResponse)', () => {
      const rawIntegration = {
        id: 'int-1',
        accessToken: encryptSecret('secret-access-token'),
        verifyToken: encryptSecret('secret-verify-token'),
        appSecret: encryptSecret('secret-app-secret'),
        webhookSecret: encryptSecret('secret-webhook-secret'),
      };

      const sanitized = whatsAppService.sanitizeIntegrationForResponse(rawIntegration);

      expect(sanitized.accessToken).toBe('••••••••');
      expect(sanitized.verifyToken).toBe('••••••••');
      expect(sanitized.appSecret).toBe('••••••••');
      expect(sanitized.webhookSecret).toBe('••••••••');
      expect(sanitized.hasAccessToken).toBe(true);
      expect(sanitized.hasVerifyToken).toBe(true);
      expect(sanitized.hasAppSecret).toBe(true);
      expect(sanitized.hasWebhookSecret).toBe(true);
    });
  });

  // ==============================================================
  // 3. BROADCAST RELIABILITY AUDIT
  // ==============================================================
  describe('3. Broadcast Reliability & Worker Crash Recovery', () => {
    it('should recover interrupted campaigns and unstick SUBMITTED recipients after restart', async () => {
      prisma.broadcastCampaign.findMany.mockResolvedValueOnce([
        { id: 'camp-interrupted', name: 'Interrupted Batch', status: 'PROCESSING' },
      ]);
      prisma.broadcastRecipient.count.mockResolvedValueOnce(5);

      const processSpy = jest.spyOn(queueService, 'processCampaign').mockResolvedValue();

      const recoveredCount = await queueService.recoverInterruptedCampaigns();

      expect(recoveredCount).toBe(1);
      expect(prisma.broadcastRecipient.updateMany).toHaveBeenCalledWith({
        where: {
          status: 'SUBMITTED',
          sentAt: null,
          failedAt: null,
        },
        data: {
          status: 'FAILED',
          errorCode: 'AMBIGUOUS_TIMEOUT_QUARANTINE',
          errorMessage: 'Dispatch interrupted without confirmed Meta WAMID. Quarantined to prevent duplicate messaging.',
          failedAt: expect.any(Date),
        },
      });
      expect(processSpy).toHaveBeenCalledWith('camp-interrupted');
    });

    it('should use atomic claim to prevent multiple workers from processing the same recipient', async () => {
      // Simulate that another worker already claimed this recipient (updateMany returns count: 0)
      prisma.broadcastRecipient.updateMany.mockResolvedValueOnce({ count: 0 });

      prisma.broadcastRecipient.findMany.mockResolvedValueOnce([
        {
          id: 'rec-concurrent-1',
          campaignId: 'camp-org-a',
          phoneNumber: '919876543210',
          status: 'QUEUED',
        },
      ]);

      const sendSpy = jest.spyOn(whatsAppService, 'sendTemplateMessage');

      await queueService.processCampaign('camp-org-a');
      await new Promise((res) => setTimeout(res, 100));

      // Because claim returned 0, worker skipped sending to prevent duplicate!
      expect(sendSpy).not.toHaveBeenCalled();
    });
  });

  // ==============================================================
  // 4. MULTI-TENANT SECURITY AUDIT
  // ==============================================================
  describe('4. Multi-Tenant Cross-Organization Isolation Verification', () => {
    it('should reject User from Org A attempting to access Org B campaign', async () => {
      await expect(
        broadcastService.getCampaignById('camp-org-b', orgAId, null),
      ).rejects.toThrow(NotFoundException);
    });

    it('should reject User from Org A attempting to launch Org B campaign', async () => {
      await expect(
        broadcastService.launchCampaign('camp-org-b', orgAId, null, 'user-a'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should reject User from Org A attempting to save integration for Org B branch', async () => {
      await expect(
        whatsAppService.saveIntegration(branchBId, orgAId, { phoneNumberId: '123' }),
      ).rejects.toThrow(ForbiddenException);
    });
  });
});
