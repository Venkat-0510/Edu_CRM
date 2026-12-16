"use client";

import React from "react";
import { COUNSELOR_PERFORMANCE_METRICS } from "@/mock/reports-mock";
import {
  UsersRound,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Sparkles,
  Award,
  BookOpen,
  DollarSign,
  TrendingUp,
} from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";

export function CounselingReportsTab() {
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;
  const counselingSummary = [
    { title: "Total Counseling Sessions", value: "0", icon: UsersRound, color: "text-purple-500", bg: "bg-purple-500/10" },
    { title: "Completed Sessions", value: "0", icon: CheckCircle2, color: "text-emerald-500", bg: "bg-emerald-500/10" },
    { title: "Missed Sessions", value: "0", icon: XCircle, color: "text-rose-500", bg: "bg-rose-500/10" },
    { title: "Rescheduled Sessions", value: "0", icon: RotateCcw, color: "text-amber-500", bg: "bg-amber-500/10" },
    { title: "Admission Ready Candidates", value: "0", icon: Sparkles, color: "text-indigo-500", bg: "bg-indigo-500/10" },
    { title: "Course Recommendation Report", value: "0% Match", icon: BookOpen, color: "text-indigo-500", bg: "bg-indigo-500/10" },
    { title: "Scholarship Discussion Report", value: "0 Granted", icon: DollarSign, color: "text-emerald-500", bg: "bg-emerald-500/10" },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-4 rounded-2xl bg-card border border-border flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            <UsersRound className="h-5 w-5 text-purple-500" />
            Counseling Reports & Counselor Performance
          </h2>
          <p className="text-xs text-muted-foreground">
            Track student counseling sessions, course recommendations, scholarship audits, and counselor conversion rates
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-3">
        {counselingSummary.map((item, i) => {
          const Icon = item.icon;
          return (
            <div key={i} className="bg-card border border-border rounded-xl p-3 shadow-sm space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-muted-foreground truncate">{item.title}</span>
                <div className={`p-1.5 rounded-lg ${item.bg} ${item.color}`}>
                  <Icon className="h-3.5 w-3.5" />
                </div>
              </div>
              <div className="text-lg font-extrabold text-foreground">{item.value}</div>
            </div>
          );
        })}
      </div>

      {/* Chart and Counselor Table */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sessions per Counselor Chart */}
        <div className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-3 lg:col-span-1">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <Award className="h-4 w-4 text-amber-500" /> Sessions Converted by Counselor
          </h3>
          <p className="text-xs text-muted-foreground">Total sessions held vs enrolled students</p>

          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={COUNSELOR_PERFORMANCE_METRICS} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="counselor" tick={{ fontSize: 9 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: "var(--popover)", borderColor: "var(--border)", borderRadius: "12px", fontSize: "12px" }} />
                <Bar dataKey="completed" fill="#8b5cf6" radius={[6, 6, 0, 0]} name="Sessions Held" />
                <Bar dataKey="converted" fill="#10b981" radius={[6, 6, 0, 0]} name="Admissions Converted" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Performance Table */}
        <div className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-4 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-emerald-500" /> Counselor-wise Conversion Breakdown
            </h3>
            <span className="text-xs text-muted-foreground">Ranked by success rate</span>
          </div>

          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-left text-xs">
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
                {COUNSELOR_PERFORMANCE_METRICS.map((row, idx) => (
                  <tr key={idx} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 font-bold text-foreground">{row.counselor}</td>
                    <td className="px-4 py-3 font-bold text-purple-600">{row.completed}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      <span className="text-amber-600 font-bold">{row.rescheduled}</span> / <span className="text-rose-600 font-bold">{row.missed}</span>
                    </td>
                    <td className="px-4 py-3 text-indigo-600 font-bold">{row.readyToAdmit}</td>
                    <td className="px-4 py-3 text-emerald-600 font-bold">{row.converted}</td>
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
      </div>
    </div>
  );
}
