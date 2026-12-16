import { Injectable, NotFoundException, BadRequestException, OnModuleInit } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { MastersService } from '../../masters/masters/services/masters.service';
import { PrismaService } from '../../../database/prisma.service';

export interface InstallmentItem {
  id: string;
  installmentNo: number;
  dueDate: string;
  amount: number;
  paidAmount: number;
  pendingAmount: number;
  status: 'Paid' | 'Partial' | 'Pending' | 'Overdue';
}

export interface PaymentReceipt {
  id: string;
  receiptNo: string;
  date: string;
  amount: number;
  paymentMode: 'UPI' | 'Net Banking' | 'Credit Card' | 'Cash' | 'Cheque';
  collectedBy: string;
  remarks?: string;
}

export interface AdmissionRecord {
  id: string;
  admissionNo: string;
  leadId: string;
  studentName: string;
  fatherName: string;
  motherName: string;
  photoUrl?: string;
  mobile: string;
  whatsapp: string;
  email: string;
  gender: 'Male' | 'Female' | 'Other';
  dob: string;
  address: string;
  city: string;
  state: string;
  pincode: string;

  qualification: string;
  board: string;
  passingYear: string;
  percentage: string;
  previousCollege?: string;
  entranceExam?: string;
  rank?: string;

  course: string;
  specialization: string;
  programType?: string;
  batch: string;
  academicYear: string;
  medium: string;
  duration: string;
  joiningDate: string;
  classTiming: string;
  branch: string;

  admissionDate: string;
  admissionType: 'Regular' | 'Lateral Entry' | 'Transfer';
  leadSource: string;
  status: string;
  assignedExecutive: string;
  assignedCounselor: string;
  priority: 'High' | 'Medium' | 'Low';
  remarks: string;

  registrationFee: number;
  admissionFee: number;
  courseFee: number;
  hostelFee: number;
  transportFee: number;
  discount: number;
  scholarship: number;

  masterBaseFee?: number;
  totalFee: number;
  paidAmount: number;
  pendingAmount: number;
  feeStatus: 'Not Configured' | 'Paid' | 'Partial' | 'Pending' | 'Overdue';
  installments: InstallmentItem[];
  paymentHistory: PaymentReceipt[];

  documentStatus: 'No Documents Configured' | 'Pending' | 'Uploaded' | 'Partially Verified' | 'Verified' | 'Rejected';
  documentsChecklist: any[];
  currentStage: number;
  timeline: any[];
  activityLogs: any[];
  studentId?: string;

  approvedAt?: string;
  approvedBy?: string;
  completedAt?: string;
  completedBy?: string;
  cancelledAt?: string;
  cancelledBy?: string;
  cancellationReason?: string;
  rejectedAt?: string;
  rejectedBy?: string;
  rejectionReason?: string;
  organizationId?: string;
}

import { StudentsService } from '../../admissions/students/students.service';
import { FinanceService } from '../../finance/fees/finance.service';

@Injectable()
export class AdmissionsService implements OnModuleInit {
  constructor(
    private readonly mastersService: MastersService,
    private readonly studentsService: StudentsService,
    private readonly financeService: FinanceService,
    private readonly prisma: PrismaService,
  ) { }

  private admissions: AdmissionRecord[] = [];
  private dataDir = path.resolve(process.cwd(), 'data');
  private dataFilePath = path.join(this.dataDir, 'admissions.json');

