"use client";

import React from "react";
import {
  EXECUTIVE_KPIS,
  MONTHLY_TREND_DATA,
  LEAD_SOURCE_DISTRIBUTION,
  BRANCH_PERFORMANCE_DATA,
} from "@/mock/reports-mock";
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
  Legend,
  LineChart,
  Line,
} from "recharts";
import {
  Target,
  UserPlus,
  GraduationCap,
  Users,
  Wallet,
  AlertTriangle,
  TrendingUp,
  Building2,
  ArrowUpRight,
  Sparkles,
  BarChart3,
  Award,
} from "lucide-react";
import { cn } from "@/lib/utils";

const ICON_MAP: Record<string, React.ElementType> = {
  Target,
  UserPlus,
  GraduationCap,
  Users,
  Wallet,
  AlertTriangle,
  TrendingUp,
  Building2,
};

export function ExecutiveSummaryTab() {
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => {
    setMounted(true);
  }, []);

  const defaultExecutiveKPIs = [
    { title: "Total Leads", value: "0", change: "0.0%", isPositive: true, period: "All time", iconName: "Target" },
    { title: "New Leads Today", value: "0", change: "0.0%", isPositive: true, period: "Today", iconName: "UserPlus" },
    { title: "Total Admissions", value: "0", change: "0.0%", isPositive: true, period: "This year", iconName: "GraduationCap" },
    { title: "Active Students", value: "0", change: "0.0%", isPositive: true, period: "Enrolled", iconName: "Users" },
    { title: "Total Fee Collection", value: "₹0", change: "0.0%", isPositive: true, period: "Collected", iconName: "Wallet" },
    { title: "Pending Fees", value: "₹0", change: "0.0%", isPositive: true, period: "Outstanding", iconName: "AlertTriangle" },
    { title: "Admission Conversion %", value: "0.0%", change: "0.0%", isPositive: true, period: "Conversion", iconName: "TrendingUp" },
    { title: "Branch Performance", value: "0/100", change: "0 pts", isPositive: true, period: "Health index", iconName: "Building2" },
  ];
  const kpis = EXECUTIVE_KPIS.length > 0 ? EXECUTIVE_KPIS : defaultExecutiveKPIs;

  return (
    <div className="space-y-6 w-full max-w-full min-w-0">
      {/* Executive Summary Intro */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-4 rounded-2xl bg-gradient-to-r from-blue-900/10 via-indigo-900/10 to-slate-900/10 border border-blue-500/20 min-w-0 w-full">
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-3 rounded-xl bg-indigo-600/10 text-indigo-600 dark:text-blue-400 border border-blue-500/20 flex-shrink-0">
            <Sparkles className="h-6 w-6 animate-pulse" />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-foreground truncate">Executive Overview & CRM Health</h2>
            <p className="text-xs text-muted-foreground truncate">
              Real-time executive snapshot across lead generation, admissions, revenue, and branch rankings
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-xl border border-emerald-500/20 flex-shrink-0">
          <Award className="h-4 w-4" /> CRM Health Score: 100% (Clean)
        </div>
      </div>

      {/* KPI Cards Grid (8 Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi, idx) => {
          const Icon = ICON_MAP[kpi.iconName] || BarChart3;
          return (
            <div
              key={idx}
              className="bg-card border border-border/80 hover:border-blue-500/40 rounded-3xl p-5 shadow-sm hover:shadow-xl hover:shadow-indigo-500/5 transition-all duration-300 space-y-3.5 group relative overflow-hidden"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">{kpi.title}</span>
                <div className="p-2.5 rounded-2xl bg-gradient-to-br from-blue-500/10 to-indigo-500/10 text-indigo-600 dark:text-blue-400 border border-blue-500/20 group-hover:scale-110 group-hover:bg-indigo-600 group-hover:text-white transition-all duration-300 shadow-sm">
                  <Icon className="h-4.5 w-4.5" />
                </div>
              </div>

              <div>
                <div className="text-2xl sm:text-3xl font-black text-foreground tracking-tight group-hover:text-indigo-600 dark:group-hover:text-blue-400 transition-colors">{kpi.value}</div>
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

      {/* Primary Visualizations Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Leads vs Admissions Chart */}
        <div className="lg:col-span-2 bg-card border border-border rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-indigo-500" />
                Leads vs Admissions Trajectory
              </h3>
              <p className="text-xs text-muted-foreground">Monthly conversion trajectory & volume correlation</p>
            </div>
            <div className="flex items-center gap-4 text-xs font-semibold">
              <span className="flex items-center gap-1.5 text-indigo-500">
                <span className="h-2.5 w-2.5 rounded-full bg-indigo-500" /> Leads
              </span>
              <span className="flex items-center gap-1.5 text-emerald-500">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Admissions
              </span>
            </div>
          </div>

          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={MONTHLY_TREND_DATA} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorLeads" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorAdmissions" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--popover)",
                    borderColor: "var(--border)",
                    borderRadius: "12px",
                    fontSize: "12px",
                  }}
                />
                <Area type="monotone" dataKey="leads" stroke="#6366f1" strokeWidth={2} fillOpacity={1} fill="url(#colorLeads)" name="Total Leads" />
                <Area type="monotone" dataKey="admissions" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorAdmissions)" name="Admissions" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Lead Source Distribution Pie Chart */}
        <div className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-4">
          <div>
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              <Target className="h-4 w-4 text-purple-500" />
              Lead Source Distribution
            </h3>
            <p className="text-xs text-muted-foreground">Channel volume & acquisition share</p>
          </div>

          <div className="h-[220px] w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={LEAD_SOURCE_DISTRIBUTION}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={80}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {LEAD_SOURCE_DISTRIBUTION.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--popover)",
                    borderColor: "var(--border)",
                    borderRadius: "12px",
                    fontSize: "12px",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[11px]">
            {LEAD_SOURCE_DISTRIBUTION.slice(0, 4).map((src, i) => (
              <div key={i} className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: src.color }} />
                <span className="text-muted-foreground truncate">{src.name}:</span>
                <span className="font-bold text-foreground">{src.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Visualizations Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Fee Collection Trend */}
        <div className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <Wallet className="h-4 w-4 text-emerald-500" />
                Fee Collection & Pending Trend (₹ Lakhs)
              </h3>
              <p className="text-xs text-muted-foreground">Monthly revenue collected vs overdue deficits</p>
            </div>
          </div>

          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={MONTHLY_TREND_DATA} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--popover)",
                    borderColor: "var(--border)",
                    borderRadius: "12px",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="collection" fill="#10b981" radius={[6, 6, 0, 0]} name="Fee Collection (Lakhs)" />
                <Bar dataKey="pending" fill="#f43f5e" radius={[6, 6, 0, 0]} name="Pending Fees (Lakhs)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Branch-wise Performance Ranking */}
        <div className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-4">
          <div>
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              <Building2 className="h-4 w-4 text-amber-500" />
              Branch Performance & Revenue Share
            </h3>
            <p className="text-xs text-muted-foreground">Comparison of enrolled students and total revenue</p>
          </div>

          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={BRANCH_PERFORMANCE_DATA} layout="vertical" margin={{ top: 5, right: 20, left: 30, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis dataKey="branch" type="category" tick={{ fontSize: 11 }} width={100} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--popover)",
                    borderColor: "var(--border)",
                    borderRadius: "12px",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="admissions" fill="#8b5cf6" radius={[0, 6, 6, 0]} name="Admissions Count" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
