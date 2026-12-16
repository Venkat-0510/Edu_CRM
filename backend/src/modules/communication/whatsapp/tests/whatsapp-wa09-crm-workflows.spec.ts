import { Test, TestingModule } from '@nestjs/testing';
import { NotificationsService } from '../../notifications/services/notifications.service';
import { WhatsAppChannelProvider } from '../../notifications/services/channels/whatsapp.channel';
import { InAppChannelProvider } from '../../notifications/services/channels/in-app.channel';
import { EmailChannelProvider } from '../../notifications/services/channels/email.channel';
import { SmsChannelProvider } from '../../notifications/services/channels/sms.channel';
import { NotificationTemplateService } from '../../notifications/services/notification-template.service';
import { WhatsAppService } from '../services/whatsapp.service';
import { NotificationGateway } from '../../../../websocket/notification.gateway';
import { PrismaService } from '../../../../database/prisma.service';

describe('WA-09: Automated CRM Workflows & WhatsApp Notifications Test Suite', () => {
  let notificationsService: NotificationsService;
  let whatsAppChannelProvider: WhatsAppChannelProvider;
  let whatsAppService: any;
  let prisma: any;
  let gateway: any;

  const mockOrgId = 'org-uuid-crm-01';
  const mockBranchId = 'branch-uuid-crm-01';
  const mockLeadId = 'lead-uuid-crm-01';
  const mockFollowupId = 'followup-uuid-crm-01';
  const mockCounselingId = 'counseling-uuid-crm-01';

  beforeEach(async () => {
    prisma = {
      user: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'user-counselor-01',
          firstName: 'Ram',
          lastName: 'S',
          organizationId: mockOrgId,
          branchId: mockBranchId,
        }),
      },
      notification: {
        create: jest.fn().mockImplementation(({ data }) => Promise.resolve({ id: 'notif-1', ...data })),
        count: jest.fn().mockResolvedValue(1),
      },
    };

    gateway = {
      sendToUser: jest.fn(),
      sendToBranch: jest.fn(),
      sendToOrg: jest.fn(),
    };

    whatsAppService = {
      getIntegration: jest.fn().mockResolvedValue({
        branchId: mockBranchId,
        status: 'CONNECTED',
        phoneNumberId: 'phone-meta-123',
        accessToken: 'token-meta-123',
      }),
      isOptedOut: jest.fn().mockImplementation((phone: string) => {
        if (phone && phone.includes('9999999999')) return Promise.resolve(true); // Opted out number
        return Promise.resolve(false);
      }),
      sendTemplateMessage: jest.fn().mockResolvedValue({
        success: true,
        messageId: 'wamid.crm.workflow.123',
      }),
      sendMessage: jest.fn().mockResolvedValue({
        success: true,
        messageId: 'wamid.crm.text.456',
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationsService,
        WhatsAppChannelProvider,
        {
          provide: InAppChannelProvider,
          useValue: { channel: 'IN_APP', isAvailable: () => true, send: jest.fn() },
        },
        {
          provide: EmailChannelProvider,
          useValue: { channel: 'EMAIL', isAvailable: () => true, send: jest.fn() },
        },
        {
          provide: SmsChannelProvider,
          useValue: { channel: 'SMS', isAvailable: () => true, send: jest.fn() },
        },
        {
          provide: NotificationTemplateService,
          useValue: { renderTemplate: jest.fn() },
        },
        { provide: PrismaService, useValue: prisma },
        { provide: NotificationGateway, useValue: gateway },
        { provide: WhatsAppService, useValue: whatsAppService },
      ],
    }).compile();

    notificationsService = module.get<NotificationsService>(NotificationsService);
    whatsAppChannelProvider = module.get<WhatsAppChannelProvider>(WhatsAppChannelProvider);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('1. Automated Lead Welcome WhatsApp Workflow', () => {
    it('should dispatch welcome WhatsApp message with orientation template to new lead', async () => {
      const res = await notificationsService.notifyLeadWelcomeWhatsApp({
        organizationId: mockOrgId,
        branchId: mockBranchId,
        leadId: mockLeadId,
        studentName: 'Ananya Rao',
        phoneNumber: '+919876543210',
        course: 'Full Stack Java Development',
      });

      expect(res).toBeDefined();
      expect(res?.success).toBe(true);
      expect(res?.status).toBe('SENT');
      expect(whatsAppService.sendTemplateMessage).toHaveBeenCalledWith(
        mockBranchId,
        '+919876543210',
        'welcome_orientation',
        expect.objectContaining({
          '1': 'Ananya Rao',
          '2': 'Full Stack Java Development',
        }),
        undefined,
        mockOrgId,
      );
    });

    it('should skip welcome WhatsApp if prospective student has opted out (DNC)', async () => {
      const res = await notificationsService.notifyLeadWelcomeWhatsApp({
        organizationId: mockOrgId,
        branchId: mockBranchId,
        leadId: mockLeadId,
        studentName: 'Opted Out User',
        phoneNumber: '919999999999',
        course: 'Data Science',
      });

      expect(res).toBeDefined();
      expect(res?.success).toBe(false);
      expect(res?.status).toBe('SKIPPED');
      expect(res?.error).toContain('DNC');
      expect(whatsAppService.sendTemplateMessage).not.toHaveBeenCalled();
    });
  });

  describe('2. Automated Follow-up Reminder WhatsApp Workflow', () => {
    it('should dispatch follow-up reminder WhatsApp template for scheduled call', async () => {
      const scheduledDate = new Date('2026-11-20T10:30:00Z');

      const res = await notificationsService.notifyFollowupReminderWhatsApp({
        organizationId: mockOrgId,
        branchId: mockBranchId,
        followupId: mockFollowupId,
        studentName: 'Rohan Sharma',
        phoneNumber: '919876543222',
        scheduledAt: scheduledDate,
        counselorName: 'Ram S',
      });

      expect(res).toBeDefined();
      expect(res?.success).toBe(true);
      expect(res?.status).toBe('SENT');
      expect(whatsAppService.sendTemplateMessage).toHaveBeenCalledWith(
        mockBranchId,
        '919876543222',
        'quick_inquiry_action',
        expect.objectContaining({
          '1': 'Rohan Sharma',
          '3': 'Ram S',
        }),
        undefined,
        mockOrgId,
      );
    });
  });

  describe('3. Automated Counseling Session Booking WhatsApp Workflow', () => {
    it('should dispatch counseling booking confirmation WhatsApp template', async () => {
      const sessionDate = new Date('2026-11-22T14:00:00Z');

      const res = await notificationsService.notifyCounselingBookingWhatsApp({
        organizationId: mockOrgId,
        branchId: mockBranchId,
        counselingId: mockCounselingId,
        studentName: 'Pooja Verma',
        phoneNumber: '919876543233',
        scheduledDate: sessionDate,
        counselorName: 'Ram S',
        branchName: 'Main Campus',
      });

      expect(res).toBeDefined();
      expect(res?.success).toBe(true);
      expect(res?.status).toBe('SENT');
      expect(whatsAppService.sendTemplateMessage).toHaveBeenCalledWith(
        mockBranchId,
        '919876543233',
        'counseling_confirmed',
        expect.objectContaining({
          '1': 'Pooja Verma',
          '3': 'Ram S',
        }),
        undefined,
        mockOrgId,
      );
    });
  });

  describe('4. Direct Text Message Fallback in WhatsAppChannelProvider', () => {
    it('should fallback to 1:1 WhatsApp text message when no template is configured in metadata', async () => {
      const res = await whatsAppChannelProvider.send({
        recipientId: 'user-1',
        recipientContact: '919876543244',
        title: 'System Alert',
        message: 'Your password was successfully updated.',
        organizationId: mockOrgId,
        branchId: mockBranchId,
      });

      expect(res.success).toBe(true);
      expect(res.status).toBe('SENT');
      expect(whatsAppService.sendMessage).toHaveBeenCalledWith(
        mockBranchId,
        '919876543244',
        '*System Alert*\nYour password was successfully updated.',
      );
    });
  });
});
