"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  Menu,
  Building2,
  LayoutDashboard,
  Target,
  PhoneCall,
  UserCheck,
  GraduationCap,
  BookOpen,
  CreditCard,
  FileText,
  CheckSquare,
  BarChart3,
  MessageSquare,
  Megaphone,
  LayoutTemplate,
  Calendar,
  UserCog,
  ShieldAlert,
  Database,
  Blocks,
  Bell,
  History,
  Settings as SettingsIcon,
  ChevronRight,
  Search,
  X,
  Phone,
  Mail,
  User,
  ArrowRight,
} from "lucide-react";
import { useCRMStore } from "@/store/use-crm-store";
import { ALL_PERMITTED_MENUS, getCategoryForView } from "@/components/layout/sidebar";
import { cn } from "@/lib/utils";

export interface TopbarProps {
  currentView?: string;
  onViewChange?: (view: string) => void;
  actions?: React.ReactNode;
  title?: string;
  subtitle?: string;
  className?: string;
}

const VIEW_METADATA: Record<
  string,
  { name: string; group: string; icon: React.ComponentType<{ className?: string }> }
> = {
  // Overview
  dashboard: { name: "Dashboard", group: "Overview", icon: LayoutDashboard },
  overview: { name: "Dashboard", group: "Overview", icon: LayoutDashboard },

  // Admissions
  leads: { name: "Leads", group: "Admissions", icon: Target },
  "leads-new": { name: "Create New Lead", group: "Admissions", icon: Target },
  "leads-import": { name: "Import Leads", group: "Admissions", icon: Target },
  followups: { name: "Follow-ups", group: "Admissions", icon: PhoneCall },
  counseling: { name: "Counseling", group: "Admissions", icon: UserCheck },
  admissions: { name: "Admissions", group: "Admissions", icon: GraduationCap },
  students: { name: "Students", group: "Admissions", icon: BookOpen },

  // Operations
  finance: { name: "Finance & Accounts", group: "Operations", icon: CreditCard },
  documents: { name: "Documents", group: "Operations", icon: FileText },
  "tasks-calendar": { name: "Tasks & Calendar", group: "Operations", icon: CheckSquare },
  calendar: { name: "Tasks & Calendar", group: "Operations", icon: CheckSquare },
  reports: { name: "Reports & Analytics", group: "Operations", icon: BarChart3 },

  // Communication
  whatsapp: { name: "WhatsApp Center", group: "Communication", icon: MessageSquare },
  "whatsapp-broadcast": { name: "WhatsApp Broadcast", group: "Communication", icon: Megaphone },
  "whatsapp-templates": { name: "Message Templates", group: "Communication", icon: LayoutTemplate },
  meetings: { name: "Meetings", group: "Communication", icon: Calendar },

  // Administration
  users: { name: "Users & Staff", group: "Administration", icon: UserCog },
  profile: { name: "User Profile", group: "Account", icon: UserCog },
  "user-profile": { name: "User Profile", group: "Account", icon: UserCog },
  "my-profile": { name: "User Profile", group: "Account", icon: UserCog },
  "admin-profile": { name: "User Profile", group: "Account", icon: UserCog },
  "user-form": { name: "User Form", group: "Administration", icon: UserCog },
  "users-details": { name: "User Profile", group: "Administration", icon: UserCog },
  "user-activity-logs": { name: "User Activity Logs", group: "Administration", icon: History },
  roles: { name: "Roles & Permissions", group: "Administration", icon: ShieldAlert },
  masters: { name: "Academic Masters", group: "Administration", icon: Database },
  branches: { name: "Branch Management", group: "Administration", icon: Building2 },
  "branches-new": { name: "Add Branch", group: "Administration", icon: Building2 },
  "branches-details": { name: "Branch Details", group: "Administration", icon: Building2 },
  "branches-activity": { name: "Activity Logs", group: "Notifications", icon: History },
  integrations: { name: "Integrations", group: "Administration", icon: Blocks },

  // Notifications
  notifications: { name: "Notifications Center", group: "Notifications", icon: Bell },
  "notifications-center": { name: "Notifications Center", group: "Notifications", icon: Bell },

  // Settings
  settings: { name: "Settings", group: "Settings", icon: SettingsIcon },
  "organization-settings": { name: "Organization Settings", group: "Settings", icon: SettingsIcon },
  "general-settings": { name: "General Settings", group: "Settings", icon: SettingsIcon },
  "branch-settings": { name: "Branch Settings", group: "Settings", icon: Building2 },
};

