import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../../../database/prisma.service';
import { NotificationGateway } from '../../../../websocket/notification.gateway';
import { CreateNotificationDto } from '../dto/create-notification.dto';
import { QueryNotificationsDto, NotificationStatusFilter } from '../dto/query-notifications.dto';
import { NotificationStatus, NotificationType, NotificationPriority, NotificationChannel } from '@prisma/client';
import { InAppChannelProvider } from './channels/in-app.channel';
import { WhatsAppChannelProvider } from './channels/whatsapp.channel';
import { EmailChannelProvider } from './channels/email.channel';
import { SmsChannelProvider } from './channels/sms.channel';
import { NotificationTemplateService, maskSensitiveData } from './notification-template.service';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: NotificationGateway,
    private readonly inAppProvider: InAppChannelProvider,
    private readonly whatsAppProvider: WhatsAppChannelProvider,
    private readonly emailProvider: EmailChannelProvider,
    private readonly smsProvider: SmsChannelProvider,
    private readonly templateService: NotificationTemplateService,
  ) {}

  /**
   * Resolve user tenancy details (organizationId, branchId)
   */
  private async resolveUserTenancy(authUser: any) {
    const userId = authUser?.sub || authUser?.id;
    if (!userId) {
      throw new ForbiddenException('User context missing from request.');
    }

    let organizationId = authUser.organizationId;
    let branchId = authUser.branchId;

    if (!organizationId) {
      const dbUser = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, organizationId: true, branchId: true },
      });

      if (!dbUser) {
        // Fallback to first available organization if seeding/mock fallback user
        const firstOrg = await this.prisma.organization.findFirst({ select: { id: true } });
        organizationId = firstOrg?.id;
      } else {
        organizationId = dbUser.organizationId;
        branchId = dbUser.branchId;
      }
    }

    return {
      userId,
      organizationId,
      branchId,
      isSuperAdmin:
        authUser.isSuperAdmin ||
        (authUser.role && authUser.role.toString().toLowerCase().includes('super admin')),
    };
  }

  /**
   * List notifications for authenticated user with multi-tenant isolation, filtering and pagination
   */
  async findAll(authUser: any, query: QueryNotificationsDto) {
    const tenancy = await this.resolveUserTenancy(authUser);
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.max(1, Math.min(100, Number(query.limit) || 10));
    const skip = (page - 1) * limit;

    const where: any = {
      userId: tenancy.userId,
    };

    if (tenancy.organizationId) {
      where.organizationId = tenancy.organizationId;
    }

    if (query.status === NotificationStatusFilter.UNREAD) {
      where.status = NotificationStatus.UNREAD;
    } else if (query.status === NotificationStatusFilter.READ) {
      where.status = NotificationStatus.READ;
    }

    if (query.notificationType) {
      where.notificationType = query.notificationType;
    }

    if (query.priority) {
      where.priority = query.priority;
    }

    if (query.search && query.search.trim()) {
      const term = query.search.trim();
      where.OR = [
        { title: { contains: term, mode: 'insensitive' } },
        { message: { contains: term, mode: 'insensitive' } },
        { relatedEntity: { contains: term, mode: 'insensitive' } },
      ];
    }

    const [items, total, unreadCount] = await Promise.all([
      this.prisma.notification.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.notification.count({ where }),
      this.prisma.notification.count({
        where: {
          userId: tenancy.userId,
          ...(tenancy.organizationId ? { organizationId: tenancy.organizationId } : {}),
          status: NotificationStatus.UNREAD,
        },
      }),
    ]);

    const totalPages = Math.ceil(total / limit) || 1;

    return {
      items,
      total,
      page,
      limit,
      totalPages,
      unreadCount,
    };
  }

  /**
   * Get unread notification count for the authenticated user
   */
  async getUnreadCount(authUser: any): Promise<{ count: number }> {
    const tenancy = await this.resolveUserTenancy(authUser);

    const count = await this.prisma.notification.count({
      where: {
        userId: tenancy.userId,
        ...(tenancy.organizationId ? { organizationId: tenancy.organizationId } : {}),
        status: NotificationStatus.UNREAD,
      },
    });

    return { count };
  }

  /**
   * Get single notification details by ID
   */
  async findById(authUser: any, id: string) {
    const tenancy = await this.resolveUserTenancy(authUser);

    const notification = await this.prisma.notification.findUnique({
      where: { id },
    });

    if (!notification) {
      throw new NotFoundException(`Notification with ID "${id}" was not found.`);
    }

    // Multi-tenant check: Must belong to requesting user (or Super Admin in same organization)
    if (notification.userId !== tenancy.userId && (!tenancy.isSuperAdmin || notification.organizationId !== tenancy.organizationId)) {
      throw new ForbiddenException('You are not authorized to view this notification.');
    }

    return notification;
  }

  /**
   * Mark a single notification as read
   */
  async markAsRead(authUser: any, id: string) {
    const tenancy = await this.resolveUserTenancy(authUser);

    const notification = await this.prisma.notification.findUnique({
      where: { id },
    });

    if (!notification) {
      throw new NotFoundException(`Notification with ID "${id}" was not found.`);
    }

    if (notification.userId !== tenancy.userId) {
      throw new ForbiddenException('You can only mark your own notifications as read.');
    }

    if (notification.status === NotificationStatus.READ) {
      return notification;
    }

    const updated = await this.prisma.notification.update({
      where: { id },
      data: {
        status: NotificationStatus.READ,
        readAt: new Date(),
      },
    });

    const unreadCount = await this.prisma.notification.count({
      where: {
        userId: tenancy.userId,
        status: NotificationStatus.UNREAD,
      },
    });

    // Real-time update via Socket.IO
    this.gateway.sendToUser(tenancy.userId, 'notification:read', {
      id: updated.id,
      readAt: updated.readAt,
    });
    this.gateway.sendToUser(tenancy.userId, 'notification:count', {
      count: unreadCount,
    });

    return updated;
  }

  /**
   * Mark all unread notifications as read for current user
   */
  async markAllAsRead(authUser: any) {
    const tenancy = await this.resolveUserTenancy(authUser);

    const result = await this.prisma.notification.updateMany({
      where: {
        userId: tenancy.userId,
        ...(tenancy.organizationId ? { organizationId: tenancy.organizationId } : {}),
        status: NotificationStatus.UNREAD,
      },
      data: {
        status: NotificationStatus.READ,
        readAt: new Date(),
      },
    });

    // Real-time update via Socket.IO
    this.gateway.sendToUser(tenancy.userId, 'notification:read-all', {
      userId: tenancy.userId,
      readAt: new Date(),
    });
    this.gateway.sendToUser(tenancy.userId, 'notification:count', {
      count: 0,
    });

    return {
      success: true,
      count: result.count,
    };
  }

  /**
   * Create a notification explicitly through authorized application actions
   * Enforces:
   * 1. Multi-tenant isolation (Rule 4)
   * 2. Direct user targeting (Rule 1)
   * 3. Avoid duplicate notifications for the same event (Rule 5)
   * 4. Keep confidential payment details & security info out of previews (Rule 6)
   */
  async create(authUser: any, dto: CreateNotificationDto) {
    const tenancy = await this.resolveUserTenancy(authUser);
    const targetUserId = dto.userId || tenancy.userId;

    // Multi-tenant security: Ensure target user belongs to same organization
    if (targetUserId !== tenancy.userId) {
      const targetUser = await this.prisma.user.findUnique({
        where: { id: targetUserId },
        select: { id: true, organizationId: true, mobile: true, email: true },
      });

      if (!targetUser) {
        throw new BadRequestException(`Target recipient user ${targetUserId} does not exist.`);
      }

      if (tenancy.organizationId && targetUser.organizationId !== tenancy.organizationId && !tenancy.isSuperAdmin) {
        throw new ForbiddenException('Cannot send notifications across different organizations.');
      }
    }

    const orgId = tenancy.organizationId || dto.organizationId;
    if (!orgId) {
      throw new BadRequestException('Organization context is required to create a notification.');
    }

    // Rule 6: Confidentiality masking for preview text
    const safeTitle = maskSensitiveData(dto.title);
    const safeMessage = maskSensitiveData(dto.message);

    // Rule 5: Deduplication check
    // 1. Idempotency key deduplication
    if (dto.metadata?.idempotencyKey) {
      const existing = await this.prisma.notification.findFirst({
        where: {
          userId: targetUserId,
          metadata: {
            path: ['idempotencyKey'],
            equals: dto.metadata.idempotencyKey,
          },
        },
      });
      if (existing) {
        this.logger.log(`Skipping duplicate notification with idempotencyKey: ${dto.metadata.idempotencyKey}`);
        return existing;
      }
    }

    // 2. Window-based deduplication (prevent duplicate event alert within 5 minutes)
    if (dto.relatedEntity && dto.entityId) {
      const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
      const existingRecent = await this.prisma.notification.findFirst({
        where: {
          userId: targetUserId,
          relatedEntity: dto.relatedEntity,
          entityId: dto.entityId,
          title: safeTitle,
          createdAt: { gte: fiveMinutesAgo },
        },
      });
      if (existingRecent) {
        this.logger.log(`Deduplicated recent notification for user ${targetUserId} entity ${dto.relatedEntity}#${dto.entityId}`);
        return existingRecent;
      }
    }

    const channel = dto.channel || NotificationChannel.IN_APP;

    // Delivery routing by channel
    if (channel === NotificationChannel.IN_APP) {
      const res = await this.inAppProvider.send({
        recipientId: targetUserId,
        title: safeTitle,
        message: safeMessage,
        organizationId: orgId,
        branchId: dto.branchId || tenancy.branchId,
        relatedEntity: dto.relatedEntity,
        entityId: dto.entityId,
        actionUrl: dto.actionUrl,
        priority: dto.priority,
        metadata: {
          ...dto.metadata,
          notificationType: dto.notificationType || NotificationType.INFO,
        },
      });

      if (!res.success) {
        throw new BadRequestException(res.error || 'Failed to create in-app notification.');
      }

      const created = await this.prisma.notification.findUnique({
        where: { id: res.messageId },
      });

      return created;
    }

    // External channels (WhatsApp, Email, SMS)
    if (channel === NotificationChannel.WHATSAPP) {
      const recipientUser = await this.prisma.user.findUnique({
        where: { id: targetUserId },
        select: { mobile: true },
      });

      const res = await this.whatsAppProvider.send({
        recipientId: targetUserId,
        recipientContact: recipientUser?.mobile,
        title: safeTitle,
        message: safeMessage,
        organizationId: orgId,
        branchId: dto.branchId || tenancy.branchId,
      });

      return {
        channel: NotificationChannel.WHATSAPP,
        ...res,
      };
    }

    if (channel === NotificationChannel.EMAIL) {
      const recipientUser = await this.prisma.user.findUnique({
        where: { id: targetUserId },
        select: { email: true },
      });

      const res = await this.emailProvider.send({
        recipientId: targetUserId,
        recipientContact: recipientUser?.email,
        title: safeTitle,
        message: safeMessage,
        organizationId: orgId,
        branchId: dto.branchId || tenancy.branchId,
      });

      return {
        channel: NotificationChannel.EMAIL,
        ...res,
      };
    }

    if (channel === NotificationChannel.SMS) {
      const recipientUser = await this.prisma.user.findUnique({
        where: { id: targetUserId },
        select: { mobile: true },
      });

      const res = await this.smsProvider.send({
        recipientId: targetUserId,
        recipientContact: recipientUser?.mobile,
        title: safeTitle,
        message: safeMessage,
        organizationId: orgId,
        branchId: dto.branchId || tenancy.branchId,
      });

      return {
        channel: NotificationChannel.SMS,
        ...res,
      };
    }

    throw new BadRequestException(`Unsupported notification channel: ${channel}`);
  }

  /**
   * Delete all notifications for the authenticated user
   */
  async clearAll(authUser: any) {
    const tenancy = await this.resolveUserTenancy(authUser);

    const deleted = await this.prisma.notification.deleteMany({
      where: {
        userId: tenancy.userId,
      },
    });

    this.gateway.sendToUser(tenancy.userId, 'notification:count', {
      count: 0,
    });
    this.gateway.sendToUser(tenancy.userId, 'notification:read-all', {
      userId: tenancy.userId,
    });

    return { success: true, count: deleted.count, message: 'All notifications cleared successfully' };
  }

  /**
   * Delete notification
   */
  async delete(authUser: any, id: string) {
    const tenancy = await this.resolveUserTenancy(authUser);

    const notification = await this.prisma.notification.findUnique({
      where: { id },
    });

    if (!notification) {
      throw new NotFoundException(`Notification with ID "${id}" was not found.`);
    }

    if (notification.userId !== tenancy.userId && !tenancy.isSuperAdmin) {
      throw new ForbiddenException('You can only delete your own notifications.');
    }

    await this.prisma.notification.delete({
      where: { id },
    });

    const unreadCount = await this.prisma.notification.count({
      where: {
        userId: tenancy.userId,
        status: NotificationStatus.UNREAD,
      },
    });

    this.gateway.sendToUser(tenancy.userId, 'notification:count', {
      count: unreadCount,
    });

    return { success: true, message: 'Notification deleted successfully' };
  }

  // =========================================================================
  // Role-Specific Event Notification Dispatchers (Rules 1, 2, 4, 5, 6, 7)
  // All notifications target the responsible user directly with clickable links
  // =========================================================================

  /**
   * Telecaller: New lead assigned (Rule 1 & Section 2 Matrix)
   */
  async notifyNewLeadAssigned(params: {
    leadId: string;
    leadNumber?: string;
    studentName: string;
    courseName?: string;
    telecallerUserId: string;
    organizationId: string;
    branchId?: string;
  }) {
    return this.create(
      { id: params.telecallerUserId, organizationId: params.organizationId, branchId: params.branchId },
      {
        userId: params.telecallerUserId,
        title: 'New Lead Assigned',
        message: `Lead #${params.leadNumber || params.leadId} (${params.studentName}) for ${params.courseName || 'Course'} has been assigned to you.`,
        notificationType: NotificationType.INFO,
        priority: NotificationPriority.HIGH,
        relatedEntity: 'leads',
        entityId: params.leadId,
        actionUrl: `/leads?id=${params.leadId}`,
      },
    );
  }

  /**
   * Telecaller: Follow-up due or overdue
   */
  async notifyFollowupDue(params: {
    followupId: string;
    leadId: string;
    studentName: string;
    courseName?: string;
    dueTime: string;
    telecallerUserId: string;
    organizationId: string;
    branchId?: string;
  }) {
    return this.create(
      { id: params.telecallerUserId, organizationId: params.organizationId, branchId: params.branchId },
      {
        userId: params.telecallerUserId,
        title: 'Follow-up Due',
        message: `Scheduled follow-up with ${params.studentName} for ${params.courseName || 'Course'} is due at ${params.dueTime}.`,
        notificationType: NotificationType.REMINDER,
        priority: NotificationPriority.MEDIUM,
        relatedEntity: 'followups',
        entityId: params.followupId,
        actionUrl: `/leads?id=${params.leadId}`,
      },
    );
  }

  /**
   * Counselor: Qualified lead referred by telecaller
   */
  async notifyCounselorLeadReferred(params: {
    leadId: string;
    studentName: string;
    courseName: string;
    telecallerName: string;
    counselorUserId: string;
    organizationId: string;
    branchId?: string;
  }) {
    return this.create(
      { id: params.counselorUserId, organizationId: params.organizationId, branchId: params.branchId },
      {
        userId: params.counselorUserId,
        title: 'Qualified Lead Referred',
        message: `Telecaller ${params.telecallerName} referred qualified student ${params.studentName} for ${params.courseName}.`,
        notificationType: NotificationType.INFO,
        priority: NotificationPriority.HIGH,
        relatedEntity: 'counseling',
        entityId: params.leadId,
        actionUrl: `/counseling?leadId=${params.leadId}`,
      },
    );
  }

  /**
   * Counselor / Student: Meeting reminder
   */
  async notifyMeetingReminder(params: {
    meetingId: string;
    studentName: string;
    meetingTime: string;
    meetingMode: string;
    recipientUserId: string;
    organizationId: string;
    branchId?: string;
  }) {
    return this.create(
      { id: params.recipientUserId, organizationId: params.organizationId, branchId: params.branchId },
      {
        userId: params.recipientUserId,
        title: 'Meeting Reminder',
        message: `Counseling meeting scheduled with ${params.studentName} at ${params.meetingTime} (Mode: ${params.meetingMode}).`,
        notificationType: NotificationType.REMINDER,
        priority: NotificationPriority.HIGH,
        relatedEntity: 'counseling',
        entityId: params.meetingId,
        actionUrl: `/counseling?meetingId=${params.meetingId}`,
      },
    );
  }

  /**
   * Admission Executive: New admission task received
   */
  async notifyAdmissionTaskReceived(params: {
    studentName: string;
    courseName: string;
    admissionId?: string;
    admissionExecUserId: string;
    organizationId: string;
    branchId?: string;
  }) {
    return this.create(
      { id: params.admissionExecUserId, organizationId: params.organizationId, branchId: params.branchId },
      {
        userId: params.admissionExecUserId,
        title: 'New Admission Task',
        message: `Counseling completed for ${params.studentName}. Admission process task created for ${params.courseName}.`,
        notificationType: NotificationType.INFO,
        priority: NotificationPriority.HIGH,
        relatedEntity: 'admissions',
        entityId: params.admissionId || 'task',
        actionUrl: `/admissions`,
      },
    );
  }

  /**
   * Admission Executive & Student: Admission created / confirmation
   */
  async notifyAdmissionCreated(params: {
    admissionId: string;
    admissionNumber: string;
    studentName: string;
    courseName: string;
    recipientUserId: string;
    organizationId: string;
    branchId?: string;
  }) {
    return this.create(
      { id: params.recipientUserId, organizationId: params.organizationId, branchId: params.branchId },
      {
        userId: params.recipientUserId,
        title: 'Admission Created',
        message: `Admission #${params.admissionNumber} created for ${params.studentName} (Course: ${params.courseName}).`,
        notificationType: NotificationType.SUCCESS,
        priority: NotificationPriority.HIGH,
        relatedEntity: 'admissions',
        entityId: params.admissionId,
        actionUrl: `/admissions?id=${params.admissionId}`,
      },
    );
  }

  /**
   * Accountant: Fee payment received
   */
  async notifyPaymentReceived(params: {
    paymentId: string;
    receiptNumber: string;
    studentName: string;
    amount: number | string;
    accountantUserId: string;
    organizationId: string;
    branchId?: string;
  }) {
    return this.create(
      { id: params.accountantUserId, organizationId: params.organizationId, branchId: params.branchId },
      {
        userId: params.accountantUserId,
        title: 'Fee Payment Received',
        message: `Payment of ₹${params.amount} received for ${params.studentName} (Receipt #${params.receiptNumber}).`,
        notificationType: NotificationType.SUCCESS,
        priority: NotificationPriority.HIGH,
        relatedEntity: 'finance',
        entityId: params.paymentId,
        actionUrl: `/finance?receipt=${params.receiptNumber}`,
      },
    );
  }

  /**
   * Document Verification Team: New document uploaded
   */
  async notifyDocumentUploaded(params: {
    documentId: string;
    documentType: string;
    studentName: string;
    verifierUserId: string;
    organizationId: string;
    branchId?: string;
  }) {
    return this.create(
      { id: params.verifierUserId, organizationId: params.organizationId, branchId: params.branchId },
      {
        userId: params.verifierUserId,
        title: 'New Document Uploaded',
        message: `New document (${params.documentType}) uploaded for Student ${params.studentName} awaiting verification.`,
        notificationType: NotificationType.INFO,
        priority: NotificationPriority.MEDIUM,
        relatedEntity: 'students',
        entityId: params.documentId,
        actionUrl: `/students?docId=${params.documentId}`,
      },
    );
  }

  /**
   * Branch Admin: Missed follow-up escalation
   */
  async notifyMissedFollowupEscalated(params: {
    leadId: string;
    leadNumber?: string;
    studentName: string;
    delayTime: string;
    telecallerName: string;
    branchAdminUserId: string;
    organizationId: string;
    branchId?: string;
  }) {
    return this.create(
      { id: params.branchAdminUserId, organizationId: params.organizationId, branchId: params.branchId },
      {
        userId: params.branchAdminUserId,
        title: 'Escalated: Missed Follow-up',
        message: `Follow-up for Lead #${params.leadNumber || params.leadId} (${params.studentName}) is overdue by ${params.delayTime} (Staff: ${params.telecallerName}).`,
        notificationType: NotificationType.WARNING,
        priority: NotificationPriority.HIGH,
        relatedEntity: 'followups',
        entityId: params.leadId,
        actionUrl: `/leads?id=${params.leadId}`,
      },
    );
  }

  /**
   * Super Admin: Platform system alert
   */
  async notifySystemAlert(params: {
    alertTitle: string;
    branchName?: string;
    superAdminUserId: string;
    organizationId: string;
  }) {
    return this.create(
      { id: params.superAdminUserId, organizationId: params.organizationId },
      {
        userId: params.superAdminUserId,
        title: 'Platform System Alert',
        message: `System alert: ${params.alertTitle} has been detected on ${params.branchName || 'Platform'}.`,
        notificationType: NotificationType.ALERT,
        priority: NotificationPriority.HIGH,
        relatedEntity: 'system',
        actionUrl: `/system`,
      },
    );
  }

  /**
   * Quick utility to seed initial sample notifications for each role if user's inbox is empty
   */
  async seedInitialIfEmpty(authUser: any) {
    const tenancy = await this.resolveUserTenancy(authUser);
    const count = await this.prisma.notification.count({
      where: { userId: tenancy.userId },
    });

    if (count > 0) return { created: 0 };

    const samples = [
      {
        title: 'New Lead Assigned',
        message: 'Lead #LEAD-2041 (Aarav Sharma) has been assigned for Full Stack Development.',
        notificationType: NotificationType.INFO,
        priority: NotificationPriority.HIGH,
        relatedEntity: 'leads',
        entityId: 'LEAD-2041',
        actionUrl: '/leads',
      },
      {
        title: 'Upcoming Meeting Reminder',
        message: 'Counseling meeting scheduled with Student Sneha Patel at 11:30 AM (Mode: Google Meet).',
        notificationType: NotificationType.REMINDER,
        priority: NotificationPriority.HIGH,
        relatedEntity: 'counseling',
        entityId: 'MEET-812',
        actionUrl: '/counseling',
      },
      {
        title: 'Fee Payment Received',
        message: 'Payment of ₹25,000 received for Student Sneha Patel (Receipt #RCP-1049).',
        notificationType: NotificationType.SUCCESS,
        priority: NotificationPriority.MEDIUM,
        relatedEntity: 'finance',
        entityId: 'RCP-1049',
        actionUrl: '/finance',
      },
      {
        title: 'Document Verification Needed',
        message: '10th Marksheet and ID Proof uploaded for Student Sneha Patel awaiting review.',
        notificationType: NotificationType.WARNING,
        priority: NotificationPriority.MEDIUM,
        relatedEntity: 'students',
        entityId: 'DOC-501',
        actionUrl: '/students',
      },
      {
        title: 'New Admission Task',
        message: 'Counseling completed for Aarav Sharma. Admission process task created for Full Stack.',
        notificationType: NotificationType.INFO,
        priority: NotificationPriority.HIGH,
        relatedEntity: 'admissions',
        entityId: 'ADM-902',
        actionUrl: '/admissions',
      },
      {
        title: 'System Welcome & Security',
        message: 'Welcome to V-TECH Education CRM platform. Multi-factor authentication is active.',
        notificationType: NotificationType.INFO,
        priority: NotificationPriority.LOW,
        relatedEntity: 'users',
        entityId: tenancy.userId,
        actionUrl: '/users',
      },
    ];

    for (const sample of samples) {
      await this.prisma.notification.create({
        data: {
          organizationId: tenancy.organizationId,
          branchId: tenancy.branchId,
          userId: tenancy.userId,
          title: maskSensitiveData(sample.title),
          message: maskSensitiveData(sample.message),
          notificationType: sample.notificationType,
          priority: sample.priority,
          channel: NotificationChannel.IN_APP,
          status: NotificationStatus.UNREAD,
          relatedEntity: sample.relatedEntity,
          entityId: sample.entityId,
          actionUrl: sample.actionUrl,
          sentAt: new Date(),
        },
      });
    }

    return { created: samples.length };
  }

  /**
   * Helper to send lead assignment/reassignment notification to staff member(s) and emit real-time Socket.IO event
   */
  async notifyLeadAssignment(params: {
    targetUserId: string;
    organizationId: string;
    branchId?: string | null;
    leadId?: string;
    leadNumber: string;
    studentName: string;
    courseName?: string;
    assignedBy?: string;
    isReassignment?: boolean;
    batchCount?: number;
  }) {
    try {
      const isSingle = !params.batchCount || params.batchCount <= 1;
      const title = params.isReassignment ? 'Lead Reassigned' : 'New Lead Assigned';
      const courseText = params.courseName ? ` for ${params.courseName}` : '';
      const message = isSingle
        ? `New lead #${params.leadNumber} (${params.studentName})${courseText} has been assigned to you.`
        : `${params.batchCount} new leads have been assigned to you.`;

      const notification = await this.prisma.notification.create({
        data: {
          organizationId: params.organizationId,
          branchId: params.branchId || null,
          userId: params.targetUserId,
          title: maskSensitiveData(title),
          message: maskSensitiveData(message),
          notificationType: NotificationType.INFO,
          priority: NotificationPriority.HIGH,
          channel: NotificationChannel.IN_APP,
          status: NotificationStatus.UNREAD,
          relatedEntity: 'leads',
          entityId: params.leadNumber || params.leadId || null,
          actionUrl: '/modules/telecaller/leads',
          metadata: {
            leadId: params.leadId,
            leadNumber: params.leadNumber,
            studentName: params.studentName,
            courseName: params.courseName,
            assignedBy: params.assignedBy || 'Branch Admin',
          },
          sentAt: new Date(),
        },
      });

      const unreadCount = await this.prisma.notification.count({
        where: {
          userId: params.targetUserId,
          status: NotificationStatus.UNREAD,
        },
      });

      // Emit real-time notification to user's room
      this.gateway.sendToUser(params.targetUserId, 'notification:new', notification);
      this.gateway.sendToUser(params.targetUserId, 'notification:count', { count: unreadCount });

      this.logger.log(`[notifyLeadAssignment] Delivered notification ${notification.id} to user ${params.targetUserId} for lead #${params.leadNumber}`);
      return notification;
    } catch (err: any) {
      this.logger.error(`[notifyLeadAssignment] Failed to send notification: ${err.message}`, err.stack);
      return null;
    }
  }

  /**
   * Automated CRM Workflow: Welcome / Inquiry Acknowledgment WhatsApp message to prospective students
   */
  async notifyLeadWelcomeWhatsApp(params: {
    organizationId: string;
    branchId?: string;
    leadId: string;
    leadNumber?: string;
    studentName: string;
    phoneNumber: string;
    course?: string;
  }) {
    try {
      this.logger.log(`[notifyLeadWelcomeWhatsApp] Triggering automated WhatsApp welcome for lead: ${params.studentName} (${params.phoneNumber})`);

      const cleanPhone = params.phoneNumber.replace(/\D/g, '').slice(-10);
      if (!cleanPhone) {
        this.logger.warn(`[notifyLeadWelcomeWhatsApp] Invalid phone number provided: ${params.phoneNumber}`);
        return null;
      }

      return await this.whatsAppProvider.send({
        recipientId: params.leadId,
        recipientContact: params.phoneNumber,
        title: 'Welcome to V-TECH Solutions',
        message: `Hello ${params.studentName}, thank you for your interest in our ${params.course || 'educational'} programs. An academic counselor will contact you shortly.`,
        organizationId: params.organizationId,
        branchId: params.branchId,
        relatedEntity: 'lead',
        entityId: params.leadId,
        metadata: {
          templateName: 'welcome_orientation',
          templateParams: {
            '1': params.studentName || 'Student',
            '2': params.course || 'Comprehensive Training',
            '3': 'V-TECH Solutions',
          },
        },
      });
    } catch (err: any) {
      this.logger.error(`[notifyLeadWelcomeWhatsApp] Error: ${err.message}`, err.stack);
      return null;
    }
  }

  /**
   * Automated CRM Workflow: Follow-up reminder notification dispatched to student or counselor via WhatsApp
   */
  async notifyFollowupReminderWhatsApp(params: {
    organizationId: string;
    branchId?: string;
    followupId: string;
    studentName: string;
    phoneNumber: string;
    scheduledAt: Date;
    notes?: string;
    counselorName?: string;
  }) {
    try {
      this.logger.log(`[notifyFollowupReminderWhatsApp] Dispatching follow-up reminder to ${params.studentName} (${params.phoneNumber})`);

      const formattedDate = new Date(params.scheduledAt).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });

      return await this.whatsAppProvider.send({
        recipientId: params.followupId,
        recipientContact: params.phoneNumber,
        title: 'Upcoming Academic Follow-up',
        message: `Dear ${params.studentName}, this is a reminder for your scheduled discussion on ${formattedDate}.`,
        organizationId: params.organizationId,
        branchId: params.branchId,
        relatedEntity: 'followup',
        entityId: params.followupId,
        metadata: {
          templateName: 'quick_inquiry_action',
          templateParams: {
            '1': params.studentName || 'Student',
            '2': formattedDate,
            '3': params.counselorName || 'Admissions Team',
          },
        },
      });
    } catch (err: any) {
      this.logger.error(`[notifyFollowupReminderWhatsApp] Error: ${err.message}`, err.stack);
      return null;
    }
  }

  /**
   * Automated CRM Workflow: Counseling session booking confirmation dispatched via WhatsApp
   */
  async notifyCounselingBookingWhatsApp(params: {
    organizationId: string;
    branchId?: string;
    counselingId: string;
    studentName: string;
    phoneNumber: string;
    scheduledDate: Date;
    counselorName: string;
    branchName?: string;
  }) {
    try {
      this.logger.log(`[notifyCounselingBookingWhatsApp] Dispatching counseling booking confirmation to ${params.studentName} (${params.phoneNumber})`);

      const formattedDate = new Date(params.scheduledDate).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });

      return await this.whatsAppProvider.send({
        recipientId: params.counselingId,
        recipientContact: params.phoneNumber,
        title: 'Counseling Session Confirmed',
        message: `Dear ${params.studentName}, your counseling session with ${params.counselorName} has been confirmed for ${formattedDate} at ${params.branchName || 'our campus'}.`,
        organizationId: params.organizationId,
        branchId: params.branchId,
        relatedEntity: 'counseling',
        entityId: params.counselingId,
        metadata: {
          templateName: 'counseling_confirmed',
          templateParams: {
            '1': params.studentName || 'Student',
            '2': formattedDate,
            '3': params.counselorName || 'Counselor',
          },
        },
      });
    } catch (err: any) {
      this.logger.error(`[notifyCounselingBookingWhatsApp] Error: ${err.message}`, err.stack);
      return null;
    }
  }
}


