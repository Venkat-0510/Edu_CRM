"use client";

import React, { useState, useRef } from "react";
import {
  ArrowLeft,
  FileText,
  UploadCloud,
  CheckCircle,
  XCircle,
  Clock,
  AlertTriangle,
  Eye,
  Download,
  Trash2,
  Plus,
  RefreshCw,
  Check,
  Building,
  GraduationCap,
  Phone,
  Mail,
  User,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { useCRMStore } from "@/store/use-crm-store";
import { hasActionPermission } from "@/lib/use-permissions";
import { StudentDocumentRecord } from "../types/document.types";
import { DocumentPreviewModal } from "./document-preview-modal";
import { RejectDocumentModal } from "./reject-document-modal";

export interface StudentDocumentOverview {
  id: string; // admissionId or studentId
  studentName: string;
  admissionNo: string;
  mobile: string;
  email?: string;
  course: string;
  batch?: string;
  branch: string;
  totalDocs: number;
  uploadedDocs: number;
  verifiedDocs: number;
  rejectedDocs: number;
  completionRate: number;
  status: "Pending" | "Verified" | "Incomplete" | "Rejected";
  documents: StudentDocumentRecord[];
  rawAdmission?: any;
}

interface StudentDocumentsDetailViewProps {
  student: StudentDocumentOverview;
  onBack: () => void;
  onRefresh: () => void;
}

export function StudentDocumentsDetailView({
  student,
  onBack,
  onRefresh,
}: StudentDocumentsDetailViewProps) {
  const user = useCRMStore((state) => state.user);
  const canVerifyDoc = hasActionPermission(user, "documents.verify");
  const canRejectDoc = hasActionPermission(user, "documents.reject");
  const canUploadDoc = hasActionPermission(user, "documents.create") || hasActionPermission(user, "documents.edit");
  const canDownloadDoc = hasActionPermission(user, "documents.download");
  const canDeleteDoc = hasActionPermission(user, "documents.delete");
  const [currentStudent, setCurrentStudent] = useState<StudentDocumentOverview>(student);
  const [previewDoc, setPreviewDoc] = useState<StudentDocumentRecord | null>(null);
  const [rejectDoc, setRejectDoc] = useState<StudentDocumentRecord | null>(null);
  const [deleteDoc, setDeleteDoc] = useState<StudentDocumentRecord | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadingDocId, setUploadingDocId] = useState<string | null>(null);

  // Add custom doc modal state
  const [isAddDocOpen, setIsAddDocOpen] = useState(false);
  const [newDocName, setNewDocName] = useState("");
  const [newDocType, setNewDocType] = useState("Certificate");
  const [newDocRequired, setNewDocRequired] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [targetUploadDocId, setTargetUploadDocId] = useState<string | null>(null);

  // Handle direct file upload for a specific checklist item
  const handleTriggerUpload = (docId: string) => {
    setTargetUploadDocId(docId);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
      fileInputRef.current.click();
    }
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !targetUploadDocId) return;

    if (file.size > 10 * 1024 * 1024) {
      toast.error("File size exceeds 10MB limit");
      return;
    }

    setUploadingDocId(targetUploadDocId);
    setIsUploading(true);

    try {
      const token = useCRMStore.getState().token;
      const headers: Record<string, string> = {};
      if (token) headers["Authorization"] = `Bearer ${token}`;

      let fileUrl = "";

      // 1. Upload to backend storage
      try {
        const formData = new FormData();
        formData.append("file", file);
        const uploadRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/uploads`, {
          method: "POST",
          headers,
          body: formData,
        });
        if (uploadRes.ok) {
          const uploadJson = await uploadRes.json();
          if (uploadJson && uploadJson.url) {
            fileUrl = uploadJson.url;
          }
        }
      } catch (err) {
        console.warn("Upload binary fallback:", err);
      }

      if (!fileUrl) {
        fileUrl = URL.createObjectURL(file);
      }

      const fileSize = `${(file.size / (1024 * 1024)).toFixed(1)} MB`;

      const targetDoc = currentStudent.documents.find((d) => d.id === targetUploadDocId);
      const docName = targetDoc ? targetDoc.documentName : "Document";

      // 2. Call backend documents API
      await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/documents`, {
        method: "POST",
        headers: {
          ...headers,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          admissionId: currentStudent.id,
          studentId: currentStudent.rawAdmission?.studentId,
          documentType: targetDoc?.documentType || "Certificate",
          documentName: docName,
          fileName: file.name,
          fileUrl,
          fileSize,
          required: targetDoc?.required ?? true,
        }),
      });

      // 3. Update localStorage admission records to ensure zero discrepancy
      if (typeof window !== "undefined") {
        try {
          const stored = JSON.parse(localStorage.getItem("system_admissions_list") || "[]");
          const idx = stored.findIndex((a: any) => a.id === currentStudent.id || a.admissionNo === currentStudent.admissionNo);
          if (idx !== -1) {
            const adm = stored[idx];
            const checklist = adm.documentsChecklist || [];
            const dIdx = checklist.findIndex((d: any) => targetUploadDocId.includes(d.id) || d.name === docName);
            const updatedItem = {
              id: dIdx !== -1 ? checklist[dIdx].id : `doc-${Date.now()}`,
              name: docName,
              type: targetDoc?.documentType || "Certificate",
              required: targetDoc?.required ?? true,
              status: "Uploaded",
              uploadStatus: "Uploaded",
              verificationStatus: "Pending",
              fileName: file.name,
              fileUrl,
              fileSize,
              uploadedAt: new Date().toISOString(),
            };

            if (dIdx !== -1) {
              checklist[dIdx] = { ...checklist[dIdx], ...updatedItem };
            } else {
              checklist.push(updatedItem);
            }
            adm.documentsChecklist = checklist;
            stored[idx] = adm;
            localStorage.setItem("system_admissions_list", JSON.stringify(stored));
            window.dispatchEvent(new Event("admissions_updated"));
          }
        } catch (e) {}
      }

      // Update local state
      const updatedDocs = currentStudent.documents.map((d) => {
        if (d.id === targetUploadDocId) {
          return {
            ...d,
            uploadStatus: "Uploaded" as const,
            verificationStatus: "Pending" as const,
            fileName: file.name,
            fileUrl,
            fileSize,
            uploadedAt: new Date().toISOString(),
            rejectionReason: undefined,
          };
        }
        return d;
      });

      const upCount = updatedDocs.filter((d) => d.uploadStatus === "Uploaded").length;
      const verCount = updatedDocs.filter((d) => d.verificationStatus === "Verified").length;
      const rejCount = updatedDocs.filter((d) => d.verificationStatus === "Rejected").length;
      const rate = updatedDocs.length > 0 ? Math.round((upCount / updatedDocs.length) * 100) : 0;
      let newStatus: "Pending" | "Verified" | "Incomplete" | "Rejected" = "Pending";
      if (rejCount > 0) newStatus = "Rejected";
      else if (verCount === updatedDocs.length && updatedDocs.length > 0) newStatus = "Verified";
      else if (upCount < updatedDocs.length) newStatus = "Incomplete";

      setCurrentStudent({
        ...currentStudent,
        documents: updatedDocs,
        uploadedDocs: upCount,
        verifiedDocs: verCount,
        rejectedDocs: rejCount,
        completionRate: rate,
        status: newStatus,
      });

      toast.success(`"${docName}" uploaded successfully!`);
      onRefresh();
    } catch (err: any) {
      toast.error(`Upload error: ${err.message || "Failed to upload"}`);
    } finally {
      setIsUploading(false);
      setUploadingDocId(null);
      setTargetUploadDocId(null);
    }
  };

  // Handle Verify Action
  const handleVerify = async (doc: StudentDocumentRecord) => {
    try {
      const token = useCRMStore.getState().token;
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;

      await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/documents/${doc.id}/verify`, {
        method: "POST",
        headers,
        body: JSON.stringify({}),
      });

      // Update localStorage admission record
      if (typeof window !== "undefined") {
        try {
          const stored = JSON.parse(localStorage.getItem("system_admissions_list") || "[]");
          const idx = stored.findIndex((a: any) => a.id === currentStudent.id || a.admissionNo === currentStudent.admissionNo);
          if (idx !== -1) {
            const adm = stored[idx];
            const checklist = adm.documentsChecklist || [];
            const dIdx = checklist.findIndex((d: any) => doc.id.includes(d.id) || d.name === doc.documentName);
            if (dIdx !== -1) {
              checklist[dIdx].status = "Verified";
              checklist[dIdx].uploadStatus = "Uploaded";
              checklist[dIdx].verificationStatus = "Verified";
              checklist[dIdx].verifiedBy = useCRMStore.getState().user?.name || "Branch Admin";
              checklist[dIdx].verifiedAt = new Date().toISOString();
              checklist[dIdx].rejectionReason = undefined;
            }
            adm.documentsChecklist = checklist;
            stored[idx] = adm;
            localStorage.setItem("system_admissions_list", JSON.stringify(stored));
            window.dispatchEvent(new Event("admissions_updated"));
          }
        } catch (e) {}
      }

      const updatedDocs = currentStudent.documents.map((d) => {
        if (d.id === doc.id) {
          return {
            ...d,
            verificationStatus: "Verified" as const,
            uploadStatus: "Uploaded" as const,
            verifiedBy: useCRMStore.getState().user?.name || "Branch Admin",
            verifiedAt: new Date().toISOString(),
            rejectionReason: undefined,
          };
        }
        return d;
      });

      const upCount = updatedDocs.filter((d) => d.uploadStatus === "Uploaded").length;
      const verCount = updatedDocs.filter((d) => d.verificationStatus === "Verified").length;
      const rejCount = updatedDocs.filter((d) => d.verificationStatus === "Rejected").length;
      let newStatus: "Pending" | "Verified" | "Incomplete" | "Rejected" = "Pending";
      if (rejCount > 0) newStatus = "Rejected";
      else if (verCount === updatedDocs.length && updatedDocs.length > 0) newStatus = "Verified";
      else if (upCount < updatedDocs.length) newStatus = "Incomplete";

      setCurrentStudent({
        ...currentStudent,
        documents: updatedDocs,
        verifiedDocs: verCount,
        rejectedDocs: rejCount,
        status: newStatus,
      });

      toast.success(`"${doc.documentName}" verified successfully!`);
      onRefresh();
    } catch (err) {
      toast.error("Failed to verify document");
    }
  };

  // Handle Reject Action
  const handleRejectConfirm = async (doc: StudentDocumentRecord, reason: string) => {
    try {
      const token = useCRMStore.getState().token;
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;

      await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/documents/${doc.id}/reject`, {
        method: "POST",
        headers,
        body: JSON.stringify({ rejectionReason: reason }),
      });

      // Update localStorage admission record
      if (typeof window !== "undefined") {
        try {
          const stored = JSON.parse(localStorage.getItem("system_admissions_list") || "[]");
          const idx = stored.findIndex((a: any) => a.id === currentStudent.id || a.admissionNo === currentStudent.admissionNo);
          if (idx !== -1) {
            const adm = stored[idx];
            const checklist = adm.documentsChecklist || [];
            const dIdx = checklist.findIndex((d: any) => doc.id.includes(d.id) || d.name === doc.documentName);
            if (dIdx !== -1) {
              checklist[dIdx].status = "Rejected";
              checklist[dIdx].verificationStatus = "Rejected";
              checklist[dIdx].rejectionReason = reason;
              checklist[dIdx].verifiedBy = useCRMStore.getState().user?.name || "Branch Admin";
              checklist[dIdx].verifiedAt = new Date().toISOString();
            }
            adm.documentsChecklist = checklist;
            stored[idx] = adm;
            localStorage.setItem("system_admissions_list", JSON.stringify(stored));
            window.dispatchEvent(new Event("admissions_updated"));
          }
        } catch (e) {}
      }

      const updatedDocs = currentStudent.documents.map((d) => {
        if (d.id === doc.id) {
          return {
            ...d,
            verificationStatus: "Rejected" as const,
            rejectionReason: reason,
            verifiedBy: useCRMStore.getState().user?.name || "Branch Admin",
            verifiedAt: new Date().toISOString(),
          };
        }
        return d;
      });

      const verCount = updatedDocs.filter((d) => d.verificationStatus === "Verified").length;
      const rejCount = updatedDocs.filter((d) => d.verificationStatus === "Rejected").length;

      setCurrentStudent({
        ...currentStudent,
        documents: updatedDocs,
        verifiedDocs: verCount,
        rejectedDocs: rejCount,
        status: "Rejected",
      });

      toast.error(`"${doc.documentName}" marked as Rejected`);
      onRefresh();
    } catch (err) {
      toast.error("Failed to reject document");
    }
  };

  // Handle Delete Action
  const handleDeleteConfirm = async () => {
    if (!deleteDoc) return;
    try {
      const token = useCRMStore.getState().token;
      const headers: Record<string, string> = {};
      if (token) headers["Authorization"] = `Bearer ${token}`;

      await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/documents/${deleteDoc.id}`, {
        method: "DELETE",
        headers,
      });

      // Update localStorage admission checklist
      if (typeof window !== "undefined") {
        try {
          const stored = JSON.parse(localStorage.getItem("system_admissions_list") || "[]");
          const idx = stored.findIndex((a: any) => a.id === currentStudent.id || a.admissionNo === currentStudent.admissionNo);
          if (idx !== -1) {
            const adm = stored[idx];
            const checklist = adm.documentsChecklist || [];
            const dIdx = checklist.findIndex((d: any) => deleteDoc.id.includes(d.id) || d.name === deleteDoc.documentName);
            if (dIdx !== -1) {
              if (checklist[dIdx].required) {
                checklist[dIdx].uploadStatus = "Pending";
                checklist[dIdx].verificationStatus = "Pending";
                checklist[dIdx].status = "Pending";
                checklist[dIdx].fileName = undefined;
                checklist[dIdx].fileUrl = undefined;
                checklist[dIdx].rejectionReason = undefined;
              } else {
                checklist.splice(dIdx, 1);
              }
            }
            adm.documentsChecklist = checklist;
            stored[idx] = adm;
            localStorage.setItem("system_admissions_list", JSON.stringify(stored));
            window.dispatchEvent(new Event("admissions_updated"));
          }
        } catch (e) {}
      }

      let updatedDocs = currentStudent.documents.map((d) => {
        if (d.id === deleteDoc.id) {
          if (d.required) {
            return {
              ...d,
              uploadStatus: "Pending" as const,
              verificationStatus: "Pending" as const,
              fileName: undefined,
              fileUrl: undefined,
              fileSize: undefined,
              uploadedAt: undefined,
              verifiedBy: undefined,
              verifiedAt: undefined,
              rejectionReason: undefined,
            };
          }
          return null;
        }
        return d;
      }).filter(Boolean) as StudentDocumentRecord[];

      const upCount = updatedDocs.filter((d) => d.uploadStatus === "Uploaded").length;
      const verCount = updatedDocs.filter((d) => d.verificationStatus === "Verified").length;
      const rejCount = updatedDocs.filter((d) => d.verificationStatus === "Rejected").length;
      const rate = updatedDocs.length > 0 ? Math.round((upCount / updatedDocs.length) * 100) : 0;

      setCurrentStudent({
        ...currentStudent,
        documents: updatedDocs,
        totalDocs: updatedDocs.length,
        uploadedDocs: upCount,
        verifiedDocs: verCount,
        rejectedDocs: rejCount,
        completionRate: rate,
      });

      toast.success(`"${deleteDoc.documentName}" removed successfully`);
      setDeleteDoc(null);
      onRefresh();
    } catch (err) {
      toast.error("Failed to delete document");
    }
  };

  // Add custom document to student checklist
  const handleAddCustomDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDocName.trim()) {
      toast.error("Please enter a document name");
      return;
    }

    const newDocItem: StudentDocumentRecord = {
      id: `${currentStudent.id}__doc-${Date.now()}`,
      admissionId: currentStudent.id,
      admissionNo: currentStudent.admissionNo,
      studentName: currentStudent.studentName,
      mobile: currentStudent.mobile,
      course: currentStudent.course,
      branch: currentStudent.branch,
      documentType: newDocType,
      documentName: newDocName.trim(),
      required: newDocRequired,
      uploadStatus: "Pending",
      verificationStatus: "Pending",
      source: "ADMISSION",
    };

    // Update localStorage
    if (typeof window !== "undefined") {
      try {
        const stored = JSON.parse(localStorage.getItem("system_admissions_list") || "[]");
        const idx = stored.findIndex((a: any) => a.id === currentStudent.id || a.admissionNo === currentStudent.admissionNo);
        if (idx !== -1) {
          const adm = stored[idx];
          const checklist = adm.documentsChecklist || [];
          checklist.push({
            id: `doc-${Date.now()}`,
            name: newDocName.trim(),
            type: newDocType,
            required: newDocRequired,
            status: "Pending",
            uploadStatus: "Pending",
            verificationStatus: "Pending",
          });
          adm.documentsChecklist = checklist;
          stored[idx] = adm;
          localStorage.setItem("system_admissions_list", JSON.stringify(stored));
          window.dispatchEvent(new Event("admissions_updated"));
        }
      } catch (e) {}
    }

    const updatedList = [...currentStudent.documents, newDocItem];
    const upCount = updatedList.filter((d) => d.uploadStatus === "Uploaded").length;
    const rate = Math.round((upCount / updatedList.length) * 100);

    setCurrentStudent({
      ...currentStudent,
      documents: updatedList,
      totalDocs: updatedList.length,
      completionRate: rate,
    });

    toast.success(`"${newDocName.trim()}" added to student document checklist!`);
    setIsAddDocOpen(false);
    setNewDocName("");
    setNewDocType("Certificate");
    setNewDocRequired(false);
    onRefresh();
  };

  return (
    <div className="space-y-6 pb-20 w-full max-w-full min-w-0 animate-in fade-in duration-150">
      {/* Hidden file input for direct file upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx"
        onChange={handleFileSelected}
        className="hidden"
      />

      {/* Back button & Title bar */}
      <div className="flex items-center justify-between gap-3">
        <button
          onClick={onBack}
          className="flex items-center gap-2 px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all shadow-2xs cursor-pointer group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
          <span>Back to Students List</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsAddDocOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-indigo-600/20 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Custom Document</span>
          </button>
        </div>
      </div>

      {/* Student Overview Header Card */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          {/* Student Profile Info */}
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-600 to-indigo-800 text-white font-black text-xl flex items-center justify-center shrink-0 shadow-md">
              {currentStudent.studentName
                .split(" ")
                .map((n) => n[0])
                .slice(0, 2)
                .join("")
                .toUpperCase()}
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-black text-slate-900 tracking-tight">
                  {currentStudent.studentName}
                </h2>
                <span className="px-2.5 py-0.5 text-xs font-bold font-mono rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                  {currentStudent.admissionNo}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 font-medium">
                <span className="flex items-center gap-1 font-semibold text-slate-800">
                  <GraduationCap className="w-3.5 h-3.5 text-indigo-600" />
                  {currentStudent.course} {currentStudent.batch ? `(${currentStudent.batch})` : ""}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Building className="w-3.5 h-3.5 text-slate-400" />
                  {currentStudent.branch}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1 font-mono">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  {currentStudent.mobile}
                </span>
              </div>
            </div>
          </div>

          {/* Document Metrics & Status Pill */}
          <div className="flex items-center gap-4 sm:gap-6 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100">
            {/* Progress indicator */}
            <div className="text-left sm:text-right">
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Document Progress
              </p>
              <p className="text-base font-black text-slate-800 mt-0.5">
                {currentStudent.uploadedDocs} / {currentStudent.totalDocs} Files Uploaded
              </p>
              <div className="w-36 bg-slate-100 rounded-full h-2 mt-1.5 overflow-hidden">
                <div
                  className="bg-emerald-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${currentStudent.completionRate}%` }}
                />
              </div>
            </div>

            {/* Status Badge */}
            <div className="shrink-0">
              {currentStudent.status === "Verified" ? (
                <span className="px-3.5 py-1.5 rounded-full text-xs font-black bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs flex items-center gap-1.5">
                  <CheckCircle className="w-4 h-4 text-emerald-600" />
                  Verified
                </span>
              ) : currentStudent.status === "Rejected" ? (
                <span className="px-3.5 py-1.5 rounded-full text-xs font-black bg-rose-50 text-rose-700 border border-rose-200 shadow-2xs flex items-center gap-1.5">
                  <XCircle className="w-4 h-4 text-rose-600" />
                  Rejected
                </span>
              ) : currentStudent.status === "Pending" ? (
                <span className="px-3.5 py-1.5 rounded-full text-xs font-black bg-amber-50 text-amber-800 border border-amber-200 shadow-2xs flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-amber-600" />
                  Pending
                </span>
              ) : (
                <span className="px-3.5 py-1.5 rounded-full text-xs font-black bg-slate-100 text-slate-600 border border-slate-200 shadow-2xs flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-slate-500" />
                  Incomplete
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Documents Checklist Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-800">
              Candidate Certificate & Verification Checklist
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Click on action buttons to upload, preview, verify or delete individual student files.
            </p>
          </div>
          <span className="text-xs font-bold text-slate-500 bg-slate-100 px-3 py-1 rounded-xl">
            {currentStudent.verifiedDocs} of {currentStudent.totalDocs} Verified
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200/80 bg-slate-50/80 text-[11px] font-black uppercase tracking-wider text-slate-400">
                <th className="py-3.5 pl-6 pr-3">Document Name & Type</th>
                <th className="py-3.5 px-3">Upload Status & File</th>
                <th className="py-3.5 px-3">Verification Status</th>
                <th className="py-3.5 pr-6 pl-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {currentStudent.documents.map((doc) => {
                const isUploaded = doc.uploadStatus === "Uploaded";
                const isVerified = doc.verificationStatus === "Verified";
                const isRejected = doc.verificationStatus === "Rejected";

                return (
                  <tr key={doc.id} className="hover:bg-slate-50/70 transition-colors group">
                    {/* Document Name */}
                    <td className="py-3.5 pl-6 pr-3 min-w-[240px]">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600 shrink-0">
                          <FileText className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900">
                              {doc.documentName}
                            </span>
                            {doc.required && (
                              <span className="px-1.5 py-0.2 text-[9px] font-bold rounded-md bg-rose-50 text-rose-600 border border-rose-200">
                                Required
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-slate-400 mt-0.5 block">
                            {doc.documentType}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Upload Status & File */}
                    <td className="py-3.5 px-3 min-w-[200px]">
                      {isUploaded ? (
                        <div>
                          <p className="font-mono text-xs font-semibold text-slate-800 truncate max-w-[200px]">
                            {doc.fileName || "Uploaded Document"}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            {doc.fileSize || "1.4 MB"} • {doc.uploadedAt ? new Date(doc.uploadedAt).toLocaleDateString("en-GB") : "Uploaded"}
                          </p>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400 italic flex items-center gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5 text-slate-300" />
                          Not yet uploaded
                        </span>
                      )}
                    </td>

                    {/* Verification Status */}
                    <td className="py-3.5 px-3 min-w-[170px]">
                      {isVerified ? (
                        <div>
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200">
                            <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                            Verified
                          </span>
                          {doc.verifiedBy && (
                            <p className="text-[10px] text-slate-400 mt-1">
                              By {doc.verifiedBy}
                            </p>
                          )}
                        </div>
                      ) : isRejected ? (
                        <div>
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 text-xs font-bold border border-rose-200">
                            <XCircle className="w-3.5 h-3.5 text-rose-600" />
                            Rejected
                          </span>
                          {doc.rejectionReason && (
                            <p className="text-[10px] text-rose-600 mt-1 truncate max-w-[180px]" title={doc.rejectionReason}>
                              {doc.rejectionReason}
                            </p>
                          )}
                        </div>
                      ) : isUploaded ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 text-xs font-bold border border-amber-200">
                          <Clock className="w-3.5 h-3.5 text-amber-600" />
                          Pending Review
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-500 text-xs font-medium">
                          Pending Upload
                        </span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 pr-6 pl-3 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* Preview / View */}
                        <button
                          onClick={() => setPreviewDoc(doc)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                          title="Preview Document"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        {/* Verify Button */}
                        {canVerifyDoc && isUploaded && !isVerified && (
                          <button
                            onClick={() => handleVerify(doc)}
                            className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-emerald-700 bg-emerald-50 hover:bg-emerald-100 font-bold text-xs transition-colors cursor-pointer border border-emerald-200/60"
                            title="Verify Document"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Verify</span>
                          </button>
                        )}

                        {/* Reject Button */}
                        {canRejectDoc && isUploaded && !isRejected && (
                          <button
                            onClick={() => setRejectDoc(doc)}
                            className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-rose-700 bg-rose-50 hover:bg-rose-100 font-bold text-xs transition-colors cursor-pointer border border-rose-200/60"
                            title="Reject Document"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        )}

                        {/* Upload / Re-upload Button */}
                        {canUploadDoc && (
                          <button
                            onClick={() => handleTriggerUpload(doc.id)}
                            disabled={uploadingDocId === doc.id}
                            className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-indigo-700 bg-indigo-50 hover:bg-indigo-100 font-bold text-xs transition-colors cursor-pointer border border-indigo-200/60 disabled:opacity-50"
                            title={isUploaded ? "Replace / Re-upload" : "Upload File"}
                          >
                            <UploadCloud className="w-3.5 h-3.5" />
                            <span>{isUploaded ? "Replace" : "Upload"}</span>
                          </button>
                        )}

                        {/* Download */}
                        {canDownloadDoc && isUploaded && doc.fileUrl && (
                          <a
                            href={doc.fileUrl}
                            download={doc.fileName || "document"}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
                            title="Download File"
                          >
                            <Download className="w-4 h-4" />
                          </a>
                        )}

                        {/* Delete */}
                        {canDeleteDoc && isUploaded && (
                          <button
                            onClick={() => setDeleteDoc(doc)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Delete / Reset File"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* In-app Document Preview Modal */}
      <DocumentPreviewModal
        document={previewDoc}
        isOpen={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        onVerify={handleVerify}
        onReject={(doc) => setRejectDoc(doc)}
      />

      {/* Reject Reason Modal */}
      <RejectDocumentModal
        document={rejectDoc}
        isOpen={Boolean(rejectDoc)}
        onClose={() => setRejectDoc(null)}
        onConfirm={handleRejectConfirm}
      />

      {/* Delete / Reset Confirmation Modal */}
      {deleteDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl border border-slate-100 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800">Remove Document File</h3>
              <p className="text-xs text-slate-500 mt-1">
                Are you sure you want to remove <span className="font-bold text-slate-700">"{deleteDoc.documentName}"</span> for {currentStudent.studentName}?
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                onClick={() => setDeleteDoc(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteConfirm}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-rose-600/20 cursor-pointer"
              >
                Confirm Remove
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Custom Document Modal */}
      {isAddDocOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-100 p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-800">Add Custom Document</h3>
            <form onSubmit={handleAddCustomDocument} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Document Name *
                </label>
                <input
                  type="text"
                  required
                  value={newDocName}
                  onChange={(e) => setNewDocName(e.target.value)}
                  placeholder="e.g. Caste Certificate, Income Certificate, Sports Quota"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Document Category
                </label>
                <select
                  value={newDocType}
                  onChange={(e) => setNewDocType(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-500"
                >
                  <option value="Certificate">Certificate</option>
                  <option value="Marksheet">Marksheet</option>
                  <option value="ID Proof">ID Proof</option>
                  <option value="Affidavit">Affidavit</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="chkReq"
                  checked={newDocRequired}
                  onChange={(e) => setNewDocRequired(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600"
                />
                <label htmlFor="chkReq" className="text-xs font-semibold text-slate-700 cursor-pointer">
                  Mandatory for admission approval
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddDocOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-md cursor-pointer"
                >
                  Add Document
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

