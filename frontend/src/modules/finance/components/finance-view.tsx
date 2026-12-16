"use client";

import React, { useState } from "react";
import {
  CreditCard,
  Search,
  Filter,
  Download,
  Eye,
  IndianRupee,
  Printer,
  Mail,
  RotateCcw,
  SlidersHorizontal,
  Building,
  Calendar,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  MoreVertical,
  Plus
} from "lucide-react";
import { mockPayments, PaymentRecord, FeeType, PaymentStatus, PaymentMode } from "@/mock/finance-mock";
import { apiFetch } from "@/lib/api-client";
import { FinanceWorkspace } from "./finance-workspace";
import { CollectFeeModal } from "./collect-fee-modal";
import { RefundModal } from "./refund-modal";
import { FinanceReports } from "./finance-reports";
import { useCRMStore } from "@/store/use-crm-store";
import { hasActionPermission } from "@/lib/use-permissions";
import { useSystemBranches } from "@/lib/use-system-branches";
import { loadAllFinancePayments, syncPaymentToFinance, isDummyRecord } from "@/lib/finance-utils";
import { toast } from "sonner";
import { downloadCsv } from "@/lib/export-csv";
import {
  fetchAllAcademicMasters,
  getStoredCourses,
  CourseMaster,
} from "@/lib/academic-masters-utils";
import { resolveBranchName, matchBranchFilter } from "@/lib/branch-filter-utils";

interface FinanceViewProps {
  onViewChange?: (view: string) => void;
}

