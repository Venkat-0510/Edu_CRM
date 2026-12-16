"use client";

import React, { useState, useEffect } from "react";
import {
  GraduationCap,
  TrendingUp,
  Download,
  Award,
  BarChart3,
  Users,
  CheckCircle2,
  AlertCircle
} from "lucide-react";
import { toast } from "sonner";
import { downloadCsv } from "@/lib/export-csv";
import { getStoredCourses, fetchAllAcademicMasters, CourseMaster } from "@/lib/academic-masters-utils";

export function CounselingReports() {
  const [courses, setCourses] = useState<CourseMaster[]>(() => getStoredCourses());

  useEffect(() => {
    fetchAllAcademicMasters().then((data) => {
      if (data?.courses?.length) setCourses(data.courses);
    });
  }, []);
  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <h2 className="text-base font-extrabold text-slate-800">Counseling & Conversion Analytics</h2>
          <p className="text-xs text-slate-500 font-medium">Counselor performance, course recommendations, and admission conversion rates</p>
        </div>
        <button
          onClick={() => {
            downloadCsv(
              `counseling_report_${new Date().toISOString().split("T")[0]}.csv`,
              ["Course", "Program Type", "Duration", "Total Fee"],
              courses.map((c) => [c.name, c.programType || "", c.duration || "", (c as any).totalFee ?? (c as any).fee ?? 0])
            );
            toast.success("Exported Counseling Report CSV");
          }}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 text-xs font-bold text-white shadow-md shadow-purple-600/20 hover:bg-purple-700 transition-all cursor-pointer"
        >
          <Download className="h-4 w-4" />
          <span>Export Counseling Report</span>
        </button>
      </div>

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
          <span className="text-xs font-semibold text-slate-500">Daily Sessions</span>
          <p className="text-xl font-black text-purple-600 mt-1">18 Sessions</p>
          <span className="text-[10px] text-slate-400 font-medium">12 Completed, 6 Scheduled</span>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
          <span className="text-xs font-semibold text-slate-500">Admission Conversion</span>
          <p className="text-xl font-black text-emerald-600 mt-1">78.4%</p>
          <span className="text-[10px] text-slate-400 font-medium">Counseling to Enrollment</span>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
          <span className="text-xs font-semibold text-slate-500">Total Scholarships Granted</span>
          <p className="text-xl font-black text-amber-600 mt-1">₹3,45,000</p>
          <span className="text-[10px] text-slate-400 font-medium">32 Students benefited</span>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
          <span className="text-xs font-semibold text-slate-500">Missed Sessions</span>
          <p className="text-xl font-black text-rose-600 mt-1">2 Sessions</p>
          <span className="text-[10px] text-slate-400 font-medium">Scheduled for callback</span>
        </div>
      </div>

      {/* Counselor Performance & Course Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5 border-b border-slate-100 pb-2">
            <Users className="h-4 w-4 text-purple-600" />
            <span>Counselor Conversion Leaderboard</span>
          </h3>

          <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                <tr>
                  <th className="p-3">Counselor</th>
                  <th className="p-3">Sessions</th>
                  <th className="p-3">Admissions</th>
                  <th className="p-3">Conversion %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr className="hover:bg-slate-50">
                  <td className="p-3 font-bold text-slate-800">Arul Sharma</td>
                  <td className="p-3 text-slate-600">48 Sessions</td>
                  <td className="p-3 font-bold text-emerald-600">40 Enrolled</td>
                  <td className="p-3 font-black text-purple-600">83.3%</td>
                </tr>
                <tr className="hover:bg-slate-50">
                  <td className="p-3 font-bold text-slate-800">Anitha Devi</td>
                  <td className="p-3 text-slate-600">36 Sessions</td>
                  <td className="p-3 font-bold text-emerald-600">28 Enrolled</td>
                  <td className="p-3 font-black text-purple-600">77.7%</td>
                </tr>
                <tr className="hover:bg-slate-50">
                  <td className="p-3 font-bold text-slate-800">Vijay Kumar</td>
                  <td className="p-3 text-slate-600">24 Sessions</td>
                  <td className="p-3 font-bold text-emerald-600">18 Enrolled</td>
                  <td className="p-3 font-black text-purple-600">75.0%</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5 border-b border-slate-100 pb-2">
            <GraduationCap className="h-4 w-4 text-blue-600" />
            <span>Course Recommendation Distribution</span>
          </h3>

          <div className="space-y-3 pt-1">
            {courses.slice(0, 4).map((c, i) => {
              const percentages = ["48%", "28%", "16%", "8%"];
              const counts = ["42 Students", "24 Students", "14 Students", "8 Students"];
              const pct = percentages[i] || "10%";
              const count = counts[i] || "10 Students";
              return (
                <div key={c.id || c.name || i} className="space-y-1 text-xs">
                  <div className="flex justify-between font-bold text-slate-800">
                    <span>{c.name} {c.courseCode ? `(${c.courseCode})` : ""}</span>
                    <span className="text-purple-600">{count} ({pct})</span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-purple-600 rounded-full" style={{ width: pct }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
