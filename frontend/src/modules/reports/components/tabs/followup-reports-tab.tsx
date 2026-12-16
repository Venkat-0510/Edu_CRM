"use client";

import React from "react";
import { FOLLOWUP_USER_METRICS } from "@/mock/reports-mock";
import {
  PhoneCall,
  CheckCircle2,
  Clock,
  AlertCircle,
  TrendingUp,
  UserCheck,
  Zap,
  PhoneForwarded,
  ShieldCheck,
  CalendarCheck,
} from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";

export function FollowupReportsTab() {
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;
  const followupSummary = [
    { title: "Today's Follow-ups", value: "0", icon: CalendarCheck, color: "text-indigo-500", bg: "bg-indigo-500/10" },
    { title: "Completed Follow-ups", value: "0", icon: CheckCircle2, color: "text-emerald-500", bg: "bg-emerald-500/10" },
    { title: "Pending Follow-ups", value: "0", icon: Clock, color: "text-amber-500", bg: "bg-amber-500/10" },
    { title: "Missed Follow-ups", value: "0", icon: AlertCircle, color: "text-rose-500", bg: "bg-rose-500/10" },
    { title: "Overdue Follow-ups", value: "0", icon: AlertCircle, color: "text-purple-500", bg: "bg-purple-500/10" },
    { title: "Follow-up Success Rate", value: "0.0%", icon: TrendingUp, color: "text-emerald-500", bg: "bg-emerald-500/10" },
    { title: "Avg Response Time", value: "0 Mins", icon: Zap, color: "text-indigo-500", bg: "bg-indigo-500/10" },
  ];

  return (
    <div className="space-y-6">
      {/* Intro Header */}
      <div className="p-4 rounded-2xl bg-card border border-border flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            <PhoneCall className="h-5 w-5 text-indigo-500" />
            Follow-up Reports & Telecaller Efficiency
          </h2>
          <p className="text-xs text-muted-foreground">
            Measure response speed, follow-up completion rates, call connectivity, and daily productivity
          </p>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-3">
        {followupSummary.map((item, i) => {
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

      {/* Telecaller Productivity Chart & User Metrics Table */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Calls & Connectivity Bar Chart */}
        <div className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-3 lg:col-span-1">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <PhoneForwarded className="h-4 w-4 text-indigo-500" /> Telecaller Call Volume
          </h3>
          <p className="text-xs text-muted-foreground">Total calls made vs successfully connected</p>

          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={FOLLOWUP_USER_METRICS} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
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

        {/* User Metrics Table */}
        <div className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-4 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-emerald-500" /> Daily Productivity Scorecard
            </h3>
            <span className="text-xs text-muted-foreground">Updated in real-time</span>
          </div>

          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-left text-xs">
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
                {FOLLOWUP_USER_METRICS.map((row, idx) => (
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
                      <div className="flex items-center gap-2">
                        <div className="w-16 bg-muted h-2 rounded-full overflow-hidden">
                          <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${row.completionPct}%` }} />
                        </div>
                        <span className="font-bold text-foreground text-[11px]">{row.completionPct}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-foreground font-semibold">{row.avgResponse}</td>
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
