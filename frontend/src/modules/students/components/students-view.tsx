"use client";

import React, { useState, useEffect } from "react";
import {
  Users,
  UserPlus,
  Search,
  Filter,
  Download,
  Eye,
  Award,
  CreditCard,
  Printer,
  BarChart3,
  GraduationCap,
  Calendar,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  Building,
  UserCheck
} from "lucide-react";
import { mockStudents, StudentRecord, StudentStatus } from "@/mock/student-mock";
import { StudentProfileWorkspace } from "./student-profile-workspace";
import { RegisterStudentModal } from "./register-student-modal";
import { UserAvatar } from "@/components/common/user-avatar";
import { useCRMStore } from "@/store/use-crm-store";
import { hasActionPermission } from "@/lib/use-permissions";
import { useSystemBranches } from "@/lib/use-system-branches";
import { toast } from "sonner";
import { downloadCsv } from "@/lib/export-csv";
import { resolveBranchName, matchBranchFilter } from "@/lib/branch-filter-utils";

interface StudentsViewProps {
  onViewChange?: (view: string) => void;
}

export function StudentsView({ onViewChange }: StudentsViewProps) {
  const activePanel = useCRMStore((state) => state.activePanel);
  const selectedBranchId = useCRMStore((state) => state.selectedBranchId);
  const user = useCRMStore((state) => state.user);
  const { branchNames } = useSystemBranches();
  const isSuperAdmin = activePanel === "SUPER_ADMIN" || Boolean((user?.designation || user?.roleTemplate || "").toLowerCase().includes("super"));

  const loadStudentsData = (): StudentRecord[] => {
    if (typeof window === "undefined") return [];
    try {
      const stored: StudentRecord[] = JSON.parse(localStorage.getItem("system_students_list") || "[]");
      const dummyNames = ["rohan verma", "ananya sharma", "karthik raja", "sneha patel", "pooja hegde"];
      const dummyIds = ["std-101", "std-102", "std-103", "std-104", "std-105"];

      const seenStudentIds = new Set<string>();
      const seenAdmissionNos = new Set<string>();
      const combined: StudentRecord[] = [];

      stored.forEach((item: any) => {
        if (!item) return;
        const name = (item.name || item.studentName || "").toLowerCase();
        const id = (item.id || item.studentId || "").toLowerCase();
        if (dummyIds.includes(id) || dummyNames.some((dn) => name.includes(dn))) return;

        if (item.studentId) seenStudentIds.add(String(item.studentId).toLowerCase());
        if (item.admissionNo) seenAdmissionNos.add(String(item.admissionNo).toLowerCase());
        combined.push(item);
      });

      let hasNewStudent = false;

      // Auto-discover enrolled/completed admissions
      try {
        const admissionsStored: any[] = JSON.parse(localStorage.getItem("system_admissions_list") || "[]");
        admissionsStored.forEach((adm) => {
          if (!adm) return;
          const statusStr = String(adm.status || "");
          const isEnrolled = statusStr === "Completed" || statusStr === "Approved" || Boolean(adm.studentId);
          if (!isEnrolled) return;

          const stdId = adm.studentId ? String(adm.studentId).toLowerCase() : "";
          const admNo = adm.admissionNo ? String(adm.admissionNo).toLowerCase() : "";

          if ((stdId && seenStudentIds.has(stdId)) || (admNo && seenAdmissionNos.has(admNo))) {
            return;
          }

          const generatedStudentId = adm.studentId || `STD-2026-${Math.floor(1000 + Math.random() * 9000)}`;
          const courseCode = (adm.course || "CS").replace(/[^a-zA-Z]/g, "").slice(0, 2).toUpperCase() || "CS";
          const newStudent: StudentRecord = {
            id: `std-${adm.id || Date.now()}`,
            studentId: generatedStudentId,
            admissionNo: adm.admissionNo,
            rollNo: `26${courseCode}${Math.floor(10 + Math.random() * 89)}`,
            name: adm.studentName,
            fatherName: adm.fatherName || (adm as any).parentName || "",
            motherName: adm.motherName || "",
            photoUrl: adm.photoUrl || "",
            mobile: adm.mobile || "",
            whatsapp: adm.whatsapp || adm.mobile || "",
            email: adm.email || "",
            gender: adm.gender || "Male",
            dob: adm.dob || "",
            address: adm.address || "",
            city: adm.city || "",
            state: adm.state || "",
            pincode: adm.pincode || "",
            emergencyContact: adm.mobile || "",
            course: adm.course || "",
            specialization: adm.specialization || "",
            batch: adm.batch || "",
            academicYear: adm.academicYear || "",
            section: "",
            medium: adm.medium || "English",
            joiningDate: adm.joiningDate || new Date().toISOString().split("T")[0],
            branch: adm.branch || "V-TECH SOLUTIONS",
            attendancePct: 100,
            status: "Active",
            totalFee: adm.totalFee || 0,
            paidAmount: adm.paidAmount || 0,
            pendingAmount: adm.pendingAmount || 0,
            feeStatus: adm.feeStatus || "Partial",
            installments: adm.installments || [],
            documents: (adm.documentsChecklist || []).map((d: any) => ({
              id: d.id,
              name: d.name,
              type: d.type,
              status: d.status === "Verified" ? "Verified" : "Uploaded",
              uploadedAt: d.uploadedAt || new Date().toLocaleDateString("en-GB"),
              fileUrl: d.fileUrl,
              verifiedBy: d.verifiedBy || "Admission Office",
            })),
            activityLogs: [
              {
                id: `log-${Date.now()}`,
                user: "Admission Cell",
                action: `Enrolled Student Profile (${generatedStudentId})`,
                date: new Date().toLocaleDateString("en-GB"),
                time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
              }
            ]
          };

          combined.unshift(newStudent);
          if (stdId) seenStudentIds.add(stdId);
          if (admNo) seenAdmissionNos.add(admNo);
          hasNewStudent = true;
        });
      } catch (e) {}

      if (hasNewStudent) {
        try {
          localStorage.setItem("system_students_list", JSON.stringify(combined));
        } catch (e) {}
      }

      return combined;
    } catch (e) {
      return [];
    }
  };

  const [studentsList, setStudentsList] = useState<StudentRecord[]>(loadStudentsData);

  React.useEffect(() => {
    const fetchBackendStudents = async () => {
      try {
        const token = useCRMStore.getState().token;
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
        };
        if (token) {
          headers["Authorization"] = `Bearer ${token}`;
        }
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/students`, {
          method: "GET",
          headers,
        }).catch(() => null);
        if (res && res.ok) {
          const json = await res.json().catch(() => null);
          if (json && json.success && Array.isArray(json.data)) {
            const apiItems: StudentRecord[] = json.data;
            setStudentsList((prev) => {
              const seen = new Set<string>();
              const merged: StudentRecord[] = [];
              apiItems.forEach((item) => {
                if (item.studentId && !seen.has(item.studentId)) {
                  seen.add(item.studentId);
                  merged.push(item);
                }
              });
              try {
                localStorage.setItem("system_students_list", JSON.stringify(merged));
              } catch (e) {}

              return merged;
            });
          }
        }
      } catch (e) {
        console.warn("Backend students fetch failed:", e);
      }
    };

    fetchBackendStudents();

    const handleSync = () => {
      setStudentsList(loadStudentsData());
      fetchBackendStudents();
    };
    window.addEventListener("students_updated", handleSync);
    window.addEventListener("admissions_updated", handleSync);
    window.addEventListener("storage", handleSync);
    window.addEventListener("focus", handleSync);

    const intervalTimer = setInterval(() => {
      fetchBackendStudents();
    }, 15000);

    return () => {
      window.removeEventListener("students_updated", handleSync);
      window.removeEventListener("admissions_updated", handleSync);
      window.removeEventListener("storage", handleSync);
      window.removeEventListener("focus", handleSync);
      clearInterval(intervalTimer);
    };
  }, []);

  const organizations = useCRMStore((state) => state.organizations);

  const [selectedStatusTab, setSelectedStatusTab] = useState<string>("All Students");
  const [searchQuery, setSearchQuery] = useState("");

  // Listen for universal topbar search selection
  React.useEffect(() => {
    const handleStudentSearchSelect = (e: any) => {
      const q = e?.detail?.name || e?.detail?.studentName || e?.detail?.rollNo || e?.detail?.studentId || "";
      if (q) setSearchQuery(q);
    };
    const cached = typeof window !== "undefined" ? sessionStorage.getItem("crm_active_student_search") : null;
    if (cached) {
      setSearchQuery(cached);
      sessionStorage.removeItem("crm_active_student_search");
    }
    window.addEventListener("crm_student_search_selected", handleStudentSearchSelect);
    return () => window.removeEventListener("crm_student_search_selected", handleStudentSearchSelect);
  }, []);
  
  // Branch Filter State: Super Admin can pick any branch; Branch Admin is locked to their active branch.
  const isBranchAdmin = activePanel === "BRANCH_ADMIN";
  const defaultBranchFilter = isBranchAdmin ? (user?.branch || "VVFGC") : "All Branches";
  const [selectedBranchFilter, setSelectedBranchFilter] = useState<string>(defaultBranchFilter);

  React.useEffect(() => {
    if (isBranchAdmin) {
      const bName = user?.branchName || user?.branch || user?.branchId || "VVFGC";
      setSelectedBranchFilter(resolveBranchName(bName));
      return;
    }
    if (!selectedBranchId || selectedBranchId === "branch-all" || selectedBranchId === "All Branches") {
      setSelectedBranchFilter("All Branches");
    } else {
      setSelectedBranchFilter(resolveBranchName(selectedBranchId));
    }
  }, [selectedBranchId, isBranchAdmin, user]);

  const [selectedStudentForWorkspace, setSelectedStudentForWorkspace] = useState<StudentRecord | null>(null);
  const [showRegisterModal, setShowRegisterModal] = useState(false);

  const matchBranch = (b1?: string, b2?: string, bId?: string) => {
    return matchBranchFilter(b1, b2, bId);
  };

  const branchScopedStudents = studentsList.filter((student) =>
    matchBranch(student.branch, selectedBranchFilter, (student as any).branchId)
  );

  // Status Counts
  const tabCounts = {
    "All Students": branchScopedStudents.length,
    Active: branchScopedStudents.filter((s) => (s.status as string) === "Active").length,
    Graduated: branchScopedStudents.filter((s) => (s.status as string) === "Graduated").length,
    Suspended: branchScopedStudents.filter((s) => (s.status as string) === "Suspended" || (s as any).status === "Inactive").length,
    "Dropped Out": branchScopedStudents.filter((s) => (s.status as string) === "Dropped Out").length
  };

  // Branch-Based Filtering Logic
  const filteredStudents = branchScopedStudents.filter((student) => {
    // 2. Status Tab check
    let matchesStatus = true;
    if (selectedStatusTab !== "All Students") {
      matchesStatus = (student.status as string) === selectedStatusTab;
    }

    // 3. Search Query check
    const matchesSearch =
      student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.studentId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.rollNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.mobile.includes(searchQuery) ||
      student.email.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesStatus && matchesSearch;
  });

  const handleUpdateStudent = (updated: StudentRecord) => {
    setStudentsList((prev) => {
      const newList = prev.map((item) => (item.id === updated.id ? updated : item));
      try {
        localStorage.setItem("system_students_list", JSON.stringify(newList));
      } catch (e) {}
      return newList;
    });

    if (selectedStudentForWorkspace?.id === updated.id) {
      setSelectedStudentForWorkspace(updated);
    }

    // Bidirectional sync to Admissions and Finance in localStorage
    try {
      // 1. Sync to Admissions
      const admissionsStored: any[] = JSON.parse(localStorage.getItem("system_admissions_list") || "[]");
      const aIdx = admissionsStored.findIndex((a) => a.studentId === updated.studentId || a.admissionNo === updated.admissionNo);
      if (aIdx !== -1) {
        admissionsStored[aIdx] = {
          ...admissionsStored[aIdx],
          studentName: updated.name,
          fatherName: updated.fatherName,
          motherName: updated.motherName,
          photoUrl: updated.photoUrl,
          mobile: updated.mobile,
          whatsapp: updated.whatsapp,
          email: updated.email,
          gender: updated.gender,
          dob: updated.dob,
          address: updated.address,
          city: updated.city,
          state: updated.state,
          pincode: updated.pincode,
          course: updated.course,
          specialization: updated.specialization,
          batch: updated.batch,
          academicYear: updated.academicYear,
          joiningDate: updated.joiningDate,
          branch: updated.branch,
          totalFee: updated.totalFee,
          paidAmount: updated.paidAmount,
          pendingAmount: updated.pendingAmount,
          feeStatus: updated.feeStatus,
          installments: updated.installments,
          documentsChecklist: (updated.documents || []).map((doc) => ({
            id: doc.id,
            name: doc.name,
            type: doc.type,
            required: false,
            status: doc.status,
            uploadedAt: doc.uploadedAt,
            fileUrl: doc.fileUrl,
          })),
          activityLogs: (updated.activityLogs || []).map((log) => ({
            id: log.id,
            user: log.user,
            action: log.action,
            date: log.date,
            time: log.time,
            ipAddress: log.ipAddress,
          })),
        };
        localStorage.setItem("system_admissions_list", JSON.stringify(admissionsStored));
        window.dispatchEvent(new Event("admissions_updated"));
      }

      // 2. Sync to Finance
      const paymentsStored: any[] = JSON.parse(localStorage.getItem("system_finance_payments") || "[]");
      const pIdx = paymentsStored.findIndex((p) => p.studentId === updated.studentId || p.admissionNo === updated.admissionNo);
      if (pIdx !== -1) {
        paymentsStored[pIdx] = {
          ...paymentsStored[pIdx],
          studentName: updated.name,
          photoUrl: updated.photoUrl,
          mobile: updated.mobile,
          email: updated.email,
          course: updated.course,
          batch: updated.batch,
          branch: updated.branch,
          totalFee: updated.totalFee,
          paidAmount: updated.paidAmount,
          pendingAmount: updated.pendingAmount,
          paymentStatus: updated.feeStatus,
          installments: updated.installments,
          activityLogs: (updated.activityLogs || []).map((log) => ({
            id: log.id,
            user: log.user,
            action: log.action,
            date: log.date,
            time: log.time,
            ipAddress: log.ipAddress,
          })),
        };
        localStorage.setItem("system_finance_payments", JSON.stringify(paymentsStored));
        window.dispatchEvent(new Event("finance_updated"));
      }
    } catch (e) {
      console.error("Failed to sync student update to other modules locally:", e);
    }

    // Async Backend Sync
    try {
      const token = useCRMStore.getState().token;
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }
      fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/students/${updated.id || updated.studentId}`, {
        method: "PUT",
        headers,
        body: JSON.stringify(updated),
      }).catch((err) => console.warn("Backend student sync unreachable:", err));
    } catch (err) {
      console.warn("Backend student sync call error:", err);
    }
  };

  // Synchronize URL query params with Student Profile Workspace
  const handleOpenStudentWorkspace = (student: StudentRecord) => {
    setSelectedStudentForWorkspace(student);
    if (typeof window !== "undefined") {
      const targetParam = student.admissionNo || student.studentId || student.id;
      const url = new URL(window.location.href);
      url.searchParams.set("id", targetParam);
      window.history.pushState({ studentId: targetParam }, "", url.toString());
    }
  };

  const handleCloseStudentWorkspace = () => {
    setSelectedStudentForWorkspace(null);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.delete("id");
      url.searchParams.delete("studentId");
      url.searchParams.delete("admissionNo");
      window.history.pushState({}, "", url.pathname);
    }
  };

  // Restore student workspace from URL search params on mount / page refresh
  useEffect(() => {
    if (typeof window === "undefined" || studentsList.length === 0) return;
    const searchParams = new URLSearchParams(window.location.search);
    const targetId = searchParams.get("id") || searchParams.get("studentId") || searchParams.get("admissionNo");
    if (targetId && !selectedStudentForWorkspace) {
      const match = studentsList.find(
        (s) =>
          s.id === targetId ||
          s.admissionNo?.toLowerCase() === targetId.toLowerCase() ||
          s.studentId?.toLowerCase() === targetId.toLowerCase()
      );
      if (match) {
        setSelectedStudentForWorkspace(match);
      }
    }
  }, [studentsList, selectedStudentForWorkspace]);

  // Handle browser Back/Forward navigation (popstate)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const handlePopState = () => {
      const searchParams = new URLSearchParams(window.location.search);
      const targetId = searchParams.get("id") || searchParams.get("studentId") || searchParams.get("admissionNo");
      if (!targetId) {
        setSelectedStudentForWorkspace(null);
      } else if (studentsList.length > 0) {
        const match = studentsList.find(
          (s) =>
            s.id === targetId ||
            s.admissionNo?.toLowerCase() === targetId.toLowerCase() ||
            s.studentId?.toLowerCase() === targetId.toLowerCase()
        );
        setSelectedStudentForWorkspace(match || null);
      }
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [studentsList]);

  // Render Student Profile Workspace when a row is clicked
  if (selectedStudentForWorkspace) {
    return (
      <StudentProfileWorkspace
        student={selectedStudentForWorkspace}
        onBack={handleCloseStudentWorkspace}
        onUpdateStudent={handleUpdateStudent}
      />
    );
  }

  return (
    <div className="h-full max-h-full flex flex-col space-y-3 p-3 sm:p-4 w-full max-w-full min-w-0 overflow-hidden bg-[#F8FAFC]">
      {/* Top Header */}
      <div className="shrink-0 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-black text-slate-800 tracking-tight">Student Directory</h1>
            {isBranchAdmin ? (
              <span className="rounded-full bg-purple-50 px-2.5 py-0.5 text-[11px] font-bold text-purple-600 border border-purple-100">
                Branch Isolated View ({selectedBranchFilter})
              </span>
            ) : (
              <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-600 border border-blue-100">
                Super Admin Multi-Branch Directory
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Manage enrolled students, academic attendance, fee ledgers, and digital student IDs
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Branch Filter Selector (Super Admin Only) */}
          {isSuperAdmin && (
            <select
              value={selectedBranchFilter}
              onChange={(e) => setSelectedBranchFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 cursor-pointer focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              <option value="All Branches">All Branches</option>
              {branchNames.map((bName) => (
                <option key={bName} value={bName}>
                  {bName}
                </option>
              ))}
            </select>
          )}

          {/* Export */}
          {(hasActionPermission(user, "students.export") ||
            hasActionPermission(user, "reports.export_excel")) && (
            <button
              onClick={() => {
                if (filteredStudents.length === 0) {
                  toast.info("No students to export");
                  return;
                }
                downloadCsv(
                  `students_export_${new Date().toISOString().split("T")[0]}.csv`,
                  ["Student ID", "Name", "Mobile", "Email", "Course", "Batch", "Branch", "Status", "Fee Status", "Total Fee", "Paid Amount", "Pending Amount"],
                  filteredStudents.map((s: any) => [
                    s.studentId || s.id,
                    s.name || s.studentName,
                    s.mobile,
                    s.email,
                    s.course,
                    s.batch,
                    s.branch,
                    s.status,
                    s.feeStatus,
                    s.totalFee,
                    s.paidAmount,
                    s.pendingAmount,
                  ])
                );
                toast.success(`Exported ${filteredStudents.length} student(s) to CSV`);
              }}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <Download className="h-4 w-4 text-slate-500" />
              <span>Export CSV</span>
            </button>
          )}


        </div>
      </div>

      {/* 6 KPI Stat Cards */}
      {(() => {
        const total = branchScopedStudents.length;
        const active = branchScopedStudents.filter((s) => s.status === "Active").length;
        const feeOverdue = branchScopedStudents.filter((s) => s.feeStatus === "Overdue" || s.pendingAmount > 0).length;
        const avgAttendance = total > 0 ? `${(branchScopedStudents.reduce((acc, s) => acc + (s.attendancePct || 0), 0) / total).toFixed(1)}%` : "0%";

        const cards = [
          { title: "Total Students", val: total.toString(), sub: "Total enrolled", icon: Users, color: "text-blue-600", bg: "bg-blue-50" },
          { title: "Active Students", val: active.toString(), sub: "Attending classes", icon: UserCheck, color: "text-emerald-600", bg: "bg-emerald-50" },
          { title: "New Enrollments", val: total.toString(), sub: "Enrolled students", icon: UserPlus, color: "text-purple-600", bg: "bg-purple-50" },
          { title: "Fee Overdue", val: feeOverdue.toString(), sub: "Installment pending", icon: AlertCircle, color: "text-amber-600", bg: "bg-amber-50" },
          { title: "Avg Attendance", val: avgAttendance, sub: "Monthly rate", icon: BarChart3, color: "text-teal-600", bg: "bg-teal-50" },
          { title: "Completion Rate", val: total > 0 ? "100%" : "0%", sub: "Course pass %", icon: TrendingUp, color: "text-indigo-600", bg: "bg-indigo-50" },
        ];

        return (
          <div className="shrink-0 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-2.5">
            {cards.map((card, i) => {
              const Icon = card.icon;
              return (
                <div key={i} className="bg-white rounded-xl px-3.5 py-2.5 border border-slate-200/80 shadow-2xs hover:shadow-xs transition-shadow flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[11px] font-semibold text-slate-500 truncate">{card.title}</span>
                    <div className={`h-6.5 w-6.5 rounded-lg ${card.bg} ${card.color} flex items-center justify-center shrink-0`}>
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                  </div>
                  <div>
                    <p className="text-lg sm:text-xl font-black text-slate-900 tracking-tight leading-none mb-1">{card.val}</p>
                    <span className="text-[10px] text-slate-400 font-medium truncate block">{card.sub}</span>
                  </div>
                </div>
              );
            })}
          </div>
        );
      })()}

      {/* Status Count Tabs */}
      <div className="shrink-0 flex items-center gap-1.5 bg-white p-1.5 sm:p-2 rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
        {["All Students", "Active", "Fee Pending", "On Leave", "Graduated"].map((status) => {
          const count = (tabCounts as any)[status] || 0;
          const isActive = selectedStatusTab === status;
          return (
            <button
              key={status}
              onClick={() => setSelectedStatusTab(status)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                isActive
                  ? "bg-[#635BDB] text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <span>{status}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                  isActive ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search & Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="relative w-full sm:max-w-md">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Student ID, Roll No, Name, Mobile, Email..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-xs text-slate-800 placeholder-slate-400 focus:bg-white focus:border-indigo-500 focus:outline-none"
          />
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        </div>

        <div className="text-xs text-slate-500 font-semibold">
          Showing <span className="font-bold text-slate-800">{filteredStudents.length}</span> students
        </div>
      </div>

      {/* Student Directory Table */}
      <div className="flex-1 min-h-0 bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs flex flex-col">
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-auto min-w-0">
          <table className="w-full text-left text-xs min-w-[850px]">
            <thead className="sticky top-0 z-10 bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-200 shadow-xs">
              <tr>
                <th className="p-4">Student ID</th>
                <th className="p-4">Student Name</th>
                <th className="p-4">Contact</th>
                <th className="p-4">Branch</th>
                <th className="p-4">Course & Batch</th>
                <th className="p-4">Attendance</th>
                <th className="p-4">Fee Status</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStudents.map((student) => (
                <tr
                  key={student.id}
                  onClick={() => handleOpenStudentWorkspace(student)}
                  className="hover:bg-slate-50/80 cursor-pointer transition-colors group"
                >
                  <td className="p-4 font-mono font-bold text-[#635BDB] group-hover:underline">
                    {student.studentId}
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-2.5">
                      <UserAvatar
                        src={student.photoUrl}
                        name={student.name}
                        className="h-8 w-8 rounded-full object-cover ring-1 ring-slate-200"
                      />
                      <div>
                        <p className="font-bold text-slate-800">{student.name}</p>
                        <p className="text-[10px] text-slate-400">Roll: {student.rollNo}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-4">
                    <p className="font-medium text-slate-700">{student.mobile}</p>
                    <p className="text-[10px] text-slate-400">{student.email}</p>
                  </td>
                  <td className="p-4 font-semibold text-purple-700">{student.branch}</td>
                  <td className="p-4">
                    <p className="font-bold text-slate-800">{student.course}</p>
                    <p className="text-[10px] text-slate-500">{student.batch}</p>
                  </td>
                  <td className="p-4">
                    <span className="font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100">
                      {student.attendancePct}%
                    </span>
                  </td>
                  <td className="p-4">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                        student.feeStatus === "Paid"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {student.feeStatus}
                    </span>
                  </td>
                  <td className="p-4">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                        student.status === "Active"
                          ? "bg-emerald-50 text-emerald-800 border-emerald-200/80"
                          : student.status === "Graduated"
                          ? "bg-indigo-50 text-indigo-800 border-indigo-200/80"
                          : "bg-rose-50 text-rose-800 border-rose-200/80"
                      }`}
                    >
                      {student.status}
                    </span>
                  </td>
                  <td className="p-4 text-right" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => handleOpenStudentWorkspace(student)}
                        className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-slate-100 rounded-lg"
                        title="View Profile Workspace"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => toast.info(`Printing ID Card for ${student.studentId}`)}
                        className="p-1.5 text-slate-400 hover:text-purple-600 hover:bg-slate-100 rounded-lg"
                        title="Generate ID Card"
                      >
                        <Award className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Register Student Modal */}
      {showRegisterModal && (
        <RegisterStudentModal
          onClose={() => setShowRegisterModal(false)}
          onSave={(newStudent) => {
            setStudentsList([newStudent, ...studentsList]);
          }}
        />
      )}
    </div>
  );
}
