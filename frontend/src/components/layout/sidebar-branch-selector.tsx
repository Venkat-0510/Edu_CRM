"use client";

import React, { useState, useRef, useEffect } from "react";
import { Building2, ChevronDown, Check } from "lucide-react";
import { useCRMStore } from "@/store/use-crm-store";
import { cn } from "@/lib/utils";

interface SidebarBranchSelectorProps {
  className?: string;
}

export function SidebarBranchSelector({ className }: SidebarBranchSelectorProps) {
  const {
    organizations,
    selectedBranchId,
    setSelectedBranch,
    activePanel,
    user
  } = useCRMStore();

  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [availableBranches, setAvailableBranches] = useState<Array<{ id: string; name: string }>>([
    { id: "branch-all", name: "All Branches" }
  ]);

  useEffect(() => {
    const loadBranches = () => {
      const list: Array<{ id: string; name: string }> = [{ id: "branch-all", name: "All Branches" }];
      const seen = new Set<string>(["branch-all"]);

      const storeBranches = organizations[0]?.branches || [];
      storeBranches.forEach((b) => {
        if (b.id && !seen.has(b.id)) {
          seen.add(b.id);
          list.push({ id: b.id, name: b.name });
        }
      });

      try {
        const localStr = typeof window !== "undefined" ? localStorage.getItem("system_branches_list") : null;
        if (localStr) {
          const parsed = JSON.parse(localStr);
          if (Array.isArray(parsed)) {
            parsed.forEach((b: any) => {
              if (b.id && !seen.has(b.id)) {
                seen.add(b.id);
                const displayName = b.code ? `${b.name} (${b.code})` : b.name;
                list.push({ id: b.id, name: displayName });
              }
            });
          }
        }
      } catch (e) {}

      setAvailableBranches(list);
    };

    loadBranches();
    useCRMStore.getState().fetchAndSyncBranches?.().then(loadBranches).catch(() => null);

    const handleUpdate = () => loadBranches();
    window.addEventListener("branches_updated", handleUpdate);
    window.addEventListener("system_branches_updated", handleUpdate);
    return () => {
      window.removeEventListener("branches_updated", handleUpdate);
      window.removeEventListener("system_branches_updated", handleUpdate);
    };
  }, [organizations]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const isSuperAdmin =
    activePanel === "SUPER_ADMIN" ||
    user?.designation?.toLowerCase().includes("super admin") ||
    user?.role === "SUPER_ADMIN" ||
    user?.email === "admin@vtech.com";

  const currentBranch =
    availableBranches.find((b) => b.id === selectedBranchId) ||
    availableBranches.find((b) => b.name === selectedBranchId) ||
    availableBranches[0] ||
    { id: "branch-all", name: "All Branches" };

  if (!isSuperAdmin) {
    return (
      <div className={cn("flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800/80 border border-slate-700/80 text-[11px] font-semibold text-slate-300 truncate", className)}>
        <Building2 className="h-3.5 w-3.5 text-[#635BDB] shrink-0" />
        <span className="truncate">{user?.branchName || user?.branch || currentBranch?.name || "Main Campus"}</span>
      </div>
    );
  }

  return (
    <div className={cn("relative w-full", className)} ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-700/80 bg-slate-800/80 text-[11px] font-bold text-slate-200 hover:border-[#635BDB] hover:bg-slate-800 transition-all shadow-xs cursor-pointer group"
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <Building2 className="h-3.5 w-3.5 text-[#635BDB] shrink-0" />
          <span className="truncate">{currentBranch?.name || "All Branches"}</span>
        </div>
        <ChevronDown
          className={cn(
            "h-3 w-3 text-slate-400 transition-transform duration-200 shrink-0 group-hover:text-[#635BDB]",
            isOpen && "rotate-180 text-[#635BDB]"
          )}
        />
      </button>

      {isOpen && (
        <div className="absolute left-0 top-full mt-1.5 w-full min-w-[210px] rounded-xl border border-slate-700 bg-slate-900 p-1.5 shadow-2xl z-50 animate-in fade-in slide-in-from-top-1 max-h-60 overflow-y-auto">
          <div className="px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-slate-400">
            Select Campus / Branch
          </div>
          <div className="pt-0.5 space-y-0.5">
            {availableBranches.map((b) => {
              const isSelected = b.id === selectedBranchId || (!selectedBranchId && b.id === "branch-all");
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => {
                    setSelectedBranch(b.id, b.name);
                    setIsOpen(false);
                    if (typeof window !== "undefined") {
                      localStorage.setItem("selected_branch_id", b.id);
                      localStorage.setItem("selected_branch_name", b.name);
                      window.dispatchEvent(
                        new CustomEvent("branch_switched", {
                          detail: { branchId: b.id, branchName: b.name }
                        })
                      );
                      window.dispatchEvent(new Event("branch_changed"));
                    }
                  }}
                  className={cn(
                    "w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer text-left",
                    isSelected
                      ? "bg-[#635BDB] text-white shadow-xs font-bold"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  )}
                >
                  <span className="truncate">{b.name}</span>
                  {isSelected && <Check className="h-3.5 w-3.5 text-white shrink-0 ml-1" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
