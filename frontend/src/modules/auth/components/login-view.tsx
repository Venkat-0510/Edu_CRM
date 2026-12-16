"use client";

import React, { useState, useEffect } from "react";
import { useCRMStore } from "@/store/use-crm-store";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { EducationCrmLoginSvg } from "./education-crm-login-svg";
import { trackSystemActivity } from "@/lib/activity-tracker";

interface LoginBrandingData {
  loginSentence: string;
  loginBrandName: string;
  loginSvgType: string;
  loginSvgCustom: string;
  loginThemeColor: string;
  platformName?: string;
}

const DEFAULT_BRANDING: LoginBrandingData = {
  loginSentence: "Empowering educational institutions with unified student admissions, counselor telecalling, and multi-campus intelligence.",
  loginBrandName: "CRAFZIO",
  loginSvgType: "custom",
  loginSvgCustom: "/images/data_extraction_4k.gif",
  loginThemeColor: "#266af2",
  platformName: "Crafzio SaaS Platform",
};

export function LoginView() {
  const login = useCRMStore((state) => state.login);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [branding, setBranding] = useState<LoginBrandingData>(DEFAULT_BRANDING);

  // Fetch dynamic branding from backend (or fallback to localStorage / defaults)
  useEffect(() => {
    // 1. Immediate read from localStorage if present
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("crafzio_login_branding");
        if (cached) {
          const parsed = JSON.parse(cached);
          setBranding((prev) => ({ ...prev, ...parsed }));
        }
      } catch (e) {}
    }

    // 2. Fetch fresh branding from backend public endpoint
    const fetchBranding = async () => {
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/auth/login-branding`).catch(() => null);
        if (res && res.ok) {
          const json = await res.json();
          if (json.success && json.data) {
            setBranding((prev) => ({ ...prev, ...json.data }));
            if (typeof window !== "undefined") {
              localStorage.setItem("crafzio_login_branding", JSON.stringify(json.data));
            }
          }
        }
      } catch (err) {
        console.warn("Could not fetch login branding, using defaults", err);
      }
    };

    fetchBranding();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const inputEmail = email.trim().toLowerCase();

    if (!inputEmail) {
      setError("Please enter your email address.");
      setLoading(false);
      return;
    }

    if (!password) {
      setError("Please enter your password.");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: inputEmail, password }),
      }).catch(() => null);

      if (response && response.ok) {
        const data = await response.json().catch(() => ({}));

        if (data.access_token && data.user) {
          login(data.user, data.access_token);

          // Track live authenticated user session
          trackSystemActivity({
            action: "LOGIN",
            entity: "User",
            description: "User authenticated successfully into CRM portal",
            details: `Active session established for ${data.user.email} (${data.user.firstName || data.user.name || "User"})`,
            userName: `${data.user.firstName || ""} ${data.user.lastName || ""}`.trim() || data.user.name || data.user.email,
            userEmail: data.user.email,
            userRole: data.user.permissionTemplate?.name || data.user.roleTemplate || data.user.designation || data.user.role || "User",
            branchName: data.user.branch?.branchName || data.user.branchName || "V-TECH SOLUTIONS",
          });

          toast.success(`Welcome back, ${data.user.firstName || data.user.name || data.user.email}!`);
          setLoading(false);
          return;
        }
      }

      // Parse error message from backend
      let msg = "Invalid email or password";
      if (response) {
        try {
          const errData = await response.json();
          if (errData?.message) {
            msg = Array.isArray(errData.message) ? errData.message[0] : errData.message;
          }
        } catch (e) {}
      } else {
        // Fallback offline check for system_created_users in localStorage
        if (typeof window !== "undefined") {
          try {
            const savedUsers = JSON.parse(localStorage.getItem("system_created_users") || "[]");
            const foundUser = savedUsers.find((u: any) => u.email?.toLowerCase() === inputEmail);
            if (foundUser && (foundUser.status === "Inactive" || foundUser.status === "INACTIVE")) {
              msg = "Your account is deactivated";
            }
          } catch (e) {}
        }
      }

      setError(msg);
      toast.error(msg);
    } catch (err: any) {
      const fallbackMsg = err?.message || "Invalid email or password";
      setError(fallbackMsg);
      toast.error(fallbackMsg);
    } finally {
      setLoading(false);
    }
  };

  const primaryColor = branding.loginThemeColor || "#5e4896";

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col lg:flex-row bg-white font-sans select-none">
      
      {/* ===================================================================== */}
      {/* LEFT COLUMN: Logo + Seamless Unified White Canvas with SVG Graphic    */}
      {/* ===================================================================== */}
      <div className="w-full lg:w-1/2 h-full flex flex-col p-8 sm:p-12 lg:p-14 xl:p-16 bg-white z-10 overflow-hidden order-2 lg:order-1 justify-between">
        
        {/* Top Header: Logo + Brand Name */}
        <div className="flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3.5">
            {/* The Cube Logo (4 geometric squares) */}
            <div className="grid grid-cols-2 gap-1.5 w-9 h-9">
              <div className="rounded-[3px]" style={{ backgroundColor: primaryColor }} />
              <div className="rounded-[3px] opacity-70" style={{ backgroundColor: primaryColor }} />
              <div className="rounded-[3px] opacity-85" style={{ backgroundColor: primaryColor }} />
              <div className="rounded-[3px] opacity-40" style={{ backgroundColor: primaryColor }} />
            </div>

            {/* Brand Title */}
            <span className="font-serif font-black text-2xl sm:text-3xl text-slate-900 tracking-tight">
              {branding.loginBrandName || "CRAFZIO"}
            </span>
          </div>
        </div>

        {/* Central Vector SVG / Animated 4K Graphic */}
        <div className="relative z-10 flex items-center justify-center w-full max-w-[640px] xl:max-w-[720px] 2xl:max-w-[780px] mx-auto my-auto shrink min-h-0">
          <EducationCrmLoginSvg
            svgType={branding.loginSvgType}
            customSvg={branding.loginSvgCustom}
            themeColor={branding.loginThemeColor}
            className="w-full h-auto max-h-[64vh] xl:max-h-[70vh] select-none"
          />
        </div>

        {/* Bottom subtle alignment spacer */}
        <div className="hidden lg:block h-6 shrink-0" />
      </div>

      {/* ===================================================================== */}
      {/* RIGHT COLUMN: Clean White Login Form Card                             */}
      {/* ===================================================================== */}
      <div className="w-full lg:w-1/2 h-full flex flex-col justify-center p-8 sm:p-12 lg:p-14 xl:p-16 bg-white z-10 overflow-y-auto lg:overflow-hidden order-1 lg:order-2">
        
        {/* Mobile Header: Logo + Brand Name (shown only on small screens where left column is below) */}
        <div className="flex lg:hidden items-center gap-3.5 mb-8 shrink-0">
          <div className="grid grid-cols-2 gap-1.5 w-9 h-9">
            <div className="rounded-[3px]" style={{ backgroundColor: primaryColor }} />
            <div className="rounded-[3px] opacity-70" style={{ backgroundColor: primaryColor }} />
            <div className="rounded-[3px] opacity-85" style={{ backgroundColor: primaryColor }} />
            <div className="rounded-[3px] opacity-40" style={{ backgroundColor: primaryColor }} />
          </div>
          <span className="font-serif font-black text-2xl sm:text-3xl text-slate-900 tracking-tight">
            {branding.loginBrandName || "CRAFZIO"}
          </span>
        </div>

        {/* Central Form Container */}
        <div className="w-full max-w-[460px] xl:max-w-[490px] mx-auto shrink-0">
          {/* Welcome back Heading */}
          <div className="space-y-2 mb-8">
            <h1 className="text-4xl sm:text-5xl font-black text-slate-900 tracking-tight leading-tight">
              Welcome back
            </h1>
            <p className="text-base sm:text-lg font-medium text-slate-500">
              Please enter your details to access your account
            </p>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50/90 p-3.5 text-sm font-bold text-rose-700 animate-in fade-in flex items-center justify-between">
              <span>{error}</span>
              <button
                type="button"
                onClick={() => setError(null)}
                className="text-rose-500 hover:text-rose-800 text-sm font-bold ml-2 cursor-pointer"
              >
                ✕
              </button>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5 sm:space-y-6">
            {/* Email Address */}
            <div className="space-y-2">
              <label className="text-sm sm:text-base font-bold text-slate-800">
                Email address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="counselor@institution.edu"
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3.5 sm:py-4 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#5e4896] focus:ring-4 focus:ring-purple-500/10 transition-all font-medium shadow-xs"
              />
            </div>

            {/* Password */}
            <div className="space-y-2">
              <label className="text-sm sm:text-base font-bold text-slate-800">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3.5 sm:py-4 pr-12 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#5e4896] focus:ring-4 focus:ring-purple-500/10 transition-all font-medium shadow-xs"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            {/* Sign in Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center rounded-xl py-3.5 sm:py-4 px-6 text-base sm:text-lg font-bold text-white shadow-md hover:shadow-lg hover:opacity-95 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-50 mt-3"
              style={{ backgroundColor: primaryColor }}
            >
              {loading ? (
                <Loader2 className="h-6 w-6 animate-spin" />
              ) : (
                <span>Sign in</span>
              )}
            </button>
          </form>
        </div>
      </div>

    </div>
  );
}
