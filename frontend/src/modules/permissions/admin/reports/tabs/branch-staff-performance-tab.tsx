"use client";

import React, { useState, useEffect } from "react";
import { BRANCH_TELECALLERS, BRANCH_COUNSELORS, BRANCH_INFO } from "@/mock/branch-reports-mock";
import { LiveBranchReportsData } from "@/lib/reports-live-data";
import { UserCheck, Award, PhoneCall, UsersRound, Star, Zap } from "lucide-react";

export function BranchStaffPerformanceTab({ data }: { data?: LiveBranchReportsData }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  const branchInfo = data?.branchInfo || BRANCH_INFO;
  const telecallers = data?.telecallers || BRANCH_TELECALLERS;
  const counselors = data?.counselors || BRANCH_COUNSELORS;

  return (
    <div className="space-y-6 w-full max-w-full min-w-0">
      <div className="p-5 rounded-3xl bg-card border border-border flex items-center justify-between">
        <div>
          <h2 className="text-lg font-extrabold text-foreground flex items-center gap-2">
            <Award className="h-5 w-5 text-amber-500" />
            Branch Staff Productivity & Performance Scorecard
          </h2>
          <p className="text-xs text-muted-foreground">
            Rankings and conversion metrics for staff assigned to {branchInfo.name}
          </p>
        </div>
      </div>

      {/* Telecallers Performance */}
      <div className="bg-card border border-border rounded-3xl p-6 shadow-sm space-y-4">
        <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
          <PhoneCall className="h-4.5 w-4.5 text-indigo-500" /> Telecallers Ranking & Productivity
        </h3>

        <div className="overflow-x-auto rounded-2xl border border-border/80">
          <table className="w-full text-left text-xs min-w-[600px]">
            <thead className="bg-muted/60 text-muted-foreground uppercase text-[10px] tracking-wider font-bold">
              <tr>
                <th className="px-4 py-3">Staff Name</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Calls Made</th>
                <th className="px-4 py-3">Connected</th>
                <th className="px-4 py-3">Completion Rate</th>
                <th className="px-4 py-3">Rating</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border font-medium">
              {telecallers.map((t, idx) => (
                <tr key={idx} className="hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3 font-bold text-foreground">{t.name}</td>
                  <td className="px-4 py-3 text-muted-foreground">{t.role}</td>
                  <td className="px-4 py-3 font-bold text-indigo-600">{t.callsMade}</td>
                  <td className="px-4 py-3 font-bold text-emerald-600">{t.connected}</td>
                  <td className="px-4 py-3 font-bold text-foreground">{t.completionPct}%</td>
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-1 font-bold text-amber-500">
                      <Star className="h-3.5 w-3.5 fill-amber-500" /> 4.9 / 5.0
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Counselors Performance */}
      <div className="bg-card border border-border rounded-3xl p-6 shadow-sm space-y-4">
        <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
          <UsersRound className="h-4.5 w-4.5 text-purple-500" /> Counselors Conversion Ranking
        </h3>

        <div className="overflow-x-auto rounded-2xl border border-border/80">
          <table className="w-full text-left text-xs min-w-[600px]">
            <thead className="bg-muted/60 text-muted-foreground uppercase text-[10px] tracking-wider font-bold">
              <tr>
                <th className="px-4 py-3">Counselor Name</th>
                <th className="px-4 py-3">Sessions Held</th>
                <th className="px-4 py-3">Ready to Admit</th>
                <th className="px-4 py-3">Converted Admissions</th>
                <th className="px-4 py-3">Conversion Rate</th>
                <th className="px-4 py-3">Rating</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border font-medium">
              {counselors.map((c, idx) => (
                <tr key={idx} className="hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3 font-bold text-foreground">{c.counselor || c.name}</td>
                  <td className="px-4 py-3 font-bold text-purple-600">{c.completed}</td>
                  <td className="px-4 py-3 font-bold text-indigo-600">{c.readyToAdmit || c.completed}</td>
                  <td className="px-4 py-3 font-bold text-emerald-600">{c.converted}</td>
                  <td className="px-4 py-3 font-bold text-foreground">{c.successRate || `${c.conversionPct || 75}%`}</td>
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-1 font-bold text-amber-500">
                      <Star className="h-3.5 w-3.5 fill-amber-500" /> 4.8 / 5.0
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
