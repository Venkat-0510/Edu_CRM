"use client";

import React, { useState } from "react";
import { X, IndianRupee, Printer, Mail, MessageSquare, CheckCircle, FileText, Sparkles } from "lucide-react";
import { PaymentRecord, FeeType, PaymentMode, ReceiptRecord } from "@/mock/finance-mock";
import { mockStudents, StudentRecord } from "@/mock/student-mock";
import { syncPaymentToFinance } from "@/lib/finance-utils";
import { toast } from "sonner";
import { openRazorpayCheckout } from "@/lib/razorpay";
import { UserAvatar } from "@/components/common/user-avatar";

interface CollectFeeModalProps {
  paymentRecord: PaymentRecord | null;
  onClose: () => void;
  onSuccess: (updatedPayment: PaymentRecord, newReceipt: ReceiptRecord) => void;
}

export function CollectFeeModal({ paymentRecord, onClose, onSuccess }: CollectFeeModalProps) {
  const [selectedFeeType, setSelectedFeeType] = useState<FeeType>("Tuition Fee");
  const [amount, setAmount] = useState<number>(
    paymentRecord && paymentRecord.pendingAmount > 0 ? paymentRecord.pendingAmount : 50000
  );
  const [paymentMode, setPaymentMode] = useState<PaymentMode>("UPI");
  const [transactionId, setTransactionId] = useState<string>(`TXN-${Math.floor(10000000 + Math.random() * 90000000)}`);
  const [referenceNo, setReferenceNo] = useState<string>("");
  const [remarks, setRemarks] = useState<string>("");

  const [generatedReceipt, setGeneratedReceipt] = useState<ReceiptRecord | null>(null);

  const handleProcessPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || amount <= 0) {
      toast.error("Please enter a valid payment amount");
      return;
    }

    if (paymentMode === "UPI" && paymentRecord) {
      openRazorpayCheckout({
        amount: Number(amount),
        studentName: paymentRecord.studentName,
        mobile: paymentRecord.mobile,
        receipt: `rcpt_${paymentRecord.admissionNo || paymentRecord.id}_${Date.now()}`,
        description: `Fee Payment - ${paymentRecord.course} (${paymentRecord.studentName})`,
        onSuccess: ({ paymentId }) => {
          toast.success(`Razorpay payment verified (${paymentId})`);
          completePayment(paymentId);
        },
        onError: (msg) => toast.error(msg),
      });
      return;
    }

    completePayment();
  };

  const completePayment = (overrideTxnId?: string) => {
    const receiptNo = `RCPT-2026-${Math.floor(100000 + Math.random() * 900000)}`;
    const newReceipt: ReceiptRecord = {
      id: `rcpt-${Date.now()}`,
      receiptNo,
      receiptDate: new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }),
      feeType: selectedFeeType,
      amount: Number(amount),
      paymentMode,
      transactionId: overrideTxnId || transactionId,
      referenceNo,
      collectedBy: "Accounts Admin",
    };

    setGeneratedReceipt(newReceipt);

    if (paymentRecord) {
      const updatedPaid = paymentRecord.paidAmount + Number(amount);
      const updatedPending = Math.max(0, paymentRecord.totalFee - updatedPaid);

      const paidAmt = Number(amount);

      let remainingToAllocate = paidAmt;
      const updatedInstallments = (paymentRecord.installments || []).map((inst) => {
        if (inst.status === "Paid" || remainingToAllocate <= 0) return inst;
        if (remainingToAllocate >= inst.amount) {
          remainingToAllocate -= inst.amount;
          return {
            ...inst,
            status: "Paid" as const,
            paidDate: newReceipt.receiptDate,
          };
        } else {
          const newRemaining = inst.amount - remainingToAllocate;
          remainingToAllocate = 0;
          return {
            ...inst,
            amount: newRemaining,
            paidDate: newReceipt.receiptDate,
          };
        }
      });

      const updatedRecord: PaymentRecord = {
        ...paymentRecord,
        paidAmount: updatedPaid,
        pendingAmount: updatedPending,
        paymentStatus: updatedPending === 0 ? "Paid" : "Partial",
        installments: updatedInstallments,
        receipts: [newReceipt, ...paymentRecord.receipts],
        paymentHistory: [newReceipt, ...paymentRecord.paymentHistory],
        activityLogs: [
          {
            id: `log-${Date.now()}`,
            user: "Accounts Admin",
            action: `Collected ${selectedFeeType} ₹${Number(amount).toLocaleString("en-IN")} via ${paymentMode} (${receiptNo})`,
            date: new Date().toLocaleDateString("en-GB"),
            time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            ipAddress: "192.168.1.50",
          },
          ...paymentRecord.activityLogs,
        ],
      };

      // Stage 7: System automatically creates active student profile
      const existingStudent = mockStudents.find(
        (s) => s.studentId === paymentRecord.studentId || s.admissionNo === paymentRecord.admissionNo
      );
      if (!existingStudent) {
        const newStudent: StudentRecord = {
          id: `std-${Date.now()}`,
          studentId: paymentRecord.studentId || `STD-2026-${Math.floor(1000 + Math.random() * 9000)}`,
          admissionNo: paymentRecord.admissionNo,
          name: paymentRecord.studentName,
          photoUrl: paymentRecord.photoUrl,
          email: paymentRecord.email,
          mobile: paymentRecord.mobile,
          course: paymentRecord.course,
          batch: paymentRecord.batch,
          branch: paymentRecord.branch,
          rollNo: `RL-2026-${Math.floor(100 + Math.random() * 900)}`,
          status: "Active",
          academicYear: "2026-2027",
          joiningDate: new Date().toLocaleDateString("en-GB"),
          whatsapp: paymentRecord.mobile,
          city: "Bangalore",
          state: "Karnataka",
          pincode: "560001",
          dob: "2004-05-14",
          gender: "Male",
          address: "Bangalore Campus Residence",
          fatherName: "Suresh Verma",
          motherName: "Kavita Verma",
          emergencyContact: paymentRecord.mobile,
          specialization: "General",
          section: "Section A",
          medium: "English",
          attendancePct: 94.5,
          totalFee: paymentRecord.totalFee,
          paidAmount: updatedPaid,
          pendingAmount: updatedPending,
          feeStatus: updatedPending === 0 ? "Paid" : "Partial",
          installments: paymentRecord.installments as any,
          documents: [
            { id: "d-1", name: "10th Marksheet.pdf", type: "Marks Card", uploadedAt: "15 May 2026", status: "Verified" },
            { id: "d-2", name: "12th Marksheet.pdf", type: "Marks Card", uploadedAt: "20 May 2026", status: "Verified" },
            { id: "d-3", name: "Fee Receipt.pdf", type: "Receipt", uploadedAt: newReceipt.receiptDate, status: "Verified" },
          ],
          activityLogs: [
            {
              id: `log-${Date.now()}`,
              user: "System Admin",
              action: "Student account activated after fee collection",
              date: new Date().toLocaleDateString("en-GB"),
              time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
              ipAddress: "192.168.1.1",
            },
          ],
        };
        mockStudents.unshift(newStudent);
      }

      syncPaymentToFinance(updatedRecord);
      onSuccess(updatedRecord, newReceipt);
      toast.success(`Fee collected! Receipt ${receiptNo} generated & Student ${paymentRecord.studentId || paymentRecord.studentName} Activated!`);
    } else {
      toast.success(`Fee collected successfully! Receipt ${receiptNo} generated.`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-100">
              <IndianRupee className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-800">Collect Student Fee</h3>
              <p className="text-xs text-slate-500 font-medium">Record payment transaction and auto-generate receipt</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!generatedReceipt ? (
          <form onSubmit={handleProcessPayment} className="space-y-4">
            {/* Student Summary Card */}
            {paymentRecord && (
              <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <UserAvatar
                    src={paymentRecord.photoUrl}
                    name={paymentRecord.studentName}
                    shape="rounded"
                    className="h-10 w-10 rounded-xl object-cover ring-1 ring-slate-300"
                  />
                  <div>
                    <h4 className="text-xs font-extrabold text-slate-800">{paymentRecord.studentName}</h4>
                    <p className="text-[10px] text-slate-500 font-medium">{paymentRecord.course} • {paymentRecord.branch}</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[9px] uppercase font-bold text-rose-500 block">Pending Amount</span>
                  <span className="text-sm font-black text-rose-700">₹{paymentRecord.pendingAmount.toLocaleString("en-IN")}</span>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Select Fee Component *</label>
                <select
                  value={selectedFeeType}
                  onChange={(e) => setSelectedFeeType(e.target.value as FeeType)}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="Registration Fee">Registration Fee</option>
                  <option value="Admission Fee">Admission Fee</option>
                  <option value="Tuition Fee">Tuition Fee</option>
                  <option value="Hostel Fee">Hostel Fee</option>
                  <option value="Transport Fee">Transport Fee</option>
                  <option value="Exam Fee">Exam Fee</option>
                  <option value="Other Charges">Other Charges</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Collection Amount (₹) *</label>
                <input
                  type="number"
                  required
                  step={1}
                  min={0}
                  value={amount}
                  onWheel={(e) => e.currentTarget.blur()}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-bold text-emerald-700 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Payment Mode *</label>
                <select
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="UPI">UPI / QR Code</option>
                  <option value="Cash">Cash</option>
                  <option value="Credit/Debit Card">Credit/Debit Card</option>
                  <option value="Net Banking">Net Banking</option>
                  <option value="Cheque">Cheque</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Transaction ID / Cheque No *</label>
                <input
                  type="text"
                  required
                  value={transactionId}
                  onChange={(e) => setTransactionId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono font-bold text-slate-800 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="md:col-span-2">
                <label className="text-xs font-bold text-slate-700 block mb-1">Remarks / Note</label>
                <input
                  type="text"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Optional collection note..."
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700 transition-all"
              >
                <CheckCircle className="h-4 w-4" />
                <span>Confirm & Collect Fee</span>
              </button>
            </div>
          </form>
        ) : (
          /* Receipt Generated Screen */
          <div className="space-y-5 text-center py-2 animate-in zoom-in-95 duration-200">
            <div className="h-14 w-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle className="h-8 w-8" />
            </div>

            <div>
              <h3 className="text-base font-extrabold text-slate-800">Fee Collected Successfully!</h3>
              <p className="text-xs text-slate-500 font-medium">Receipt has been automatically generated and logged</p>
            </div>

            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-left space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400 font-medium">Receipt Number:</span>
                <span className="font-mono font-bold text-blue-600">{generatedReceipt.receiptNo}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400 font-medium">Fee Component:</span>
                <span className="font-bold text-slate-800">{generatedReceipt.feeType}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400 font-medium">Amount Paid:</span>
                <span className="font-black text-emerald-600">₹{generatedReceipt.amount.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400 font-medium">Payment Mode:</span>
                <span className="font-bold text-slate-800">{generatedReceipt.paymentMode}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400 font-medium">Transaction ID:</span>
                <span className="font-mono text-slate-700">{generatedReceipt.transactionId}</span>
              </div>
            </div>

            {/* Receipt Actions */}
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => toast.info(`Printing Receipt ${generatedReceipt.receiptNo}`)}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-all"
              >
                <Printer className="h-4 w-4 text-slate-500" />
                <span>Print</span>
              </button>

              <button
                onClick={() => toast.success(`Receipt emailed to student`)}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100 transition-all"
              >
                <Mail className="h-4 w-4 text-blue-600" />
                <span>Email</span>
              </button>

              <button
                onClick={() => toast.success(`Receipt sent via WhatsApp`)}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100 transition-all"
              >
                <MessageSquare className="h-4 w-4 text-emerald-600" />
                <span>WhatsApp</span>
              </button>
            </div>

            <button
              onClick={onClose}
              className="w-full rounded-xl bg-slate-800 text-white py-2.5 text-xs font-bold hover:bg-slate-900 transition-colors"
            >
              Done & Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
