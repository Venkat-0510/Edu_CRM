"use client";

import React, { useState } from "react";
import {
  X,
  FileText,
  Download,
  CheckCircle,
  XCircle,
  ExternalLink,
  ShieldCheck,
  AlertTriangle,
  Clock,
  User,
  Calendar,
  Building,
  GraduationCap,
  ZoomIn,
  ZoomOut,
  RotateCw,
} from "lucide-react";
import { StudentDocumentRecord } from "../types/document.types";

interface DocumentPreviewModalProps {
  document: StudentDocumentRecord | null;
  isOpen: boolean;
  onClose: () => void;
  onVerify: (doc: StudentDocumentRecord) => void;
  onReject: (doc: StudentDocumentRecord) => void;
}

export function DocumentPreviewModal({
  document,
  isOpen,
  onClose,
  onVerify,
  onReject,
}: DocumentPreviewModalProps) {
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);

  if (!isOpen || !document) return null;

  const isImage =
    document.fileType === "image" ||
    (document.fileName &&
      /\.(jpg|jpeg|png|webp|gif|svg)$/i.test(document.fileName)) ||
    (document.fileUrl &&
      /\.(jpg|jpeg|png|webp|gif|svg)$/i.test(document.fileUrl));

  const isPdf =
    document.fileType === "pdf" ||
    (document.fileName && /\.pdf$/i.test(document.fileName)) ||
    (document.fileUrl && /\.pdf$/i.test(document.fileUrl));

  const handleZoomIn = () => setZoom((prev) => Math.min(prev + 0.25, 2.5));
  const handleZoomOut = () => setZoom((prev) => Math.max(prev - 0.25, 0.5));
  const handleRotate = () => setRotation((prev) => (prev + 90) % 360);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-5xl h-[90vh] bg-white rounded-3xl shadow-2xl flex flex-col overflow-hidden border border-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/80">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2.5 rounded-2xl bg-blue-50 text-blue-600 border border-blue-100/80 shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-800 truncate">
                  {document.documentName}
                </h3>
                {document.required && (
                  <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded-md bg-rose-50 text-rose-600 border border-rose-200/60">
                    Required
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 truncate">
                {document.studentName} • {document.admissionNo} • {document.course}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {document.fileUrl && (
              <a
                href={document.fileUrl}
                download={document.fileName || "document"}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors shadow-2xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Download</span>
              </a>
            )}
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body: Left Viewer, Right Metadata Sidebar */}
        <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
          {/* Main Viewer Area */}
          <div className="flex-1 bg-slate-900/90 flex flex-col relative overflow-hidden items-center justify-center p-4">
            {/* Viewer Controls (if image) */}
            {isImage && document.fileUrl && (
              <div className="absolute top-4 left-4 z-10 flex items-center gap-1.5 bg-slate-800/80 backdrop-blur-md rounded-xl p-1.5 border border-slate-700 text-white shadow-lg">
                <button
                  onClick={handleZoomIn}
                  className="p-1.5 hover:bg-slate-700 rounded-lg transition-colors"
                  title="Zoom In"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  onClick={handleZoomOut}
                  className="p-1.5 hover:bg-slate-700 rounded-lg transition-colors"
                  title="Zoom Out"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <button
                  onClick={handleRotate}
                  className="p-1.5 hover:bg-slate-700 rounded-lg transition-colors"
                  title="Rotate"
                >
                  <RotateCw className="w-4 h-4" />
                </button>
                <span className="text-[11px] font-mono px-2 text-slate-300">
                  {Math.round(zoom * 100)}%
                </span>
              </div>
            )}

            {/* Document display */}
            <div className="w-full h-full flex items-center justify-center overflow-auto p-4">
              {document.fileUrl ? (
                isImage ? (
                  <img
                    src={document.fileUrl}
                    alt={document.documentName}
                    style={{
                      transform: `scale(${zoom}) rotate(${rotation}deg)`,
                      transition: "transform 0.2s ease-in-out",
                    }}
                    className="max-h-full max-w-full object-contain rounded-lg shadow-2xl"
                  />
                ) : isPdf ? (
                  <iframe
                    src={`${document.fileUrl}#toolbar=0`}
                    title={document.documentName}
                    className="w-full h-full rounded-xl bg-white shadow-xl"
                  />
                ) : (
                  <div className="text-center p-8 bg-slate-800 rounded-2xl border border-slate-700 max-w-md">
                    <FileText className="w-16 h-16 text-blue-400 mx-auto mb-4" />
                    <h4 className="text-white font-bold text-base mb-1">
                      {document.fileName || "Uploaded Document"}
                    </h4>
                    <p className="text-slate-400 text-xs mb-4">
                      {document.fileSize || "File ready for verification"}
                    </p>
                    <a
                      href={document.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-md"
                    >
                      <ExternalLink className="w-4 h-4" />
                      Open in New Tab
                    </a>
                  </div>
                )
              ) : (
                <div className="text-center p-8 bg-slate-800/80 rounded-2xl border border-slate-700/60 max-w-md">
                  <AlertTriangle className="w-14 h-14 text-amber-400 mx-auto mb-3" />
                  <h4 className="text-white font-bold text-sm mb-1">
                    Document Not Yet Uploaded
                  </h4>
                  <p className="text-slate-400 text-xs">
                    This document is required on the candidate checklist but has not been uploaded yet.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Right Metadata & Action Sidebar */}
          <div className="w-full lg:w-80 bg-white border-t lg:border-t-0 lg:border-l border-slate-100 flex flex-col justify-between overflow-y-auto p-5">
            <div className="space-y-5">
              {/* Verification Status Banner */}
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Verification Status
                </p>
                {document.verificationStatus === "Verified" ? (
                  <div className="p-3 bg-emerald-50 border border-emerald-200/80 rounded-2xl flex items-start gap-2.5">
                    <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-bold text-emerald-800">Verified</p>
                      <p className="text-[11px] text-emerald-600 mt-0.5">
                        Verified by {document.verifiedBy || "Branch Admin"}
                      </p>
                      {document.verifiedAt && (
                        <p className="text-[10px] text-emerald-500 font-mono mt-0.5">
                          {new Date(document.verifiedAt).toLocaleString("en-GB")}
                        </p>
                      )}
                    </div>
                  </div>
                ) : document.verificationStatus === "Rejected" ? (
                  <div className="p-3 bg-rose-50 border border-rose-200/80 rounded-2xl flex items-start gap-2.5">
                    <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-bold text-rose-800">Rejected</p>
                      <p className="text-[11px] text-rose-700 font-medium mt-0.5">
                        {document.rejectionReason || "Document invalid or unreadable"}
                      </p>
                      {document.verifiedBy && (
                        <p className="text-[10px] text-rose-500 mt-0.5">
                          By {document.verifiedBy}
                        </p>
                      )}
                    </div>
                  </div>
                ) : document.uploadStatus === "Uploaded" ? (
                  <div className="p-3 bg-amber-50 border border-amber-200/80 rounded-2xl flex items-start gap-2.5">
                    <Clock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-bold text-amber-800">Pending Verification</p>
                      <p className="text-[11px] text-amber-700 mt-0.5">
                        Document uploaded and awaiting admin review.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl flex items-start gap-2.5">
                    <AlertTriangle className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-bold text-slate-700">Pending Upload</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Document has not been uploaded yet.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Student Information Card */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Student Information
                </p>

                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-bold flex items-center justify-center text-sm shadow-sm shrink-0">
                    {document.studentName.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {document.studentName}
                    </p>
                    <p className="text-[11px] text-slate-500 font-mono">
                      {document.admissionNo}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-[10px] text-slate-400 block font-medium">Course</span>
                    <span className="font-semibold text-slate-800 truncate block">
                      {document.course}
                    </span>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-[10px] text-slate-400 block font-medium">Branch</span>
                    <span className="font-semibold text-slate-800 truncate block">
                      {document.branch}
                    </span>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-[10px] text-slate-400 block font-medium">Mobile</span>
                    <span className="font-semibold text-slate-800 truncate block">
                      {document.mobile}
                    </span>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-[10px] text-slate-400 block font-medium">Student ID</span>
                    <span className="font-semibold text-slate-800 truncate block">
                      {document.studentId || "Pending"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Document Details Card */}
              <div className="space-y-2 pt-2 border-t border-slate-100 text-xs">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Document Details
                </p>
                <div className="space-y-1.5 text-slate-600">
                  <div className="flex justify-between py-1 border-b border-slate-50">
                    <span className="text-slate-400">Document Type</span>
                    <span className="font-semibold text-slate-800">{document.documentType}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-50">
                    <span className="text-slate-400">File Name</span>
                    <span className="font-mono text-slate-800 truncate max-w-[150px]">
                      {document.fileName || "N/A"}
                    </span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-50">
                    <span className="text-slate-400">File Size</span>
                    <span className="font-semibold text-slate-800">{document.fileSize || "1.4 MB"}</span>
                  </div>
                  {document.uploadedAt && (
                    <div className="flex justify-between py-1 border-b border-slate-50">
                      <span className="text-slate-400">Uploaded At</span>
                      <span className="font-semibold text-slate-800">
                        {new Date(document.uploadedAt).toLocaleDateString("en-GB")}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="pt-4 mt-4 border-t border-slate-100 space-y-2">
              {document.uploadStatus === "Uploaded" && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => {
                      onVerify(document);
                      onClose();
                    }}
                    disabled={document.verificationStatus === "Verified"}
                    className="flex items-center justify-center gap-1.5 py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition-colors shadow-sm disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <CheckCircle className="w-4 h-4" />
                    <span>Verify</span>
                  </button>
                  <button
                    onClick={() => {
                      onClose();
                      onReject(document);
                    }}
                    className="flex items-center justify-center gap-1.5 py-2.5 px-3 bg-rose-50 text-rose-600 hover:bg-rose-100 font-bold rounded-xl text-xs transition-colors border border-rose-200/60 cursor-pointer"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>Reject</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

