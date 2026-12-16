"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  X,
  UploadCloud,
  FileText,
  CheckCircle,
  AlertCircle,
  Search,
  User,
  GraduationCap,
} from "lucide-react";
import { toast } from "sonner";
import { COMMON_DOCUMENT_TYPES, StudentDocumentRecord } from "../types/document.types";
import { useCRMStore } from "@/store/use-crm-store";

interface CandidateOption {
  admissionId: string;
  admissionNo: string;
  studentId?: string;
  studentName: string;
  course: string;
  branch: string;
  mobile: string;
}

interface UploadDocumentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  targetCandidate?: CandidateOption | null;
  targetDocumentName?: string;
}

export function UploadDocumentModal({
  isOpen,
  onClose,
  onSuccess,
  targetCandidate,
  targetDocumentName,
}: UploadDocumentModalProps) {
  const [candidates, setCandidates] = useState<CandidateOption[]>([]);
  const [selectedCandidate, setSelectedCandidate] = useState<CandidateOption | null>(null);
  const [candidateSearch, setCandidateSearch] = useState("");
  const [isCandidateDropdownOpen, setIsCandidateDropdownOpen] = useState(false);

  const [docType, setDocType] = useState(targetDocumentName || COMMON_DOCUMENT_TYPES[0]);
  const [customDocName, setCustomDocName] = useState("");
  const [isRequired, setIsRequired] = useState(true);
  const [notes, setNotes] = useState("");

  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load candidates from admissions API & localStorage
  useEffect(() => {
    if (!isOpen) return;

    const loadCandidates = async () => {
      const list: CandidateOption[] = [];
      try {
        const token = useCRMStore.getState().token;
        const headers: Record<string, string> = {};
        if (token) headers["Authorization"] = `Bearer ${token}`;

        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/admissions`, { headers }).catch(() => null);
        if (res && res.ok) {
          const json = await res.json().catch(() => null);
          if (json && json.data && Array.isArray(json.data)) {
            json.data.forEach((a: any) => {
              list.push({
                admissionId: a.id,
                admissionNo: a.admissionNo,
                studentId: a.studentId,
                studentName: a.studentName,
                course: a.course,
                branch: a.branch,
                mobile: a.mobile,
              });
            });
          }
        }
      } catch (e) {
        console.warn("Failed to load admissions from API:", e);
      }

      // Check localStorage for offline admissions
      if (typeof window !== "undefined") {
        try {
          const stored = JSON.parse(localStorage.getItem("system_admissions_list") || "[]");
          stored.forEach((a: any) => {
            if (!list.some((existing) => existing.admissionId === a.id)) {
              list.push({
                admissionId: a.id,
                admissionNo: a.admissionNo,
                studentId: a.studentId,
                studentName: a.studentName,
                course: a.course,
                branch: a.branch,
                mobile: a.mobile,
              });
            }
          });
        } catch (e) {}
      }

      setCandidates(list);
      if (targetCandidate) {
        setSelectedCandidate(targetCandidate);
      } else if (list.length > 0 && !selectedCandidate) {
        setSelectedCandidate(list[0]);
      }
    };

    loadCandidates();
    if (targetDocumentName) {
      setDocType(targetDocumentName);
    }
  }, [isOpen, targetCandidate, targetDocumentName]);

  if (!isOpen) return null;

  const filteredCandidates = candidates.filter((c) => {
    const q = candidateSearch.toLowerCase().trim();
    if (!q) return true;
    return (
      c.studentName.toLowerCase().includes(q) ||
      c.admissionNo.toLowerCase().includes(q) ||
      (c.studentId || "").toLowerCase().includes(q) ||
      c.course.toLowerCase().includes(q) ||
      c.mobile.includes(q)
    );
  });

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const validateAndSetFile = (selected: File) => {
    if (selected.size > 10 * 1024 * 1024) {
      toast.error("File size exceeds 10MB limit");
      return;
    }
    setFile(selected);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      toast.error("Please select a file to upload");
      return;
    }
    if (!selectedCandidate) {
      toast.error("Please select a student / candidate");
      return;
    }

    const documentName = docType === "Other / Miscellaneous" ? (customDocName.trim() || "Miscellaneous Document") : docType;

    setIsUploading(true);
    try {
      const token = useCRMStore.getState().token;
      const headers: Record<string, string> = {};
      if (token) headers["Authorization"] = `Bearer ${token}`;

      let fileUrl = "";

      // 1. Upload file binary to backend
      try {
        const formData = new FormData();
        formData.append("file", file);

        const uploadRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/uploads`, {
          method: "POST",
          headers,
          body: formData,
        });

        if (uploadRes.ok) {
          const uploadData = await uploadRes.json();
          if (uploadData && uploadData.url) {
            fileUrl = uploadData.url;
          }
        }
      } catch (err) {
        console.warn("Upload binary endpoint fallback:", err);
      }

      // Fallback to object URL if offline
      if (!fileUrl) {
        fileUrl = URL.createObjectURL(file);
      }

      const fileSize = `${(file.size / (1024 * 1024)).toFixed(1)} MB`;

      // 2. Post document record to Documents API
      const docPayload = {
        admissionId: selectedCandidate.admissionId,
        studentId: selectedCandidate.studentId,
        documentType: docType,
        documentName,
        fileName: file.name,
        fileUrl,
        fileSize,
        required: isRequired,
        notes,
      };

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/documents`, {
        method: "POST",
        headers: {
          ...headers,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(docPayload),
      });

      // 3. Sync to localStorage admission records as well for seamless instant UI
      if (typeof window !== "undefined") {
        try {
          const stored = JSON.parse(localStorage.getItem("system_admissions_list") || "[]");
          const idx = stored.findIndex((a: any) => a.id === selectedCandidate.admissionId || a.admissionNo === selectedCandidate.admissionNo);
          if (idx !== -1) {
            const adm = stored[idx];
            const checklist = adm.documentsChecklist || [];
            const docIdx = checklist.findIndex((d: any) => d.name.toLowerCase() === documentName.toLowerCase());
            const newItem = {
              id: docIdx !== -1 ? checklist[docIdx].id : `doc-${Date.now()}`,
              name: documentName,
              type: docType,
              required: isRequired,
              status: "Uploaded",
              uploadStatus: "Uploaded",
              verificationStatus: "Pending",
              fileName: file.name,
              fileUrl,
              fileSize,
              uploadedAt: new Date().toISOString(),
            };

            if (docIdx !== -1) {
              checklist[docIdx] = { ...checklist[docIdx], ...newItem };
            } else {
              checklist.push(newItem);
            }
            adm.documentsChecklist = checklist;
            stored[idx] = adm;
            localStorage.setItem("system_admissions_list", JSON.stringify(stored));
            window.dispatchEvent(new Event("admissions_updated"));
          }
        } catch (e) {}
      }

      toast.success(`"${documentName}" uploaded successfully for ${selectedCandidate.studentName}!`);
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(`Upload failed: ${err.message || "Unknown error"}`);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-100 animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/80">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-50 text-blue-600 border border-blue-100">
              <UploadCloud className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800">Upload Student Document</h3>
              <p className="text-[11px] text-slate-500">
                Upload & register verification certificates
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
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {/* Select Student / Admission Candidate */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Select Student / Candidate *
            </label>
            <div className="relative">
              <div
                onClick={() => setIsCandidateDropdownOpen(!isCandidateDropdownOpen)}
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-white flex items-center justify-between cursor-pointer transition-all"
              >
                {selectedCandidate ? (
                  <div className="min-w-0 flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-full bg-indigo-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                      {selectedCandidate.studentName.charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {selectedCandidate.studentName}
                      </p>
                      <p className="text-[10px] text-slate-400 font-mono truncate">
                        {selectedCandidate.admissionNo} • {selectedCandidate.course}
                      </p>
                    </div>
                  </div>
                ) : (
                  <span className="text-xs text-slate-400">Choose a student...</span>
                )}
                <Search className="w-4 h-4 text-slate-400 shrink-0 ml-2" />
              </div>

              {isCandidateDropdownOpen && (
                <div className="absolute top-full left-0 right-0 mt-1 z-30 bg-white rounded-2xl border border-slate-200 shadow-xl p-2 max-h-56 overflow-y-auto animate-in fade-in duration-100">
                  <input
                    type="text"
                    value={candidateSearch}
                    onChange={(e) => setCandidateSearch(e.target.value)}
                    placeholder="Search name, admission #, course..."
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-800 mb-2 focus:outline-none focus:border-indigo-500"
                    autoFocus
                  />
                  <div className="space-y-1">
                    {filteredCandidates.map((c) => (
                      <div
                        key={c.admissionId}
                        onClick={() => {
                          setSelectedCandidate(c);
                          setIsCandidateDropdownOpen(false);
                          setCandidateSearch("");
                        }}
                        className={`p-2 rounded-xl text-xs flex items-center justify-between cursor-pointer transition-colors ${
                          selectedCandidate?.admissionId === c.admissionId
                            ? "bg-indigo-50 text-indigo-700 font-bold"
                            : "hover:bg-slate-50 text-slate-700"
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="font-bold truncate">{c.studentName}</p>
                          <p className="text-[10px] text-slate-400 font-mono truncate">
                            {c.admissionNo} • {c.course}
                          </p>
                        </div>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 shrink-0">
                          {c.branch}
                        </span>
                      </div>
                    ))}
                    {filteredCandidates.length === 0 && (
                      <p className="text-center text-xs text-slate-400 py-3">
                        No candidates match your search
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Document Type Selector */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Document Category / Type *
            </label>
            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 focus:bg-white focus:border-indigo-500 focus:outline-none"
            >
              {COMMON_DOCUMENT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          {docType === "Other / Miscellaneous" && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Custom Document Name *
              </label>
              <input
                type="text"
                required
                value={customDocName}
                onChange={(e) => setCustomDocName(e.target.value)}
                placeholder="e.g., Sports Quota Certificate, Gap Year Affidavit"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-800 focus:bg-white focus:border-indigo-500 focus:outline-none"
              />
            </div>
          )}

          {/* File Upload Dropzone */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Select Document File (PDF, PNG, JPG up to 10MB) *
            </label>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleFileDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
                isDragging
                  ? "border-indigo-500 bg-indigo-50/50"
                  : file
                  ? "border-emerald-300 bg-emerald-50/30"
                  : "border-slate-200 bg-slate-50/50 hover:bg-slate-50 hover:border-slate-300"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    validateAndSetFile(e.target.files[0]);
                  }
                }}
                className="hidden"
              />

              {file ? (
                <div className="flex items-center justify-center gap-3">
                  <div className="p-2.5 rounded-xl bg-emerald-100 text-emerald-600">
                    <CheckCircle className="w-5 h-5" />
                  </div>
                  <div className="text-left min-w-0">
                    <p className="text-xs font-bold text-slate-800 truncate max-w-[240px]">
                      {file.name}
                    </p>
                    <p className="text-[10px] text-slate-400 font-mono">
                      {(file.size / (1024 * 1024)).toFixed(2)} MB • Click or drag to replace
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <UploadCloud className="w-8 h-8 text-indigo-500 mx-auto" />
                  <p className="text-xs font-bold text-slate-700">
                    Click to browse or drag & drop file here
                  </p>
                  <p className="text-[10px] text-slate-400">
                    Supports high-resolution scans and PDF documents
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Mandatory Checkbox */}
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="isRequiredDoc"
              checked={isRequired}
              onChange={(e) => setIsRequired(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-indigo-500"
            />
            <label htmlFor="isRequiredDoc" className="text-xs font-semibold text-slate-700 cursor-pointer">
              Mark this document as mandatory / required for admission approval
            </label>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Remarks / Verification Notes (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Original submitted at branch, digital copy verified"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-800 focus:bg-white focus:border-indigo-500 focus:outline-none"
            />
          </div>

          {/* Buttons */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isUploading}
              className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isUploading || !file || !selectedCandidate}
              className="flex items-center gap-1.5 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-indigo-600/20 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {isUploading ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Uploading...</span>
                </>
              ) : (
                <>
                  <UploadCloud className="w-4 h-4" />
                  <span>Upload Document</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

