"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { X, Calendar, CheckCircle2, Search, AlertCircle } from "lucide-react";
import {
  createFollowupApi,
  EligibleLeadOption,
  fetchEligibleLeadsForSchedulingApi,
  PersistedFollowupRecord,
} from "@/lib/crm-workflow-api";
import { toast } from "sonner";

export interface ScheduleFollowupLeadOption {
  id: string;
  leadId?: string;
  studentName: string;
  mobile?: string;
  course?: string;
  interestedCourse?: string;
  status?: string;
}

interface ScheduleFollowupModalProps {
  lead?: ScheduleFollowupLeadOption | null;
  fallbackLeadOptions?: ScheduleFollowupLeadOption[];
  onClose: () => void;
  onSuccess: (created: PersistedFollowupRecord) => void;
}

export function ScheduleFollowupModal({
  lead,
  fallbackLeadOptions = [],
  onClose,
  onSuccess,
}: ScheduleFollowupModalProps) {
  const [leadOptions, setLeadOptions] = useState<ScheduleFollowupLeadOption[]>(() =>
    lead ? [lead] : fallbackLeadOptions,
  );
  const [loadingLeads, setLoadingLeads] = useState<boolean>(!lead);
  const [leadSearch, setLeadSearch] = useState<string>("");
  const [selectedLeadId, setSelectedLeadId] = useState<string>(lead?.id || lead?.leadId || "");

  const [title, setTitle] = useState<string>("Follow-up Call");
  const [followupType, setFollowupType] = useState<string>("Phone Call");
  const [priority, setPriority] = useState<string>("Medium");
  const [scheduledDate, setScheduledDate] = useState<string>(() =>
    new Date(Date.now() + 86400000).toISOString().split("T")[0],
  );
  const [scheduledTime, setScheduledTime] = useState<string>("09:00 AM - 12:00 PM");
  const [notes, setNotes] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fallbackOptionsRef = useRef<ScheduleFollowupLeadOption[]>(fallbackLeadOptions);
  fallbackOptionsRef.current = fallbackLeadOptions;

  useEffect(() => {
    if (lead) {
      setSelectedLeadId(lead.id || lead.leadId || "");
      setLeadOptions([lead]);
      setLoadingLeads(false);
      return;
    }

    let active = true;
    const loadLeads = async () => {
      setLoadingLeads(true);
      try {
        const mapped = await fetchEligibleLeadsForSchedulingApi();
        if (!active) return;
        const fallback = fallbackOptionsRef.current;
        if (mapped.length > 0) {
          setLeadOptions(mapped);
          setSelectedLeadId((prev) => prev || mapped[0].id);
        } else if (fallback.length > 0) {
          setLeadOptions(fallback);
          setSelectedLeadId((prev) => prev || fallback[0].id);
        } else {
          setLeadOptions([]);
        }
      } finally {
        if (active) setLoadingLeads(false);
      }
    };

    void loadLeads();
    return () => {
      active = false;
    };
  }, [lead]);

  const filteredLeadOptions = useMemo(() => {
    const q = leadSearch.toLowerCase().trim();
    if (!q) return leadOptions;
    return leadOptions.filter(
      (l) =>
        l.studentName.toLowerCase().includes(q) ||
        (l.leadId || "").toLowerCase().includes(q) ||
        (l.mobile || "").includes(q),
    );
  }, [leadOptions, leadSearch]);

  useEffect(() => {
    if (!lead && filteredLeadOptions.length > 0) {
      const stillPresent = filteredLeadOptions.some((l) => l.id === selectedLeadId);
      if (!stillPresent) {
        setSelectedLeadId(filteredLeadOptions[0].id);
      }
    }
  }, [lead, filteredLeadOptions, selectedLeadId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const targetLeadId = lead?.id || lead?.leadId || selectedLeadId;
    if (!targetLeadId) {
      const msg = "Please select a lead for this follow-up";
      setErrorMsg(msg);
      toast.error(msg);
      return;
    }
    if (!scheduledDate) {
      const msg = "Please select a follow-up date";
      setErrorMsg(msg);
      toast.error(msg);
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await createFollowupApi({
        leadId: targetLeadId,
        title: title.trim() || "Follow-up Call",
        followupType,
        priority,
        scheduledDate,
        scheduledTime,
        notes: notes.trim() || undefined,
      });

      if (!created) {
        const msg = "Could not schedule follow-up. Please verify lead access and try again.";
        setErrorMsg(msg);
        toast.error(msg);
        return;
      }

      onSuccess(created);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("followups_updated"));
        window.dispatchEvent(new Event("leads_updated"));
      }
      toast.success(`Follow-up ${created.followupId} scheduled for ${scheduledDate}!`);
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to schedule follow-up";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 border border-blue-100">
              <Calendar className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-800">Schedule Follow-up</h3>
              <p className="text-xs text-slate-500 font-medium">
                {lead
                  ? `${lead.studentName}${lead.leadId ? ` (${lead.leadId})` : ""}`
                  : "Create a persistent follow-up task for an assigned lead"}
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

          {!lead && (
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 block">Select Lead *</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={leadSearch}
                  onChange={(e) => setLeadSearch(e.target.value)}
                  placeholder="Filter by student name, lead ID, or mobile..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-800 focus:bg-white focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <select
                required
                disabled={loadingLeads}
                value={selectedLeadId}
                onChange={(e) => setSelectedLeadId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white text-slate-900 p-2.5 text-xs font-semibold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              >
                {loadingLeads ? (
                  <option value="">Loading assigned leads...</option>
                ) : filteredLeadOptions.length === 0 ? (
                  <option value="">No eligible leads found</option>
                ) : (
                  filteredLeadOptions.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.studentName}
                      {item.leadId ? ` (${item.leadId})` : ""}
                      {item.mobile ? ` • ${item.mobile}` : ""}
                    </option>
                  ))
                )}
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Follow-up Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Fee structure callback"
                className="w-full rounded-xl border border-slate-300 bg-white text-slate-900 p-2.5 text-xs font-semibold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Follow-up Type *</label>
              <select
                value={followupType}
                onChange={(e) => setFollowupType(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white text-slate-900 p-2.5 text-xs font-semibold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none cursor-pointer"
              >
                <option value="Phone Call">Phone Call</option>
                <option value="WhatsApp Follow-up">WhatsApp Follow-up</option>
                <option value="Email Follow-up">Email Follow-up</option>
                <option value="Meeting">Meeting</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Date *</label>
              <input
                type="date"
                required
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white text-slate-900 p-2.5 text-xs font-bold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none cursor-pointer"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Time Slot *</label>
              <select
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white text-slate-900 p-2.5 text-xs font-semibold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none cursor-pointer"
              >
                <option value="09:00 AM - 12:00 PM">09:00 AM - 12:00 PM</option>
                <option value="12:00 PM - 03:00 PM">12:00 PM - 03:00 PM</option>
                <option value="03:00 PM - 06:00 PM">03:00 PM - 06:00 PM</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white text-slate-900 p-2.5 text-xs font-semibold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none cursor-pointer"
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Notes / Agenda</label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Enter call instructions, student questions, or next follow-up context..."
              className="w-full rounded-xl border border-slate-300 bg-white text-slate-900 p-2.5 text-xs font-medium focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || loadingLeads || (!lead && !selectedLeadId)}
              className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2 text-xs font-bold text-white shadow-md shadow-indigo-600/20 hover:bg-indigo-700 transition-all cursor-pointer disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>{isSubmitting ? "Scheduling..." : "Save Follow-up"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

