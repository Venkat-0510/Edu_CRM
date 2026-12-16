"use client";

import React, { useState } from "react";
import { X, XCircle, AlertTriangle, AlertCircle } from "lucide-react";
import { CounselingRecord } from "@/mock/counseling-mock";
import {
  cancelCounselingSessionApi,
  PersistedCounselingRecord,
} from "@/lib/crm-workflow-api";
import { toast } from "sonner";

interface CancelCounselingModalProps {
  counseling: CounselingRecord;
  onClose: () => void;
  onSuccess: (updated: PersistedCounselingRecord) => void;
}

export function CancelCounselingModal({
  counseling,
  onClose,
  onSuccess,
}: CancelCounselingModalProps) {
  const [reasonCategory, setReasonCategory] = useState<string>("Student requested cancellation");
  const [reasonNotes, setReasonNotes] = useState<string>("");
  const [cancelling, setCancelling] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const combinedReason = reasonNotes.trim()
      ? `${reasonCategory}: ${reasonNotes.trim()}`
      : reasonCategory;

    if (!combinedReason || combinedReason.trim().length < 3) {
      const msg = "Please specify a valid cancellation reason";
      setErrorMsg(msg);
      toast.error(msg);
      return;
    }

    setCancelling(true);
    try {
      const res = await cancelCounselingSessionApi(counseling.id, {
        reason: combinedReason,
      });

      if (!res.data) {
        const msg = res.error || "Failed to cancel counseling session";
        setErrorMsg(msg);
        toast.error(msg);
        return;
      }

      onSuccess(res.data);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("counseling_updated"));
        window.dispatchEvent(new Event("leads_updated"));
      }
      toast.success(`Counseling session ${res.data.counselingId} cancelled.`);
      onClose();
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 border border-rose-100">
              <XCircle className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-800">Cancel Counseling Session</h3>
              <p className="text-xs text-slate-500 font-medium">
                {counseling.studentName} ({counseling.counselingId})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Confirm Cancellation</p>
              <p className="text-[11px] text-amber-800 mt-0.5">
                This will mark session <strong>{counseling.counselingId}</strong> ({counseling.sessionDate || "Scheduled"}) as{" "}
                <strong>Cancelled</strong> and log the reason on the lead timeline.
              </p>
            </div>
          </div>

          {errorMsg && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Cancellation Reason *</label>
            <select
              value={reasonCategory}
              onChange={(e) => setReasonCategory(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white text-slate-900 p-2.5 text-xs font-semibold focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 focus:outline-none cursor-pointer"
            >
              <option value="Student requested cancellation">Student requested cancellation</option>
              <option value="Student enrolled elsewhere">Student enrolled elsewhere</option>
              <option value="No response / unreachable">No response / unreachable</option>
              <option value="Duplicate session">Duplicate session</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Additional Details (Optional)</label>
            <textarea
              rows={3}
              value={reasonNotes}
              onChange={(e) => setReasonNotes(e.target.value)}
              placeholder="Enter any extra context for this cancellation..."
              className="w-full rounded-xl border border-slate-300 bg-white text-slate-900 p-2.5 text-xs font-medium focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 focus:outline-none resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              disabled={cancelling}
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
            >
              Keep Session
            </button>
            <button
              type="submit"
              disabled={cancelling}
              className="flex items-center gap-1.5 rounded-xl bg-rose-600 px-5 py-2 text-xs font-bold text-white shadow-md shadow-rose-600/20 hover:bg-rose-700 transition-all cursor-pointer disabled:opacity-50"
            >
              <XCircle className="h-4 w-4" />
              <span>{cancelling ? "Cancelling..." : "Confirm Cancel Session"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