  private loadAdmissionsFromDisk() {
    try {
      if (fs.existsSync(this.dataFilePath)) {
        const raw = fs.readFileSync(this.dataFilePath, 'utf-8');
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          this.admissions = parsed;
        }
      }
    } catch (e) {
      console.warn('Error loading admissions from disk:', e);
    }
  }

  private persistAdmissionsToDisk() {
    try {
      if (!fs.existsSync(this.dataDir)) {
        fs.mkdirSync(this.dataDir, { recursive: true });
      }
      fs.writeFileSync(this.dataFilePath, JSON.stringify(this.admissions, null, 2), 'utf-8');
    } catch (e) {
      console.warn('Error persisting admissions to disk:', e);
    }
  }

  async onModuleInit() {
    this.loadAdmissionsFromDisk();
    await this.syncFromDatabaseLeads();
  }

  /**
   * Automatically discovers and syncs any leads from PostgreSQL DB that are marked
   * "Admission Ready" or "Converted" into AdmissionsService.
   */
  async syncFromDatabaseLeads() {
    try {
      const dbLeads = await this.prisma.lead.findMany({
        where: {
          status: { in: ['Admission Ready', 'Converted'] },
          deletedAt: null,
        },
        include: {
          branch: true,
        },
      });

      // Filter out only skeleton or invalid dummy admissions
      this.admissions = this.admissions.filter((a) => {
        if (!a) return false;
        const name = (a.studentName || '').toLowerCase().trim();
        const mobile = (a.mobile || '').replace(/\D/g, '');
        if (name === 'candidate' || name === 'student' || name === 'new student' || (name === 'student' && mobile === '9876543210')) {
          return false;
        }
        return true;
      });

      for (const lead of dbLeads) {
        const leadMobile = (lead.mobile || '').replace(/[^\d]/g, '');
        const leadDigits = (lead.leadNumber || '').replace(/\D/g, '');
        const existingIdx = this.admissions.findIndex(
          (a) =>
            (leadDigits && (a.id === `adm-ADM-2026-${leadDigits}` || a.admissionNo === `ADM-2026-${leadDigits}`)) ||
            a.leadId === lead.id ||
            a.leadId === lead.leadNumber ||
            (leadMobile.length >= 8 && (a.mobile || '').replace(/[^\d]/g, '') === leadMobile),
        );
        if (existingIdx >= 0) {
          const existing = this.admissions[existingIdx];
          if (!existing.fatherName || existing.fatherName === 'Father Name' || existing.fatherName === '-') {
            existing.fatherName = lead.fatherName || '';
          }
          if (!existing.motherName || existing.motherName === 'Mother Name' || existing.motherName === '-') {
            existing.motherName = lead.motherName || '';
          }
          if (!existing.address || existing.address === '-') existing.address = lead.address || '';
          if (!existing.city || existing.city === '-') existing.city = lead.city || '';
          if (!existing.state || existing.state === '-') existing.state = lead.state || '';
          if (!existing.pincode || existing.pincode === '-') existing.pincode = lead.pincode || '';
          if (!existing.qualification || existing.qualification === '-') existing.qualification = lead.qualification || '';
          if (!existing.board || existing.board === '-') existing.board = (lead as any).board || '';
          if (!existing.passingYear || existing.passingYear === '-') existing.passingYear = lead.passingYear || '';
          if (!existing.percentage || existing.percentage === '-') existing.percentage = lead.percentage || '';
          if (!existing.specialization || existing.specialization === '-') existing.specialization = (lead as any).specialization || '';
          if (!existing.academicYear || existing.academicYear === '-') existing.academicYear = (lead as any).academicYear || '';
          if (!existing.batch || existing.batch === '-') existing.batch = (lead as any).batch || '';
          continue;
        }
          const numDigits = (lead.leadNumber || '').replace(/\D/g, '') || Math.floor(1000 + Math.random() * 9000);
          const admissionNo = `ADM-2026-${numDigits}`;
          const studentName = `${lead.firstName || ''} ${lead.lastName || ''}`.trim() || 'Student';
          const newAdm: AdmissionRecord = {
            id: `adm-${admissionNo}`,
            admissionNo,
            leadId: lead.leadNumber || lead.id,
            studentName,
            fatherName: lead.fatherName || '',
            motherName: lead.motherName || '',
            mobile: lead.mobile,
            whatsapp: lead.whatsapp || lead.mobile,
            email: lead.email || '',
            gender: (lead.gender as any) || 'Male',
            dob: lead.dateOfBirth ? lead.dateOfBirth.toISOString().split('T')[0] : '',
            address: lead.address || '',
            city: lead.city || '',
            state: lead.state || '',
            pincode: lead.pincode || '',
            qualification: lead.qualification || '',
            board: (lead as any).board || '',
            passingYear: lead.passingYear || '',
            percentage: lead.percentage || '',
            course: lead.interestedCourse || '',
            specialization: (lead as any).specialization || '',
            programType: (lead as any).programType || (lead as any).preferredMode || '',
            batch: (lead as any).batch || '',
            academicYear: (lead as any).academicYear || '',
            medium: (lead as any).medium || 'English',
            duration: (lead as any).duration || '',
            joiningDate: new Date().toISOString().split('T')[0],
            classTiming: (lead as any).classTiming || '',
            branch: lead.branch?.branchName || 'V-TECH SOLUTIONS',
            admissionDate: new Date().toLocaleDateString('en-GB'),
            admissionType: 'Regular',
            leadSource: lead.leadSource || 'Counseling Conversion',
            status: lead.status === 'Converted' ? 'Approved' : 'New',
            assignedExecutive: 'Admin Staff',
            assignedCounselor: (lead as any).assignedCounselor || (lead as any).counselor || '',
            priority: 'Medium',
            remarks: lead.remarks || 'Counseling completed. Candidate ready for admission enrollment.',
            registrationFee: 0,
            admissionFee: 0,
            courseFee: 0,
            hostelFee: 0,
            transportFee: 0,
            discount: 0,
            scholarship: 0,
            totalFee: 0,
            paidAmount: 0,
            pendingAmount: 0,
            feeStatus: 'Pending',
            installments: [],
            paymentHistory: [],
            documentStatus: 'Pending',
            documentsChecklist: [
              { id: 'doc-1', name: '10th Marks Card', type: 'PDF/Image', required: true, status: 'Pending' },
              { id: 'doc-2', name: '12th / PUC Marks Card', type: 'PDF/Image', required: true, status: 'Pending' },
              { id: 'doc-3', name: 'Transfer Certificate (TC)', type: 'PDF/Image', required: true, status: 'Pending' },
              { id: 'doc-4', name: 'Aadhaar Card Copy', type: 'PDF/Image', required: true, status: 'Pending' },
            ],
            currentStage: 1,
            timeline: [],
            activityLogs: [
              {
                id: `act-${Date.now()}`,
                user: 'Ram s',
                action: 'Generated admission application from completed counseling',
                date: new Date().toLocaleDateString('en-GB'),
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                ipAddress: '192.168.1.15',
              },
            ],
          };
          this.admissions.unshift(newAdm);
      }
      this.persistAdmissionsToDisk();
    } catch (err) {
      console.warn('[AdmissionsService] Error syncing from database leads:', err);
    }
  }

  /**
   * Enriches admission with master course fee and dynamic calculations
   */
  private async computeAdmissionCalculations(adm: AdmissionRecord): Promise<AdmissionRecord> {
    const masters = await this.mastersService.getAcademicMasters();
    const courseName = (adm.course || '').trim().toLowerCase();

    // 1. Look up exact course fee from Fee Structures Master
    const feeMatch = (masters.feeStructures || []).find((f: any) => {
      const fc = (f.course || '').trim().toLowerCase();
      return fc && (fc === courseName || fc.includes(courseName) || courseName.includes(fc));
    });

    // 2. Look up Courses Master
    const courseMatch = (masters.courses || masters.all || []).find((m: any) => {
      const mcName = (m.name || '').trim().toLowerCase();
      const mcCode = (m.code || '').trim().toLowerCase();
      return mcName === courseName || mcName.includes(courseName) || courseName.includes(mcName) || (mcCode && mcCode === courseName);
    });

    const masterBaseFee = Number(
      feeMatch?.totalFee !== undefined && feeMatch?.totalFee !== null
        ? feeMatch.totalFee
        : (courseMatch as any)?.fee !== undefined && (courseMatch as any)?.fee !== null
        ? (courseMatch as any).fee
        : (courseMatch as any)?.totalFee !== undefined && (courseMatch as any)?.totalFee !== null
        ? (courseMatch as any).totalFee
        : adm.courseFee !== undefined && adm.courseFee !== null && adm.courseFee > 0
        ? adm.courseFee
        : 0
    );
    const discount = Number(adm.discount || 0);
    const scholarship = Number(adm.scholarship || 0);
    const totalNetFee = Math.max(0, masterBaseFee - (discount + scholarship));

    const history = adm.paymentHistory || [];
    const totalPaid = history.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
    const totalPending = Math.max(0, totalNetFee - totalPaid);

    let feeStatus: 'Not Configured' | 'Paid' | 'Partial' | 'Pending' | 'Overdue' = 'Pending';
    if (totalNetFee <= 0 && (!adm.installments || adm.installments.length === 0)) {
      feeStatus = 'Not Configured';
    } else if (totalPending === 0 && totalNetFee > 0) {
      feeStatus = 'Paid';
    } else if (totalPaid > 0) {
      feeStatus = 'Partial';
    } else {
      feeStatus = 'Pending';
    }

    // Allocate totalPaid across installments
    let remainingPaid = totalPaid;
    const installments = (adm.installments || []).map((inst) => {
      const scheduledAmount = Number(inst.amount) || 0;
      const paidForInst = Math.min(scheduledAmount, remainingPaid);
      remainingPaid = Math.max(0, remainingPaid - scheduledAmount);
      const pendingForInst = Math.max(0, scheduledAmount - paidForInst);

      let status: 'Paid' | 'Partial' | 'Pending' | 'Overdue' = 'Pending';
      if (pendingForInst === 0 && scheduledAmount > 0) {
        status = 'Paid';
      } else if (paidForInst > 0) {
        status = 'Partial';
      }

      return {
        ...inst,
        paidAmount: paidForInst,
        pendingAmount: pendingForInst,
        status,
      };
    });

    // Compute documentStatus dynamically from actual checklist
    const checklist = adm.documentsChecklist || [];
    const requiredDocs = checklist.filter((d: any) => d.required);
    const docsToEvaluate = requiredDocs.length > 0 ? requiredDocs : checklist;
    let documentStatus: 'No Documents Configured' | 'Pending' | 'Uploaded' | 'Partially Verified' | 'Verified' | 'Rejected' = 'Pending';

    if (checklist.length === 0) {
      documentStatus = 'No Documents Configured';
    } else if (checklist.some((d: any) => d.status === 'Rejected')) {
      documentStatus = 'Rejected';
    } else if (docsToEvaluate.length > 0 && docsToEvaluate.every((d: any) => d.status === 'Verified')) {
      documentStatus = 'Verified';
    } else if (checklist.some((d: any) => d.status === 'Verified')) {
      documentStatus = 'Partially Verified';
    } else if (checklist.some((d: any) => d.status === 'Uploaded' || d.fileUrl)) {
      documentStatus = 'Uploaded';
    } else {
      documentStatus = 'Pending';
    }

    const programType = adm.programType || (courseMatch as any)?.programType || (courseMatch as any)?.program || (courseMatch as any)?.type || 'Undergraduate (UG)';

    return {
      ...adm,
      programType,
      courseFee: masterBaseFee,
      masterBaseFee,
      totalFee: totalNetFee,
      paidAmount: totalPaid,
      pendingAmount: totalPending,
      feeStatus,
      documentStatus,
      installments,
    };
  }

  async getAdmissions(): Promise<AdmissionRecord[]> {
    await this.syncFromDatabaseLeads();
    this.admissions = this.admissions.filter((adm) => {
      if (!adm) return false;
      const name = (adm.studentName || '').toLowerCase().trim();
      const mobile = (adm.mobile || '').replace(/\D/g, '');
      if (name === 'student' || name === 'candidate' || name === 'new student' || (name === 'student' && mobile === '9876543210')) {
        return false;
      }
      return true;
    });
    const list = await Promise.all(
      this.admissions.map((adm) => this.computeAdmissionCalculations(adm))
    );
    return list;
  }

  async deleteAdmission(id: string): Promise<boolean> {
    const idx = this.admissions.findIndex((a) => a.id === id || a.admissionNo === id);
    if (idx !== -1) {
      this.admissions.splice(idx, 1);
      this.persistAdmissionsToDisk();
      return true;
    }
    return false;
  }

  async clearAllAdmissions(): Promise<boolean> {
    this.admissions = [];
    this.persistAdmissionsToDisk();
    return true;
  }

  async getAdmissionById(id: string): Promise<AdmissionRecord> {
    const found = this.admissions.find((a) => a.id === id || a.admissionNo === id);
    if (!found) {
      throw new NotFoundException(`Admission record ${id} not found`);
    }
    return this.computeAdmissionCalculations(found);
  }

  async collectFee(id: string, paymentData: { amount: number; paymentMode: any; receiptNo?: string; remarks?: string; collectedBy?: string }) {
    const idx = this.admissions.findIndex((a) => a.id === id || a.admissionNo === id);
    if (idx === -1) {
      throw new NotFoundException(`Admission record ${id} not found`);
    }

    const adm = this.admissions[idx];
    const amount = Number(paymentData.amount) || 0;
    const receiptNo = paymentData.receiptNo || `RCPT-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    // Prevent duplicate payment entry if same receipt was already recorded
    const existingReceipt = (adm.paymentHistory || []).find((r) => r.receiptNo === receiptNo);
    if (existingReceipt) {
      return this.computeAdmissionCalculations(adm);
    }

    const newReceipt: PaymentReceipt = {
      id: `rcpt-${Date.now()}`,
      receiptNo,
      date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }),
      amount,
      paymentMode: paymentData.paymentMode || 'UPI',
      collectedBy: paymentData.collectedBy || 'Staff Admin',
      remarks: paymentData.remarks || 'Fee collection entry',
    };

    adm.paymentHistory = [newReceipt, ...(adm.paymentHistory || [])];
    adm.timeline = [
      {
        id: `tl-${Date.now()}`,
        stage: 'Fee',
        title: 'Fee Payment Recorded',
        description: `Collected ₹${amount.toLocaleString('en-IN')} via ${paymentData.paymentMode || 'UPI'} (Receipt: ${receiptNo})`,
        timestamp: new Date().toLocaleString('en-GB'),
        completed: true,
      },
      ...(adm.timeline || []),
    ];
    adm.activityLogs = [
      {
        id: `act-${Date.now()}`,
        user: paymentData.collectedBy || 'Branch Admin',
        action: `Collected Fee ₹${amount.toLocaleString('en-IN')} (Receipt: ${receiptNo})`,
        date: new Date().toLocaleDateString('en-GB'),
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        ipAddress: '192.168.1.15',
      },
      ...(adm.activityLogs || []),
    ];

    this.admissions[idx] = adm;
    const computed = await this.computeAdmissionCalculations(adm);

    // Sync updated fee ledger information to active Student profile
    if (computed.studentId) {
      await this.syncToStudents(computed);
    }

    // Sync into Finance module
    try {
      await this.financeService.recordPayment({
        id: `pmt-${adm.admissionNo}`,
        receiptNo,
        studentId: adm.studentId || `STD-2026-${Math.floor(1000 + Math.random() * 9000)}`,
        studentName: adm.studentName,
        photoUrl: adm.photoUrl,
        admissionNo: adm.admissionNo,
        course: adm.course,
        batch: adm.batch,
        branch: adm.branch,
        mobile: adm.mobile,
        email: adm.email,
        feeType: 'Tuition Fee',
        totalFee: computed.totalFee,
        amount,
        paidAmount: computed.paidAmount,
        pendingAmount: computed.pendingAmount,
        paymentStatus: computed.feeStatus as any,
        paymentMode: paymentData.paymentMode || 'UPI',
        receipts: (computed.paymentHistory || []).map((r) => ({
          id: r.id,
          receiptNo: r.receiptNo,
          receiptDate: r.date,
          feeType: 'Tuition Fee',
          amount: r.amount,
          paymentMode: r.paymentMode,
          transactionId: `TXN-2026-${Math.floor(1000 + Math.random() * 9000)}`,
          collectedBy: r.collectedBy,
        })),
      });
    } catch (e) {
      console.error('Error syncing admission fee to finance service:', e);
    }

    this.persistAdmissionsToDisk();
    return computed;
  }

  async createAdmission(data: Partial<AdmissionRecord>): Promise<AdmissionRecord> {
    if (data.leadId) {
      try {
        const dbLead = await this.prisma.lead.findFirst({
          where: { OR: [{ id: data.leadId }, { leadNumber: data.leadId }] },
          include: { branch: true },
        });
        if (dbLead) {
          if (!data.studentName || data.studentName === 'Student' || data.studentName === 'New Student') {
            data.studentName = `${dbLead.firstName || ''} ${dbLead.lastName || ''}`.trim() || dbLead.firstName;
          }
          if (!data.mobile || data.mobile === '9876543210') data.mobile = dbLead.mobile;
          if (!data.course) data.course = dbLead.interestedCourse;
          if (!data.branch) data.branch = dbLead.branch?.branchName || 'V-TECH SOLUTIONS';
          if (!data.leadId) data.leadId = dbLead.leadNumber || dbLead.id;
        }
      } catch (e) {}
    }

    const cleanMob = (data.mobile || '').replace(/[^\d]/g, '');
    let matchingLead: any = null;
    try {
      matchingLead = await this.prisma.lead.findFirst({
        where: {
          OR: [
            ...(data.leadId ? [{ id: data.leadId }, { leadNumber: data.leadId }] : []),
            ...(cleanMob && cleanMob.length >= 7 ? [{ mobile: { contains: cleanMob } }] : []),
          ],
        },
      });
    } catch (_) {}

    const existingIdx = this.admissions.findIndex(
      (a) =>
        (data.id && a.id === data.id) ||
        (data.admissionNo && a.admissionNo === data.admissionNo) ||
        (data.leadId && (a.leadId === data.leadId || a.id === data.leadId)) ||
        (cleanMob && cleanMob.length >= 7 && (a.mobile || '').replace(/[^\d]/g, '') === cleanMob)
    );

    if (existingIdx >= 0) {
      const prev = this.admissions[existingIdx];
      this.admissions[existingIdx] = {
        ...prev,
        ...data,
        fatherName: (data.fatherName && data.fatherName !== 'Father Name' && data.fatherName !== '-' ? data.fatherName : (prev.fatherName && prev.fatherName !== 'Father Name' && prev.fatherName !== '-' ? prev.fatherName : (matchingLead?.fatherName || ''))),
        motherName: (data.motherName && data.motherName !== 'Mother Name' && data.motherName !== '-' ? data.motherName : (prev.motherName && prev.motherName !== 'Mother Name' && prev.motherName !== '-' ? prev.motherName : (matchingLead?.motherName || ''))),
        address: (data.address && data.address !== '-' ? data.address : (prev.address && prev.address !== '-' ? prev.address : (matchingLead?.address || ''))),
        qualification: (data.qualification && data.qualification !== '-' ? data.qualification : (prev.qualification && prev.qualification !== '-' ? prev.qualification : (matchingLead?.qualification || ''))),
        board: (data.board && data.board !== '-' ? data.board : (prev.board && prev.board !== '-' ? prev.board : ((matchingLead as any)?.board || ''))),
        passingYear: (data.passingYear && data.passingYear !== '-' ? data.passingYear : (prev.passingYear && prev.passingYear !== '-' ? prev.passingYear : (matchingLead?.passingYear || ''))),
        percentage: (data.percentage && data.percentage !== '-' ? data.percentage : (prev.percentage && prev.percentage !== '-' ? prev.percentage : (matchingLead?.percentage || ''))),
        specialization: (data.specialization && data.specialization !== '-' ? data.specialization : (prev.specialization && prev.specialization !== '-' ? prev.specialization : ((matchingLead as any)?.specialization || ''))),
        academicYear: (data.academicYear && data.academicYear !== '-' ? data.academicYear : (prev.academicYear && prev.academicYear !== '-' ? prev.academicYear : ((matchingLead as any)?.academicYear || ''))),
        batch: (data.batch && data.batch !== '-' ? data.batch : (prev.batch && prev.batch !== '-' ? prev.batch : (matchingLead?.preferredBatch || ''))),
      };
      return this.computeAdmissionCalculations(this.admissions[existingIdx]);
    }

    const masters = await this.mastersService.getAcademicMasters();
    const courseName = (data.course || '').trim().toLowerCase();

    // 1. Look up Fee Structures Master
    const feeMatch = (masters.feeStructures || []).find((f: any) => {
      const fc = (f.course || '').trim().toLowerCase();
      return fc && (fc === courseName || fc.includes(courseName) || courseName.includes(fc));
    });

    // 2. Look up Courses Master
    const courseMatch = (masters.courses || masters.all || []).find((m: any) => {
      const mcName = (m.name || '').trim().toLowerCase();
      const mcCode = (m.code || '').trim().toLowerCase();
      return mcName === courseName || mcName.includes(courseName) || courseName.includes(mcName) || (mcCode && mcCode === courseName);
    });

    const baseFee = Number(
      feeMatch?.totalFee !== undefined && feeMatch?.totalFee !== null
        ? feeMatch.totalFee
        : (courseMatch as any)?.fee !== undefined && (courseMatch as any)?.fee !== null
        ? (courseMatch as any).fee
        : (courseMatch as any)?.totalFee !== undefined && (courseMatch as any)?.totalFee !== null
        ? (courseMatch as any).totalFee
        : data.courseFee !== undefined && data.courseFee !== null && data.courseFee > 0
        ? data.courseFee
        : 0
    );
    const discount = Number(data.discount || 0);
    const scholarship = Number(data.scholarship || 0);
    const netFee = Math.max(0, baseFee - (discount + scholarship));

    const newAdm: AdmissionRecord = {
      id: `adm-${Date.now()}`,
      admissionNo: data.admissionNo || `ADM-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      leadId: data.leadId || `lead-${Date.now()}`,
      studentName: data.studentName || (matchingLead ? `${matchingLead.firstName || ''} ${matchingLead.lastName || ''}`.trim() : 'New Student'),
      fatherName: (data.fatherName && data.fatherName !== 'Father Name' && data.fatherName !== '-' ? data.fatherName : (matchingLead?.fatherName || '')),
      motherName: (data.motherName && data.motherName !== 'Mother Name' && data.motherName !== '-' ? data.motherName : (matchingLead?.motherName || '')),
      mobile: data.mobile || matchingLead?.mobile || '9876543210',
      whatsapp: data.whatsapp || data.mobile || matchingLead?.whatsapp || '9876543210',
      email: data.email || matchingLead?.email || 'student@example.com',
      gender: data.gender || matchingLead?.gender || 'Male',
      dob: data.dob || (matchingLead?.dateOfBirth ? matchingLead.dateOfBirth.toISOString().split('T')[0] : ''),
      address: (data.address && data.address !== '-' ? data.address : (matchingLead?.address || '')),
      city: data.city || matchingLead?.city || '',
      state: data.state || matchingLead?.state || '',
      pincode: data.pincode || matchingLead?.pincode || '',
      qualification: (data.qualification && data.qualification !== '-' ? data.qualification : (matchingLead?.qualification || '')),
      board: (data.board && data.board !== '-' ? data.board : ((matchingLead as any)?.board || '')),
      passingYear: (data.passingYear && data.passingYear !== '-' ? data.passingYear : (matchingLead?.passingYear || '')),
      percentage: (data.percentage && data.percentage !== '-' ? data.percentage : (matchingLead?.percentage || '')),
      course: data.course || matchingLead?.interestedCourse || '',
      specialization: (data.specialization && data.specialization !== '-' ? data.specialization : ((matchingLead as any)?.specialization || '')),
      programType: data.programType || (courseMatch as any)?.programType || (courseMatch as any)?.program || (courseMatch as any)?.type || '',
      batch: (data.batch && data.batch !== '-' ? data.batch : (matchingLead?.preferredBatch || '')),
      academicYear: (data.academicYear && data.academicYear !== '-' ? data.academicYear : ((matchingLead as any)?.academicYear || '')),
      medium: data.medium || 'English',
      duration: data.duration || '',
      joiningDate: data.joiningDate || new Date().toISOString().split('T')[0],
      classTiming: data.classTiming || '',
      branch: data.branch || 'V-TECH SOLUTIONS',
      admissionDate: new Date().toLocaleDateString('en-GB'),
      admissionType: data.admissionType || 'Regular',
      leadSource: data.leadSource || 'Direct Admission',
      status: data.status || 'Draft',
      assignedExecutive: data.assignedExecutive || '',
      assignedCounselor: data.assignedCounselor || '',
      priority: data.priority || 'Medium',
      remarks: data.remarks || '',
      registrationFee: Number(data.registrationFee || 0),
      admissionFee: Number(data.admissionFee || 0),
      courseFee: baseFee,
      hostelFee: Number(data.hostelFee || 0),
      transportFee: Number(data.transportFee || 0),
      discount,
      scholarship,
      totalFee: netFee,
      paidAmount: Number(data.paidAmount || data.registrationFee || 0),
      pendingAmount: Math.max(0, netFee - Number(data.paidAmount || data.registrationFee || 0)),
      feeStatus: netFee === 0 ? 'Paid' : 'Pending',
      installments: data.installments || [],
      paymentHistory: data.paymentHistory || [],
      documentStatus: data.documentStatus || 'Pending',
      documentsChecklist: data.documentsChecklist || [],
      currentStage: data.currentStage || 1,
      timeline: data.timeline || [],
      activityLogs: data.activityLogs || [],
    };

    this.admissions.unshift(newAdm);
    this.persistAdmissionsToDisk();
    return this.computeAdmissionCalculations(newAdm);
  }

  async updateAdmission(id: string, data: Partial<AdmissionRecord>): Promise<AdmissionRecord> {
    const cleanMob = (data.mobile || '').replace(/\D/g, '');
    let idx = this.admissions.findIndex(
      (a) =>
        a.id === id ||
        a.admissionNo === id ||
        (data.admissionNo && a.admissionNo === data.admissionNo) ||
        (data.leadId && a.leadId === data.leadId) ||
        (cleanMob.length >= 8 && (a.mobile || '').replace(/\D/g, '') === cleanMob),
    );
    if (idx === -1) {
      const created = await this.createAdmission({ ...data, id, admissionNo: data.admissionNo || id });
      this.persistAdmissionsToDisk();
      return created;
    }

    this.admissions[idx] = { ...this.admissions[idx], ...data };
    const computed = await this.computeAdmissionCalculations(this.admissions[idx]);

    // Sync modifications to the corresponding Student record if the student profile is active
    if (computed.studentId) {
      await this.syncToStudents(computed);
    }
    this.persistAdmissionsToDisk();

    return computed;
  }

  async approveAdmission(id: string, actingUser?: string): Promise<AdmissionRecord> {
    const idx = this.admissions.findIndex((a) => a.id === id || a.admissionNo === id);
    if (idx === -1) {
      throw new NotFoundException(`Admission record ${id} not found`);
    }

    const adm = this.admissions[idx];
    if (adm.status === 'Cancelled') {
      throw new BadRequestException('Cannot approve a cancelled admission.');
    }
    if (adm.status === 'Approved' || adm.status === 'Completed') {
      // Idempotent: return existing record
      return this.computeAdmissionCalculations(adm);
    }

    // Validation checks for approval
    const validationErrors: string[] = [];
    if (!adm.studentName || !adm.studentName.trim()) {
      validationErrors.push('Student name is required');
    }
    const cleanMobile = (adm.mobile || '').replace(/\D/g, '');
    if (!cleanMobile || cleanMobile.length < 10) {
      validationErrors.push('Valid 10-digit mobile number is required');
    }
    if (!adm.course || !adm.course.trim()) {
      validationErrors.push('Course must be configured');
    }
    if (!adm.branch || !adm.branch.trim()) {
      validationErrors.push('Branch must be configured');
    }

    if (validationErrors.length > 0) {
      throw new BadRequestException(`Approval validation failed: ${validationErrors.join('; ')}`);
    }

    const user = actingUser || 'Branch Admin';
    adm.status = 'Approved';
    adm.approvedAt = new Date().toISOString();
    adm.approvedBy = user;
    adm.currentStage = Math.max(adm.currentStage || 1, 6);

    adm.timeline = [
      {
        id: `tl-${Date.now()}`,
        stage: 'Approval',
        title: 'Admission Approved',
        description: `Admission approved by ${user}`,
        timestamp: new Date().toLocaleString('en-GB'),
        completed: true,
      },
      ...(adm.timeline || []),
    ];

    adm.activityLogs = [
      {
        id: `act-${Date.now()}`,
        user,
        action: `Approved Admission (${adm.admissionNo})`,
        date: new Date().toLocaleDateString('en-GB'),
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        ipAddress: '192.168.1.15',
      },
      ...(adm.activityLogs || []),
    ];

    this.admissions[idx] = adm;
    const computed = await this.computeAdmissionCalculations(adm);
    if (computed.studentId) {
      await this.syncToStudents(computed);
    }
    this.persistAdmissionsToDisk();
    return computed;
  }

  async generateStudentId(id: string, actingUser?: string): Promise<AdmissionRecord> {
    const idx = this.admissions.findIndex((a) => a.id === id || a.admissionNo === id);
    if (idx === -1) {
      throw new NotFoundException(`Admission record ${id} not found`);
    }

    const adm = this.admissions[idx];
    const user = actingUser || 'System Admin';

    // Idempotency: If student profile already exists on admission, return existing
    if (adm.studentId) {
      return this.computeAdmissionCalculations(adm);
    }

    // Check if student already exists in studentsService to prevent duplicate creation
    const allStudents = await this.studentsService.getStudents();
    const cleanMob = (adm.mobile || '').replace(/\D/g, '');
    const existingStudent = allStudents.find(
      (s) =>
        s.admissionNo === adm.admissionNo ||
        (cleanMob && s.mobile && s.mobile.replace(/\D/g, '') === cleanMob && s.course === adm.course),
    );

    if (existingStudent) {
      adm.studentId = existingStudent.studentId;
      this.admissions[idx] = adm;
      const computed = await this.computeAdmissionCalculations(adm);
      await this.syncToStudents(computed);
      this.persistAdmissionsToDisk();
      return computed;
    }

    adm.studentId = `STD-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    adm.currentStage = Math.max(adm.currentStage || 1, 7);

    adm.timeline = [
      {
        id: `tl-${Date.now()}`,
        stage: 'Student',
        title: 'Student Profile Created',
        description: `Generated Student ID ${adm.studentId}`,
        timestamp: new Date().toLocaleString('en-GB'),
        completed: true,
      },
      ...(adm.timeline || []),
    ];

    adm.activityLogs = [
      {
        id: `act-${Date.now()}`,
        user,
        action: `Generated Student Profile & ID (${adm.studentId})`,
        date: new Date().toLocaleDateString('en-GB'),
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        ipAddress: '192.168.1.15',
      },
      ...(adm.activityLogs || []),
    ];

    this.admissions[idx] = adm;
    const computed = await this.computeAdmissionCalculations(adm);
    await this.syncToStudents(computed);
    this.persistAdmissionsToDisk();

    try {
      if (adm.leadId) {
        await this.prisma.lead.updateMany({
          where: { OR: [{ id: adm.leadId }, { leadNumber: adm.leadId }, { mobile: adm.mobile }] },
          data: { status: 'Converted' },
        });
      }
    } catch (e) {}

    return computed;
  }

  async completeAdmission(id: string, actingUser?: string): Promise<AdmissionRecord> {
    const idx = this.admissions.findIndex((a) => a.id === id || a.admissionNo === id);
    if (idx === -1) {
      throw new NotFoundException(`Admission record ${id} not found`);
    }

    const adm = this.admissions[idx];
    if (adm.status === 'Completed') {
      return this.computeAdmissionCalculations(adm);
    }

    // Enforce completion conditions
    const completionErrors: string[] = [];
    if (adm.status !== 'Approved') {
      completionErrors.push('Admission must be approved before it can be marked as completed');
    }
    if (!adm.studentId) {
      completionErrors.push('Student Profile & ID must be generated before completion');
    }

    // If documents are uploaded, any rejected documents must be resolved before completion
    const checklist = adm.documentsChecklist || [];
    const rejectedDocs = checklist.filter(
      (d: any) => d.verificationStatus === 'Rejected' || d.status === 'Rejected',
    );
    if (rejectedDocs.length > 0) {
      const names = rejectedDocs.map((d: any) => d.name).join(', ');
      completionErrors.push(`Rejected documents must be re-uploaded or resolved (${names})`);
    }

    // Fee payment check
    if (adm.totalFee > 0 && adm.paidAmount <= 0) {
      completionErrors.push('Initial fee or registration fee payment must be recorded');
    }

    if (completionErrors.length > 0) {
      throw new BadRequestException(`Cannot complete admission: ${completionErrors.join('; ')}`);
    }

    const user = actingUser || 'Branch Admin';
    adm.status = 'Completed';
    adm.completedAt = new Date().toISOString();
    adm.completedBy = user;
    adm.currentStage = 8;

    adm.timeline = [
      {
        id: `tl-${Date.now()}`,
        stage: 'Completion',
        title: 'Admission Completed',
        description: `Admission lifecycle completed by ${user}`,
        timestamp: new Date().toLocaleString('en-GB'),
        completed: true,
      },
      ...(adm.timeline || []),
    ];

    adm.activityLogs = [
      {
        id: `act-${Date.now()}`,
        user,
        action: `Marked Admission as Completed`,
        date: new Date().toLocaleDateString('en-GB'),
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        ipAddress: '192.168.1.15',
      },
      ...(adm.activityLogs || []),
    ];

    this.admissions[idx] = adm;
    const computed = await this.computeAdmissionCalculations(adm);
    if (computed.studentId) {
      await this.syncToStudents(computed);
    }
    this.persistAdmissionsToDisk();

    try {
      if (adm.leadId) {
        await this.prisma.lead.updateMany({
          where: { OR: [{ id: adm.leadId }, { leadNumber: adm.leadId }, { mobile: adm.mobile }] },
          data: { status: 'Converted' },
        });
      }
    } catch (e) {}

    return computed;
  }

  async cancelAdmission(id: string, cancellationReason?: string, actingUser?: string): Promise<AdmissionRecord> {
    const idx = this.admissions.findIndex((a) => a.id === id || a.admissionNo === id);
    if (idx === -1) {
      throw new NotFoundException(`Admission record ${id} not found`);
    }

    const adm = this.admissions[idx];
    if (adm.status === 'Cancelled') {
      return this.computeAdmissionCalculations(adm);
    }

    const user = actingUser || 'Branch Admin';
    const reason = cancellationReason || 'Admission cancelled by authorized user';
    adm.status = 'Cancelled';
    adm.cancelledAt = new Date().toISOString();
    adm.cancelledBy = user;
    adm.cancellationReason = reason;

    adm.timeline = [
      {
        id: `tl-${Date.now()}`,
        stage: 'Admission',
        title: 'Admission Cancelled',
        description: `Reason: ${reason}`,
        timestamp: new Date().toLocaleString('en-GB'),
        completed: false,
      },
      ...(adm.timeline || []),
    ];

    adm.activityLogs = [
      {
        id: `act-${Date.now()}`,
        user,
        action: `Cancelled Admission. Reason: ${reason}`,
        date: new Date().toLocaleDateString('en-GB'),
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        ipAddress: '192.168.1.15',
      },
      ...(adm.activityLogs || []),
    ];

    this.admissions[idx] = adm;
    this.persistAdmissionsToDisk();
    return this.computeAdmissionCalculations(adm);
  }

  async verifyDocument(id: string, docId: string, actingUser?: string): Promise<AdmissionRecord> {
    const idx = this.admissions.findIndex((a) => a.id === id || a.admissionNo === id);
    if (idx === -1) {
      throw new NotFoundException(`Admission record ${id} not found`);
    }

    const adm = this.admissions[idx];
    const user = actingUser || 'Branch Admin';
    const docIdx = (adm.documentsChecklist || []).findIndex((d) => d.id === docId);
    let docName = 'Document';

    if (docIdx !== -1) {
      adm.documentsChecklist[docIdx].uploadStatus = 'Uploaded';
      adm.documentsChecklist[docIdx].verificationStatus = 'Verified';
      adm.documentsChecklist[docIdx].status = 'Verified';
      adm.documentsChecklist[docIdx].verifiedBy = user;
      adm.documentsChecklist[docIdx].verifiedAt = new Date().toISOString();
      adm.documentsChecklist[docIdx].rejectionReason = undefined;
      docName = adm.documentsChecklist[docIdx].name;
    }

    adm.timeline = [
      {
        id: `tl-${Date.now()}`,
        stage: 'Verification',
        title: 'Document Verified',
        description: `Verified document: ${docName}`,
        timestamp: new Date().toLocaleString('en-GB'),
        completed: true,
      },
      ...(adm.timeline || []),
    ];

    adm.activityLogs = [
      {
        id: `act-${Date.now()}`,
        user,
        action: `Verified document: ${docName}`,
        date: new Date().toLocaleDateString('en-GB'),
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        ipAddress: '192.168.1.15',
      },
      ...(adm.activityLogs || []),
    ];

    this.admissions[idx] = adm;
    this.persistAdmissionsToDisk();
    return this.computeAdmissionCalculations(adm);
  }

  async rejectDocument(id: string, docId: string, rejectionReason: string, actingUser?: string): Promise<AdmissionRecord> {
    const idx = this.admissions.findIndex((a) => a.id === id || a.admissionNo === id);
    if (idx === -1) {
      throw new NotFoundException(`Admission record ${id} not found`);
    }

    const adm = this.admissions[idx];
    const user = actingUser || 'Branch Admin';
    const docIdx = (adm.documentsChecklist || []).findIndex((d) => d.id === docId);
    let docName = 'Document';

    if (docIdx !== -1) {
      adm.documentsChecklist[docIdx].verificationStatus = 'Rejected';
      adm.documentsChecklist[docIdx].status = 'Rejected';
      adm.documentsChecklist[docIdx].rejectionReason = rejectionReason || 'Document unreadable or invalid';
      adm.documentsChecklist[docIdx].verifiedBy = user;
      adm.documentsChecklist[docIdx].verifiedAt = new Date().toISOString();
      docName = adm.documentsChecklist[docIdx].name;
    }

    adm.timeline = [
      {
        id: `tl-${Date.now()}`,
        stage: 'Verification',
        title: 'Document Rejected',
        description: `Rejected document: ${docName} - Reason: ${rejectionReason || 'Invalid'}`,
        timestamp: new Date().toLocaleString('en-GB'),
        completed: false,
      },
      ...(adm.timeline || []),
    ];

    adm.activityLogs = [
      {
        id: `act-${Date.now()}`,
        user,
        action: `Rejected document: ${docName} (Reason: ${rejectionReason || 'Invalid'})`,
        date: new Date().toLocaleDateString('en-GB'),
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        ipAddress: '192.168.1.15',
      },
      ...(adm.activityLogs || []),
    ];

    this.admissions[idx] = adm;
    this.persistAdmissionsToDisk();
    return this.computeAdmissionCalculations(adm);
  }

  async uploadOrUpdateDocument(admissionId: string, docData: {
    docId?: string;
    documentType: string;
    documentName: string;
    fileName: string;
    fileUrl: string;
    fileSize?: string;
    required?: boolean;
    notes?: string;
    actingUser?: string;
  }): Promise<AdmissionRecord> {
    const idx = this.admissions.findIndex((a) => a.id === admissionId || a.admissionNo === admissionId);
    if (idx === -1) {
      throw new NotFoundException(`Admission record ${admissionId} not found`);
    }

    const adm = this.admissions[idx];
    const user = docData.actingUser || 'Branch Admin';
    const checklist = adm.documentsChecklist || [];
    const targetDocId = docData.docId || `doc-${Date.now()}`;
    const docIdx = checklist.findIndex((d) => d.id === targetDocId || (d.name && d.name.toLowerCase() === docData.documentName.toLowerCase()));

    const updatedItem = {
      id: docIdx !== -1 ? checklist[docIdx].id : targetDocId,
      name: docData.documentName,
      type: docData.documentType || (docIdx !== -1 ? checklist[docIdx].type : 'Certificate'),
      required: docData.required !== undefined ? docData.required : (docIdx !== -1 ? checklist[docIdx].required : false),
      status: 'Uploaded',
      uploadStatus: 'Uploaded',
      verificationStatus: 'Pending',
      fileName: docData.fileName,
      fileUrl: docData.fileUrl,
      fileSize: docData.fileSize || '1.2 MB',
      uploadedAt: new Date().toISOString(),
      rejectionReason: undefined,
      notes: docData.notes,
    };

    if (docIdx !== -1) {
      checklist[docIdx] = { ...checklist[docIdx], ...updatedItem };
    } else {
      checklist.push(updatedItem);
    }

    adm.documentsChecklist = checklist;
    adm.timeline = [
      {
        id: `tl-${Date.now()}`,
        stage: 'Documents',
        title: 'Document Uploaded',
        description: `Uploaded document: ${docData.documentName} (${docData.fileName})`,
        timestamp: new Date().toLocaleString('en-GB'),
        completed: true,
      },
      ...(adm.timeline || []),
    ];

    adm.activityLogs = [
      {
        id: `act-${Date.now()}`,
        user,
        action: `Uploaded document: ${docData.documentName}`,
        date: new Date().toLocaleDateString('en-GB'),
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        ipAddress: '192.168.1.15',
      },
      ...(adm.activityLogs || []),
    ];

    this.admissions[idx] = adm;
    const computed = await this.computeAdmissionCalculations(adm);
    if (computed.studentId) {
      await this.syncToStudents(computed);
    }
    this.persistAdmissionsToDisk();

    try {
      if (adm.leadId) {
        await this.prisma.lead.updateMany({
          where: { OR: [{ id: adm.leadId }, { leadNumber: adm.leadId }, { mobile: adm.mobile }] },
          data: { status: 'Converted' },
        });
      }
    } catch (e) {}

    return computed;
  }

  async deleteOrResetDocument(admissionId: string, docId: string, actingUser?: string): Promise<AdmissionRecord> {
    const idx = this.admissions.findIndex((a) => a.id === admissionId || a.admissionNo === admissionId);
    if (idx === -1) {
      throw new NotFoundException(`Admission record ${admissionId} not found`);
    }

    const adm = this.admissions[idx];
    const user = actingUser || 'Branch Admin';
    const checklist = adm.documentsChecklist || [];
    const docIdx = checklist.findIndex((d) => d.id === docId);

    if (docIdx !== -1) {
      const docName = checklist[docIdx].name;
      if (checklist[docIdx].required) {
        checklist[docIdx].uploadStatus = 'Pending';
        checklist[docIdx].verificationStatus = 'Pending';
        checklist[docIdx].status = 'Pending';
        checklist[docIdx].fileName = undefined;
        checklist[docIdx].fileUrl = undefined;
        checklist[docIdx].uploadedAt = undefined;
        checklist[docIdx].verifiedBy = undefined;
        checklist[docIdx].verifiedAt = undefined;
        checklist[docIdx].rejectionReason = undefined;
      } else {
        checklist.splice(docIdx, 1);
      }

      adm.timeline = [
        {
          id: `tl-${Date.now()}`,
          stage: 'Documents',
          title: 'Document Removed',
          description: `Document removed: ${docName}`,
          timestamp: new Date().toLocaleString('en-GB'),
          completed: false,
        },
        ...(adm.timeline || []),
      ];

      adm.activityLogs = [
        {
          id: `act-${Date.now()}`,
          user,
          action: `Deleted/Reset document: ${docName}`,
          date: new Date().toLocaleDateString('en-GB'),
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          ipAddress: '192.168.1.15',
        },
        ...(adm.activityLogs || []),
      ];
    }

    adm.documentsChecklist = checklist;
    this.admissions[idx] = adm;
    const computed = await this.computeAdmissionCalculations(adm);
    if (computed.studentId) {
      await this.syncToStudents(computed);
    }
    this.persistAdmissionsToDisk();

    try {
      if (adm.leadId) {
        await this.prisma.lead.updateMany({
          where: { OR: [{ id: adm.leadId }, { leadNumber: adm.leadId }, { mobile: adm.mobile }] },
          data: { status: 'Converted' },
        });
      }
    } catch (e) {}

    return computed;
  }

  private async syncToStudents(adm: AdmissionRecord) {
    try {
      await this.studentsService.createStudent({
        studentId: adm.studentId,
        admissionNo: adm.admissionNo,
        rollNo: `26CS${Math.floor(10 + Math.random() * 89)}`,
        name: adm.studentName,
        fatherName: adm.fatherName,
        motherName: adm.motherName,
        photoUrl: adm.photoUrl,
        mobile: adm.mobile,
        whatsapp: adm.whatsapp,
        email: adm.email,
        gender: adm.gender,
        dob: adm.dob,
        address: adm.address,
        city: adm.city,
        state: adm.state,
        pincode: adm.pincode,
        course: adm.course,
        specialization: adm.specialization,
        batch: adm.batch,
        academicYear: adm.academicYear,
        joiningDate: adm.joiningDate,
        branch: adm.branch,
        totalFee: adm.totalFee,
        paidAmount: adm.paidAmount,
        pendingAmount: adm.pendingAmount,
        feeStatus: adm.feeStatus as any,
        installments: adm.installments,
        documents: (adm.documentsChecklist || []).map((doc) => ({
          id: doc.id,
          name: doc.name,
          type: doc.type,
          status: doc.status as any,
          uploadedAt: doc.uploadedAt,
          fileUrl: (doc as any).fileUrl,
        })),
        activityLogs: (adm.activityLogs || []).map((log) => ({
          id: log.id,
          user: log.user,
          action: log.action,
          date: log.date,
          time: log.time,
          ipAddress: log.ipAddress,
        })),
        status: 'Active',
      });

      await this.financeService.recordPayment({
        receiptNo: adm.paymentHistory?.[0]?.receiptNo || `RCPT-2026-${Math.floor(1000 + Math.random() * 9000)}`,
        studentId: adm.studentId,
        studentName: adm.studentName,
        photoUrl: adm.photoUrl,
        admissionNo: adm.admissionNo,
        course: adm.course,
        batch: adm.batch,
        branch: adm.branch,
        mobile: adm.mobile,
        email: adm.email,
        feeType: 'Tuition Fee',
        totalFee: adm.totalFee,
        amount: adm.paidAmount,
        paidAmount: adm.paidAmount,
        pendingAmount: adm.pendingAmount,
        paymentStatus: adm.feeStatus as any,
        paymentMode: adm.paymentHistory?.[0]?.paymentMode || 'UPI',
        receipts: (adm.paymentHistory || []).map((r) => ({
          id: r.id,
          receiptNo: r.receiptNo,
          receiptDate: r.date,
          feeType: 'Tuition Fee',
          amount: r.amount,
          paymentMode: r.paymentMode,
          transactionId: `TXN-2026-${Math.floor(1000 + Math.random() * 9000)}`,
          collectedBy: r.collectedBy,
        })),
      });
    } catch (e) {
      console.error('Error syncing admission to students/finance service:', e);
    }
  }
}
