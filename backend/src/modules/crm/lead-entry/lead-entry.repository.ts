import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';

@Injectable()
export class LeadEntryRepository {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Find all active leads with optional organization/branch filter and pagination limit
   */
  async findAll(params?: {
    organizationId?: string;
    branchId?: string;
    limit?: number;
    offset?: number;
  }) {
    const limit = params?.limit ?? 10000;
    const offset = params?.offset ?? 0;
    const where: any = { deletedAt: null };
    if (params?.organizationId) {
      where.organizationId = params.organizationId;
    }
    if (params?.branchId) {
      where.branchId = params.branchId;
    }

    const [items, total] = await Promise.all([
      this.prisma.lead.findMany({
        where,
        take: limit,
        skip: offset,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.lead.count({
        where,
      }),
    ]);

    return { items, total };
  }

  /**
   * Soft-delete single lead by ID or leadNumber from database (preserves relational audit chain safely)
   */
  async deleteLead(id: string, organizationId?: string) {
    const isUuidVal = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
    const where: any = isUuidVal ? { OR: [{ id }, { leadNumber: id }] } : { leadNumber: id };
    if (organizationId) where.organizationId = organizationId;
    return this.prisma.lead.updateMany({
      where,
      data: { deletedAt: new Date() },
    });
  }

  /**
   * Delete all leads, occurrences, and audit logs from database
   */
  async deleteAllLeads() {
    await this.prisma.leadOccurrence.deleteMany({});
    await this.prisma.leadAuditLog.deleteMany({});
    return this.prisma.lead.deleteMany({});
  }

  /**
   * Find existing primary lead by organizationId and mobile number
   */
  async findLeadByMobile(organizationId: string, mobile: string) {
    const cleanMobile = (mobile || '').trim();
    if (!cleanMobile) return null;

    return this.prisma.lead.findFirst({
      where: {
        organizationId,
        mobile: cleanMobile,
        deletedAt: null,
      },
      include: {
        createdUser: true,
        branch: true,
        organization: true,
        occurrences: {
          include: {
            submittedUser: true,
            branch: true,
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });
  }

  /**
   * Count total leads submitted by a specific user
   */
  async countLeadsSubmittedByUser(userId: string) {
    const primaryCount = await this.prisma.lead.count({
      where: { createdBy: userId, deletedAt: null },
    });
    const duplicateCount = await this.prisma.leadOccurrence.count({
      where: { submittedBy: userId, submissionType: 'DUPLICATE' },
    });
    return primaryCount + duplicateCount;
  }

  /**
   * Generate next sequential lead number (e.g. LEAD-1001)
   */
  async generateLeadNumber(organizationId: string): Promise<string> {
    const count = await this.prisma.lead.count({
      where: { organizationId },
    });
    const seq = 1001 + count;
    return `LEAD-${seq}`;
  }

  /**
   * Submit single lead safely with database transaction locking
   */
  async submitSingleLead(params: {
    userId: string;
    organizationId: string;
    branchId: string;
    institutionName?: string;
    leadData: any;
    ipAddress?: string;
    userAgent?: string;
  }) {
    const { userId, organizationId, branchId, institutionName, leadData, ipAddress, userAgent } = params;
    const cleanMobile = (leadData.mobile || '').trim();

    return this.prisma.$transaction(async (tx) => {
      // Check existing lead inside transaction for organization and mobile
      const existing = await tx.lead.findFirst({
        where: {
          organizationId,
          mobile: cleanMobile,
          deletedAt: null,
        },
        include: {
          createdUser: true,
          branch: true,
        },
      });

      if (existing) {
        // Create duplicate occurrence record
        const occurrence = await tx.leadOccurrence.create({
          data: {
            primaryLeadId: existing.id,
            organizationId,
            branchId,
            submittedBy: userId,
            mobile: cleanMobile,
            leadSource: 'REFERRAL',
            submissionType: 'DUPLICATE',
            institutionName: institutionName || null,
          },
          include: {
            submittedUser: true,
            branch: true,
          },
        });

        // Audit log entry
        await tx.leadAuditLog.create({
          data: {
            userId,
            organizationId,
            branchId,
            action: 'Lead Duplicate Detected',
            leadId: existing.id,
            details: {
              mobile: cleanMobile,
              primaryLeadNumber: existing.leadNumber,
              occurrenceId: occurrence.id,
              institutionName,
            },
            ipAddress,
            userAgent,
          },
        });

        return {
          isDuplicate: true,
          status: 'DUPLICATE',
          primaryLeadId: existing.id,
          primaryLeadNumber: existing.leadNumber,
          primaryCreatedBy: existing.createdBy,
          occurrence,
        };
      }

      // Generate new lead number
      const leadCount = await tx.lead.count({ where: { organizationId } });
      const leadNumber = `LEAD-${1001 + leadCount}`;

      // Create new Primary Lead
      const newLead = await tx.lead.create({
        data: {
          organizationId,
          branchId,
          leadNumber,
          firstName: leadData.firstName,
          lastName: leadData.lastName || null,
          gender: leadData.gender || null,
          dateOfBirth: leadData.dateOfBirth ? new Date(leadData.dateOfBirth) : null,
          mobile: cleanMobile,
          whatsapp: leadData.whatsapp || null,
          email: leadData.email ? leadData.email.toLowerCase().trim() : null,
          fatherName: leadData.fatherName || null,
          motherName: leadData.motherName || null,
          guardianMobile: leadData.guardianMobile || null,
          address: leadData.address || null,
          city: leadData.city || null,
          state: leadData.state || null,
          pincode: leadData.pincode || null,
          qualification: leadData.qualification || null,
          passingYear: leadData.passingYear || null,
          percentage: leadData.percentage || null,
          interestedCourse: leadData.interestedCourse,
          preferredBranch: leadData.preferredBranch || null,
          preferredBatch: leadData.preferredBatch || null,
          remarks: leadData.remarks || null,
          status: 'Open',
          leadSource: 'REFERRAL',
          createdBy: userId,
        },
        include: {
          createdUser: true,
          branch: true,
        },
      });

      // Also record first primary occurrence
      await tx.leadOccurrence.create({
        data: {
          primaryLeadId: newLead.id,
          organizationId,
          branchId,
          submittedBy: userId,
          mobile: cleanMobile,
          leadSource: 'REFERRAL',
          submissionType: 'PRIMARY',
          institutionName: institutionName || null,
        },
      });

      // Audit log entry
      await tx.leadAuditLog.create({
        data: {
          userId,
          organizationId,
          branchId,
          action: 'Lead Submitted',
          leadId: newLead.id,
          details: {
            leadNumber: newLead.leadNumber,
            mobile: cleanMobile,
            studentName: `${newLead.firstName} ${newLead.lastName || ''}`.trim(),
            institutionName,
          },
          ipAddress,
          userAgent,
        },
      });

      return {
        isDuplicate: false,
        status: 'PRIMARY',
        leadNumber: newLead.leadNumber,
        lead: newLead,
      };
    });
  }

  /**
   * Get all Primary leads with duplicate occurrences count & details for Branch Admin / Super Admin
   */
  async getLeadsWithOccurrences(params: {
    organizationId: string;
    branchId?: string;
    isSuperAdmin?: boolean;
    search?: string;
  }) {
    const { organizationId, branchId, isSuperAdmin, search } = params;

    const whereClause: any = {
      organizationId,
      deletedAt: null,
    };

    if (!isSuperAdmin && branchId && branchId !== 'all' && branchId !== 'branch-all') {
      whereClause.branchId = branchId;
    }

    if (search && search.trim() !== '') {
      const q = search.trim();
      whereClause.OR = [
        { leadNumber: { contains: q, mode: 'insensitive' } },
        { firstName: { contains: q, mode: 'insensitive' } },
        { lastName: { contains: q, mode: 'insensitive' } },
        { mobile: { contains: q } },
        { email: { contains: q, mode: 'insensitive' } },
      ];
    }

    const leads = await this.prisma.lead.findMany({
      where: whereClause,
      include: {
        createdUser: true,
        assignedUser: { select: { id: true, firstName: true, lastName: true, email: true } },
        assignedTelecaller: { select: { id: true, firstName: true, lastName: true, email: true } },
        assignedCounselor: { select: { id: true, firstName: true, lastName: true, email: true } },
        branch: true,
        organization: true,
        followups: {
          where: { deletedAt: null },
          orderBy: { scheduledAt: 'desc' },
          take: 5,
        },
        counselingSessions: {
          where: { deletedAt: null },
          include: {
            counselor: { select: { id: true, firstName: true, lastName: true, email: true } },
          },
          orderBy: { scheduledAt: 'desc' },
          take: 3,
        },
        occurrences: {
          include: {
            submittedUser: true,
            branch: true,
          },
          orderBy: { createdAt: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return leads.map((lead) => ({
      ...lead,
      duplicateCount: Math.max(0, lead.occurrences.length - 1),
      firstSubmittedBy: lead.createdUser
        ? {
            id: lead.createdUser.id,
            name: `${lead.createdUser.firstName} ${lead.createdUser.lastName}`.trim(),
            email: lead.createdUser.email,
            institutionName: lead.createdUser.institutionName || null,
            designation: lead.createdUser.designation,
          }
        : null,
    }));
  }

  /**
   * Get complete duplicate submission timeline history for a specific lead ID
   */
  async getDuplicateTimeline(leadId: string) {
    const lead = await this.prisma.lead.findUnique({
      where: { id: leadId },
      include: {
        createdUser: true,
        branch: true,
        organization: true,
        occurrences: {
          include: {
            submittedUser: true,
            branch: true,
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!lead) return null;

    return {
      primaryLead: {
        id: lead.id,
        leadNumber: lead.leadNumber,
        studentName: `${lead.firstName} ${lead.lastName || ''}`.trim(),
        mobile: lead.mobile,
        email: lead.email,
        interestedCourse: lead.interestedCourse,
        leadSource: lead.leadSource,
        status: lead.status,
        submittedBy: `${lead.createdUser?.firstName || ''} ${lead.createdUser?.lastName || ''}`.trim() || lead.createdUser?.email || 'User',
        institution: lead.createdUser?.institutionName || 'N/A',
        branch: lead.branch?.branchName || 'Main Branch',
        role: lead.createdUser?.designation || 'Lead Entry User',
        submittedAt: lead.createdAt,
      },
      occurrences: lead.occurrences.map((occ, idx) => ({
        occurrenceId: occ.id,
        sequence: idx + 1,
        submissionType: occ.submissionType,
        submittedBy: `${occ.submittedUser?.firstName || ''} ${occ.submittedUser?.lastName || ''}`.trim() || occ.submittedUser?.email || 'User',
        institution: occ.institutionName || occ.submittedUser?.institutionName || 'N/A',
        branch: occ.branch?.branchName || 'Main Branch',
        role: occ.submittedUser?.designation || 'Lead Entry User',
        submittedAt: occ.createdAt,
        mobile: occ.mobile,
        leadSource: occ.leadSource,
      })),
    };
  }
}
