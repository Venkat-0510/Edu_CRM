"use client";

import React, { useState, useEffect } from "react";
import { BRANCH_ADMISSION_FUNNEL, BRANCH_INFO } from "@/mock/branch-reports-mock";
import { LiveBranchReportsData } from "@/lib/reports-live-data";
import { GraduationCap, Filter, Clock } from "lucide-react";

export function BranchAdmissionReportsTab({ data }: { data?: LiveBranchReportsData }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  const branchInfo = data?.branchInfo || BRANCH_INFO;
  const admissionFunnel = data?.admissionFunnel || BRANCH_ADMISSION_FUNNEL;

  return (
    <div className="space-y-6 w-full max-w-full min-w-0">
      <div className="p-5 rounded-3xl bg-card border border-border flex items-center justify-between">
        <div>
          <h2 className="text-lg font-extrabold text-foreground flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-emerald-500" />
            Branch Admission Reports & Conversion Funnel
          </h2>
          <p className="text-xs text-muted-foreground">
            Admission pipeline statistics and stage drop-offs for {branchInfo.name}
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-bold text-indigo-600 dark:text-blue-400 bg-indigo-500/10 px-3.5 py-1.5 rounded-2xl border border-blue-500/20">
          <Clock className="h-4 w-4" /> Avg Time to Admit: 3.8 Days
        </div>
      </div>

      <div className="bg-card border border-border rounded-3xl p-6 shadow-sm space-y-6">
        <div>
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <Filter className="h-4.5 w-4.5 text-indigo-500" /> Stage-by-Stage Branch Conversion Funnel
          </h3>
          <p className="text-xs text-muted-foreground">Drop-off from lead capture to final admission</p>
        </div>

        <div className="space-y-3 max-w-3xl mx-auto">
          {admissionFunnel.map((stage, idx) => {
            const widthPct = Math.max(25, 100 - idx * 18);
            const colors = [
              "bg-indigo-600 border-blue-500",
              "bg-indigo-600 border-indigo-500",
              "bg-purple-600 border-purple-500",
              "bg-amber-600 border-amber-500",
              "bg-emerald-600 border-emerald-500",
            ];

            const pctLabel = Number(stage.count) > 0 ? (stage.percentage || stage.pct || "0%") : "0%";

            return (
              <div key={idx} className="space-y-1">
                <div className="flex justify-between text-xs font-bold text-foreground px-1">
                  <span>{stage.stage}</span>
                  <span>{stage.count} Candidates ({pctLabel})</span>
                </div>
                <div className="h-9 bg-muted rounded-xl p-1 overflow-hidden border border-border flex items-center">
                  <div
                    className={`h-full rounded-lg ${colors[idx % colors.length]} text-white font-bold text-[11px] flex items-center justify-between px-3 transition-all duration-500 shadow-md`}
                    style={{ width: `${widthPct}%` }}
                  >
                    <span className="truncate">{stage.stage}</span>
                    <span>{pctLabel}</span>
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
