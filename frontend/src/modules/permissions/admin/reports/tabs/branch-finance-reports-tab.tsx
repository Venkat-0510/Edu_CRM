"use client";

import React, { useState, useEffect } from "react";
import { BRANCH_MONTHLY_TREND, BRANCH_INFO } from "@/mock/branch-reports-mock";
import { LiveBranchReportsData } from "@/lib/reports-live-data";
import { Wallet, AlertTriangle, CheckCircle2, DollarSign, FileSpreadsheet, ArrowUpRight } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";

export function BranchFinanceReportsTab({ data }: { data?: LiveBranchReportsData }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  const branchInfo = data?.branchInfo || BRANCH_INFO;
  const monthlyTrend = data?.monthlyTrend || BRANCH_MONTHLY_TREND;

  return (
    <div className="space-y-6 w-full max-w-full min-w-0">
      <div className="p-5 rounded-3xl bg-card border border-border flex items-center justify-between">
        <div>
          <h2 className="text-lg font-extrabold text-foreground flex items-center gap-2">
            <Wallet className="h-5 w-5 text-emerald-500" />
            Branch Finance Reports & Fee Collections
          </h2>
          <p className="text-xs text-muted-foreground">
            Revenue collected, pending installments, and overdue liability for {branchInfo.name}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-card border border-border rounded-3xl p-5 space-y-2 shadow-sm">
          <div className="text-xs font-bold text-muted-foreground">Total Fee Collected</div>
          <div className="text-2xl font-black text-emerald-600">{branchInfo.totalCollection}</div>
          <div className="text-[10px] text-muted-foreground">AY 2026-27 YTD</div>
        </div>

        <div className="bg-card border border-border rounded-3xl p-5 space-y-2 shadow-sm">
          <div className="text-xs font-bold text-muted-foreground">Pending Installments</div>
          <div className="text-2xl font-black text-amber-600">{branchInfo.pendingFee}</div>
          <div className="text-[10px] text-muted-foreground">Due within 30 days</div>
        </div>

        <div className="bg-card border border-border rounded-3xl p-5 space-y-2 shadow-sm">
          <div className="text-xs font-bold text-muted-foreground">Overdue (30+ Days)</div>
          <div className="text-2xl font-black text-rose-600">₹0</div>
          <div className="text-[10px] text-muted-foreground">Requires reminder dispatch</div>
        </div>

        <div className="bg-card border border-border rounded-3xl p-5 space-y-2 shadow-sm">
          <div className="text-xs font-bold text-muted-foreground">Scholarships Issued</div>
          <div className="text-2xl font-black text-purple-600">₹0</div>
          <div className="text-[10px] text-muted-foreground">Merit & Financial Aid</div>
        </div>
      </div>

      <div className="bg-card border border-border rounded-3xl p-6 shadow-sm space-y-4">
        <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
          <DollarSign className="h-4.5 w-4.5 text-emerald-500" /> Monthly Revenue Collections vs Pending Deficit (₹ Lakhs)
        </h3>

        <div className="h-[280px] w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ backgroundColor: "var(--popover)", borderColor: "var(--border)", borderRadius: "12px", fontSize: "12px" }} />
              <Bar dataKey="collection" fill="#10b981" radius={[6, 6, 0, 0]} name="Collected" />
              <Bar dataKey="pending" fill="#f43f5e" radius={[6, 6, 0, 0]} name="Pending Deficit" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
