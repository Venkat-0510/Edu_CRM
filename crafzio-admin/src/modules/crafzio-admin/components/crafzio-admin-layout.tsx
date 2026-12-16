"use client";

import React, { useState } from "react";
import {
  LayoutDashboard,
  Building2,
  CreditCard,
  Layers,
  UserCheck,
  HardDrive,
  FileText,
  Settings,
  LogOut,
  Sparkles,
  ShieldCheck,
  ShieldAlert,
  Plus,
  ArrowRightLeft,
  ChevronRight,
  Building,
  Menu,
  X
} from "lucide-react";
import { getAuthToken } from "@/lib/api-client";
import { useCRMStore } from "@/store/use-crm-store";
import { toast } from "sonner";
import { CrafzioLogin } from "./crafzio-login";
import { CrafzioDashboard } from "./crafzio-dashboard";
import { CrafzioOrganizations } from "./crafzio-organizations";
import { CrafzioOnboardingWizardModal } from "./crafzio-onboarding-wizard-modal";
import { CrafzioPlans } from "./crafzio-plans";
import { CrafzioSubscriptions } from "./crafzio-subscriptions";
import { CrafzioAdmins } from "./crafzio-admins";
import { CrafzioUsage } from "./crafzio-usage";
import { CrafzioAuditLogs } from "./crafzio-audit-logs";
import { CrafzioSettings } from "./crafzio-settings";
import { CrafzioExternalApiSync } from "./crafzio-external-api-sync";

interface CrafzioAdminLayoutProps {
  onSwitchToCRM: () => void;
}

