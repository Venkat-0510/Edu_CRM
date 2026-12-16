import { Injectable, BadRequestException, NotFoundException, Optional } from '@nestjs/common';
import { LeadEntryRepository } from './lead-entry.repository';
import { CreateSingleLeadDto } from './dto/create-single-lead.dto';
import { DashboardEventsService } from '../../../websocket/dashboard-events.service';

@Injectable()
export class LeadEntryService {
  constructor(
    private readonly repository: LeadEntryRepository,
    @Optional() private readonly dashboardEvents?: DashboardEventsService,
  ) {}

  /**
   * Add Single Lead
   */
  async addSingleLead(user: any, dto: CreateSingleLeadDto, ipAddress?: string, userAgent?: string) {
    if (!dto.firstName || !dto.firstName.trim()) {
      throw new BadRequestException('First Name is required');
    }
    if (!dto.mobile || !dto.mobile.trim()) {
      throw new BadRequestException('Mobile number is required');
    }
    if (!dto.interestedCourse || !dto.interestedCourse.trim()) {
      throw new BadRequestException('Interested Course is required');
    }

    const cleanMobile = dto.mobile.trim().replace(/\D/g, '');
    if (cleanMobile.length < 10) {
      throw new BadRequestException('Mobile number must contain at least 10 valid digits');
    }

    const leadData = {
      ...dto,
      mobile: cleanMobile,
    };

    const result = await this.repository.submitSingleLead({
      userId: user.sub || user.id,
      organizationId: user.organizationId,
      branchId: user.branchId,
      institutionName: user.institutionName,
      leadData,
      ipAddress,
      userAgent,
    });

    if (result.isDuplicate) {
      return {
        success: true,
        message: 'Duplicate lead detected',
        data: {
          primaryLeadId: result.primaryLeadId,
          primaryLeadNumber: result.primaryLeadNumber,
          status: 'DUPLICATE',
          isSameUser: result.primaryCreatedBy === (user.sub || user.id),
        },
        errors: null,
      };
    }

    this.dashboardEvents?.emitInvalidation({
      event: 'lead.created',
      organizationId: user?.organizationId || null,
      branchId: user?.branchId || null,
    });

    return {
      success: true,
      message: 'Lead submitted successfully',
      data: {
        leadNumber: result.leadNumber,
        status: 'PRIMARY',
        id: result.lead.id,
      },
      errors: null,
    };
  }

  /**
   * Check Mobile Number Duplicate Status
   */
  async checkMobile(organizationId: string, mobile: string) {
    const cleanMobile = (mobile || '').trim().replace(/\D/g, '');
    if (!cleanMobile) {
      return { exists: false, message: 'Invalid mobile' };
    }

    const existing = await this.repository.findLeadByMobile(organizationId, cleanMobile);
    if (existing) {
      return {
        exists: true,
        primaryLeadId: existing.id,
        primaryLeadNumber: existing.leadNumber,
        studentName: `${existing.firstName} ${existing.lastName || ''}`.trim(),
      };
    }

    return { exists: false };
  }

