"use client";

import React, { useState, useEffect } from "react";
import { X, CheckCircle2, Sparkles, GraduationCap, AlertCircle, FileText } from "lucide-react";
import { CounselingRecord, CounselingOutcome, CounselorRecommendation, CounselingNextAction, CounselingStatus } from "@/mock/counseling-mock";
import { toast } from "sonner";

interface CompleteCounselingModalProps {
  counseling: CounselingRecord;
  onClose: () => void;
  onSuccess: (updatedCounseling: CounselingRecord) => void;
}

export function CompleteCounselingModal({ counseling, onClose, onSuccess }: CompleteCounselingModalProps) {
  const [outcome, setOutcome] = useState<CounselingOutcome | "">("");
  const [recommendation, setRecommendation] = useState<CounselorRecommendation | "">("");
  const [nextAction, setNextAction] = useState<CounselingNextAction | "">("");
  const [remarks, setRemarks] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!outcome) {
      toast.error("Please select a counseling session outcome");
      return;
    }

    if (!nextAction) {
      toast.error("Please select a mandatory next action");
      return;
    }
    if (!remarks.trim()) {
      toast.error("Please enter counselor remarks");
      return;
    }

    const nextActionStr = (nextAction as string) || "";
    const isFollowupAction =
      nextActionStr === "Schedule Follow-up" ||
      nextActionStr === "Schedule Follow-up Call" ||
      nextActionStr === "Schedule Parent Meeting" ||
      nextActionStr.toLowerCase().includes("follow");

    const updatedStatus: CounselingStatus = isFollowupAction
      ? "Follow-up"
      : "Completed";

    const updatedCounseling: CounselingRecord = {
      ...counseling,
      status: updatedStatus,
      leadStatus: isFollowupAction ? "Follow-up" : "Counseling Completed",
      outcome,
      recommendation: recommendation || undefined,
      nextAction,
      isCounselingCompleted: !isFollowupAction,
      counselingNotes: {
        ...counseling.counselingNotes,
        counselorRemarks: remarks,
      },
      activityLogs: [
        {
          id: `log-${Date.now()}`,
          user: counseling.counselor,
          action: `Completed Counseling (${outcome}, Next Action: ${nextAction})`,
          date: new Date().toLocaleDateString("en-GB"),
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          ipAddress: "192.168.1.60",
        },
        ...counseling.activityLogs,
      ],
    };

    onSuccess(updatedCounseling);

    if (nextAction === "Convert to Admission") {
      toast.success("Counseling completed! Student ready for admission enrollment.");
    } else if (nextAction === "Schedule Follow-up") {
      toast.success("Counseling completed! Next follow-up scheduled.");
    } else if (nextAction === "Schedule Parent Meeting") {
      toast.success("Counseling completed! Parent meeting scheduled.");
    } else {
      toast.info("Counseling completed. Lead closed.");
    }

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-purple-50 text-purple-600 border border-purple-100">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-800">Complete Counseling Session</h3>
              <p className="text-xs text-slate-500 font-medium">{counseling.studentName} ({counseling.counselingId})</p>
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
          {/* Outcome Selection */}
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Counseling Session Outcome *</label>
            <select
              value={outcome}
              onChange={(e) => {
                const val = e.target.value as CounselingOutcome;
                setOutcome(val);
                if ((val === "Lost" || val === "Not Interested" || val === "Wrong Course") && nextAction === "Convert to Admission") {
                  setNextAction("Close Lead");
                }
              }}
              className="w-full rounded-xl border border-slate-300 bg-white text-slate-800 p-2.5 text-xs font-bold focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 focus:outline-none shadow-2xs"
              required
            >
              <option value="" className="text-slate-500">-- Select Session Outcome --</option>
              <option value="Highly Interested">Highly Interested (Admission Ready)</option>
              <option value="Interested">Interested (Requires follow-up)</option>
              <option value="Not Interested">Not Interested</option>
            </select>
          </div>

          {/* Mandatory Next Action */}
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Mandatory Next Action *</label>
            <select
              value={nextAction}
              onChange={(e) => setNextAction(e.target.value as CounselingNextAction)}
              className="w-full rounded-xl border border-slate-300 bg-white text-purple-700 p-2.5 text-xs font-bold focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 focus:outline-none shadow-2xs"
              required
            >
              <option value="" className="text-slate-500">-- Select Mandatory Next Action --</option>
              {outcome !== "Lost" && outcome !== "Not Interested" && outcome !== "Wrong Course" && (
                <option value="Convert to Admission">🎓 Convert to Student Admission</option>
              )}
              <option value="Schedule Follow-up">📞 Schedule Follow-up Call</option>
              <option value="Schedule Parent Meeting">👨‍👩‍👦 Schedule Parent Campus Meeting</option>
              <option value="Close Lead">✖ Close Lead</option>
            </select>
          </div>

          {/* Remarks Area */}
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Counselor Final Remarks & Notes *</label>
            <textarea
              rows={3}
              required
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Enter comprehensive counseling session summary, student concerns, budget agreement..."
              className="w-full rounded-xl border border-slate-300 bg-white text-slate-800 placeholder:text-slate-400 p-2.5 text-xs font-medium focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 focus:outline-none resize-none shadow-2xs"
            />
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
              className="flex items-center gap-1.5 rounded-xl bg-purple-600 px-5 py-2 text-xs font-bold text-white shadow-md shadow-purple-600/20 hover:bg-purple-700 transition-all"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Complete Session</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
