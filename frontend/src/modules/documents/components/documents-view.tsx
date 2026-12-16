"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  FileText,
  UploadCloud,
  CheckCircle,
  XCircle,
  Clock,
  AlertTriangle,
  Search,
  Filter,
  Download,
  Layers,
  ArrowRight,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  UserCheck,
  RefreshCw,
  FolderOpen,
} from "lucide-react";
import { toast } from "sonner";
import { useCRMStore } from "@/store/use-crm-store";
import { hasActionPermission } from "@/lib/use-permissions";
import { useSystemBranches } from "@/lib/use-system-branches";
import { resolveBranchName, matchBranchFilter } from "@/lib/branch-filter-utils";
import {
  StudentDocumentOverview,
  StudentDocumentsDetailView,
} from "./student-documents-detail-view";
import { DocumentCategoriesModal } from "./document-categories-modal";
import { StudentDocumentRecord } from "../types/document.types";

interface DocumentsViewProps {
  onViewChange?: (view: string) => void;
}

export function DocumentsView({ onViewChange }: DocumentsViewProps) {
  const user = useCRMStore((state) => state.user);
  const canExportDocs =
    hasActionPermission(user, "documents.export") ||
    hasActionPermission(user, "documents.download");
  const [students, setStudents] = useState<StudentDocumentOverview[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStudent, setSelectedStudent] = useState<StudentDocumentOverview | null>(null);

  // Filters
  const [activeTab, setActiveTab] = useState<
    "all" | "pending" | "rejected" | "incomplete" | "verified"
  >("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCourse, setSelectedCourse] = useState("All");
  const [selectedBatch, setSelectedBatch] = useState("All");
  const [selectedStatus, setSelectedStatus] = useState("All");

  const activePanel = useCRMStore((state) => state.activePanel);
  const selectedBranchId = useCRMStore((state) => state.selectedBranchId);
  const isSuperAdmin = activePanel === "SUPER_ADMIN" || Boolean((user?.designation || user?.roleTemplate || "").toLowerCase().includes("super"));
  const { branchNames } = useSystemBranches();

  const userBranchResolved = user?.branchName || user?.branch || user?.branchId || "";
  const defaultBranchFilter = !isSuperAdmin ? (resolveBranchName(userBranchResolved) || "All Branches") : "All Branches";
  const [branchFilter, setBranchFilter] = useState<string>(defaultBranchFilter);

  useEffect(() => {
    if (!isSuperAdmin) {
      setBranchFilter(resolveBranchName(userBranchResolved) || "All Branches");
      return;
    }
    if (!selectedBranchId || selectedBranchId === "branch-all" || selectedBranchId === "All Branches") {
      setBranchFilter("All Branches");
    } else {
      setBranchFilter(resolveBranchName(selectedBranchId));
    }
  }, [selectedBranchId, isSuperAdmin, userBranchResolved]);

  // Document Categories modal
  const [isCategoriesModalOpen, setIsCategoriesModalOpen] = useState(false);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Load real student documents data from admissions and students API/localStorage
  const loadRealData = async () => {
    setLoading(true);
    try {
      const token = useCRMStore.getState().token;
      const headers: Record<string, string> = {};
      if (token) headers["Authorization"] = `Bearer ${token}`;

      let admissionsList: any[] = [];

      // 1. Fetch from backend API
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/admissions`, { headers });
        if (res.ok) {
          const json = await res.json();
          if (json && json.data && Array.isArray(json.data)) {
            admissionsList = json.data;
          }
        }
      } catch (err) {
        console.warn("Backend admissions fetch error:", err);
      }

      // 2. Merge with localStorage admissions to ensure offline and recent records are captured
      if (typeof window !== "undefined") {
        try {
          const stored: any[] = JSON.parse(localStorage.getItem("system_admissions_list") || "[]");
          stored.forEach((item) => {
            const idx = admissionsList.findIndex(
              (a) => a.id === item.id || a.admissionNo === item.admissionNo
            );
            if (idx !== -1) {
              // merge latest documentsChecklist
              admissionsList[idx] = { ...admissionsList[idx], ...item };
            } else {
              admissionsList.push(item);
            }
          });
        } catch (e) {}
      }

      // 3. Filter out dummy default placeholder candidate if any
      admissionsList = admissionsList.filter((adm) => {
        if (!adm) return false;
        const name = (adm.studentName || "").toLowerCase().trim();
        const mobile = (adm.mobile || "").replace(/\D/g, "");
        if (
          name === "student" ||
          name === "candidate" ||
          name === "new student" ||
          (name === "student" && mobile === "9876543210")
        ) {
          return false;
        }
        return true;
      });

      // 4. Map into StudentDocumentOverview structure
      const mappedStudents: StudentDocumentOverview[] = admissionsList.map((adm, index) => {
        const checklist: any[] = adm.documentsChecklist || [
          { id: "doc-1", name: "10th Marks Card", type: "Marksheet", required: true, status: "Pending" },
          { id: "doc-2", name: "12th / PUC Marks Card", type: "Marksheet", required: true, status: "Pending" },
          { id: "doc-3", name: "Transfer Certificate (TC)", type: "Certificate", required: true, status: "Pending" },
          { id: "doc-4", name: "Aadhaar Card Copy", type: "ID Proof", required: true, status: "Pending" },
        ];

        const docs: StudentDocumentRecord[] = checklist.map((d) => {
          const isUploaded =
            d.uploadStatus === "Uploaded" ||
            Boolean(d.fileUrl) ||
            d.status === "Uploaded" ||
            d.status === "Verified";
          const uploadStatus: "Uploaded" | "Pending" = isUploaded ? "Uploaded" : "Pending";

          let verificationStatus: "Pending" | "Verified" | "Rejected" = "Pending";
          if (d.verificationStatus === "Verified" || d.status === "Verified") {
            verificationStatus = "Verified";
          } else if (d.verificationStatus === "Rejected" || d.status === "Rejected") {
            verificationStatus = "Rejected";
          } else {
            verificationStatus = "Pending";
          }

          return {
            id: `${adm.id}__${d.id}`,
            admissionId: adm.id,
            admissionNo: adm.admissionNo,
            studentId: adm.studentId,
            studentName: adm.studentName,
            fatherName: adm.fatherName,
            mobile: adm.mobile || "",
            email: adm.email,
            course: adm.course || "General",
            batch: adm.batch,
            branch: adm.branch || "V-TECH SOLUTIONS",
            documentType: d.type || "Certificate",
            documentName: d.name,
            fileName: d.fileName || (d.fileUrl ? `${d.name.toLowerCase().replace(/\s+/g, "_")}.pdf` : undefined),
            fileUrl: d.fileUrl,
            fileSize: d.fileSize || (isUploaded ? "1.4 MB" : undefined),
            fileType: d.fileName?.endsWith(".pdf") ? "pdf" : "image",
            required: Boolean(d.required),
            uploadStatus,
            verificationStatus,
            uploadedAt: d.uploadedAt,
            verifiedBy: d.verifiedBy,
            verifiedAt: d.verifiedAt,
            rejectionReason: d.rejectionReason,
            notes: d.notes,
            source: "ADMISSION",
          };
        });

        const totalDocs = docs.length;
        const uploadedDocs = docs.filter((d) => d.uploadStatus === "Uploaded").length;
        const verifiedDocs = docs.filter((d) => d.verificationStatus === "Verified").length;
        const rejectedDocs = docs.filter((d) => d.verificationStatus === "Rejected").length;
        const completionRate = totalDocs > 0 ? Math.round((uploadedDocs / totalDocs) * 100) : 0;

        let status: "Pending" | "Verified" | "Incomplete" | "Rejected" = "Pending";
        if (rejectedDocs > 0) {
          status = "Rejected";
        } else if (verifiedDocs === totalDocs && totalDocs > 0) {
          status = "Verified";
        } else if (uploadedDocs < totalDocs) {
          status = "Incomplete";
        } else {
          status = "Pending";
        }

        return {
          id: adm.id,
          studentName: adm.studentName || "Student",
          admissionNo: adm.admissionNo || "ADM-2026-0000",
          mobile: adm.mobile || "",
          email: adm.email,
          course: adm.course || "BCA",
          batch: adm.batch || (adm.academicYear ? adm.academicYear : "2026–2029"),
          branch: adm.branch || "V-TECH SOLUTIONS",
          totalDocs,
          uploadedDocs,
          verifiedDocs,
          rejectedDocs,
          completionRate,
          status,
          documents: docs,
          rawAdmission: adm,
        };
      });

      setStudents(mappedStudents);

      // If viewing a detail page, keep selected student synchronized
      if (selectedStudent) {
        const updatedSelected = mappedStudents.find((s) => s.id === selectedStudent.id);
        if (updatedSelected) setSelectedStudent(updatedSelected);
      }
    } catch (err) {
      console.error("Failed to load student documents:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRealData();

    const handleSync = () => loadRealData();
    window.addEventListener("admissions_updated", handleSync);
    window.addEventListener("documents_updated", handleSync);
    return () => {
      window.removeEventListener("admissions_updated", handleSync);
      window.removeEventListener("documents_updated", handleSync);
    };
  }, []);

  // Branch Scoped Students
  const branchScopedStudents = useMemo(() => {
    return students.filter((s) => matchBranchFilter(s.branch, branchFilter, (s as any).rawAdmission?.branchId));
  }, [students, branchFilter]);

  // Summary Metrics calculated from actual student data
  const metrics = useMemo(() => {
    const totalStudents = branchScopedStudents.length;
    let allDocuments = 0;
    let verifiedCount = 0;
    let rejectedCount = 0;
    let pendingUploadCount = 0;
    let notVerifiedCount = 0;

    branchScopedStudents.forEach((s) => {
      allDocuments += s.totalDocs;
      verifiedCount += s.verifiedDocs;
      rejectedCount += s.rejectedDocs;
      pendingUploadCount += s.totalDocs - s.uploadedDocs;
      notVerifiedCount += s.uploadedDocs - s.verifiedDocs;
    });

    const verifiedPct = allDocuments > 0 ? ((verifiedCount / allDocuments) * 100).toFixed(1) : "0.0";
    const notVerifiedPct = allDocuments > 0 ? ((notVerifiedCount / allDocuments) * 100).toFixed(1) : "0.0";
    const rejectedPct = allDocuments > 0 ? ((rejectedCount / allDocuments) * 100).toFixed(1) : "0.0";
    const pendingActionCount = notVerifiedCount + pendingUploadCount;
    const pendingActionPct = allDocuments > 0 ? ((pendingActionCount / allDocuments) * 100).toFixed(1) : "0.0";

    return {
      totalStudents,
      allDocuments,
      verifiedCount,
      verifiedPct,
      notVerifiedCount,
      notVerifiedPct,
      rejectedCount,
      rejectedPct,
      pendingActionCount,
      pendingActionPct,
    };
  }, [branchScopedStudents]);

  // Tab counts
  const tabCounts = useMemo(() => {
    return {
      all: branchScopedStudents.length,
      pending: branchScopedStudents.filter((s) => s.status === "Pending").length,
      rejected: branchScopedStudents.filter((s) => s.status === "Rejected").length,
      incomplete: branchScopedStudents.filter((s) => s.status === "Incomplete").length,
      verified: branchScopedStudents.filter((s) => s.status === "Verified").length,
    };
  }, [branchScopedStudents]);

  // Distinct courses & batches for dropdowns
  const coursesList = useMemo(() => {
    const set = new Set<string>();
    branchScopedStudents.forEach((s) => {
      if (s.course) set.add(s.course);
    });
    return Array.from(set);
  }, [branchScopedStudents]);

  const batchesList = useMemo(() => {
    const set = new Set<string>();
    branchScopedStudents.forEach((s) => {
      if (s.batch) set.add(s.batch);
    });
    return Array.from(set);
  }, [branchScopedStudents]);

  // Filtered Students List
  const filteredStudents = useMemo(() => {
    return branchScopedStudents.filter((s) => {
      // 1. Tab filter
      if (activeTab === "pending" && s.status !== "Pending") return false;
      if (activeTab === "rejected" && s.status !== "Rejected") return false;
      if (activeTab === "incomplete" && s.status !== "Incomplete") return false;
      if (activeTab === "verified" && s.status !== "Verified") return false;

      // 2. Search query (Student Name, Admission No, Mobile)
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const match =
          s.studentName.toLowerCase().includes(q) ||
          s.admissionNo.toLowerCase().includes(q) ||
          s.mobile.includes(q) ||
          s.course.toLowerCase().includes(q);
        if (!match) return false;
      }

      // 3. Course filter
      if (selectedCourse !== "All" && s.course !== selectedCourse) return false;

      // 4. Batch filter
      if (selectedBatch !== "All" && s.batch !== selectedBatch) return false;

      // 5. Status dropdown filter
      if (selectedStatus !== "All" && s.status !== selectedStatus) return false;

      return true;
    });
  }, [branchScopedStudents, activeTab, searchQuery, selectedCourse, selectedBatch, selectedStatus]);

  // Export to CSV
  const handleExportCSV = () => {
    if (students.length === 0) {
      toast.error("No student document records to export");
      return;
    }

    const headers = [
      "#",
      "Student Name",
      "Mobile",
      "Admission No",
      "Course",
      "Batch",
      "Branch",
      "Total Documents",
      "Uploaded Documents",
      "Verified Documents",
      "Completion %",
      "Status",
    ];

    const rows = filteredStudents.map((s, i) => [
      i + 1,
      `"${s.studentName}"`,
      `"${s.mobile}"`,
      s.admissionNo,
      `"${s.course}"`,
      `"${s.batch || ""}"`,
      `"${s.branch}"`,
      s.totalDocs,
      s.uploadedDocs,
      s.verifiedDocs,
      `${s.completionRate}%`,
      s.status,
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Student_Documents_Export_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Student documents exported successfully!");
  };

  // Helper avatar background colors matching KR, AR, SS, MK, NS in screenshot
  const getAvatarColors = (index: number) => {
    const palettes = [
      "bg-purple-100 text-purple-700",
      "bg-blue-100 text-blue-700",
      "bg-sky-100 text-sky-700",
      "bg-indigo-100 text-indigo-700",
      "bg-pink-100 text-pink-700",
      "bg-emerald-100 text-emerald-700",
    ];
    return palettes[index % palettes.length];
  };

  // Synchronize URL search params with Student Document Workspace
  const handleOpenStudentDocs = (student: StudentDocumentOverview) => {
    setSelectedStudent(student);
    if (typeof window !== "undefined") {
      const targetParam = student.admissionNo || (student as any).studentId || student.id;
      const url = new URL(window.location.href);
      url.searchParams.set("id", targetParam);
      window.history.pushState({ studentId: targetParam }, "", url.toString());
    }
  };

  const handleCloseStudentDocs = () => {
    setSelectedStudent(null);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.delete("id");
      window.history.pushState({}, "", url.pathname);
    }
  };

  // Restore document workspace from URL search params on mount / page refresh
  useEffect(() => {
    if (typeof window === "undefined" || students.length === 0) return;
    const searchParams = new URLSearchParams(window.location.search);
    const targetId = searchParams.get("id");
    if (targetId && !selectedStudent) {
      const match = students.find(
        (s) =>
          s.id === targetId ||
          s.admissionNo?.toLowerCase() === targetId.toLowerCase() ||
          (s as any).studentId?.toLowerCase() === targetId.toLowerCase()
      );
      if (match) {
        setSelectedStudent(match);
      }
    }
  }, [students, selectedStudent]);

  // Handle browser Back/Forward navigation (popstate)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const handlePopState = () => {
      const searchParams = new URLSearchParams(window.location.search);
      const targetId = searchParams.get("id");
      if (!targetId) {
        setSelectedStudent(null);
      } else if (students.length > 0) {
        const match = students.find(
          (s) =>
            s.id === targetId ||
            s.admissionNo?.toLowerCase() === targetId.toLowerCase() ||
            (s as any).studentId?.toLowerCase() === targetId.toLowerCase()
        );
        setSelectedStudent(match || null);
      }
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [students]);

  // If a student is selected for detailed document management, render StudentDocumentsDetailView
  if (selectedStudent) {
    return (
      <div className="space-y-6 pb-20 w-full max-w-full min-w-0 animate-in fade-in duration-150">
        <StudentDocumentsDetailView
          student={selectedStudent}
          onBack={handleCloseStudentDocs}
          onRefresh={loadRealData}
        />
      </div>
    );
  }

  return (
    <div className="h-full max-h-full flex flex-col space-y-3 p-3 sm:p-4 w-full max-w-full min-w-0 overflow-hidden bg-[#F8FAFC]">
      {/* Top Header */}
      <div className="shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Student Documents
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage, verify and organize student documents for admissions, courses and compliance.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {/* Document Categories Button */}
          <button
            onClick={() => setIsCategoriesModalOpen(true)}
            className="flex items-center gap-2 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/90 rounded-xl text-xs font-bold transition-all shadow-2xs cursor-pointer"
          >
            <Layers className="w-4 h-4 text-slate-600" />
            <span>Document Categories</span>
          </button>

          {/* Export Button */}
          {canExportDocs && (
            <button
              onClick={handleExportCSV}
              className="flex items-center gap-2 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/90 rounded-xl text-xs font-bold transition-all shadow-2xs cursor-pointer"
            >
              <Download className="w-4 h-4 text-slate-600" />
              <span>Export</span>
            </button>
          )}
        </div>
      </div>

      {/* Top 6 Summary Metric Cards (Compact & Uniform) */}
      <div className="shrink-0 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-2.5">
        {/* Card 1: Total Students */}
        <div className="bg-white px-3.5 py-2.5 rounded-xl border border-slate-200/80 shadow-2xs hover:shadow-xs transition-shadow flex flex-col justify-between">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-semibold text-slate-500 truncate">Total Students</span>
            <div className="h-6.5 w-6.5 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <UserCheck className="w-3.5 h-3.5" />
            </div>
          </div>
          <div>
            <p className="text-lg sm:text-xl font-black text-slate-900 tracking-tight leading-none mb-1">
              {metrics.totalStudents.toLocaleString()}
            </p>
            <span className="text-[10px] text-slate-400 font-medium truncate block">Enrolled roster</span>
          </div>
        </div>

        {/* Card 2: All Documents */}
        <div className="bg-white px-3.5 py-2.5 rounded-xl border border-slate-200/80 shadow-2xs hover:shadow-xs transition-shadow flex flex-col justify-between">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-semibold text-slate-500 truncate">All Documents</span>
            <div className="h-6.5 w-6.5 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <FileText className="w-3.5 h-3.5" />
            </div>
          </div>
          <div>
            <p className="text-lg sm:text-xl font-black text-slate-900 tracking-tight leading-none mb-1">
              {metrics.allDocuments.toLocaleString()}
            </p>
            <span className="text-[10px] text-slate-400 font-medium truncate block">Submitted files</span>
          </div>
        </div>

        {/* Card 3: Verified */}
        <div className="bg-white px-3.5 py-2.5 rounded-xl border border-slate-200/80 shadow-2xs hover:shadow-xs transition-shadow flex flex-col justify-between">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-semibold text-slate-500 truncate">Verified</span>
            <div className="h-6.5 w-6.5 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <CheckCircle className="w-3.5 h-3.5" />
            </div>
          </div>
          <div>
            <p className="text-lg sm:text-xl font-black text-slate-900 tracking-tight leading-none mb-1">
              {metrics.verifiedCount.toLocaleString()}
            </p>
            <span className="text-[10px] font-bold text-emerald-600 block">
              {metrics.verifiedPct}%
            </span>
          </div>
        </div>

        {/* Card 4: Not Verified */}
        <div className="bg-white px-3.5 py-2.5 rounded-xl border border-slate-200/80 shadow-2xs hover:shadow-xs transition-shadow flex flex-col justify-between">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-semibold text-slate-500 truncate">Not Verified</span>
            <div className="h-6.5 w-6.5 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Clock className="w-3.5 h-3.5" />
            </div>
          </div>
          <div>
            <p className="text-lg sm:text-xl font-black text-slate-900 tracking-tight leading-none mb-1">
              {metrics.notVerifiedCount.toLocaleString()}
            </p>
            <span className="text-[10px] font-bold text-amber-600 block">
              {metrics.notVerifiedPct}%
            </span>
          </div>
        </div>

        {/* Card 5: Rejected */}
        <div className="bg-white px-3.5 py-2.5 rounded-xl border border-slate-200/80 shadow-2xs hover:shadow-xs transition-shadow flex flex-col justify-between">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-semibold text-slate-500 truncate">Rejected</span>
            <div className="h-6.5 w-6.5 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
              <XCircle className="w-3.5 h-3.5" />
            </div>
          </div>
          <div>
            <p className="text-lg sm:text-xl font-black text-slate-900 tracking-tight leading-none mb-1">
              {metrics.rejectedCount.toLocaleString()}
            </p>
            <span className="text-[10px] font-bold text-rose-600 block">
              {metrics.rejectedPct}%
            </span>
          </div>
        </div>

        {/* Card 6: Pending Action */}
        <div className="bg-white px-3.5 py-2.5 rounded-xl border border-slate-200/80 shadow-2xs hover:shadow-xs transition-shadow flex flex-col justify-between">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-semibold text-slate-500 truncate">Pending Action</span>
            <div className="h-6.5 w-6.5 rounded-lg bg-[#F0EFFF] text-[#635BDB] flex items-center justify-center shrink-0">
              <UploadCloud className="w-3.5 h-3.5" />
            </div>
          </div>
          <div>
            <p className="text-lg sm:text-xl font-black text-slate-900 tracking-tight leading-none mb-1">
              {metrics.pendingActionCount.toLocaleString()}
            </p>
            <span className="text-[10px] font-bold text-[#635BDB] block">
              {metrics.pendingActionPct}%
            </span>
          </div>
        </div>
      </div>

      {/* Status Filter Tabs (All Students, With Pending Documents, etc.) */}
      <div className="shrink-0 flex items-center gap-2 overflow-x-auto overflow-y-hidden scrollbar-none [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] py-1 text-xs">
        <button
          onClick={() => setActiveTab("all")}
          className={`flex items-center gap-2 px-4 py-2 rounded-full font-bold transition-all shrink-0 cursor-pointer ${
            activeTab === "all"
              ? "bg-[#635BDB] text-white shadow-xs"
              : "bg-white text-slate-700 hover:bg-slate-100 border border-slate-200/70"
          }`}
        >
          <span>All Students</span>
          <span
            className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
              activeTab === "all" ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
            }`}
          >
            {tabCounts.all}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("pending")}
          className={`flex items-center gap-2 px-4 py-2 rounded-full font-bold transition-all shrink-0 cursor-pointer ${
            activeTab === "pending"
              ? "bg-[#635BDB] text-white shadow-xs"
              : "bg-white text-slate-700 hover:bg-slate-100 border border-slate-200/70"
          }`}
        >
          <span>With Pending Documents</span>
          <span
            className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
              activeTab === "pending" ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
            }`}
          >
            {tabCounts.pending}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("rejected")}
          className={`flex items-center gap-2 px-4 py-2 rounded-full font-bold transition-all shrink-0 cursor-pointer ${
            activeTab === "rejected"
              ? "bg-[#635BDB] text-white shadow-xs"
              : "bg-white text-slate-700 hover:bg-slate-100 border border-slate-200/70"
          }`}
        >
          <span>With Rejected Documents</span>
          <span
            className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
              activeTab === "rejected" ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
            }`}
          >
            {tabCounts.rejected}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("incomplete")}
          className={`flex items-center gap-2 px-4 py-2 rounded-full font-bold transition-all shrink-0 cursor-pointer ${
            activeTab === "incomplete"
              ? "bg-[#635BDB] text-white shadow-xs"
              : "bg-white text-slate-700 hover:bg-slate-100 border border-slate-200/70"
          }`}
        >
          <span>Incomplete</span>
          <span
            className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
              activeTab === "incomplete" ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
            }`}
          >
            {tabCounts.incomplete}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("verified")}
          className={`flex items-center gap-2 px-4 py-2 rounded-full font-bold transition-all shrink-0 cursor-pointer ${
            activeTab === "verified"
              ? "bg-[#635BDB] text-white shadow-xs"
              : "bg-white text-slate-700 hover:bg-slate-100 border border-slate-200/70"
          }`}
        >
          <span>Verified (All)</span>
          <span
            className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
              activeTab === "verified" ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
            }`}
          >
            {tabCounts.verified}
          </span>
        </button>
      </div>

      {/* Search & Filter Controls Row */}
      <div className="shrink-0 flex flex-col md:flex-row items-center gap-2.5">
        {/* Search input */}
        <div className="relative flex-1 w-full">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Student Name, Admission No., Mobile.."
            className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200/90 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 shadow-2xs transition-all"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        {/* Branch Filter (Super Admin) */}
        {isSuperAdmin && (
          <select
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            className="w-full md:w-auto px-3 py-2 bg-white border border-slate-200/90 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-indigo-500 shadow-2xs cursor-pointer"
          >
            <option value="All Branches">Branch (All)</option>
            {branchNames.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        )}

        {/* Course Filter */}
        <select
          value={selectedCourse}
          onChange={(e) => setSelectedCourse(e.target.value)}
          className="w-full md:w-auto px-3 py-2 bg-white border border-slate-200/90 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-indigo-500 shadow-2xs cursor-pointer"
        >
          <option value="All">Course (All)</option>
          {coursesList.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        {/* Batch Filter */}
        <select
          value={selectedBatch}
          onChange={(e) => setSelectedBatch(e.target.value)}
          className="w-full md:w-auto px-3 py-2 bg-white border border-slate-200/90 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-indigo-500 shadow-2xs cursor-pointer"
        >
          <option value="All">Batch (All)</option>
          {batchesList.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>

        {/* Document Status Filter */}
        <select
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value)}
          className="w-full md:w-auto px-3 py-2 bg-white border border-slate-200/90 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-indigo-500 shadow-2xs cursor-pointer"
        >
          <option value="All">Document Status (All)</option>
          <option value="Verified">Verified</option>
          <option value="Pending">Pending</option>
          <option value="Incomplete">Incomplete</option>
          <option value="Rejected">Rejected</option>
        </select>

        {/* Advanced Button */}
        <button
          onClick={() => {
            // Reset filters to show full list
            setSearchQuery("");
            setSelectedCourse("All");
            setSelectedBatch("All");
            setSelectedStatus("All");
            setActiveTab("all");
            toast.info("Filters reset to default view");
          }}
          className="w-full md:w-auto flex items-center justify-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200/90 rounded-xl text-xs font-bold text-slate-700 shadow-2xs transition-all cursor-pointer"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
          <span>Advanced</span>
        </button>
      </div>

      {/* Main Student Documents Table */}
      <div className="flex-1 min-h-0 bg-white rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col overflow-hidden">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center space-y-3">
            <div className="w-8 h-8 border-3 border-indigo-600/30 border-t-blue-600 rounded-full animate-spin" />
            <p className="text-xs font-bold text-slate-500">Loading student documents...</p>
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="py-20 flex flex-col items-center justify-center space-y-3 text-center p-6">
            <div className="p-4 rounded-3xl bg-slate-100 text-slate-400">
              <FolderOpen className="w-10 h-10" />
            </div>
            <h3 className="text-base font-bold text-slate-800">No Student Records Found</h3>
            <p className="text-xs text-slate-500 max-w-sm">
              {searchQuery || selectedCourse !== "All" || activeTab !== "all"
                ? "No students match your filter criteria. Try adjusting or resetting the filters."
                : "No students or admission records are currently registered."}
            </p>
          </div>
        ) : (
          <div className="flex-1 min-h-0 overflow-y-auto overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 z-10 bg-slate-50 border-b border-slate-200/80 shadow-xs">
                <tr className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                  <th className="py-3.5 pl-6 pr-2 w-10">#</th>
                  <th className="py-3.5 px-3">STUDENT</th>
                  <th className="py-3.5 px-3">ADMISSION NO.</th>
                  <th className="py-3.5 px-3">COURSE & BATCH</th>
                  <th className="py-3.5 px-3">DOCUMENTS</th>
                  <th className="py-3.5 px-3">COMPLETION</th>
                  <th className="py-3.5 px-3">STATUS</th>
                  <th className="py-3.5 pr-6 pl-3 text-right">ACTIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredStudents
                  .slice((currentPage - 1) * pageSize, currentPage * pageSize)
                  .map((student, index) => {
                    const rowNumber = (currentPage - 1) * pageSize + index + 1;
                    const initials = student.studentName
                      .split(" ")
                      .map((n) => n[0])
                      .slice(0, 2)
                      .join("")
                      .toUpperCase();

                    return (
                      <tr
                        key={student.id}
                        className="hover:bg-slate-50/80 transition-colors group"
                      >
                        {/* # */}
                        <td className="py-4 pl-6 pr-2 font-bold text-slate-400 text-xs">
                          {rowNumber}
                        </td>

                        {/* STUDENT */}
                        <td className="py-4 px-3 min-w-[180px]">
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-8 h-8 rounded-full font-bold text-xs flex items-center justify-center shrink-0 ${getAvatarColors(
                                index
                              )}`}
                            >
                              {initials}
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-slate-900 truncate">
                                {student.studentName}
                              </p>
                              <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                                {student.mobile}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* ADMISSION NO. */}
                        <td className="py-4 px-3 min-w-[140px] font-mono font-semibold text-slate-700">
                          {student.admissionNo}
                        </td>

                        {/* COURSE & BATCH */}
                        <td className="py-4 px-3 min-w-[180px]">
                          <div>
                            <span className="font-bold text-slate-800 block">
                              {student.course}
                            </span>
                            <span className="text-[11px] text-slate-400 font-medium">
                              ({student.batch || "2026–2029"})
                            </span>
                          </div>
                        </td>

                        {/* DOCUMENTS */}
                        <td className="py-4 px-3 min-w-[100px]">
                          <div className="flex items-center gap-1.5 font-bold text-slate-700">
                            <FileText className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                            <span>
                              {student.uploadedDocs} / {student.totalDocs}
                            </span>
                          </div>
                        </td>

                        {/* COMPLETION */}
                        <td className="py-4 px-3 min-w-[130px]">
                          <div>
                            <span className="text-[11px] font-bold text-emerald-700 block mb-1">
                              {student.completionRate}%
                            </span>
                            <div className="w-24 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                              <div
                                className="bg-emerald-500 h-1.5 rounded-full transition-all duration-300"
                                style={{ width: `${student.completionRate}%` }}
                              />
                            </div>
                          </div>
                        </td>

                        {/* STATUS */}
                        <td className="py-4 px-3 min-w-[110px]">
                          {student.status === "Verified" ? (
                            <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              Verified
                            </span>
                          ) : student.status === "Rejected" ? (
                            <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                              Rejected
                            </span>
                          ) : student.status === "Pending" ? (
                            <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                              Pending
                            </span>
                          ) : (
                            <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-rose-50 text-rose-600 border border-rose-100">
                              Incomplete
                            </span>
                          )}
                        </td>

                        {/* ACTIONS: Manage Documents -> */}
                        <td className="py-4 pr-6 pl-3 text-right whitespace-nowrap">
                          <button
                            onClick={() => handleOpenStudentDocs(student)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-indigo-500 hover:bg-indigo-50 text-indigo-600 text-xs font-bold transition-all shadow-2xs hover:shadow-xs cursor-pointer group/btn"
                          >
                            <span>Manage Documents</span>
                            <ArrowRight className="w-3.5 h-3.5 group-hover/btn:translate-x-0.5 transition-transform" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        )}

        {/* Footer: Showing 1-X of Y students & Pagination */}
        {filteredStudents.length > 0 && (
          <div className="shrink-0 px-6 py-3.5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500 font-medium bg-slate-50/50">
            <div>
              Showing {Math.min((currentPage - 1) * pageSize + 1, filteredStudents.length)}–
              {Math.min(currentPage * pageSize, filteredStudents.length)} of{" "}
              <span className="font-bold text-slate-800">
                {filteredStudents.length.toLocaleString()}
              </span>{" "}
              students
            </div>

            {/* Pagination Controls */}
            <div className="flex items-center gap-1 self-center sm:self-auto">
              <button
                onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                disabled={currentPage === 1}
                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>

              {Array.from(
                { length: Math.ceil(filteredStudents.length / pageSize) },
                (_, i) => i + 1
              ).map((page) => (
                <button
                  key={page}
                  onClick={() => setCurrentPage(page)}
                  className={`w-7 h-7 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    currentPage === page
                      ? "bg-indigo-600 text-white shadow-2xs"
                      : "bg-white border border-slate-200 hover:bg-slate-50 text-slate-700"
                  }`}
                >
                  {page}
                </button>
              ))}

              <button
                onClick={() =>
                  setCurrentPage((p) =>
                    Math.min(p + 1, Math.ceil(filteredStudents.length / pageSize))
                  )
                }
                disabled={currentPage >= Math.ceil(filteredStudents.length / pageSize)}
                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Document Categories Modal */}
      <DocumentCategoriesModal
        isOpen={isCategoriesModalOpen}
        onClose={() => setIsCategoriesModalOpen(false)}
      />
    </div>
  );
}