  /**
   * Preview Bulk Lead Import
   */
  async previewBulkLeads(user: any, items: any[]) {
    if (!Array.isArray(items) || items.length === 0) {
      throw new BadRequestException('Bulk items array must not be empty');
    }

    const seenMobiles = new Set<string>();
    const previewRows: any[] = [];

    let newCount = 0;
    let duplicateCount = 0;
    let invalidCount = 0;

    for (let idx = 0; idx < items.length; idx++) {
      const raw = items[idx] || {};
      
      // Auto-match headers flexibly
      const firstName = (raw.first_name || raw.firstName || raw['First Name'] || raw['Student Name'] || raw['Name'] || raw.studentName || '').toString().trim();
      const lastName = (raw.last_name || raw.lastName || raw['Last Name'] || '').toString().trim();
      const mobileRaw = (raw.mobile || raw.mobile_number || raw['Mobile'] || raw['Mobile Number'] || raw['Phone'] || raw.phone || '').toString().trim();
      const cleanMobile = mobileRaw.replace(/\D/g, '');
      const email = (raw.email || raw['Email'] || raw['Email ID'] || raw.email_id || '').toString().trim().toLowerCase();
      const course = (raw.interested_course || raw.interestedCourse || raw['Interested Course'] || raw['Course'] || raw.course || '').toString().trim();

      let status = 'NEW';
      let reason = 'Valid lead record';
      let isValid = true;

      if (!cleanMobile || cleanMobile.length < 10) {
        status = 'INVALID';
        reason = 'Invalid mobile number (must be 10 digits)';
        isValid = false;
        invalidCount++;
      } else if (!firstName) {
        status = 'INVALID';
        reason = 'First Name missing';
        isValid = false;
        invalidCount++;
      } else if (!course) {
        status = 'INVALID';
        reason = 'Interested Course missing';
        isValid = false;
        invalidCount++;
      } else {
        // Check DB for mobile duplicate in organization
        const dbLead = await this.repository.findLeadByMobile(user.organizationId, cleanMobile);
        if (dbLead) {
          status = 'DUPLICATE';
          reason = `Existing Primary: ${dbLead.leadNumber}`;
          duplicateCount++;
        } else if (seenMobiles.has(cleanMobile)) {
          status = 'DUPLICATE';
          reason = `Duplicate mobile within uploaded file`;
          duplicateCount++;
        } else {
          status = 'NEW';
          reason = 'New unique lead';
          newCount++;
        }

        seenMobiles.add(cleanMobile);
      }

      previewRows.push({
        rowNumber: idx + 1,
        studentName: `${firstName} ${lastName}`.trim() || 'N/A',
        firstName,
        lastName,
        mobile: cleanMobile || mobileRaw,
        email,
        interestedCourse: course || 'General Inquiry',
        gender: (raw.gender || raw['Gender'] || '').toString().trim(),
        dateOfBirth: (raw.date_of_birth || raw.dateOfBirth || raw['Date of Birth'] || '').toString().trim(),
        whatsapp: (raw.whatsapp || raw['WhatsApp'] || '').toString().trim(),
        fatherName: (raw.father_name || raw.fatherName || raw['Father Name'] || '').toString().trim(),
        motherName: (raw.mother_name || raw.motherName || raw['Mother Name'] || '').toString().trim(),
        guardianMobile: (raw.guardian_mobile || raw.guardianMobile || raw['Guardian Mobile'] || '').toString().trim(),
        address: (raw.address || raw['Address'] || '').toString().trim(),
        city: (raw.city || raw['City'] || '').toString().trim(),
        state: (raw.state || raw['State'] || '').toString().trim(),
        pincode: (raw.pincode || raw['Pincode'] || '').toString().trim(),
        qualification: (raw.qualification || raw['Qualification'] || '').toString().trim(),
        passingYear: (raw.passing_year || raw.passingYear || raw['Passing Year'] || '').toString().trim(),
        percentage: (raw.percentage || raw['Percentage'] || '').toString().trim(),
        preferredBranch: (raw.preferred_branch || raw.preferredBranch || raw['Preferred Branch'] || '').toString().trim(),
        preferredBatch: (raw.preferred_batch || raw.preferredBatch || raw['Preferred Batch'] || '').toString().trim(),
        remarks: (raw.remarks || raw['Remarks'] || '').toString().trim(),
        status,
        reason,
        isValid,
      });
    }

    return {
      success: true,
      message: `Bulk preview generated: ${newCount} New, ${duplicateCount} Duplicates, ${invalidCount} Invalid`,
      summary: {
        totalRows: items.length,
        newLeads: newCount,
        duplicateLeads: duplicateCount,
        invalidRows: invalidCount,
      },
      data: previewRows,
    };
  }

