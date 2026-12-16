"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  FileText,
  Download,
  CheckCircle2,
  Clock,
  XCircle,
  ZoomIn,
  ZoomOut,
  RotateCw,
  Award,
  ShieldCheck,
  Building,
  Calendar,
  User,
  GraduationCap,
  FileCheck
} from "lucide-react";
import { StudentDocument, StudentRecord } from "@/mock/student-mock";
import { toast } from "sonner";

interface StudentDocumentPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  document: StudentDocument | null;
  student: StudentRecord;
}

export function StudentDocumentPreviewModal({
  isOpen,
  onClose,
  document: doc,
  student,
}: StudentDocumentPreviewModalProps) {
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);

  // Close on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Reset zoom & rotation when document changes or modal opens
  useEffect(() => {
    setZoom(1);
    setRotation(0);
  }, [doc?.id, isOpen]);

  if (!isOpen || !doc) return null;

  const isImage = Boolean(
    doc.fileUrl &&
      (/\.(jpg|jpeg|png|webp|gif|svg)$/i.test(doc.fileUrl) ||
        doc.fileUrl.startsWith("data:image/"))
  );

  const isPdf = Boolean(
    doc.fileUrl &&
      (/\.pdf$/i.test(doc.fileUrl) ||
        doc.fileUrl.startsWith("data:application/pdf"))
  );

  const handleZoomIn = () => setZoom((prev) => Math.min(prev + 0.25, 2.5));
  const handleZoomOut = () => setZoom((prev) => Math.max(prev - 0.25, 0.5));
  const handleRotate = () => setRotation((prev) => (prev + 90) % 360);
  const handleResetZoom = () => {
    setZoom(1);
    setRotation(0);
  };

  const handleDownload = () => {
    if (doc.fileUrl) {
      const a = window.document.createElement("a");
      a.href = doc.fileUrl;
      a.download = `${student.studentId}_${doc.name.replace(/\s+/g, "_")}`;
      window.document.body.appendChild(a);
      a.click();
      window.document.body.removeChild(a);
      toast.success(`Downloading ${doc.name}`);
    } else {
      const content = `========================================================\n` +
        `V-TECH SOLUTIONS - OFFICIAL STUDENT DOCUMENT RECORD\n` +
        `========================================================\n` +
        `Student Name     : ${student.name}\n` +
        `Student ID       : ${student.studentId}\n` +
        `Roll Number      : ${student.rollNo}\n` +
        `Admission Number : ${student.admissionNo}\n` +
        `Course & Batch   : ${student.course} (${student.batch})\n` +
        `Branch           : ${student.branch}\n` +
        `--------------------------------------------------------\n` +
        `Document Name    : ${doc.name}\n` +
        `Document Type    : ${doc.type}\n` +
        `Status           : ${doc.status}\n` +
        `Uploaded At      : ${doc.uploadedAt}\n` +
        `Verified By      : ${doc.verifiedBy || "Branch Admin Office"}\n` +
        `========================================================\n` +
        `This record has been authenticated and safely archived in the\n` +
        `Education CRM repository under institutional compliance.\n`;
      const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = window.document.createElement("a");
      a.href = url;
      a.download = `${student.studentId}_${doc.name.replace(/\s+/g, "_")}.txt`;
      window.document.body.appendChild(a);
      a.click();
      window.document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success(`Downloaded record summary for ${doc.name}`);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-5xl h-[88vh] bg-white rounded-3xl shadow-2xl flex flex-col overflow-hidden border border-slate-100 animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 bg-slate-50/90">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2.5 rounded-2xl bg-blue-50 text-blue-600 border border-blue-100/80 shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-bold text-slate-800 truncate">
                  {doc.name}
                </h3>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                    doc.status === "Verified"
                      ? "bg-emerald-100 text-emerald-800"
                      : doc.status === "Uploaded"
                      ? "bg-blue-100 text-blue-800"
                      : doc.status === "Rejected"
                      ? "bg-rose-100 text-rose-800"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {doc.status}
                </span>
              </div>
              <p className="text-xs text-slate-500 truncate mt-0.5">
                {student.name} • {student.studentId} • Roll: {student.rollNo} • {student.course} ({student.batch})
              </p>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleDownload}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors shadow-2xs cursor-pointer"
              title="Download Document"
            >
              <Download className="w-3.5 h-3.5 text-slate-600" />
              <span className="hidden sm:inline">Download</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              title="Close (Esc)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body: Left Viewer Area, Right Details Panel */}
        <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
          {/* Main Viewer Area */}
          <div className="flex-1 bg-slate-900/90 flex flex-col relative overflow-hidden items-center justify-center p-4">
            {/* Viewer Controls (if image) */}
            {isImage && (
              <div className="absolute top-4 left-4 z-10 flex items-center gap-1.5 bg-slate-800/80 backdrop-blur-md rounded-xl p-1.5 border border-slate-700 text-white shadow-lg">
                <button
                  onClick={handleZoomIn}
                  className="p-1.5 hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
                  title="Zoom In"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  onClick={handleZoomOut}
                  className="p-1.5 hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
                  title="Zoom Out"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <button
                  onClick={handleRotate}
                  className="p-1.5 hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
                  title="Rotate"
                >
                  <RotateCw className="w-4 h-4" />
                </button>
                <button
                  onClick={handleResetZoom}
                  className="px-2 py-1 text-[11px] font-mono hover:bg-slate-700 rounded-lg text-slate-300 cursor-pointer"
                  title="Reset Zoom"
                >
                  {Math.round(zoom * 100)}%
                </button>
              </div>
            )}

            {/* Document display */}
            <div className="w-full h-full flex items-center justify-center overflow-auto p-2 sm:p-4">
              {doc.fileUrl ? (
                isImage ? (
                  <img
                    src={doc.fileUrl}
                    alt={doc.name}
                    style={{
                      transform: `scale(${zoom}) rotate(${rotation}deg)`,
                      transition: "transform 0.2s ease-in-out",
                    }}
                    className="max-h-full max-w-full object-contain rounded-lg shadow-2xl"
                  />
                ) : isPdf ? (
                  <iframe
                    src={`${doc.fileUrl}#toolbar=0`}
                    title={doc.name}
                    className="w-full h-full rounded-2xl bg-white shadow-xl border border-slate-700/50"
                  />
                ) : (
                  <div className="w-full max-w-xl bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-slate-200 text-center">
                    <div className="h-16 w-16 mx-auto rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
                      <FileCheck className="w-8 h-8" />
                    </div>
                    <h4 className="text-lg font-bold text-slate-800 mb-1">{doc.name}</h4>
                    <p className="text-xs text-slate-500 mb-6 font-medium">
                      Uploaded file ready for verification • {student.name} ({student.studentId})
                    </p>
                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 text-left space-y-2 mb-6">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-500">File Reference:</span>
                        <span className="font-mono text-slate-700 font-bold truncate max-w-[250px]">{doc.fileUrl}</span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-500">Document Type:</span>
                        <span className="font-semibold text-slate-700">{doc.type}</span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-500">Upload Date:</span>
                        <span className="font-semibold text-slate-700">{doc.uploadedAt}</span>
                      </div>
                    </div>
                    <button
                      onClick={handleDownload}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      Download File
                    </button>
                  </div>
                )
              ) : (
                /* Verified Document Preview Certificate (Displayed directly in popup without new tabs) */
                <div className="w-full max-w-2xl bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-slate-100 flex flex-col justify-between relative overflow-hidden">
                  {/* Watermark */}
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none opacity-[0.03]">
                    <ShieldCheck className="w-96 h-96 text-slate-900" />
                  </div>

                  {/* Header of Certificate Preview */}
                  <div className="border-b border-slate-100 pb-5 mb-5 relative z-10">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-black text-sm">
                          V
                        </div>
                        <div>
                          <h4 className="text-xs font-black tracking-wider uppercase text-slate-900">
                            V-TECH SOLUTIONS
                          </h4>
                          <p className="text-[10px] text-slate-400 font-medium">
                            Education CRM • Student Document Archive
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Verified On Record</span>
                      </div>
                    </div>
                  </div>

                  {/* Document Name Banner */}
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 mb-6 relative z-10">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">
                      Archived Document Name
                    </p>
                    <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                      <FileText className="w-5 h-5 text-blue-600" />
                      {doc.name}
                    </h3>
                  </div>

                  {/* Metadata Grid */}
                  <div className="grid grid-cols-2 gap-4 mb-6 relative z-10 text-xs">
                    <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-100">
                      <p className="text-[10px] text-slate-400 font-bold uppercase">Candidate Name</p>
                      <p className="font-bold text-slate-800 mt-0.5">{student.name}</p>
                    </div>
                    <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-100">
                      <p className="text-[10px] text-slate-400 font-bold uppercase">Student ID & Roll</p>
                      <p className="font-bold text-slate-800 mt-0.5">{student.studentId} • {student.rollNo}</p>
                    </div>
                    <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-100">
                      <p className="text-[10px] text-slate-400 font-bold uppercase">Course & Batch</p>
                      <p className="font-bold text-slate-800 mt-0.5">{student.course} ({student.batch})</p>
                    </div>
                    <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-100">
                      <p className="text-[10px] text-slate-400 font-bold uppercase">Branch Campus</p>
                      <p className="font-bold text-slate-800 mt-0.5">{student.branch}</p>
                    </div>
                    <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-100">
                      <p className="text-[10px] text-slate-400 font-bold uppercase">Upload Timestamp</p>
                      <p className="font-medium text-slate-700 mt-0.5">{doc.uploadedAt}</p>
                    </div>
                    <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-100">
                      <p className="text-[10px] text-slate-400 font-bold uppercase">Verification Authority</p>
                      <p className="font-bold text-emerald-700 mt-0.5">{doc.verifiedBy || "Branch Admin Office"}</p>
                    </div>
                  </div>

                  {/* Official Verification Seal & Notice */}
                  <div className="border-t border-slate-100 pt-4 relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                      <p className="text-[11px] text-slate-500 font-medium leading-tight">
                        Digitally verified checklist item recorded during admission compliance.
                      </p>
                    </div>
                    <button
                      onClick={handleDownload}
                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download Record
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Details Panel */}
          <div className="w-full lg:w-80 bg-white border-t lg:border-t-0 lg:border-l border-slate-100 flex flex-col justify-between overflow-y-auto p-5">
            <div className="space-y-5">
              {/* Verification Status Card */}
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Verification Status
                </p>
                {doc.status === "Verified" ? (
                  <div className="p-3.5 bg-emerald-50 border border-emerald-200/80 rounded-2xl flex items-start gap-2.5">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-bold text-emerald-800">Verified & Approved</p>
                      <p className="text-[11px] text-emerald-600 mt-0.5">
                        Verified by {doc.verifiedBy || "Branch Admin Office"}
                      </p>
                      <p className="text-[10px] text-emerald-500 font-mono mt-0.5">
                        {doc.uploadedAt}
                      </p>
                    </div>
                  </div>
                ) : doc.status === "Rejected" ? (
                  <div className="p-3.5 bg-rose-50 border border-rose-200/80 rounded-2xl flex items-start gap-2.5">
                    <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-bold text-rose-800">Rejected</p>
                      <p className="text-[11px] text-rose-600 mt-0.5">
                        Document invalid or resubmission requested.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="p-3.5 bg-blue-50 border border-blue-200/80 rounded-2xl flex items-start gap-2.5">
                    <Clock className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-bold text-blue-800">Uploaded</p>
                      <p className="text-[11px] text-blue-600 mt-0.5">
                        Awaiting administrative verification.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Student Information */}
              <div className="space-y-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Student Information
                </p>
                <div className="bg-slate-50/80 rounded-2xl p-3 border border-slate-100 space-y-2.5 text-xs">
                  <div className="flex items-center gap-2 text-slate-700">
                    <User className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="font-bold truncate">{student.name}</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-600">
                    <Award className="w-4 h-4 text-blue-500 shrink-0" />
                    <span className="font-mono text-[11px]">{student.studentId} • Roll: {student.rollNo}</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-600">
                    <GraduationCap className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="truncate">{student.course} ({student.batch})</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-600">
                    <Building className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="truncate">{student.branch}</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-600">
                    <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>Uploaded: {doc.uploadedAt}</span>
                  </div>
                </div>
              </div>

              {/* Document Metadata */}
              <div className="space-y-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Document Details
                </p>
                <div className="bg-slate-50/80 rounded-2xl p-3 border border-slate-100 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Document Type:</span>
                    <span className="font-semibold text-slate-700">{doc.type || "Certificate"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Checklist ID:</span>
                    <span className="font-mono text-slate-600 text-[10px]">{doc.id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Compliance:</span>
                    <span className="font-semibold text-emerald-600">Archived</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="pt-4 border-t border-slate-100 space-y-2">
              <button
                onClick={handleDownload}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Download Document
              </button>
              <button
                onClick={onClose}
                className="w-full py-2 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

