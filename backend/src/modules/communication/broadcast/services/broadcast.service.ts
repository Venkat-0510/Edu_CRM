import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../../../database/prisma.service';
import { WhatsAppService } from '../../whatsapp/services/whatsapp.service';
import { BroadcastAudienceService } from './broadcast-audience.service';
import { BroadcastQueueService } from './broadcast-queue.service';
import { CreateBroadcastDto, UpdateBroadcastDto } from '../dto/broadcast.dto';

@Injectable()
export class BroadcastService {
  private readonly logger = new Logger(BroadcastService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly whatsAppService: WhatsAppService,
    private readonly audienceService: BroadcastAudienceService,
    private readonly queueService: BroadcastQueueService,
  ) {}

  /**
   * Helper to verify multi-tenant access to a campaign
   */
  private async findAndAuthorizeCampaign(id: string, organizationId: string, authorizedBranchId?: string | null) {
    const campaign = await this.prisma.broadcastCampaign.findUnique({
      where: { id },
      include: {
        branch: { select: { id: true, branchName: true, branchCode: true } },
        createdUser: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    });

    if (!campaign || campaign.organizationId !== organizationId) {
      throw new NotFoundException(`Broadcast campaign with ID ${id} not found.`);
    }

    if (
      authorizedBranchId &&
      authorizedBranchId !== 'all' &&
      authorizedBranchId !== 'branch-all' &&
      campaign.branchId &&
      campaign.branchId !== authorizedBranchId
    ) {
      throw new ForbiddenException('Access denied: Campaign belongs to another branch.');
    }

    return campaign;
  }

  /**
   * Create a new draft broadcast campaign
   */
  async createCampaign(
    organizationId: string,
    authorizedBranchId: string | null,
    userId: string,
    dto: CreateBroadcastDto,
  ) {
    this.logger.log(`Creating broadcast campaign "${dto.name}" for org: ${organizationId}`);

    const targetBranchId =
      authorizedBranchId && authorizedBranchId !== 'all' && authorizedBranchId !== 'branch-all'
        ? authorizedBranchId
        : dto.branchId && dto.branchId !== 'all' && dto.branchId !== 'branch-all'
        ? dto.branchId
        : null;

    let verifiedBranchId: string | null = null;
    if (targetBranchId) {
      const b = await this.prisma.branch.findFirst({
        where: { id: targetBranchId, organizationId, deletedAt: null },
        select: { id: true },
      });
      if (!b) {
        throw new ForbiddenException('Selected branch does not belong to your organization');
      }
      verifiedBranchId = b.id;
    }

    // Resolve initial audience size
    const audienceFilterData = {
      ...(dto.audienceFilter || {}),
      templateVariables: {
        ...((dto.audienceFilter as any)?.templateVariables || {}),
        ...(dto.parameterMapping || {}),
      },
    };

    const audience = await this.audienceService.resolveAudience(
      organizationId,
      verifiedBranchId,
      audienceFilterData,
    );

    const campaign = await this.prisma.broadcastCampaign.create({
      data: {
        organizationId,
        branchId: verifiedBranchId,
        name: dto.name.trim(),
        description: dto.description?.trim() || null,
        status: 'DRAFT',
        campaignCategory: dto.campaignCategory || 'MARKETING',
        templateId: dto.templateId,
        templateNameSnapshot: dto.templateNameSnapshot || dto.templateId,
        templateLanguage: dto.templateLanguage || 'en',
        templateCategorySnapshot: dto.templateCategorySnapshot || 'MARKETING',
        audienceFilter: audienceFilterData as any,
        totalRecipients: audience.eligibleRecipients.length,
        createdBy: userId || null,
      },
      include: {
        branch: { select: { id: true, branchName: true } },
      },
    });

    return {
      success: true,
      data: campaign,
      audienceSummary: {
        matched: audience.totalMatched,
        eligible: audience.eligibleRecipients.length,
        excluded: audience.excludedRecipients.length,
        duplicatesRemoved: audience.duplicatesRemoved,
      },
    };
  }

  /**
   * Update an existing draft campaign
   */
  async updateCampaign(
    id: string,
    organizationId: string,
    authorizedBranchId: string | null,
    dto: UpdateBroadcastDto,
  ) {
    const campaign = await this.findAndAuthorizeCampaign(id, organizationId, authorizedBranchId);

    if (campaign.status !== 'DRAFT') {
      throw new BadRequestException(`Campaign cannot be edited in "${campaign.status}" status. Only DRAFT campaigns can be modified.`);
    }

    let totalRecipients = campaign.totalRecipients;
    let audienceFilterData = undefined;
    if (dto.audienceFilter || dto.parameterMapping) {
      const baseFilter = (dto.audienceFilter || campaign.audienceFilter || {}) as any;
      audienceFilterData = {
        ...baseFilter,
        templateVariables: {
          ...(baseFilter.templateVariables || {}),
          ...(dto.parameterMapping || {}),
        },
      };
      const audience = await this.audienceService.resolveAudience(
        organizationId,
        authorizedBranchId,
        audienceFilterData,
      );
      totalRecipients = audience.eligibleRecipients.length;
    }

    const updated = await this.prisma.broadcastCampaign.update({
      where: { id },
      data: {
        ...(dto.name ? { name: dto.name.trim() } : {}),
        ...(dto.description !== undefined ? { description: dto.description?.trim() || null } : {}),
        ...(dto.campaignCategory ? { campaignCategory: dto.campaignCategory } : {}),
        ...(dto.templateId ? { templateId: dto.templateId } : {}),
        ...(dto.templateNameSnapshot ? { templateNameSnapshot: dto.templateNameSnapshot } : {}),
        ...(dto.templateLanguage ? { templateLanguage: dto.templateLanguage } : {}),
        ...(dto.templateCategorySnapshot ? { templateCategorySnapshot: dto.templateCategorySnapshot } : {}),
        ...(audienceFilterData ? { audienceFilter: audienceFilterData, totalRecipients } : {}),
      },
      include: {
        branch: { select: { id: true, branchName: true } },
      },
    });

    return { success: true, data: updated };
  }

  /**
   * List campaigns with pagination, status filters, and search
   */
  async getCampaigns(
    organizationId: string,
    authorizedBranchId: string | null,
    query: {
      page?: number;
      limit?: number;
      search?: string;
      status?: string;
      branchId?: string;
    } = {},
  ) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.max(1, Math.min(100, Number(query.limit) || 10));
    const skip = (page - 1) * limit;

    const where: any = { organizationId };

    // Branch isolation
    if (authorizedBranchId && authorizedBranchId !== 'all' && authorizedBranchId !== 'branch-all') {
      where.branchId = authorizedBranchId;
    } else if (query.branchId && query.branchId !== 'all' && query.branchId !== 'branch-all') {
      where.branchId = query.branchId;
    }

    // Status filter
    if (query.status && query.status !== 'ALL') {
      where.status = query.status;
    }

    // Search by campaign name
    if (query.search && query.search.trim()) {
      where.name = { contains: query.search.trim(), mode: 'insensitive' };
    }

    const [total, items] = await Promise.all([
      this.prisma.broadcastCampaign.count({ where }),
      this.prisma.broadcastCampaign.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          branch: { select: { id: true, branchName: true, branchCode: true } },
          createdUser: { select: { id: true, firstName: true, lastName: true } },
        },
      }),
    ]);

    return {
      success: true,
      data: items,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  /**
   * Overview statistics across all database records
   */
  async getOverviewStats(organizationId: string, authorizedBranchId: string | null) {
    const whereCampaign: any = { organizationId };
    const whereRecipient: any = { organizationId };

    if (authorizedBranchId && authorizedBranchId !== 'all' && authorizedBranchId !== 'branch-all') {
      whereCampaign.branchId = authorizedBranchId;
      whereRecipient.branchId = authorizedBranchId;
    }

    const [totalCampaigns, recipientStats] = await Promise.all([
      this.prisma.broadcastCampaign.count({ where: whereCampaign }),
      this.prisma.broadcastRecipient.groupBy({
        by: ['status'],
        where: whereRecipient,
        _count: { id: true },
      }),
    ]);

    let messagesSent = 0;
    let messagesDelivered = 0;
    let messagesRead = 0;
    let messagesFailed = 0;

    for (const row of recipientStats) {
      const count = row._count.id;
      if (row.status === 'SENT') messagesSent += count;
      else if (row.status === 'DELIVERED') messagesDelivered += count;
      else if (row.status === 'READ') messagesRead += count;
      else if (row.status === 'FAILED') messagesFailed += count;
    }

    return {
      success: true,
      data: {
        totalCampaigns,
        messagesSent,
        messagesDelivered,
        messagesRead,
        messagesFailed,
      },
    };
  }

  /**
   * Get single campaign by ID with full details
   */
  async getCampaignById(id: string, organizationId: string, authorizedBranchId: string | null) {
    const campaign = await this.findAndAuthorizeCampaign(id, organizationId, authorizedBranchId);
    return { success: true, data: campaign };
  }

  /**
   * Validate campaign parameters, credentials, and audience prior to launch
   */
  async validateCampaign(id: string, organizationId: string, authorizedBranchId: string | null) {
    const campaign = await this.findAndAuthorizeCampaign(id, organizationId, authorizedBranchId);

    const warnings: string[] = [];
    const errors: string[] = [];

    // 1. Verify WhatsApp Integration scoped to organization
    const integrationBranch = campaign.branchId || authorizedBranchId || undefined;
    const integration = await this.whatsAppService.getIntegration(integrationBranch || undefined, organizationId);

    if (!integration || integration.status !== 'CONNECTED' || !integration.phoneNumberId || (!integration.accessToken && !integration.hasAccessToken)) {
      errors.push('WhatsApp Business API integration is not connected for this branch. Please configure credentials in Settings.');
    }

    // 1b. Verify Meta template approval and synchronization status
    if (typeof this.whatsAppService.validateTemplateForSending === 'function') {
      try {
        const filterObj: any = campaign.audienceFilter || {};
        this.whatsAppService.validateTemplateForSending(
          integration?.branchId || integrationBranch || '',
          campaign.templateNameSnapshot || campaign.templateId,
          filterObj.templateVariables || { '1': 'Sample', '2': 'Course', '3': 'Branch' },
        );
      } catch (tplErr: any) {
        if (!String(tplErr.message || '').includes('Missing required template variable')) {
          errors.push(tplErr.message);
        }
      }
    }

    // 2. Validate Audience
    const audience = await this.audienceService.resolveAudience(
      organizationId,
      campaign.branchId,
      campaign.audienceFilter || {},
    );

    if (audience.eligibleRecipients.length === 0) {
      errors.push('No eligible recipients found matching the audience filters.');
    }

    if (audience.excludedRecipients.some((r) => r.reason === 'OPTED_OUT')) {
      const optOutCount = audience.excludedRecipients.filter((r) => r.reason === 'OPTED_OUT').length;
      warnings.push(`${optOutCount} contact(s) were excluded because they opted out of WhatsApp messages.`);
    }

    if (audience.duplicatesRemoved > 0) {
      warnings.push(`${audience.duplicatesRemoved} duplicate contact number(s) were automatically removed from the audience.`);
    }

    // 3. Render Sample Message
    const sampleRecipient = audience.eligibleRecipients[0] || {
      recipientName: 'Student Name',
      course: 'Selected Course',
      branchName: campaign.branch?.branchName || 'Main Campus',
    };

    const sampleParams = {
      '1': sampleRecipient.recipientName,
      '2': sampleRecipient.course || 'Course',
      '3': sampleRecipient.branchName || 'V-TECH Solutions',
    };

    const isValid = errors.length === 0;

    return {
      success: true,
      data: {
        isValid,
        errors,
        warnings,
        eligibleCount: audience.eligibleRecipients.length,
        excludedCount: audience.excludedRecipients.length,
        duplicatesRemoved: audience.duplicatesRemoved,
        sampleRendered: {
          templateName: campaign.templateNameSnapshot,
          parameters: sampleParams,
        },
      },
    };
  }

  /**
   * Helper to resolve rendered template parameters for a recipient
   */
  private resolveRecipientTemplateParams(
    recipient: any,
    configuredMappings: Record<string, string>,
    fallbackBranchName: string,
  ): Record<string, string> {
    const renderedParams: Record<string, string> = {};
    const effectiveBranch = recipient.branchName || fallbackBranchName || 'V-TECH Solutions';
    const effectiveName = recipient.recipientName || 'Valued Student';
    const effectiveCourse = recipient.course || 'Course Details';
    const effectivePhone = recipient.phoneNumber || '';
    const effectiveEmail = recipient.email || '';
    const effectiveCity = recipient.city || '';
    const effectiveLeadNumber = recipient.leadNumber || '';
    const effectiveStatus = recipient.status || '';

    if (Object.keys(configuredMappings).length > 0) {
      for (const [key, rawMapping] of Object.entries(configuredMappings)) {
        const mapping = String(rawMapping || '').trim();
        const lower = mapping.toLowerCase();

        if (
          lower === '{{name}}' || lower === 'name' || lower === '{{student_name}}' || lower === 'student_name' || lower === 'recipientname' ||
          lower === '{{lead.name}}' || lower === 'lead.name'
        ) {
          renderedParams[key] = effectiveName;
        } else if (
          lower === '{{course}}' || lower === 'course' || lower === 'courseinterest' || lower === 'interestedcourse' ||
          lower === '{{lead.course}}' || lower === 'lead.course'
        ) {
          renderedParams[key] = effectiveCourse;
        } else if (
          lower === '{{branch}}' || lower === 'branch' || lower === 'branchname' ||
          lower === '{{branch.name}}' || lower === 'branch.name' ||
          lower === '{{organization.name}}' || lower === 'organization.name'
        ) {
          renderedParams[key] = effectiveBranch;
        } else if (
          lower === '{{phone}}' || lower === 'phone' || lower === 'phonenumber' ||
          lower === '{{lead.phone}}' || lower === 'lead.phone'
        ) {
          renderedParams[key] = effectivePhone;
        } else if (lower === '{{email}}' || lower === 'email' || lower === '{{lead.email}}' || lower === 'lead.email') {
          renderedParams[key] = effectiveEmail;
        } else if (lower === '{{city}}' || lower === 'city') {
          renderedParams[key] = effectiveCity;
        } else if (lower === '{{leadnumber}}' || lower === '{{lead_number}}' || lower === 'leadnumber' || lower === 'lead_number') {
          renderedParams[key] = effectiveLeadNumber;
        } else if (lower === '{{status}}' || lower === 'status' || lower === 'leadstatus') {
          renderedParams[key] = effectiveStatus;
        } else if (recipient.customAttributes && typeof recipient.customAttributes === 'object') {
          // Check if mapping matches any key in customAttributes (case-insensitive)
          const customKey = Object.keys(recipient.customAttributes).find(
            (k) => k.toLowerCase() === lower || `{{${k.toLowerCase()}}}` === lower,
          );
          if (customKey && recipient.customAttributes[customKey] !== undefined) {
            renderedParams[key] = String(recipient.customAttributes[customKey]);
          } else {
            renderedParams[key] = mapping
              .replace(/\{\{\s*(name|student_name|lead\.name)\s*\}\}/gi, effectiveName)
              .replace(/\{\{\s*(course|courseinterest|interestedcourse|lead\.course)\s*\}\}/gi, effectiveCourse)
              .replace(/\{\{\s*(branch|branchname|branch\.name|organization\.name)\s*\}\}/gi, effectiveBranch)
              .replace(/\{\{\s*(phone|phonenumber|lead\.phone)\s*\}\}/gi, effectivePhone)
              .replace(/\{\{\s*(email|lead\.email)\s*\}\}/gi, effectiveEmail)
              .replace(/\{\{\s*city\s*\}\}/gi, effectiveCity)
              .replace(/\{\{\s*(leadnumber|lead_number)\s*\}\}/gi, effectiveLeadNumber)
              .replace(/\{\{\s*(status|leadstatus)\s*\}\}/gi, effectiveStatus);
          }
        } else {
          renderedParams[key] = mapping
            .replace(/\{\{\s*(name|student_name|lead\.name)\s*\}\}/gi, effectiveName)
            .replace(/\{\{\s*(course|courseinterest|interestedcourse|lead\.course)\s*\}\}/gi, effectiveCourse)
            .replace(/\{\{\s*(branch|branchname|branch\.name|organization\.name)\s*\}\}/gi, effectiveBranch)
            .replace(/\{\{\s*(phone|phonenumber|lead\.phone)\s*\}\}/gi, effectivePhone)
            .replace(/\{\{\s*(email|lead\.email)\s*\}\}/gi, effectiveEmail)
            .replace(/\{\{\s*city\s*\}\}/gi, effectiveCity)
            .replace(/\{\{\s*(leadnumber|lead_number)\s*\}\}/gi, effectiveLeadNumber)
            .replace(/\{\{\s*(status|leadstatus)\s*\}\}/gi, effectiveStatus);
        }
      }
    } else {
      renderedParams['1'] = effectiveName;
      renderedParams['2'] = effectiveCourse;
      renderedParams['3'] = effectiveBranch;
    }
    return renderedParams;
  }

  /**
   * Launch campaign: Snapshot recipients into PostgreSQL, enqueue messages, and initiate worker
   */
  async launchCampaign(
    id: string,
    organizationId: string,
    authorizedBranchId: string | null,
    userId: string,
  ) {
    const campaign = await this.findAndAuthorizeCampaign(id, organizationId, authorizedBranchId);

    if (campaign.status === 'PROCESSING' || campaign.status === 'QUEUED') {
      throw new BadRequestException('This campaign is already queued or actively processing.');
    }

    if (campaign.status === 'COMPLETED' || campaign.status === 'COMPLETED_WITH_ERRORS') {
      throw new BadRequestException('A completed campaign cannot be re-launched. Please duplicate it to create a new draft.');
    }

    // Validate WhatsApp integration connection and Meta template approval before launching
    const validation = await this.validateCampaign(id, organizationId, authorizedBranchId);
    if (!validation.data?.isValid) {
      throw new BadRequestException(
        `Cannot launch campaign: ${validation.data?.errors?.join(' ') || 'Pre-flight validation failed.'}`,
      );
    }

    // Resolve fresh audience
    const audience = await this.audienceService.resolveAudience(
      organizationId,
      campaign.branchId,
      campaign.audienceFilter || {},
    );

    if (audience.eligibleRecipients.length === 0) {
      throw new BadRequestException('Cannot launch campaign: Zero eligible recipients found.');
    }

    // Delete any existing stale recipient records if this draft was previously prepared
    await this.prisma.broadcastRecipient.deleteMany({
      where: { campaignId: id },
    });

    const filterObj: any = campaign.audienceFilter || {};
    const configuredMappings: Record<string, string> = filterObj.templateVariables || {};

    // If requested, optionally auto-register uploaded Excel contacts as CRM leads
    if (filterObj.saveAsLeads) {
      for (const r of audience.eligibleRecipients) {
        if (!r.contactId) {
          try {
            const raw10 = r.phoneNumber.replace(/\D/g, '').slice(-10);
            const existingLead = await this.prisma.lead.findFirst({
              where: {
                organizationId,
                mobile: raw10,
                deletedAt: null,
              },
            });
            if (existingLead) {
              r.contactId = existingLead.id;
            } else {
              const nameParts = (r.recipientName || 'Student').trim().split(/\s+/);
              const firstName = nameParts[0] || 'Student';
              const lastName = nameParts.slice(1).join(' ') || undefined;
              const newLead = await (this.prisma as any).lead.create({
                data: {
                  organizationId,
                  branchId: r.branchId || campaign.branchId || undefined,
                  leadNumber: `LEAD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
                  firstName,
                  lastName: lastName || '',
                  mobile: raw10,
                  whatsapp: r.phoneNumber,
                  interestedCourse: r.course || 'General',
                  leadSource: 'EXCEL_BROADCAST',
                  status: 'NEW',
                },
              });
              r.contactId = newLead.id;
            }
          } catch (leadErr: any) {
            this.logger.warn(`Could not save uploaded contact as lead: ${leadErr.message}`);
          }
        }
      }
    }

    // Create recipient records in bulk with resolved template parameter values
    const recipientData = audience.eligibleRecipients.map((r) => {
      const renderedParams = this.resolveRecipientTemplateParams(
        r,
        configuredMappings,
        campaign.branch?.branchName || 'V-TECH Solutions',
      );

      return {
        campaignId: id,
        organizationId,
        branchId: r.branchId || campaign.branchId || null,
        contactId: r.contactId || null,
        phoneNumber: r.phoneNumber,
        recipientName: r.recipientName,
        consentSnapshot: true,
        status: 'QUEUED',
        renderedTemplateParameters: renderedParams,
      };
    });

    await this.prisma.broadcastRecipient.createMany({
      data: recipientData,
    });

    // Update campaign status to QUEUED
    const updatedCampaign = await this.prisma.broadcastCampaign.update({
      where: { id },
      data: {
        status: 'QUEUED',
        totalRecipients: recipientData.length,
        queuedCount: recipientData.length,
        sentCount: 0,
        deliveredCount: 0,
        readCount: 0,
        failedCount: 0,
        cancelledCount: 0,
        startedAt: new Date(),
        completedAt: null,
      },
    });

    this.logger.log(`Campaign ${id} (${campaign.name}) launched with ${recipientData.length} queued recipients.`);

    // Enqueue background processing
    await this.queueService.processCampaign(id);

    return {
      success: true,
      message: 'Campaign launched successfully and queued for background dispatch.',
      data: updatedCampaign,
    };
  }

  /**
   * Schedule campaign for future delivery (or immediately if time is in past/now)
   */
  async scheduleCampaign(
    id: string,
    scheduledAt: string | Date,
    organizationId: string,
    authorizedBranchId: string | null,
    userId: string,
  ) {
    const campaign = await this.findAndAuthorizeCampaign(id, organizationId, authorizedBranchId);

    if (campaign.status === 'PROCESSING' || campaign.status === 'QUEUED') {
      throw new BadRequestException('This campaign is already queued or actively processing.');
    }

    if (campaign.status === 'COMPLETED' || campaign.status === 'COMPLETED_WITH_ERRORS') {
      throw new BadRequestException('A completed campaign cannot be rescheduled. Please duplicate it.');
    }

    const scheduledDate = new Date(scheduledAt);
    if (isNaN(scheduledDate.getTime())) {
      throw new BadRequestException('Invalid scheduled date/time provided.');
    }

    // Validate WhatsApp integration connection and Meta template approval
    const validation = await this.validateCampaign(id, organizationId, authorizedBranchId);
    if (!validation.data?.isValid) {
      throw new BadRequestException(
        `Cannot schedule campaign: ${validation.data?.errors?.join(' ') || 'Pre-flight validation failed.'}`,
      );
    }

    // Resolve fresh audience
    const audience = await this.audienceService.resolveAudience(
      organizationId,
      campaign.branchId,
      campaign.audienceFilter || {},
    );

    if (audience.eligibleRecipients.length === 0) {
      throw new BadRequestException('Cannot schedule campaign: Zero eligible recipients found.');
    }

    // Delete any existing stale recipient records
    await this.prisma.broadcastRecipient.deleteMany({
      where: { campaignId: id },
    });

    const filterObj: any = campaign.audienceFilter || {};
    const configuredMappings: Record<string, string> = filterObj.templateVariables || {};

    // If requested, optionally auto-register uploaded Excel contacts as CRM leads
    if (filterObj.saveAsLeads) {
      for (const r of audience.eligibleRecipients) {
        if (!r.contactId) {
          try {
            const raw10 = r.phoneNumber.replace(/\D/g, '').slice(-10);
            const existingLead = await this.prisma.lead.findFirst({
              where: {
                organizationId,
                mobile: raw10,
                deletedAt: null,
              },
            });
            if (existingLead) {
              r.contactId = existingLead.id;
            } else {
              const nameParts = (r.recipientName || 'Student').trim().split(/\s+/);
              const firstName = nameParts[0] || 'Student';
              const lastName = nameParts.slice(1).join(' ') || undefined;
              const newLead = await (this.prisma as any).lead.create({
                data: {
                  organizationId,
                  branchId: r.branchId || campaign.branchId || undefined,
                  leadNumber: `LEAD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
                  firstName,
                  lastName: lastName || '',
                  mobile: raw10,
                  whatsapp: r.phoneNumber,
                  interestedCourse: r.course || 'General',
                  leadSource: 'EXCEL_BROADCAST',
                  status: 'NEW',
                },
              });
              r.contactId = newLead.id;
            }
          } catch (leadErr: any) {
            this.logger.warn(`Could not save uploaded contact as lead: ${leadErr.message}`);
          }
        }
      }
    }

    const recipientData = audience.eligibleRecipients.map((r) => {
      const renderedParams = this.resolveRecipientTemplateParams(
        r,
        configuredMappings,
        campaign.branch?.branchName || 'V-TECH Solutions',
      );

      return {
        campaignId: id,
        organizationId,
        branchId: r.branchId || campaign.branchId || null,
        contactId: r.contactId || null,
        phoneNumber: r.phoneNumber,
        recipientName: r.recipientName,
        consentSnapshot: true,
        status: 'QUEUED',
        renderedTemplateParameters: renderedParams,
      };
    });

    await this.prisma.broadcastRecipient.createMany({
      data: recipientData,
    });

    const isDueNow = scheduledDate.getTime() <= Date.now();
    const targetStatus = isDueNow ? 'QUEUED' : 'SCHEDULED';

    const updatedCampaign = await this.prisma.broadcastCampaign.update({
      where: { id },
      data: {
        status: targetStatus,
        scheduledAt: scheduledDate,
        totalRecipients: recipientData.length,
        queuedCount: recipientData.length,
        sentCount: 0,
        deliveredCount: 0,
        readCount: 0,
        failedCount: 0,
        cancelledCount: 0,
        startedAt: isDueNow ? new Date() : null,
        completedAt: null,
      },
    });

    if (isDueNow) {
      await this.queueService.processCampaign(id);
    }

    return {
      success: true,
      message: isDueNow
        ? 'Scheduled time is now; campaign dispatched to queue.'
        : `Campaign successfully scheduled for ${scheduledDate.toISOString()}.`,
      data: updatedCampaign,
    };
  }

  /**
   * Cancel campaign and cancel remaining queued messages
   */
  async cancelCampaign(id: string, organizationId: string, authorizedBranchId: string | null) {
    const campaign = await this.findAndAuthorizeCampaign(id, organizationId, authorizedBranchId);

    if (campaign.status === 'COMPLETED' || campaign.status === 'COMPLETED_WITH_ERRORS' || campaign.status === 'CANCELLED') {
      throw new BadRequestException(`Campaign cannot be cancelled in "${campaign.status}" status.`);
    }

    // 1. Definitely-not-dispatched QUEUED recipients are marked CANCELLED
    await this.prisma.broadcastRecipient.updateMany({
      where: {
        campaignId: id,
        status: 'QUEUED',
      },
      data: {
        status: 'CANCELLED',
        errorMessage: 'Campaign cancelled by user before dispatch',
      },
    });

    // 2. In-flight SUBMITTED recipients cannot be recalled from Meta.
    // Stalled SUBMITTED recipients without confirmed WAMID are marked FAILED (UNCERTAIN_DISPATCH_ON_CANCEL)
    // rather than falsely claiming they were cancelled, ensuring delivery webhooks can still reconcile.
    await this.prisma.broadcastRecipient.updateMany({
      where: {
        campaignId: id,
        status: 'SUBMITTED',
        whatsappMessageId: null,
      },
      data: {
        status: 'FAILED',
        errorCode: 'UNCERTAIN_DISPATCH_ON_CANCEL',
        errorMessage: 'Campaign cancelled while dispatch was in-flight. Meta delivery status uncertain; cannot recall outbound WhatsApp message.',
        failedAt: new Date(),
      },
    });

    // Update campaign status
    await this.prisma.broadcastCampaign.update({
      where: { id },
      data: {
        status: 'CANCELLED',
        completedAt: new Date(),
      },
    });

    await this.queueService.syncCampaignCounters(id);

    return { success: true, message: 'Campaign cancelled successfully.' };
  }

  /**
   * Pause an active or queued campaign
   */
  async pauseCampaign(id: string, organizationId: string, authorizedBranchId: string | null) {
    const campaign = await this.findAndAuthorizeCampaign(id, organizationId, authorizedBranchId);

    if (campaign.status !== 'PROCESSING' && campaign.status !== 'QUEUED' && campaign.status !== 'SCHEDULED') {
      throw new BadRequestException(`Campaign cannot be paused in "${campaign.status}" status. Only QUEUED, PROCESSING, or SCHEDULED campaigns can be paused.`);
    }

    const updated = await this.prisma.broadcastCampaign.update({
      where: { id },
      data: { status: 'PAUSED' },
    });

    this.logger.log(`Campaign ${id} (${campaign.name}) paused by user.`);
    return { success: true, message: 'Campaign paused successfully.', data: updated };
  }

  /**
   * Resume a paused campaign
   */
  async resumeCampaign(id: string, organizationId: string, authorizedBranchId: string | null) {
    const campaign = await this.findAndAuthorizeCampaign(id, organizationId, authorizedBranchId);

    if (campaign.status !== 'PAUSED') {
      throw new BadRequestException(`Campaign is not paused (current status: "${campaign.status}").`);
    }

    // Check how many recipients are still queued
    const queuedCount = await this.prisma.broadcastRecipient.count({
      where: { campaignId: id, status: 'QUEUED' },
    });

    if (queuedCount === 0) {
      await this.queueService.syncCampaignCounters(id);
      return { success: true, message: 'Campaign has no remaining queued recipients.' };
    }

    const updated = await this.prisma.broadcastCampaign.update({
      where: { id },
      data: { status: 'QUEUED' },
    });

    this.logger.log(`Campaign ${id} (${campaign.name}) resumed. Dispatching worker for ${queuedCount} remaining recipient(s).`);
    await this.queueService.processCampaign(id);

    return { success: true, message: 'Campaign resumed successfully.', data: updated };
  }

  /**
   * Duplicate an existing campaign as a new draft
   */
  async duplicateCampaign(
    id: string,
    organizationId: string,
    authorizedBranchId: string | null,
    userId: string,
  ) {
    const campaign = await this.findAndAuthorizeCampaign(id, organizationId, authorizedBranchId);

    const duplicate = await this.prisma.broadcastCampaign.create({
      data: {
        organizationId,
        branchId: campaign.branchId,
        name: `${campaign.name} (Copy)`,
        description: campaign.description,
        status: 'DRAFT',
        campaignCategory: campaign.campaignCategory,
        templateId: campaign.templateId,
        templateNameSnapshot: campaign.templateNameSnapshot,
        templateLanguage: campaign.templateLanguage,
        templateCategorySnapshot: campaign.templateCategorySnapshot,
        audienceFilter: (campaign.audienceFilter as any) || {},
        totalRecipients: campaign.totalRecipients,
        createdBy: userId || null,
      },
    });

    return { success: true, data: duplicate };
  }

  /**
   * Get paginated recipient report for a campaign
   */
  async getCampaignRecipients(
    campaignId: string,
    organizationId: string,
    authorizedBranchId: string | null,
    query: {
      page?: number;
      limit?: number;
      status?: string;
      search?: string;
    } = {},
  ) {
    await this.findAndAuthorizeCampaign(campaignId, organizationId, authorizedBranchId);

    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.max(1, Math.min(100, Number(query.limit) || 20));
    const skip = (page - 1) * limit;

    const where: any = { campaignId };

    if (query.status && query.status !== 'ALL') {
      where.status = query.status;
    }

    if (query.search && query.search.trim()) {
      const q = query.search.trim();
      where.OR = [
        { recipientName: { contains: q, mode: 'insensitive' } },
        { phoneNumber: { contains: q } },
      ];
    }

    const [total, items] = await Promise.all([
      this.prisma.broadcastRecipient.count({ where }),
      this.prisma.broadcastRecipient.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'asc' },
        include: {
          branch: { select: { id: true, branchName: true } },
        },
      }),
    ]);

    return {
      success: true,
      data: items,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  /**
   * Get real-time campaign statistics
   */
  async getCampaignStatistics(campaignId: string, organizationId: string, authorizedBranchId: string | null) {
    const campaign = await this.findAndAuthorizeCampaign(campaignId, organizationId, authorizedBranchId);
    await this.queueService.syncCampaignCounters(campaignId);

    const fresh = await this.prisma.broadcastCampaign.findUnique({
      where: { id: campaignId },
    });

    return { success: true, data: fresh || campaign };
  }

  /**
   * Retry single failed recipient
   */
  async retryRecipient(
    campaignId: string,
    recipientId: string,
    organizationId: string,
    authorizedBranchId: string | null,
  ) {
    await this.findAndAuthorizeCampaign(campaignId, organizationId, authorizedBranchId);

    // Enforce strict multi-tenant and campaign isolation for the recipient record
    const recipient = await this.prisma.broadcastRecipient.findFirst({
      where: { id: recipientId, campaignId, organizationId },
    });
    if (!recipient) {
      throw new NotFoundException(`Recipient with ID ${recipientId} not found in this campaign.`);
    }

    const ok = await this.queueService.retryRecipient(recipientId, organizationId);
    if (!ok) {
      throw new BadRequestException('Retry could not be completed. Check recipient eligibility or template status.');
    }
    return { success: true, message: 'Recipient retry succeeded.' };
  }

  /**
   * Retry all failed recipients for a campaign in bulk
   */
  async retryFailedRecipients(
    campaignId: string,
    organizationId: string,
    authorizedBranchId: string | null,
  ) {
    await this.findAndAuthorizeCampaign(campaignId, organizationId, authorizedBranchId);
    const result = await this.queueService.retryFailedRecipients(campaignId, organizationId);
    return {
      success: true,
      message: `${result.retriedCount} failed recipient(s) queued for retry.`,
      data: result,
    };
  }

  /**
   * Handle delivery/read receipts from Meta WhatsApp webhooks
   */
  async handleStatusWebhook(statusObj: {
    id: string;
    status: 'sent' | 'delivered' | 'read' | 'failed';
    timestamp?: string | number;
    recipient_id?: string;
    errors?: any[];
  }) {
    const msgId = statusObj?.id;
    if (!msgId) return;

    const ts = statusObj.timestamp ? new Date(Number(statusObj.timestamp) * 1000) : new Date();

    let recipient = await this.prisma.broadcastRecipient.findFirst({
      where: { whatsappMessageId: msgId },
    });

    // Ambiguous Meta API timeout recovery: if WAMID was not yet linked,
    // correlate ONLY in-flight SUBMITTED recipients where exact, unambiguous match is verified
    if (!recipient && statusObj.recipient_id) {
      const cleanPhone = String(statusObj.recipient_id).replace(/\D/g, '').slice(-10);
      const candidates = await this.prisma.broadcastRecipient.findMany({
        where: {
          whatsappMessageId: null,
          status: 'SUBMITTED',
          phoneNumber: { contains: cleanPhone },
          campaign: { status: { in: ['PROCESSING', 'QUEUED', 'PAUSED'] } },
        },
        include: {
          campaign: true,
        },
      });

      if (candidates.length === 1) {
        const candidate = candidates[0];
        const submittedMs = candidate.submittedAt ? candidate.submittedAt.getTime() : 0;
        const webhookMs = ts.getTime();
        const isValidTime = submittedMs > 0 && webhookMs >= (submittedMs - 30000) && (webhookMs - submittedMs) < (24 * 60 * 60 * 1000);

        if (isValidTime) {
          recipient = candidate;
          this.logger.log(`[Broadcast Webhook] Confirmed unambiguous in-flight SUBMITTED recipient ${recipient.id} (Campaign ${recipient.campaignId}, Org ${recipient.organizationId}) for phone ${cleanPhone}. Binding WAMID: ${msgId}`);
        } else {
          this.logger.warn(`[Broadcast Webhook] Candidate recipient ${candidate.id} failed timestamp correlation (submitted: ${candidate.submittedAt}, webhook: ${ts}).`);
        }
      } else if (candidates.length > 1) {
        // Multiple candidate campaigns or concurrent dispatches found: AMBIGUOUS!
        this.logger.warn(`[Broadcast Webhook] Ambiguous correlation: Found ${candidates.length} candidate SUBMITTED recipients for phone ${cleanPhone}. Quarantining to prevent cross-campaign corruption.`);
        for (const cand of candidates) {
          await this.prisma.broadcastRecipient.update({
            where: { id: cand.id },
            data: {
              status: 'FAILED',
              errorCode: 'AMBIGUOUS_CORRELATION_QUARANTINE',
              errorMessage: `Multiple concurrent broadcast dispatches detected for phone ${cleanPhone}. Ambiguous Meta WAMID ${msgId} quarantined for reconciliation.`,
              failedAt: new Date(),
            },
          });
          await this.queueService.syncCampaignCounters(cand.campaignId);
        }
      }
    }

    if (!recipient) {
      return; // Not a broadcast recipient
    }

    const statusUpper = statusObj.status.toUpperCase();
    const STATUS_RANK: Record<string, number> = {
      QUEUED: 10,
      SUBMITTED: 20,
      SENT: 30,
      FAILED: 35,
      DELIVERED: 40,
      READ: 50,
      CANCELLED: 99,
    };

    const currentStatus = recipient.status;
    const currentRank = STATUS_RANK[currentStatus] || 0;
    const incomingRank = STATUS_RANK[statusUpper] || 0;

    // Idempotency: skip if already in same status and no timestamp updates needed
    if (currentStatus === statusUpper && recipient.whatsappMessageId === msgId) {
      this.logger.debug(`[Broadcast Webhook] Recipient ${recipient.id} already in status ${statusUpper}. Ignoring duplicate.`);
      return;
    }

    // Monotonic guard: do not downgrade higher state (e.g. READ -> DELIVERED, DELIVERED -> SENT, DELIVERED -> FAILED)
    const shouldUpdateStatus = incomingRank > currentRank && currentStatus !== 'CANCELLED';

    const data: any = {};
    if (shouldUpdateStatus) {
      data.status = statusUpper;
    }

    // Always ensure genuine Meta WAMID is persisted
    if (!recipient.whatsappMessageId) {
      data.whatsappMessageId = msgId;
    }

    if (statusUpper === 'DELIVERED') {
      if (!recipient.deliveredAt) data.deliveredAt = ts;
      if (currentStatus === 'FAILED') {
        data.errorCode = null;
        data.errorMessage = null;
      }
    } else if (statusUpper === 'READ') {
      if (!recipient.readAt) data.readAt = ts;
      if (!recipient.deliveredAt) data.deliveredAt = ts;
      if (currentStatus === 'FAILED') {
        data.errorCode = null;
        data.errorMessage = null;
      }
    } else if (statusUpper === 'SENT') {
      if (!recipient.sentAt) data.sentAt = ts;
    } else if (statusUpper === 'FAILED' && shouldUpdateStatus) {
      if (!recipient.failedAt) data.failedAt = ts;
      if (statusObj.errors && statusObj.errors.length > 0) {
        data.errorCode = String(statusObj.errors[0]?.code || 'META_DELIVERY_FAIL');
        data.errorMessage = String(statusObj.errors[0]?.message || statusObj.errors[0]?.title || 'Message undeliverable');
      }
    }

    if (Object.keys(data).length > 0) {
      await this.prisma.broadcastRecipient.update({
        where: { id: recipient.id },
        data,
      });
      this.logger.log(`[Broadcast Webhook] Recipient ${recipient.id} status updated to ${data.status || recipient.status}`);
      await this.queueService.syncCampaignCounters(recipient.campaignId);
    }
  }
}
