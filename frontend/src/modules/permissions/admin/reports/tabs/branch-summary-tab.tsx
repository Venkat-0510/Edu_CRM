"use client";

import React, { useState, useEffect } from "react";
import {
  BRANCH_KPIS,
  BRANCH_MONTHLY_TREND,
  BRANCH_LEAD_SOURCES,
  BRANCH_COURSES,
  BRANCH_INFO,
} from "@/mock/branch-reports-mock";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  Target,
  UserPlus,
  GraduationCap,
  Users,
  Wallet,
  AlertTriangle,
  TrendingUp,
  Award,
  ArrowUpRight,
  Sparkles,
  Building2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { LiveBranchReportsData } from "@/lib/reports-live-data";

const ICON_MAP: Record<string, React.ElementType> = {
  Target,
  UserPlus,
  GraduationCap,
  Users,
  Wallet,
  AlertTriangle,
  TrendingUp,
  Award,
};

export function BranchSummaryTab({ data }: { data?: LiveBranchReportsData } = {}) {
  const [mounted, setMounted] = useState(false);
  const [showAllKPIs, setShowAllKPIs] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  const branchInfo = data?.branchInfo || BRANCH_INFO;
  const allKPIs = data?.kpis || BRANCH_KPIS;
  const monthlyTrend = data?.monthlyTrend || BRANCH_MONTHLY_TREND;
  const leadSources = data?.leadSources || BRANCH_LEAD_SOURCES;
  const courses = data?.courses || BRANCH_COURSES;
  const displayedKPIs = showAllKPIs ? allKPIs : allKPIs.slice(0, 4);

  return (
    <div className="space-y-6 w-full max-w-full min-w-0">
      {/* 4 Core Summary KPI Cards */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
            Key Performance Metrics ({branchInfo.code})
          </h3>
          <button
            onClick={() => setShowAllKPIs(!showAllKPIs)}
            className="text-xs font-bold text-indigo-600 dark:text-blue-400 hover:underline"
          >
            {showAllKPIs ? "Show Top 4 Only" : "View All 8 Metrics →"}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {displayedKPIs.map((kpi, idx) => {
            const Icon = ICON_MAP[kpi.iconName] || TrendingUp;
            return (
              <div
                key={idx}
                className="bg-card border border-border/80 hover:border-blue-500/40 rounded-3xl p-5 shadow-sm hover:shadow-md transition-all space-y-3 group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400">{kpi.title}</span>
                  <div className="p-2 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-blue-400 border border-blue-500/20 group-hover:scale-105 transition-transform">
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                </div>

                <div>
                  <div className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">{kpi.value}</div>
                  <div className="flex items-center gap-1.5 mt-1.5 text-[11px]">
                    <span
                      className={cn(
                        "font-extrabold flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px]",
                        kpi.isPositive
                          ? "text-emerald-700 bg-emerald-500/10 dark:text-emerald-400 border border-emerald-500/20"
                          : "text-rose-700 bg-rose-500/10 dark:text-rose-400 border border-rose-500/20"
                      )}
                    >
                      {kpi.change}
                      <ArrowUpRight className="h-3 w-3" />
                    </span>
                    <span className="text-muted-foreground font-medium">{kpi.period}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Visualizations Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Monthly Admissions Trajectory */}
        <div className="lg:col-span-2 bg-card border border-border rounded-3xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <TrendingUp className="h-4.5 w-4.5 text-indigo-500" />
                Branch Monthly Admissions & Leads Trajectory
              </h3>
              <p className="text-xs text-muted-foreground">Monthly conversion trajectory for {branchInfo.name}</p>
            </div>
          </div>

          <div className="h-[280px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="blrColorLeads" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="blrColorAdmissions" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: "var(--popover)", borderColor: "var(--border)", borderRadius: "12px", fontSize: "12px" }} />
                <Area type="monotone" dataKey="leads" stroke="#6366f1" strokeWidth={2.5} fillOpacity={1} fill="url(#blrColorLeads)" name="Branch Leads" />
                <Area type="monotone" dataKey="admissions" stroke="#10b981" strokeWidth={2.5} fillOpacity={1} fill="url(#blrColorAdmissions)" name="Admissions" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Lead Source Pie Chart */}
        <div className="bg-card border border-border rounded-3xl p-6 shadow-sm space-y-4">
          <div>
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              <Target className="h-4.5 w-4.5 text-purple-500" />
              Branch Lead Sources
            </h3>
            <p className="text-xs text-muted-foreground">Acquisition channels for {branchInfo.name}</p>
          </div>

          <div className="h-[220px] w-full min-w-0 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={leadSources} cx="50%" cy="50%" innerRadius={50} outerRadius={75} paddingAngle={4} dataKey="value">
                  {leadSources.map((entry, index) => (
                    <Cell key={index} fill={entry.fill || entry.color || "#6366f1"} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: "var(--popover)", borderColor: "var(--border)", borderRadius: "12px", fontSize: "12px" }} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[11px]">
            {leadSources.map((src, i) => (
              <div key={i} className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: src.fill || src.color || "#6366f1" }} />
                <span className="text-muted-foreground truncate">{src.name}:</span>
                <span className="font-bold text-foreground">{src.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Visualizations Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Fee Collection vs Pending Liability Bar Chart */}
        <div className="bg-card border border-border rounded-3xl p-6 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <Wallet className="h-4.5 w-4.5 text-emerald-500" /> Branch Fee Collections vs Pending Liability (₹ Lakhs)
          </h3>

          <div className="h-[240px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: "var(--popover)", borderColor: "var(--border)", borderRadius: "12px", fontSize: "12px" }} />
                <Bar dataKey="collection" fill="#10b981" radius={[6, 6, 0, 0]} name="Collections (Lakhs)" />
                <Bar dataKey="pending" fill="#f43f5e" radius={[6, 6, 0, 0]} name="Pending (Lakhs)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Course-wise Enrolment Table */}
        <div className="bg-card border border-border rounded-3xl p-6 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <GraduationCap className="h-4.5 w-4.5 text-indigo-500" /> Course Enrolment Breakdown
          </h3>

          <div className="overflow-x-auto rounded-2xl border border-border/80">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/60 text-muted-foreground uppercase text-[10px] tracking-wider font-bold">
                <tr>
                  <th className="px-4 py-3">Course Name</th>
                  <th className="px-4 py-3">Enrolled</th>
                  <th className="px-4 py-3">Admissions (2026)</th>
                  <th className="px-4 py-3">Total Leads</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border font-medium">
                {courses.map((c, idx) => (
                  <tr key={idx} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 font-bold text-foreground">{c.course}</td>
                    <td className="px-4 py-3 font-bold text-indigo-600">{c.students}</td>
                    <td className="px-4 py-3 font-bold text-emerald-600">{c.admissions}</td>
                    <td className="px-4 py-3 font-bold text-foreground">{c.leads || c.admissions}</td>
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
