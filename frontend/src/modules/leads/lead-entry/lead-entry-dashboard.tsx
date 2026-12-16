"use client";

import React, { useEffect, useState } from "react";
import { PlusCircle, UploadCloud, LogOut, School, Building2, UserCheck, ShieldCheck, RefreshCw } from "lucide-react";
import { useCRMStore } from "@/store/use-crm-store";
import { leadEntryService } from "@/services/lead-entry.service";
import { toast } from "sonner";

interface LeadEntryDashboardProps {
  onOpenSingleLead: () => void;
  onOpenBulkUpload: () => void;
}

export function LeadEntryDashboard({ onOpenSingleLead, onOpenBulkUpload }: LeadEntryDashboardProps) {
  const user = useCRMStore((state) => state.user);
  const logout = useCRMStore((state) => state.logout);

  const [totalLeadsAdded, setTotalLeadsAdded] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  const branchName = user?.branchName || user?.branch || "Bangalore Branch";
  const institutionName = user?.institutionName || "ABC College";

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const res = await leadEntryService.getDashboardStats().catch(() => null);
      if (res && res.success) {
        setTotalLeadsAdded(res.data.totalLeadsAdded);
      } else {
        // Fallback demo count from localStorage
        const localCount = parseInt(localStorage.getItem(`lead_entry_count_${user?.id}`) || "0", 10);
        setTotalLeadsAdded(localCount);
      }
    } catch (e) {
      setTotalLeadsAdded(0);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/20 to-indigo-50/10 text-slate-800 flex flex-col font-sans">
      
      {/* RESTRICTED HEADER */}
      <header className="bg-white/90 border-b border-slate-200/80 px-6 py-4 flex flex-wrap items-center justify-between gap-4 sticky top-0 z-20 backdrop-blur-md shadow-sm">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-200 flex items-center justify-center font-bold shadow-sm">
            <School className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-200">
                {branchName}
              </span>
            </div>
            <h1 className="text-lg font-extrabold text-slate-900 tracking-tight">
              Lead Entry Portal
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right hidden sm:block">
            <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5 justify-end">
              <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
              {institutionName}
            </div>
            <div className="text-[11px] text-slate-500 font-medium">
              {user?.name || user?.email || "Lead Entry User"}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              logout();
              toast.info("Logged out from Lead Entry Portal");
            }}
            className="px-3.5 py-2 bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-600 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer border border-slate-200 hover:border-rose-200 shadow-sm"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>
      </header>

      {/* DASHBOARD BODY */}
      <main className="flex-1 max-w-4xl w-full mx-auto p-6 space-y-8 flex flex-col justify-center">
        
        {/* SUBHEADER BANNER */}
        <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-white rounded-3xl p-6 shadow-xl shadow-blue-500/10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <span className="inline-block text-[10px] font-extrabold uppercase tracking-widest bg-white/20 px-2.5 py-0.5 rounded-full mb-1">
              CRM Quick Gateway
            </span>
            <h2 className="text-xl font-extrabold tracking-tight">
              Student Lead Submission Portal
            </h2>
            <p className="text-xs text-blue-100/90 mt-1 max-w-lg leading-relaxed">
              Authorized portal for {institutionName} ({branchName}). Use the quick action buttons below to add single or bulk student enquiries into the central CRM.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchStats}
            className="p-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs transition-all cursor-pointer backdrop-blur-md border border-white/20 shadow-sm"
            title="Refresh statistics"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>

        {/* DASHBOARD STAT CARD: HOW MANY LEADS ADDED BY THAT USER */}
        <div className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-sm flex items-center justify-between hover:shadow-md transition-shadow">
          <div>
            <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Total Student Leads Added
            </div>
            <div className="text-4xl font-black text-indigo-600 mt-1 tracking-tight">
              {loading ? "..." : totalLeadsAdded}
            </div>
            <div className="text-[11px] text-slate-500 font-medium mt-1">
              Submitted by <span className="font-semibold text-slate-700">{user?.name || user?.email || "you"}</span> for {institutionName}
            </div>
          </div>

          <div className="h-16 w-16 rounded-2xl bg-indigo-50 border border-blue-100 flex items-center justify-center text-indigo-600 shadow-inner">
            <ShieldCheck className="h-8 w-8" />
          </div>
        </div>

        {/* MAIN ACTION BUTTONS */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* ADD SINGLE LEAD BUTTON */}
          <button
            type="button"
            onClick={onOpenSingleLead}
            className="group relative bg-white hover:bg-indigo-50/40 border border-slate-200 hover:border-blue-300 rounded-3xl p-8 text-left transition-all duration-200 cursor-pointer shadow-sm hover:shadow-lg hover:shadow-blue-500/10 flex flex-col justify-between hover:-translate-y-0.5"
          >
            <div className="h-12 w-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center mb-4 group-hover:scale-110 transition-transform shadow-md shadow-indigo-600/25">
              <PlusCircle className="h-6 w-6" />
            </div>

            <div>
              <h3 className="text-lg font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
                + Add Single Lead
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Fill student personal, academic, address, and course preference details.
              </p>
            </div>
          </button>

          {/* BULK LEAD UPLOAD BUTTON */}
          <button
            type="button"
            onClick={onOpenBulkUpload}
            className="group relative bg-white hover:bg-indigo-50/40 border border-slate-200 hover:border-indigo-300 rounded-3xl p-8 text-left transition-all duration-200 cursor-pointer shadow-sm hover:shadow-lg hover:shadow-indigo-500/10 flex flex-col justify-between hover:-translate-y-0.5"
          >
            <div className="h-12 w-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center mb-4 group-hover:scale-110 transition-transform shadow-md shadow-indigo-600/25">
              <UploadCloud className="h-6 w-6" />
            </div>

            <div>
              <h3 className="text-lg font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
                + Bulk Lead Upload
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Upload Excel (.xlsx) or CSV files with auto column matching & validation preview.
              </p>
            </div>
          </button>

        </div>

      </main>
    </div>
  );
}
