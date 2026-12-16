"use client";

import React, { useState, useRef, useEffect } from "react";
import { Plus, UserPlus, Calendar, MessageSquare, CheckSquare } from "lucide-react";
import { cn } from "@/lib/utils";
import { AddLeadModal } from "@/modules/leads/components/add-lead-modal";

interface SidebarQuickAddProps {
  onNavigate: (viewId: string) => void;
}

export function SidebarQuickAdd({ onNavigate }: SidebarQuickAddProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isAddLeadModalOpen, setIsAddLeadModalOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleAction = (action: () => void) => {
    setIsOpen(false);
    action();
  };

  return (
    <>
      <div className="relative flex items-center justify-center w-full" ref={dropdownRef}>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className={cn(
            "h-10 w-10 rounded-xl bg-slate-800/90 border border-slate-700/80 flex items-center justify-center text-slate-300 hover:text-white hover:bg-slate-800 hover:border-[#635BDB]/60 transition-all cursor-pointer shadow-sm relative group",
            isOpen && "bg-[#635BDB] border-[#635BDB] text-white shadow-md shadow-[#635BDB]/25"
          )}
          aria-label="Quick Add"
          title="Quick Actions (+)"
        >
          <Plus className={cn("h-5 w-5 transition-transform duration-200", isOpen && "rotate-45")} />

          {!isOpen && (
            <div className="hidden group-hover:flex absolute left-full ml-3 px-2.5 py-1 bg-slate-950 text-white text-xs font-semibold rounded-md shadow-xl border border-slate-800 whitespace-nowrap z-50 pointer-events-none">
              Quick Actions (+)
            </div>
          )}
        </button>

        {/* Flyout Menu */}
        {isOpen && (
          <div className="fixed left-[70px] top-12 w-56 rounded-2xl border border-slate-700 bg-slate-900 p-2 shadow-2xl z-[100] animate-in fade-in slide-in-from-left-2 duration-150">
            <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Create New
            </div>

            <div className="mt-1 space-y-1">
              <button
                type="button"
                onClick={() => handleAction(() => setIsAddLeadModalOpen(true))}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-200 hover:bg-slate-800 hover:text-[#635BDB] transition-colors text-left cursor-pointer"
              >
                <div className="h-7 w-7 rounded-lg bg-[#F0EFFF] flex items-center justify-center text-[#635BDB] shrink-0">
                  <UserPlus className="h-4 w-4" />
                </div>
                <div>
                  <div className="font-bold">Add Lead</div>
                  <div className="text-[10px] text-slate-400 font-normal">Create new inquiry</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleAction(() => onNavigate("meetings"))}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-200 hover:bg-slate-800 hover:text-[#635BDB] transition-colors text-left cursor-pointer"
              >
                <div className="h-7 w-7 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600 shrink-0">
                  <Calendar className="h-4 w-4" />
                </div>
                <div>
                  <div className="font-bold">Schedule Meeting</div>
                  <div className="text-[10px] text-slate-400 font-normal">Google Meet or Campus</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleAction(() => onNavigate("whatsapp"))}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-200 hover:bg-slate-800 hover:text-emerald-400 transition-colors text-left cursor-pointer"
              >
                <div className="h-7 w-7 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600 shrink-0">
                  <MessageSquare className="h-4 w-4" />
                </div>
                <div>
                  <div className="font-bold">WhatsApp Chat</div>
                  <div className="text-[10px] text-slate-400 font-normal">Message a lead/student</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleAction(() => onNavigate("tasks-calendar"))}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-200 hover:bg-slate-800 hover:text-purple-400 transition-colors text-left cursor-pointer"
              >
                <div className="h-7 w-7 rounded-lg bg-purple-50 flex items-center justify-center text-purple-600 shrink-0">
                  <CheckSquare className="h-4 w-4" />
                </div>
                <div>
                  <div className="font-bold">Task & Followup</div>
                  <div className="text-[10px] text-slate-400 font-normal">Reminders & schedule</div>
                </div>
              </button>
            </div>
          </div>
        )}
      </div>

      {isAddLeadModalOpen && (
        <AddLeadModal
          isOpen={isAddLeadModalOpen}
          onClose={() => setIsAddLeadModalOpen(false)}
          onSave={async (savedLead: any) => {
            setIsAddLeadModalOpen(false);
            try {
              const targetId = savedLead.id || savedLead.leadId || `lead-${Date.now()}`;
              const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
              const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/leads`, {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  ...(token ? { Authorization: `Bearer ${token}` } : {})
                },
                body: JSON.stringify(savedLead)
              }).catch(() => null);
              let backendData = null;
              if (res && res.ok) {
                const j = await res.json().catch(() => null);
                if (j?.data) backendData = j.data;
              }
              const finalLead = {
                ...savedLead,
                ...(backendData || {}),
                specialization: savedLead.specialization || backendData?.specialization || "",
                program: savedLead.program || backendData?.program || "",
              };
              if (typeof window !== "undefined") {
                const list = JSON.parse(localStorage.getItem("system_leads_list") || "[]");
                const existingIdx = list.findIndex((l: any) => l.id === targetId || l.leadId === targetId);
                let updated = [...list];
                if (existingIdx >= 0) {
                  updated[existingIdx] = { ...updated[existingIdx], ...finalLead };
                } else {
                  updated.unshift(finalLead);
                }
                localStorage.setItem("system_leads_list", JSON.stringify(updated));
                window.dispatchEvent(new Event("leads_updated"));
              }
            } catch (e) {
              if (typeof window !== "undefined") {
                window.dispatchEvent(new Event("leads_updated"));
              }
            }
          }}
        />
      )}
    </>
  );
}