export function FinanceView({ onViewChange }: FinanceViewProps) {
  const activePanel = useCRMStore((state) => state.activePanel);
  const user = useCRMStore((state) => state.user);
  const canCollectFee = hasActionPermission(user, "finance.collect_fee");
  const canPrintReceipt = hasActionPermission(user, "finance.print_receipt");
  const canExportFinance =
    hasActionPermission(user, "finance.export_reports") ||
    hasActionPermission(user, "reports.export_excel");
  const selectedBranchId = useCRMStore((state) => state.selectedBranchId);
  const { branchNames } = useSystemBranches();
  
  const [paymentsList, setPaymentsList] = useState<PaymentRecord[]>([]);

  const sanitizeUniquePayments = (records: PaymentRecord[]): PaymentRecord[] => {
    const seen = new Set<string>();
    return records
      .filter((p) => !isDummyRecord(p))
      .map((p, idx) => {
        let uniqueId = p.id;
        if (!uniqueId || seen.has(uniqueId) || (p.admissionNo && !uniqueId.includes(p.admissionNo))) {
          uniqueId = p.admissionNo ? `pmt-${p.admissionNo}` : `pmt-row-${idx + 1}`;
        }
        if (seen.has(uniqueId)) {
          uniqueId = `${uniqueId}-${idx + 1}`;
        }
        seen.add(uniqueId);
        return { ...p, id: uniqueId };
      });
  };

  const refreshPaymentsData = () => {
    const list = loadAllFinancePayments();
    setPaymentsList(sanitizeUniquePayments(list));
  };

  const fetchBackendPayments = React.useCallback(async () => {
    refreshPaymentsData();
    try {
      const res = await apiFetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/finance/payments`);
      if (res && res.ok) {
        const json = await res.json().catch(() => null);
        if (json?.success && Array.isArray(json.data) && json.data.length > 0) {
          const validBackend = json.data.filter((d: any) => !isDummyRecord(d));
          const current = loadAllFinancePayments();
          const backendAdmNos = new Set(validBackend.map((d: any) => d.admissionNo).filter(Boolean));
          const combined = [...validBackend, ...current.filter((c) => !backendAdmNos.has(c.admissionNo))];
          setPaymentsList(sanitizeUniquePayments(combined));
        }
      }
    } catch (err) {
      console.warn("Backend finance payment fetch offline:", err);
    }
  }, []);

  React.useEffect(() => {
    void fetchBackendPayments();

    const handleSync = () => {
      void fetchBackendPayments();
    };

    window.addEventListener("finance_updated", handleSync);
    window.addEventListener("admissions_updated", handleSync);
    window.addEventListener("students_updated", handleSync);
    window.addEventListener("storage", handleSync);
    window.addEventListener("focus", handleSync);

    const intervalTimer = setInterval(() => {
      void fetchBackendPayments();
    }, 15000);

    return () => {
      window.removeEventListener("finance_updated", handleSync);
      window.removeEventListener("admissions_updated", handleSync);
      window.removeEventListener("students_updated", handleSync);
      window.removeEventListener("storage", handleSync);
      window.removeEventListener("focus", handleSync);
      clearInterval(intervalTimer);
    };
  }, [fetchBackendPayments]);

  const [selectedStatusTab, setSelectedStatusTab] = useState<string>("All Payments");
  const [searchQuery, setSearchQuery] = useState("");

  const organizations = useCRMStore((state) => state.organizations);

  const userRole = (user?.roleTemplate || user?.designation || user?.role || "").toLowerCase();
  const isSuperAdmin = activePanel === "SUPER_ADMIN" || userRole.includes("super") || user?.email === "admin@vtech.com";
  const isBranchAdmin = activePanel === "BRANCH_ADMIN";
  const defaultBranchFilter = !isSuperAdmin ? (user?.branchName || user?.branch || "VVFGC") : "All Branches";
  const [branchFilter, setBranchFilter] = useState<string>(defaultBranchFilter);

  React.useEffect(() => {
    if (!isSuperAdmin) {
      const bName = user?.branchName || user?.branch || "VVFGC";
      setBranchFilter(resolveBranchName(bName));
      return;
    }
    if (!selectedBranchId || selectedBranchId === "branch-all" || selectedBranchId === "All Branches") {
      setBranchFilter("All Branches");
    } else {
      setBranchFilter(resolveBranchName(selectedBranchId));
    }
  }, [selectedBranchId, isSuperAdmin, user]);
  const [masterCourses, setMasterCourses] = useState<CourseMaster[]>(() => getStoredCourses());

  React.useEffect(() => {
    const loadMasters = async () => {
      try {
        const data = await fetchAllAcademicMasters();
        if (data && data.courses?.length) {
          setMasterCourses(data.courses);
        }
      } catch (err) {
        console.warn("Failed fetching masters in finance view:", err);
      }
    };
    loadMasters();

    const handleUpdate = () => {
      setMasterCourses(getStoredCourses());
    };
    window.addEventListener("crm_masters_updated", handleUpdate);
    return () => window.removeEventListener("crm_masters_updated", handleUpdate);
  }, []);

  const [courseFilter, setCourseFilter] = useState<string>("All Courses");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<string>("All Statuses");
  const [paymentModeFilter, setPaymentModeFilter] = useState<string>("All Modes");
  const [feeTypeFilter, setFeeTypeFilter] = useState<string>("All Fee Types");
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  // Modals & Workspace States
  const [selectedPaymentForWorkspace, setSelectedPaymentForWorkspace] = useState<PaymentRecord | null>(null);
  const [collectFeePayment, setCollectFeePayment] = useState<PaymentRecord | null>(null);
  const [showCollectModal, setShowCollectModal] = useState(false);
  const [refundPayment, setRefundPayment] = useState<PaymentRecord | null>(null);
  const [showRefundModal, setShowRefundModal] = useState(false);

  const matchBranch = (b1?: string, b2?: string, bId?: string) => {
    return matchBranchFilter(b1, b2, bId);
  };

  const branchScopedPayments = paymentsList.filter((pmt) =>
    matchBranch(pmt.branch, branchFilter, (pmt as any).branchId)
  );

  // Status Tab Counts
  const tabCounts = {
    "All Payments": branchScopedPayments.length,
    Pending: branchScopedPayments.filter((p) => p.paymentStatus === "Partial" || p.paymentStatus === "Pending").length,
    "Today's Collection": branchScopedPayments.filter((p) => p.paymentDate && p.paymentDate.includes(new Date().toLocaleDateString())).length,
    Overdue: branchScopedPayments.filter((p) => p.paymentStatus === "Overdue").length,
    Installments: branchScopedPayments.reduce((acc, p) => acc + (p.installments?.length || 0), 0),
    Refunds: branchScopedPayments.reduce((acc, p) => acc + (p.refunds?.length || 0), 0),
    Receipts: branchScopedPayments.length,
    Reports: 0,
  };

  // Filtering Logic
  const filteredPayments = branchScopedPayments.filter((pmt) => {
    // Course Filter
    if (courseFilter !== "All Courses" && pmt.course !== courseFilter) return false;

    // Payment Status Filter
    if (paymentStatusFilter !== "All Statuses" && pmt.paymentStatus !== paymentStatusFilter) return false;

    // Payment Mode Filter
    if (paymentModeFilter !== "All Modes" && pmt.paymentMode !== paymentModeFilter) return false;

    // Fee Type Filter
    if (feeTypeFilter !== "All Fee Types" && pmt.feeType !== feeTypeFilter) return false;

    // Status Tab Filtering
    if (selectedStatusTab === "Pending" && pmt.paymentStatus !== "Partial" && pmt.paymentStatus !== "Pending") return false;
    if (selectedStatusTab === "Overdue" && pmt.paymentStatus !== "Overdue") return false;
    if (selectedStatusTab === "Refunds" && pmt.refunds.length === 0) return false;

    // Search Query
    const query = searchQuery.toLowerCase();
    const matchesSearch =
      pmt.studentName.toLowerCase().includes(query) ||
      pmt.admissionNo.toLowerCase().includes(query) ||
      pmt.receiptNo.toLowerCase().includes(query) ||
      pmt.mobile.includes(query) ||
      pmt.transactionId.toLowerCase().includes(query);

    return matchesSearch;
  });

  const handleUpdatePayment = (updated: PaymentRecord) => {
    setPaymentsList((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
    if (selectedPaymentForWorkspace?.id === updated.id) {
      setSelectedPaymentForWorkspace(updated);
    }
  };

  // Synchronize URL query params with Finance Workspace
  const handleOpenWorkspace = (pmt: PaymentRecord) => {
    setSelectedPaymentForWorkspace(pmt);
    if (typeof window !== "undefined") {
      const targetParam = pmt.receiptNo || pmt.admissionNo || pmt.id;
      const url = new URL(window.location.href);
      url.searchParams.set("id", targetParam);
      window.history.pushState({ workspaceId: targetParam }, "", url.toString());
    }
  };

  const handleCloseWorkspace = () => {
    setSelectedPaymentForWorkspace(null);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.delete("id");
      url.searchParams.delete("receipt");
      url.searchParams.delete("receiptNo");
      url.searchParams.delete("admissionNo");
      window.history.pushState({}, "", url.pathname);
    }
  };

  // Restore workspace from URL search params on mount / page refresh
  React.useEffect(() => {
    if (typeof window === "undefined" || paymentsList.length === 0) return;
    const searchParams = new URLSearchParams(window.location.search);
    const targetId = searchParams.get("id") || searchParams.get("receipt") || searchParams.get("receiptNo") || searchParams.get("admissionNo");
    if (targetId && !selectedPaymentForWorkspace) {
      const match = paymentsList.find(
        (p) =>
          p.id === targetId ||
          p.receiptNo?.toLowerCase() === targetId.toLowerCase() ||
          p.admissionNo?.toLowerCase() === targetId.toLowerCase()
      );
      if (match) {
        setSelectedPaymentForWorkspace(match);
      }
    }
  }, [paymentsList, selectedPaymentForWorkspace]);

  // Handle browser Back/Forward navigation (popstate)
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const handlePopState = () => {
      const searchParams = new URLSearchParams(window.location.search);
      const targetId = searchParams.get("id") || searchParams.get("receipt") || searchParams.get("receiptNo") || searchParams.get("admissionNo");
      if (!targetId) {
        setSelectedPaymentForWorkspace(null);
      } else if (paymentsList.length > 0) {
        const match = paymentsList.find(
          (p) =>
            p.id === targetId ||
            p.receiptNo?.toLowerCase() === targetId.toLowerCase() ||
            p.admissionNo?.toLowerCase() === targetId.toLowerCase()
        );
        setSelectedPaymentForWorkspace(match || null);
      }
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [paymentsList]);

  // If a payment row is clicked, open the 8-tab Workspace
  if (selectedPaymentForWorkspace) {
    return (
      <>
        <FinanceWorkspace
          paymentRecord={selectedPaymentForWorkspace}
          onBack={handleCloseWorkspace}
          onCollectFee={(record) => {
            setCollectFeePayment(record);
            setShowCollectModal(true);
          }}
          onRefund={(record) => {
            setRefundPayment(record);
            setShowRefundModal(true);
          }}
        />

        {/* Collect Fee Modal */}
        {showCollectModal && (
          <CollectFeeModal
            paymentRecord={collectFeePayment}
            onClose={() => {
              setShowCollectModal(false);
              setCollectFeePayment(null);
            }}
            onSuccess={(updated, newReceipt) => {
              handleUpdatePayment(updated);
            }}
          />
        )}

        {/* Refund Modal */}
        {showRefundModal && (
          <RefundModal
            paymentRecord={refundPayment}
            onClose={() => {
              setShowRefundModal(false);
              setRefundPayment(null);
            }}
            onSuccess={(updated) => {
              handleUpdatePayment(updated);
            }}
          />
        )}
      </>
    );
  }

  return (
    <div className="h-full max-h-full flex flex-col space-y-3 p-3 sm:p-4 w-full max-w-full min-w-0 overflow-hidden bg-[#F8FAFC]">
      {/* Top Header */}
      <div className="shrink-0 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <h1 className="text-xl font-black text-slate-800 tracking-tight">Finance & Fee Management</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Manage the complete financial lifecycle of students, fee collections, receipts, and refunds
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {canExportFinance && (
            <button
              onClick={() => {
                if (filteredPayments.length === 0) {
                  toast.info("No finance records to export");
                  return;
                }
                downloadCsv(
                  `finance_register_${new Date().toISOString().split("T")[0]}.csv`,
                  ["Receipt No", "Student Name", "Mobile", "Course", "Branch", "Amount", "Payment Mode", "Payment Date", "Status", "Collected By"],
                  filteredPayments.map((p: any) => [
                    p.receiptNo || p.id,
                    p.studentName,
                    p.mobile,
                    p.course,
                    p.branch,
                    p.amount || p.paidAmount,
                    p.paymentMode || p.mode,
                    p.paymentDate || p.date,
                    p.status,
                    p.collectedBy,
                  ])
                );
                toast.success(`Exported ${filteredPayments.length} finance record(s) to CSV`);
              }}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <Download className="h-4 w-4 text-slate-500" />
              <span>Export Register</span>
            </button>
          )}
        </div>
      </div>

      {/* 6 Dashboard Cards */}
      {(() => {
        const totalCollection = branchScopedPayments.reduce((sum, p) => sum + (p.paidAmount || 0), 0);
        const todayCollection = branchScopedPayments.filter((p) => p.paymentDate && p.paymentDate.includes(new Date().toLocaleDateString())).reduce((sum, p) => sum + (p.paidAmount || 0), 0);
        const pendingAmount = branchScopedPayments.reduce((sum, p) => sum + (p.pendingAmount || 0), 0);
        const overdueAmount = branchScopedPayments.filter((p) => p.paymentStatus === "Overdue").reduce((sum, p) => sum + (p.pendingAmount || 0), 0);
        const refundAmount = branchScopedPayments.reduce((sum, p) => sum + (p.refunds || []).reduce((rs, r) => rs + (r.amount || 0), 0), 0);
        const totalFees = branchScopedPayments.reduce((sum, p) => sum + (p.totalFee || 0), 0);
        const rateVal = totalFees > 0 ? `${((totalCollection / totalFees) * 100).toFixed(1)}%` : "0%";

        const cards = [
          { title: "Total Collection", val: `₹${totalCollection.toLocaleString("en-IN")}`, sub: "Lifetime collected", icon: IndianRupee, color: "text-emerald-600", bg: "bg-emerald-50" },
          { title: "Today's Collection", val: `₹${todayCollection.toLocaleString("en-IN")}`, sub: "Collected today", icon: TrendingUp, color: "text-blue-600", bg: "bg-blue-50" },
          { title: "Pending Amount", val: `₹${pendingAmount.toLocaleString("en-IN")}`, sub: "Outstanding fee", icon: AlertCircle, color: "text-amber-600", bg: "bg-amber-50" },
          { title: "Overdue Amount", val: `₹${overdueAmount.toLocaleString("en-IN")}`, sub: "Past due installments", icon: AlertCircle, color: "text-rose-600", bg: "bg-rose-50" },
          { title: "Refund Amount", val: `₹${refundAmount.toLocaleString("en-IN")}`, sub: "Approved refunds", icon: RotateCcw, color: "text-purple-600", bg: "bg-purple-50" },
          { title: "Collection Rate", val: rateVal, sub: "Fee realization %", icon: CheckCircle2, color: "text-teal-600", bg: "bg-teal-50" },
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

      {/* 8 Status Count Tabs */}
      <div className="shrink-0 flex items-center gap-1.5 bg-white p-1.5 sm:p-2 rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
        {[
          "All Payments",
          "Pending",
          "Today's Collection",
          "Overdue",
          "Installments",
          "Refunds",
          "Receipts",
          "Reports",
        ].map((tab) => {
          const count = (tabCounts as any)[tab] || 0;
          const isActive = selectedStatusTab === tab;
          return (
            <button
              key={tab}
              onClick={() => setSelectedStatusTab(tab)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                isActive
                  ? "bg-[#635BDB] text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <span>{tab}</span>
              {tab !== "Reports" && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                    isActive ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* RENDER REPORTS TAB OR PAYMENTS TABLE */}
      {selectedStatusTab === "Reports" ? (
        <FinanceReports />
      ) : (
        <>
          {/* Search + Basic & Advanced Filters */}
          <div className="shrink-0 bg-white p-3 sm:p-3.5 rounded-2xl border border-slate-200/80 shadow-xs space-y-2.5">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              {/* Search Bar */}
              <div className="relative w-full sm:max-w-md">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search Student Name, Admission No, Receipt No, Transaction ID..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-xs text-slate-800 placeholder-slate-400 focus:bg-white focus:border-indigo-500 focus:outline-none"
                />
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              </div>

              {/* Filter Toggles */}
              <div className="flex items-center gap-2 w-full sm:w-auto">
                {isSuperAdmin && (
                  <select
                    value={branchFilter}
                    onChange={(e) => setBranchFilter(e.target.value)}
                    className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
                  >
                    <option value="All Branches">All Branches</option>
                    {branchNames.map((bName) => (
                      <option key={bName} value={bName}>
                        {bName}
                      </option>
                    ))}
                  </select>
                )}

                <select
                  value={paymentStatusFilter}
                  onChange={(e) => setPaymentStatusFilter(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none"
                >
                  <option value="All Statuses">All Statuses</option>
                  <option value="Paid">Paid</option>
                  <option value="Partial">Partial</option>
                  <option value="Overdue">Overdue</option>
                  <option value="Pending">Pending</option>
                </select>

                <button
                  onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                    showAdvancedFilters ? "bg-blue-50 border-blue-200 text-blue-600" : "bg-slate-50 border-slate-200 text-slate-700"
                  }`}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span>Advanced</span>
                </button>
              </div>
            </div>

            {/* Advanced Filters Panel */}
            {showAdvancedFilters && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-100 animate-in fade-in duration-200">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Fee Type</label>
                  <select
                    value={feeTypeFilter}
                    onChange={(e) => setFeeTypeFilter(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs font-semibold text-slate-700"
                  >
                    <option value="All Fee Types">All Fee Types</option>
                    <option value="Registration Fee">Registration Fee</option>
                    <option value="Admission Fee">Admission Fee</option>
                    <option value="Tuition Fee">Tuition Fee</option>
                    <option value="Hostel Fee">Hostel Fee</option>
                    <option value="Transport Fee">Transport Fee</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Payment Mode</label>
                  <select
                    value={paymentModeFilter}
                    onChange={(e) => setPaymentModeFilter(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs font-semibold text-slate-700"
                  >
                    <option value="All Modes">All Modes</option>
                    <option value="UPI">UPI</option>
                    <option value="Cash">Cash</option>
                    <option value="Credit/Debit Card">Credit/Debit Card</option>
                    <option value="Net Banking">Net Banking</option>
                    <option value="Cheque">Cheque</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Course</label>
                  <select
                    value={courseFilter}
                    onChange={(e) => setCourseFilter(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs font-semibold text-slate-700"
                  >
                    <option value="All Courses">All Courses</option>
                    {masterCourses.map((c) => (
                      <option key={c.id || c.name} value={c.name}>
                        {c.name} {c.courseCode ? `(${c.courseCode})` : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-end">
                  <button
                    onClick={() => {
                      setBranchFilter("All Branches");
                      setCourseFilter("All Courses");
                      setPaymentStatusFilter("All Statuses");
                      setPaymentModeFilter("All Modes");
                      setFeeTypeFilter("All Fee Types");
                    }}
                    className="w-full py-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-bold hover:bg-rose-100 transition-colors"
                  >
                    Reset Filters
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Payment List Table */}
          <div className="flex-1 min-h-0 bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs flex flex-col">
            <div className="flex-1 min-h-0 overflow-y-auto overflow-x-auto min-w-0">
              <table className="w-full text-left text-xs min-w-[950px]">
                <thead className="sticky top-0 z-10 bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-200 shadow-xs">
                  <tr>
                    <th className="p-4">Receipt No</th>
                    <th className="p-4">Student</th>
                    <th className="p-4">Admission No</th>
                    <th className="p-4">Course</th>
                    <th className="p-4">Fee Type</th>
                    <th className="p-4">Amount</th>
                    <th className="p-4">Paid</th>
                    <th className="p-4">Pending</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Mode</th>
                    <th className="p-4">Collected By</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPayments.map((pmt, idx) => (
                    <tr
                      key={pmt.id ? `${pmt.id}-${pmt.admissionNo || idx}` : `pmt-${idx}`}
                      onClick={() => handleOpenWorkspace(pmt)}
                      className="hover:bg-slate-50/80 cursor-pointer transition-colors group"
                    >
                      <td className="p-4 font-mono font-bold text-[#635BDB] group-hover:underline">
                        {pmt.receiptNo}
                      </td>
                      <td className="p-4 font-bold text-slate-800">{pmt.studentName}</td>
                      <td className="p-4 font-mono text-slate-600">{pmt.admissionNo}</td>
                      <td className="p-4 font-medium text-slate-700">{pmt.course}</td>
                      <td className="p-4 font-bold text-slate-800">{pmt.feeType}</td>
                      <td className="p-4 font-bold text-slate-800">₹{pmt.amount.toLocaleString("en-IN")}</td>
                      <td className="p-4 font-bold text-emerald-600">₹{pmt.paidAmount.toLocaleString("en-IN")}</td>
                      <td className="p-4 font-bold text-rose-600">₹{pmt.pendingAmount.toLocaleString("en-IN")}</td>
                      <td className="p-4">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                            pmt.paymentStatus === "Paid"
                              ? "bg-emerald-50 text-emerald-800 border-emerald-200/80"
                              : pmt.paymentStatus === "Overdue"
                              ? "bg-rose-50 text-rose-800 border-rose-200/80"
                              : "bg-amber-50 text-amber-800 border-amber-200/80"
                          }`}
                        >
                          {pmt.paymentStatus}
                        </span>
                      </td>
                      <td className="p-4 font-medium text-slate-600">{pmt.paymentMode}</td>
                      <td className="p-4 text-slate-500">{pmt.collectedBy}</td>
                      <td className="p-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleOpenWorkspace(pmt)}
                            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-slate-100 rounded-lg"
                            title="View Workspace"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          {canCollectFee && (
                            <button
                              onClick={() => {
                                setCollectFeePayment(pmt);
                                setShowCollectModal(true);
                              }}
                              className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-slate-100 rounded-lg"
                              title="Collect Fee"
                            >
                              <IndianRupee className="h-4 w-4" />
                            </button>
                          )}
                          {canPrintReceipt && (
                            <button
                              onClick={() => toast.info(`Printing Receipt ${pmt.receiptNo}`)}
                              className="p-1.5 text-slate-400 hover:text-purple-600 hover:bg-slate-100 rounded-lg"
                              title="Print Receipt"
                            >
                              <Printer className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Collect Fee Modal */}
      {showCollectModal && (
        <CollectFeeModal
          paymentRecord={collectFeePayment}
          onClose={() => {
            setShowCollectModal(false);
            setCollectFeePayment(null);
          }}
          onSuccess={(updated, newReceipt) => {
            handleUpdatePayment(updated);
          }}
        />
      )}

      {/* Refund Modal */}
      {showRefundModal && (
        <RefundModal
          paymentRecord={refundPayment}
          onClose={() => {
            setShowRefundModal(false);
            setRefundPayment(null);
          }}
          onSuccess={(updated) => {
            handleUpdatePayment(updated);
          }}
        />
      )}
    </div>
  );
}
