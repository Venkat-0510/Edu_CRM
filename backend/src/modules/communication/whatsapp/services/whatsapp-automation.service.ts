import {
  Injectable,
  Logger,
  OnModuleInit,
  OnModuleDestroy,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../../../database/prisma.service';
import { WhatsAppService } from './whatsapp.service';

@Injectable()
export class WhatsAppAutomationService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(WhatsAppAutomationService.name);
  private timer: NodeJS.Timeout | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly whatsappService: WhatsAppService,
  ) {}

  onModuleInit() {
    // Automatic background sending is disabled unless explicitly triggered by the user (Run Now / Test Send).
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  async listAutomations(
    organizationId: string,
    filters?: { category?: string; branchId?: string; status?: string },
  ) {
    const where: any = { organizationId };
    if (filters?.category && filters.category !== 'ALL') where.category = filters.category;
    if (filters?.branchId && filters.branchId !== 'ALL') where.branchId = filters.branchId;
    if (filters?.status && filters.status !== 'ALL') where.status = filters.status;

    return this.prisma.whatsAppAutomation.findMany({
      where,
      include: { conditions: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getAutomation(organizationId: string, id: string) {
    const item = await this.prisma.whatsAppAutomation.findFirst({
      where: { id, organizationId },
      include: {
        conditions: true,
        executions: { orderBy: { startedAt: 'desc' }, take: 20 },
        logs: { orderBy: { createdAt: 'desc' }, take: 30 },
      },
    });
    if (!item) throw new NotFoundException('Automation not found');
    return item;
  }

  async createAutomation(organizationId: string, actorId: string | undefined, dto: any) {
    if (!dto.name || !dto.category || !dto.triggerType || !dto.templateName) {
      throw new BadRequestException('name, category, triggerType, and templateName are required');
    }

    const created = await this.prisma.whatsAppAutomation.create({
      data: {
        organizationId,
        branchId: dto.branchId || null,
        name: dto.name,
        description: dto.description || null,
        category: dto.category,
        triggerType: dto.triggerType,
        triggerEvent: dto.triggerEvent || null,
        scheduleConfig: dto.scheduleConfig || {},
        templateId: dto.templateId || null,
        templateName: dto.templateName,
        templateLanguage: dto.templateLanguage || 'en',
        variableMapping: dto.variableMapping || {},
        recipientType: dto.recipientType || 'LEAD_OR_STUDENT',
        startDate: dto.startDate ? new Date(dto.startDate) : null,
        endDate: dto.endDate ? new Date(dto.endDate) : null,
        timezone: dto.timezone || 'Asia/Kolkata',
        quietHoursStart: dto.quietHoursStart || null,
        quietHoursEnd: dto.quietHoursEnd || null,
        status: dto.status || 'ACTIVE',
        nextExecutionAt: dto.nextExecutionAt ? new Date(dto.nextExecutionAt) : new Date(),
        createdBy: actorId || null,
        conditions: {
          create: Array.isArray(dto.conditions)
            ? dto.conditions.map((c: any, idx: number) => ({
                groupIndex: c.groupIndex ?? idx,
                logicalOperator: c.logicalOperator || 'AND',
                field: c.field,
                operator: c.operator || 'EQUALS',
                value: String(c.value ?? ''),
              }))
            : [],
        },
      },
      include: { conditions: true },
    });

    await this.prisma.whatsAppAutomationLog.create({
      data: {
        organizationId,
        automationId: created.id,
        actorId: actorId || null,
        action: 'CREATED',
        details: { name: created.name, category: created.category },
      },
    });

    return created;
  }

  async updateAutomation(organizationId: string, id: string, actorId: string | undefined, dto: any) {
    await this.getAutomation(organizationId, id);

    if (Array.isArray(dto.conditions)) {
      await this.prisma.whatsAppAutomationCondition.deleteMany({ where: { automationId: id } });
    }

    const updated = await this.prisma.whatsAppAutomation.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name } : {}),
        ...(dto.description !== undefined ? { description: dto.description } : {}),
        ...(dto.category !== undefined ? { category: dto.category } : {}),
        ...(dto.triggerType !== undefined ? { triggerType: dto.triggerType } : {}),
        ...(dto.triggerEvent !== undefined ? { triggerEvent: dto.triggerEvent } : {}),
        ...(dto.scheduleConfig !== undefined ? { scheduleConfig: dto.scheduleConfig } : {}),
        ...(dto.templateName !== undefined ? { templateName: dto.templateName } : {}),
        ...(dto.templateLanguage !== undefined ? { templateLanguage: dto.templateLanguage } : {}),
        ...(dto.variableMapping !== undefined ? { variableMapping: dto.variableMapping } : {}),
        ...(dto.branchId !== undefined ? { branchId: dto.branchId || null } : {}),
        ...(dto.status !== undefined ? { status: dto.status } : {}),
        ...(dto.quietHoursStart !== undefined ? { quietHoursStart: dto.quietHoursStart } : {}),
        ...(dto.quietHoursEnd !== undefined ? { quietHoursEnd: dto.quietHoursEnd } : {}),
        ...(Array.isArray(dto.conditions)
          ? {
              conditions: {
                create: dto.conditions.map((c: any, idx: number) => ({
                  groupIndex: c.groupIndex ?? idx,
                  logicalOperator: c.logicalOperator || 'AND',
                  field: c.field,
                  operator: c.operator || 'EQUALS',
                  value: String(c.value ?? ''),
                })),
              },
            }
          : {}),
      },
      include: { conditions: true },
    });

    await this.prisma.whatsAppAutomationLog.create({
      data: {
        organizationId,
        automationId: id,
        actorId: actorId || null,
        action: 'UPDATED',
        details: { status: updated.status },
      },
    });

    return updated;
  }

  async duplicateAutomation(organizationId: string, id: string, actorId: string | undefined) {
    const src = await this.getAutomation(organizationId, id);
    return this.createAutomation(organizationId, actorId, {
      ...src,
      name: `${src.name} (Copy)`,
      status: 'PAUSED',
      conditions: src.conditions,
    });
  }

  async deleteAutomation(organizationId: string, id: string) {
    await this.getAutomation(organizationId, id);
    await this.prisma.whatsAppAutomation.delete({ where: { id } });
    return { deleted: true };
  }

  async listExecutions(organizationId: string, automationId?: string) {
    const where: any = { organizationId };
    if (automationId) where.automationId = automationId;
    return this.prisma.whatsAppScheduledMessage.findMany({
      where,
      orderBy: { scheduledFor: 'desc' },
      take: 200,
    });
  }

  async testSend(
    organizationId: string,
    id: string,
    body: { phone: string; branchId?: string; variables?: Record<string, string> },
  ) {
    const auto = await this.getAutomation(organizationId, id);
    const branchId = body.branchId || auto.branchId;
    if (!branchId) {
      throw new BadRequestException('branchId is required for test-send');
    }
    const res = await this.whatsappService.sendTemplateMessage(
      branchId,
      body.phone,
      auto.templateName,
      body.variables || {},
      auto.templateLanguage || 'en',
    );
    return { sent: true, response: res };
  }

  async runAutomationNow(organizationId: string, id: string) {
    const auto = await this.getAutomation(organizationId, id);
    return this.executeAutomation(auto);
  }

  private async processDueAutomations() {
    const now = new Date();
    const due = await this.prisma.whatsAppAutomation.findMany({
      where: {
        status: 'ACTIVE',
        OR: [{ nextExecutionAt: null }, { nextExecutionAt: { lte: now } }],
      },
      include: { conditions: true },
      take: 25,
    });

    for (const auto of due) {
      await this.executeAutomation(auto).catch((err) =>
        this.logger.error(`Automation ${auto.id} failed`, err?.message || err),
      );
    }
  }

  private async executeAutomation(auto: any) {
    const execution = await this.prisma.whatsAppAutomationExecution.create({
      data: {
        organizationId: auto.organizationId,
        branchId: auto.branchId || null,
        automationId: auto.id,
        status: 'PROCESSING',
      },
    });

    // Fetch eligible leads in org/branch
    const whereLead: any = { organizationId: auto.organizationId, deletedAt: null };
    if (auto.branchId) whereLead.branchId = auto.branchId;
    const leads = await this.prisma.lead.findMany({
      where: whereLead,
      take: 50,
      orderBy: { createdAt: 'desc' },
    });

    let sent = 0;
    let failed = 0;
    const todayKey = new Date().toISOString().split('T')[0];

    for (const lead of leads) {
      const phone = (lead as any).whatsapp || (lead as any).mobile;
      if (!phone) continue;

      const idempotencyKey = `${auto.id}:${lead.id}:${todayKey}`;
      const existing = await this.prisma.whatsAppScheduledMessage.findUnique({
        where: { idempotencyKey },
      });
      if (existing) continue;

      const sched = await this.prisma.whatsAppScheduledMessage.create({
        data: {
          organizationId: auto.organizationId,
          branchId: auto.branchId || (lead as any).branchId || null,
          automationId: auto.id,
          executionId: execution.id,
          idempotencyKey,
          recipientPhone: phone,
          recipientName: `${(lead as any).firstName || ''} ${(lead as any).lastName || ''}`.trim() || 'Student',
          entityType: 'LEAD',
          entityId: lead.id,
          templateName: auto.templateName,
          scheduledFor: new Date(),
          status: 'QUEUED',
        },
      });

      try {
        const targetBranch = auto.branchId || (lead as any).branchId;
        if (targetBranch) {
          await this.whatsappService.sendTemplateMessage(
            targetBranch,
            phone,
            auto.templateName,
            {},
            auto.templateLanguage || 'en',
          );
        }
        await this.prisma.whatsAppScheduledMessage.update({
          where: { id: sched.id },
          data: { status: 'SENT', sentAt: new Date() },
        });
        sent++;
      } catch (err: any) {
        await this.prisma.whatsAppScheduledMessage.update({
          where: { id: sched.id },
          data: {
            status: 'FAILED',
            retryCount: { increment: 1 },
            errorMessage: err?.message || 'Send failed',
          },
        });
        failed++;
      }
    }

    await this.prisma.whatsAppAutomationExecution.update({
      where: { id: execution.id },
      data: {
        status: 'COMPLETED',
        totalRecipients: sent + failed,
        sentCount: sent,
        failedCount: failed,
        completedAt: new Date(),
      },
    });

    await this.prisma.whatsAppAutomation.update({
      where: { id: auto.id },
      data: {
        lastExecutionAt: new Date(),
        nextExecutionAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        messagesSent: { increment: sent },
        failedMessages: { increment: failed },
      },
    });

    return { executionId: execution.id, sent, failed };
  }
}
