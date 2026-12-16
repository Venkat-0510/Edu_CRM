"use client";

import React, { useEffect, useRef, useState } from "react";
import { Search, Clock, ArrowRight, X, Sparkles } from "lucide-react";
import { useCRMStore } from "@/store/use-crm-store";
import { apiFetch } from "@/lib/api-client";
import { toast } from "sonner";

interface CommandPaletteProps {
  onNavigate: (viewId: string) => void;
  setSelectedBranchId?: (id: string) => void;
}

const SEARCHABLE_NAVIGATION = [
  { name: "Super Admin Dashboard", id: "dashboard", category: "Navigation" },
  { name: "WhatsApp Messaging Center", id: "whatsapp", category: "Navigation" },
  { name: "Branch Management", id: "branches", category: "Navigation" },
  { name: "User Management", id: "users", category: "Navigation" },
  { name: "Roles & Permissions", id: "roles", category: "Navigation" },
  { name: "Lead Management System", id: "leads", category: "Navigation" },
  { name: "Student Admissions Registry", id: "admissions", category: "Navigation" },
  { name: "Finance & Fee Collections", id: "finance", category: "Navigation" },
  { name: "Reports & Analytics Studio", id: "reports", category: "Navigation" },
  { name: "Workflow Automation Setup", id: "workflow", category: "Navigation" }
];

