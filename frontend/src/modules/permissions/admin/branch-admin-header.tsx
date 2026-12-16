"use client";

import React, { useState, useRef, useMemo, useEffect } from "react";
import {
  Search,
  Plus,
  Calendar as CalendarIcon,
  MessageSquare,
  Bell,
  ChevronDown,
  LogOut,
  User,
  ShieldAlert,
  Menu,
  Sparkles,
  X
} from "lucide-react";
import { useCRMStore } from "@/store/use-crm-store";
import { hasModulePermission } from "@/lib/use-permissions";
import { toast } from "sonner";
import { NotificationBellDropdown } from "@/components/notifications/notification-bell-dropdown";

interface BranchAdminHeaderProps {
  currentView: string;
  onViewChange: (view: string) => void;
  onToggleSidebar: () => void;
  setSelectedUserId?: (id: string) => void;
}

export function BranchAdminHeader({
  currentView,
  onViewChange,
  onToggleSidebar,
  setSelectedUserId,
}: BranchAdminHeaderProps) {
  const user = useCRMStore((state) => state.user);
  const logout = useCRMStore((state) => state.logout);
  const setActivePanel = useCRMStore((state) => state.setActivePanel);
  const setSearchOpen = useCRMStore((state) => state.setSearchOpen);
  const notifications = useCRMStore((state) => state.notifications);

  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const mobileInputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Keyboard shortcut Ctrl+K / Cmd+K places cursor directly in search input
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        setIsDropdownOpen(true);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const SEARCH_MODULES = [
    { name: "Lead Management", id: "leads", permModule: "Leads", category: "Module", desc: "View all leads & inquiries" },
    { name: "Admissions", id: "admissions", permModule: "Admissions", category: "Module", desc: "Applications & enrollments" },
    { name: "Student Directory", id: "students", permModule: "Students", category: "Module", desc: "Enrolled students list" },
    { name: "Counseling", id: "counseling", permModule: "Counseling", category: "Module", desc: "Student counseling sessions" },
    { name: "Follow-ups", id: "followups", permModule: "Follow-ups", category: "Module", desc: "Scheduled follow-up calls" },
    { name: "Finance & Fee Collections", id: "finance", permModule: "Finance", category: "Module", desc: "Ledgers & fee collections" },
    { name: "Documents", id: "documents", permModule: "Documents", category: "Module", desc: "Student documents repository" },
    { name: "WhatsApp Center", id: "whatsapp", permModule: "WhatsApp", category: "Module", desc: "Official WhatsApp messaging" },
    { name: "Reports & Analytics", id: "reports", permModule: "Reports & Analytics", category: "Module", desc: "Conversion & admission reports" },
    { name: "Masters Management", id: "masters", permModule: "Masters", category: "Module", desc: "Courses, batches & fees" },
    { name: "User Management", id: "users", permModule: "User Management", category: "Module", desc: "Staff members & roles" },
    { name: "Help & Support", id: "help", permModule: "Help", category: "Module", desc: "Support & assistance" },
  ];

  const matchingModules = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase().trim();
    return SEARCH_MODULES.filter(
      (m) =>
        (!user || hasModulePermission(user, m.permModule)) &&
        (m.name.toLowerCase().includes(q) || m.id.toLowerCase().includes(q) || m.desc.toLowerCase().includes(q))
    ).slice(0, 3);
  }, [searchQuery, user]);

  const matchingLeads = useMemo(() => {
    if (!searchQuery.trim() || searchQuery.trim().length < 2) return [];
    if (user && !hasModulePermission(user, "Leads")) return [];
    if (typeof window === "undefined") return [];
    try {
      const leads: any[] = JSON.parse(localStorage.getItem("system_leads_list") || "[]");
      const q = searchQuery.toLowerCase().trim();
      return leads
        .filter((l) => {
          const name = (l.studentName || `${l.firstName || ""} ${l.lastName || ""}`).toLowerCase();
          const mob = (l.mobile || "").replace(/\D/g, "");
          const email = (l.email || "").toLowerCase();
          const leadId = (l.leadId || l.id || "").toLowerCase();
          const course = (l.interestedCourse || l.course || "").toLowerCase();
          return name.includes(q) || mob.includes(q) || email.includes(q) || leadId.includes(q) || course.includes(q);
        })
        .slice(0, 4);
    } catch {
      return [];
    }
  }, [searchQuery, user]);

  const matchingStudents = useMemo(() => {
    if (!searchQuery.trim() || searchQuery.trim().length < 2) return [];
    if (user && !hasModulePermission(user, "Students")) return [];
    if (typeof window === "undefined") return [];
    try {
      const students: any[] = JSON.parse(localStorage.getItem("system_students_list") || "[]");
      const q = searchQuery.toLowerCase().trim();
      return students
        .filter((s) => {
          const name = (s.studentName || s.name || "").toLowerCase();
          const mob = (s.mobile || "").replace(/\D/g, "");
          const rollNo = (s.rollNo || s.studentId || "").toLowerCase();
          const course = (s.course || "").toLowerCase();
          return name.includes(q) || mob.includes(q) || rollNo.includes(q) || course.includes(q);
        })
        .slice(0, 3);
    } catch {
      return [];
    }
  }, [searchQuery, user]);

  const viewTitle = currentView
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");

  const userName = user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.name || user.email : "Amit Verma";
  const userDesignation = user?.roleTemplate || user?.designation || user?.role || "Branch Admin";
  const avatarUrl = user?.profilePhoto || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80";

  const unreadCount = notifications.filter((n) => !n.read).length || 8;

  return (
    <header className="sticky top-0 z-40 flex flex-col w-full flex-shrink-0 border-b border-slate-200 bg-white shadow-sm">
      <div className="flex h-16 w-full items-center justify-between px-3 sm:px-6 gap-2">
      {/* Left side: Hamburger, Title, Breadcrumb */}
      <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
        <button
          onClick={onToggleSidebar}
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer flex-shrink-0"
          aria-label="Toggle Navigation"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex flex-col min-w-0">
          <h1 className="text-sm sm:text-lg font-bold text-slate-800 tracking-tight leading-tight truncate max-w-[130px] xs:max-w-[200px] sm:max-w-none">
            {viewTitle || "Dashboard"}
          </h1>
          <div className="hidden xs:flex items-center gap-1 text-[11px] font-medium text-slate-400">
            <span>Home</span>
            <span>&gt;</span>
            <span className="text-slate-600 font-semibold truncate">{viewTitle || "Dashboard"}</span>
          </div>
        </div>
      </div>

      {/* Center: Search Bar (Direct Input - Focuses and places cursor on click) */}
      <div className="hidden md:flex flex-1 max-w-md mx-3 lg:mx-8">
        <div
          ref={containerRef}
          onClick={() => inputRef.current?.focus()}
          className="relative w-full group cursor-text"
        >
          <input
            ref={inputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setIsDropdownOpen(true);
            }}
            onFocus={() => {
              if (searchQuery.trim()) {
                setIsDropdownOpen(true);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setIsDropdownOpen(false);
                inputRef.current?.blur();
              } else if (e.key === "Enter") {
                if (matchingModules.length > 0) {
                  onViewChange(matchingModules[0].id);
                  setIsDropdownOpen(false);
                  setSearchQuery("");
                } else if (matchingLeads.length > 0) {
                  onViewChange("leads");
                  setIsDropdownOpen(false);
                  setSearchQuery("");
                } else if (matchingStudents.length > 0) {
                  onViewChange("students");
                  setIsDropdownOpen(false);
                  setSearchQuery("");
                }
              }
            }}
            placeholder="Search by Lead, Student, Mobile, Email..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-10 pr-12 text-xs text-slate-800 placeholder-slate-400 transition-all group-hover:border-indigo-400 group-hover:bg-white focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
          />
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-hover:text-indigo-500 pointer-events-none" />

          {searchQuery ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSearchQuery("");
                inputRef.current?.focus();
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-colors cursor-pointer"
              title="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : (
            <kbd
              onClick={(e) => {
                e.stopPropagation();
                inputRef.current?.focus();
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-400 shadow-2xs select-none cursor-pointer"
            >
              ⌘K
            </kbd>
          )}

          {/* Inline Autocomplete Dropdown anchored directly beneath search bar */}
          {isDropdownOpen && searchQuery.trim().length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-2 z-50 rounded-2xl border border-slate-200 bg-white shadow-2xl p-2 max-h-[380px] overflow-y-auto animate-in fade-in slide-in-from-top-2 duration-150">
              {matchingModules.length === 0 && matchingLeads.length === 0 && matchingStudents.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-400">
                  No matching records found for "{searchQuery}"
                </div>
              ) : (
                <div className="space-y-2">
                  {matchingModules.length > 0 && (
                    <div>
                      <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Modules</p>
                      {matchingModules.map((m) => (
                        <div
                          key={m.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            onViewChange(m.id);
                            setIsDropdownOpen(false);
                            setSearchQuery("");
                          }}
                          className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-indigo-50 cursor-pointer transition-colors group/item"
                        >
                          <div>
                            <p className="text-xs font-bold text-slate-800 group-hover/item:text-indigo-600">{m.name}</p>
                            <p className="text-[10px] text-slate-400">{m.desc}</p>
                          </div>
                          <span className="text-[10px] font-semibold text-indigo-600 bg-indigo-50 group-hover/item:bg-indigo-100 px-2 py-0.5 rounded-md">Open</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {matchingLeads.length > 0 && (
                    <div>
                      <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Leads</p>
                      {matchingLeads.map((l) => (
                        <div
                          key={l.id || l.leadId}
                          onClick={(e) => {
                            e.stopPropagation();
                            onViewChange("leads");
                            setIsDropdownOpen(false);
                            setSearchQuery("");
                          }}
                          className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-slate-50 cursor-pointer transition-colors group/item"
                        >
                          <div className="min-w-0 pr-2">
                            <p className="text-xs font-bold text-slate-800 truncate group-hover/item:text-blue-600">{l.studentName || "Student"}</p>
                            <p className="text-[10px] text-slate-400 font-mono truncate">{l.leadId || l.id} • {l.mobile} • {l.interestedCourse || l.course || "Inquiry"}</p>
                          </div>
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 shrink-0">{l.status || "Lead"}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {matchingStudents.length > 0 && (
                    <div>
                      <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Students</p>
                      {matchingStudents.map((s) => (
                        <div
                          key={s.id || s.studentId}
                          onClick={(e) => {
                            e.stopPropagation();
                            onViewChange("students");
                            setIsDropdownOpen(false);
                            setSearchQuery("");
                          }}
                          className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-slate-50 cursor-pointer transition-colors group/item"
                        >
                          <div className="min-w-0 pr-2">
                            <p className="text-xs font-bold text-slate-800 truncate group-hover/item:text-blue-600">{s.studentName || s.name || "Student"}</p>
                            <p className="text-[10px] text-slate-400 font-mono truncate">{s.studentId || s.rollNo} • {s.mobile} • {s.course}</p>
                          </div>
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 shrink-0">Enrolled</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right side: Actions & Profile */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 flex-shrink-0">
        {/* Mobile Search Button */}
        <button
          onClick={() => {
            setIsMobileSearchOpen(!isMobileSearchOpen);
            setTimeout(() => mobileInputRef.current?.focus(), 50);
          }}
          className="md:hidden rounded-lg p-2 text-slate-500 hover:bg-slate-100 transition-colors cursor-pointer"
          title="Search"
        >
          <Search className="h-4.5 w-4.5" />
        </button>

        {/* Notifications Bell */}
        <NotificationBellDropdown onNavigate={onViewChange} />

        <div className="h-6 w-px bg-slate-200 mx-0.5 sm:mx-1" />

        {/* User Profile Menu */}
        <div className="relative">
          <button
            onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
            className="flex items-center gap-3 rounded-xl p-1.5 hover:bg-slate-100 transition-colors"
          >
            <img
              src={avatarUrl}
              alt={userName}
              className="h-9 w-9 rounded-full object-cover ring-2 ring-indigo-500/20"
            />
            <div className="hidden sm:flex flex-col text-left">
              <span className="text-xs font-bold text-slate-800 leading-tight">
                {userName}
              </span>
              <span className="text-[10px] font-medium text-slate-500">
                {userDesignation}
              </span>
            </div>
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
          </button>

          {/* Profile Dropdown */}
          {profileDropdownOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-slate-200 bg-white p-2 text-slate-700 shadow-xl z-50 animate-in fade-in slide-in-from-top-2 duration-150">
              <div className="px-3 py-2 border-b border-slate-100 mb-1">
                <p className="text-xs font-bold text-slate-900">{userName}</p>
                <p className="text-[11px] text-slate-500 truncate">{user?.email || "admin@vtech.com"}</p>
                <span className="inline-block mt-1.5 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 border border-indigo-100">
                  {userDesignation}
                </span>
              </div>

              <button
                onClick={() => {
                  setProfileDropdownOpen(false);
                  const loggedInUser = useCRMStore.getState().user;
                  const targetId = loggedInUser?.id || loggedInUser?.email || "usr-1";
                  if (typeof setSelectedUserId === "function") {
                    setSelectedUserId(targetId);
                  }
                  onViewChange("users-details");
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                <User className="h-4 w-4 text-slate-500" />
                <span>Profile Settings</span>
              </button>

              <div className="my-1 border-t border-slate-100" />

              <button
                onClick={() => {
                  setProfileDropdownOpen(false);
                  logout();
                  toast.success("Logged out successfully");
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
              >
                <LogOut className="h-4 w-4 text-rose-500" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
      </div>

      {/* Mobile search input row (appears when mobile search button is tapped) */}
      {isMobileSearchOpen && (
        <div className="md:hidden w-full px-3 pb-3 pt-1 border-t border-slate-100 bg-white">
          <div className="relative w-full">
            <input
              ref={mobileInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setIsDropdownOpen(true);
              }}
              onFocus={() => {
                if (searchQuery.trim()) setIsDropdownOpen(true);
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setIsDropdownOpen(false);
                  setIsMobileSearchOpen(false);
                } else if (e.key === "Enter") {
                  if (matchingModules.length > 0) {
                    onViewChange(matchingModules[0].id);
                    setIsDropdownOpen(false);
                    setIsMobileSearchOpen(false);
                    setSearchQuery("");
                  } else if (matchingLeads.length > 0) {
                    onViewChange("leads");
                    setIsDropdownOpen(false);
                    setIsMobileSearchOpen(false);
                    setSearchQuery("");
                  } else if (matchingStudents.length > 0) {
                    onViewChange("students");
                    setIsDropdownOpen(false);
                    setIsMobileSearchOpen(false);
                    setSearchQuery("");
                  }
                }
              }}
              placeholder="Search by Lead, Student, Mobile, Email..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-8 text-xs text-slate-800 placeholder-slate-400 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            />
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
