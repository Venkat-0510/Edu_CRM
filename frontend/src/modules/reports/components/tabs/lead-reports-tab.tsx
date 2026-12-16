"use client";

import React from "react";
import {
  LEAD_SOURCE_DISTRIBUTION,
  MONTHLY_TREND_DATA,
  CAMPAIGN_PERFORMANCE_DATA,
} from "@/mock/reports-mock";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  LineChart,
  Line,
} from "recharts";
import {
  Target,
  Megaphone,
  TrendingUp,
  UserCheck,
  UserX,
  Copy,
  Layers,
  Sparkles,
  ArrowUpRight,
  Filter,
} from "lucide-react";

export function LeadReportsTab() {
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;
  const leadReportsSummary = [
    { title: "Total Leads", value: "0", change: "0.0%", icon: Target, desc: "All campaigns combined" },
    { title: "Daily Leads Avg", value: "0 / Day", change: "0.0%", icon: TrendingUp, desc: "Rolling 30-day average" },
    { title: "Monthly Leads", value: "0", change: "0.0%", icon: Layers, desc: "Current month count" },
    { title: "Branch-wise Leads", value: "0 Branches", change: "0% Sync", icon: Target, desc: "Branch lead count" },
    { title: "Course-wise Leads", value: "0 Courses", change: "Top: None", icon: Sparkles, desc: "Course interest breakdown" },
    { title: "Source-wise Leads", value: "0 Sources", change: "None", icon: Megaphone, desc: "Acquisition channels" },
    { title: "Campaign ROI", value: "0.0x ROI", change: "₹0 CPA", icon: ArrowUpRight, desc: "Cost per acquisition" },
    { title: "Conversion Rate", value: "0.0%", change: "0.0%", icon: UserCheck, desc: "Leads to admissions" },
    { title: "Lost Leads", value: "0", change: "0.0%", icon: UserX, desc: "Unresponsive / Dropped" },
    { title: "Duplicate Leads", value: "0", change: "None", icon: Copy, desc: "Cleaned by system" },
  ];

  return (
    <div className="space-y-6">
      {/* Intro header */}
      <div className="flex items-center justify-between p-4 rounded-2xl bg-card border border-border">
        <div>
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            <Megaphone className="h-5 w-5 text-indigo-500" />
            Lead Reports & Marketing Analytics
          </h2>
          <p className="text-xs text-muted-foreground">
            Analyze campaign performance, acquisition channels, conversion efficiency, and lead hygiene
          </p>
        </div>
      </div>

      {/* 10 Report Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
        {leadReportsSummary.map((item, i) => {
          const Icon = item.icon;
          return (
            <div key={i} className="bg-card border border-border rounded-xl p-3 shadow-sm hover:border-blue-500/40 transition-all space-y-1.5">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-[11px] font-semibold truncate">{item.title}</span>
                <Icon className="h-3.5 w-3.5 text-indigo-500 flex-shrink-0" />
              </div>
              <div className="text-lg font-extrabold text-foreground">{item.value}</div>
              <div className="text-[10px] text-muted-foreground flex items-center gap-1">
                <span className="text-muted-foreground font-bold">{item.change}</span>
                <span className="truncate">• {item.desc}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Lead Source Pie Chart */}
        <div className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-3">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <Target className="h-4 w-4 text-indigo-500" /> Lead Source Distribution
          </h3>
          <p className="text-xs text-muted-foreground">Share by acquisition channel</p>

          <div className="h-[230px] w-full flex items-center justify-center">
            {LEAD_SOURCE_DISTRIBUTION.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={LEAD_SOURCE_DISTRIBUTION} cx="50%" cy="50%" innerRadius={50} outerRadius={75} paddingAngle={4} dataKey="value">
                    {LEAD_SOURCE_DISTRIBUTION.map((e: any, idx: number) => (
                      <Cell key={idx} fill={e.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: "var(--popover)", borderColor: "var(--border)", borderRadius: "12px", fontSize: "12px" }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-xs text-muted-foreground text-center">No lead source distribution data available</div>
            )}
          </div>
        </div>

        {/* Monthly Lead Trend Line Chart */}
        <div className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-3 lg:col-span-2">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-emerald-500" /> Monthly Lead Trend
          </h3>
          <p className="text-xs text-muted-foreground">Inbound lead volume trajectory over time</p>

          <div className="h-[230px] w-full flex items-center justify-center">
            {MONTHLY_TREND_DATA.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={MONTHLY_TREND_DATA} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ backgroundColor: "var(--popover)", borderColor: "var(--border)", borderRadius: "12px", fontSize: "12px" }} />
                  <Line type="monotone" dataKey="leads" stroke="#6366f1" strokeWidth={3} dot={{ r: 4 }} name="Total Leads" />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-xs text-muted-foreground text-center">No monthly lead trend data available</div>
            )}
          </div>
        </div>
      </div>

      {/* Campaign Performance Bar Chart & Table */}
      <div className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-purple-500" /> Campaign Performance & Acquisition Cost
            </h3>
            <p className="text-xs text-muted-foreground">Ad campaign volume, qualified leads, and CPA breakdown</p>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted/60 text-muted-foreground uppercase text-[10px] tracking-wider font-bold">
              <tr>
                <th className="px-4 py-3">Campaign Name</th>
                <th className="px-4 py-3">Total Leads</th>
                <th className="px-4 py-3">Qualified Leads</th>
                <th className="px-4 py-3">Admissions</th>
                <th className="px-4 py-3">Budget Spent</th>
                <th className="px-4 py-3">Cost Per Admission (CPA)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border font-medium">
              {CAMPAIGN_PERFORMANCE_DATA.length > 0 ? (
                CAMPAIGN_PERFORMANCE_DATA.map((camp: any, idx: number) => (
                  <tr key={idx} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 font-bold text-foreground flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-purple-500" />
                      {camp.campaign}
                    </td>
                    <td className="px-4 py-3 text-foreground font-bold">{camp.leads}</td>
                    <td className="px-4 py-3 text-indigo-600 font-bold">{camp.qualified}</td>
                    <td className="px-4 py-3 text-emerald-600 font-bold">{camp.admissions}</td>
                    <td className="px-4 py-3 text-muted-foreground">{camp.spent}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-md bg-purple-500/10 text-purple-600 font-bold">
                        {camp.cpa}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-muted-foreground">
                    No active campaign performance records available
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
