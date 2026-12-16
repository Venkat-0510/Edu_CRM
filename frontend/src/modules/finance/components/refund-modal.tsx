"use client";

import React, { useState } from "react";
import { X, RotateCcw, ShieldCheck, CheckCircle } from "lucide-react";
import { PaymentRecord, RefundRecord } from "@/mock/finance-mock";
import { toast } from "sonner";

interface RefundModalProps {
  paymentRecord: PaymentRecord | null;
  onClose: () => void;
  onSuccess: (updatedPayment: PaymentRecord) => void;
}

export function RefundModal({ paymentRecord, onClose, onSuccess }: RefundModalProps) {
  const [reason, setReason] = useState("Excess Fee Deposit Return");
  const [amount, setAmount] = useState<number>(10000);
  const [approvedBy, setApprovedBy] = useState("Super Admin");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || amount <= 0) {
      toast.error("Please enter a valid refund amount");
      return;
    }

    const refundId = `RFND-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const newRefund: RefundRecord = {
      id: `rfnd-${Date.now()}`,
      refundId,
      reason,
      amount: Number(amount),
      approvedBy,
      status: "Completed",
      refundDate: new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }),
    };

    if (paymentRecord) {
      const updatedRecord: PaymentRecord = {
        ...paymentRecord,
        refunds: [newRefund, ...paymentRecord.refunds],
        activityLogs: [
          {
            id: `log-${Date.now()}`,
            user: approvedBy,
            action: `Approved & Issued Refund ${refundId} of ₹${Number(amount).toLocaleString("en-IN")} (${reason})`,
            date: new Date().toLocaleDateString("en-GB"),
            time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            ipAddress: "192.168.1.1",
          },
          ...paymentRecord.activityLogs,
        ],
      };

      onSuccess(updatedRecord);
      toast.success(`Refund ${refundId} processed successfully!`);
    } else {
      toast.success(`Refund ${refundId} processed successfully!`);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 border border-rose-100">
              <RotateCcw className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-800">Process Fee Refund</h3>
              <p className="text-xs text-slate-500 font-medium">Issue fee refund with audit approval permission</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {paymentRecord && (
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 text-xs space-y-1">
              <span className="text-slate-400 font-medium block">Student:</span>
              <p className="font-extrabold text-slate-800">{paymentRecord.studentName} ({paymentRecord.admissionNo})</p>
              <p className="text-[10px] text-slate-500">{paymentRecord.course} • {paymentRecord.branch}</p>
            </div>
          )}

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Reason for Refund *</label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none"
            >
              <option value="Excess Fee Deposit Return">Excess Fee Deposit Return</option>
              <option value="Course Admission Cancellation">Course Admission Cancellation</option>
              <option value="Hostel Caution Deposit Return">Hostel Caution Deposit Return</option>
              <option value="Scholarship Credit Adjustment">Scholarship Credit Adjustment</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Refund Amount (₹) *</label>
            <input
              type="number"
              required
              step={1000}
              min={0}
              value={amount}
              onWheel={(e) => e.currentTarget.blur()}
              onChange={(e) => setAmount(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-bold text-rose-700 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Approval Authority *</label>
            <select
              value={approvedBy}
              onChange={(e) => setApprovedBy(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none"
            >
              <option value="Super Admin">Super Admin</option>
              <option value="Branch Financial Manager">Branch Financial Manager</option>
            </select>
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
              className="flex items-center gap-1.5 rounded-xl bg-rose-600 px-5 py-2 text-xs font-bold text-white shadow-md shadow-rose-600/20 hover:bg-rose-700 transition-all"
            >
              <CheckCircle className="h-4 w-4" />
              <span>Approve & Issue Refund</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
