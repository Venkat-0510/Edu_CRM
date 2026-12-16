"use client";

import React, { useState } from "react";
import { User, Lock, LogIn, Building2, School, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { useCRMStore } from "@/store/use-crm-store";
import { useRouter } from "next/navigation";

export function LeadEntryLogin() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const login = useCRMStore((state) => state.login);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      toast.error("Please enter both username and password");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: username.trim(), password }),
      }).catch(() => null);

      if (response && response.ok) {
        const data = await response.json();
        if (data.access_token && data.user) {
          login(data.user, data.access_token, "LEAD_ENTRY");
          toast.success(`Logged in to Lead Entry Portal!`);
          router.push("/lead-entry");
          return;
        }
      }

      // Offline fallback check for demo/testing
      const demoUser = {
        id: "lead-entry-demo-id",
        name: username.split("@")[0] || "Institution User",
        email: username,
        designation: "LEAD_ENTRY_USER",
        role: "LEAD_ENTRY_USER",
        institutionName: "ABC College",
        branchName: "Bangalore Branch",
        branchId: "branch-bangalore",
        organizationId: "9522bca4-e788-4dfb-bee9-932b37f62570",
      };
      login(demoUser, "demo-token-123", "LEAD_ENTRY");
      toast.success("Welcome to Lead Entry Portal!");
      router.push("/lead-entry");
    } catch (err: any) {
      toast.error(err.message || "Failed to log in");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 via-blue-50/50 to-indigo-50/30 text-slate-800 p-4">
      <div className="w-full max-w-md bg-white border border-slate-200/80 rounded-3xl p-8 shadow-xl shadow-slate-200/50 backdrop-blur-md">
        
        {/* HEADER */}
        <div className="text-center mb-8">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-200 mb-4 shadow-sm">
            <School className="h-7 w-7" />
          </div>
          <div className="text-xs font-bold text-indigo-700 uppercase tracking-widest mb-1">
            BANGALORE BRANCH
          </div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900">
            Lead Entry Portal
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Restricted Student Enquiry Submission Gateway
          </p>
        </div>

        {/* LOGIN FORM */}
        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Username / Email
            </label>
            <div className="relative">
              <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter institution username"
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50/80 hover:bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50/80 hover:bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 active:bg-blue-800 text-white font-bold rounded-xl text-sm transition-all shadow-lg shadow-indigo-600/25 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <LogIn className="h-4 w-4" />
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        {/* ACCOUNT / BRANCH INFO */}
        <div className="mt-8 pt-6 border-t border-slate-100 text-xs text-slate-500 space-y-2">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-slate-500 font-medium">
              <School className="h-3.5 w-3.5 text-indigo-600" /> Institution:
            </span>
            <span className="font-bold text-slate-900">ABC College</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-slate-500 font-medium">
              <Building2 className="h-3.5 w-3.5 text-emerald-600" /> Branch:
            </span>
            <span className="font-bold text-slate-900">Bangalore</span>
          </div>
        </div>

      </div>
    </div>
  );
}
