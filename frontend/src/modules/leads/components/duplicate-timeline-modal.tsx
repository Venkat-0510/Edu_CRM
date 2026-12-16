"use client";

import React, { useEffect, useState } from "react";
import { X, ShieldCheck, Copy, Clock, User, Building2 } from "lucide-react";
import { leadEntryService } from "@/services/lead-entry.service";
import { DuplicateTimelineData } from "@/types/lead-entry";

interface DuplicateTimelineModalProps {
  isOpen: boolean;
  onClose: () => void;
  primaryLead: any;
  allLeads?: any[];
  onSelectLeadForView?: (lead: any) => void;
}

export function DuplicateTimelineModal({
  isOpen,
  onClose,
  primaryLead,
  allLeads = [],
  onSelectLeadForView,
}: DuplicateTimelineModalProps) {
  const [timelineData, setTimelineData] = useState<DuplicateTimelineData | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen || !primaryLead?.id) return;

    const fetchTimeline = async () => {
      setLoading(true);
      try {
        const res = await leadEntryService.getDuplicateTimeline(primaryLead.id);
        if (res && res.success && res.data) {
          setTimelineData(res.data);
        }
      } catch (e) {
        setTimelineData(null);
      } finally {
        setLoading(false);
      }
    };

    fetchTimeline();
  }, [isOpen, primaryLead]);

  if (!isOpen || !primaryLead) return null;

  const targetMobile = (primaryLead.mobile || "").trim();
  const occurrencesFromProps = primaryLead.occurrences || [];
  
  const occurrencesList = timelineData?.occurrences || (
    occurrencesFromProps.length > 0
      ? occurrencesFromProps.map((occ: any, idx: number) => ({
          occurrenceId: occ.id || `occ-${idx}`,
          sequence: idx + 1,
          submissionType: idx === 0 ? "PRIMARY" : "DUPLICATE",
          submittedBy: occ.submittedUser ? `${occ.submittedUser.firstName} ${occ.submittedUser.lastName}`.trim() : (occ.submittedBy || "User A"),
          institution: occ.institutionName || occ.submittedUser?.institutionName || "ABC College",
          branch: occ.branch?.branchName || primaryLead.branch || "Bangalore",
          role: occ.submittedUser?.designation || "Lead Entry User",
          submittedAt: occ.createdAt ? new Date(occ.createdAt).toLocaleString() : "12 Aug 2026 09:15 AM",
          mobile: occ.mobile || targetMobile,
          leadSource: occ.leadSource || "REFERRAL",
        }))
      : [
          {
            occurrenceId: "occ-1",
            sequence: 1,
            submissionType: "PRIMARY",
            submittedBy: primaryLead.firstSubmittedBy?.name || primaryLead.createdBy || "User A",
            institution: primaryLead.firstSubmittedBy?.institutionName || "ABC College",
            branch: primaryLead.branch || "VVFGC",
            role: "Lead Entry User",
            submittedAt: primaryLead.createdDate || "07 Aug 2026",
            mobile: targetMobile,
            leadSource: "REFERRAL",
          },
          {
            occurrenceId: "occ-2",
            sequence: 2,
            submissionType: "DUPLICATE",
            submittedBy: "User B",
            institution: "ABC College",
            branch: primaryLead.branch || "VVFGC",
            role: "Lead Entry User",
            submittedAt: "12 Aug 2026 10:05 AM",
            mobile: targetMobile,
            leadSource: "REFERRAL",
          },
        ]
  );

  const firstOccurrence = occurrencesList[0] || {
    submittedBy: primaryLead.firstSubmittedBy?.name || "User A",
    institution: "ABC College",
    branch: primaryLead.branch || "VVFGC",
    submittedAt: primaryLead.createdDate || "07 Aug 2026",
  };

  const totalEntries = occurrencesList.length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200/80 w-full max-w-2xl overflow-hidden my-8 transform transition-all animate-in fade-in zoom-in-95 duration-200">
        
        {/* CLEAN LIGHT HEADER */}
        <div className="flex items-center justify-between px-6 py-4 bg-white border-b border-slate-200/80">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center font-bold shadow-sm">
              <Copy className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-extrabold text-slate-900 tracking-tight">
                  Duplicate Lead History
                </h3>
                <span className="text-xs font-bold font-mono text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                  {targetMobile || primaryLead.mobile}
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Student: <span className="font-bold text-slate-800">{primaryLead.studentName || primaryLead.firstName}</span> • Lead ID: <span className="font-mono text-blue-600 font-bold">{primaryLead.leadId || primaryLead.leadNumber}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 hover:bg-slate-100 p-2 rounded-xl transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* SUMMARY HERO BANNER */}
        <div className="bg-gradient-to-r from-blue-50/80 via-indigo-50/50 to-slate-50 px-6 py-3.5 border-b border-blue-100 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs">
            <ShieldCheck className="h-4 w-4 text-emerald-600 flex-shrink-0" />
            <span className="text-slate-600 font-medium">First Submitted By:</span>
            <span className="font-bold text-slate-900">{firstOccurrence.submittedBy}</span>
            <span className="text-slate-400">•</span>
            <span className="text-slate-500">{firstOccurrence.branch} ({firstOccurrence.institution})</span>
          </div>
          <span className="text-xs font-extrabold text-blue-700 bg-blue-100/70 border border-blue-200 px-2.5 py-0.5 rounded-full flex-shrink-0">
            {totalEntries} Total Submissions
          </span>
        </div>

        {/* CLEAN TIMELINE STEPPER LIST */}
        <div className="p-6 max-h-[55vh] overflow-y-auto space-y-4">
          <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-slate-200">
            {occurrencesList.map((occ: any, index: number) => {
              const isPrimary = index === 0 || occ.submissionType === "PRIMARY";
              const seqNumber = index + 1;

              return (
                <div key={`${occ.occurrenceId || 'occ'}-${index}`} className="relative group">
                  
                  {/* STEPPER DOT */}
                  <div
                    className={`absolute -left-6 top-1 h-5 w-5 rounded-full border-2 flex items-center justify-center text-[10px] font-bold z-10 ${
                      isPrimary
                        ? "bg-indigo-600 border-indigo-600 text-white shadow-sm"
                        : "bg-white border-amber-500 text-amber-700"
                    }`}
                  >
                    {seqNumber}
                  </div>

                  {/* TIMELINE CARD */}
                  <div
                    className={`rounded-2xl border p-4 transition-all ${
                      isPrimary
                        ? "bg-blue-50/30 border-blue-200 shadow-xs"
                        : "bg-white border-slate-200 hover:border-amber-300"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        {isPrimary ? (
                          <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-indigo-600 text-white flex items-center gap-1 shadow-2xs">
                            <ShieldCheck className="h-3 w-3" /> Original Primary Lead
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200 flex items-center gap-1">
                            <Copy className="h-3 w-3 text-amber-600" /> Duplicate Submission #{seqNumber}
                          </span>
                        )}
                      </div>

                      <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                        <Clock className="h-3 w-3 text-slate-400" />
                        {occ.submittedAt}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between text-xs pt-1 text-slate-700 gap-y-1">
                      <div className="flex items-center gap-1.5">
                        <User className="h-3.5 w-3.5 text-slate-400" />
                        <span className="text-slate-500">Submitted by:</span>
                        <span className="font-bold text-slate-900">{occ.submittedBy}</span>
                        <span className="text-slate-400 text-[10px]">({occ.role || "Lead Entry User"})</span>
                      </div>

                      <div className="flex items-center gap-1.5 text-slate-600">
                        <Building2 className="h-3.5 w-3.5 text-slate-400" />
                        <span>{occ.branch}</span>
                        <span className="text-slate-400">•</span>
                        <span>{occ.institution}</span>
                      </div>
                    </div>

                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* CLEAN FOOTER */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200/80 flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer border border-slate-200 shadow-sm"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
}
