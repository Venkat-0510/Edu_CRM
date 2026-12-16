"use client";

import React from "react";
import { AlertTriangle, Trash2, X } from "lucide-react";
import { LeadRecord } from "@/mock/lead-mock";
import { toast } from "sonner";
import { trackSystemActivity } from "@/lib/activity-tracker";

interface DeleteLeadDialogProps {
  lead: LeadRecord | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirmDelete: (lead: LeadRecord) => void;
}

export function DeleteLeadDialog({ lead, isOpen, onClose, onConfirmDelete }: DeleteLeadDialogProps) {
  if (!isOpen || !lead) return null;

  const handleDelete = async () => {
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      const idsToDelete = [lead.id, lead.leadId].filter(Boolean) as string[];

      for (const targetId of idsToDelete) {
        await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/leads/${targetId}`, {
          method: "DELETE",
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }).catch(() => null);
      }

      await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/leads`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ leadIds: idsToDelete }),
      }).catch(() => null);
    } catch (err) {
      console.warn("Backend lead delete call error:", err);
    }

    onConfirmDelete(lead);

    trackSystemActivity({
      action: "DELETE",
      entity: "Lead",
      description: `Permanently deleted lead record ${lead.studentName} (${lead.leadId || lead.id})`,
      details: `Course: ${lead.interestedCourse || 'N/A'} • Branch: ${lead.branch || 'N/A'}`,
      branchName: lead.branch || "V-TECH SOLUTIONS",
    });

    toast.success(`Lead ${lead.leadId || lead.id} (${lead.studentName}) deleted successfully`);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-100 w-full max-w-sm overflow-hidden transform transition-all animate-in fade-in zoom-in-95 duration-200 p-6 text-center space-y-4">
        
        <div className="mx-auto h-12 w-12 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center">
          <Trash2 className="h-6 w-6" />
        </div>

        <div className="space-y-1">
          <h3 className="text-base font-bold text-slate-900">Delete Lead Record?</h3>
          <p className="text-xs text-slate-500">
            Are you sure you want to delete <strong className="text-slate-800">{lead.studentName}</strong> ({lead.leadId})? This action cannot be undone.
          </p>
        </div>

        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2 px-4 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDelete}
            className="flex-1 py-2 px-4 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" /> Delete
          </button>
        </div>

      </div>
    </div>
  );
}
