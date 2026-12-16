import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { AdmissionsService } from '../admissions.service';
import { MastersService } from '../../../masters/masters/services/masters.service';
import { StudentsService } from '../../students/students.service';
import { FinanceService } from '../../../finance/fees/finance.service';

import { PrismaService } from '../../../../database/prisma.service';

describe('AdmissionsService Lifecycle & Workflow', () => {
  let service: AdmissionsService;
  let mockMastersService: Partial<MastersService>;
  let mockStudentsService: Partial<StudentsService>;
  let mockFinanceService: Partial<FinanceService>;

  beforeEach(async () => {
    mockMastersService = {
      getAcademicMasters: jest.fn().mockResolvedValue({
        courses: [{ id: 'c1', name: 'Computer Science and Engineering', fee: 200000 }],
        batches: [{ id: 'b1', name: '2026-Batch A' }],
        all: [{ id: 'c1', name: 'Computer Science and Engineering', fee: 200000 }],
      }),
    };

    mockStudentsService = {
      getStudents: jest.fn().mockResolvedValue([]),
      createStudent: jest.fn().mockImplementation((data) => {
        return Promise.resolve({
          id: 'std-uuid-1',
          studentId: data.studentId,
          name: data.name,
          status: 'Active',
          admissionNo: data.admissionNo,
        } as any);
      }),
    };

    mockFinanceService = {
      recordPayment: jest.fn().mockImplementation((data) => {
        return Promise.resolve({
          id: 'pmt-1',
          receiptNo: data.receiptNo,
          studentId: data.studentId,
        } as any);
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdmissionsService,
        { provide: MastersService, useValue: mockMastersService },
        { provide: StudentsService, useValue: mockStudentsService },
        { provide: FinanceService, useValue: mockFinanceService },
        { provide: PrismaService, useValue: { admission: { findMany: jest.fn().mockResolvedValue([]) } } },
      ],
    }).compile();

    service = module.get<AdmissionsService>(AdmissionsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('1. Admission Creation & Unique Admission Number', () => {
    it('creates an admission preserving leadId, course, and batch allocation', async () => {
      const created = await service.createAdmission({
        leadId: 'lead-12345',
        studentName: 'Aarav Sharma',
        fatherName: 'Rajesh Sharma',
        motherName: 'Sunita Sharma',
        mobile: '9876543210',
        whatsapp: '9876543210',
        email: 'aarav@example.com',
        gender: 'Male',
        dob: '2004-05-15',
        address: '123 MG Road',
        city: 'Bangalore',
        state: 'Karnataka',
        pincode: '560001',
        qualification: '12th Standard',
        board: 'CBSE',
        passingYear: '2023',
        percentage: '92%',
        course: 'Computer Science and Engineering',
        specialization: 'Artificial Intelligence',
        batch: '2026-Batch A',
        academicYear: '2026-2027',
        medium: 'English',
        duration: '4 Years',
        joiningDate: '2026-08-01',
        classTiming: 'Morning',
        branch: 'Main Campus',
        admissionType: 'Regular',
        leadSource: 'Campus Walk-in',
        assignedExecutive: 'Sneha Rao',
        assignedCounselor: 'Vikram Joshi',
        priority: 'High',
        remarks: 'Direct admission inquiry',
        registrationFee: 5000,
        admissionFee: 15000,
        courseFee: 200000,
        hostelFee: 0,
        transportFee: 0,
        discount: 10000,
        scholarship: 10000,
      });

      expect(created).toBeDefined();
      expect(created.admissionNo).toMatch(/^ADM-2026-\d{4}$/);
      expect(created.leadId).toBe('lead-12345');
      expect(created.course).toBe('Computer Science and Engineering');
      expect(created.batch).toBe('2026-Batch A');
      expect(created.status).toBe('Draft');
    });

    it('generates unique sequential admission numbers', async () => {
      const adm1 = await service.createAdmission({
        leadId: 'lead-001',
        studentName: 'Student One',
        mobile: '9876500001',
        email: 's1@test.com',
      } as any);

      const adm2 = await service.createAdmission({
        leadId: 'lead-002',
        studentName: 'Student Two',
        mobile: '9876500002',
        email: 's2@test.com',
      } as any);

      expect(adm1.admissionNo).not.toEqual(adm2.admissionNo);
    });
  });

  describe('2. Fee Status Calculation & Recorded Payments', () => {
    it('sets feeStatus to Pending when net fee > 0 and no payments recorded', async () => {
      const adm = await service.createAdmission({
        leadId: 'lead-fee-1',
        studentName: 'Pooja Nair',
        courseFee: 100000,
        discount: 10000,
        installments: [
          { id: 'inst-1', installmentNo: 1, dueDate: '2026-09-01', amount: 90000, paidAmount: 0, pendingAmount: 90000, status: 'Pending' }
        ]
      } as any);

      const found = await service.getAdmissionById(adm.id);
      expect(found.totalFee).toBe(190000); // 200000 master fee - 10000 discount
      expect(found.feeStatus).toBe('Pending');
      expect(found.pendingAmount).toBe(190000);
    });

    it('sets feeStatus to Partial after partial payment and Paid ONLY when outstanding balance is zero', async () => {
      const adm = await service.createAdmission({
        leadId: 'lead-fee-2',
        studentName: 'Rohan Verma',
        courseFee: 200000,
        discount: 0,
        scholarship: 0,
        installments: [
          { id: 'inst-1', installmentNo: 1, dueDate: '2026-09-01', amount: 100000, paidAmount: 0, pendingAmount: 100000, status: 'Pending' },
          { id: 'inst-2', installmentNo: 2, dueDate: '2027-01-01', amount: 100000, paidAmount: 0, pendingAmount: 100000, status: 'Pending' }
        ]
      } as any);

      // Collect 50,000 partial payment
      const partialRes = await service.collectFee(adm.id, {
        amount: 50000,
        paymentMode: 'UPI',
        receiptNo: 'REC-001',
        collectedBy: 'Finance Desk',
      });
      expect(partialRes.feeStatus).toBe('Partial');
      expect(partialRes.pendingAmount).toBe(150000);
      expect(partialRes.paidAmount).toBe(50000);

      // Collect remaining 150,000 payment
      const fullRes = await service.collectFee(adm.id, {
        amount: 150000,
        paymentMode: 'Net Banking',
        receiptNo: 'REC-002',
        collectedBy: 'Finance Desk',
      });
      expect(fullRes.feeStatus).toBe('Paid');
      expect(fullRes.pendingAmount).toBe(0);
      expect(fullRes.paidAmount).toBe(200000);
    });

    it('prevents duplicate payment collection with duplicate receipt number without creating multiple entries', async () => {
      const adm = await service.createAdmission({
        leadId: 'lead-dup-rec',
        studentName: 'Duplicate Test',
        courseFee: 50000,
      } as any);

      await service.collectFee(adm.id, {
        amount: 10000,
        paymentMode: 'Cash',
        receiptNo: 'REC-DUP-1',
        collectedBy: 'Cashier',
      });

      const resSecond = await service.collectFee(adm.id, {
        amount: 10000,
        paymentMode: 'Cash',
        receiptNo: 'REC-DUP-1',
        collectedBy: 'Cashier',
      });

      // Payment count stays 1
      expect(resSecond.paymentHistory?.length).toBe(1);
      expect(resSecond.paidAmount).toBe(10000);
    });
  });

  describe('3. Document Verification & Meaningful Document Status', () => {
    it('sets "No Documents Configured" when checklist is empty', async () => {
      const adm = await service.createAdmission({
        leadId: 'lead-nodocs',
        studentName: 'Candidate Without Docs',
        documentsChecklist: [],
      } as any);

      const found = await service.getAdmissionById(adm.id);
      expect(found.documentStatus).toBe('No Documents Configured');
    });

    it('sets "Pending" when documents exist but none are uploaded/verified', async () => {
      const adm = await service.createAdmission({
        leadId: 'lead-docs-pend',
        studentName: 'Pending Candidate',
        documentsChecklist: [
          { id: 'doc-1', name: '10th Marksheet', required: true, status: 'Pending' },
          { id: 'doc-2', name: '12th Marksheet', required: true, status: 'Pending' }
        ],
      } as any);

      const found = await service.getAdmissionById(adm.id);
      expect(found.documentStatus).toBe('Pending');
    });

    it('sets "Partially Verified" when some documents are verified', async () => {
      const adm = await service.createAdmission({
        leadId: 'lead-part-ver',
        studentName: 'Partial Candidate',
        documentsChecklist: [
          { id: 'doc-1', name: '10th Marksheet', required: true, status: 'Pending' },
          { id: 'doc-2', name: '12th Marksheet', required: true, status: 'Pending' }
        ],
      } as any);

      const updated = await service.verifyDocument(adm.id, 'doc-1', 'Verifier Officer');
      expect(updated.documentStatus).toBe('Partially Verified');
      const doc1 = updated.documentsChecklist?.find(d => d.id === 'doc-1');
      expect(doc1?.status).toBe('Verified');
      expect(doc1?.verifiedAt).toBeDefined();
    });

    it('sets "Rejected" and records reason when a document is rejected', async () => {
      const adm = await service.createAdmission({
        leadId: 'lead-rej-doc',
        studentName: 'Rejected Doc Candidate',
        documentsChecklist: [
          { id: 'doc-1', name: 'Transfer Certificate', required: true, status: 'Uploaded' },
        ],
      } as any);

      const updated = await service.rejectDocument(adm.id, 'doc-1', 'Blurred photocopy and missing seal', 'Officer Priya');
      expect(updated.documentStatus).toBe('Rejected');
      const doc = updated.documentsChecklist?.find(d => d.id === 'doc-1');
      expect(doc?.status).toBe('Rejected');
      expect(doc?.rejectionReason).toBe('Blurred photocopy and missing seal');
    });

    it('sets "Verified" when all required documents are verified', async () => {
      const adm = await service.createAdmission({
        leadId: 'lead-all-ver',
        studentName: 'Complete Doc Candidate',
        documentsChecklist: [
          { id: 'doc-1', name: '10th Marksheet', required: true, status: 'Pending' },
          { id: 'doc-2', name: 'ID Proof', required: false, status: 'Pending' }
        ],
      } as any);

      const updated = await service.verifyDocument(adm.id, 'doc-1', 'Verifier Officer');
      expect(updated.documentStatus).toBe('Verified');
    });
  });

  describe('4. Approval Workflow Decoupled from Student & Completion', () => {
    it('approving an admission sets status to Approved without automatically completing it or creating a student', async () => {
      const adm = await service.createAdmission({
        leadId: 'lead-appr-1',
        studentName: 'Divya Reddy',
        status: 'Draft',
        course: 'BCA',
        branch: 'Bangalore Main',
        mobile: '9876543210',
        documentsChecklist: [
          { id: 'doc-1', name: '10th Marksheet', required: true, status: 'Pending' }
        ]
      } as any);

      const approved = await service.approveAdmission(adm.id, 'Principal Sharma');
      expect(approved.status).toBe('Approved');
      expect(approved.approvedBy).toBe('Principal Sharma');
      expect(approved.approvedAt).toBeDefined();
      expect(approved.studentId).toBeUndefined(); // Student ID must not be auto-generated
    });
  });

  describe('5. Idempotent Student Profile & ID Generation', () => {
    it('generates a student ID on first call, and returns the existing one on subsequent calls without duplicating', async () => {
      const adm = await service.createAdmission({
        leadId: 'lead-std-1',
        studentName: 'Karan Mehra',
        status: 'Approved',
      } as any);

      // First call
      const firstResult = await service.generateStudentId(adm.id, 'Admin User');
      expect(firstResult.studentId).toMatch(/^STD-2026-\d{4}$/);
      const generatedId = firstResult.studentId;
      expect(mockStudentsService.createStudent).toHaveBeenCalledTimes(1);

      // Second call - must be idempotent!
      const secondResult = await service.generateStudentId(adm.id, 'Admin User');
      expect(secondResult.studentId).toBe(generatedId);
      // Ensure no second student creation call
      expect(mockStudentsService.createStudent).toHaveBeenCalledTimes(1);
    });
  });

  describe('6. Admission Completion Constraints', () => {
    it('blocks admission completion if admission is not approved', async () => {
      const adm = await service.createAdmission({
        leadId: 'lead-comp-unappr',
        studentName: 'Unapproved Candidate',
        status: 'Draft',
        documentsChecklist: [
          { id: 'doc-1', name: '10th Marksheet', required: true, status: 'Verified' }
        ]
      } as any);

      await expect(
        service.completeAdmission(adm.id, 'Registrar')
      ).rejects.toThrow(BadRequestException);
    });

    it('blocks admission completion if documents are rejected', async () => {
      const adm = await service.createAdmission({
        leadId: 'lead-comp-unver',
        studentName: 'Unverified Docs Candidate',
        status: 'Draft',
        course: 'BCA',
        branch: 'Bangalore Main',
        mobile: '9876543210',
        documentsChecklist: [
          { id: 'doc-1', name: '10th Marksheet', required: true, status: 'Rejected', verificationStatus: 'Rejected' }
        ]
      } as any);

      await service.approveAdmission(adm.id, 'Principal');

      await expect(
        service.completeAdmission(adm.id, 'Registrar')
      ).rejects.toThrow(BadRequestException);
    });

    it('successfully completes admission when approved and required documents are verified', async () => {
      const adm = await service.createAdmission({
        leadId: 'lead-comp-valid',
        studentName: 'Eligible Candidate',
        status: 'Draft',
        course: 'BCA',
        branch: 'Bangalore Main',
        mobile: '9876543210',
        documentsChecklist: [
          { id: 'doc-1', name: '10th Marksheet', required: true, status: 'Pending' }
        ]
      } as any);

      await service.verifyDocument(adm.id, 'doc-1', 'Verifier');
      await service.approveAdmission(adm.id, 'Principal');
      await service.generateStudentId(adm.id, 'Registrar');

      const completed = await service.completeAdmission(adm.id, 'Registrar');
      expect(completed.status).toBe('Completed');
      expect(completed.completedBy).toBe('Registrar');
      expect(completed.completedAt).toBeDefined();
    });
  });

  describe('7. Admission Cancellation Non-Destructive Behavior', () => {
    it('cancels admission with reason, preserves payments, receipts, and audit trail', async () => {
      const adm = await service.createAdmission({
        leadId: 'lead-cancel-test',
        studentName: 'Withdrawing Candidate',
        courseFee: 100000,
      } as any);

      await service.collectFee(adm.id, {
        amount: 25000,
        paymentMode: 'UPI',
        receiptNo: 'REC-CAN-1',
        collectedBy: 'Finance Desk',
      });

      const cancelled = await service.cancelAdmission(
        adm.id,
        'Enrolled in state government university',
        'Counselor Rajesh'
      );

      expect(cancelled.status).toBe('Cancelled');
      expect(cancelled.cancellationReason).toBe('Enrolled in state government university');
      expect(cancelled.cancelledBy).toBe('Counselor Rajesh');
      expect(cancelled.cancelledAt).toBeDefined();

      // Ensure payments and receipts are preserved!
      expect(cancelled.paidAmount).toBe(25000);
      expect(cancelled.paymentHistory?.length).toBe(1);
      expect(cancelled.paymentHistory?.[0].receiptNo).toBe('REC-CAN-1');

      // Timeline has cancellation event
      const cancelTimelineEvent = cancelled.timeline?.find(t => t.title.includes('Cancelled'));
      expect(cancelTimelineEvent).toBeDefined();
      expect(cancelTimelineEvent?.description).toContain('Enrolled in state government university');
    });
  });
});
