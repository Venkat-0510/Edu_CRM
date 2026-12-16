"use client";

import React from "react";
import { ADMISSION_FUNNEL_DATA } from "@/mock/reports-mock";
import {
  GraduationCap,
  Calendar,
  Layers,
  Building2,
  BookOpen,
  XCircle,
  TrendingUp,
  Clock,
  Filter,
  CheckCircle2,
} from "lucide-react";

export function AdmissionReportsTab() {
  const admissionReportsSummary = [
    { title: "Total Admissions", value: "0", icon: GraduationCap, desc: "Academic Year 2026-27" },
    { title: "Daily Admissions", value: "0 Today", icon: Calendar, desc: "Last 24 hours" },
    { title: "Monthly Admissions", value: "0", icon: TrendingUp, desc: "Current month" },
    { title: "Course-wise Admissions", value: "0 Courses", icon: BookOpen, desc: "Course breakdown" },
    { title: "Branch-wise Admissions", value: "0 Branches", icon: Building2, desc: "Branch breakdown" },
    { title: "Batch-wise Admissions", value: "0 Batches", icon: Layers, desc: "Batch allocation" },
    { title: "Admission Status Report", value: "0% Verified", icon: CheckCircle2, desc: "Documents status" },
    { title: "Cancellation Report", value: "0 Cancelled", icon: XCircle, desc: "0% cancellation rate" },
  ];

  return (
    <div className="space-y-6">
      {/* Intro Header */}
      <div className="p-4 rounded-2xl bg-card border border-border flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-emerald-500" />
            Admission Reports & Pipeline Analytics
          </h2>
          <p className="text-xs text-muted-foreground">
            Monitor course & branch admissions, batch allocations, funnel conversion, and average admission time
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-bold text-indigo-600 dark:text-blue-400 bg-indigo-500/10 px-3 py-1.5 rounded-xl border border-blue-500/20">
          <Clock className="h-4 w-4" /> Avg Time to Admit: 4.2 Days
        </div>
      </div>

      {/* Report Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {admissionReportsSummary.map((item, i) => {
          const Icon = item.icon;
          return (
            <div key={i} className="bg-card border border-border rounded-xl p-3 shadow-sm space-y-1.5 hover:border-emerald-500/40 transition-colors">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-[11px] font-semibold truncate">{item.title}</span>
                <Icon className="h-4 w-4 text-emerald-500 flex-shrink-0" />
              </div>
              <div className="text-xl font-extrabold text-foreground">{item.value}</div>
              <div className="text-[10px] text-muted-foreground">{item.desc}</div>
            </div>
          );
        })}
      </div>

      {/* Admission Funnel Visualization */}
      <div className="bg-card border border-border rounded-2xl p-6 shadow-sm space-y-6">
        <div>
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <Filter className="h-4 w-4 text-indigo-500" /> Admissions Conversion Funnel Analysis
          </h3>
          <p className="text-xs text-muted-foreground">
            Stage-by-stage drop-off from initial lead capture to confirmed fee payment
          </p>
        </div>

        <div className="space-y-3 max-w-3xl mx-auto">
          {ADMISSION_FUNNEL_DATA.map((stage, idx) => {
            const widthPct = Math.max(25, 100 - idx * 18);
            const colors = [
              "bg-indigo-600 border-blue-500",
              "bg-indigo-600 border-indigo-500",
              "bg-purple-600 border-purple-500",
              "bg-amber-600 border-amber-500",
              "bg-emerald-600 border-emerald-500",
            ];

            return (
              <div key={idx} className="space-y-1">
                <div className="flex justify-between text-xs font-bold text-foreground px-1">
                  <span>{stage.stage}</span>
                  <span>{stage.count} Candidates ({stage.percentage})</span>
                </div>
                <div className="h-9 bg-muted rounded-xl p-1 overflow-hidden border border-border flex items-center">
                  <div
                    className={`h-full rounded-lg ${colors[idx]} text-white font-bold text-[11px] flex items-center justify-between px-3 transition-all duration-500 shadow-md`}
                    style={{ width: `${widthPct}%` }}
                  >
                    <span className="truncate">{stage.stage}</span>
                    <span>{stage.percentage}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
