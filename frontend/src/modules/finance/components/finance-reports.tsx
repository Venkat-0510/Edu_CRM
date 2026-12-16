"use client";

import React, { useState, useEffect } from "react";
import {
  BarChart3,
  TrendingUp,
  Download,
  IndianRupee,
  Building,
  GraduationCap,
  AlertCircle,
  Award,
  RotateCcw,
  UserCheck
} from "lucide-react";
import { toast } from "sonner";
import { downloadCsv } from "@/lib/export-csv";
import { getStoredCourses, fetchAllAcademicMasters, CourseMaster } from "@/lib/academic-masters-utils";

export function FinanceReports() {
  const [courses, setCourses] = useState<CourseMaster[]>(() => getStoredCourses());

  useEffect(() => {
    fetchAllAcademicMasters().then((data) => {
      if (data?.courses?.length) setCourses(data.courses);
    });
  }, []);
  return (
    <div className="space-y-6">
      {/* Top Header & Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <h2 className="text-base font-extrabold text-slate-800">Financial Reports & Collections Analytics</h2>
          <p className="text-xs text-slate-500 font-medium">Daily, monthly, branch-wise, and collector performance metrics</p>
        </div>
        <button
          onClick={() => {
            downloadCsv(
              `financial_summary_report_${new Date().toISOString().split("T")[0]}.csv`,
              ["Course", "Program Type", "Duration", "Total Fee"],
              courses.map((c) => [c.name, c.programType || "", c.duration || "", (c as any).totalFee ?? (c as any).fee ?? 0])
            );
            toast.success("Exported Financial Summary Report CSV");
          }}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-xs font-bold text-white shadow-md shadow-indigo-600/20 hover:bg-indigo-700 transition-all cursor-pointer"
        >
          <Download className="h-4 w-4" />
          <span>Export Summary Report</span>
        </button>
      </div>

      {/* 4 Core Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
          <span className="text-xs font-semibold text-slate-500">Daily Collection</span>
          <p className="text-xl font-black text-emerald-600 mt-1">₹2,40,000</p>
          <span className="text-[10px] text-slate-400 font-medium">Collected today across 8 transactions</span>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
          <span className="text-xs font-semibold text-slate-500">Monthly Collection</span>
          <p className="text-xl font-black text-blue-600 mt-1">₹48,50,000</p>
          <span className="text-[10px] text-slate-400 font-medium">Jul 2026 month-to-date</span>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
          <span className="text-xs font-semibold text-slate-500">Pending Dues</span>
          <p className="text-xl font-black text-amber-600 mt-1">₹12,80,000</p>
          <span className="text-[10px] text-slate-400 font-medium">42 students with pending installments</span>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
          <span className="text-xs font-semibold text-slate-500">Overdue Installments</span>
          <p className="text-xl font-black text-rose-600 mt-1">₹4,20,000</p>
          <span className="text-[10px] text-slate-400 font-medium">Requires immediate follow-up</span>
        </div>
      </div>

      {/* Grid: Branch-wise & Course-wise Collections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Branch-wise Collection Table */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <Building className="h-4 w-4 text-purple-600" />
              <span>Branch-wise Fee Collection</span>
            </h3>
            <span className="text-[10px] font-bold text-slate-400">Jul 2026</span>
          </div>

          <div className="space-y-3 pt-1">
            {[
              { branch: "Bangalore Main Branch", collection: "₹18,20,000", target: "₹20,000,000", pct: "91%" },
              { branch: "Hyderabad Tech Campus", collection: "₹12,40,000", target: "₹13,500,000", pct: "92%" },
              { branch: "Coimbatore Branch", collection: "₹8,50,000", target: "₹9,500,000", pct: "89%" },
              { branch: "Chennai North", collection: "₹5,20,000", target: "₹6,000,000", pct: "86%" },
              { branch: "Mumbai Central Campus", collection: "₹4,20,000", target: "₹5,000,000", pct: "84%" },
            ].map((b, i) => (
              <div key={i} className="space-y-1">
                <div className="flex justify-between text-xs font-bold text-slate-800">
                  <span>{b.branch}</span>
                  <span className="text-emerald-600">{b.collection} ({b.pct})</span>
                </div>
                <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500 rounded-full" style={{ width: b.pct }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Course-wise Collection Breakdown */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <GraduationCap className="h-4 w-4 text-blue-600" />
              <span>Course-wise Fee Revenue</span>
            </h3>
            <span className="text-[10px] font-bold text-slate-400">Academic Year 2026-27</span>
          </div>

          <div className="space-y-3 pt-1">
            {courses.slice(0, 5).map((c, i) => {
              const revenues = ["₹22,40,000", "₹12,10,000", "₹6,80,000", "₹4,50,000", "₹2,70,000"];
              const pcts = ["46%", "25%", "14%", "9%", "6%"];
              const revenue = revenues[i] || "₹2,00,000";
              const pct = pcts[i] || "5%";
              return (
                <div key={c.id || c.name || i} className="space-y-1">
                  <div className="flex justify-between text-xs font-bold text-slate-800">
                    <span>{c.name} {c.courseCode ? `(${c.courseCode})` : ""}</span>
                    <span className="text-blue-600">{revenue}</span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-indigo-600 rounded-full" style={{ width: pct }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Collector Performance & Scholarship Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5 border-b border-slate-100 pb-2">
            <UserCheck className="h-4 w-4 text-emerald-600" />
            <span>Fee Collector Performance</span>
          </h3>

          <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                <tr>
                  <th className="p-3">Collector Name</th>
                  <th className="p-3">Receipts</th>
                  <th className="p-3">Total Collected</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr className="hover:bg-slate-50">
                  <td className="p-3 font-bold text-slate-800">Anitha Devi (Accounts)</td>
                  <td className="p-3 font-semibold text-slate-600">42 Receipts</td>
                  <td className="p-3 font-black text-emerald-600">₹18,50,000</td>
                </tr>
                <tr className="hover:bg-slate-50">
                  <td className="p-3 font-bold text-slate-800">Arul Sharma</td>
                  <td className="p-3 font-semibold text-slate-600">28 Receipts</td>
                  <td className="p-3 font-black text-emerald-600">₹14,20,000</td>
                </tr>
                <tr className="hover:bg-slate-50">
                  <td className="p-3 font-bold text-slate-800">Vijay Kumar</td>
                  <td className="p-3 font-semibold text-slate-600">19 Receipts</td>
                  <td className="p-3 font-black text-emerald-600">₹9,80,000</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5 border-b border-slate-100 pb-2">
            <Award className="h-4 w-4 text-amber-600" />
            <span>Scholarship & Refund Metrics</span>
          </h3>

          <div className="grid grid-cols-2 gap-4 text-center">
            <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200">
              <span className="text-[10px] uppercase font-bold text-amber-600">Total Scholarships Disbursed</span>
              <p className="text-lg font-black text-amber-700 mt-1">₹1,45,000</p>
              <span className="text-[9px] text-amber-600 font-medium">Merit & need-based waivers</span>
            </div>
            <div className="p-4 bg-rose-50 rounded-2xl border border-rose-200">
              <span className="text-[10px] uppercase font-bold text-rose-600">Total Refunds Processed</span>
              <p className="text-lg font-black text-rose-700 mt-1">₹85,000</p>
              <span className="text-[9px] text-rose-600 font-medium">Excess deposit & cancellation refunds</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
