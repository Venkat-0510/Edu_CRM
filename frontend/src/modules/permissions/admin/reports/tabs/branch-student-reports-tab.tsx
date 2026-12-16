"use client";

import React, { useState, useEffect } from "react";
import { BRANCH_COURSES, BRANCH_INFO } from "@/mock/branch-reports-mock";
import { LiveBranchReportsData } from "@/lib/reports-live-data";
import { Users, GraduationCap, Award, BookOpen } from "lucide-react";

export function BranchStudentReportsTab({ data }: { data?: LiveBranchReportsData }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  const branchInfo = data?.branchInfo || BRANCH_INFO;
  const courses = data?.courses || BRANCH_COURSES;

  return (
    <div className="space-y-6 w-full max-w-full min-w-0">
      <div className="p-5 rounded-3xl bg-card border border-border flex items-center justify-between">
        <div>
          <h2 className="text-lg font-extrabold text-foreground flex items-center gap-2">
            <Users className="h-5 w-5 text-indigo-500" />
            Branch Student Demographics & Academic Distribution
          </h2>
          <p className="text-xs text-muted-foreground">
            Enrolled student roster statistics for {branchInfo.name}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-card border border-border rounded-3xl p-5 shadow-sm space-y-2">
          <div className="text-xs font-bold text-muted-foreground">Total Active Students</div>
          <div className="text-2xl font-black text-indigo-600">{branchInfo.totalStudents}</div>
          <div className="text-[10px] text-muted-foreground">Campus total roster</div>
        </div>

        <div className="bg-card border border-border rounded-3xl p-5 shadow-sm space-y-2">
          <div className="text-xs font-bold text-muted-foreground">Male / Female Gender Ratio</div>
          <div className="text-2xl font-black text-purple-600">0% M / 0% F</div>
          <div className="text-[10px] text-muted-foreground">Balanced diversity index</div>
        </div>

        <div className="bg-card border border-border rounded-3xl p-5 shadow-sm space-y-2">
          <div className="text-xs font-bold text-muted-foreground">Active Academic Batches</div>
          <div className="text-2xl font-black text-emerald-600">0 Batches</div>
          <div className="text-[10px] text-muted-foreground">AY 2024 - 2026 batches</div>
        </div>
      </div>

      <div className="bg-card border border-border rounded-3xl p-6 shadow-sm space-y-4">
        <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
          <BookOpen className="h-4.5 w-4.5 text-indigo-500" /> Branch Enrolment Share by Course
        </h3>

        <div className="overflow-x-auto rounded-2xl border border-border/80">
          <table className="w-full text-left text-xs min-w-[500px]">
            <thead className="bg-muted/60 text-muted-foreground uppercase text-[10px] tracking-wider font-bold">
              <tr>
                <th className="px-4 py-3">Course Name</th>
                <th className="px-4 py-3">Active Students</th>
                <th className="px-4 py-3">2026 New Intake</th>
                <th className="px-4 py-3">Capacity Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border font-medium">
              {courses.map((c, i) => (
                <tr key={i} className="hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3 font-bold text-foreground">{c.course}</td>
                  <td className="px-4 py-3 font-bold text-indigo-600">{c.students}</td>
                  <td className="px-4 py-3 font-bold text-emerald-600">{c.admissions}</td>
                  <td className="px-4 py-3">
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 font-bold border border-emerald-500/20 text-[10px]">
                      Optimal (85% Occupied)
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