export function CrafzioAdminLayout({ onSwitchToCRM }: CrafzioAdminLayoutProps) {
  const [mounted, setMounted] = useState(false);
  const user = useCRMStore((state) => state.user);
  const token = useCRMStore((state) => state.token);
  const isAuthenticated = useCRMStore((state) => state.isAuthenticated);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const isPlatformOwner = React.useMemo(() => {
    if (!mounted) return false;
    const rawToken = token || (typeof window !== "undefined" ? localStorage.getItem("token") : null);
    if (!rawToken) return false;
    const currentUser = user || (typeof window !== "undefined" ? JSON.parse(localStorage.getItem("user") || "null") : null);
    if (!currentUser) return false;
    const emailLower = (currentUser.email || "").toLowerCase().trim();
    const desigLower = (currentUser.designation || "").toLowerCase().trim();
    const roleLower = (currentUser.role || currentUser.roleTemplate || "").toLowerCase().trim();
    return (
      currentUser.isPlatformOwner === true ||
      emailLower === "admin@crafzio.com" ||
      emailLower === "admin@vg.com" ||
      desigLower === "crafzio_admin" ||
      desigLower.includes("crafzio") ||
      roleLower === "crafzio_admin" ||
      roleLower.includes("crafzio")
    );
  }, [mounted, user, token, isAuthenticated]);

  const [activeTab, setActiveTab] = useState<string>(() => {
    if (typeof window !== "undefined") {
      const path = window.location.pathname.toLowerCase();
      if (path.startsWith("/crafzio-admin/")) {
        const sub = path.replace("/crafzio-admin/", "").replace(/^\/+|\/+$/g, "");
        if (sub) return sub;
      }
    }
    return "dashboard";
  });

  React.useEffect(() => {
    if (typeof window !== "undefined" && activeTab) {
      const targetPath = activeTab === "dashboard" ? "/crafzio-admin" : `/crafzio-admin/${activeTab}`;
      if (window.location.pathname !== targetPath) {
        window.history.pushState({ tab: activeTab }, "", targetPath);
      }
    }
  }, [activeTab]);

  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const handleSignOut = () => {
    useCRMStore.getState().logout();
    toast.info("Signed out from Crafzio SaaS Platform Admin");
  };

  // SSR Safe Loading Screen: Prevents Next.js HTML hydration mismatch
  if (!mounted) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-slate-900 text-white font-sans antialiased">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent" />
          <span className="text-xs font-bold text-slate-300 tracking-wide uppercase">Loading Crafzio Platform...</span>
        </div>
      </div>
    );
  }

  if (!isPlatformOwner) {
    return (
      <CrafzioLogin
        onLoginSuccess={() => {
          // Triggers re-render through Zustand update
        }}
        onSwitchToCRM={onSwitchToCRM}
      />
    );
  }

  const sidebarNavItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "organizations", label: "Organizations", icon: Building2 },
    { id: "external-api-sync", label: "External API Connector", icon: ArrowRightLeft },
    { id: "subscriptions", label: "Subscriptions", icon: CreditCard },
    { id: "plans", label: "Plans", icon: Layers },
    { id: "admins", label: "Users / Admins", icon: UserCheck },
    { id: "usage", label: "Usage", icon: HardDrive },
    { id: "audit-logs", label: "Audit Logs", icon: FileText },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  const handleNavClick = (tabId: string) => {
    setActiveTab(tabId);
    setMobileSidebarOpen(false);
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case "dashboard":
        return (
          <CrafzioDashboard
            onOpenOnboarding={() => setIsOnboardingOpen(true)}
            onNavigateView={(view) => setActiveTab(view)}
          />
        );
      case "organizations":
        return (
          <CrafzioOrganizations
            onOpenOnboarding={() => setIsOnboardingOpen(true)}
          />
        );
      case "external-api-sync":
        return <CrafzioExternalApiSync />;
      case "subscriptions":
        return <CrafzioSubscriptions />;
      case "plans":
        return <CrafzioPlans />;
      case "admins":
        return <CrafzioAdmins />;
      case "usage":
        return <CrafzioUsage />;
      case "audit-logs":
        return <CrafzioAuditLogs />;
      case "settings":
        return <CrafzioSettings />;
      default:
        return (
          <CrafzioDashboard
            onOpenOnboarding={() => setIsOnboardingOpen(true)}
            onNavigateView={(view) => setActiveTab(view)}
          />
        );
    }
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full justify-between bg-slate-900 text-white">
      <div>
        {/* Logo & Branding */}
        <div className="p-5 border-b border-slate-800/80 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-2xl bg-gradient-to-tr from-indigo-600 to-blue-500 flex items-center justify-center font-black text-white text-base shadow-lg shadow-indigo-500/30">
              C
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-base font-black tracking-tight text-white">Crafzio</span>
                <span className="text-[9px] font-black uppercase text-indigo-400 bg-indigo-500/20 px-1.5 py-0.5 rounded border border-indigo-400/30">
                  Admin
                </span>
              </div>
              <p className="text-[10px] text-slate-400 font-semibold tracking-wide">
                CRM SaaS Platform Owner
              </p>
            </div>
          </div>
          <button
            onClick={() => setMobileSidebarOpen(false)}
            className="lg:hidden p-1.5 text-slate-400 hover:text-white rounded-lg"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="p-3 space-y-1">
          <div className="px-3 pb-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
            Platform Administration
          </div>
          {sidebarNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                  isActive
                    ? "bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-lg shadow-indigo-600/30 font-extrabold"
                    : "text-slate-400 hover:text-white hover:bg-slate-800/60"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`h-4 w-4 ${isActive ? "text-white" : "text-slate-400"}`} />
                  <span>{item.label}</span>
                </div>
                {isActive && <ChevronRight className="h-3.5 w-3.5 text-white/70" />}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Platform Info & Switch to CRM Button */}
      <div className="p-4 border-t border-slate-800/80 space-y-3 bg-slate-950/40">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-3 space-y-1.5 text-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-indigo-400 font-extrabold text-[11px]">
              <ShieldCheck className="h-4 w-4" />
              <span>CRAFZIO_ADMIN</span>
            </div>
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          </div>
          <div className="text-[11px] font-mono text-slate-300 font-semibold truncate">
            {user?.email || "admin@crafzio.com"}
          </div>
          <p className="text-[10px] text-slate-400 font-medium">
            Multi-Tenant SaaS Owner Context. Above all tenant organizations.
          </p>
        </div>

        <div className="flex flex-col gap-1.5">
          <button
            onClick={onSwitchToCRM}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-2xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white text-xs font-bold transition-all cursor-pointer shadow-sm"
          >
            <ArrowRightLeft className="h-3.5 w-3.5 text-indigo-400" />
            <span>Switch to Organization CRM</span>
          </button>

          <button
            onClick={handleSignOut}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-2xl border border-rose-900/40 bg-rose-950/20 hover:bg-rose-950/50 text-rose-300 hover:text-rose-200 text-xs font-bold transition-all cursor-pointer shadow-sm"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen w-full bg-[#f8f9fc] font-sans antialiased overflow-hidden">
      {/* DESKTOP SIDEBAR */}
      <aside className="hidden lg:flex w-64 flex-shrink-0 bg-slate-900 text-white flex-col justify-between z-20 shadow-2xl border-r border-slate-800">
        {renderSidebarContent()}
      </aside>

      {/* MOBILE OFF-CANVAS DRAWER SIDEBAR */}
      {mobileSidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            onClick={() => setMobileSidebarOpen(false)}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in"
          />
          <div className="relative w-64 max-w-[85vw] h-full z-10 animate-in slide-in-from-left duration-300">
            {renderSidebarContent()}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header Bar */}
        <header className="h-16 bg-white border-b border-slate-100 px-3 sm:px-6 flex justify-between items-center z-10 shadow-xs gap-2">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 bg-indigo-50 border border-indigo-200/80 px-3 py-1 rounded-full text-indigo-700 font-extrabold text-xs truncate">
              <Building2 className="h-3.5 w-3.5 text-indigo-600 flex-shrink-0" />
              <span className="truncate">Crafzio Platform Owner (Above All Organizations)</span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Signed-in Platform Owner Pill */}
            <div className="hidden md:flex items-center gap-2 bg-slate-100/90 border border-slate-200/90 px-3 py-1 rounded-xl text-xs">
              <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <ShieldCheck className="h-3.5 w-3.5 text-indigo-600" />
              <span className="font-bold text-slate-700 font-mono text-[11px]">{user?.email || "admin@crafzio.com"}</span>
              <span className="text-[9px] uppercase font-black text-indigo-700 bg-indigo-100 px-1.5 py-0.5 rounded">
                Owner
              </span>
            </div>

            <button
              onClick={() => setIsOnboardingOpen(true)}
              className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white px-3 sm:px-3.5 py-1.5 rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Create Organization</span>
              <span className="sm:hidden">Create</span>
            </button>

            <button
              onClick={onSwitchToCRM}
              className="flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 sm:px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              <ArrowRightLeft className="h-3.5 w-3.5 text-indigo-600" />
              <span className="hidden sm:inline">Go to CRM</span>
            </button>

            <button
              onClick={handleSignOut}
              title="Sign out from Crafzio Platform Owner"
              className="flex items-center gap-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </header>

        {/* Scrollable View Content */}
        <main className="flex-1 overflow-y-auto p-3 sm:p-6">
          {renderTabContent()}
        </main>
      </div>

      {/* Onboarding Wizard Modal */}
      <CrafzioOnboardingWizardModal
        isOpen={isOnboardingOpen}
        onClose={() => setIsOnboardingOpen(false)}
        onSuccess={() => {
          setActiveTab("organizations");
        }}
      />
    </div>
  );
}
