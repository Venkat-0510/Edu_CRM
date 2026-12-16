"use client";

import React, { useState, useEffect } from "react";
import { BRANCH_COUNSELORS, BRANCH_INFO } from "@/mock/branch-reports-mock";
import { LiveBranchReportsData } from "@/lib/reports-live-data";
import { UsersRound, CheckCircle2, Award, TrendingUp } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";

export function BranchCounselingReportsTab({ data }: { data?: LiveBranchReportsData }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  const branchInfo = data?.branchInfo || BRANCH_INFO;
  const counselors = data?.counselors || BRANCH_COUNSELORS;

  return (
    <div className="space-y-6 w-full max-w-full min-w-0">
      <div className="p-5 rounded-3xl bg-card border border-border flex items-center justify-between">
        <div>
          <h2 className="text-lg font-extrabold text-foreground flex items-center gap-2">
            <UsersRound className="h-5 w-5 text-purple-500" />
            Branch Counseling Reports & Counselor Performance
          </h2>
          <p className="text-xs text-muted-foreground">
            Student counseling sessions and conversion success rates for {branchInfo.name}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-card border border-border rounded-3xl p-6 shadow-sm space-y-4 lg:col-span-1">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <Award className="h-4.5 w-4.5 text-amber-500" /> Sessions Converted
          </h3>

          <div className="h-[250px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={counselors} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="counselor" tick={{ fontSize: 9 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: "var(--popover)", borderColor: "var(--border)", borderRadius: "12px", fontSize: "12px" }} />
                <Bar dataKey="completed" fill="#8b5cf6" radius={[6, 6, 0, 0]} name="Sessions Held" />
                <Bar dataKey="converted" fill="#10b981" radius={[6, 6, 0, 0]} name="Converted" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-card border border-border rounded-3xl p-6 shadow-sm space-y-4 lg:col-span-2">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <TrendingUp className="h-4.5 w-4.5 text-emerald-500" /> Counselor-wise Conversion Matrix
          </h3>

          <div className="overflow-x-auto rounded-2xl border border-border/80">
            <table className="w-full text-left text-xs min-w-[600px]">
              <thead className="bg-muted/60 text-muted-foreground uppercase text-[10px] tracking-wider font-bold">
                <tr>
                  <th className="px-4 py-3">Counselor Name</th>
                  <th className="px-4 py-3">Sessions Held</th>
                  <th className="px-4 py-3">Rescheduled / Missed</th>
                  <th className="px-4 py-3">Ready to Admit</th>
                  <th className="px-4 py-3">Converted</th>
                  <th className="px-4 py-3">Success Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border font-medium">
                {counselors.map((row, idx) => (
                  <tr key={idx} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 font-bold text-foreground">{row.counselor || row.name}</td>
                    <td className="px-4 py-3 font-bold text-purple-600">{row.completed}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      <span className="text-amber-600 font-bold">{row.rescheduled || 0}</span> / <span className="text-rose-600 font-bold">{row.missed || 0}</span>
                    </td>
                    <td className="px-4 py-3 text-indigo-600 font-bold">{row.readyToAdmit || row.completed}</td>
                    <td className="px-4 py-3 text-emerald-600 font-bold">{row.converted}</td>
                    <td className="px-4 py-3 font-extrabold text-foreground">
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                        {row.successRate || `${row.conversionPct || 75}%`}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
