"use client";

import React from "react";
import { MONTHLY_TREND_DATA, BRANCH_PERFORMANCE_DATA } from "@/mock/reports-mock";
import {
  Wallet,
  Calendar,
  Clock,
  AlertTriangle,
  Gift,
  Tag,
  RotateCcw,
  Receipt,
  TrendingUp,
  Building2,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  AreaChart,
  Area,
} from "recharts";

export function FinanceReportsTab() {
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;
  const financeReportsSummary = [
    { title: "Total Collection", value: "₹0", icon: Wallet, color: "text-emerald-500", desc: "YTD Gross Fee Collected" },
    { title: "Today's Collection", value: "₹0", icon: Calendar, color: "text-indigo-500", desc: "0 Receipts generated" },
    { title: "Monthly Collection", value: "₹0", icon: TrendingUp, color: "text-indigo-500", desc: "Current month" },
    { title: "Pending Fees", value: "₹0", icon: Clock, color: "text-amber-500", desc: "Across 0 students" },
    { title: "Overdue Installments", value: "₹0", icon: AlertTriangle, color: "text-rose-500", desc: ">30 days past due" },
    { title: "Scholarships Given", value: "₹0", icon: Gift, color: "text-purple-500", desc: "0 Merit scholars" },
    { title: "Discounts Given", value: "₹0", icon: Tag, color: "text-pink-500", desc: "Discounts applied" },
    { title: "Refund Report", value: "₹0", icon: RotateCcw, color: "text-slate-500", desc: "0 Refunds processed" },
    { title: "Receipt Report", value: "0 Receipts", icon: Receipt, color: "text-emerald-500", desc: "Receipts generated" },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-4 rounded-2xl bg-card border border-border flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            <Wallet className="h-5 w-5 text-emerald-500" />
            Finance Reports & Revenue Analytics
          </h2>
          <p className="text-xs text-muted-foreground">
            Complete financial health summary including collections, overdue deficits, scholarships, refunds, and branch revenue
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
        {financeReportsSummary.map((item, i) => {
          const Icon = item.icon;
          return (
            <div key={i} className="bg-card border border-border rounded-xl p-3 shadow-sm space-y-1.5 hover:border-emerald-500/40 transition-colors">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-[11px] font-semibold truncate">{item.title}</span>
                <Icon className={`h-4 w-4 ${item.color} flex-shrink-0`} />
              </div>
              <div className="text-lg font-extrabold text-foreground">{item.value}</div>
              <div className="text-[10px] text-muted-foreground truncate">{item.desc}</div>
            </div>
          );
        })}
      </div>

      {/* Revenue Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Revenue Trend Area Chart */}
        <div className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-3">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-emerald-500" /> Monthly Revenue Trend (₹ Lakhs)
          </h3>
          <p className="text-xs text-muted-foreground">Monthly fee collection vs target run-rate</p>

          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={MONTHLY_TREND_DATA} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="finColorCollection" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: "var(--popover)", borderColor: "var(--border)", borderRadius: "12px", fontSize: "12px" }} />
                <Area type="monotone" dataKey="collection" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#finColorCollection)" name="Fee Collection (Lakhs)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Pending Fees by Branch */}
        <div className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-3">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <Building2 className="h-4 w-4 text-rose-500" /> Pending Fees by Branch (₹ Cr)
          </h3>
          <p className="text-xs text-muted-foreground">Overdue fee liability across campus locations</p>

          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={BRANCH_PERFORMANCE_DATA} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="branch" tick={{ fontSize: 9 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: "var(--popover)", borderColor: "var(--border)", borderRadius: "12px", fontSize: "12px" }} />
                <Bar dataKey="pending" fill="#f43f5e" radius={[6, 6, 0, 0]} name="Pending Fee Liability (Cr)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
