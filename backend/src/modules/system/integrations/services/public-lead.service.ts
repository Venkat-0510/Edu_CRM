import { Injectable, BadRequestException, ForbiddenException, NotFoundException, Optional } from '@nestjs/common';
import { PrismaService } from '../../../../database/prisma.service';
import { PublicCreateLeadDto } from '../dto/public-create-lead.dto';
import { DashboardEventsService } from '../../../../websocket/dashboard-events.service';

@Injectable()
export class PublicLeadService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly dashboardEvents?: DashboardEventsService,
  ) {}

  /**
   * Submit lead via Public Lead API (API Key Authenticated)
   */
  async submitPublicLead(apiKeyRecord: any, dto: PublicCreateLeadDto) {
    const organizationId = apiKeyRecord.organizationId;
    if (!organizationId) {
      throw new ForbiddenException('Invalid API Key: Organization context not found');
    }

    // 1. Resolve Branch
    let targetBranchId: string | null = null;

    if (dto.branchCode && dto.branchCode.trim()) {
      const cleanCode = dto.branchCode.trim().toUpperCase();
      const branch = await this.prisma.branch.findFirst({
        where: {
          organizationId,
          branchCode: { equals: cleanCode, mode: 'insensitive' },
          deletedAt: null,
        },
      });

      if (!branch) {
        throw new ForbiddenException(`Branch code '${cleanCode}' is invalid or does not belong to your organization`);
      }
      targetBranchId = branch.id;
    } else if (apiKeyRecord.branchId) {
      targetBranchId = apiKeyRecord.branchId;
    } else {
      // Find default main branch of the organization
      const defaultBranch = await this.prisma.branch.findFirst({
        where: { organizationId, deletedAt: null },
        orderBy: { createdAt: 'asc' },
      });
      if (!defaultBranch) {
        throw new BadRequestException('No valid branch configured for this organization');
      }
      targetBranchId = defaultBranch.id;
    }

    // 2. Validate & Sanitize Input
    const cleanMobile = (dto.mobile || '').trim().replace(/\D/g, '');
    if (!cleanMobile || cleanMobile.length < 10) {
      throw new BadRequestException('Mobile number must contain at least 10 valid digits');
    }

    const cleanEmail = dto.email ? dto.email.trim().toLowerCase() : null;
    const course = (dto.course || dto.interestedCourse || '').trim();
    if (!course) {
      throw new BadRequestException('Course name is required');
    }

    const source = (dto.source || 'Website').trim();

    // 3. Organization-Aware Duplicate Check
    const existingLead = await this.prisma.lead.findFirst({
      where: {
        organizationId,
        mobile: cleanMobile,
        deletedAt: null,
      },
    });

    if (existingLead) {
      return {
        success: false,
        message: 'Duplicate lead',
        data: {
          existingLeadId: existingLead.id,
          leadNumber: existingLead.leadNumber,
        },
      };
    }

    // 4. Resolve System/Admin User ID for `createdBy` relational integrity
    let systemUserId = apiKeyRecord.createdBy;
    if (!systemUserId) {
      const adminUser = await this.prisma.user.findFirst({
        where: { organizationId, status: 'ACTIVE', deletedAt: null },
        orderBy: { createdAt: 'asc' },
      });
      if (!adminUser) {
        throw new BadRequestException('No active user found in organization to record lead creation');
      }
      systemUserId = adminUser.id;
    }

    // 5. Generate Lead Number & Save Transactionally
    const result = await this.prisma.$transaction(async (tx) => {
      const totalCount = await tx.lead.count({ where: { organizationId } });
      const leadNumber = `LEAD-${1001 + totalCount}`;

      const lead = await tx.lead.create({
        data: {
          organizationId,
          branchId: targetBranchId!,
          leadNumber,
          firstName: dto.firstName.trim(),
          lastName: dto.lastName ? dto.lastName.trim() : null,
          mobile: cleanMobile,
          email: cleanEmail,
          interestedCourse: course,
          remarks: dto.message ? dto.message.trim() : null,
          leadSource: source,
          status: 'Open',
          createdBy: systemUserId,
        },
      });

      // Audit Log for Public API Ingestion
      await tx.leadAuditLog.create({
        data: {
          userId: systemUserId,
          organizationId,
          branchId: targetBranchId!,
          action: 'Public API Lead Ingested',
          leadId: lead.id,
          details: {
            source,
            apiKeyPrefix: apiKeyRecord.keyPrefix,
            branchCode: dto.branchCode || null,
          },
        },
      });

      return {
        success: true,
        message: 'Lead created successfully',
        data: {
          leadId: lead.id,
          leadNumber: lead.leadNumber,
          organizationId: lead.organizationId,
          branchId: lead.branchId,
        },
      };
    });

    this.dashboardEvents?.emitInvalidation({
      event: 'lead.created',
      organizationId,
      branchId: targetBranchId!,
    });

    return result;
  }

  /**
   * Generic Webhook Ingestion Engine
   */
  async processWebhook(provider: string, payload: any, headers: any, requestId?: string) {
    const cleanProvider = (provider || 'website').toLowerCase();

    // Idempotency check via external_event_id / payload reference
    const externalEventId = payload?.id || payload?.event_id || payload?.lead_id || requestId || null;

    if (externalEventId) {
      const existingLog = await this.prisma.webhookLog.findFirst({
        where: {
          provider: cleanProvider,
          externalEventId: String(externalEventId),
          status: 'SUCCESS',
        },
      });

      if (existingLog) {
        return {
          success: true,
          message: 'Webhook event already processed (Idempotent execution)',
          data: {
            webhookLogId: existingLog.id,
            externalEventId,
            status: 'DUPLICATE',
          },
        };
      }
    }

    // Extract API key from headers
    const apiKey = headers['x-api-key'] || headers['x-api-token'] || payload?.api_key || null;
    if (!apiKey) {
      throw new BadRequestException('Webhook requires X-API-Key authentication');
    }

    const keyHash = require('crypto').createHash('sha256').update(apiKey.trim()).digest('hex');
    const apiKeyRecord = await this.prisma.apiKey.findFirst({
      where: { keyHash, status: 'ACTIVE' },
    });

    if (!apiKeyRecord) {
      throw new ForbiddenException('Invalid or inactive webhook API key');
    }

    // Normalize incoming payload to lead DTO
    const dto: PublicCreateLeadDto = {
      firstName: payload?.firstName || payload?.first_name || payload?.full_name?.split(' ')[0] || 'Web',
      lastName: payload?.lastName || payload?.last_name || payload?.full_name?.split(' ').slice(1).join(' ') || 'Lead',
      mobile: payload?.mobile || payload?.phone || payload?.phone_number || payload?.contact || '',
      email: payload?.email || payload?.email_address || null,
      course: payload?.course || payload?.interested_course || payload?.program || 'General Inquiry',
      message: payload?.message || payload?.remarks || payload?.notes || null,
      source: payload?.source || `${cleanProvider.toUpperCase()}_WEBHOOK`,
      branchCode: payload?.branchCode || payload?.branch_code || null,
    };

    try {
      const result = await this.submitPublicLead(apiKeyRecord, dto);

      // Log webhook event
      await this.prisma.webhookLog.create({
        data: {
          organizationId: apiKeyRecord.organizationId,
          integrationId: apiKeyRecord.integrationId || null,
          provider: cleanProvider,
          eventType: payload?.event || 'lead.created',
          requestId: requestId || null,
          externalEventId: externalEventId ? String(externalEventId) : null,
          payload: typeof payload === 'object' ? payload : { raw: payload },
          status: result.success ? 'SUCCESS' : 'DUPLICATE',
          processedAt: new Date(),
        },
      });

      return result;
    } catch (err: any) {
      await this.prisma.webhookLog.create({
        data: {
          organizationId: apiKeyRecord.organizationId,
          integrationId: apiKeyRecord.integrationId || null,
          provider: cleanProvider,
          eventType: payload?.event || 'lead.created',
          requestId: requestId || null,
          externalEventId: externalEventId ? String(externalEventId) : null,
          payload: typeof payload === 'object' ? payload : { raw: payload },
          status: 'FAILED',
          errorMessage: err.message || 'Webhook lead creation failed',
          processedAt: new Date(),
        },
      }).catch(() => null);

      throw err;
    }
  }
}
