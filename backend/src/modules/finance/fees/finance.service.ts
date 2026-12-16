import { Injectable, NotFoundException, BadRequestException, Inject, forwardRef } from '@nestjs/common';
import { AdmissionsService } from '../../admissions/admissions/admissions.service';

export interface FeeComponent {
  name: string;
  amount: number;
  paidAmount: number;
  pendingAmount: number;
  status: 'Paid' | 'Partial' | 'Pending';
}

export interface FeeStructure {
  totalFee: number;
  registrationFee: number;
  admissionFee: number;
  tuitionFee: number;
  hostelFee: number;
  transportFee: number;
  examFee: number;
  otherCharges: number;
  scholarship: number;
  discount: number;
  netFee: number;
  paidAmount: number;
  pendingAmount: number;
  balance: number;
  components: FeeComponent[];
}

export interface InstallmentScheduleItem {
  id: string;
  installmentNo: number;
  dueDate: string;
  amount: number;
  paidAmount: number;
  pendingAmount: number;
  paidDate?: string;
  status: 'Paid' | 'Partial' | 'Pending' | 'Overdue';
}

export interface ReceiptRecord {
  id: string;
  receiptNo: string;
  receiptDate: string;
  feeType: string;
  amount: number;
  paymentMode: string;
  transactionId: string;
  referenceNo?: string;
  collectedBy: string;
  downloadUrl?: string;
}

export interface RefundRecord {
  id: string;
  refundId: string;
  reason: string;
  amount: number;
  approvedBy: string;
  status: 'Approved' | 'Pending Approval' | 'Completed' | 'Rejected';
  refundDate: string;
}

export interface PaymentRecord {
  id: string;
  receiptNo: string;
  studentId: string;
  studentName: string;
  photoUrl: string;
  admissionNo: string;
  course: string;
  batch: string;
  branch: string;
  mobile: string;
  email: string;
  feeType: string;
  totalFee: number;
  amount: number;
  paidAmount: number;
  pendingAmount: number;
  dueDate: string;
  paymentDate: string;
  paymentStatus: 'Paid' | 'Partial' | 'Pending' | 'Overdue' | 'Refunded';
  paymentMode: string;
  transactionId: string;
  feeStructure: FeeStructure;
  installments: InstallmentScheduleItem[];
  receipts: ReceiptRecord[];
  refunds: RefundRecord[];
  activityLogs: any[];
}

@Injectable()
export class FinanceService {
  constructor(
    @Inject(forwardRef(() => AdmissionsService))
    private readonly admissionsService: AdmissionsService,
  ) {}

  private payments: PaymentRecord[] = [];

  async getPayments(): Promise<PaymentRecord[]> {
    return this.payments;
  }

  async getPaymentById(id: string): Promise<PaymentRecord> {
    const found = this.payments.find((p) => p.id === id || p.receiptNo === id || p.admissionNo === id || p.studentId === id);
    if (!found) {
      throw new NotFoundException(`Finance payment record ${id} not found`);
    }
    return found;
  }