export function CommandPalette({ onNavigate, setSelectedBranchId }: CommandPaletteProps) {
  const {
    searchOpen,
    setSearchOpen,
    searchQuery,
    setSearchQuery,
    searchHistory,
    addToSearchHistory,
    clearSearchHistory
  } = useCRMStore();

  const inputRef = useRef<HTMLInputElement>(null);
  const [dbBranches, setDbBranches] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Focus input on open
  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [searchOpen]);

  // Keydown listener for toggle Ctrl+K / Cmd+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        const inlineInput = document.querySelector<HTMLInputElement>(
          'input[placeholder*="Search by Lead"], input[placeholder*="Search anything"]'
        );
        if (inlineInput) {
          e.preventDefault();
          inlineInput.focus();
          return;
        }
        e.preventDefault();
        setSearchOpen(!searchOpen);
      }
      if (e.key === "Escape") {
        setSearchOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [searchOpen, setSearchOpen]);

  // Debounced API Search for branches
  useEffect(() => {
    if (!searchQuery.trim()) {
      setDbBranches([]);
      return;
    }

    const delayDebounceFn = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await apiFetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/branches?limit=5&search=${encodeURIComponent(searchQuery)}`).catch(() => null);
        if (res && res.ok) {
          const data = await res.json().catch(() => null);
          if (data && data.success && data.data && data.data.items) {
            setDbBranches(data.data.items);
          } else {
            setDbBranches([]);
          }
        } else {
          setDbBranches([]);
        }
      } catch (err) {
        console.error("Global branch search failed:", err);
        setDbBranches([]);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery]);

  if (!searchOpen) return null;

  const filteredNav = SEARCHABLE_NAVIGATION.filter((item) =>
    item.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSelectNav = (id: string, name: string) => {
    addToSearchHistory(name);
    onNavigate(id);
    setSearchOpen(false);
    setSearchQuery("");
  };

  const handleSelectBranch = (branchId: string, branchName: string) => {
    addToSearchHistory(branchName);
    setSelectedBranchId?.(branchId);
    onNavigate("branches-details");
    setSearchOpen(false);
    setSearchQuery("");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh] bg-black/60 dark:bg-black/80 backdrop-blur-sm transition-opacity">
      <div className="relative w-full max-w-lg rounded-2xl border border-border bg-card shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Search header input */}
        <div className="flex items-center gap-3 border-b border-border px-4 py-3 bg-muted/40">
          <Search className="h-4.5 w-4.5 text-muted-foreground" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Type a command or search view/branch..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1 bg-transparent text-sm text-foreground placeholder-muted-foreground outline-none border-none focus:ring-0"
          />
          <button
            onClick={() => setSearchOpen(false)}
            className="rounded p-1 hover:bg-muted text-muted-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content body */}
        <div className="max-h-[350px] overflow-y-auto p-2 space-y-3.5 scrollbar-thin">
          {/* Filtered Search Results */}
          {searchQuery && (
            <div className="space-y-1">
              <div className="px-2 py-1 text-[9px] font-bold text-muted-foreground uppercase tracking-wider">
                Matching Suggestions
              </div>
              {filteredNav.length === 0 && dbBranches.length === 0 && !loading && (
                <div className="px-2 py-4 text-center text-xs text-muted-foreground flex flex-col items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-muted-foreground/60" />
                  <span>No matches found for "{searchQuery}"</span>
                </div>
              )}
              
              {filteredNav.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleSelectNav(item.id, item.name)}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-foreground hover:bg-primary/10 hover:text-primary transition-all"
                >
                  <span>{item.name}</span>
                  <ArrowRight className="h-3.5 w-3.5 opacity-60" />
                </button>
              ))}

              {/* Database Search Results Section */}
              {loading ? (
                <div className="px-3 py-2 text-xs text-slate-400 flex items-center gap-1.5 animate-pulse mt-2 border-t border-slate-50 pt-2">
                  <span>Searching database...</span>
                </div>
              ) : dbBranches.length > 0 ? (
                <div className="space-y-1 mt-2 border-t border-slate-50 pt-2">
                  <div className="px-2 py-1 text-[9px] font-bold text-blue-500 uppercase tracking-wider">
                    Branches (Database)
                  </div>
                  {dbBranches.map((branch) => (
                    <button
                      key={branch.id}
                      onClick={() => handleSelectBranch(branch.id, branch.branchName)}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-600 transition-all border border-transparent"
                    >
                      <div className="flex flex-col text-left">
                        <span className="font-bold">{branch.branchName}</span>
                        <span className="text-[10px] text-slate-400 font-semibold">{branch.branchCode} &bull; {branch.city}</span>
                      </div>
                      <ArrowRight className="h-3.5 w-3.5 opacity-60" />
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          )}

          {/* Search History (Only if query is empty) */}
          {!searchQuery && searchHistory.length > 0 && (
            <div className="space-y-1">
              <div className="flex items-center justify-between px-2 py-1">
                <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider">
                  Recent Searches
                </span>
                <button
                  onClick={clearSearchHistory}
                  className="text-[9px] font-semibold text-muted-foreground hover:text-destructive hover:underline"
                >
                  Clear history
                </button>
              </div>
              {searchHistory.map((query, index) => (
                <div
                  key={index}
                  onClick={() => setSearchQuery(query)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer transition-all"
                >
                  <Clock className="h-3.5 w-3.5 flex-shrink-0" />
                  <span className="truncate">{query}</span>
                </div>
              ))}
            </div>
          )}

          {/* Quick Navigation categories */}
          {!searchQuery && (
            <div className="space-y-1">
              <div className="px-2 py-1 text-[9px] font-bold text-muted-foreground uppercase tracking-wider">
                Quick Actions
              </div>
              {SEARCHABLE_NAVIGATION.slice(0, 5).map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleSelectNav(item.id, item.name)}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-foreground hover:bg-muted transition-colors"
                >
                  <span>Go to {item.name}</span>
                  <kbd className="pointer-events-none inline-flex items-center gap-0.5 rounded border border-border bg-muted px-1.5 font-mono text-[9px] text-muted-foreground">
                    ↵ Enter
                  </kbd>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Footer shortcuts */}
        <div className="flex items-center gap-4 border-t border-border px-4 py-2 bg-muted/20 text-[10px] text-muted-foreground font-medium">
          <span>
            <kbd className="rounded border border-border bg-muted px-1 mr-1">↵</kbd> to select
          </span>
          <span>
            <kbd className="rounded border border-border bg-muted px-1 mr-1">esc</kbd> to close
          </span>
        </div>
      </div>
    </div>
  );
}