  /**
   * Process & Confirm Bulk Lead Upload
   */
  async processBulkImport(user: any, items: any[], ipAddress?: string, userAgent?: string) {
    if (!Array.isArray(items) || items.length === 0) {
      throw new BadRequestException('No items provided for import confirmation');
    }

    let createdPrimary = 0;
    let createdDuplicates = 0;
    const results: any[] = [];

    for (const item of items) {
      if (item.status === 'INVALID' || !item.mobile || !item.firstName || !item.interestedCourse) {
        continue; // Skip invalid rows
      }

      const dto: CreateSingleLeadDto = {
        firstName: item.firstName,
        lastName: item.lastName,
        gender: item.gender,
        dateOfBirth: item.dateOfBirth,
        mobile: item.mobile,
        whatsapp: item.whatsapp,
        email: item.email,
        fatherName: item.fatherName,
        motherName: item.motherName,
        guardianMobile: item.guardianMobile,
        address: item.address,
        city: item.city,
        state: item.state,
        pincode: item.pincode,
        qualification: item.qualification,
        passingYear: item.passingYear,
        percentage: item.percentage,
        interestedCourse: item.interestedCourse,
        preferredBranch: item.preferredBranch,
        preferredBatch: item.preferredBatch,
        remarks: item.remarks,
      };

      const res = await this.repository.submitSingleLead({
        userId: user.sub || user.id,
        organizationId: user.organizationId,
        branchId: user.branchId,
        institutionName: user.institutionName,
        leadData: dto,
        ipAddress,
        userAgent,
      });

      if (res.isDuplicate) {
        createdDuplicates++;
      } else {
        createdPrimary++;
      }

      results.push(res);
    }

    if (createdPrimary > 0 || createdDuplicates > 0) {
      this.dashboardEvents?.emitInvalidation({
        event: 'lead.created',
        organizationId: user?.organizationId || null,
        branchId: user?.branchId || null,
      });
    }

    return {
      success: true,
      message: `Bulk import completed: ${createdPrimary} new primary leads created, ${createdDuplicates} duplicate occurrences recorded`,
      data: {
        totalProcessed: results.length,
        createdPrimary,
        createdDuplicates,
      },
    };
  }

  /**
   * Get User Dashboard Stats
   */
  async getDashboardStats(user: any) {
    const userId = user.sub || user.id;
    const totalAdded = await this.repository.countLeadsSubmittedByUser(userId);

    return {
      success: true,
      data: {
        totalLeadsAdded: totalAdded,
        institutionName: user.institutionName || 'College Partner',
        branchName: user.branchName || 'Bangalore Branch',
      },
    };
  }

  /**
   * Get Duplicate History Timeline for Branch Admin / Super Admin
   */
  async getDuplicateTimeline(leadId: string) {
    const timeline = await this.repository.getDuplicateTimeline(leadId);
    if (!timeline) {
      throw new NotFoundException(`Lead with ID ${leadId} not found`);
    }

    return {
      success: true,
      data: timeline,
    };
  }

  /**
   * Generate Sample CSV / Excel Headers for download
   */
  getSampleTemplateHeaders() {
    return {
      headers: [
        'first_name',
        'last_name',
        'gender',
        'date_of_birth',
        'mobile',
        'whatsapp',
        'email',
        'father_name',
        'mother_name',
        'guardian_mobile',
        'address',
        'city',
        'state',
        'pincode',
        'qualification',
        'passing_year',
        'percentage',
        'interested_course',
        'preferred_branch',
        'preferred_batch',
        'remarks',
      ],
      sampleRow: {
        first_name: 'Rahul',
        last_name: 'Kumar',
        gender: 'Male',
        date_of_birth: '2004-05-15',
        mobile: '9876543210',
        whatsapp: '9876543210',
        email: 'rahul.kumar@example.com',
        father_name: 'Suresh Kumar',
        mother_name: 'Anita Kumar',
        guardian_mobile: '9876543211',
        address: '123 Mg Road',
        city: 'Bangalore',
        state: 'Karnataka',
        pincode: '560001',
        qualification: 'PUC / 12th',
        passing_year: '2024',
        percentage: '85.5%',
        interested_course: 'BCA Cloud Computing',
        preferred_branch: 'Bangalore Main',
        preferredBatch: 'Morning Batch',
        remarks: 'Student interested in immediate admission',
      },
    };
  }
}
