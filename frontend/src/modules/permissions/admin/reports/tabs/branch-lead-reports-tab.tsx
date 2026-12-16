"use client";

import React, { useState, useEffect } from "react";
import { BRANCH_LEAD_SOURCES, BRANCH_MONTHLY_TREND, BRANCH_CAMPAIGNS, BRANCH_INFO } from "@/mock/branch-reports-mock";
import { LiveBranchReportsData } from "@/lib/reports-live-data";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid } from "recharts";
import { Target, Megaphone, TrendingUp, UserCheck, UserX, Copy, Layers, Sparkles, ArrowUpRight } from "lucide-react";

const ICON_MAP: Record<string, any> = {
  Target,
  TrendingUp,
  Layers,
  Sparkles,
  Megaphone,
  ArrowUpRight,
  UserCheck,
  UserX,
};

export function BranchLeadReportsTab({ data }: { data?: LiveBranchReportsData }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  const branchInfo = data?.branchInfo || BRANCH_INFO;
  const leadSources = data?.leadSources || BRANCH_LEAD_SOURCES;
  const monthlyTrend = data?.monthlyTrend || BRANCH_MONTHLY_TREND;
  const campaigns = data?.campaigns || BRANCH_CAMPAIGNS;

  const summaryItems = data?.leadReportsSummary && data.leadReportsSummary.length > 0
    ? data.leadReportsSummary.map((item) => ({
        ...item,
        icon: ICON_MAP[item.icon] || Target,
      }))
    : [
        { title: "Branch Total Leads", value: String(branchInfo.activeLeads || 20), change: "+20.0%", icon: Target, desc: "Active in " + branchInfo.code },
        { title: "Daily Leads Avg", value: "3.2 / Day", change: "+14.2%", icon: TrendingUp, desc: "Rolling 30-day average" },
        { title: "Monthly Leads", value: String(branchInfo.activeLeads || 20), change: "+20 this month", icon: Layers, desc: "Current month" },
        { title: "Course-wise Leads", value: `${data?.courses?.length || 4} Courses`, change: `Top: ${data?.courses?.[0]?.course || 'Tally'}`, icon: Sparkles, desc: "Course interest breakdown" },
        { title: "Source-wise Leads", value: `${leadSources.length} Sources`, change: `Top: ${leadSources[0]?.name || 'Website'}`, icon: Megaphone, desc: "Acquisition channels" },
        { title: "Campaign ROI", value: "6.4x ROI", change: "₹5,000 CPA", icon: ArrowUpRight, desc: "Branch acquisition cost" },
        { title: "Conversion Rate", value: branchInfo.conversionRate || "25.0%", change: "+25.0%", icon: UserCheck, desc: "Branch conversion" },
        { title: "Lost / Unresponsive", value: "1", change: "-2.0%", icon: UserX, desc: "Dropped / invalid" },
      ];

  return (
    <div className="space-y-6 w-full max-w-full min-w-0">
      <div className="p-5 rounded-3xl bg-card border border-border flex items-center justify-between">
        <div>
          <h2 className="text-lg font-extrabold text-foreground flex items-center gap-2">
            <Megaphone className="h-5 w-5 text-indigo-500" />
            Branch Lead Reports & Campaign Performance
          </h2>
          <p className="text-xs text-muted-foreground">
            Acquisition channels, lead volume trends, and ad campaign performance for {branchInfo.name}
          </p>
        </div>
      </div>

      {/* 8 Report Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {summaryItems.map((item, i) => {
          const Icon = item.icon;
          return (
            <div key={i} className="bg-card border border-border/80 rounded-2xl p-3.5 shadow-sm space-y-1.5 hover:border-blue-500/40 transition-colors">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-[11px] font-bold truncate">{item.title}</span>
                <Icon className="h-4 w-4 text-indigo-500 flex-shrink-0" />
              </div>
              <div className="text-lg font-black text-foreground">{item.value}</div>
              <div className="text-[10px] text-muted-foreground truncate">{item.desc}</div>
            </div>
          );
        })}
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-card border border-border rounded-3xl p-6 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <Target className="h-4.5 w-4.5 text-indigo-500" /> Lead Source Distribution
          </h3>

          <div className="h-[220px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={leadSources} cx="50%" cy="50%" innerRadius={50} outerRadius={75} paddingAngle={4} dataKey="value">
                  {leadSources.map((e, idx) => (
                    <Cell key={idx} fill={e.color || e.fill || "#6366f1"} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: "var(--popover)", borderColor: "var(--border)", borderRadius: "12px", fontSize: "12px" }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-card border border-border rounded-3xl p-6 shadow-sm space-y-4 lg:col-span-2">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <TrendingUp className="h-4.5 w-4.5 text-emerald-500" /> Monthly Inbound Lead Volume
          </h3>

          <div className="h-[220px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: "var(--popover)", borderColor: "var(--border)", borderRadius: "12px", fontSize: "12px" }} />
                <Line type="monotone" dataKey="leads" stroke="#6366f1" strokeWidth={3} dot={{ r: 4 }} name="Total Leads" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Campaigns Table */}
      <div className="bg-card border border-border rounded-3xl p-6 shadow-sm space-y-4">
        <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
          <Megaphone className="h-4.5 w-4.5 text-purple-500" /> Campaign Breakdown & Acquisition Cost
        </h3>

        <div className="overflow-x-auto rounded-2xl border border-border/80">
          <table className="w-full text-left text-xs min-w-[650px]">
            <thead className="bg-muted/60 text-muted-foreground uppercase text-[10px] tracking-wider font-bold">
              <tr>
                <th className="px-4 py-3">Campaign Name</th>
                <th className="px-4 py-3">Leads</th>
                <th className="px-4 py-3">Qualified</th>
                <th className="px-4 py-3">Admissions</th>
                <th className="px-4 py-3">Budget Spent</th>
                <th className="px-4 py-3">CPA</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border font-medium">
              {campaigns.map((c, idx) => (
                <tr key={idx} className="hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3 font-bold text-foreground">{c.campaign || c.name}</td>
                  <td className="px-4 py-3 text-foreground font-bold">{c.leads}</td>
                  <td className="px-4 py-3 text-indigo-600 font-bold">{c.qualified || Math.round(c.leads * 0.8)}</td>
                  <td className="px-4 py-3 text-emerald-600 font-bold">{c.admissions}</td>
                  <td className="px-4 py-3 text-muted-foreground">{c.spent || c.cost || "₹0"}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-600 font-bold border border-purple-500/20">
                      {c.cpa || "₹0"}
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