interface SearchLeadItem {
  id: string;
  leadId?: string;
  studentName?: string;
  name?: string;
  mobile?: string;
  email?: string;
  course?: string;
  interestedCourse?: string;
  status?: string;
  branch?: string;
  branchName?: string;
}

interface SearchStudentItem {
  id: string;
  studentId?: string;
  rollNo?: string;
  admissionNo?: string;
  name?: string;
  studentName?: string;
  mobile?: string;
  email?: string;
  course?: string;
  branch?: string;
  status?: string;
}

export function Topbar({
  currentView = "dashboard",
  onViewChange,
  actions,
  title: customTitle,
  subtitle: customSubtitle,
  className,
}: TopbarProps) {
  const {
    user,
    activePanel,
    selectedBranchId,
    organizations,
    setMobileSidebarOpen,
    token,
  } = useCRMStore();

  const isSuperAdmin =
    activePanel === "SUPER_ADMIN" ||
    user?.role === "SUPER_ADMIN" ||
    user?.designation?.toLowerCase().includes("super admin");

  // Universal Search States
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState<number>(-1);
  const [leadsData, setLeadsData] = useState<SearchLeadItem[]>([]);
  const [studentsData, setStudentsData] = useState<SearchStudentItem[]>([]);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  // Sync leads and students data for universal search
  useEffect(() => {
    const loadCachedData = () => {
      if (typeof window === "undefined") return;
      try {
        const storedLeads = JSON.parse(localStorage.getItem("system_leads_list") || "[]");
        if (Array.isArray(storedLeads)) {
          setLeadsData(storedLeads);
        }
      } catch {}

      try {
        const storedStudents = JSON.parse(localStorage.getItem("system_students_list") || "[]");
        if (Array.isArray(storedStudents)) {
          setStudentsData(storedStudents);
        }
      } catch {}
    };

    loadCachedData();

    // Fetch from backend API if available
    const fetchRemoteData = async () => {
      try {
        const authToken = token || (typeof window !== "undefined" ? localStorage.getItem("token") : null);
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        };

        // Fetch leads
        const leadsRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/leads?limit=500`, { headers }).catch(() => null);
        if (leadsRes && leadsRes.ok) {
          const json = await leadsRes.json().catch(() => null);
          const list = json?.data?.leads || json?.data || [];
          if (Array.isArray(list) && list.length > 0) {
            setLeadsData(list);
            try {
              localStorage.setItem("system_leads_list", JSON.stringify(list));
            } catch {}
          }
        }

        // Fetch students
        const studentsRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/students?limit=500`, { headers }).catch(() => null);
        if (studentsRes && studentsRes.ok) {
          const json = await studentsRes.json().catch(() => null);
          const list = json?.data?.students || json?.data || [];
          if (Array.isArray(list) && list.length > 0) {
            setStudentsData(list);
            try {
              localStorage.setItem("system_students_list", JSON.stringify(list));
            } catch {}
          }
        }
      } catch {}
    };

    fetchRemoteData();

    // Real-time synchronization listeners
    window.addEventListener("leads_updated", loadCachedData);
    window.addEventListener("students_updated", loadCachedData);
    window.addEventListener("storage", loadCachedData);

    return () => {
      window.removeEventListener("leads_updated", loadCachedData);
      window.removeEventListener("students_updated", loadCachedData);
      window.removeEventListener("storage", loadCachedData);
    };
  }, [token]);

  // Global Keyboard Shortcut: ⌘K or Ctrl+K to open universal search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
        setIsSearchOpen(true);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setIsSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Filter matching leads
  const matchingLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const cleanDigits = q.replace(/\D/g, "");

    return leadsData
      .filter((l) => {
        const name = (l.studentName || l.name || "").toLowerCase();
        const email = (l.email || "").toLowerCase();
        const mob = (l.mobile || "").replace(/\D/g, "");
        const id = (l.leadId || l.id || "").toLowerCase();
        const course = (l.interestedCourse || l.course || "").toLowerCase();
        const status = (l.status || "").toLowerCase();

        return (
          name.includes(q) ||
          email.includes(q) ||
          id.includes(q) ||
          course.includes(q) ||
          status.includes(q) ||
          (cleanDigits.length >= 2 && mob.includes(cleanDigits))
        );
      })
      .slice(0, 6);
  }, [searchQuery, leadsData]);

  // Filter matching students
  const matchingStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const cleanDigits = q.replace(/\D/g, "");

    return studentsData
      .filter((s) => {
        const name = (s.name || s.studentName || "").toLowerCase();
        const email = (s.email || "").toLowerCase();
        const mob = (s.mobile || "").replace(/\D/g, "");
        const roll = (s.rollNo || s.studentId || s.admissionNo || s.id || "").toLowerCase();
        const course = (s.course || "").toLowerCase();
        const status = (s.status || "").toLowerCase();

        return (
          name.includes(q) ||
          email.includes(q) ||
          roll.includes(q) ||
          course.includes(q) ||
          status.includes(q) ||
          (cleanDigits.length >= 2 && mob.includes(cleanDigits))
        );
      })
      .slice(0, 6);
  }, [searchQuery, studentsData]);

  const totalResults = matchingLeads.length + matchingStudents.length;

  // Flattened items for keyboard arrow key navigation
  const visibleItems = useMemo(() => {
    const items: Array<{ type: "lead" | "student"; data: any }> = [];
    matchingLeads.forEach((l) => items.push({ type: "lead", data: l }));
    matchingStudents.forEach((s) => items.push({ type: "student", data: s }));
    return items;
  }, [matchingLeads, matchingStudents]);

  const handleSelectLead = (lead: SearchLeadItem) => {
    setIsSearchOpen(false);
    setSearchQuery("");
    if (typeof window !== "undefined") {
      sessionStorage.setItem("crm_active_lead_search", lead.studentName || lead.mobile || lead.leadId || "");
      window.dispatchEvent(new CustomEvent("crm_lead_search_selected", { detail: lead }));
    }
    if (onViewChange) {
      onViewChange("leads");
    }
  };

  const handleSelectStudent = (student: SearchStudentItem) => {
    setIsSearchOpen(false);
    setSearchQuery("");
    if (typeof window !== "undefined") {
      sessionStorage.setItem("crm_active_student_search", student.name || student.studentName || student.mobile || "");
      window.dispatchEvent(new CustomEvent("crm_student_search_selected", { detail: student }));
    }
    if (onViewChange) {
      onViewChange("students");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < visibleItems.length - 1 ? prev + 1 : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : visibleItems.length - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (selectedIndex >= 0 && selectedIndex < visibleItems.length) {
        const selected = visibleItems[selectedIndex];
        if (selected.type === "lead") handleSelectLead(selected.data);
        else handleSelectStudent(selected.data);
      } else if (visibleItems.length > 0) {
        const first = visibleItems[0];
        if (first.type === "lead") handleSelectLead(first.data);
        else handleSelectStudent(first.data);
      }
    } else if (e.key === "Escape") {
      setIsSearchOpen(false);
    }
  };

  // Determine metadata for the current view
  const meta = useMemo(() => {
    if (VIEW_METADATA[currentView]) {
      return VIEW_METADATA[currentView];
    }

    const matchedMenu = ALL_PERMITTED_MENUS.find(
      (m) => m.id === currentView || (currentView && currentView.startsWith(m.id))
    );
    if (matchedMenu) {
      return {
        name: matchedMenu.name,
        group: matchedMenu.group,
        icon: matchedMenu.icon,
      };
    }

    const category = getCategoryForView(currentView);
    const formattedTitle = currentView
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");

    return {
      name: formattedTitle || "Dashboard",
      group: category.charAt(0).toUpperCase() + category.slice(1),
      icon: LayoutDashboard,
    };
  }, [currentView]);

  // Determine active branch display name
  const currentBranchName = useMemo(() => {
    if (isSuperAdmin) {
      if (!selectedBranchId || selectedBranchId === "branch-all" || selectedBranchId === "All Branches") {
        return "All Branches";
      }
      const branch = organizations[0]?.branches?.find((b) => b.id === selectedBranchId);
      if (branch) return branch.name;
      try {
        const stored = localStorage.getItem("system_branches_list");
        if (stored) {
          const list = JSON.parse(stored);
          const found = list.find((b: any) => b.id === selectedBranchId || b.code === selectedBranchId);
          if (found) return found.name;
        }
      } catch {}
      return selectedBranchId;
    }
    return user?.branchName || user?.branch || "V-TECH Main Campus";
  }, [isSuperAdmin, selectedBranchId, organizations, user]);

  const Icon = meta.icon;
  const pageTitle = customTitle || meta.name;
  const groupName = customSubtitle || meta.group;

  return (
    <header
      className={cn(
        "sticky top-0 z-20 flex h-14 w-full flex-shrink-0 items-center justify-between border-b border-slate-200/80 bg-white/95 px-3 sm:px-6 shadow-2xs backdrop-blur-md gap-2 sm:gap-4 transition-all",
        className
      )}
    >
      {/* Left Section: Mobile Menu + View Title & Breadcrumbs */}
      <div className="flex items-center gap-2.5 sm:gap-4 min-w-0 flex-shrink-0">
        {/* Mobile Sidebar Hamburger Toggle */}
        <button
          onClick={() => setMobileSidebarOpen(true)}
          className="lg:hidden rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors flex-shrink-0 cursor-pointer"
          aria-label="Open Navigation Menu"
          title="Open Menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        {/* View Icon Box */}
        <div className="hidden xs:flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 border border-indigo-100/60 shadow-2xs flex-shrink-0">
          <Icon className="h-4 w-4" />
        </div>

        {/* Title & Hierarchy Breadcrumbs */}
        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <h1 className="text-xs sm:text-sm font-bold text-slate-900 tracking-tight leading-tight truncate">
              {pageTitle}
            </h1>
          </div>
          <div className="flex items-center gap-1 text-[10px] sm:text-[11px] font-medium text-slate-400 leading-none truncate">
            <span>Home</span>
            <ChevronRight className="h-2.5 w-2.5 text-slate-300 flex-shrink-0" />
            <span>{groupName}</span>
            <ChevronRight className="h-2.5 w-2.5 text-slate-300 flex-shrink-0" />
            <span className="text-slate-600 font-semibold truncate">{pageTitle}</span>
          </div>
        </div>
      </div>

      {/* Middle Section: Universal Search Bar for All Students & Leads */}
      <div
        ref={searchContainerRef}
        className="hidden sm:block flex-1 max-w-xs sm:max-w-sm md:max-w-md lg:max-w-lg mx-2 sm:mx-4 relative"
      >
        <div className="relative group w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-focus-within:text-indigo-600 transition-colors pointer-events-none" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setIsSearchOpen(true);
              setSelectedIndex(-1);
            }}
            onFocus={() => setIsSearchOpen(true)}
            onKeyDown={handleKeyDown}
            placeholder="Search leads & students (name, mobile, ID, course)..."
            className="w-full h-9 rounded-xl border border-slate-200 bg-slate-50/80 pl-9 pr-14 text-xs font-medium text-slate-800 placeholder-slate-400 transition-all hover:bg-slate-100/70 hover:border-slate-300 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
          />

          {/* Right Action: Clear Button or ⌘K Shortcut Badge */}
          <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
            {searchQuery ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  searchInputRef.current?.focus();
                }}
                className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition-colors cursor-pointer"
                title="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <kbd className="hidden sm:inline-flex items-center gap-0.5 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-400 shadow-2xs">
                <span>⌘</span>K
              </kbd>
            )}
          </div>
        </div>

        {/* Universal Search Results Dropdown */}
        {isSearchOpen && searchQuery.trim().length > 0 && (
          <div className="absolute top-full left-0 right-0 mt-2 z-50 rounded-2xl border border-slate-200 bg-white shadow-2xl p-2.5 max-h-[420px] overflow-hidden flex flex-col ring-1 ring-black/5 animate-in fade-in slide-in-from-top-1 duration-150">
            {/* Results List */}
            <div className="overflow-y-auto space-y-2 flex-1 pr-1 py-1">
              {totalResults === 0 ? (
                <div className="py-8 text-center space-y-1.5">
                  <div className="h-10 w-10 mx-auto rounded-full bg-slate-100 text-slate-400 flex items-center justify-center">
                    <Search className="h-5 w-5" />
                  </div>
                  <p className="text-xs font-semibold text-slate-700">No records found</p>
                  <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
                    No leads or students match &quot;{searchQuery}&quot;. Search by student name, phone number, lead ID, or course.
                  </p>
                </div>
              ) : (
                <>
                  {/* Leads Section */}
                  {matchingLeads.length > 0 && (
                    <div className="space-y-1">
                      <div className="px-2 pt-1 pb-0.5 flex items-center justify-between">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-600 flex items-center gap-1.5">
                          <Target className="h-3 w-3" /> Leads
                        </span>
                        <span className="text-[10px] text-slate-400 font-semibold">
                          {matchingLeads.length} found
                        </span>
                      </div>

                      {matchingLeads.map((lead) => {
                        const globalIndex = visibleItems.findIndex(
                          (item) => item.type === "lead" && item.data.id === lead.id
                        );
                        const isSelected = selectedIndex === globalIndex;

                        return (
                          <div
                            key={lead.id || lead.leadId}
                            onClick={() => handleSelectLead(lead)}
                            className={cn(
                              "flex items-center justify-between p-2 rounded-xl transition-all cursor-pointer group",
                              isSelected
                                ? "bg-indigo-50 border border-indigo-200"
                                : "hover:bg-slate-50 border border-transparent"
                            )}
                          >
                            <div className="flex items-center gap-2.5 min-w-0 pr-2">
                              <div className="h-8 w-8 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xs flex-shrink-0 group-hover:scale-105 transition-transform">
                                <Target className="h-4 w-4" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-slate-800 truncate group-hover:text-indigo-600 transition-colors">
                                  {lead.studentName || lead.name || "Lead Candidate"}
                                </p>
                                <p className="text-[10px] text-slate-400 font-mono truncate flex items-center gap-1.5">
                                  <span>{lead.leadId || lead.id}</span>
                                  {lead.mobile && (
                                    <>
                                      <span>•</span>
                                      <span>{lead.mobile}</span>
                                    </>
                                  )}
                                  {(lead.interestedCourse || lead.course) && (
                                    <>
                                      <span>•</span>
                                      <span className="text-slate-600 font-sans font-medium">
                                        {lead.interestedCourse || lead.course}
                                      </span>
                                    </>
                                  )}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 flex-shrink-0">
                              {lead.status && (
                                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                                  {lead.status}
                                </span>
                              )}
                              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-600 border border-indigo-100 uppercase tracking-wider">
                                Lead
                              </span>
                              <ArrowRight className="h-3.5 w-3.5 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Students Section */}
                  {matchingStudents.length > 0 && (
                    <div className="space-y-1 pt-1">
                      <div className="px-2 pt-1 pb-0.5 flex items-center justify-between">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-600 flex items-center gap-1.5">
                          <GraduationCap className="h-3 w-3" /> Students
                        </span>
                        <span className="text-[10px] text-slate-400 font-semibold">
                          {matchingStudents.length} found
                        </span>
                      </div>

                      {matchingStudents.map((student) => {
                        const globalIndex = visibleItems.findIndex(
                          (item) => item.type === "student" && item.data.id === student.id
                        );
                        const isSelected = selectedIndex === globalIndex;

                        return (
                          <div
                            key={student.id || student.studentId}
                            onClick={() => handleSelectStudent(student)}
                            className={cn(
                              "flex items-center justify-between p-2 rounded-xl transition-all cursor-pointer group",
                              isSelected
                                ? "bg-emerald-50 border border-emerald-200"
                                : "hover:bg-slate-50 border border-transparent"
                            )}
                          >
                            <div className="flex items-center gap-2.5 min-w-0 pr-2">
                              <div className="h-8 w-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-xs flex-shrink-0 group-hover:scale-105 transition-transform">
                                <GraduationCap className="h-4 w-4" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-slate-800 truncate group-hover:text-emerald-600 transition-colors">
                                  {student.name || student.studentName || "Enrolled Student"}
                                </p>
                                <p className="text-[10px] text-slate-400 font-mono truncate flex items-center gap-1.5">
                                  <span>{student.studentId || student.rollNo || student.admissionNo || student.id}</span>
                                  {student.mobile && (
                                    <>
                                      <span>•</span>
                                      <span>{student.mobile}</span>
                                    </>
                                  )}
                                  {student.course && (
                                    <>
                                      <span>•</span>
                                      <span className="text-slate-600 font-sans font-medium">
                                        {student.course}
                                      </span>
                                    </>
                                  )}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 flex-shrink-0">
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                {student.status || "Enrolled"}
                              </span>
                              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 uppercase tracking-wider">
                                Student
                              </span>
                              <ArrowRight className="h-3.5 w-3.5 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Dropdown Footer */}
            <div className="pt-2 mt-1 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400 px-2 flex-shrink-0">
              <span className="flex items-center gap-2">
                <span><kbd className="px-1 py-0.5 rounded bg-slate-100 font-mono text-[9px]">↑↓</kbd> navigate</span>
                <span><kbd className="px-1 py-0.5 rounded bg-slate-100 font-mono text-[9px]">↵</kbd> select</span>
                <span><kbd className="px-1 py-0.5 rounded bg-slate-100 font-mono text-[9px]">ESC</kbd> close</span>
              </span>
              <span className="font-semibold text-slate-500">
                Direct view navigation
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Right Section: Branch Pill & Topbar Actions Slot (Ready for buttons) */}
      <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
        {/* Branch Context Pill */}
        <div className="hidden lg:flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50/80 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
          <Building2 className="h-3.5 w-3.5 text-indigo-600 flex-shrink-0" />
          <span className="truncate max-w-[150px]">{currentBranchName}</span>
        </div>

        {/* Dedicated Actions Container: User will specify what buttons to add next */}
        <div id="topbar-actions" className="flex items-center gap-2 sm:gap-2.5">
          {actions}
        </div>
      </div>
    </header>
  );
}
