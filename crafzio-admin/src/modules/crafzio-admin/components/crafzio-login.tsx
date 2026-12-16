"use client";

import React, { useState } from "react";
import {
  ShieldCheck,
  Lock,
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowRightLeft,
  Building2,
  Sparkles,
  KeyRound,
  CheckCircle2,
  AlertCircle
} from "lucide-react";
import { useCRMStore } from "@/store/use-crm-store";
import { toast } from "sonner";

interface CrafzioLoginProps {
  onLoginSuccess?: () => void;
  onSwitchToCRM?: () => void;
}

export function CrafzioLogin({ onLoginSuccess, onSwitchToCRM }: CrafzioLoginProps) {
  const [email, setEmail] = useState("admin@crafzio.com");
  const [password, setPassword] = useState("admin123");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleQuickFill = () => {
    setEmail("admin@crafzio.com");
    setPassword("admin123");
    setErrorMessage(null);
    toast.info("Filled Platform Owner credentials (admin@crafzio.com / admin123)");
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      setErrorMessage("Please enter both email and password.");
      return;
    }

    try {
      setLoading(true);
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail, password }),
      }).catch((err) => {
        console.error("Login network error:", err);
        return null;
      });

      if (!res) {
        setErrorMessage("Unable to connect to backend server on port 3001. Please ensure backend is running.");
        toast.error("Unable to connect to server");
        return;
      }

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        const msg = Array.isArray(data.message) ? data.message[0] : (data.message || "Invalid credentials");
        setErrorMessage(msg);
        toast.error(msg);
        return;
      }

      const token = data.access_token || data.token;
      const user = data.user || data;

      if (!token) {
        setErrorMessage("Authentication succeeded but no access token was returned.");
        return;
      }

      // Mark as platform owner in state and localStorage
      const userWithPlatformFlag = {
        ...user,
        isPlatformOwner: true,
        designation: user.designation || "crafzio_admin",
      };

      useCRMStore.getState().login(userWithPlatformFlag, token, "CRAFZIO_ADMIN");
      toast.success(`Welcome back, Crafzio Platform Owner! (${cleanEmail})`);

      if (onLoginSuccess) {
        onLoginSuccess();
      }
    } catch (e: any) {
      console.error("Login error:", e);
      setErrorMessage(e.message || "An unexpected error occurred during login.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 p-4 sm:p-6 text-white font-sans antialiased relative overflow-hidden">
      {/* Background glowing ambient orbs */}
      <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-indigo-600/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 translate-x-1/2 translate-y-1/2 w-96 h-96 bg-indigo-600/15 rounded-full blur-3xl pointer-events-none" />

      <div className="relative w-full max-w-md z-10 space-y-5">
        {/* Top Branding Pill */}
        <div className="flex items-center justify-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-widest bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 shadow-sm">
            <ShieldCheck className="h-3.5 w-3.5 text-indigo-400" />
            CRM SaaS Platform Owner
          </span>
        </div>

        {/* Main Auth Card */}
        <div className="rounded-3xl border border-slate-800 bg-slate-900/90 backdrop-blur-xl p-7 shadow-2xl shadow-black/40 space-y-6">
          {/* Card Header */}
          <div className="text-center space-y-1.5">
            <div className="mx-auto h-12 w-12 rounded-2xl bg-gradient-to-tr from-indigo-600 to-blue-500 flex items-center justify-center font-black text-white text-xl shadow-lg shadow-indigo-600/40">
              C
            </div>
            <h1 className="text-xl font-black text-white tracking-tight pt-1">
              Crafzio SaaS Platform Owner
            </h1>
            <p className="text-xs text-slate-400 font-medium">
              Multi-tenant root control. Manage organizations, subscriptions & fleet.
            </p>
          </div>

          {/* Quick-Fill Credentials Helper Card */}
          <div className="rounded-2xl border border-indigo-500/25 bg-indigo-950/40 p-3.5 flex items-center justify-between gap-3 text-xs">
            <div className="space-y-0.5">
              <div className="flex items-center gap-1.5 font-bold text-indigo-300 text-[11px]">
                <KeyRound className="h-3.5 w-3.5 text-indigo-400" />
                <span>Owner Credentials:</span>
              </div>
              <div className="font-mono text-[11px] text-slate-300">
                admin@crafzio.com <span className="text-slate-500">•</span> admin123
              </div>
            </div>
            <button
              type="button"
              onClick={handleQuickFill}
              className="flex-shrink-0 px-2.5 py-1 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-[11px] transition-all cursor-pointer shadow-sm shadow-indigo-600/30"
            >
              Quick Fill
            </button>
          </div>

          {/* Error Message */}
          {errorMessage && (
            <div className="rounded-2xl border border-rose-500/30 bg-rose-950/40 p-3 text-xs text-rose-300 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-rose-400 flex-shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleLogin} className="space-y-4">
            {/* Email Field */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                Platform Owner Email
              </label>
              <div className="relative">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@crafzio.com"
                  required
                  className="w-full rounded-2xl border border-slate-700 bg-slate-950/70 pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all font-medium"
                />
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              </div>
            </div>

            {/* Password Field */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="admin123"
                  required
                  className="w-full rounded-2xl border border-slate-700 bg-slate-950/70 pl-10 pr-10 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all font-medium"
                />
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3 px-4 rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white font-extrabold text-xs shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60"
            >
              {loading ? (
                <>
                  <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Signing in to Platform Admin...</span>
                </>
              ) : (
                <>
                  <span>Sign In as Platform Owner</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          {/* Switch to CRM Link */}
          <div className="pt-2 border-t border-slate-800 text-center">
            <button
              type="button"
              onClick={onSwitchToCRM || (() => { if (typeof window !== "undefined") window.location.href = "/"; })}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-indigo-300 transition-colors cursor-pointer"
            >
              <ArrowRightLeft className="h-3.5 w-3.5 text-indigo-400" />
              <span>Switch to Tenant Organization CRM</span>
            </button>
          </div>
        </div>

        {/* Footer Note */}
        <p className="text-[11px] text-center text-slate-500 font-medium">
          Organizations and all their users are structured under the CRM SaaS Platform Owner.
        </p>
      </div>
    </div>
  );
}
