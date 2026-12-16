"use client";

import React from "react";
import { Building2 } from "lucide-react";

interface OrganizationSettingsViewProps {
  onViewChange?: (view: string) => void;
}

export function OrganizationSettingsView({ onViewChange }: OrganizationSettingsViewProps) {
  return (
    <div className="flex-1 w-full h-full flex flex-col bg-[#F8FAFC] overflow-hidden">
      {/* Top Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-white flex-shrink-0">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Organization Settings</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage global organization preferences, enterprise configurations, and system defaults.
          </p>
        </div>
      </div>

      {/* Main Body - Empty Container */}
      <div className="flex-1 w-full p-6 flex flex-col min-h-0 overflow-auto">
        <div className="flex-1 w-full bg-white border border-slate-200/80 rounded-2xl flex flex-col items-center justify-center p-8 text-center shadow-xs min-h-[400px]">
          <div className="h-12 w-12 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 mb-3">
            <Building2 className="h-6 w-6 text-slate-400" />
          </div>
          <h3 className="text-sm font-bold text-slate-800">Organization Settings</h3>
          <p className="text-xs text-slate-400 max-w-sm mt-1">
            Global organization settings and configuration options will appear here.
          </p>
        </div>
      </div>
    </div>
  );
}
