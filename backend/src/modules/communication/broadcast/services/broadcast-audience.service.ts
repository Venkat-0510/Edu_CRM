import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../../database/prisma.service';

export interface AudienceResolutionResult {
  totalMatched: number;
  eligibleRecipients: Array<{
    contactId?: string;
    recipientName: string;
    phoneNumber: string;
    course?: string;
    branchId?: string;
    branchName?: string;
    email?: string;
    city?: string;
    leadNumber?: string;
    status?: string;
    isExistingInCrm?: boolean;
    existingLeadDetails?: {
      id?: string;
      leadNumber?: string;
      studentName?: string;
      status?: string;
      branchName?: string;
    };
    customAttributes?: Record<string, any>;
  }>;
  excludedRecipients: Array<{
    contactId?: string;
    recipientName: string;
    phoneNumber: string;
    reason: 'OPTED_OUT' | 'INVALID_PHONE' | 'DUPLICATE_NUMBER' | 'CROSS_TENANT_UNAUTHORIZED';
  }>;
  duplicatesRemoved: number;
  existingInCrmCount?: number;
  newContactsCount?: number;
}

@Injectable()
export class BroadcastAudienceService {
  private readonly logger = new Logger(BroadcastAudienceService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Normalizes a phone number to standard international format (e.g., 91XXXXXXXXXX)
   */
  normalizePhoneNumber(rawPhone: string): string | null {
    if (!rawPhone) return null;
    const digits = rawPhone.replace(/\D/g, '');
    if (digits.length === 10) {
      return `91${digits}`;
    }
    if (digits.length === 12 && digits.startsWith('91')) {
      return digits;
    }
    if (digits.length >= 10 && digits.length <= 15) {
      return digits;
    }
    return null;
  }

  /**
   * Resolves audience leads based on filters and validates consent, validity, and duplication
   */
  async resolveAudience(
    organizationId: string,
    authorizedBranchId: string | null,
    filter: any = {},
  ): Promise<AudienceResolutionResult> {
    this.logger.log(`Resolving audience for Org: ${organizationId}, Branch: ${authorizedBranchId || 'ALL'}`);

    // A. Handle Direct Uploaded Contacts (Excel / CSV)
    if (filter?.sourceType === 'EXCEL_UPLOAD' || (Array.isArray(filter?.uploadedContacts) && filter.uploadedContacts.length > 0)) {
      const rawContacts: any[] = Array.isArray(filter?.uploadedContacts) ? filter.uploadedContacts : [];
      const totalMatched = rawContacts.length;

      // 1. Fetch Opt-Out numbers for this organization
      const optOutRecords = await this.prisma.whatsAppOptOut.findMany({
        where: { organizationId },
        select: { phoneNumber: true },
      });
      const optOutSet = new Set<string>();
      for (const o of optOutRecords) {
        const norm = this.normalizePhoneNumber(o.phoneNumber);
        if (norm) optOutSet.add(norm);
        optOutSet.add(o.phoneNumber.replace(/\D/g, '').slice(-10));
      }

      // 2. Pre-fetch existing CRM leads to check which uploaded contacts exist in the CRM
      const clean10List: string[] = [];
      const emailList: string[] = [];
      for (const c of rawContacts) {
        const rawPhone = c.phoneNumber || c.phone || c.mobile || '';
        const norm = this.normalizePhoneNumber(rawPhone);
        if (norm && norm.length >= 10) {
          clean10List.push(norm.slice(-10));
        }
        const rawEmail = (c.email || '').trim().toLowerCase();
        if (rawEmail && rawEmail.includes('@')) {
          emailList.push(rawEmail);
        }
      }

      const orConditions: any[] = [];
      const uniqueClean10s = Array.from(new Set(clean10List));
      const uniqueEmails = Array.from(new Set(emailList));
      if (uniqueClean10s.length > 0) {
        orConditions.push({ mobile: { in: uniqueClean10s } });
        orConditions.push({ whatsapp: { in: uniqueClean10s } });
      }
      if (uniqueEmails.length > 0) {
        orConditions.push({ email: { in: uniqueEmails } });
      }

      const existingLeads = orConditions.length > 0
        ? await this.prisma.lead.findMany({
            where: {
              organizationId,
              deletedAt: null,
              OR: orConditions,
            },
            select: {
              id: true,
              leadNumber: true,
              firstName: true,
              lastName: true,
              mobile: true,
              whatsapp: true,
              email: true,
              status: true,
              branchId: true,
              branch: { select: { branchName: true } },
            },
          })
        : [];

      const existingLeadMap = new Map<string, any>();
      for (const l of existingLeads) {
        if (l.mobile) {
          const m10 = l.mobile.replace(/\D/g, '').slice(-10);
          if (m10) existingLeadMap.set(m10, l);
        }
        if (l.whatsapp) {
          const w10 = l.whatsapp.replace(/\D/g, '').slice(-10);
          if (w10) existingLeadMap.set(w10, l);
        }
        if (l.email) {
          existingLeadMap.set(l.email.trim().toLowerCase(), l);
        }
      }

      const eligibleRecipients: AudienceResolutionResult['eligibleRecipients'] = [];
      const excludedRecipients: AudienceResolutionResult['excludedRecipients'] = [];
      const seenPhoneNumbers = new Set<string>();
      let duplicatesRemoved = 0;

      let defaultBranchName = 'Main Branch';
      if (authorizedBranchId && authorizedBranchId !== 'all' && authorizedBranchId !== 'branch-all') {
        const br = await this.prisma.branch.findUnique({
          where: { id: authorizedBranchId },
          select: { branchName: true },
        });
        if (br?.branchName) defaultBranchName = br.branchName;
      }

      for (const contact of rawContacts) {
        const rawName = contact.recipientName || contact.name || contact.studentName || 'Student';
        const rawPhone = contact.phoneNumber || contact.phone || contact.mobile || '';
        const normalizedPhone = this.normalizePhoneNumber(rawPhone);

        // Check if selectedContactIds filter is active
        const contactIdentifier = contact.contactId || contact.id || normalizedPhone;
        if (filter?.selectedContactIds && Array.isArray(filter.selectedContactIds) && filter.selectedContactIds.length > 0) {
          const selectedSet = new Set(filter.selectedContactIds);
          if (!selectedSet.has(contactIdentifier) && !selectedSet.has(normalizedPhone) && !selectedSet.has(rawPhone)) {
            continue;
          }
        }

        // Check phone validity
        if (!normalizedPhone) {
          excludedRecipients.push({
            contactId: contact.contactId || undefined,
            recipientName: rawName,
            phoneNumber: rawPhone || 'N/A',
            reason: 'INVALID_PHONE',
          });
          continue;
        }

        const clean10 = normalizedPhone.slice(-10);
        const contactEmail = (contact.email || '').trim().toLowerCase();
        const matchedLead = existingLeadMap.get(clean10) || (contactEmail ? existingLeadMap.get(contactEmail) : null);
        const isExistingInCrm = Boolean(matchedLead);

        // Check opt-out consent
        const checkConsent = filter?.requireConsent !== false && filter?.hasConsentOnly !== false;
        if (checkConsent && (optOutSet.has(normalizedPhone) || optOutSet.has(clean10))) {
          excludedRecipients.push({
            contactId: contact.contactId || undefined,
            recipientName: rawName,
            phoneNumber: normalizedPhone,
            reason: 'OPTED_OUT',
          });
          continue;
        }

        // Check duplicate within the uploaded list
        if (seenPhoneNumbers.has(clean10)) {
          duplicatesRemoved++;
          excludedRecipients.push({
            contactId: contact.contactId || undefined,
            recipientName: rawName,
            phoneNumber: normalizedPhone,
            reason: 'DUPLICATE_NUMBER',
          });
          continue;
        }

        // Contact is eligible
        seenPhoneNumbers.add(clean10);
        eligibleRecipients.push({
          contactId: contact.contactId || matchedLead?.id || undefined,
          recipientName: String(rawName).trim(),
          phoneNumber: normalizedPhone,
          course: contact.course || contact.remark || contact.custom1 || 'General',
          branchId: authorizedBranchId || matchedLead?.branchId || undefined,
          branchName: matchedLead?.branch?.branchName || defaultBranchName,
          email: contact.email || matchedLead?.email || undefined,
          city: contact.city || undefined,
          leadNumber: matchedLead?.leadNumber || contact.leadNumber || undefined,
          status: isExistingInCrm ? `CRM Lead (${matchedLead.status || 'Active'})` : 'New Contact',
          isExistingInCrm,
          existingLeadDetails: matchedLead
            ? {
                id: matchedLead.id,
                leadNumber: matchedLead.leadNumber,
                studentName: [matchedLead.firstName, matchedLead.lastName].filter(Boolean).join(' ') || 'Lead',
                status: matchedLead.status,
                branchName: matchedLead?.branch?.branchName || defaultBranchName,
              }
            : undefined,
          customAttributes: contact.customAttributes || contact,
        });
      }

      const existingInCrmCount = eligibleRecipients.filter((r) => r.isExistingInCrm).length;
      const newContactsCount = eligibleRecipients.filter((r) => !r.isExistingInCrm).length;

      this.logger.log(
        `Uploaded audience resolution complete: Matched: ${totalMatched}, Eligible: ${eligibleRecipients.length} (${existingInCrmCount} in CRM, ${newContactsCount} new), Excluded: ${excludedRecipients.length}, Duplicates Removed: ${duplicatesRemoved}`,
      );

      return {
        totalMatched,
        eligibleRecipients,
        excludedRecipients,
        duplicatesRemoved,
        existingInCrmCount,
        newContactsCount,
      };
    }

    // B. Build Lead Query (from CRM Database)
    const where: any = {
      organizationId,
      deletedAt: null,
    };

    const andConditions: any[] = [];

    // Branch Isolation
    if (authorizedBranchId && authorizedBranchId !== 'all' && authorizedBranchId !== 'branch-all') {
      where.branchId = authorizedBranchId;
    } else if (filter?.branches && Array.isArray(filter.branches) && filter.branches.length > 0) {
      const branchIds = filter.branches.filter((b: string) => b && b !== 'all' && b !== 'branch-all');
      if (branchIds.length > 0) {
        const orgBranches = await this.prisma.branch.findMany({
          where: { organizationId, id: { in: branchIds }, deletedAt: null },
          select: { id: true },
        });
        where.branchId = { in: orgBranches.map((b) => b.id) };
      }
    }

    // Status filter
    const statuses = filter?.statuses || (filter?.status ? [filter.status] : (filter?.leadStatus ? [filter.leadStatus] : []));
    if (statuses && Array.isArray(statuses) && statuses.length > 0) {
      const validStatuses = statuses.filter((s: string) => s && s !== 'ALL');
      if (validStatuses.length === 1) {
        andConditions.push({ status: { equals: validStatuses[0], mode: 'insensitive' } });
      } else if (validStatuses.length > 1) {
        andConditions.push({
          OR: validStatuses.map((s: string) => ({ status: { equals: s, mode: 'insensitive' } })),
        });
      }
    }

    // Course filter
    const courses = filter?.courses || (filter?.course ? [filter.course] : (filter?.courseInterest ? [filter.courseInterest] : []));
    if (courses && Array.isArray(courses) && courses.length > 0) {
      const validCourses = courses.filter((c: string) => c && c !== 'ALL');
      if (validCourses.length === 1) {
        andConditions.push({ interestedCourse: { equals: validCourses[0], mode: 'insensitive' } });
      } else if (validCourses.length > 1) {
        andConditions.push({
          OR: validCourses.map((c: string) => ({ interestedCourse: { equals: c, mode: 'insensitive' } })),
        });
      }
    }

    // Lead Source filter
    const leadSources = filter?.leadSources || (filter?.leadSource ? [filter.leadSource] : []);
    if (leadSources && Array.isArray(leadSources) && leadSources.length > 0) {
      const validSources = leadSources.filter((s: string) => s && s !== 'ALL');
      if (validSources.length === 1) {
        andConditions.push({ leadSource: { equals: validSources[0], mode: 'insensitive' } });
      } else if (validSources.length > 1) {
        andConditions.push({
          OR: validSources.map((s: string) => ({ leadSource: { equals: s, mode: 'insensitive' } })),
        });
      }
    }

    // Assigned User / Counselor / Telecaller filter
    const assigned = filter?.assignedTo || (filter?.assignedUserId ? [filter.assignedUserId] : []);
    if (assigned && Array.isArray(assigned) && assigned.length > 0) {
      const validAssigned = assigned.filter((a: string) => a && a !== 'ALL');
      if (validAssigned.length > 0) {
        andConditions.push({
          OR: [
            { assignedUserId: { in: validAssigned } },
            { assignedCounselorId: { in: validAssigned } },
            { assignedTelecallerId: { in: validAssigned } },
          ],
        });
      }
    }

    // Selected Contact IDs
    if (filter?.selectedContactIds && Array.isArray(filter.selectedContactIds) && filter.selectedContactIds.length > 0) {
      where.id = { in: filter.selectedContactIds };
    }

    // Search query by name or mobile
    if (filter?.search && typeof filter.search === 'string' && filter.search.trim().length > 0) {
      const q = filter.search.trim();
      andConditions.push({
        OR: [
          { firstName: { contains: q, mode: 'insensitive' } },
          { lastName: { contains: q, mode: 'insensitive' } },
          { mobile: { contains: q } },
          { whatsapp: { contains: q } },
        ],
      });
    }

    if (andConditions.length > 0) {
      where.AND = andConditions;
    }

    // Fetch matching leads from database
    const leads = await this.prisma.lead.findMany({
      where,
      include: {
        branch: { select: { id: true, branchName: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 10000, // Safe bound to protect memory
    });

    const totalMatched = leads.length;

    // 2. Fetch Opt-Out numbers for this organization
    const optOutRecords = await this.prisma.whatsAppOptOut.findMany({
      where: { organizationId },
      select: { phoneNumber: true },
    });
    const optOutSet = new Set<string>();
    for (const o of optOutRecords) {
      const norm = this.normalizePhoneNumber(o.phoneNumber);
      if (norm) optOutSet.add(norm);
      optOutSet.add(o.phoneNumber.replace(/\D/g, '').slice(-10));
    }

    // 3. Process each lead and classify eligible vs excluded
    const eligibleRecipients: AudienceResolutionResult['eligibleRecipients'] = [];
    const excludedRecipients: AudienceResolutionResult['excludedRecipients'] = [];
    const seenPhoneNumbers = new Set<string>();
    let duplicatesRemoved = 0;

    for (const lead of leads) {
      const fullName = `${lead.firstName} ${lead.lastName || ''}`.trim() || 'Student';
      const rawPhone = lead.whatsapp || lead.mobile || (lead as any).phone || '';
      const normalizedPhone = this.normalizePhoneNumber(rawPhone);

      // Check phone validity
      if (!normalizedPhone) {
        excludedRecipients.push({
          contactId: lead.id,
          recipientName: fullName,
          phoneNumber: rawPhone || 'N/A',
          reason: 'INVALID_PHONE',
        });
        continue;
      }

      const clean10 = normalizedPhone.slice(-10);

      // Check opt-out consent
      if (optOutSet.has(normalizedPhone) || optOutSet.has(clean10)) {
        excludedRecipients.push({
          contactId: lead.id,
          recipientName: fullName,
          phoneNumber: normalizedPhone,
          reason: 'OPTED_OUT',
        });
        continue;
      }

      // Check duplicate within the campaign
      if (seenPhoneNumbers.has(clean10)) {
        duplicatesRemoved++;
        excludedRecipients.push({
          contactId: lead.id,
          recipientName: fullName,
          phoneNumber: normalizedPhone,
          reason: 'DUPLICATE_NUMBER',
        });
        continue;
      }

      // Contact is eligible
      seenPhoneNumbers.add(clean10);
      eligibleRecipients.push({
        contactId: lead.id,
        recipientName: fullName,
        phoneNumber: normalizedPhone,
        course: lead.interestedCourse || 'General',
        branchId: lead.branchId,
        branchName: lead.branch?.branchName || 'Main Branch',
        email: lead.email || undefined,
        city: lead.city || undefined,
        leadNumber: lead.leadNumber || undefined,
        status: lead.status || undefined,
      });
    }

    this.logger.log(
      `Audience resolution complete: Matched: ${totalMatched}, Eligible: ${eligibleRecipients.length}, Excluded: ${excludedRecipients.length}, Duplicates Removed: ${duplicatesRemoved}`,
    );

    return {
      totalMatched,
      eligibleRecipients,
      excludedRecipients,
      duplicatesRemoved,
    };
  }

  /**
   * Returns distinct filter options (statuses, courses, lead sources, and staff counselors)
   * available for the organization and branch to populate audience selection dropdowns.
   */
  async getFilterOptions(organizationId: string, authorizedBranchId: string | null) {
    const leadWhere: any = { organizationId, deletedAt: null };
    if (authorizedBranchId && authorizedBranchId !== 'all' && authorizedBranchId !== 'branch-all') {
      leadWhere.branchId = authorizedBranchId;
    }

    // 1. Query distinct values from real leads in DB
    const [distinctStatuses, distinctCourses, distinctSources] = await Promise.all([
      this.prisma.lead.findMany({
        where: leadWhere,
        select: { status: true },
        distinct: ['status'],
      }),
      this.prisma.lead.findMany({
        where: leadWhere,
        select: { interestedCourse: true },
        distinct: ['interestedCourse'],
      }),
      this.prisma.lead.findMany({
        where: leadWhere,
        select: { leadSource: true },
        distinct: ['leadSource'],
      }),
    ]);

    // Distinct Statuses
    const statusSet = new Set<string>();
    for (const item of distinctStatuses) {
      if (item.status && item.status.trim()) {
        statusSet.add(item.status.trim());
      }
    }
    const standardStatuses = [
      'Open',
      'Admission Ready',
      'New',
      'Contacted',
      'Interested',
      'Prospect',
      'Application Submitted',
      'Admitted',
      'Enrolled',
      'Lost',
    ];
    for (const s of standardStatuses) {
      statusSet.add(s);
    }

    // Distinct Courses from leads
    const courseSet = new Set<string>();
    for (const item of distinctCourses) {
      if (item.interestedCourse && item.interestedCourse.trim()) {
        courseSet.add(item.interestedCourse.trim());
      }
    }

    // Distinct Sources
    const sourceSet = new Set<string>();
    for (const item of distinctSources) {
      if (item.leadSource && item.leadSource.trim()) {
        sourceSet.add(item.leadSource.trim());
      }
    }
    try {
      const dbSources = await this.prisma.leadSource.findMany({
        where: { organizationId, status: 'ACTIVE' as any },
        select: { name: true },
      });
      for (const s of dbSources) {
        if (s.name && s.name.trim()) {
          sourceSet.add(s.name.trim());
        }
      }
    } catch {
      // Ignored if leadSource table isn't populated
    }
    const standardSources = [
      'Website',
      'WhatsApp',
      'WhatsApp Ad',
      'Walk-in',
      'Social Media',
      'Referral',
      'Education Fair',
      'Facebook',
      'Google Ads',
      'Direct',
    ];
    for (const s of standardSources) {
      sourceSet.add(s);
    }

    // Active Users (Counselors, Telecallers, Admins)
    const userWhere: any = {
      organizationId,
      deletedAt: null,
      status: 'ACTIVE' as any,
    };
    if (authorizedBranchId && authorizedBranchId !== 'all' && authorizedBranchId !== 'branch-all') {
      userWhere.OR = [
        { branchId: authorizedBranchId },
        { branchId: null },
      ];
    }
    const activeUsers = await this.prisma.user.findMany({
      where: userWhere,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        designation: true,
        permissionTemplate: { select: { name: true } },
      },
      orderBy: { firstName: 'asc' },
    });

    const counselorList = activeUsers.map((u) => {
      const fullName = `${u.firstName || ''} ${u.lastName || ''}`.trim() || 'Staff';
      const roleDesc = u.designation || u.permissionTemplate?.name || '';
      return {
        id: u.id,
        name: roleDesc ? `${fullName} (${roleDesc})` : fullName,
      };
    });

    return {
      statuses: Array.from(statusSet),
      courses: Array.from(courseSet).sort(),
      sources: Array.from(sourceSet),
      counselors: counselorList,
    };
  }
}