  async recordPayment(data: Partial<PaymentRecord>): Promise<PaymentRecord> {
    const receiptNo = data.receiptNo || `RCPT-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const studentId = data.studentId || `STD-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const admissionNo = data.admissionNo || `ADM-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const totalFee = data.totalFee !== undefined && data.totalFee !== null ? Number(data.totalFee) : (Number(data.paidAmount || data.amount) || 0);
    const paidAmount = Number(data.paidAmount || data.amount) || 0;
    const pendingAmount = Math.max(0, totalFee - paidAmount);
    const paymentStatus = pendingAmount === 0 ? 'Paid' : (paidAmount > 0 ? 'Partial' : 'Pending');

    const newRecord: PaymentRecord = {
      id: data.id || `pmt-${admissionNo}`,
      receiptNo,
      studentId,
      studentName: data.studentName || 'Student Name',
      photoUrl: data.photoUrl || '',
      admissionNo,
      course: data.course || 'Degree Course',
      batch: data.batch || '2026-2029',
      branch: data.branch || 'V-TECH SOLUTIONS',
      mobile: data.mobile || '9876543210',
      email: data.email || 'student@example.com',
      feeType: data.feeType || 'Tuition Fee',
      totalFee,
      amount: paidAmount,
      paidAmount,
      pendingAmount,
      dueDate: data.dueDate || new Date().toISOString().split('T')[0],
      paymentDate: data.paymentDate || new Date().toLocaleDateString('en-GB'),
      paymentStatus,
      paymentMode: data.paymentMode || 'UPI',
      transactionId: data.transactionId || `TXN-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      feeStructure: data.feeStructure || {
        totalFee,
        registrationFee: 0,
        admissionFee: 0,
        tuitionFee: totalFee,
        hostelFee: 0,
        transportFee: 0,
        examFee: 0,
        otherCharges: 0,
        scholarship: 0,
        discount: 0,
        netFee: totalFee,
        paidAmount,
        pendingAmount,
        balance: pendingAmount,
        components: [],
      },
      installments: data.installments || [
        { id: `inst-1`, installmentNo: 1, dueDate: new Date().toISOString().split('T')[0], amount: paidAmount, paidAmount, pendingAmount: 0, status: 'Paid' },
        { id: `inst-2`, installmentNo: 2, dueDate: '2026-12-15', amount: pendingAmount, paidAmount: 0, pendingAmount, status: 'Pending' },
      ],
      receipts: data.receipts || [
        {
          id: `rcpt-${Date.now()}`,
          receiptNo,
          receiptDate: new Date().toLocaleDateString('en-GB'),
          feeType: data.feeType || 'Tuition Fee',
          amount: paidAmount,
          paymentMode: data.paymentMode || 'UPI',
          transactionId: `TXN-2026-${Math.floor(1000 + Math.random() * 9000)}`,
          collectedBy: 'Finance Staff',
        },
      ],
      refunds: data.refunds || [],
      activityLogs: data.activityLogs || [
        {
          id: `log-${Date.now()}`,
          user: 'Finance Staff',
          action: `Recorded Fee Payment ₹${paidAmount.toLocaleString('en-IN')} (Receipt: ${receiptNo})`,
          date: new Date().toLocaleDateString('en-GB'),
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          ipAddress: '192.168.1.15',
        },
      ],
    };

    // Update existing record if found by admissionNo or receiptNo
    const idx = this.payments.findIndex((p) => p.admissionNo === admissionNo || p.receiptNo === receiptNo);
    let finalRecord: PaymentRecord;
    if (idx !== -1) {
      this.payments[idx] = { ...this.payments[idx], ...newRecord };
      finalRecord = this.payments[idx];
    } else {
      this.payments.unshift(newRecord);
      finalRecord = newRecord;
    }

    // Sync payments details back to the corresponding Admissions record (which internally updates Student records)
    try {
      const admissions = await this.admissionsService.getAdmissions();
      const adm = admissions.find((a) => a.admissionNo === finalRecord.admissionNo || a.studentId === finalRecord.studentId);
      if (adm) {
        const updatedHistory = (finalRecord.receipts || []).map((r) => ({
          id: r.id,
          receiptNo: r.receiptNo,
          date: r.receiptDate,
          amount: r.amount,
          paymentMode: r.paymentMode as any,
          collectedBy: r.collectedBy,
          remarks: r.referenceNo || "Fee collection entry",
        }));

        await this.admissionsService.updateAdmission(adm.id, {
          totalFee: finalRecord.totalFee,
          paidAmount: finalRecord.paidAmount,
          pendingAmount: finalRecord.pendingAmount,
          feeStatus: finalRecord.paymentStatus as any,
          installments: finalRecord.installments,
          paymentHistory: updatedHistory,
        });
      }
    } catch (e) {
      console.error("Error syncing finance payment back to admissions:", e);
    }

