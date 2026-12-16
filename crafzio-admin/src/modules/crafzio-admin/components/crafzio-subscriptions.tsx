"use client";

import React, { useState, useEffect } from "react";
import {
  CreditCard,
  Plus,
  Search,
  Calendar,
  Clock,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  ArrowUpCircle,
  PauseCircle,
  XCircle,
  Layers
} from "lucide-react";
import { toast } from "sonner";
import { getAuthHeaders, getAuthToken } from "@/lib/api-client";

export function CrafzioSubscriptions() {
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [selectedSub, setSelectedSub] = useState<any>(null);
  const [actionModal, setActionModal] = useState<"upgrade" | "renew" | "suspend" | null>(null);

  const fetchSubscriptions = async () => {
    try {
      setLoading(true);
      const token = getAuthToken();
      if (!token) {
        setLoading(false);
        return;
      }
      const headers = getAuthHeaders();

      const [subRes, planRes] = await Promise.all([
        fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/crafzio/subscriptions`, { headers }).catch(() => null),
        fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/crafzio/plans`, { headers }).catch(() => null),
      ]);

      if (subRes && subRes.ok) {
        const json = await subRes.json();
        if (json.success && json.data) setSubscriptions(json.data);
      }
      if (planRes && planRes.ok) {
        const json = await planRes.json();
        if (json.success && json.data) setPlans(json.data);
      }
    } catch (e) {
      console.warn("Fetch subscriptions error:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubscriptions();
  }, []);

  const handleUpdateStatus = async (subId: string, status: string, extraData?: any) => {
    try {
      const headers = getAuthHeaders({ "Content-Type": "application/json" });

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/crafzio/subscriptions/${subId}`, {
        method: "PUT",
        headers,
        body: JSON.stringify({ status, ...extraData }),
      });

      if (res.ok) {
        toast.success(`Subscription updated to ${status}`);
        setActionModal(null);
        setSelectedSub(null);
        fetchSubscriptions();
      }
    } catch (e) {
      toast.error("Failed to update subscription");
    }
  };

  const filteredSubs = subscriptions.filter((s) => {
    const orgName = (s.organizationName || "").toLowerCase();
    const planName = (s.planName || "").toLowerCase();
    const status = (s.status || "").toLowerCase();
    const searchLower = searchQuery.toLowerCase().trim();

    const matchesSearch =
      !searchLower ||
      orgName.includes(searchLower) ||
      planName.includes(searchLower);

    const matchesStatus = statusFilter === "All" || status === statusFilter.toLowerCase();
    return matchesSearch && matchesStatus;
  });

  const expiringSoonCount = subscriptions.filter((s) => s.isExpiringSoon).length;

  return (
    <div className="space-y-5 bg-[#f8f9fc]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800 tracking-tight">Organization Subscriptions</h2>
          <p className="text-xs text-slate-400 font-semibold mt-0.5">
            Monitor active SaaS subscriptions, renewal dates, upgrades, and expiry alerts.
          </p>
        </div>

        {expiringSoonCount > 0 && (
          <div className="flex items-center gap-2 rounded-2xl bg-amber-50 border border-amber-200 px-3.5 py-2 text-xs font-bold text-amber-800">
            <AlertTriangle className="h-4 w-4 text-amber-600 animate-pulse" />
            <span>{expiringSoonCount} Subscriptions Expiring Soon (Within 30 Days)</span>
          </div>
        )}
      </div>

      {/* Filter & Search Bar */}
      <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm flex flex-col sm:flex-row justify-between items-center gap-3">
        <div className="relative w-full sm:w-80">
          <input
            type="text"
            placeholder="Search organization or plan..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-4 py-2 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:border-indigo-500"
          />
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <label className="text-xs font-bold text-slate-400">Status:</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 font-bold focus:outline-none"
          >
            <option value="All">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="TRIAL">Trial</option>
            <option value="EXPIRED">Expired</option>
            <option value="SUSPENDED">Suspended</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-slate-100 bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[900px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                <th className="py-3.5 px-4">Organization</th>
                <th className="py-3.5 px-4">Plan Name</th>
                <th className="py-3.5 px-4">Start Date</th>
                <th className="py-3.5 px-4">Expiry Date</th>
                <th className="py-3.5 px-4">Billing Cycle</th>
                <th className="py-3.5 px-4">Amount</th>
                <th className="py-3.5 px-4 text-center">Status</th>
                <th className="py-3.5 px-4 text-center">Days Left</th>
                <th className="py-3.5 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400 font-semibold">
                    Loading subscriptions...
                  </td>
                </tr>
              ) : filteredSubs.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400 font-semibold">
                    No subscriptions found.
                  </td>
                </tr>
              ) : (
                filteredSubs.map((sub) => (
                  <tr key={sub.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-slate-800">{sub.organizationName}</td>
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 rounded-full text-[11px]">
                        {sub.planName}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 font-medium">{sub.startDate}</td>
                    <td className="py-3.5 px-4 text-slate-800 font-bold">{sub.endDate}</td>
                    <td className="py-3.5 px-4 text-slate-600 font-medium">{sub.billingCycle}</td>
                    <td className="py-3.5 px-4 font-black text-slate-900">₹{Number(sub.amount).toLocaleString("en-IN")}</td>
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${sub.status === "ACTIVE"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : sub.status === "TRIAL"
                            ? "bg-blue-50 text-blue-700 border border-blue-200"
                            : sub.status === "EXPIRED"
                              ? "bg-rose-50 text-rose-700 border border-rose-200"
                              : "bg-amber-50 text-amber-700 border border-amber-200"
                          }`}
                      >
                        {sub.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`font-extrabold ${sub.isExpiringSoon ? "text-amber-600" : "text-slate-700"
                          }`}
                      >
                        {sub.daysRemaining} days
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => {
                            setSelectedSub(sub);
                            setActionModal("renew");
                          }}
                          title="Renew Subscription"
                          className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 text-[11px] font-bold transition-colors cursor-pointer"
                        >
                          Renew
                        </button>
                        <button
                          onClick={() => {
                            setSelectedSub(sub);
                            setActionModal("upgrade");
                          }}
                          title="Upgrade Plan"
                          className="px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 text-[11px] font-bold transition-colors cursor-pointer"
                        >
                          Upgrade
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Action Modal (Renew / Upgrade / Suspend) */}
      {selectedSub && actionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4 border border-slate-100">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                {actionModal === "renew" ? "Renew Subscription" : "Upgrade SaaS Plan"}
              </h3>
              <button
                onClick={() => {
                  setSelectedSub(null);
                  setActionModal(null);
                }}
                className="text-slate-400 hover:text-slate-600 text-xs font-bold"
              >
                Cancel
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-2xl space-y-1">
                <div className="font-bold text-slate-800">{selectedSub.organizationName}</div>
                <div className="text-slate-500">Current Plan: <span className="font-bold text-indigo-600">{selectedSub.planName}</span></div>
                <div className="text-slate-500">Current Expiry: <span className="font-bold text-slate-800">{selectedSub.endDate}</span></div>
              </div>

              {actionModal === "renew" && (
                <div className="space-y-3">
                  <p className="text-slate-600 font-medium">Extending subscription for 1 additional year from today.</p>
                  <button
                    onClick={() => {
                      const newEnd = new Date();
                      newEnd.setFullYear(newEnd.getFullYear() + 1);
                      handleUpdateStatus(selectedSub.id, "ACTIVE", { endDate: newEnd.toISOString().split("T")[0] });
                    }}
                    className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md cursor-pointer"
                  >
                    Confirm 1-Year Renewal
                  </button>
                </div>
              )}

              {actionModal === "upgrade" && (
                <div className="space-y-3">
                  <label className="text-[11px] font-bold text-slate-600 uppercase">Select Target Plan</label>
                  <div className="space-y-2">
                    {plans.map((p) => (
                      <div
                        key={p.id}
                        onClick={() => handleUpdateStatus(selectedSub.id, "ACTIVE", { planId: p.id, amount: p.price })}
                        className="p-3 rounded-xl border border-slate-200 hover:border-indigo-600 bg-white hover:bg-indigo-50/50 cursor-pointer flex justify-between items-center font-bold"
                      >
                        <div>
                          <div className="text-slate-800">{p.name}</div>
                          <div className="text-[10px] text-slate-400 font-normal">{p.maxBranches} Branches • {p.maxUsers} Users</div>
                        </div>
                        <div className="text-indigo-600 font-black">₹{Number(p.price).toLocaleString("en-IN")}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
