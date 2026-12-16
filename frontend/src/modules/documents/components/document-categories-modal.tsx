"use client";

import React from "react";
import { X, Layers, FileCheck, CheckCircle2 } from "lucide-react";

interface DocumentCategoriesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const CATEGORIES = [
  {
    name: "Academic Credentials",
    description: "Prior educational marksheets and certificates for eligibility verification.",
    items: [
      { name: "10th Standard Marks Card", required: true, format: "PDF / Image" },
      { name: "12th / PUC Marks Card", required: true, format: "PDF / Image" },
      { name: "Undergraduate Degree Marksheets (if applicable)", required: false, format: "PDF" },
      { name: "Entrance Exam Score Card", required: false, format: "PDF / Image" },
    ],
  },
  {
    name: "Identity & Residency Proof",
    description: "Official government-issued identification and address proof documents.",
    items: [
      { name: "Aadhaar Card Copy", required: true, format: "PDF / Image" },
      { name: "Passport Size Photograph", required: true, format: "JPG / PNG" },
      { name: "PAN Card / Voter ID (if applicable)", required: false, format: "PDF / Image" },
    ],
  },
  {
    name: "Institutional Certificates",
    description: "Formal transfer and conduct documents issued by previous institution.",
    items: [
      { name: "Transfer Certificate (TC)", required: true, format: "PDF / Image" },
      { name: "Migration Certificate", required: false, format: "PDF / Image" },
      { name: "Conduct / Character Certificate", required: false, format: "PDF / Image" },
    ],
  },
  {
    name: "Reservation & Financial Documentation",
    description: "Category and fee concession verification certificates.",
    items: [
      { name: "Caste / Category Certificate (SC/ST/OBC)", required: false, format: "PDF / Image" },
      { name: "Income Certificate (EWS/Concession)", required: false, format: "PDF / Image" },
      { name: "Fee Payment Receipt / Counterfoil", required: false, format: "PDF / Image" },
    ],
  },
];

export function DocumentCategoriesModal({ isOpen, onClose }: DocumentCategoriesModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-100 animate-in zoom-in-95 duration-150 flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/80">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-50 text-blue-600 border border-blue-100">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800">Document Categories & Compliance</h3>
              <p className="text-[11px] text-slate-500">
                Official institutional checklist for admissions and student compliance
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Categories List */}
        <div className="p-6 overflow-y-auto space-y-5">
          {CATEGORIES.map((cat) => (
            <div key={cat.name} className="p-4 rounded-2xl bg-slate-50/70 border border-slate-200/80 space-y-2.5">
              <div>
                <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <FileCheck className="w-4 h-4 text-blue-600" />
                  <span>{cat.name}</span>
                </h4>
                <p className="text-[11px] text-slate-500 mt-0.5">{cat.description}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                {cat.items.map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-slate-200/60 text-xs"
                  >
                    <div className="min-w-0 pr-2">
                      <p className="font-semibold text-slate-800 truncate">{item.name}</p>
                      <span className="text-[10px] text-slate-400 font-mono">{item.format}</span>
                    </div>
                    {item.required ? (
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-rose-50 text-rose-600 border border-rose-200 shrink-0">
                        Mandatory
                      </span>
                    ) : (
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-slate-100 text-slate-500 shrink-0">
                        Optional
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-100 bg-slate-50 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

