"use client";

import React, { useState, useEffect } from "react";
import {
  Building2,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Users,
  Building,
  CreditCard,
  Plus,
  ArrowUpRight,
  ShieldCheck,
  Search,
  Sparkles
} from "lucide-react";
import { toast } from "sonner";
import { getAuthHeaders, getAuthToken } from "@/lib/api-client";

interface CrafzioDashboardProps {
  onOpenOnboarding: () => void;
  onNavigateView: (view: string) => void;
}

export function CrafzioDashboard({ onOpenOnboarding, onNavigateView }: CrafzioDashboardProps) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const token = getAuthToken();
      if (!token) {
        setLoading(false);
        return;
      }
      const headers = getAuthHeaders();

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/crafzio/dashboard`, { headers }).catch((err) => {
        console.error("Crafzio dashboard fetch error:", err);
        return null;
      });
      if (res && res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          setData(json.data);
        }
      } else if (res && res.status === 403) {
        toast.error("Access restricted: Platform Administrator privileges required for dashboard.");
      }
    } catch (e) {
      console.warn("Crafzio dashboard fetch error:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  return (
    <div className="space-y-6 bg-[#f8f9fc]">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-950 p-6 rounded-3xl text-white shadow-xl shadow-slate-900/10 relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 h-64 w-64 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />
        <div className="relative z-10 space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-widest bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 px-2.5 py-0.5 rounded-full">
              Platform Administration
            </span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight">Crafzio SaaS Platform Dashboard</h1>
          <p className="text-xs text-slate-300 font-medium">
            Overview of platform organizations, active subscriptions, branches, and tenant usage metrics.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-2">
          <button
            onClick={onOpenOnboarding}
            className="flex items-center gap-2 bg-gradient-to-r from-indigo-500 to-blue-600 hover:from-indigo-600 hover:to-blue-700 px-4 py-2.5 rounded-2xl text-xs font-bold text-white shadow-lg shadow-indigo-500/25 transition-all cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Onboard Organization</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        {/* Total Organizations */}
        <div
          onClick={() => onNavigateView("organizations")}
          className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Organizations</span>
            <div className="h-9 w-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Building2 className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-800">{data?.totalOrganizations ?? 0}</span>
            <span className="text-[11px] font-semibold text-emerald-600">Active Platform Tenants</span>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex justify-between text-[11px] font-semibold text-slate-500">
            <span>Active: {data?.activeOrganizations ?? 0}</span>
            <span>Trial: {data?.trialOrganizations ?? 0}</span>
          </div>
        </div>

        {/* Active Subscriptions */}
        <div
          onClick={() => onNavigateView("subscriptions")}
          className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Active Subscriptions</span>
            <div className="h-9 w-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <CreditCard className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-800">{data?.activeSubscriptions ?? 0}</span>
            <span className="text-[11px] font-semibold text-emerald-600">Annual & Monthly</span>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex justify-between text-[11px] font-semibold text-slate-500">
            <span>Expiring Soon: {data?.expiringSoon ?? 0}</span>
            <span>Expired: {data?.expiredOrganizations ?? 0}</span>
          </div>
        </div>

        {/* Total Branches */}
        <div
          onClick={() => onNavigateView("usage")}
          className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Campus Branches</span>
            <div className="h-9 w-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Building className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-800">{data?.totalBranches ?? 0}</span>
            <span className="text-[11px] font-semibold text-purple-600">Operational Campuses</span>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex justify-between text-[11px] font-semibold text-slate-500">
            <span>Average: 0 branches / org</span>
          </div>
        </div>

        {/* Total Users */}
        <div
          onClick={() => onNavigateView("admins")}
          className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total System Users</span>
            <div className="h-9 w-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-800">{data?.totalUsers ?? 0}</span>
            <span className="text-[11px] font-semibold text-blue-600">Provisioned Accounts</span>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex justify-between text-[11px] font-semibold text-slate-500">
            <span>Admins, Staff & Telecallers</span>
          </div>
        </div>
      </div>

      {/* Recent Organizations Section */}
      <div className="rounded-2xl border border-slate-100 bg-white shadow-sm overflow-hidden space-y-4 p-5">
        <div className="flex justify-between items-center">
          <div>
            <h3 className="text-base font-bold text-slate-800">Recent Platform Organizations</h3>
            <p className="text-xs text-slate-400 font-semibold mt-0.5">
              Newly onboarded customer institutions using Crafzio CRM.
            </p>
          </div>

          <button
            onClick={() => onNavigateView("organizations")}
            className="flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-800 transition-colors"
          >
            <span>View All Organizations</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[800px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                <th className="py-3 px-4">Organization</th>
                <th className="py-3 px-4">SaaS Plan</th>
                <th className="py-3 px-4 text-center">Branches</th>
                <th className="py-3 px-4 text-center">System Users</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4">Subscription Expiry</th>
                <th className="py-3 px-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400 font-medium">
                    Loading Crafzio dashboard data...
                  </td>
                </tr>
              ) : (data?.recentOrganizations || []).length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400 font-medium">
                    No organizations onboarded yet. Click "Onboard Organization" above.
                  </td>
                </tr>
              ) : (
                (data?.recentOrganizations || []).map((org: any) => (
                  <tr key={org.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="h-8 w-8 rounded-xl bg-indigo-50 text-indigo-600 font-black flex items-center justify-center text-xs">
                          {org.name[0]}
                        </div>
                        <div>
                          <div className="font-bold text-slate-800">{org.name}</div>
                          <div className="text-[10px] text-slate-400 font-mono">{org.code}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 rounded-full text-[11px]">
                        {org.plan}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center font-bold text-slate-700">{org.branches}</td>
                    <td className="py-3.5 px-4 text-center font-bold text-slate-700">{org.users}</td>
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          org.status === "Active"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-rose-50 text-rose-700 border border-rose-200"
                        }`}
                      >
                        {org.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-600">{org.subscriptionExpiry}</td>
                    <td className="py-3.5 px-4 text-center">
                      <button
                        onClick={() => onNavigateView("organizations")}
                        className="px-3 py-1 rounded-lg border border-slate-200 hover:border-slate-300 font-bold text-slate-700 text-[11px] hover:bg-slate-50 transition-colors"
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
