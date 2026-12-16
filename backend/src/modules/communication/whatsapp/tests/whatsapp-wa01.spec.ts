import { Test, TestingModule } from '@nestjs/testing';
import { WhatsAppService } from '../services/whatsapp.service';
import { PrismaService } from '../../../../database/prisma.service';
import { BadRequestException, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import * as crypto from 'crypto';
import {
  encryptSecret,
  decryptSecret,
  maskSecret,
  timingSafeEqualStrings,
  verifyMetaWebhookSignature,
} from '../../../../common/utils/crypto.util';

describe('WA-01: WhatsApp Core API & Security Test Suite', () => {
  describe('1. AES-256-GCM Encryption, Decryption & Masking Utilities', () => {
    const rawSecret = 'EAABtestingMetaAccessTokenXYZ1234567890';

    it('should encrypt and decrypt a secret round-trip without loss', () => {
      const encrypted = encryptSecret(rawSecret);
      expect(encrypted).toBeDefined();
      expect(encrypted).not.toEqual(rawSecret);
      expect(encrypted).toContain(':'); // format: iv:tag:ciphertext

      const decrypted = decryptSecret(encrypted);
      expect(decrypted).toEqual(rawSecret);
    });

    it('should return raw secret as passthrough if input is not in encrypted format', () => {
      const plaintext = 'unencrypted_legacy_token_123';
      const result = decryptSecret(plaintext);
      expect(result).toEqual(plaintext);
    });

    it('should mask sensitive secret strings while keeping prefix and suffix', () => {
      const masked = maskSecret('EAABxyz9876543210');
      expect(masked.startsWith('EAAB')).toBe(true);
      expect(masked.endsWith('3210')).toBe(true);
      expect(masked).toContain('••••');
    });

    it('should perform constant-time timing-safe string comparison', () => {
      expect(timingSafeEqualStrings('my_secret_token', 'my_secret_token')).toBe(true);
      expect(timingSafeEqualStrings('my_secret_token', 'wrong_token')).toBe(false);
      expect(timingSafeEqualStrings('my_secret_token', '')).toBe(false);
    });

    it('should verify Meta HMAC SHA-256 webhook signatures', () => {
      const appSecret = 'meta_app_secret_test_key_123';
      const rawPayload = Buffer.from(JSON.stringify({ object: 'whatsapp_business_account', entry: [] }), 'utf8');
      const validHmac = crypto.createHmac('sha256', appSecret).update(rawPayload).digest('hex');
      const validHeader = `sha256=${validHmac}`;

      expect(verifyMetaWebhookSignature(rawPayload, validHeader, appSecret)).toBe(true);
      expect(verifyMetaWebhookSignature(rawPayload, 'sha256=invalidhexdigest', appSecret)).toBe(false);
      expect(verifyMetaWebhookSignature(rawPayload, undefined, appSecret)).toBe(false);
    });
  });

  describe('2. WhatsAppService Webhook Verification & Security', () => {
    let service: WhatsAppService;
    let prisma: any;

    const mockOrgId = 'org-uuid-test-1';
    const mockBranchId = 'branch-uuid-test-1';
    const testVerifyToken = 'vtech_secure_verify_token_prod_99';
    const testAppSecret = 'meta_app_secret_999';

    beforeEach(async () => {
      prisma = {
        branchIntegration: {
          findMany: jest.fn().mockResolvedValue([
            {
              id: 'int-1',
              branchId: mockBranchId,
              organizationId: mockOrgId,
              provider: 'whatsapp',
              verifyToken: encryptSecret(testVerifyToken),
              appSecret: encryptSecret(testAppSecret),
              accessToken: encryptSecret('EAAB_mock_token'),
              phoneNumberId: 'phone-id-123',
              status: 'CONNECTED',
            },
          ]),
          findFirst: jest.fn().mockImplementation(({ where }) => {
            if (where?.branchId === mockBranchId || where?.provider === 'whatsapp') {
              return Promise.resolve({
                id: 'int-1',
                branchId: mockBranchId,
                organizationId: mockOrgId,
                provider: 'whatsapp',
                verifyToken: encryptSecret(testVerifyToken),
                appSecret: encryptSecret(testAppSecret),
                accessToken: encryptSecret('EAAB_mock_token'),
                phoneNumberId: 'phone-id-123',
                status: 'CONNECTED',
              });
            }
            return Promise.resolve(null);
          }),
        },
        branch: {
          findFirst: jest.fn().mockImplementation(({ where }) => {
            if (where?.id === mockBranchId && where?.organizationId === mockOrgId) {
              return Promise.resolve({ id: mockBranchId, branchName: 'Main Campus', organizationId: mockOrgId });
            }
            return Promise.resolve(null);
          }),
        },
        whatsAppMessage: {
          create: jest.fn().mockImplementation(({ data }) => Promise.resolve({ id: 'msg-1', ...data })),
          findMany: jest.fn().mockResolvedValue([]),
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

    it('should verify webhook challenge when token matches configured branch verifyToken', async () => {
      const verified = await service.verifyWebhook(testVerifyToken);
      expect(verified).toBe(true);
    });

    it('should reject webhook verification for incorrect verify token', async () => {
      const verified = await service.verifyWebhook('completely_wrong_token');
      expect(verified).toBe(false);
    });

    it('should NOT allow legacy fallback verify token "vtech_whatsapp_verify_token" if not in database', async () => {
      const verified = await service.verifyWebhook('vtech_whatsapp_verify_token');
      expect(verified).toBe(false);
    });

    it('should reject webhook payload with 401 UnauthorizedException if signature is invalid', async () => {
      const payload = { object: 'whatsapp_business_account', entry: [] };
      const rawBody = Buffer.from(JSON.stringify(payload), 'utf8');
      const badHeader = 'sha256=badbadbadbadbadbadbadbadbadbadbadbadbadbadbadbadbadbadbadbadbadbad';

      await expect(service.handleWebhookPayload(payload, rawBody, badHeader)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should accept webhook payload with valid HMAC signature matching branch appSecret', async () => {
      const payload = { object: 'whatsapp_business_account', entry: [] };
      const rawBody = Buffer.from(JSON.stringify(payload), 'utf8');
      const validHmac = crypto.createHmac('sha256', testAppSecret).update(rawBody).digest('hex');
      const validHeader = `sha256=${validHmac}`;

      const result = await service.handleWebhookPayload(payload, rawBody, validHeader);
      expect(result).toEqual({ success: true, processed: 0 });
    });
  });

  describe('3. True Meta Template Payload Construction & Parameter Validation', () => {
    let service: WhatsAppService;
    let prisma: any;
    let fetchMock: jest.SpyInstance;

    const mockOrgId = 'org-uuid-test-1';
    const mockBranchId = '7f258702-b58d-4e7c-b08f-710c359250aa';

    beforeEach(async () => {
      prisma = {
        branchIntegration: {
          findFirst: jest.fn().mockResolvedValue({
            id: 'int-1',
            branchId: mockBranchId,
            organizationId: mockOrgId,
            provider: 'whatsapp',
            accessToken: encryptSecret('EAAB_valid_meta_token'),
            phoneNumberId: '987654321012345',
            status: 'CONNECTED',
          }),
          upsert: jest.fn().mockImplementation(({ create, update }) =>
            Promise.resolve({
              id: 'int-1',
              branchId: mockBranchId,
              organizationId: mockOrgId,
              provider: 'whatsapp',
              ...create,
              ...update,
            }),
          ),
          update: jest.fn().mockImplementation(({ data }) => Promise.resolve({ ...data })),
        },
        branch: {
          findFirst: jest.fn().mockResolvedValue({ id: mockBranchId, branchName: 'Main Campus', organizationId: mockOrgId }),
        },
        whatsAppMessage: {
          create: jest.fn().mockImplementation(({ data }) => Promise.resolve({ id: 'msg-created-1', ...data })),
        },
      };

      const module: TestingModule = await Test.createTestingModule({
        providers: [
          WhatsAppService,
          { provide: PrismaService, useValue: prisma },
        ],
      }).compile();

      service = module.get<WhatsAppService>(WhatsAppService);

      // Mock global fetch to inspect exact outbound Meta Graph API HTTP payload
      fetchMock = jest.spyOn(global, 'fetch').mockImplementation((_url: any, _options: any) => {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            messaging_product: 'whatsapp',
            contacts: [{ input: '919876543210', wa_id: '919876543210' }],
            messages: [{ id: 'wamid.HBgLMTEyMjMzNDQ1NQ==' }],
          }),
        } as any);
      });
    });

    afterEach(() => {
      fetchMock.mockRestore();
    });

    it('should reject unapproved or local-only templates (e.g. tpl-*)', async () => {
      await expect(
        service.sendTemplateMessage(
          mockBranchId,
          '919876543210',
          'tpl-unapproved-local-test',
          { '1': 'Student' },
          'Counselor Ram',
          mockOrgId,
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('should validate missing required template parameters before calling Meta API', async () => {
      // hello_world requires 0 params, admission_notice requires params
      await expect(
        service.sendTemplateMessage(
          mockBranchId,
          '919876543210',
          'admission_notice_1792655925679',
          {}, // Missing required variables
          'Counselor Ram',
          mockOrgId,
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('should dispatch true Meta type: "template" payload with components and save WhatsAppMessage', async () => {
      const result = await service.sendTemplateMessage(
        mockBranchId,
        '919876543210',
        'hello_world', // Approved Meta template in templates.json
        {},
        'Counselor Ram',
        mockOrgId,
      );

      expect(result.success).toBe(true);
      expect(result.messageId).toBe('wamid.HBgLMTEyMjMzNDQ1NQ==');

      // Verify exact Meta API request payload
      expect(fetchMock).toHaveBeenCalled();
      const [url, options] = fetchMock.mock.calls[0];
      expect(url).toContain('https://graph.facebook.com/v24.0/987654321012345/messages');
      expect(options.method).toBe('POST');

      const sentBody = JSON.parse(options.body);
      expect(sentBody.messaging_product).toBe('whatsapp');
      expect(sentBody.to).toBe('919876543210');
      expect(sentBody.type).toBe('template');
      expect(sentBody.template).toBeDefined();
      expect(sentBody.template.name).toBe('hello_world');
      expect(sentBody.template.language?.code).toBe('en_US');

      // Verify that plain text or interactive fallbacks were NOT sent
      expect(sentBody.text).toBeUndefined();
      expect(sentBody.interactive).toBeUndefined();

      // Verify database record creation
      expect(prisma.whatsAppMessage.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            branchId: mockBranchId,
            leadPhone: '919876543210',
            sender: 'AGENT',
            messageId: 'wamid.HBgLMTEyMjMzNDQ1NQ==',
          }),
        }),
      );
    });

    it('should preserve existing secret in saveIntegration when empty or masked placeholder is submitted', async () => {
      const existingSecret = 'EAAB_permanent_token_existing';
      prisma.branchIntegration.findFirst = jest.fn().mockResolvedValue({
        id: 'int-1',
        branchId: mockBranchId,
        organizationId: mockOrgId,
        provider: 'whatsapp',
        accessToken: encryptSecret(existingSecret),
        status: 'CONNECTED',
      });

      const saved = await service.saveIntegration(mockBranchId, mockOrgId, {
        businessName: 'V-TECH Main',
        phoneNumber: '+91 9876543210',
        accessToken: '••••••••', // Masked placeholder submitted from UI
      });

      expect(saved).toBeDefined();
      expect(prisma.branchIntegration.upsert).toHaveBeenCalled();
      const upsertCall = prisma.branchIntegration.upsert.mock.calls[0][0];
      const storedAccessToken = upsertCall.update.accessToken;
      expect(decryptSecret(storedAccessToken)).toBe(existingSecret);
    });
  });
});
