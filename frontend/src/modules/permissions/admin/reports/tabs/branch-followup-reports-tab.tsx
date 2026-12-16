"use client";

import React, { useState, useEffect } from "react";
import { BRANCH_TELECALLERS, BRANCH_INFO } from "@/mock/branch-reports-mock";
import { LiveBranchReportsData } from "@/lib/reports-live-data";
import { PhoneCall, CheckCircle2, Clock, AlertCircle, TrendingUp, UserCheck, Zap, PhoneForwarded } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";

export function BranchFollowupReportsTab({ data }: { data?: LiveBranchReportsData }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  const branchInfo = data?.branchInfo || BRANCH_INFO;
  const telecallers = data?.telecallers || BRANCH_TELECALLERS;

  return (
    <div className="space-y-6 w-full max-w-full min-w-0">
      <div className="p-5 rounded-3xl bg-card border border-border flex items-center justify-between">
        <div>
          <h2 className="text-lg font-extrabold text-foreground flex items-center gap-2">
            <PhoneCall className="h-5 w-5 text-indigo-500" />
            Branch Follow-up Reports & Telecaller Efficiency
          </h2>
          <p className="text-xs text-muted-foreground">
            Call volume, response times, and follow-up completion for {branchInfo.name}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-card border border-border rounded-3xl p-6 shadow-sm space-y-4 lg:col-span-1">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <PhoneForwarded className="h-4.5 w-4.5 text-indigo-500" /> Telecaller Call Volume
          </h3>

          <div className="h-[250px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={telecallers} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: "var(--popover)", borderColor: "var(--border)", borderRadius: "12px", fontSize: "12px" }} />
                <Bar dataKey="callsMade" fill="#6366f1" radius={[6, 6, 0, 0]} name="Calls Made" />
                <Bar dataKey="connected" fill="#10b981" radius={[6, 6, 0, 0]} name="Connected" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-card border border-border rounded-3xl p-6 shadow-sm space-y-4 lg:col-span-2">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <UserCheck className="h-4.5 w-4.5 text-emerald-500" /> Branch Telecallers Scorecard
          </h3>

          <div className="overflow-x-auto rounded-2xl border border-border/80">
            <table className="w-full text-left text-xs min-w-[600px]">
              <thead className="bg-muted/60 text-muted-foreground uppercase text-[10px] tracking-wider font-bold">
                <tr>
                  <th className="px-4 py-3">Telecaller Name</th>
                  <th className="px-4 py-3">Calls Made</th>
                  <th className="px-4 py-3">Connected</th>
                  <th className="px-4 py-3">Pending / Missed</th>
                  <th className="px-4 py-3">Completion %</th>
                  <th className="px-4 py-3">Avg Response</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border font-medium">
                {telecallers.map((row, idx) => (
                  <tr key={idx} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3">
                      <div className="font-bold text-foreground">{row.name}</div>
                      <div className="text-[10px] text-muted-foreground">{row.role}</div>
                    </td>
                    <td className="px-4 py-3 font-bold text-indigo-600">{row.callsMade}</td>
                    <td className="px-4 py-3 font-bold text-emerald-600">{row.connected}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      <span className="text-amber-600 font-bold">{row.pending}</span> / <span className="text-rose-600 font-bold">{row.missed}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 font-bold border border-emerald-500/20">
                        {row.completionPct}%
                      </span>
                    </td>
                    <td className="px-4 py-3 font-bold text-foreground">{row.avgResponse}</td>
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
