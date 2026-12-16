"use client";

import React, { useState, useRef, useEffect } from "react";
import { useTheme } from "next-themes";
import { useCRMStore } from "@/store/use-crm-store";
import {
  Bell,
  Search,
  ChevronDown,
  Building2,
  LogOut,
  User,
  Settings,
  Sliders,
  Menu
} from "lucide-react";
import { NotificationBellDropdown } from "@/components/notifications/notification-bell-dropdown";
import { cn } from "@/lib/utils";

interface HeaderProps {
  onNavigate?: (view: string) => void;
}

export function Header({ onNavigate }: HeaderProps = {}) {
  const {
    organizations,
    selectedOrganizationId,
    selectedBranchId,
    setSelectedBranch,
    sidebarCollapsed,
    toggleSidebar,
    setSearchOpen,
    activePanel,
    logout,
    user
  } = useCRMStore();

  const [branchOpen, setBranchOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchVal, setSearchVal] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const branchDropdownRef = useRef<HTMLDivElement>(null);
  const profileDropdownRef = useRef<HTMLDivElement>(null);

  const [availableBranches, setAvailableBranches] = useState<Array<{ id: string; name: string }>>([
    { id: "branch-all", name: "All Branches" }
  ]);

  // Load and synchronize branches from store, database API, and local storage
  useEffect(() => {
    const loadBranches = () => {
      const list: Array<{ id: string; name: string }> = [{ id: "branch-all", name: "All Branches" }];
      const seen = new Set<string>(["branch-all"]);

      // 1. From Zustand store organizations
      const storeBranches = organizations[0]?.branches || [];
      storeBranches.forEach((b) => {
        if (b.id && !seen.has(b.id)) {
          seen.add(b.id);
          list.push({ id: b.id, name: b.name });
        }
      });

      // 2. From localStorage system_branches_list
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

  // Handle outside click to close dropdowns
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (branchDropdownRef.current && !branchDropdownRef.current.contains(e.target as Node)) {
        setBranchOpen(false);
      }
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const getInitials = () => {
    if (!user) return "SA";
    const first = user.firstName?.charAt(0) || "";
    const last = user.lastName?.charAt(0) || "";
    return (first + last).toUpperCase() || "US";
  };

  const currentBranch =
    availableBranches.find((b) => b.id === selectedBranchId) ||
    availableBranches.find((b) => b.name === selectedBranchId) ||
    availableBranches[0] ||
    { id: "branch-all", name: "All Branches" };

  const isSuperAdmin = activePanel === "SUPER_ADMIN" || user?.designation?.toLowerCase().includes("super admin") || user?.role === "SUPER_ADMIN";

  return (
    <header className="sticky top-0 z-40 flex h-16 w-full flex-shrink-0 items-center justify-between border-b border-slate-200 bg-white px-3 sm:px-6 shadow-sm gap-2">
      {/* Left Section: Hamburger & Title Info */}
      <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
        <button
          onClick={toggleSidebar}
          className="rounded-lg p-1.5 hover:bg-slate-100 text-slate-600 transition-colors flex-shrink-0 cursor-pointer"
          aria-label="Toggle Sidebar"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex flex-col min-w-0">
          <h1 className="text-sm sm:text-[18px] font-bold text-slate-800 tracking-tight leading-tight truncate">
            {isSuperAdmin ? "Super Admin Dashboard" : "Branch Admin Console"}
          </h1>
          <span className="text-[10px] sm:text-[11px] text-slate-500 font-medium truncate hidden xs:block">
            {isSuperAdmin ? "Overview of organization & all branches" : `Branch: ${user?.branchName || user?.branch || currentBranch?.name || "VVFGC"}`}
          </span>
        </div>
      </div>

      {/* Middle & Right Section: Controllers, Search, Notif & Profile */}
      <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
        {/* Branch Dropdown Selector (Only visible for Super Admin) */}
        {isSuperAdmin ? (
          <div className="relative z-50" ref={branchDropdownRef}>
            <button
              type="button"
              onClick={() => {
                setBranchOpen(!branchOpen);
                setProfileOpen(false);
              }}
              className="flex items-center gap-1.5 sm:gap-2 rounded-lg border border-slate-200 bg-white px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-all shadow-sm max-w-[150px] sm:max-w-[240px]"
            >
              <Building2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-indigo-600 flex-shrink-0" />
              <span className="truncate">{currentBranch?.name || "All Branches"}</span>
              <ChevronDown className={cn("h-3.5 w-3.5 text-slate-400 ml-0.5 flex-shrink-0 transition-transform duration-200", branchOpen && "rotate-180 text-indigo-600")} />
            </button>

            {branchOpen && (
              <div className="absolute left-0 top-full mt-1.5 w-60 rounded-xl border border-slate-200 bg-white p-1.5 shadow-2xl z-[100] animate-in fade-in slide-in-from-top-1 max-h-72 overflow-y-auto ring-1 ring-black/5">
                <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Select Branch
                </div>
                <div className="pt-1 space-y-0.5">
                  {availableBranches.map((b) => {
                    const isSelected = b.id === selectedBranchId || (!selectedBranchId && b.id === "branch-all");
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => {
                          setSelectedBranch(b.id, b.name);
                          setBranchOpen(false);
                          if (typeof window !== "undefined") {
                            window.dispatchEvent(new CustomEvent("branch_filter_changed", { detail: b }));
                          }
                        }}
                        className={cn(
                          "flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer text-left",
                          isSelected
                            ? "bg-indigo-50 text-indigo-700 font-semibold"
                            : "text-slate-700 hover:bg-slate-100"
                        )}
                      >
                        <span className="truncate flex-1 pr-2">{b.name}</span>
                        {isSelected && (
                          <div className="h-2 w-2 rounded-full bg-indigo-600 flex-shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="hidden sm:flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700">
            <Building2 className="h-3.5 w-3.5 text-indigo-600" />
            <span>{user?.branchName || user?.branch || currentBranch?.name || "VVFGC"}</span>
          </div>
        )}

        {/* Global Search Input (Desktop) & Search Icon Button (Mobile) */}
        <div
          onClick={() => inputRef.current?.focus()}
          className="hidden md:block relative w-48 lg:w-64 cursor-text"
        >
          <input
            ref={inputRef}
            type="text"
            value={searchVal}
            onChange={(e) => setSearchVal(e.target.value)}
            placeholder="Search anything..."
            className="w-full rounded-lg border border-slate-200 bg-[#f3f4f9] pl-4 pr-10 py-1.5 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:border-indigo-400 focus:bg-white hover:bg-[#ebecf3] transition-all"
          />
          <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
        </div>

        <button
          onClick={() => inputRef.current?.focus()}
          className="md:hidden rounded-full p-2 hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer"
          title="Search"
        >
          <Search className="h-4.5 w-4.5" />
        </button>

        {/* Notification Bell with Dropdown */}
        <NotificationBellDropdown onNavigate={onNavigate} />

        {/* User profile details */}
        <div className="relative z-50" ref={profileDropdownRef}>
          <button
            type="button"
            onClick={() => {
              setProfileOpen(!profileOpen);
              setBranchOpen(false);
            }}
            className="flex items-center gap-3 hover:bg-slate-50 p-1.5 rounded-xl transition-all focus:outline-none cursor-pointer"
          >
            {/* Avatar Image Mock */}
            <div className="h-9 w-9 rounded-full bg-slate-300 overflow-hidden shadow-inner flex items-center justify-center font-bold text-slate-600">
              {getInitials()}
            </div>
            <div className="hidden sm:flex flex-col text-left">
              <span className="text-xs font-bold text-slate-800 leading-tight">
                {user ? `${user.firstName} ${user.lastName}` : "Super Admin"}
              </span>
              <span className="text-[10px] text-slate-400 font-medium">
                {user?.roleTemplate || user?.designation || user?.role || "Super Admin"}
              </span>
            </div>
          </button>
          {profileOpen && (
            <div className="absolute right-0 top-full mt-1.5 w-48 rounded-xl border border-slate-200 bg-white p-1 shadow-2xl animate-in fade-in slide-in-from-top-1 z-[100] ring-1 ring-black/5">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  if (typeof onNavigate === "function") {
                    onNavigate("users-details");
                  }
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-slate-700 hover:bg-slate-100 font-medium transition-colors cursor-pointer"
              >
                <User className="h-3.5 w-3.5 text-slate-400" />
                <span>Profile</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  if (typeof onNavigate === "function") {
                    onNavigate("branch-settings");
                  }
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-slate-700 hover:bg-slate-100 font-medium transition-colors cursor-pointer"
              >
                <Settings className="h-3.5 w-3.5 text-slate-400" />
                <span>Settings</span>
              </button>
              <div className="border-t border-slate-150 my-1" />
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  logout();
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-rose-500 hover:bg-rose-500/10 font-bold transition-colors cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Logout</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
