"use client";

import React, { useState } from "react";
import { X, User, Phone, Mail, BookOpen, GraduationCap, Calendar, MapPin, UserCheck, Flame, Tag, Clock, MessageSquare, Send, CheckCircle, ShieldCheck, AlertTriangle, Copy } from "lucide-react";
import { LeadRecord } from "@/mock/lead-mock";
import { toast } from "sonner";

interface LeadDetailsModalProps {
  lead: LeadRecord | null;
  duplicateStatus?: {
    isDuplicate?: boolean;
    isPrimary?: boolean;
    isSecondary?: boolean;
    reason?: string;
    primaryLeadId?: string;
    groupTotal?: number;
  };
  isOpen: boolean;
  onClose: () => void;
  onEdit: (lead: LeadRecord) => void;
}

export function LeadDetailsModal({ lead, duplicateStatus, isOpen, onClose, onEdit }: LeadDetailsModalProps) {
  const [newNote, setNewNote] = useState("");
  const [notesList, setNotesList] = useState<string[]>([
    "Initial call completed. Requested course brochure.",
    "Parent follow-up scheduled for upcoming weekend."
  ]);

  if (!isOpen || !lead) return null;

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNote.trim()) return;
    setNotesList([newNote.trim(), ...notesList]);
    setNewNote("");
    toast.success("Note added to lead timeline!");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-100 w-full max-w-3xl overflow-hidden my-8 transform transition-all animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-purple-600/20 text-purple-400 flex items-center justify-center border border-purple-500/30 font-bold text-sm">
              {lead.studentName.charAt(0)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold tracking-tight">{lead.studentName}</h3>
                <span className="text-[11px] font-mono text-purple-300 bg-purple-950/60 px-2 py-0.5 rounded border border-purple-500/30">
                  {lead.leadId}
                </span>
                {duplicateStatus?.isPrimary && (
                  <span className="text-[10px] font-extrabold text-blue-200 bg-blue-900/80 px-2 py-0.5 rounded border border-blue-500/40 flex items-center gap-1">
                    <ShieldCheck className="h-3 w-3 text-blue-400" />
                    Primary Lead (1st)
                  </span>
                )}
                {duplicateStatus?.isSecondary && (
                  <span className="text-[10px] font-extrabold text-amber-200 bg-amber-950/90 px-2 py-0.5 rounded border border-amber-500/40 flex items-center gap-1">
                    <Copy className="h-3 w-3 text-amber-400" />
                    Secondary Lead
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 font-normal">
                {lead.interestedCourse && lead.interestedCourse !== "-" ? `${lead.interestedCourse}${lead.specialization ? ` (${lead.specialization})` : ""} • ` : ""}{lead.branch}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white hover:bg-slate-800 p-1.5 rounded-lg transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Duplicate Classification Alert Banner */}
        {duplicateStatus?.isPrimary && (
          <div className="mx-6 mt-4 p-3 bg-blue-50 border border-blue-200 rounded-xl flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-blue-900">
              <ShieldCheck className="h-4 w-4 text-blue-600 flex-shrink-0" />
              <span>PRIMARY LEAD — 1st entry created in system ({duplicateStatus.groupTotal} matching records found)</span>
            </div>
            <span className="text-[10px] bg-indigo-600 text-white font-extrabold px-2 py-0.5 rounded-md">Original</span>
          </div>
        )}
        {duplicateStatus?.isSecondary && (
          <div className="mx-6 mt-4 p-3 bg-amber-50 border border-amber-300 rounded-xl flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
              <AlertTriangle className="h-4 w-4 text-amber-600 flex-shrink-0" />
              <span>SECONDARY LEAD — Duplicate copy of Primary Lead <strong className="underline text-indigo-700">{duplicateStatus.primaryLeadId}</strong></span>
            </div>
            <span className="text-[10px] bg-amber-600 text-white font-extrabold px-2 py-0.5 rounded-md">Duplicate</span>
          </div>
        )}

        {/* Content grid */}
        <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Main Info */}
          <div className="md:col-span-2 space-y-5">
            {/* Quick Details Cards */}
            <div className="grid grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-100">
              <div className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-indigo-600 flex-shrink-0" />
                <div>
                  <div className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">Mobile</div>
                  <div className="text-xs font-semibold text-slate-800">{lead.mobile}</div>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-indigo-600 flex-shrink-0" />
                <div>
                  <div className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">Email</div>
                  <div className="text-xs font-semibold text-slate-800 truncate max-w-[150px]">{lead.email}</div>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <BookOpen className="h-4 w-4 text-indigo-600 flex-shrink-0" />
                <div>
                  <div className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">Course</div>
                  <div className="text-xs font-semibold text-slate-800">{lead.interestedCourse || "-"}</div>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <GraduationCap className="h-4 w-4 text-indigo-600 flex-shrink-0" />
                <div>
                  <div className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">Specialization</div>
                  <div className="text-xs font-semibold text-slate-800">{lead.specialization || "-"}</div>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <Tag className="h-4 w-4 text-indigo-600 flex-shrink-0" />
                <div>
                  <div className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">Source</div>
                  <div className="text-xs font-semibold text-slate-800">{lead.leadSource || "-"}</div>
                </div>
              </div>
            </div>

            {/* Status & Priority Row */}
            <div className="flex items-center gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
              <div>
                <span className="text-[11px] text-slate-400 block mb-1">Current Status:</span>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-600 border border-indigo-200">
                  {lead.status}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-slate-400 block mb-1">Priority:</span>
                <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                  lead.priority === "High" ? "bg-rose-50 text-rose-600 border border-rose-200" :
                  lead.priority === "Medium" ? "bg-amber-50 text-amber-600 border border-amber-200" :
                  "bg-slate-100 text-slate-600 border border-slate-200"
                }`}>
                  {lead.priority} Priority
                </span>
              </div>
              <div>
                <span className="text-[11px] text-slate-400 block mb-1">Assigned Telecaller:</span>
                <span className={`text-xs ${lead.telecaller && lead.telecaller !== "Unassigned" ? "font-semibold text-blue-700" : "font-normal text-slate-500"}`}>
                  {lead.telecaller && lead.telecaller !== "Unassigned" ? lead.telecaller : "Unassigned"}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-slate-400 block mb-1">Assigned Counselor:</span>
                <span className={`text-xs ${lead.counselor && lead.counselor !== "Unassigned" ? "font-semibold text-purple-700" : "font-normal text-slate-500"}`}>
                  {lead.counselor && lead.counselor !== "Unassigned" ? lead.counselor : "Unassigned"}
                </span>
              </div>
            </div>

            {/* Lead Activity & Remarks Timeline */}
            <div>
              <h4 className="text-xs font-bold text-slate-800 mb-3 flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-indigo-600" /> Counselor Notes & Timeline
              </h4>
              <form onSubmit={handleAddNote} className="flex gap-2 mb-4">
                <input
                  type="text"
                  placeholder="Log a call remark or action item..."
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold flex items-center gap-1 hover:bg-indigo-700 transition"
                >
                  <Send className="h-3.5 w-3.5" /> Log Note
                </button>
              </form>

              <div className="space-y-2.5 max-h-48 overflow-y-auto pr-1">
                {lead.notes && (
                  <div className="p-3 bg-purple-50/50 rounded-xl border border-purple-100 text-xs text-purple-900 flex items-start gap-2">
                    <CheckCircle className="h-4 w-4 text-purple-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-purple-950">Initial Counselor Note:</span> {lead.notes}
                    </div>
                  </div>
                )}
                {notesList.map((note, index) => (
                  <div key={index} className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs text-slate-700 flex items-start gap-2">
                    <Clock className="h-4 w-4 text-slate-400 flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <div className="text-slate-800">{note}</div>
                      <div className="text-[10px] text-slate-400 mt-1">Logged by {lead.assignedTo} • Today</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Sidebar Info */}
          <div className="space-y-4 border-t md:border-t-0 md:border-l border-slate-100 pt-4 md:pt-0 md:pl-5">
            <h4 className="text-xs font-bold text-slate-800 mb-2">Lead Information</h4>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-slate-400 block text-[11px]">Follow-up Date</span>
                <span className="font-semibold text-slate-800 flex items-center gap-1.5 mt-0.5">
                  <Calendar className="h-3.5 w-3.5 text-indigo-500" /> {lead.followUpDate}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Created Date</span>
                <span className="font-medium text-slate-700">{lead.createdDate}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Campus Branch</span>
                <span className="font-medium text-slate-700 flex items-center gap-1 mt-0.5">
                  <MapPin className="h-3.5 w-3.5 text-slate-400" /> {lead.branch}
                </span>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 space-y-2">
              <button
                onClick={() => {
                  onClose();
                  onEdit(lead);
                }}
                className="w-full py-2 bg-indigo-50 text-indigo-600 hover:bg-indigo-100 rounded-xl text-xs font-semibold transition"
              >
                Edit Lead Information
              </button>
              <button
                onClick={() => {
                  toast.success(`Dialing ${lead.studentName} (${lead.mobile})...`);
                }}
                className="w-full py-2 bg-slate-900 text-white hover:bg-slate-800 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition"
              >
                <Phone className="h-3.5 w-3.5 text-emerald-400" /> Quick Call Student
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
