"use client";

import React, { useState, useEffect } from "react";
import { X, RefreshCw, CheckCircle2, MessageSquare, Tag } from "lucide-react";
import { LeadRecord } from "@/mock/lead-mock";
import { toast } from "sonner";
import { trackSystemActivity } from "@/lib/activity-tracker";

interface ChangeStatusModalProps {
  lead: LeadRecord | null;
  isOpen: boolean;
  onClose: () => void;
  onStatusChange: (leadId: string, newStatus: LeadRecord["status"], remark: string) => void;
}

const ALL_STATUSES: LeadRecord["status"][] = [
  "Open",
  "Today",
  "Follow-up",
  "Hot / Interested",
  "Closed / Lost",
  "Completed"
];

export function ChangeStatusModal({ lead, isOpen, onClose, onStatusChange }: ChangeStatusModalProps) {
  const [selectedStatus, setSelectedStatus] = useState<LeadRecord["status"]>("Open");
  const [remark, setRemark] = useState<string>("");

  useEffect(() => {
    if (lead) {
      setSelectedStatus(lead.status);
      setRemark("");
    }
  }, [lead, isOpen]);

  if (!isOpen || !lead) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onStatusChange(lead.id, selectedStatus, remark);

    trackSystemActivity({
      action: "STATUS_CHANGE",
      entity: "Lead",
      description: `Updated status for ${lead.studentName} (${lead.leadId || lead.id}) from '${lead.status}' to '${selectedStatus}'`,
      details: remark ? `Remark: ${remark}` : undefined,
      branchName: lead.branch || "V-TECH SOLUTIONS",
    });

    toast.success(`Status for ${lead.studentName} updated to "${selectedStatus}"`);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-100 w-full max-w-md overflow-hidden transform transition-all animate-in fade-in zoom-in-95 duration-200">
        
        {/* HEADER */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center border border-indigo-500/30">
              <RefreshCw className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold tracking-tight">Change Lead Status</h3>
              <p className="text-xs text-slate-400 font-normal">
                {lead.studentName} ({lead.leadId})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white hover:bg-slate-800 p-1.5 rounded-lg transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* FORM */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              Select New Lead Status
            </label>
            <div className="grid grid-cols-2 gap-2">
              {ALL_STATUSES.map((status) => {
                const isSelected = selectedStatus === status;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setSelectedStatus(status)}
                    className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all text-left flex items-center justify-between cursor-pointer ${
                      isSelected
                        ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    <span>{status}</span>
                    {isSelected && <CheckCircle2 className="h-3.5 w-3.5" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
              <MessageSquare className="h-3.5 w-3.5 text-slate-400" /> Status Update Remark (Optional)
            </label>
            <textarea
              rows={3}
              placeholder="e.g. Student requested callback after 2 PM..."
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white p-3 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-2xs"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition cursor-pointer"
            >
              Update Status
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}
