"use client";

import React, { useState } from "react";
import { FOLLOWUP_USER_METRICS, COUNSELOR_PERFORMANCE_METRICS } from "@/mock/reports-mock";
import {
  Users,
  PhoneCall,
  UsersRound,
  ShieldCheck,
  CheckCircle2,
  FileCheck,
  Award,
  Wallet,
  TrendingUp,
} from "lucide-react";

export function UserPerformanceTab() {
  const [activeRole, setActiveRole] = useState<"Telecaller" | "Counselor" | "Admission Executive">("Telecaller");

  const admissionExecutives: any[] = [];

  return (
    <div className="space-y-6">
      {/* Header & Role Selector */}
      <div className="p-4 rounded-2xl bg-card border border-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            <Award className="h-5 w-5 text-amber-500" />
            Staff Productivity & User Performance Scorecard
          </h2>
          <p className="text-xs text-muted-foreground">
            Role-specific productivity metrics for Telecallers, Counselors, and Admission Executives
          </p>
        </div>

        {/* Role Toggle */}
        <div className="flex items-center gap-1.5 p-1 bg-muted rounded-xl border border-border">
          {(["Telecaller", "Counselor", "Admission Executive"] as const).map((role) => (
            <button
              key={role}
              onClick={() => setActiveRole(role)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeRole === role
                  ? "bg-primary text-white shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {role}s
            </button>
          ))}
        </div>
      </div>

      {/* Role specific content */}
      {activeRole === "Telecaller" && (
        <div className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              <PhoneCall className="h-4 w-4 text-indigo-500" /> Telecaller Scorecard (Leads, Calls, Follow-ups)
            </h3>
          </div>

          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/60 text-muted-foreground uppercase text-[10px] tracking-wider font-bold">
                <tr>
                  <th className="px-4 py-3">Telecaller</th>
                  <th className="px-4 py-3">Leads Handled</th>
                  <th className="px-4 py-3">Calls Made</th>
                  <th className="px-4 py-3">Calls Connected</th>
                  <th className="px-4 py-3">Follow-ups Completed</th>
                  <th className="px-4 py-3">Conversion %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border font-medium">
                {FOLLOWUP_USER_METRICS.map((row, idx) => (
                  <tr key={idx} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 font-bold text-foreground">{row.name}</td>
                    <td className="px-4 py-3 font-bold text-purple-600">450</td>
                    <td className="px-4 py-3 text-indigo-600 font-bold">{row.callsMade}</td>
                    <td className="px-4 py-3 text-emerald-600 font-bold">{row.connected}</td>
                    <td className="px-4 py-3 text-foreground font-semibold">{row.callsMade - row.missed}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 font-bold border border-emerald-500/20">
                        {row.completionPct}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeRole === "Counselor" && (
        <div className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              <UsersRound className="h-4 w-4 text-purple-500" /> Counselor Scorecard (Sessions & Admissions)
            </h3>
          </div>

          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/60 text-muted-foreground uppercase text-[10px] tracking-wider font-bold">
                <tr>
                  <th className="px-4 py-3">Counselor</th>
                  <th className="px-4 py-3">Sessions Conducted</th>
                  <th className="px-4 py-3">Admissions Converted</th>
                  <th className="px-4 py-3">Ready to Admit</th>
                  <th className="px-4 py-3">Counseling Success Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border font-medium">
                {COUNSELOR_PERFORMANCE_METRICS.map((row, idx) => (
                  <tr key={idx} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 font-bold text-foreground">{row.counselor}</td>
                    <td className="px-4 py-3 font-bold text-purple-600">{row.completed}</td>
                    <td className="px-4 py-3 text-emerald-600 font-bold">{row.converted}</td>
                    <td className="px-4 py-3 text-indigo-600 font-bold">{row.readyToAdmit}</td>
                    <td className="px-4 py-3 font-extrabold text-foreground">
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                        {row.successRate}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeRole === "Admission Executive" && (
        <div className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              <FileCheck className="h-4 w-4 text-emerald-500" /> Admission Executive Scorecard (Processed & Fees)
            </h3>
          </div>

          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/60 text-muted-foreground uppercase text-[10px] tracking-wider font-bold">
                <tr>
                  <th className="px-4 py-3">Admission Executive</th>
                  <th className="px-4 py-3">Branch Location</th>
                  <th className="px-4 py-3">Admissions Processed</th>
                  <th className="px-4 py-3">Fee Collection Handled</th>
                  <th className="px-4 py-3">Documents Verified</th>
                  <th className="px-4 py-3">Verification Accuracy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border font-medium">
                {admissionExecutives.map((exec, idx) => (
                  <tr key={idx} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 font-bold text-foreground">{exec.name}</td>
                    <td className="px-4 py-3 text-muted-foreground">{exec.branch}</td>
                    <td className="px-4 py-3 font-bold text-indigo-600">{exec.processed}</td>
                    <td className="px-4 py-3 text-emerald-600 font-bold">{exec.feeCollected}</td>
                    <td className="px-4 py-3 text-purple-600 font-bold">{exec.docsVerified}</td>
                    <td className="px-4 py-3 font-bold text-foreground">{exec.accuracy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
