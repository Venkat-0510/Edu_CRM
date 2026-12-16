"use client";

import React from "react";
import { CheckCircle2, AlertTriangle, PlusCircle, LayoutDashboard, Copy } from "lucide-react";
import { LeadSubmissionResponse } from "@/types/lead-entry";

interface LeadSuccessScreenProps {
  result: LeadSubmissionResponse;
  onAddAnother: () => void;
  onBackToDashboard: () => void;
}

export function LeadSuccessScreen({ result, onAddAnother, onBackToDashboard }: LeadSuccessScreenProps) {
  const isDuplicate = result.data.status === "DUPLICATE";
  const leadNum = result.data.leadNumber || result.data.primaryLeadNumber || "LEAD-1001";

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/20 to-indigo-50/10 text-slate-800 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border border-slate-200/80 rounded-3xl p-8 text-center shadow-xl shadow-slate-200/50 backdrop-blur-md space-y-6">
        
        {isDuplicate ? (
          <>
            {/* DUPLICATE ICON */}
            <div className="inline-flex h-20 w-20 items-center justify-center rounded-3xl bg-amber-50 text-amber-600 border border-amber-200 shadow-sm">
              <AlertTriangle className="h-10 w-10" />
            </div>

            <div>
              <span className="text-xs font-extrabold uppercase tracking-widest text-amber-700 bg-amber-50 px-3.5 py-1 rounded-full border border-amber-200">
                ⚠ Duplicate Lead
              </span>
              <h2 className="text-xl font-bold text-slate-900 tracking-tight mt-3">
                This mobile number already exists in the CRM.
              </h2>
            </div>

            <div className="bg-amber-50/40 border border-amber-200/80 rounded-2xl p-4 text-xs space-y-2">
              <div className="flex items-center justify-between text-slate-600">
                <span className="font-medium">Primary Lead Reference:</span>
                <span className="font-mono font-bold text-indigo-600 text-sm">{leadNum}</span>
              </div>
              <p className="text-[11px] text-slate-500 text-left pt-2 border-t border-amber-200/60 leading-relaxed">
                The submission has been recorded as a duplicate occurrence in the central CRM database.
              </p>
            </div>
          </>
        ) : (
          <>
            {/* PRIMARY SUCCESS ICON */}
            <div className="inline-flex h-20 w-20 items-center justify-center rounded-3xl bg-emerald-50 text-emerald-600 border border-emerald-200 shadow-sm">
              <CheckCircle2 className="h-10 w-10" />
            </div>

            <div>
              <span className="text-xs font-extrabold uppercase tracking-widest text-emerald-700 bg-emerald-50 px-3.5 py-1 rounded-full border border-emerald-200">
                ✓ Lead Submitted Successfully
              </span>
              <h2 className="text-xl font-bold text-slate-900 tracking-tight mt-3">
                Thank you for submitting the student enquiry.
              </h2>
            </div>

            <div className="bg-indigo-50/60 border border-blue-100 rounded-2xl p-4 text-xs space-y-1">
              <div className="text-slate-500 font-medium">Assigned System Lead Number:</div>
              <div className="font-mono text-2xl font-black text-indigo-600 tracking-wider">
                {leadNum}
              </div>
            </div>
          </>
        )}

        {/* ACTION BUTTONS */}
        <div className="grid grid-cols-2 gap-3 pt-2">
          <button
            type="button"
            onClick={onAddAnother}
            className="py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-indigo-600/20"
          >
            <PlusCircle className="h-4 w-4" /> Add Another Lead
          </button>

          <button
            type="button"
            onClick={onBackToDashboard}
            className="py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer border border-slate-200"
          >
            <LayoutDashboard className="h-4 w-4" /> Dashboard
          </button>
        </div>

      </div>
    </div>
  );
}
