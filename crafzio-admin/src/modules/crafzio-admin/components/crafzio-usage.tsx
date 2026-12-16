"use client";

import React, { useState, useEffect } from "react";
import {
  HardDrive,
  Building2,
  Users,
  Building,
  UserPlus,
  FileText,
  GraduationCap,
  CheckCircle,
  Search
} from "lucide-react";
import { toast } from "sonner";

export function CrafzioUsage() {
  const [usageData, setUsageData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  const fetchUsage = async () => {
    try {
      setLoading(true);
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/crafzio/usage`, { headers }).catch(() => null);
      if (res && res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          setUsageData(json.data);
        }
      }
    } catch (e) {
      console.warn("Fetch usage error:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsage();
  }, []);

  const filteredUsage = usageData.filter((u) => {
    return !searchQuery || u.organizationName.toLowerCase().includes(searchQuery.toLowerCase());
  });

  return (
    <div className="space-y-5 bg-[#f8f9fc]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800 tracking-tight">Platform Tenant Usage & Limits</h2>
          <p className="text-xs text-slate-400 font-semibold mt-0.5">
            Monitor per-organization quota usage for branches, users, lead entry accounts, total leads, and storage.
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
        <div className="relative w-full sm:w-80">
          <input
            type="text"
            placeholder="Search organization..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-4 py-2 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:border-indigo-500"
          />
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
        </div>
      </div>

      {/* Main Table */}
      <div className="rounded-2xl border border-slate-100 bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[950px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                <th className="py-3.5 px-4">Organization</th>
                <th className="py-3.5 px-4">SaaS Plan</th>
                <th className="py-3.5 px-4 text-center">Branches Used</th>
                <th className="py-3.5 px-4 text-center">Users Used</th>
                <th className="py-3.5 px-4 text-center">Lead Entry Users</th>
                <th className="py-3.5 px-4 text-center">Total Leads</th>
                <th className="py-3.5 px-4 text-center">Students</th>
                <th className="py-3.5 px-4 text-center">Admissions</th>
                <th className="py-3.5 px-4 text-center">Storage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400 font-semibold">
                    Loading platform usage data...
                  </td>
                </tr>
              ) : filteredUsage.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400 font-semibold">
                    No tenant usage records found.
                  </td>
                </tr>
              ) : (
                filteredUsage.map((u) => (
                  <tr key={u.organizationId} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3.5 px-4 font-extrabold text-slate-800">
                      <div className="flex items-center gap-2">
                        <Building2 className="h-4 w-4 text-indigo-600" />
                        <span>{u.organizationName}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 rounded-full text-[11px]">
                        {u.planName}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center font-bold text-slate-700">
                      {u.branchesUsed} / {u.maxBranches}
                    </td>
                    <td className="py-3.5 px-4 text-center font-bold text-slate-700">
                      {u.usersUsed} / {u.maxUsers}
                    </td>
                    <td className="py-3.5 px-4 text-center font-bold text-slate-700">
                      {u.leadEntryUsersUsed} / {u.maxLeadEntryUsers}
                    </td>
                    <td className="py-3.5 px-4 text-center font-extrabold text-slate-800">
                      {Number(u.leadsCount).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-center font-extrabold text-slate-800">
                      {Number(u.studentsCount).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-center font-extrabold text-emerald-700">
                      {Number(u.admissionsCount).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-center font-bold text-slate-600">
                      {u.storageUsed}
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
