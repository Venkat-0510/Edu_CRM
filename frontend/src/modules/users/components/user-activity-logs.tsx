"use client";

import React, { useState } from "react";
import { ArrowLeft, Search, Filter, AlertCircle, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { UserRecord, mockUsers, mockUserActivityLogs, UserActivityLog } from "@/mock/user-mock";

interface UserActivityLogsProps {
  userId: string;
  onViewChange: (view: string) => void;
}

export function UserActivityLogs({ userId, onViewChange }: UserActivityLogsProps) {
  const user = mockUsers.find((u) => u.id === userId) || mockUsers[0];
  const [logs, setLogs] = useState<UserActivityLog[]>(mockUserActivityLogs);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const filteredLogs = logs.filter((log) => {
    const matchesSearch =
      log.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.details.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.ipAddress.includes(searchQuery);

    const matchesStatus = statusFilter === "All" || log.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-5 bg-[#f8f9fc]">
      {/* Header controls */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => onViewChange("users")}
          className="rounded-lg border border-slate-200 bg-white p-2 hover:bg-slate-50 transition-colors shadow-sm"
        >
          <ArrowLeft className="h-4 w-4 text-slate-600" />
        </button>
        <div>
          <h2 className="text-[18px] font-bold text-slate-800 tracking-tight">User Activity Logs</h2>
          <p className="text-[11px] text-slate-400 font-semibold mt-0.5">
            Audit logs tracking security actions and changes made by this user.
          </p>
        </div>
      </div>

      {/* User details header card */}
      <div className="rounded-xl border border-slate-100 bg-white p-4.5 shadow-sm flex items-center gap-4">
        {user.profilePhoto ? (
          <img
            src={user.profilePhoto}
            alt={user.name}
            className="h-10 w-10 rounded-full object-cover border border-slate-100 flex-shrink-0"
          />
        ) : (
          <div className="h-10 w-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-[13px] border border-blue-100 flex-shrink-0">
            {user.name.split(" ").map(w => w[0]).join("").slice(0, 2)}
          </div>
        )}
        <div className="text-left">
          <h3 className="text-sm font-bold text-slate-800">{user.name}</h3>
          <p className="text-[10px] text-slate-400 font-semibold mt-0.5">
            Employee ID: <span className="text-slate-600 font-bold">{user.employeeId}</span> | Template Role:{" "}
            <span className="text-slate-600 font-bold">{user.roleTemplate}</span>
          </p>
        </div>
      </div>

      {/* Filters and search card */}
      <div className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <input
            type="text"
            placeholder="Search logs..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-4 py-1.5 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:border-slate-300"
          />
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold flex-shrink-0">
            <Filter className="h-3.5 w-3.5 text-slate-400" />
            <span>Status:</span>
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:outline-none"
          >
            <option value="All">All Events</option>
            <option value="Success">Success</option>
            <option value="Failed">Failed</option>
          </select>
        </div>
      </div>

      {/* Logs Table Card */}
      <div className="rounded-xl border border-slate-100 bg-white shadow-sm overflow-hidden flex flex-col">
        <div className="overflow-x-auto w-full">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-[10px] font-bold text-slate-500 uppercase">
                <th className="py-3.5 px-5 w-44">Timestamp</th>
                <th className="py-3.5 px-4 w-40">Action Event</th>
                <th className="py-3.5 px-4">Audit Description</th>
                <th className="py-3.5 px-4 w-32">IP Address</th>
                <th className="py-3.5 px-4 text-center w-24">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-xs text-slate-400 font-semibold">
                    <div className="flex flex-col items-center gap-1.5">
                      <AlertCircle className="h-5 w-5 text-slate-350" />
                      <span>No activities matched your filters.</span>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/20 transition-colors">
                    <td className="py-3.5 px-5 font-semibold text-slate-400">{log.timestamp}</td>
                    <td className="py-3.5 px-4 font-bold text-slate-700">{log.action}</td>
                    <td className="py-3.5 px-4 text-slate-600 font-semibold">{log.details}</td>
                    <td className="py-3.5 px-4 text-slate-500 font-semibold">{log.ipAddress}</td>
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={cn(
                          "inline-flex items-center rounded-full px-2 py-0.5 text-[9px] font-extrabold",
                          log.status === "Success"
                            ? "bg-emerald-500/10 text-emerald-600"
                            : "bg-rose-500/10 text-rose-600"
                        )}
                      >
                        {log.status}
                      </span>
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
