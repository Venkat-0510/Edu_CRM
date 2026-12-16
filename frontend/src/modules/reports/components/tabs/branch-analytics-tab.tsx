"use client";

import React from "react";
import { BRANCH_PERFORMANCE_DATA } from "@/mock/reports-mock";
import {
  Building2,
  Trophy,
  AlertTriangle,
  TrendingUp,
  Target,
  GraduationCap,
  Wallet,
  Clock,
  Award,
} from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";

export function BranchAnalyticsTab() {
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;
  const topBranch = BRANCH_PERFORMANCE_DATA[0] || { branch: "None", admissions: 0, revenue: 0 };
  const lowestBranch = BRANCH_PERFORMANCE_DATA[BRANCH_PERFORMANCE_DATA.length - 1] || { branch: "None", admissions: 0, revenue: 0 };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-4 rounded-2xl bg-card border border-border flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            <Building2 className="h-5 w-5 text-amber-500" />
            Branch Analytics & Cross-Campus Comparison
          </h2>
          <p className="text-xs text-muted-foreground">
            Benchmarking leads, admissions, revenue, pending liabilities, and conversion rates across all organization branches
          </p>
        </div>
      </div>

      {/* Top vs Lowest Highlights */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Top Performing Branch */}
        <div className="bg-gradient-to-br from-amber-500/10 via-emerald-500/10 to-card border border-amber-500/30 rounded-2xl p-5 shadow-sm flex items-start justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-extrabold text-xs">
              <Trophy className="h-4 w-4" /> Top Performing Branch
            </div>
            <div className="text-xl font-extrabold text-foreground">{topBranch.branch}</div>
            <div className="text-xs text-muted-foreground space-y-1">
              <div>Total Admissions: <span className="font-bold text-foreground">{topBranch.admissions}</span> (0% Conv)</div>
              <div>Revenue Collected: <span className="font-bold text-emerald-600">₹{topBranch.revenue} Cr</span></div>
            </div>
          </div>
          <div className="px-3 py-1 rounded-xl bg-amber-500/20 text-amber-600 font-extrabold text-xs border border-amber-500/30">
            Rank #1
          </div>
        </div>

        {/* Lowest Performing Branch */}
        <div className="bg-gradient-to-br from-rose-500/10 via-slate-500/10 to-card border border-rose-500/30 rounded-2xl p-5 shadow-sm flex items-start justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400 font-extrabold text-xs">
              <AlertTriangle className="h-4 w-4" /> Lowest Performing Branch (Requires Focus)
            </div>
            <div className="text-xl font-extrabold text-foreground">{lowestBranch.branch}</div>
            <div className="text-xs text-muted-foreground space-y-1">
              <div>Total Admissions: <span className="font-bold text-foreground">{lowestBranch.admissions}</span> (0% Conv)</div>
              <div>Revenue Collected: <span className="font-bold text-slate-400">₹{lowestBranch.revenue} Cr</span></div>
            </div>
          </div>
          <div className="px-3 py-1 rounded-xl bg-rose-500/20 text-rose-600 font-extrabold text-xs border border-rose-500/30">
            Action Needed
          </div>
        </div>
      </div>

      {/* Comparison Chart */}
      <div className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-4">
        <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-indigo-500" /> Multi-Branch Revenue vs Pending Fee Liability (₹ Cr)
        </h3>

        <div className="h-[260px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={BRANCH_PERFORMANCE_DATA} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
              <XAxis dataKey="branch" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ backgroundColor: "var(--popover)", borderColor: "var(--border)", borderRadius: "12px", fontSize: "12px" }} />
              <Bar dataKey="revenue" fill="#10b981" radius={[6, 6, 0, 0]} name="Revenue Collected (Cr)" />
              <Bar dataKey="pending" fill="#f43f5e" radius={[6, 6, 0, 0]} name="Pending Fee (Cr)" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Full Comparison Table */}
      <div className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-4">
        <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
          <Building2 className="h-4 w-4 text-indigo-500" /> Full Branch Metrics Matrix
        </h3>

        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted/60 text-muted-foreground uppercase text-[10px] tracking-wider font-bold">
              <tr>
                <th className="px-4 py-3">Branch Location</th>
                <th className="px-4 py-3">Total Leads</th>
                <th className="px-4 py-3">Admissions</th>
                <th className="px-4 py-3">Conversion Rate</th>
                <th className="px-4 py-3">Revenue Collected</th>
                <th className="px-4 py-3">Pending Fee</th>
                <th className="px-4 py-3">Performance Index</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border font-medium">
              {BRANCH_PERFORMANCE_DATA.map((b, idx) => (
                <tr key={idx} className="hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3 font-bold text-foreground flex items-center gap-2">
                    <span className="p-1 rounded bg-indigo-500/10 text-indigo-500 font-extrabold text-[10px]">#{idx + 1}</span>
                    {b.branch}
                  </td>
                  <td className="px-4 py-3 font-bold text-indigo-600">{b.leads}</td>
                  <td className="px-4 py-3 font-bold text-emerald-600">{b.admissions}</td>
                  <td className="px-4 py-3 font-bold text-purple-600">{b.conversion}%</td>
                  <td className="px-4 py-3 font-bold text-foreground">₹{b.revenue} Cr</td>
                  <td className="px-4 py-3 text-rose-600 font-bold">₹{b.pending} Cr</td>
                  <td className="px-4 py-3">
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 font-bold">
                      {(95 - idx * 4).toFixed(1)} / 100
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
