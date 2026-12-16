import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaService } from '../../../../database/prisma.service';
import { WhatsAppService } from '../../whatsapp/services/whatsapp.service';

@Injectable()
export class BroadcastQueueService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(BroadcastQueueService.name);
  private activeCampaigns = new Set<string>();
  private scheduleCheckTimer: NodeJS.Timeout | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly whatsAppService: WhatsAppService,
  ) {}

  onModuleInit() {
    // 1. Immediate recovery of any interrupted or due campaigns upon server startup
    setImmediate(async () => {
      try {
        await this.recoverInterruptedCampaigns();
        await this.checkAndRunScheduledCampaigns();
      } catch (err: any) {
        this.logger.error(`Error during broadcast startup recovery: ${err.message}`);
      }
    });

    // 2. Poll for due scheduled campaigns every 30 seconds
    this.scheduleCheckTimer = setInterval(async () => {
      try {
        await this.checkAndRunScheduledCampaigns();
      } catch (err: any) {
        this.logger.error(`Error in broadcast schedule checker: ${err.message}`);
      }
    }, 30000);
    if (this.scheduleCheckTimer && typeof this.scheduleCheckTimer.unref === 'function') {
      this.scheduleCheckTimer.unref();
    }
  }

  onModuleDestroy() {
    if (this.scheduleCheckTimer) {
      clearInterval(this.scheduleCheckTimer);
      this.scheduleCheckTimer = null;
    }
  }

  /**
   * Recovers campaigns that were in QUEUED or PROCESSING state when the server was restarted
   */
  async recoverInterruptedCampaigns(): Promise<number> {
    try {
      // 1. Ambiguous crash recovery: check if any in-flight SUBMITTED recipients were already dispatched to Meta
      // and logged in whatsAppMessage right before the server restart
      const submittedRecipients = await this.prisma.broadcastRecipient.findMany({
        where: {
          status: 'SUBMITTED',
          sentAt: null,
          failedAt: null,
        },
        include: {
          campaign: true,
        },
      });

      for (const rec of submittedRecipients) {
        const cleanPhone = rec.phoneNumber ? rec.phoneNumber.replace(/\D/g, '').slice(-10) : '';
        if (!cleanPhone) continue;

        // Check if multiple concurrent candidates exist for this phone number
        const duplicates = submittedRecipients.filter(
          (r) => r.phoneNumber && r.phoneNumber.replace(/\D/g, '').slice(-10) === cleanPhone,
        );

        if (duplicates.length > 1) {
          // Ambiguous: multiple campaigns in-flight for this contact. Quarantine to prevent duplicate dispatch.
          this.logger.warn(`[Startup Recovery] Ambiguous crash state: multiple SUBMITTED recipients (${duplicates.length}) found for phone ${cleanPhone}. Quarantining to prevent duplicate dispatch.`);
          await this.prisma.broadcastRecipient.update({
            where: { id: rec.id },
            data: {
              status: 'FAILED',
              errorCode: 'AMBIGUOUS_TIMEOUT_QUARANTINE',
              errorMessage: 'Dispatch interrupted by restart with multiple concurrent campaigns for contact. Quarantined for reconciliation.',
              failedAt: new Date(),
            },
          });
          continue;
        }

        const matchingMsg = await this.prisma.whatsAppMessage.findFirst({
          where: {
            leadPhone: { contains: cleanPhone },
            branchId: rec.branchId || rec.campaign?.branchId || undefined,
            messageId: { not: null },
            timestamp: { gte: new Date(Date.now() - 15 * 60 * 1000) },
          },
          orderBy: { timestamp: 'desc' },
        });

        // Ensure matchingMsg is NOT already bound to another recipient
        const alreadyBound = matchingMsg?.messageId
          ? await this.prisma.broadcastRecipient.findFirst({
              where: { whatsappMessageId: matchingMsg.messageId, id: { not: rec.id } },
            })
          : null;

        if (matchingMsg && matchingMsg.messageId && !alreadyBound) {
          await this.prisma.broadcastRecipient.update({
            where: { id: rec.id },
            data: {
              status: 'SENT',
              whatsappMessageId: matchingMsg.messageId,
              sentAt: matchingMsg.timestamp || new Date(),
            },
          });
          this.logger.log(`[Startup Recovery] Recovered WAMID ${matchingMsg.messageId} for in-flight recipient ${rec.id}`);
        } else {
          // Unconfirmed in-flight SUBMITTED: Quarantine to prevent duplicate customer dispatch
          await this.prisma.broadcastRecipient.update({
            where: { id: rec.id },
            data: {
              status: 'FAILED',
              errorCode: 'AMBIGUOUS_TIMEOUT_QUARANTINE',
              errorMessage: 'Dispatch timed out ambiguously during restart without verified Meta WAMID. Quarantined to prevent duplicate messaging.',
              failedAt: new Date(),
            },
          });
          this.logger.warn(`[Startup Recovery] Recipient ${rec.id} quarantined (AMBIGUOUS_TIMEOUT_QUARANTINE). Zero duplicate messages sent.`);
        }
      }

      // 2. Quarantine any remaining unconfirmed SUBMITTED recipients from interrupted runs
      await this.prisma.broadcastRecipient.updateMany({
        where: {
          status: 'SUBMITTED',
          sentAt: null,
          failedAt: null,
        },
        data: {
          status: 'FAILED',
          errorCode: 'AMBIGUOUS_TIMEOUT_QUARANTINE',
          errorMessage: 'Dispatch interrupted without confirmed Meta WAMID. Quarantined to prevent duplicate messaging.',
          failedAt: new Date(),
        },
      });

      const interrupted = await this.prisma.broadcastCampaign.findMany({
        where: {
          status: { in: ['QUEUED', 'PROCESSING'] },
        },
      });

      if (interrupted.length === 0) return 0;

      this.logger.log(`Recovering ${interrupted.length} interrupted broadcast campaign(s) after restart...`);

      for (const campaign of interrupted) {
        const queuedCount = await this.prisma.broadcastRecipient.count({
          where: { campaignId: campaign.id, status: 'QUEUED' },
        });

        if (queuedCount > 0) {
          this.logger.log(`Resuming processing for campaign ${campaign.name} (${campaign.id}) with ${queuedCount} remaining recipient(s).`);
          await this.processCampaign(campaign.id);
        } else {
          this.logger.log(`No queued recipients left for campaign ${campaign.id}. Finalizing status.`);
          await this.finalizeCampaign(campaign.id);
        }
      }

      return interrupted.length;
    } catch (err: any) {
      this.logger.error(`Failed to recover interrupted campaigns: ${err.message}`);
      return 0;
    }
  }

  /**
   * Scans database for campaigns in SCHEDULED status whose scheduledAt <= now,
   * transitioning them to QUEUED and dispatching them to the worker queue.
   */
  async checkAndRunScheduledCampaigns(): Promise<number> {
    const now = new Date();
    try {
      const dueCampaigns = await this.prisma.broadcastCampaign.findMany({
        where: {
          status: 'SCHEDULED',
          scheduledAt: {
            lte: now,
          },
        },
        select: { id: true, name: true, scheduledAt: true },
      });

      if (!dueCampaigns || dueCampaigns.length === 0) {
        return 0;
      }

      this.logger.log(`Found ${dueCampaigns.length} scheduled campaign(s) ready for execution.`);

      for (const campaign of dueCampaigns) {
        const claim = await this.prisma.broadcastCampaign.updateMany({
          where: { id: campaign.id, status: 'SCHEDULED' },
          data: { status: 'QUEUED' },
        });
        if (claim.count > 0) {
          await this.processCampaign(campaign.id);
        }
      }

      // Also pick up any stuck QUEUED or PROCESSING campaigns that aren't actively being processed
      const stuckCampaigns = await this.prisma.broadcastCampaign.findMany({
        where: {
          status: { in: ['QUEUED', 'PROCESSING'] },
        },
        select: { id: true, name: true },
      });

      for (const campaign of stuckCampaigns) {
        if (!this.activeCampaigns.has(campaign.id)) {
          const queuedCount = await this.prisma.broadcastRecipient.count({
            where: { campaignId: campaign.id, status: 'QUEUED' },
          });
          if (queuedCount > 0) {
            this.logger.log(`Triggering worker for stuck/pending campaign ${campaign.name} (${campaign.id}) with ${queuedCount} queued recipients.`);
            await this.processCampaign(campaign.id);
          }
        }
      }

      return dueCampaigns.length;
    } catch (err: any) {
      this.logger.error(`Failed to scan scheduled campaigns: ${err.message}`);
      return 0;
    }
  }

  /**
   * Enqueues and initiates background processing for a campaign
   */
  async processCampaign(campaignId: string): Promise<void> {
    if (this.activeCampaigns.has(campaignId)) {
      this.logger.warn(`Campaign ${campaignId} is already actively processing. Skipping duplicate worker trigger.`);
      return;
    }

    this.activeCampaigns.add(campaignId);

    // Fire asynchronous background worker execution
    setImmediate(async () => {
      try {
        await this.runCampaignWorker(campaignId);
      } catch (err: any) {
        this.logger.error(`Error in campaign worker for ${campaignId}: ${err.message}`, err.stack);
      } finally {
        this.activeCampaigns.delete(campaignId);
      }
    });
  }

  /**
   * Internal queue processor with rate limiting, cancellation checks, and status tracking
   */
  private async runCampaignWorker(campaignId: string): Promise<void> {
    const campaign = await this.prisma.broadcastCampaign.findUnique({
      where: { id: campaignId },
      include: {
        branch: true,
        createdUser: { select: { firstName: true, lastName: true, email: true } },
      },
    });

    if (!campaign) {
      this.logger.error(`Campaign not found: ${campaignId}`);
      return;
    }

    if (campaign.status === 'CANCELLED') {
      this.logger.warn(`Campaign ${campaignId} was cancelled before worker execution.`);
      return;
    }

    // Set campaign status to PROCESSING
    await this.prisma.broadcastCampaign.update({
      where: { id: campaignId },
      data: {
        status: 'PROCESSING',
        startedAt: campaign.startedAt || new Date(),
      },
    });

    // Fetch all QUEUED recipients for this campaign
    const recipients = await this.prisma.broadcastRecipient.findMany({
      where: {
        campaignId,
        status: 'QUEUED',
      },
      orderBy: { createdAt: 'asc' },
    });

    this.logger.log(`Starting broadcast dispatch for campaign ${campaign.name} (${campaignId}). Total queued recipients: ${recipients.length}`);

    // Resolve branch ID for WhatsApp Meta credentials scoped strictly to campaign organization
    let effectiveBranchId = campaign.branchId;
    if (!effectiveBranchId) {
      const integration = await this.whatsAppService.getIntegration(undefined, campaign.organizationId);
      effectiveBranchId = integration?.branchId || '';
    }

    const senderDisplayName = campaign.createdUser
      ? `${campaign.createdUser.firstName} ${campaign.createdUser.lastName || ''}`.trim()
      : 'V-Tech CRM';

    // Rate Limiting: 12 messages per second = ~83ms delay between sends
    const delayMs = 85;

    for (let i = 0; i < recipients.length; i++) {
      const recipient = recipients[i];

      // Cancellation & Pause check before each send
      const freshCampaign = await this.prisma.broadcastCampaign.findUnique({
        where: { id: campaignId },
        select: { status: true },
      });

      if (freshCampaign?.status === 'CANCELLED') {
        this.logger.warn(`Campaign ${campaignId} cancelled by user during processing. Marking remaining recipients as CANCELLED.`);
        await this.prisma.broadcastRecipient.updateMany({
          where: {
            campaignId,
            status: 'QUEUED',
          },
          data: {
            status: 'CANCELLED',
            errorMessage: 'Campaign cancelled by user',
          },
        });
        await this.syncCampaignCounters(campaignId);
        return;
      }

      if (freshCampaign?.status === 'PAUSED') {
        this.logger.log(`Campaign ${campaignId} paused by user during processing. Halting worker loop.`);
        await this.syncCampaignCounters(campaignId);
        return;
      }

      // Atomic lock: Transition status from QUEUED to SUBMITTED.
      // If another worker or process claimed this recipient, count will be 0 and we skip to prevent duplicate sending.
      const claim = await this.prisma.broadcastRecipient.updateMany({
        where: {
          id: recipient.id,
          status: 'QUEUED',
        },
        data: {
          status: 'SUBMITTED',
          submittedAt: new Date(),
        },
      });

      if (claim.count === 0) {
        this.logger.debug(`Recipient ${recipient.id} already claimed or processed by another worker. Skipping.`);
        continue;
      }

      // Build parameters
      let paramValues: Record<string, string> = {};
      if (recipient.renderedTemplateParameters && typeof recipient.renderedTemplateParameters === 'object') {
        paramValues = recipient.renderedTemplateParameters as Record<string, string>;
      } else {
        paramValues = {
          '1': recipient.recipientName || 'Student',
          '2': 'Course Inquiry',
          '3': campaign.branch?.branchName || 'V-TECH Solutions',
        };
      }

      // 2. DNC / Opt-Out Compliance Check (WA-07)
      const isOptedOut = await this.whatsAppService.isOptedOut(recipient.phoneNumber, campaign.organizationId);
      if (isOptedOut) {
        this.logger.warn(`Skipping opted-out recipient ${recipient.phoneNumber} for campaign ${campaignId}`);
        await this.prisma.broadcastRecipient.update({
          where: { id: recipient.id },
          data: {
            status: 'FAILED',
            errorCode: 'OPTED_OUT',
            errorMessage: 'Recipient has opted out of WhatsApp communications (Do Not Contact list)',
            failedAt: new Date(),
          },
        });
        continue;
      }

      let msgId: string | null = null;
      let lastError: any = null;
      const maxRetries = 3;

      for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
          const sendBranch = recipient.branchId || effectiveBranchId;
          const result = await this.whatsAppService.sendTemplateMessage(
            sendBranch || '',
            recipient.phoneNumber,
            campaign.templateNameSnapshot || campaign.templateId,
            paramValues,
            senderDisplayName,
            campaign.organizationId,
          );

          msgId = result?.messageId || null;
          if (!msgId) {
            throw new Error('Meta Cloud API did not return a WhatsApp message ID');
          }
          lastError = null;
          break; // Successful send
        } catch (err: any) {
          lastError = err;
          const isRateLimitOrTransient =
            err?.status === 429 ||
            (err?.status >= 500 && err?.status <= 504) ||
            err?.code === 'ETIMEDOUT' ||
            err?.code === 'ECONNRESET' ||
            err?.message?.includes('131056') ||
            err?.message?.includes('rate limit') ||
            err?.message?.includes('temporarily unavailable') ||
            err?.message?.includes('limit reached');

          if (isRateLimitOrTransient && attempt < maxRetries) {
            const backoffMs = 500 * Math.pow(2, attempt);
            this.logger.warn(`Meta API rate limit or transient error on attempt ${attempt} for ${recipient.phoneNumber}. Retrying in ${backoffMs}ms...`);
            await new Promise((res) => setTimeout(res, backoffMs));
          } else {
            break;
          }
        }
      }

      if (msgId) {
        await this.prisma.broadcastRecipient.update({
          where: { id: recipient.id },
          data: {
            status: 'SENT',
            whatsappMessageId: msgId,
            submittedAt: new Date(),
            sentAt: new Date(),
            errorCode: null,
            errorMessage: null,
          },
        });

        // Record in WhatsAppService status map
        WhatsAppService.messageStatusMap.set(msgId, 'sent');
      } else {
        this.logger.error(`Failed to send broadcast message to ${recipient.phoneNumber}: ${lastError?.message}`);
        await this.prisma.broadcastRecipient.update({
          where: { id: recipient.id },
          data: {
            status: 'FAILED',
            errorCode: lastError?.status?.toString() || 'META_API_ERROR',
            errorMessage: lastError?.message || 'Failed to dispatch message via Meta Cloud API',
            failedAt: new Date(),
          },
        });
      }

      // Sync counters after every 10 messages or on the last message
      if (i % 10 === 0 || i === recipients.length - 1) {
        await this.syncCampaignCounters(campaignId);
      }

      // Apply rate limit delay
      await new Promise((res) => setTimeout(res, delayMs));
    }

    // Finalize campaign state
    await this.finalizeCampaign(campaignId);
  }

  /**
   * Retries an individual eligible failed recipient
   */
  async retryRecipient(recipientId: string, organizationId?: string): Promise<boolean> {
    const recipient = await this.prisma.broadcastRecipient.findUnique({
      where: { id: recipientId },
      include: {
        campaign: {
          include: { branch: true },
        },
      },
    });

    if (!recipient || recipient.status !== 'FAILED') {
      return false;
    }

    if (organizationId && recipient.organizationId !== organizationId) {
      this.logger.warn(`Tenant mismatch on retry: recipient ${recipientId} does not belong to organization ${organizationId}`);
      return false;
    }

    const campaign = recipient.campaign;

    // WA-07: Opt-out pre-check before retry dispatch
    const isOptedOut = await this.whatsAppService.isOptedOut(recipient.phoneNumber, campaign.organizationId);
    if (isOptedOut) {
      this.logger.warn(`Cannot retry opted-out recipient ${recipient.phoneNumber} for campaign ${campaign.id}`);
      await this.prisma.broadcastRecipient.update({
        where: { id: recipient.id },
        data: {
          errorCode: 'OPTED_OUT',
          errorMessage: 'Recipient has opted out of WhatsApp communications (Do Not Contact list)',
          failedAt: new Date(),
        },
      });
      return false;
    }

    let paramValues: Record<string, string> = {};
    if (recipient.renderedTemplateParameters && typeof recipient.renderedTemplateParameters === 'object') {
      paramValues = recipient.renderedTemplateParameters as Record<string, string>;
    } else {
      paramValues = {
        '1': recipient.recipientName || 'Student',
        '2': 'Course Inquiry',
        '3': campaign.branch?.branchName || 'V-TECH Solutions',
      };
    }

    try {
      const sendBranch = recipient.branchId || campaign.branchId || '';
      const result = await this.whatsAppService.sendTemplateMessage(
        sendBranch,
        recipient.phoneNumber,
        campaign.templateNameSnapshot || campaign.templateId,
        paramValues,
        'V-Tech Broadcast Retry',
        campaign.organizationId,
      );

      const msgId = result?.messageId;
      if (!msgId) {
        throw new Error('Meta Cloud API did not return a WhatsApp message ID');
      }

      await this.prisma.broadcastRecipient.update({
        where: { id: recipient.id },
        data: {
          status: 'SENT',
          whatsappMessageId: msgId,
          submittedAt: new Date(),
          sentAt: new Date(),
          errorCode: null,
          errorMessage: null,
        },
      });

      await this.syncCampaignCounters(campaign.id);
      return true;
    } catch (err: any) {
      await this.prisma.broadcastRecipient.update({
        where: { id: recipient.id },
        data: {
          status: 'FAILED',
          errorCode: err?.status?.toString() || 'RETRY_ERROR',
          errorMessage: err?.message || 'Retry attempt failed',
          failedAt: new Date(),
        },
      });
      return false;
    }
  }

  /**
   * Bulk retry all eligible failed recipients for a campaign
   */
  async retryFailedRecipients(
    campaignId: string,
    organizationId: string,
  ): Promise<{ retriedCount: number; skippedOptOutCount: number }> {
    const failedRecipients = await this.prisma.broadcastRecipient.findMany({
      where: {
        campaignId,
        status: 'FAILED',
      },
    });

    if (failedRecipients.length === 0) {
      return { retriedCount: 0, skippedOptOutCount: 0 };
    }

    let retriedCount = 0;
    let skippedOptOutCount = 0;

    for (const r of failedRecipients) {
      const isOptedOut = await this.whatsAppService.isOptedOut(r.phoneNumber, organizationId);
      if (isOptedOut) {
        skippedOptOutCount++;
        await this.prisma.broadcastRecipient.update({
          where: { id: r.id },
          data: {
            errorCode: 'OPTED_OUT',
            errorMessage: 'Recipient has opted out of WhatsApp communications (Do Not Contact list)',
          },
        });
      } else {
        retriedCount++;
        await this.prisma.broadcastRecipient.update({
          where: { id: r.id },
          data: {
            status: 'QUEUED',
            errorCode: null,
            errorMessage: null,
            submittedAt: null,
            failedAt: null,
          },
        });
      }
    }

    if (retriedCount > 0) {
      await this.prisma.broadcastCampaign.update({
        where: { id: campaignId },
        data: { status: 'QUEUED' },
      });
      await this.processCampaign(campaignId);
    } else {
      await this.syncCampaignCounters(campaignId);
    }

    return { retriedCount, skippedOptOutCount };
  }

  /**
   * Synchronizes aggregated counters from recipient records to campaign
   */
  async syncCampaignCounters(campaignId: string): Promise<void> {
    const counts = await this.prisma.broadcastRecipient.groupBy({
      by: ['status'],
      where: { campaignId },
      _count: { id: true },
    });

    let queuedCount = 0;
    let sentCount = 0;
    let deliveredCount = 0;
    let readCount = 0;
    let failedCount = 0;
    let cancelledCount = 0;

    for (const c of counts) {
      const count = c._count.id;
      switch (c.status) {
        case 'QUEUED':
        case 'SUBMITTED':
          queuedCount += count;
          break;
        case 'SENT':
          sentCount += count;
          break;
        case 'DELIVERED':
          deliveredCount += count;
          break;
        case 'READ':
          readCount += count;
          break;
        case 'FAILED':
          failedCount += count;
          break;
        case 'CANCELLED':
        case 'SKIPPED':
          cancelledCount += count;
          break;
      }
    }

    await this.prisma.broadcastCampaign.update({
      where: { id: campaignId },
      data: {
        queuedCount,
        sentCount,
        deliveredCount,
        readCount,
        failedCount,
        cancelledCount,
      },
    });
  }

  /**
   * Finalizes campaign status upon completion of all messages
   */
  private async finalizeCampaign(campaignId: string): Promise<void> {
    await this.syncCampaignCounters(campaignId);

    const campaign = await this.prisma.broadcastCampaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign || campaign.status === 'CANCELLED') {
      return;
    }

    let finalStatus = 'COMPLETED';
    if (campaign.failedCount > 0 && (campaign.sentCount > 0 || campaign.deliveredCount > 0 || campaign.readCount > 0)) {
      finalStatus = 'COMPLETED_WITH_ERRORS';
    } else if (campaign.failedCount > 0 && campaign.sentCount === 0 && campaign.deliveredCount === 0 && campaign.readCount === 0) {
      finalStatus = 'FAILED';
    }

    await this.prisma.broadcastCampaign.update({
      where: { id: campaignId },
      data: {
        status: finalStatus,
        completedAt: new Date(),
      },
    });

    this.logger.log(`Broadcast campaign ${campaignId} finalized with status: ${finalStatus}`);
  }
}
