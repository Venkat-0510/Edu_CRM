import { Test, TestingModule } from '@nestjs/testing';
import { NotificationsService } from '../services/notifications.service';
import { PrismaService } from '../../../../database/prisma.service';
import { NotificationGateway } from '../../../../websocket/notification.gateway';
import { InAppChannelProvider } from '../services/channels/in-app.channel';
import { WhatsAppChannelProvider } from '../services/channels/whatsapp.channel';
import { EmailChannelProvider } from '../services/channels/email.channel';
import { SmsChannelProvider } from '../services/channels/sms.channel';
import { NotificationTemplateService } from '../services/notification-template.service';
import { NotificationStatus, NotificationType, NotificationPriority } from '@prisma/client';
import { NotFoundException, ForbiddenException } from '@nestjs/common';

describe('NotificationsService', () => {
  let service: NotificationsService;
  let prisma: any;
  let gateway: any;

  const mockUser = {
    id: 'user-123',
    sub: 'user-123',
    organizationId: 'org-456',
    branchId: 'branch-789',
    role: 'Staff',
  };

  const mockNotification = {
    id: 'notif-1',
    organizationId: 'org-456',
    branchId: 'branch-789',
    userId: 'user-123',
    title: 'New Lead',
    message: 'A new lead has been assigned',
    notificationType: NotificationType.INFO,
    priority: NotificationPriority.MEDIUM,
    status: NotificationStatus.UNREAD,
    createdAt: new Date(),
    readAt: null,
  };

  beforeEach(async () => {
    prisma = {
      notification: {
        findMany: jest.fn().mockResolvedValue([mockNotification]),
        findUnique: jest.fn().mockImplementation(({ where }) => {
          if (where.id === 'notif-1') return Promise.resolve(mockNotification);
          if (where.id === 'notif-other') return Promise.resolve({ ...mockNotification, userId: 'other-user' });
          return Promise.resolve(null);
        }),
        count: jest.fn().mockResolvedValue(1),
        findFirst: jest.fn().mockResolvedValue(null),
        update: jest.fn().mockImplementation(({ data }) =>
          Promise.resolve({ ...mockNotification, status: data.status, readAt: data.readAt }),
        ),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        create: jest.fn().mockResolvedValue(mockNotification),
        delete: jest.fn().mockResolvedValue(mockNotification),
      },
      user: {
        findUnique: jest.fn().mockResolvedValue(mockUser),
      },
      organization: {
        findFirst: jest.fn().mockResolvedValue({ id: 'org-456' }),
      },
    };

    gateway = {
      sendToUser: jest.fn(),
      sendToBranch: jest.fn(),
      sendToOrg: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationsService,
        { provide: PrismaService, useValue: prisma },
        { provide: NotificationGateway, useValue: gateway },
        {
          provide: InAppChannelProvider,
          useValue: {
            send: jest.fn().mockResolvedValue({
              channel: 'IN_APP',
              success: true,
              messageId: 'notif-1',
              status: 'DELIVERED',
            }),
          },
        },
        { provide: WhatsAppChannelProvider, useValue: { isAvailable: jest.fn(), send: jest.fn() } },
        { provide: EmailChannelProvider, useValue: { isAvailable: jest.fn(), send: jest.fn() } },
        { provide: SmsChannelProvider, useValue: { isAvailable: jest.fn(), send: jest.fn() } },
        NotificationTemplateService,
      ],
    }).compile();

    service = module.get<NotificationsService>(NotificationsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should find all notifications with multi-tenant filtering', async () => {
    const res = await service.findAll(mockUser, { page: 1, limit: 10 });
    expect(res.items).toHaveLength(1);
    expect(res.total).toBe(1);
    expect(res.unreadCount).toBe(1);
    expect(prisma.notification.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          userId: 'user-123',
          organizationId: 'org-456',
        }),
      }),
    );
  });

  it('should get unread count', async () => {
    const res = await service.getUnreadCount(mockUser);
    expect(res.count).toBe(1);
    expect(prisma.notification.count).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          userId: 'user-123',
          status: NotificationStatus.UNREAD,
        }),
      }),
    );
  });

  it('should mark a notification as read and emit socket event', async () => {
    const res = await service.markAsRead(mockUser, 'notif-1');
    expect(res.status).toBe(NotificationStatus.READ);
    expect(gateway.sendToUser).toHaveBeenCalledWith('user-123', 'notification:read', expect.any(Object));
    expect(gateway.sendToUser).toHaveBeenCalledWith('user-123', 'notification:count', expect.any(Object));
  });

  it('should throw ForbiddenException if user marks someone else notification', async () => {
    await expect(service.markAsRead(mockUser, 'notif-other')).rejects.toThrow(ForbiddenException);
  });

  it('should mark all notifications as read and emit socket event', async () => {
    const res = await service.markAllAsRead(mockUser);
    expect(res.success).toBe(true);
    expect(gateway.sendToUser).toHaveBeenCalledWith('user-123', 'notification:read-all', expect.any(Object));
    expect(gateway.sendToUser).toHaveBeenCalledWith('user-123', 'notification:count', { count: 0 });
  });

  it('should create an in-app notification and emit to user room', async () => {
    const dto = {
      title: 'Test Notification',
      message: 'Hello world',
      userId: 'user-123',
    };
    const res = await service.create(mockUser, dto as any);
    expect(res).toBeDefined();
    expect((res as any).id).toBe('notif-1');
  });

  it('should mask sensitive financial and security data in preview (Rule 6)', async () => {
    const inAppMock = (service as any).inAppProvider;
    const dto = {
      title: 'Card 1234-5678-9012-3456 payment',
      message: 'Password: secret123, Account number: 12345678901234',
      userId: 'user-123',
    };
    await service.create(mockUser, dto as any);
    expect(inAppMock.send).toHaveBeenCalledWith(
      expect.objectContaining({
        title: expect.stringContaining('****-****-****-3456'),
        message: expect.stringContaining('[PROTECTED]'),
      }),
    );
  });

  it('should prevent duplicate notification within sliding window (Rule 5)', async () => {
    prisma.notification.findFirst.mockResolvedValueOnce({
      id: 'existing-notif',
      title: 'New Lead',
    });

    const dto = {
      title: 'New Lead',
      message: 'A new lead has been assigned',
      userId: 'user-123',
      relatedEntity: 'leads',
      entityId: 'lead-99',
    };

    const res = await service.create(mockUser, dto as any);
    expect((res as any).id).toBe('existing-notif');
  });

  it('should dispatch role-specific event for telecaller (Rule 1 & Rule 2)', async () => {
    const inAppMock = (service as any).inAppProvider;
    const res = await service.notifyNewLeadAssigned({
      leadId: 'lead-101',
      leadNumber: 'LEAD-101',
      studentName: 'Rahul Verma',
      courseName: 'Data Science',
      telecallerUserId: 'user-123',
      organizationId: 'org-456',
    });
    expect(res).toBeDefined();
    expect(inAppMock.send).toHaveBeenCalledWith(
      expect.objectContaining({
        recipientId: 'user-123',
        relatedEntity: 'leads',
        entityId: 'lead-101',
        actionUrl: '/leads?id=lead-101',
      }),
    );
  });
});

