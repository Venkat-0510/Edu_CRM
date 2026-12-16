"use client";

import React, { useState } from "react";
import { X, Calendar, CheckCircle2, AlertCircle } from "lucide-react";
import { CounselingRecord } from "@/mock/counseling-mock";
import {
  PersistedCounselingRecord,
  rescheduleCounselingSessionApi,
} from "@/lib/crm-workflow-api";
import { toast } from "sonner";

interface RescheduleCounselingModalProps {
  counseling: CounselingRecord;
  onClose: () => void;
  onSuccess: (updated: PersistedCounselingRecord) => void;
}

export function RescheduleCounselingModal({
  counseling,
  onClose,
  onSuccess,
}: RescheduleCounselingModalProps) {
  const getInitialDate = () => {
    if (counseling.sessionDate && /^\d{4}-\d{2}-\d{2}$/.test(counseling.sessionDate)) {
      return counseling.sessionDate;
    }
    const tomorrow = new Date(Date.now() + 86400000);
    return tomorrow.toISOString().split("T")[0];
  };

  const [newDate, setNewDate] = useState<string>(getInitialDate);
  const [newTime, setNewTime] = useState<string>(counseling.sessionTime || "11:00 AM");
  const [mode, setMode] = useState<string>(counseling.sessionType || "Campus Visit");
  const [reason, setReason] = useState<string>("Student requested updated counseling slot");
  const [saving, setSaving] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const timePresets = [
    "10:00 AM",
    "11:00 AM",
    "12:00 PM",
    "02:00 PM",
    "03:00 PM",
    "04:30 PM",
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!newDate) {
      const msg = "Please select a new counseling date";
      setErrorMsg(msg);
      toast.error(msg);
      return;
    }
    if (!reason.trim()) {
      const msg = "Please provide a reason for rescheduling";
      setErrorMsg(msg);
      toast.error(msg);
      return;
    }

    setSaving(true);
    try {
      const res = await rescheduleCounselingSessionApi(counseling.id, {
        newDate,
        newTime: newTime.trim() || "11:00 AM",
        mode,
        reason: reason.trim(),
      });

      if (!res.data) {
        const msg = res.error || "Failed to reschedule counseling session";
        setErrorMsg(msg);
        toast.error(msg);
        return;
      }

      onSuccess(res.data);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("counseling_updated"));
        window.dispatchEvent(new Event("leads_updated"));
      }
      toast.success(`Counseling session ${res.data.counselingId} rescheduled to ${newDate}!`);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-purple-50 text-purple-600 border border-purple-100">
              <Calendar className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-800">Reschedule Counseling</h3>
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
          {errorMsg && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">New Date *</label>
              <input
                type="date"
                required
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white text-slate-900 p-2.5 text-xs font-bold focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 focus:outline-none cursor-pointer"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">New Time *</label>
              <select
                required
                value={newTime}
                onChange={(e) => setNewTime(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white text-slate-900 p-2.5 text-xs font-semibold focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 focus:outline-none cursor-pointer"
              >
                {timePresets.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
                {newTime && !timePresets.includes(newTime) && (
                  <option value={newTime}>{newTime}</option>
                )}
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Session Mode</label>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white text-slate-900 p-2.5 text-xs font-semibold focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 focus:outline-none cursor-pointer"
            >
              <option value="Campus Visit">Campus Visit (Offline)</option>
              <option value="Offline Counseling">Offline Counseling</option>
              <option value="Online (Google Meet)">Online (Google Meet)</option>
              <option value="Zoom">Zoom Meeting</option>
              <option value="Phone Counseling">Phone Counseling</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Rescheduling Reason *</label>
            <textarea
              rows={3}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Explain why counseling session is being rescheduled..."
              className="w-full rounded-xl border border-slate-300 bg-white text-slate-900 p-2.5 text-xs font-medium focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 focus:outline-none resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-1.5 rounded-xl bg-purple-600 px-5 py-2 text-xs font-bold text-white shadow-md shadow-purple-600/20 hover:bg-purple-700 transition-all cursor-pointer disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>{saving ? "Rescheduling..." : "Confirm Reschedule"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

