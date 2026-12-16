"use client";

import React, { useState } from "react";
import { X, Calendar, Clock, CheckCircle2 } from "lucide-react";
import { FollowupRecord } from "@/mock/followup-mock";
import { rescheduleFollowupApi } from "@/lib/crm-workflow-api";
import { toast } from "sonner";

interface RescheduleModalProps {
  followup: FollowupRecord;
  onClose: () => void;
  onSuccess: (updatedFollowup: FollowupRecord) => void;
}

export function RescheduleModal({ followup, onClose, onSuccess }: RescheduleModalProps) {
  const getInitialDate = () => {
    if (followup.followupDate) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(followup.followupDate)) {
        return followup.followupDate;
      }
      const parts = followup.followupDate.split("-");
      if (parts.length === 3 && parts[0].length === 2 && parts[2].length === 4) {
        return `${parts[2]}-${parts[1]}-${parts[0]}`;
      }
    }
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split("T")[0];
  };

  const [newDate, setNewDate] = useState(getInitialDate());
  const [newTime, setNewTime] = useState(followup.followupTime || "09:00 AM - 12:00 PM");
  const [reason, setReason] = useState("Student requested callback later");

  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDate) {
      toast.error("Please select a new date");
      return;
    }

    setSaving(true);
    try {
      const persisted = await rescheduleFollowupApi(followup.id, {
        newDate,
        newTime,
        reason,
      });

      if (!persisted) {
        toast.error("Failed to persist follow-up reschedule on server");
        return;
      }

      onSuccess(persisted);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("followups_updated"));
        window.dispatchEvent(new Event("leads_updated"));
      }
      toast.success(`Follow-up rescheduled to ${newDate} at ${newTime}`);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 border border-blue-100">
              <Calendar className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-800">Reschedule Follow-up</h3>
              <p className="text-xs text-slate-500 font-medium">{followup.studentName} ({followup.followupId})</p>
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
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">New Date *</label>
              <div className="relative">
                <input
                  type="date"
                  required
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white text-slate-900 p-2.5 pr-10 text-xs font-bold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none date-input-with-icon cursor-pointer shadow-2xs"
                />
                <Calendar className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 pointer-events-none" />
              </div>
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">New Time *</label>
              <select
                required
                value={newTime}
                onChange={(e) => setNewTime(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white text-slate-900 p-2.5 text-xs font-semibold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none cursor-pointer shadow-2xs"
              >
                <option value="09:00 AM - 12:00 PM" className="bg-white text-slate-900">09:00 AM - 12:00 PM</option>
                <option value="12:00 PM - 03:00 PM" className="bg-white text-slate-900">12:00 PM - 03:00 PM</option>
                <option value="03:00 PM - 06:00 PM" className="bg-white text-slate-900">03:00 PM - 06:00 PM</option>
                {newTime && !["09:00 AM - 12:00 PM", "12:00 PM - 03:00 PM", "03:00 PM - 06:00 PM"].includes(newTime) && (
                  <option value={newTime} className="bg-white text-slate-900">{newTime}</option>
                )}
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Rescheduling Reason *</label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white text-slate-900 p-2.5 text-xs font-semibold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none shadow-2xs cursor-pointer"
            >
              <option value="Student requested callback later" className="bg-white text-slate-900">Student requested callback later</option>
              <option value="Semester exams ongoing" className="bg-white text-slate-900">Semester exams ongoing</option>
              <option value="Parent campus visit scheduled" className="bg-white text-slate-900">Parent campus visit scheduled</option>
              <option value="Counselor unavailable" className="bg-white text-slate-900">Counselor unavailable</option>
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
              className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2 text-xs font-bold text-white shadow-md shadow-indigo-600/20 hover:bg-indigo-700 transition-all"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Confirm Reschedule</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
