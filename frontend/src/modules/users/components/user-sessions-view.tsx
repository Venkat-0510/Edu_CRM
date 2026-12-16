"use client";

import React, { useState } from "react";
import { ArrowLeft, Laptop, Smartphone, Globe, ShieldAlert, Ban, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { UserRecord, mockUsers, mockUserSessions, UserSession } from "@/mock/user-mock";

interface UserSessionsViewProps {
  userId: string;
  onViewChange: (view: string) => void;
}

export function UserSessionsView({ userId, onViewChange }: UserSessionsViewProps) {
  const user = mockUsers.find((u) => u.id === userId) || mockUsers[0];
  const [sessions, setSessions] = useState<UserSession[]>(mockUserSessions);

  const handleRevokeSession = (sessionId: string, device: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    toast.success("Session revoked successfully", {
      description: `Terminated active connection on ${device}.`,
    });
  };

  const handleRevokeAllSessions = () => {
    // Keep only current session
    setSessions((prev) => prev.filter((s) => s.isCurrent));
    toast.success("All other sessions revoked", {
      description: "Successfully signed out of all other devices.",
    });
  };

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
          <h2 className="text-[18px] font-bold text-slate-800 tracking-tight">Active Login Sessions</h2>
          <p className="text-[11px] text-slate-400 font-semibold mt-0.5">
            Monitor and revoke active authenticated sessions for this user.
          </p>
        </div>
      </div>

      {/* User profile summary card */}
      <div className="rounded-xl border border-slate-100 bg-white p-4.5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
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
              Employee ID: <span className="text-slate-600 font-bold">{user.employeeId}</span> | Designation:{" "}
              <span className="text-slate-600 font-bold">{user.designation}</span>
            </p>
          </div>
        </div>

        {sessions.length > 1 && (
          <button
            onClick={handleRevokeAllSessions}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-rose-200 hover:border-rose-300 bg-rose-50/20 hover:bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-600 transition-colors shadow-sm border-dashed"
          >
            <Ban className="h-3.5 w-3.5" />
            <span>Revoke All Other Sessions</span>
          </button>
        )}
      </div>

      {/* Sessions list */}
      <div className="rounded-xl border border-slate-100 bg-white shadow-sm divide-y divide-slate-100 overflow-hidden">
        {sessions.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-450 font-semibold flex flex-col items-center justify-center gap-2">
            <AlertCircle className="h-8 w-8 text-slate-300" />
            <span>No active sessions found.</span>
          </div>
        ) : (
          sessions.map((sess) => {
            const isMobile = sess.device.toLowerCase().includes("iphone") || sess.device.toLowerCase().includes("android");
            return (
              <div key={sess.id} className="p-4.5 flex items-start sm:items-center justify-between gap-4 hover:bg-slate-50/30 transition-colors">
                <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                  <div className="h-9 w-9 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-400 flex-shrink-0">
                    {isMobile ? <Smartphone className="h-4.5 w-4.5" /> : <Laptop className="h-4.5 w-4.5" />}
                  </div>
                  <div className="text-left min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-xs font-bold text-slate-700 leading-none">{sess.device}</p>
                      {sess.isCurrent && (
                        <span className="inline-flex items-center rounded-full bg-emerald-500/10 px-2 py-0.5 text-[9px] font-extrabold text-emerald-600">
                          Current Session
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-[10px] text-slate-400 font-semibold mt-1.5 flex-wrap">
                      <span className="flex items-center gap-1">
                        <Globe className="h-3 w-3 text-slate-400" />
                        <span>IP: {sess.ipAddress}</span>
                      </span>
                      <span>•</span>
                      <span>Location: {sess.location}</span>
                      <span>•</span>
                      <span>Signed In: {sess.loginTime}</span>
                    </div>
                  </div>
                </div>

                {!sess.isCurrent && (
                  <button
                    onClick={() => handleRevokeSession(sess.id, sess.device)}
                    className="rounded-lg border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 px-3 py-1.5 text-[11px] font-bold text-slate-500 hover:text-slate-700 transition-colors shadow-sm"
                  >
                    Revoke
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