    return finalRecord;
  }

  async updatePayment(
    id: string,
    data: Partial<PaymentRecord>,
    actingUser?: string,
  ): Promise<PaymentRecord> {
    const idx = this.payments.findIndex(
      (p) => p.id === id || p.receiptNo === id || p.admissionNo === id,
    );
    if (idx === -1) {
      throw new NotFoundException(`Payment record ${id} not found`);
    }

    const existing = this.payments[idx];
    const updated: PaymentRecord = {
      ...existing,
      ...data,
      id: existing.id,
      modifiedAt: new Date().toISOString(),
      modifiedBy: actingUser || 'Accountant',
    } as any;

    if (data.totalFee !== undefined || data.paidAmount !== undefined) {
      const total = Number(updated.totalFee ?? existing.totalFee ?? 0);
      const paid = Math.max(0, Number(updated.paidAmount ?? existing.paidAmount ?? 0));
      updated.pendingAmount = Math.max(0, total - paid);
      updated.paymentStatus =
        paid <= 0 ? 'Pending' : updated.pendingAmount > 0 ? 'Partial' : 'Paid';
    }

    this.payments[idx] = updated;

    try {
      const admissions = await this.admissionsService.getAdmissions();
      const adm = admissions.find(
        (a) => a.admissionNo === updated.admissionNo || a.studentId === updated.studentId,
      );
      if (adm) {
        await this.admissionsService.updateAdmission(adm.id, {
          totalFee: updated.totalFee,
          paidAmount: updated.paidAmount,
          pendingAmount: updated.pendingAmount,
          feeStatus: updated.paymentStatus as any,
          installments: updated.installments,
        });
      }
    } catch (e) {
      console.error('Error syncing updated finance payment back to admissions:', e);
    }

    return updated;
  }

  async refundPayment(
    id: string,
    refundData: { amount: number; reason?: string; receiptNo?: string; refundMode?: string },
    actingUser?: string,
  ): Promise<PaymentRecord> {
    const idx = this.payments.findIndex(
      (p) => p.id === id || p.receiptNo === id || p.admissionNo === id,
    );
    if (idx === -1) {
      throw new NotFoundException(`Payment record ${id} not found`);
    }

    const existing = this.payments[idx];
    const refundAmount = Number(refundData?.amount || 0);
    if (!Number.isFinite(refundAmount) || refundAmount <= 0) {
      throw new BadRequestException('Refund amount must be greater than zero');
    }
    if (refundAmount > Number(existing.paidAmount || 0)) {
      throw new BadRequestException(
        `Refund amount (${refundAmount}) cannot exceed paid amount (${existing.paidAmount})`,
      );
    }

    const newPaid = Math.max(0, Number(existing.paidAmount || 0) - refundAmount);
    const totalFee = Number(existing.totalFee || 0);
    const newPending = Math.max(0, totalFee - newPaid);
    const newStatus: PaymentRecord['paymentStatus'] =
      newPaid <= 0 ? 'Pending' : newPending > 0 ? 'Partial' : 'Paid';

    const refundReceiptNo =
      refundData?.receiptNo || `REF-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`;

    const refundReceipt = {
      id: `ref-${Date.now()}`,
      receiptNo: refundReceiptNo,
      receiptDate: new Date().toISOString().split('T')[0],
      amount: -refundAmount,
      paymentMode: refundData?.refundMode || 'Bank Transfer',
      collectedBy: actingUser || 'Accountant',
      referenceNo: `REFUND: ${refundData?.reason || 'Fee refund'}`,
    };

    const updatedReceipts = [...(existing.receipts || []), refundReceipt];
    const updated: PaymentRecord = {
      ...existing,
      paidAmount: newPaid,
      pendingAmount: newPending,
      paymentStatus: newStatus,
      receipts: updatedReceipts,
      refundReason: refundData?.reason || 'Fee refund',
      refundedAt: new Date().toISOString(),
      refundedBy: actingUser || 'Accountant',
    } as any;

    this.payments[idx] = updated;

    try {
      const admissions = await this.admissionsService.getAdmissions();
      const adm = admissions.find(
        (a) => a.admissionNo === updated.admissionNo || a.studentId === updated.studentId,
      );
      if (adm) {
        await this.admissionsService.updateAdmission(adm.id, {
          paidAmount: newPaid,
          pendingAmount: newPending,
          feeStatus: newStatus as any,
          paymentHistory: updatedReceipts.map((r) => ({
            id: r.id,
            receiptNo: r.receiptNo,
            date: r.receiptDate,
            amount: r.amount,
            paymentMode: r.paymentMode as any,
            collectedBy: r.collectedBy,
            remarks: r.referenceNo || 'Fee transaction',
          })),
        });
      }
    } catch (e) {
      console.error('Error syncing finance refund back to admissions:', e);
    }

    return updated;
  }

  async deletePayment(id: string): Promise<boolean> {
    const idx = this.payments.findIndex((p) => p.id === id || p.receiptNo === id || p.admissionNo === id);
    if (idx !== -1) {
      this.payments.splice(idx, 1);
      return true;
    }
    return false;
  }
}
