"use client";

import React, { useState } from "react";
import { X, AlertTriangle, XCircle, Check } from "lucide-react";
import { StudentDocumentRecord } from "../types/document.types";

interface RejectDocumentModalProps {
  document: StudentDocumentRecord | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (doc: StudentDocumentRecord, reason: string) => void;
}

const COMMON_REASONS = [
  "Blurry or illegible scan/photo",
  "Candidate name mismatch with record",
  "Missing official seal or authorized signature",
  "Incorrect document uploaded under this category",
  "Expired or invalid document date",
  "Incomplete document pages / partial scan",
];

export function RejectDocumentModal({
  document,
  isOpen,
  onClose,
  onConfirm,
}: RejectDocumentModalProps) {
  const [reason, setReason] = useState("");
  const [selectedPreset, setSelectedPreset] = useState("");

  if (!isOpen || !document) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalReason = reason.trim() || selectedPreset || "Document unreadable or invalid";
    onConfirm(document, finalReason);
    setReason("");
    setSelectedPreset("");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-100 animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-rose-100 bg-rose-50/60">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-rose-100 text-rose-600">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800">Reject Document</h3>
              <p className="text-[11px] text-slate-500">
                {document.documentName} • {document.studentName}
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

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">
              Select Common Reason
            </label>
            <div className="space-y-1.5">
              {COMMON_REASONS.map((r) => {
                const isSelected = selectedPreset === r;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => {
                      if (isSelected) {
                        setSelectedPreset("");
                        setReason("");
                      } else {
                        setSelectedPreset(r);
                        setReason(r);
                      }
                    }}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium transition-all flex items-center justify-between border cursor-pointer ${
                      isSelected
                        ? "bg-rose-50 border-rose-300 text-rose-800 shadow-xs"
                        : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    <span>{r}</span>
                    {isSelected && <Check className="w-3.5 h-3.5 text-rose-600 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Custom Rejection Note / Remarks *
            </label>
            <textarea
              rows={3}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Explain clearly why this document is rejected so the student or counselor can re-upload..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-800 placeholder-slate-400 focus:bg-white focus:border-rose-400 focus:ring-2 focus:ring-rose-400/20 focus:outline-none transition-all"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!reason.trim()}
              className="flex items-center gap-1.5 px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-rose-600/20 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <XCircle className="w-4 h-4" />
              <span>Confirm Rejection</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

