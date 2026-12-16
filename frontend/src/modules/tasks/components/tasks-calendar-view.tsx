"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  CheckSquare,
  Calendar as CalendarIcon,
  Clock,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  Circle,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  User,
  Building2,
  Trash2,
  Tag,
  ArrowUpDown,
  RefreshCw,
  X,
  Sparkles,
  ListTodo
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useCRMStore } from "@/store/use-crm-store";
import { fetchFollowupsApi, fetchCounselingSessionsApi } from "@/lib/crm-workflow-api";
import { resolveBranchName, matchBranchFilter } from "@/lib/branch-filter-utils";

export interface TaskItem {
  id: string;
  title: string;
  description?: string;
  category: "Follow-up" | "Counseling" | "Document Verification" | "Fee Reminder" | "Admission Review" | "General";
  priority: "High" | "Medium" | "Low";
  status: "Pending" | "In Progress" | "Completed";
  dueDate: string; // YYYY-MM-DD
  dueTime?: string; // e.g. "11:00 AM"
  assignedTo: string;
  branch: string;
  sourceType?: "followup" | "counseling" | "manual";
  sourceId?: string;
  completedAt?: string;
}

interface TasksCalendarViewProps {
  onViewChange?: (view: string) => void;
}

export function TasksCalendarView({ onViewChange }: TasksCalendarViewProps) {
  const user = useCRMStore((state) => state.user);
  const selectedBranchId = useCRMStore((state) => state.selectedBranchId);

  // Tab: "calendar" | "tasks"
  const [activeTab, setActiveTab] = useState<"calendar" | "tasks">(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get("tab");
      if (tabParam === "tasks" || tabParam === "calendar") return tabParam;
    }
    return "calendar";
  });

  // Calendar State
  const [currentMonthDate, setCurrentMonthDate] = useState<Date>(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const dateParam = params.get("date");
      if (dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam)) {
        const parsed = new Date(dateParam);
        if (!isNaN(parsed.getTime())) return new Date(parsed.getFullYear(), parsed.getMonth(), 1);
      }
    }
    return new Date();
  });
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<string>(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const dateParam = params.get("date");
      if (dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam)) return dateParam;
    }
    return new Date().toISOString().split("T")[0];
  });

  const handleSelectTab = (tab: "calendar" | "tasks") => {
    setActiveTab(tab);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", tab);
      window.history.pushState({}, "", url.toString());
    }
  };

  const handleSelectDate = (dateStr: string) => {
    setSelectedCalendarDate(dateStr);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("date", dateStr);
      window.history.pushState({}, "", url.toString());
    }
  };

  useEffect(() => {
    const handlePopState = () => {
      if (typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        const tabParam = params.get("tab");
        if (tabParam === "tasks" || tabParam === "calendar") {
          setActiveTab(tabParam);
        }
        const dateParam = params.get("date");
        if (dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam)) {
          setSelectedCalendarDate(dateParam);
          const parsed = new Date(dateParam);
          if (!isNaN(parsed.getTime())) {
            setCurrentMonthDate(new Date(parsed.getFullYear(), parsed.getMonth(), 1));
          }
        }
      }
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  // Filters State
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // Tasks state
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [loading, setLoading] = useState(true);

  // New Task Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalForm, setModalForm] = useState({
    title: "",
    description: "",
    category: "General" as TaskItem["category"],
    priority: "Medium" as TaskItem["priority"],
    dueDate: new Date().toISOString().split("T")[0],
    dueTime: "11:00 AM",
    assignedTo: user?.firstName ? `${user.firstName} ${user.lastName || ""}`.trim() : "Branch Staff",
    branch: user?.branchName || "V-TECH SOLUTIONS",
  });

  // Load All Tasks (Follow-up Tasks + Counseling Reminders + Custom User Tasks)
  const loadAllTasks = useCallback(async () => {
    try {
      setLoading(true);
      const unifiedTasks: TaskItem[] = [];

      // 1. Fetch Follow-up action items
      try {
        const followups = await fetchFollowupsApi();
        if (Array.isArray(followups)) {
          followups.forEach((f: any) => {
            const isCompleted = f.status === "Completed" || f.dbStatus === "COMPLETED";
            unifiedTasks.push({
              id: `task-flw-${f.id || f.followupId}`,
              sourceId: f.id,
              sourceType: "followup",
              title: f.studentName ? `Follow-up Call: ${f.studentName}` : "Student Follow-up Task",
              description: f.notes?.[0]?.content || f.remarks || `Scheduled follow-up for ${f.course || 'Admissions'} inquiry`,
              category: "Follow-up",
              priority: f.priority === "High" ? "High" : "Medium",
              status: isCompleted ? "Completed" : "Pending",
              dueDate: f.followupDate || f.scheduledDate || new Date().toISOString().split("T")[0],
              dueTime: f.followupTime || "11:00 AM",
              assignedTo: f.assignedUser || f.counselor || "Telecaller",
              branch: f.branch || "Branch",
              completedAt: isCompleted ? f.updatedAt : undefined,
            });
          });
        }
      } catch (err) {
        console.warn("Followup tasks sync notice:", err);
      }

      // 2. Fetch Counseling session tasks
      try {
        const counselings = await fetchCounselingSessionsApi();
        if (Array.isArray(counselings)) {
          counselings.forEach((c: any) => {
            const isCompleted = c.status === "Completed" || c.dbStatus === "COMPLETED";
            unifiedTasks.push({
              id: `task-cns-${c.id || c.counselingId}`,
              sourceId: c.id,
              sourceType: "counseling",
              title: c.studentName ? `Conduct Counseling: ${c.studentName}` : "Student Counseling Session",
              description: `Counseling session for ${c.interestedCourse || 'Course'}. Mode: ${c.sessionType || c.mode || 'In-Person'}`,
              category: "Counseling",
              priority: "High",
              status: isCompleted ? "Completed" : "Pending",
              dueDate: c.sessionDate || new Date().toISOString().split("T")[0],
              dueTime: c.sessionTime || "12:00 PM",
              assignedTo: c.counselor || "Counselor",
              branch: c.branch || "Main Branch",
              completedAt: isCompleted ? c.updatedAt : undefined,
            });
          });
        }
      } catch (err) {
        console.warn("Counseling tasks sync notice:", err);
      }

      // 3. Load user-created custom tasks from localStorage
      try {
        if (typeof window !== "undefined") {
          const stored = localStorage.getItem("crm_custom_tasks");
          if (stored) {
            const parsed = JSON.parse(stored);
            if (Array.isArray(parsed)) {
              parsed.forEach((t: TaskItem) => {
                if (!unifiedTasks.some((existing) => existing.id === t.id)) {
                  unifiedTasks.push(t);
                }
              });
            }
          }
        }
      } catch (e) {}

      // Sort by due date and time
      unifiedTasks.sort((a, b) => {
        const dateComp = a.dueDate.localeCompare(b.dueDate);
        if (dateComp !== 0) return dateComp;
        return (a.dueTime || "").localeCompare(b.dueTime || "");
      });

      setTasks(unifiedTasks);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAllTasks();
    const handleSync = () => loadAllTasks();
    window.addEventListener("tasks_updated", handleSync);
    window.addEventListener("followups_updated", handleSync);
    window.addEventListener("counseling_updated", handleSync);
    return () => {
      window.removeEventListener("tasks_updated", handleSync);
      window.removeEventListener("followups_updated", handleSync);
      window.removeEventListener("counseling_updated", handleSync);
    };
  }, [loadAllTasks]);

  // Toggle Task Completion
  const handleToggleTaskStatus = (taskId: string) => {
    setTasks((prev) => {
      const updated = prev.map((t) => {
        if (t.id === taskId) {
          const newStatus: TaskItem["status"] = t.status === "Completed" ? "Pending" : "Completed";
          return {
            ...t,
            status: newStatus,
            completedAt: newStatus === "Completed" ? new Date().toISOString() : undefined,
          };
        }
        return t;
      });

      // Persist custom tasks to localStorage
      try {
        if (typeof window !== "undefined") {
          const customOnly = updated.filter((t) => t.sourceType === "manual");
          localStorage.setItem("crm_custom_tasks", JSON.stringify(customOnly));
        }
      } catch (e) {}

      return updated;
    });

    toast.success("Task status updated!");
  };

  // Delete Custom Task
  const handleDeleteTask = (taskId: string) => {
    setTasks((prev) => {
      const updated = prev.filter((t) => t.id !== taskId);
      try {
        if (typeof window !== "undefined") {
          const customOnly = updated.filter((t) => t.sourceType === "manual");
          localStorage.setItem("crm_custom_tasks", JSON.stringify(customOnly));
        }
      } catch (e) {}
      return updated;
    });
    toast.success("Task removed.");
  };

  // Open Create Task Modal
  const handleOpenCreateModal = (presetDate?: string) => {
    setModalForm({
      title: "",
      description: "",
      category: "General",
      priority: "Medium",
      dueDate: presetDate || selectedCalendarDate || new Date().toISOString().split("T")[0],
      dueTime: "11:00 AM",
      assignedTo: user?.firstName ? `${user.firstName} ${user.lastName || ""}`.trim() : "Branch Staff",
      branch: user?.branchName || "V-TECH SOLUTIONS",
    });
    setIsModalOpen(true);
  };

  // Save New Custom Task
  const handleSaveNewTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalForm.title.trim()) {
      toast.error("Please enter a task title.");
      return;
    }

    const newTask: TaskItem = {
      id: `task-custom-${Date.now()}`,
      title: modalForm.title.trim(),
      description: modalForm.description.trim(),
      category: modalForm.category,
      priority: modalForm.priority,
      status: "Pending",
      dueDate: modalForm.dueDate,
      dueTime: modalForm.dueTime,
      assignedTo: modalForm.assignedTo,
      branch: modalForm.branch,
      sourceType: "manual",
    };

    setTasks((prev) => {
      const updated = [newTask, ...prev];
      try {
        if (typeof window !== "undefined") {
          const customOnly = updated.filter((t) => t.sourceType === "manual");
          localStorage.setItem("crm_custom_tasks", JSON.stringify(customOnly));
        }
      } catch (e) {}
      return updated;
    });

    setIsModalOpen(false);
    toast.success("New task created successfully!");
  };

  // Effective branch filter for tasks
  const isBranchAdmin = user?.role === "BRANCH_ADMIN" || useCRMStore.getState().activePanel === "BRANCH_ADMIN";
  const effectiveBranchFilter = isBranchAdmin
    ? (resolveBranchName(user?.branchName || user?.branch || "") || "All Branches")
    : (resolveBranchName(selectedBranchId) || "All Branches");

  // Filtered Tasks
  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      // Branch filter
      if (!matchBranchFilter(t.branch, effectiveBranchFilter)) return false;

      // Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = t.title.toLowerCase().includes(q);
        const matchDesc = t.description?.toLowerCase().includes(q) || false;
        const matchAssignee = t.assignedTo.toLowerCase().includes(q);
        if (!matchTitle && !matchDesc && !matchAssignee) return false;
      }

      // Category
      if (categoryFilter !== "all" && t.category !== categoryFilter) return false;

      // Priority
      if (priorityFilter !== "all" && t.priority !== priorityFilter) return false;

      // Status
      if (statusFilter !== "all") {
        if (statusFilter === "pending" && t.status !== "Pending") return false;
        if (statusFilter === "in-progress" && t.status !== "In Progress") return false;
        if (statusFilter === "completed" && t.status !== "Completed") return false;
      }

      return true;
    });
  }, [tasks, effectiveBranchFilter, searchQuery, categoryFilter, priorityFilter, statusFilter]);

  // Tasks grouped by date for the calendar (filtered by branch)
  const tasksByDate = useMemo(() => {
    const map: Record<string, TaskItem[]> = {};
    tasks.forEach((t) => {
      if (!matchBranchFilter(t.branch, effectiveBranchFilter)) return;
      if (!map[t.dueDate]) map[t.dueDate] = [];
      map[t.dueDate].push(t);
    });
    return map;
  }, [tasks, effectiveBranchFilter]);

  // Tasks for currently selected calendar date
  const selectedDateTasks = useMemo(() => {
    return tasksByDate[selectedCalendarDate] || [];
  }, [tasksByDate, selectedCalendarDate]);

  // Calendar Days Computation
  const calendarMonthData = useMemo(() => {
    const year = currentMonthDate.getFullYear();
    const month = currentMonthDate.getMonth();

    const firstDayIndex = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    const days = [];

    // Prev month padding
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const d = daysInPrevMonth - i;
      const prevDate = new Date(year, month - 1, d);
      const iso = prevDate.toISOString().split("T")[0];
      days.push({ dayNumber: d, dateStr: iso, isCurrentMonth: false });
    }

    // Current month days
    for (let i = 1; i <= daysInMonth; i++) {
      const currDate = new Date(year, month, i);
      const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(i).padStart(2, "0")}`;
      days.push({ dayNumber: i, dateStr: iso, isCurrentMonth: true });
    }

    // Next month padding to fill 35 or 42 cells
    const remaining = (7 - (days.length % 7)) % 7;
    for (let i = 1; i <= remaining; i++) {
      const nextDate = new Date(year, month + 1, i);
      const iso = nextDate.toISOString().split("T")[0];
      days.push({ dayNumber: i, dateStr: iso, isCurrentMonth: false });
    }

    return days;
  }, [currentMonthDate]);

  const handlePrevMonth = () => {
    setCurrentMonthDate((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentMonthDate((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1));
  };

  const handleTodayMonth = () => {
    const now = new Date();
    setCurrentMonthDate(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelectedCalendarDate(now.toISOString().split("T")[0]);
  };

  const monthLabel = currentMonthDate.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const todayIso = new Date().toISOString().split("T")[0];

  // KPIs
  const totalTasksCount = tasks.length;
  const pendingTasksCount = tasks.filter((t) => t.status === "Pending").length;
  const todayDueCount = tasks.filter((t) => t.dueDate === todayIso && t.status !== "Completed").length;
  const completedTasksCount = tasks.filter((t) => t.status === "Completed").length;

  return (
    <div className="h-full max-h-full flex flex-col space-y-3 p-3 sm:p-4 w-full max-w-full min-w-0 overflow-hidden bg-[#F8FAFC]">
      {/* Header Banner - Tasks & Calendar Workspace */}
      <div className="shrink-0 flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="h-12 w-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center border border-indigo-100 shadow-sm shrink-0">
            <CheckSquare className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                Tasks & Schedule Calendar
              </h1>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-pulse" />
                Active Queue ({pendingTasksCount} Pending)
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Track daily staff to-dos, student follow-ups, counseling reminders, and institutional schedules
            </p>
          </div>
        </div>

        {/* Header Action Buttons */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => handleOpenCreateModal()}
            className="px-4 py-2.5 rounded-xl bg-[#635BDB] hover:bg-[#5148C7] text-white text-xs font-bold shadow-xs flex items-center gap-2 cursor-pointer transition"
          >
            <Plus className="h-4 w-4" />
            <span>Create New Task</span>
          </button>

          <button
            type="button"
            onClick={loadAllTasks}
            disabled={loading}
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-bold shadow-2xs flex items-center gap-1.5 cursor-pointer transition disabled:opacity-50"
            title="Refresh tasks"
          >
            <RefreshCw className={cn("h-4 w-4 text-slate-500", loading && "animate-spin")} />
            <span className="hidden sm:inline">Sync</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="shrink-0 grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-1">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Total Tasks</span>
          <div className="flex items-center justify-between">
            <span className="text-2xl font-black text-slate-900">{totalTasksCount}</span>
            <div className="h-8 w-8 rounded-xl bg-slate-50 text-slate-600 flex items-center justify-center">
              <CheckSquare className="h-4 w-4" />
            </div>
          </div>
          <span className="text-[10px] text-slate-400">Follow-ups, counseling & to-dos</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-1">
          <span className="text-[11px] font-bold text-amber-600 uppercase tracking-wider block">Pending Tasks</span>
          <div className="flex items-center justify-between">
            <span className="text-2xl font-black text-amber-600">{pendingTasksCount}</span>
            <div className="h-8 w-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <span className="text-[10px] text-slate-400">Action items requiring attention</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-1">
          <span className="text-[11px] font-bold text-indigo-600 uppercase tracking-wider block">Due Today</span>
          <div className="flex items-center justify-between">
            <span className="text-2xl font-black text-indigo-600">{todayDueCount}</span>
            <div className="h-8 w-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <CalendarIcon className="h-4 w-4" />
            </div>
          </div>
          <span className="text-[10px] text-slate-400">Scheduled for {todayIso}</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-1">
          <span className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider block">Completed</span>
          <div className="flex items-center justify-between">
            <span className="text-2xl font-black text-emerald-600">{completedTasksCount}</span>
            <div className="h-8 w-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <span className="text-[10px] text-slate-400">Closed action items</span>
        </div>
      </div>

      {/* Main Navigation Tabs */}
      <div className="shrink-0 flex items-center gap-2 border-b border-slate-200">
        <button
          type="button"
          onClick={() => handleSelectTab("calendar")}
          className={cn(
            "px-4 py-2.5 text-xs font-bold border-b-2 transition flex items-center gap-2 cursor-pointer",
            activeTab === "calendar"
              ? "border-[#635BDB] text-[#635BDB] bg-[#F0EFFF]/50 rounded-t-lg"
              : "border-transparent text-slate-500 hover:text-slate-800"
          )}
        >
          <CalendarIcon className="h-4 w-4" />
          <span>Interactive Task Calendar</span>
        </button>

        <button
          type="button"
          onClick={() => handleSelectTab("tasks")}
          className={cn(
            "px-4 py-2.5 text-xs font-bold border-b-2 transition flex items-center gap-2 cursor-pointer",
            activeTab === "tasks"
              ? "border-[#635BDB] text-[#635BDB] bg-[#F0EFFF]/50 rounded-t-lg"
              : "border-transparent text-slate-500 hover:text-slate-800"
          )}
        >
          <ListTodo className="h-4 w-4" />
          <span>All Tasks & To-Dos ({filteredTasks.length})</span>
        </button>
      </div>

      {/* TAB 1: INTERACTIVE TASK CALENDAR */}
      {activeTab === "calendar" && (
        <div className="flex-1 min-h-0 overflow-y-auto pr-1">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left: Monthly Calendar Grid (8 cols) */}
            <div className="lg:col-span-8 bg-white border border-slate-200 rounded-3xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-2">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900">{monthLabel}</h2>
                <button
                  type="button"
                  onClick={handleTodayMonth}
                  className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-600 hover:bg-slate-200 transition cursor-pointer"
                >
                  Today
                </button>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 transition cursor-pointer"
                  title="Previous Month"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 transition cursor-pointer"
                  title="Next Month"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Weekdays Header */}
            <div className="grid grid-cols-7 gap-1 text-center font-bold text-[11px] text-slate-400 py-1">
              <div>SUN</div>
              <div>MON</div>
              <div>TUE</div>
              <div>WED</div>
              <div>THU</div>
              <div>FRI</div>
              <div>SAT</div>
            </div>

            {/* Day Cells Grid */}
            <div className="grid grid-cols-7 gap-1 sm:gap-2">
              {calendarMonthData.map((d, index) => {
                const dayTasks = tasksByDate[d.dateStr] || [];
                const isSelected = d.dateStr === selectedCalendarDate;
                const isToday = d.dateStr === todayIso;
                const hasPending = dayTasks.some((t) => t.status !== "Completed");

                return (
                  <button
                    key={`${d.dateStr}-${index}`}
                    type="button"
                    onClick={() => handleSelectDate(d.dateStr)}
                    className={cn(
                      "min-h-[72px] sm:min-h-[86px] rounded-2xl p-1.5 sm:p-2 text-left flex flex-col justify-between transition-all border cursor-pointer",
                      isSelected
                        ? "border-indigo-600 bg-indigo-50/50 shadow-sm ring-1 ring-indigo-600"
                        : isToday
                        ? "border-indigo-400 bg-indigo-50/30"
                        : "border-slate-100 hover:border-slate-300 bg-slate-50/30 hover:bg-white",
                      !d.isCurrentMonth && "opacity-40"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={cn(
                          "text-xs font-bold leading-none inline-flex items-center justify-center",
                          isToday
                            ? "h-5 w-5 rounded-full bg-indigo-600 text-white"
                            : isSelected
                            ? "text-indigo-700 font-black"
                            : "text-slate-700"
                        )}
                      >
                        {d.dayNumber}
                      </span>

                      {dayTasks.length > 0 && (
                        <span
                          className={cn(
                            "text-[9px] font-black px-1.5 py-0.5 rounded-full",
                            hasPending
                              ? "bg-amber-100 text-amber-800"
                              : "bg-emerald-100 text-emerald-800"
                          )}
                        >
                          {dayTasks.length}
                        </span>
                      )}
                    </div>

                    {/* Day Task Badges */}
                    <div className="space-y-1 mt-1 overflow-hidden">
                      {dayTasks.slice(0, 2).map((t) => (
                        <div
                          key={t.id}
                          className={cn(
                            "text-[9.5px] truncate px-1.5 py-0.5 rounded font-semibold",
                            t.status === "Completed"
                              ? "bg-slate-200/70 text-slate-500 line-through"
                              : t.priority === "High"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-indigo-100/80 text-indigo-800"
                          )}
                          title={`${t.dueTime || ""} - ${t.title}`}
                        >
                          {t.title}
                        </div>
                      ))}
                      {dayTasks.length > 2 && (
                        <span className="text-[9px] text-slate-400 font-bold block">
                          +{dayTasks.length - 2} more
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Selected Date Tasks Drawer (4 cols) */}
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-3xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  SELECTED DATE
                </span>
                <h3 className="text-sm font-black text-slate-900">
                  {new Date(selectedCalendarDate + "T00:00:00").toLocaleDateString("en-US", {
                    weekday: "short",
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => handleOpenCreateModal(selectedCalendarDate)}
                className="px-2.5 py-1 rounded-xl bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-xs font-bold flex items-center gap-1 transition cursor-pointer"
                title="Add task for this date"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Task</span>
              </button>
            </div>

            {selectedDateTasks.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <CheckSquare className="h-8 w-8 text-slate-300 mx-auto" />
                <p className="text-xs text-slate-500 font-medium">No tasks scheduled for this date</p>
                <button
                  type="button"
                  onClick={() => handleOpenCreateModal(selectedCalendarDate)}
                  className="text-xs font-bold text-indigo-600 hover:text-indigo-700 cursor-pointer"
                >
                  + Add task for this day
                </button>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
                {selectedDateTasks.map((t) => {
                  const isDone = t.status === "Completed";
                  return (
                    <div
                      key={t.id}
                      className={cn(
                        "p-3 rounded-2xl border transition space-y-2",
                        isDone ? "bg-slate-50/70 border-slate-200 opacity-75" : "bg-white border-slate-200 shadow-2xs"
                      )}
                    >
                      <div className="flex items-start gap-2.5">
                        <button
                          type="button"
                          onClick={() => handleToggleTaskStatus(t.id)}
                          className="mt-0.5 text-slate-400 hover:text-indigo-600 transition cursor-pointer shrink-0"
                          title={isDone ? "Mark as pending" : "Mark as completed"}
                        >
                          {isDone ? (
                            <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600" />
                          ) : (
                            <Circle className="h-4.5 w-4.5 text-slate-300 hover:text-indigo-600" />
                          )}
                        </button>

                        <div className="flex-1 min-w-0">
                          <h4 className={cn("text-xs font-bold text-slate-900 leading-snug", isDone && "line-through text-slate-500")}>
                            {t.title}
                          </h4>
                          {t.description && (
                            <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">{t.description}</p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-[10px] text-slate-400 font-medium">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={cn(
                              "px-2 py-0.5 rounded-full font-bold",
                              t.priority === "High"
                                ? "bg-rose-50 text-rose-700 border border-rose-200"
                                : t.priority === "Medium"
                                ? "bg-amber-50 text-amber-700 border border-amber-200"
                                : "bg-slate-100 text-slate-600"
                            )}
                          >
                            {t.priority}
                          </span>
                          <span className="text-slate-500">{t.category}</span>
                        </div>

                        {t.dueTime && (
                          <span className="flex items-center gap-1 text-slate-500">
                            <Clock className="h-3 w-3" />
                            {t.dueTime}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
        </div>
      )}

      {/* TAB 2: ALL TASKS & TO-DOS LIST */}
      {activeTab === "tasks" && (
        <div className="flex-1 min-h-0 bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col overflow-hidden space-y-3">
          {/* Search & Filter Bar */}
          <div className="shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search tasks, descriptions, assignees..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#635BDB] focus:border-transparent bg-slate-50/50"
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {/* Category Filter */}
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white cursor-pointer focus:outline-none"
              >
                <option value="all">All Categories</option>
                <option value="Follow-up">Follow-up</option>
                <option value="Counseling">Counseling</option>
                <option value="Document Verification">Document Verification</option>
                <option value="Fee Reminder">Fee Reminder</option>
                <option value="Admission Review">Admission Review</option>
                <option value="General">General</option>
              </select>

              {/* Priority Filter */}
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white cursor-pointer focus:outline-none"
              >
                <option value="all">All Priorities</option>
                <option value="High">High Priority</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>

              {/* Status Filter */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white cursor-pointer focus:outline-none"
              >
                <option value="all">All Status</option>
                <option value="pending">Pending</option>
                <option value="in-progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>

          {/* Tasks Table / List */}
          {filteredTasks.length === 0 ? (
            <div className="flex-1 min-h-0 flex flex-col items-center justify-center py-12 text-center space-y-3">
              <CheckSquare className="h-10 w-10 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-slate-700">No tasks found matching your filters</p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setCategoryFilter("all");
                  setPriorityFilter("all");
                  setStatusFilter("all");
                }}
                className="text-xs font-bold text-indigo-600 hover:text-indigo-700 cursor-pointer"
              >
                Clear all filters
              </button>
            </div>
          ) : (
            <div className="flex-1 min-h-0 overflow-y-auto pr-1 divide-y divide-slate-100">
              {filteredTasks.map((t) => {
                const isDone = t.status === "Completed";
                return (
                  <div
                    key={t.id}
                    className={cn(
                      "py-3.5 px-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl transition hover:bg-slate-50/70",
                      isDone && "opacity-70 bg-slate-50/40"
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => handleToggleTaskStatus(t.id)}
                        className="mt-0.5 text-slate-400 hover:text-indigo-600 transition cursor-pointer shrink-0"
                        title={isDone ? "Mark as pending" : "Mark as completed"}
                      >
                        {isDone ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                        ) : (
                          <Circle className="h-5 w-5 text-slate-300 hover:text-indigo-600" />
                        )}
                      </button>

                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className={cn("text-xs sm:text-sm font-bold text-slate-900", isDone && "line-through text-slate-500")}>
                            {t.title}
                          </h4>
                          <span
                            className={cn(
                              "px-2 py-0.5 rounded-full text-[10px] font-bold",
                              t.priority === "High"
                                ? "bg-rose-50 text-rose-700 border border-rose-200"
                                : t.priority === "Medium"
                                ? "bg-amber-50 text-amber-700 border border-amber-200"
                                : "bg-slate-100 text-slate-600"
                            )}
                          >
                            {t.priority}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-600">
                            {t.category}
                          </span>
                        </div>

                        {t.description && (
                          <p className="text-xs text-slate-500">{t.description}</p>
                        )}

                        <div className="flex items-center gap-4 text-[11px] text-slate-400 font-medium">
                          <span className="flex items-center gap-1 text-slate-600 font-semibold">
                            <CalendarIcon className="h-3.5 w-3.5 text-slate-400" />
                            {t.dueDate} {t.dueTime ? `• ${t.dueTime}` : ""}
                          </span>
                          <span className="flex items-center gap-1">
                            <User className="h-3.5 w-3.5 text-slate-400" />
                            {t.assignedTo}
                          </span>
                          <span>Branch: {t.branch}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={() => handleToggleTaskStatus(t.id)}
                        className={cn(
                          "px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer",
                          isDone
                            ? "bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200"
                            : "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                        )}
                      >
                        {isDone ? "Reopen" : "Mark Done"}
                      </button>

                      {t.sourceType === "manual" && (
                        <button
                          type="button"
                          onClick={() => handleDeleteTask(t.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition cursor-pointer"
                          title="Delete task"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* CREATE NEW TASK MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xl max-w-lg w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <CheckSquare className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Create New Task</h3>
                  <p className="text-xs text-slate-500">Add an action item or reminder to your schedule</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveNewTask} className="space-y-3.5">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Task Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Verify 10th marksheet for Karthik Shetty"
                  value={modalForm.title}
                  onChange={(e) => setModalForm({ ...modalForm, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-indigo-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Category
                  </label>
                  <select
                    value={modalForm.category}
                    onChange={(e) => setModalForm({ ...modalForm, category: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:ring-2 focus:ring-indigo-600 focus:outline-none cursor-pointer"
                  >
                    <option value="General">General To-Do</option>
                    <option value="Follow-up">Student Follow-up</option>
                    <option value="Counseling">Counseling Session</option>
                    <option value="Document Verification">Document Verification</option>
                    <option value="Fee Reminder">Fee Reminder</option>
                    <option value="Admission Review">Admission Review</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Priority
                  </label>
                  <select
                    value={modalForm.priority}
                    onChange={(e) => setModalForm({ ...modalForm, priority: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:ring-2 focus:ring-indigo-600 focus:outline-none cursor-pointer"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Due Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={modalForm.dueDate}
                    onChange={(e) => setModalForm({ ...modalForm, dueDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-indigo-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Due Time
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 11:30 AM"
                    value={modalForm.dueTime}
                    onChange={(e) => setModalForm({ ...modalForm, dueTime: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-indigo-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Assignee
                </label>
                <input
                  type="text"
                  value={modalForm.assignedTo}
                  onChange={(e) => setModalForm({ ...modalForm, assignedTo: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Description / Notes
                </label>
                <textarea
                  rows={2}
                  placeholder="Provide instructions or additional context..."
                  value={modalForm.description}
                  onChange={(e) => setModalForm({ ...modalForm, description: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-indigo-600 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md shadow-indigo-600/20 transition cursor-pointer"
                >
                  Save Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
