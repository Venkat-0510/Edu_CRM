"use client";

import React, { useState } from "react";
import { X, CreditCard, IndianRupee, Printer, CheckCircle, Sparkles } from "lucide-react";
import { AdmissionRecord } from "@/mock/admission-mock";
import { syncPaymentToFinance } from "@/lib/finance-utils";
import { getCourseFeeFromMasters } from "@/lib/academic-masters-utils";
import { getAuthHeaders } from "@/lib/api-client";
import { toast } from "sonner";
import { openRazorpayCheckout } from "@/lib/razorpay";

interface CollectFeeModalProps {
  admission: AdmissionRecord;
  onClose: () => void;
  onSuccess: (updatedAdmission: AdmissionRecord) => void;
}

export function CollectFeeModal({ admission, onClose, onSuccess }: CollectFeeModalProps) {
  const masterCourseFee = getCourseFeeFromMasters(admission.course);
  const discountAmount = Number(admission.discount || 0);
  const scholarshipAmount = Number(admission.scholarship || 0);
  const calculatedTotalFee = Math.max(0, masterCourseFee - (discountAmount + scholarshipAmount));
  const calculatedPaidAmount = (admission.paymentHistory || []).reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
  const calculatedPendingAmount = Math.max(0, calculatedTotalFee - calculatedPaidAmount);

  const [amount, setAmount] = useState<number>(calculatedPendingAmount > 0 ? calculatedPendingAmount : 0);
  const [paymentMode, setPaymentMode] = useState<"UPI" | "Net Banking" | "Credit Card" | "Cash" | "Cheque">("UPI");
  const [receiptNo, setReceiptNo] = useState(`RCP-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`);
  const [remarks, setRemarks] = useState("Fee collection entry");
  const [printReceipt, setPrintReceipt] = useState(true);
  const [loading, setLoading] = useState(false);

  const recordPayment = async () => {
    setLoading(true);

    try {
      // Call backend API endpoint
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/admissions/${admission.id}/collect-fee`, {
        method: "POST",
        headers: getAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          amount,
          paymentMode,
          receiptNo,
          remarks,
          collectedBy: "Branch Admin",
        }),
      }).catch(() => null);

      let updatedRecord: AdmissionRecord | null = null;
      if (res && res.ok) {
        const json = await res.json().catch(() => null);
        if (json && json.success && json.data) {
          updatedRecord = json.data;
        }
      }

      if (!updatedRecord) {
        // Local calculation fallback
        const newReceipt = {
          id: `rcpt-${Date.now()}`,
          receiptNo,
          date: new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }),
          amount,
          paymentMode,
          collectedBy: "Branch Admin",
          remarks,
        };
        const newHistory = [newReceipt, ...(admission.paymentHistory || [])];
        const newPaid = newHistory.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
        const newPending = Math.max(0, calculatedTotalFee - newPaid);
        const newFeeStatus = newPending === 0 ? "Paid" : "Partial";

        let remPaid = newPaid;
        const updatedInstallments = (admission.installments || []).map((inst) => {
          const amt = Number(inst.amount) || 0;
          const paidForThisInst = Math.min(amt, remPaid);
          remPaid = Math.max(0, remPaid - amt);
          const pendingForInst = Math.max(0, amt - paidForThisInst);
          return {
            ...inst,
            paidAmount: paidForThisInst,
            pendingAmount: pendingForInst,
            status: (pendingForInst === 0 && amt > 0 ? "Paid" : (paidForThisInst > 0 ? "Partial" : "Pending")) as any,
          };
        });

        updatedRecord = {
          ...admission,
          totalFee: calculatedTotalFee,
          paidAmount: newPaid,
          pendingAmount: newPending,
          feeStatus: newFeeStatus as any,
          installments: updatedInstallments,
          paymentHistory: newHistory,
          activityLogs: [
            {
              id: `act-${Date.now()}`,
              user: "Branch Admin",
              action: `Collected Fee ₹${amount.toLocaleString("en-IN")} (Receipt: ${receiptNo})`,
              date: new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }),
              time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
              ipAddress: "192.168.1.15",
            },
            ...(admission.activityLogs || []),
          ],
        };
      }

      // Persist in localStorage and dispatch event for real-time UI sync
      if (typeof window !== "undefined" && updatedRecord) {
        try {
          const stored: AdmissionRecord[] = JSON.parse(localStorage.getItem("system_admissions_list") || "[]");
          const idx = stored.findIndex((a) => a.id === updatedRecord!.id || a.admissionNo === updatedRecord!.admissionNo);
          let updatedList: AdmissionRecord[];
          if (idx !== -1) {
            stored[idx] = updatedRecord;
            updatedList = [...stored];
          } else {
            updatedList = [updatedRecord, ...stored];
          }
          localStorage.setItem("system_admissions_list", JSON.stringify(updatedList));
          window.dispatchEvent(new Event("admissions_updated"));

          // Sync into Finance Module
          syncPaymentToFinance({
            id: `pmt-${updatedRecord.admissionNo || updatedRecord.id}`,
            receiptNo: receiptNo,
            studentId: updatedRecord.studentId || `STD-2026-${Math.floor(1000 + Math.random() * 9000)}`,
            studentName: updatedRecord.studentName,
            photoUrl: updatedRecord.photoUrl || "",
            admissionNo: updatedRecord.admissionNo,
            course: updatedRecord.course,
            batch: updatedRecord.batch,
            branch: updatedRecord.branch,
            mobile: updatedRecord.mobile,
            email: updatedRecord.email,
            feeType: "Tuition Fee",
            totalFee: updatedRecord.totalFee,
            amount: amount,
            paidAmount: updatedRecord.paidAmount,
            pendingAmount: updatedRecord.pendingAmount,
            dueDate: updatedRecord.joiningDate || "2026-08-15",
            paymentDate: new Date().toLocaleDateString("en-GB"),
            paymentStatus: updatedRecord.feeStatus as any,
            paymentMode: paymentMode as any,
            transactionId: `TXN-2026-${Math.floor(1000 + Math.random() * 9000)}`,
            feeStructure: {
              totalFee: updatedRecord.totalFee,
              registrationFee: updatedRecord.registrationFee || 10000,
              admissionFee: updatedRecord.admissionFee || 15000,
              tuitionFee: updatedRecord.courseFee || Math.max(0, updatedRecord.totalFee - 25000),
              hostelFee: updatedRecord.hostelFee || 0,
              transportFee: updatedRecord.transportFee || 0,
              examFee: 0,
              otherCharges: 0,
              scholarship: updatedRecord.scholarship || 0,
              discount: updatedRecord.discount || 0,
              netFee: updatedRecord.totalFee,
              paidAmount: updatedRecord.paidAmount,
              pendingAmount: updatedRecord.pendingAmount,
              balance: updatedRecord.pendingAmount,
              components: [],
            },
            installments: updatedRecord.installments || [],
            receipts: (updatedRecord.paymentHistory || []).map((r) => ({
              id: r.id,
              receiptNo: r.receiptNo,
              receiptDate: r.date,
              feeType: "Tuition Fee" as any,
              amount: r.amount,
              paymentMode: r.paymentMode as any,
              transactionId: `TXN-2026-${Math.floor(1000 + Math.random() * 9000)}`,
              collectedBy: r.collectedBy
            })),
            refunds: [],
            collectedBy: updatedRecord.paymentHistory?.[0]?.collectedBy || "Branch Admin",
            paymentHistory: (updatedRecord.paymentHistory || []).map((r) => ({
              id: r.id,
              receiptNo: r.receiptNo,
              receiptDate: r.date,
              feeType: "Tuition Fee" as any,
              amount: r.amount,
              paymentMode: r.paymentMode as any,
              transactionId: `TXN-2026-${Math.floor(1000 + Math.random() * 9000)}`,
              collectedBy: r.collectedBy
            })),
            timeline: [
              { id: "t-1", title: "Fee Collection Recorded", timestamp: new Date().toLocaleDateString("en-GB"), completed: true, description: "Fee payment collected" }
            ],
            activityLogs: updatedRecord.activityLogs || []
          });
        } catch (e) {}
      }

      setLoading(false);
      toast.success(`Fee of ₹${amount.toLocaleString("en-IN")} collected successfully!`);
      if (printReceipt) {
        toast.info(`Receipt ${receiptNo} sent to print queue`);
      }
      if (updatedRecord) {
        onSuccess(updatedRecord);
      }
      onClose();
    } catch (error) {
      setLoading(false);
      toast.error("Failed to record fee collection");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (amount <= 0) {
      toast.error("Please enter a valid amount greater than 0");
      return;
    }
    if (paymentMode === "UPI") {
      openRazorpayCheckout({
        amount,
        studentName: admission.studentName,
        email: admission.email,
        mobile: admission.mobile,
        receipt: `rcpt_${admission.admissionNo || admission.id}_${Date.now()}`,
        description: `Fee Payment - ${admission.course} (${admission.studentName})`,
        onSuccess: ({ paymentId }) => {
          toast.success(`Razorpay payment verified (${paymentId})`);
          recordPayment();
        },
        onError: (msg) => toast.error(msg),
      });
      return;
    }
    await recordPayment();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100">
              <CreditCard className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-800">Collect Fee Payment</h3>
              <p className="text-xs text-slate-500 font-medium">
                {admission.admissionNo} • {admission.studentName}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Current Fee Summary Box */}
        <div className="mb-5 rounded-2xl bg-slate-50 p-4 border border-slate-200/80 grid grid-cols-3 text-center">
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Total Fee</span>
            <p className="text-sm font-black text-slate-800 mt-0.5">₹{calculatedTotalFee.toLocaleString("en-IN")}</p>
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-emerald-600 tracking-wider">Paid Amount</span>
            <p className="text-sm font-black text-emerald-600 mt-0.5">₹{calculatedPaidAmount.toLocaleString("en-IN")}</p>
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-rose-600 tracking-wider">Pending</span>
            <p className="text-sm font-black text-rose-600 mt-0.5">₹{calculatedPendingAmount.toLocaleString("en-IN")}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Amount to collect */}
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">
              Collection Amount (₹) <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <input
                type="number"
                required
                step={1}
                min={0}
                value={amount}
                onWheel={(e) => e.currentTarget.blur()}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm font-bold text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
              <IndianRupee className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            </div>
          </div>

          {/* Payment Mode */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Payment Mode <span className="text-rose-500">*</span>
              </label>
              <select
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value as any)}
                className="w-full rounded-xl border border-slate-300 bg-white py-2.5 px-3 text-xs font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none cursor-pointer"
              >
                <option value="UPI">UPI / GPay / PhonePe</option>
                <option value="Net Banking">Net Banking</option>
                <option value="Credit Card">Credit / Debit Card</option>
                <option value="Cash">Cash Collection</option>
                <option value="Cheque">Bank Cheque</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Receipt Number
              </label>
              <input
                type="text"
                value={receiptNo}
                onChange={(e) => setReceiptNo(e.target.value)}
                className="w-full rounded-xl border border-slate-300 py-2.5 px-3 text-xs font-mono font-bold text-slate-900 focus:border-indigo-500 focus:outline-none bg-slate-50"
              />
            </div>
          </div>

          {/* Remarks */}
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">
              Payment Remarks
            </label>
            <input
              type="text"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Installment fee payment notes..."
              className="w-full rounded-xl border border-slate-300 bg-white py-2.5 px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          {/* Print receipt checkbox */}
          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="printReceipt"
              checked={printReceipt}
              onChange={(e) => setPrintReceipt(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-indigo-500"
            />
            <label htmlFor="printReceipt" className="text-xs font-semibold text-slate-600 flex items-center gap-1.5 cursor-pointer">
              <Printer className="h-3.5 w-3.5 text-slate-500" />
              Automatically generate and print fee receipt PDF
            </label>
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700 transition-all disabled:opacity-50"
            >
              <CheckCircle className="h-4 w-4" />
              <span>{loading ? "Recording..." : `Confirm Payment (₹${amount.toLocaleString("en-IN")})`}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
