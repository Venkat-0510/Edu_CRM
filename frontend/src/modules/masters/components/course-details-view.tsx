"use client";

import React, { useState, useEffect } from "react";
import {
  ArrowLeft,
  BookOpen,
  GraduationCap,
  Calendar,
  Users,
  CreditCard,
  Clock,
  Sparkles,
  Edit,
  Trash2,
  Plus,
  CheckCircle,
  AlertCircle,
  Building,
  Check,
  X,
  RefreshCw,
  Eye,
  Sliders,
  DollarSign
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useCRMStore } from "@/store/use-crm-store";
import { hasActionPermission } from "@/lib/use-permissions";

export interface CourseDetailsViewProps {
  courseId: string;
  onBack: () => void;
  onLaunchWizard: (course: any) => void;
  selectedBranch: string;
}

export type CourseDetailTab =
  | "OVERVIEW"
  | "SPECIALIZATIONS"
  | "ACADEMIC_YEARS"
  | "FEE_STRUCTURE"
  | "ACTIVITY_HISTORY";

export function CourseDetailsView({
  courseId,
  onBack,
  onLaunchWizard,
  selectedBranch,
}: CourseDetailsViewProps) {
  const user = useCRMStore((state) => state.user);
  const canCreateMaster = hasActionPermission(user, "masters.create");
  const canEditMaster = hasActionPermission(user, "masters.edit");
  const canToggleMasterStatus =
    canEditMaster ||
    hasActionPermission(user, "masters.activate") ||
    hasActionPermission(user, "masters.deactivate");
  const canDeleteMaster = hasActionPermission(user, "masters.delete");
  const [activeTab, setActiveTab] = useState<CourseDetailTab>("OVERVIEW");
  const [loading, setLoading] = useState(true);
  const [details, setDetails] = useState<any>(null);

  // Quick modals for adding sub-records directly inside Course Details
  const [isAddSpecOpen, setIsAddSpecOpen] = useState(false);
  const [specForm, setSpecForm] = useState({ name: "", code: "" });

  const [isEditFeeOpen, setIsEditFeeOpen] = useState(false);
  const [feeForm, setFeeForm] = useState<any>({
    totalFee: 0,
    feeItems: [],
    installments: [],
  });

  const fetchDetails = async () => {
    try {
      setLoading(true);
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };

      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/masters/courses/${encodeURIComponent(courseId)}/details?branch=${encodeURIComponent(
          selectedBranch
        )}`,
        { headers }
      );
      const json = await res.json().catch(() => null);

      if (res.ok && json?.success && json?.data) {
        setDetails(json.data);
        if (json.data.feeStructures?.[0]) {
          setFeeForm({
            totalFee: json.data.feeStructures[0].totalFee || 0,
            feeItems: json.data.feeStructures[0].feeItems || [],
            installments: json.data.feeStructures[0].installments || [],
          });
        }
      } else {
        toast.error("Failed to load course details");
      }
    } catch (err: any) {
      console.warn("Fetch details error:", err);
      toast.error(err.message || "Failed to load course details");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetails();
  }, [courseId, selectedBranch]);

  // Toggle Course Active / Inactive
  const handleToggleStatus = async () => {
    if (!details?.course) return;
    const newStatus = details.course.status === "Active" ? "Inactive" : "Active";
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/masters/courses/${details.course.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ ...details.course, status: newStatus }),
      });
      if (res.ok) {
        toast.success(`Course status updated to ${newStatus}`);
        fetchDetails();
      }
    } catch (e) {
      toast.error("Failed to update status");
    }
  };

  // Add Specialization Directly
  const handleCreateSpec = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!specForm.name) return;
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/masters/specializations`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          name: specForm.name,
          code: specForm.code || `${details.course.code}-${specForm.name.slice(0, 3).toUpperCase()}`,
          course: details.course.name,
          status: "Active",
          branch: selectedBranch || "All Branches",
        }),
      });
      if (res.ok) {
        toast.success("Specialization added to course");
        setIsAddSpecOpen(false);
        setSpecForm({ name: "", code: "" });
        fetchDetails();
      }
    } catch (e) {
      toast.error("Failed to add specialization");
    }
  };

  // Delete / Remove Specialization
  const handleDeleteSpec = async (id: string) => {
    if (!confirm("Remove this specialization track?")) return;
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/masters/specializations/${id}`, {
        method: "DELETE",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      toast.success("Specialization removed");
      fetchDetails();
    } catch (e) {
      toast.error("Failed to remove specialization");
    }
  };

  // Save / Update Fee Structure Directly
  const handleSaveFee = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      const existingFee = details?.feeStructures?.[0];
      const url = existingFee
        ? `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/masters/fee-structures/${existingFee.id}`
        : `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/masters/fee-structures`;
      const method = existingFee ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          course: details.course.name,
          academicYear: details.course.academicYear || "",
          totalFee: Number(feeForm.totalFee) || 0,
          feeItems: feeForm.feeItems || [],
          installments: feeForm.installments || [],
          status: "Active",
          branch: selectedBranch || "All Branches",
        }),
      });

      if (res.ok) {
        toast.success("Fee structure updated successfully");
        setIsEditFeeOpen(false);
        fetchDetails();
      }
    } catch (e) {
      toast.error("Failed to update fee structure");
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-3">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-indigo-600" />
        <p className="text-xs font-semibold text-muted-foreground">Loading course details and academic relations...</p>
      </div>
    );
  }

  if (!details?.course) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4 text-center p-6 bg-card border border-border rounded-3xl shadow-sm">
        <div className="p-4 rounded-2xl bg-amber-500/10 text-amber-600">
          <AlertCircle className="h-8 w-8" />
        </div>
        <div>
          <h3 className="text-base font-extrabold text-foreground">Course Not Found</h3>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm">
            We couldn't retrieve the details for this course. It may have been deleted or does not exist.
          </p>
        </div>
        <button
          onClick={onBack}
          className="px-4 py-2 rounded-2xl bg-indigo-600 text-white font-bold text-xs flex items-center gap-2 hover:bg-indigo-700 transition-all shadow-sm"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Courses Master
        </button>
      </div>
    );
  }

  const { course, checklist, specializations, feeStructures, activityHistory } = details;
  const currentFee = feeStructures?.[0];

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Ready":
        return "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20";
      case "Setup Incomplete":
        return "bg-amber-500/10 text-amber-600 border border-amber-500/20";
      case "Draft":
        return "bg-purple-500/10 text-purple-600 border border-purple-500/20";
      case "Inactive":
        return "bg-rose-500/10 text-rose-600 border border-rose-500/20";
      default:
        return "bg-blue-500/10 text-blue-600 border border-blue-500/20";
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Navigation & Breadcrumb */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <button
          onClick={onBack}
          className="px-3.5 py-1.5 rounded-2xl bg-card border border-border text-foreground hover:bg-muted font-bold text-xs flex items-center gap-1.5 transition-all shadow-xs"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Courses Master
        </button>
        <div className="flex items-center gap-2">
          {canEditMaster && (
            <button
              onClick={() => onLaunchWizard(course)}
              className="px-4 py-1.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-indigo-600/20 transition-all"
            >
              <Sparkles className="h-4 w-4" /> Launch Setup Wizard
            </button>
          )}
          {canToggleMasterStatus && (
            <button
              onClick={handleToggleStatus}
              className={cn(
                "px-3.5 py-1.5 rounded-2xl font-bold text-xs border transition-all",
                course.status === "Active"
                  ? "bg-rose-500/10 text-rose-600 border-rose-500/20 hover:bg-rose-500/20"
                  : "bg-emerald-500/10 text-emerald-600 border-emerald-500/20 hover:bg-emerald-500/20"
              )}
            >
              {course.status === "Active" ? "Deactivate Course" : "Activate Course"}
            </button>
          )}
        </div>
      </div>

      {/* Course Hero Banner */}
      <div className="bg-card border border-border p-6 rounded-3xl shadow-sm space-y-4">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-indigo-600/10 text-blue-600 border border-indigo-600/20 flex items-center justify-center font-black text-xl">
              <BookOpen className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-black text-foreground">{course.name}</h1>
                <span className="bg-muted px-2.5 py-0.5 rounded-lg font-mono font-bold text-xs border border-border">
                  {course.code}
                </span>
                <span className={cn("px-2.5 py-0.5 rounded-full font-black text-[10px] uppercase", getStatusBadge(course.configStatus))}>
                  {course.configStatus}
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Duration: <span className="font-bold text-foreground">{course.duration}</span> • Branch:{" "}
                <span className="font-bold text-foreground">{course.branch || "All Branches"}</span>
              </p>
            </div>
          </div>
        </div>

        {course.description && (
          <p className="text-xs text-muted-foreground bg-muted/30 p-3 rounded-2xl border border-border">
            {course.description}
          </p>
        )}
      </div>

      {/* Course Detail Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-border text-xs">
        {[
          { id: "OVERVIEW", label: "Overview & Status", icon: BookOpen },
          { id: "SPECIALIZATIONS", label: `Specializations (${specializations.length})`, icon: GraduationCap },
          { id: "ACADEMIC_YEARS", label: "Academic Sessions", icon: Calendar },
          { id: "FEE_STRUCTURE", label: "Fee Structure", icon: CreditCard },
          { id: "ACTIVITY_HISTORY", label: "Activity Logs", icon: Clock },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as CourseDetailTab)}
              className={cn(
                "px-3.5 py-2 rounded-2xl font-bold whitespace-nowrap transition-all flex items-center gap-2 border",
                isActive
                  ? "bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-600/20"
                  : "bg-card text-muted-foreground border-border hover:bg-muted hover:text-foreground"
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB CONTENT */}

      {/* 1. OVERVIEW */}
      {activeTab === "OVERVIEW" && (
        <div className="space-y-6">
          {/* Quick Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-card border border-border p-4 rounded-3xl shadow-sm space-y-1">
              <span className="text-xs font-bold text-muted-foreground">Specializations</span>
              <p className="text-2xl font-black text-foreground">{specializations.length}</p>
              <span className="text-[10px] text-muted-foreground">Active concentration tracks</span>
            </div>
            <div className="bg-card border border-border p-4 rounded-3xl shadow-sm space-y-1">
              <span className="text-xs font-bold text-muted-foreground">Total Program Fee</span>
              <p className="text-2xl font-black text-blue-600 dark:text-blue-400">
                {currentFee ? `₹${Number(currentFee.totalFee).toLocaleString("en-IN")}` : "Not Set"}
              </p>
              <span className="text-[10px] text-muted-foreground">
                {currentFee ? `${currentFee.installments?.length || 0} Installments` : "Fee structure missing"}
              </span>
            </div>
            <div className="bg-card border border-border p-4 rounded-3xl shadow-sm space-y-1">
              <span className="text-xs font-bold text-muted-foreground">Config Readiness</span>
              <p
                className={cn(
                  "text-xl font-black uppercase",
                  course.configStatus === "Ready" ? "text-emerald-600" : "text-amber-600"
                )}
              >
                {course.configStatus}
              </p>
              <span className="text-[10px] text-muted-foreground">Based on academic checklist</span>
            </div>
          </div>

          {/* Academic Configuration Checklist */}
          <div className="bg-card border border-border p-6 rounded-3xl shadow-sm space-y-4">
            <div>
              <h3 className="text-base font-extrabold text-foreground">Academic Configuration Checklist</h3>
              <p className="text-xs text-muted-foreground">
                Status of all academic requirements needed for admissions and lead intake
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {checklist.map((item: any) => (
                <div
                  key={item.id}
                  className={cn(
                    "p-3.5 rounded-2xl border flex items-center justify-between gap-3",
                    item.complete
                      ? "bg-emerald-500/5 border-emerald-500/20 text-foreground"
                      : "bg-amber-500/5 border-amber-500/20 text-foreground"
                  )}
                >
                  <div className="flex items-center gap-2.5">
                    {item.complete ? (
                      <CheckCircle className="h-4 w-4 text-emerald-600 shrink-0" />
                    ) : (
                      <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
                    )}
                    <div>
                      <p className="font-extrabold text-foreground">{item.label}</p>
                      <p className="text-[10px] text-muted-foreground">{item.description}</p>
                    </div>
                  </div>
                  <span
                    className={cn(
                      "px-2 py-0.5 rounded font-black text-[10px] uppercase",
                      item.complete
                        ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                        : "bg-amber-500/10 text-amber-600 border border-amber-500/20"
                    )}
                  >
                    {item.complete ? "COMPLETE" : "ACTION NEEDED"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 2. SPECIALIZATIONS */}
      {activeTab === "SPECIALIZATIONS" && (
        <div className="bg-card border border-border rounded-3xl p-6 shadow-sm space-y-4 text-xs">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div>
              <h3 className="text-base font-extrabold text-foreground">Associated Specializations</h3>
              <p className="text-xs text-muted-foreground">Concentration tracks tied directly to {course.name}</p>
            </div>
            {canCreateMaster && (
              <button
                onClick={() => setIsAddSpecOpen(true)}
                className="px-4 py-2 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-md shadow-indigo-600/20"
              >
                <Plus className="h-4 w-4" /> Add Specialization
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-border text-muted-foreground font-bold">
                  <th className="py-2.5 px-3">Specialization Name</th>
                  <th className="py-2.5 px-3">Code</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {specializations.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-muted-foreground">
                      No specializations associated with this course yet.
                    </td>
                  </tr>
                ) : (
                  specializations.map((item: any) => (
                    <tr key={item.id} className="hover:bg-muted/40 font-semibold text-foreground">
                      <td className="py-3 px-3 font-bold">{item.name}</td>
                      <td className="py-3 px-3">
                        <span className="bg-muted px-2 py-0.5 rounded font-mono text-[11px] border border-border">
                          {item.code}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <span className="bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 px-2 py-0.5 rounded-full text-[10px] font-bold">
                          {item.status || "Active"}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        {canDeleteMaster && (
                          <button
                            onClick={() => handleDeleteSpec(item.id)}
                            className="p-1.5 hover:bg-muted rounded-xl text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. ACADEMIC YEARS */}
      {activeTab === "ACADEMIC_YEARS" && (
        <div className="bg-card border border-border rounded-3xl p-6 shadow-sm space-y-4 text-xs">
          <div>
            <h3 className="text-base font-extrabold text-foreground">Academic Sessions</h3>
            <p className="text-xs text-muted-foreground">Current session cycles applicable to {course.name}</p>
          </div>

          <div className="p-4 rounded-2xl bg-muted/30 border border-border flex items-center justify-between flex-wrap gap-3">
            <div>
              <span className="text-[10px] font-bold text-muted-foreground uppercase">Linked Session</span>
              <p className="text-lg font-black text-foreground">{course.academicYear || "Not Configured"}</p>
              <p className="text-xs text-muted-foreground">Primary session for fresh candidate admissions</p>
            </div>
            <span className="px-3 py-1 rounded-full bg-blue-500/10 text-blue-600 font-bold text-xs border border-blue-500/20">
              Active Session
            </span>
          </div>
        </div>
      )}

      {/* 4. FEE STRUCTURE */}
      {activeTab === "FEE_STRUCTURE" && (
        <div className="bg-card border border-border rounded-3xl p-6 shadow-sm space-y-5 text-xs">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div>
              <h3 className="text-base font-extrabold text-foreground">Course Fee Structure</h3>
              <p className="text-xs text-muted-foreground">Tuition fee components & installment schedule</p>
            </div>
            {canEditMaster && (
              <button
                onClick={() => setIsEditFeeOpen(true)}
                className="px-4 py-2 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-md shadow-indigo-600/20"
              >
                <Edit className="h-4 w-4" /> {currentFee ? "Edit Fee Structure" : "Configure Fee Structure"}
              </button>
            )}
          </div>

          {currentFee ? (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase">
                    Total Course Fee
                  </span>
                  <p className="text-2xl font-black text-blue-600 dark:text-blue-400">
                    ₹{Number(currentFee.totalFee).toLocaleString("en-IN")}
                  </p>
                </div>
                <span className="bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 px-2.5 py-1 rounded-full text-xs font-bold">
                  {currentFee.status || "Active"}
                </span>
              </div>

              {/* Fee Breakdown */}
              <div className="space-y-2">
                <h4 className="font-extrabold text-foreground">Fee Breakdown Items</h4>
                <div className="bg-muted/40 rounded-2xl p-3 border border-border space-y-2">
                  {(currentFee.feeItems || []).map((fi: any, idx: number) => (
                    <div key={idx} className="flex items-center justify-between font-semibold">
                      <span>{fi.name}</span>
                      <span className="font-bold">₹{Number(fi.amount).toLocaleString("en-IN")}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Installments */}
              <div className="space-y-2">
                <h4 className="font-extrabold text-foreground">Installment Schedule</h4>
                <div className="bg-muted/40 rounded-2xl p-3 border border-border space-y-2">
                  {(currentFee.installments || []).map((inst: any, idx: number) => (
                    <div key={idx} className="flex items-center justify-between font-semibold">
                      <div>
                        <p className="font-bold">{inst.name}</p>
                        {inst.dueDate && <p className="text-[10px] text-muted-foreground">Due: {inst.dueDate}</p>}
                      </div>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">
                        ₹{Number(inst.amount).toLocaleString("en-IN")}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-10 border border-dashed border-border rounded-2xl text-muted-foreground space-y-3">
              <CreditCard className="h-8 w-8 mx-auto text-muted-foreground opacity-50" />
              <p>No fee structure configured for this course yet.</p>
              {canEditMaster && (
                <button
                  onClick={() => setIsEditFeeOpen(true)}
                  className="px-4 py-2 rounded-2xl bg-indigo-600 text-white font-bold text-xs"
                >
                  Configure Fee Structure Now
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* 6. ACTIVITY HISTORY */}
      {activeTab === "ACTIVITY_HISTORY" && (
        <div className="bg-card border border-border rounded-3xl p-6 shadow-sm space-y-4 text-xs">
          <div>
            <h3 className="text-base font-extrabold text-foreground">Course Configuration Activity History</h3>
            <p className="text-xs text-muted-foreground">Audit log of course edits and updates</p>
          </div>

          <div className="space-y-2.5">
            {activityHistory.length === 0 ? (
              <p className="text-muted-foreground py-6 text-center">No recent changes logged.</p>
            ) : (
              activityHistory.map((act: any) => (
                <div key={act.id} className="p-3 rounded-2xl bg-muted/30 border border-border flex items-center justify-between">
                  <div>
                    <p className="font-bold text-foreground">{act.title}</p>
                    <p className="text-[10px] text-muted-foreground">{act.description}</p>
                  </div>
                  <span className="text-[10px] font-mono text-muted-foreground">{act.updatedAt}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* MODAL: ADD SPECIALIZATION */}
      {isAddSpecOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-card border border-border w-full max-w-md rounded-3xl p-5 space-y-4 shadow-2xl text-xs">
            <div className="flex items-center justify-between border-b border-border pb-2">
              <h3 className="font-extrabold text-sm text-foreground">Add Specialization Track</h3>
              <button onClick={() => setIsAddSpecOpen(false)} className="p-1 hover:bg-muted rounded-full">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateSpec} className="space-y-3">
              <div className="space-y-1">
                <label className="font-bold">Specialization Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Artificial Intelligence and ML"
                  value={specForm.name}
                  onChange={(e) => setSpecForm({ ...specForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-input bg-background font-semibold"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold">Track Code</label>
                <input
                  type="text"
                  placeholder="e.g. AI-ML"
                  value={specForm.code}
                  onChange={(e) => setSpecForm({ ...specForm, code: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-2 rounded-xl border border-input bg-background font-mono font-bold"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddSpecOpen(false)}
                  className="px-4 py-2 rounded-xl bg-muted font-bold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs"
                >
                  Save Track
                </button>
              </div>
            </form>
          </div>
        </div>
      )}



      {/* MODAL: EDIT FEE STRUCTURE */}
      {isEditFeeOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-card border border-border w-full max-w-lg rounded-3xl p-5 space-y-4 shadow-2xl text-xs max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-border pb-2">
              <h3 className="font-extrabold text-sm text-foreground">Configure Fee Structure</h3>
              <button onClick={() => setIsEditFeeOpen(false)} className="p-1 hover:bg-muted rounded-full">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveFee} className="space-y-4">
              <div className="space-y-1">
                <label className="font-bold">Total Program Fee (₹) *</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={feeForm.totalFee}
                  onChange={(e) => setFeeForm({ ...feeForm, totalFee: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-input bg-background font-black text-sm text-emerald-600 dark:text-emerald-400"
                />
              </div>

              {/* Fee Components */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold">Fee Components</span>
                  <button
                    type="button"
                    onClick={() =>
                      setFeeForm((prev: any) => ({
                        ...prev,
                        feeItems: [
                          ...(prev.feeItems || []),
                          { id: `fi-${Date.now()}`, name: "Component Fee", amount: 10000 },
                        ],
                      }))
                    }
                    className="text-blue-600 font-bold hover:underline"
                  >
                    + Add Item
                  </button>
                </div>
                {(feeForm.feeItems || []).map((fi: any, idx: number) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={fi.name}
                      onChange={(e) => {
                        const updated = [...feeForm.feeItems];
                        updated[idx].name = e.target.value;
                        setFeeForm({ ...feeForm, feeItems: updated });
                      }}
                      className="flex-1 px-2.5 py-1.5 rounded-lg border border-input bg-background font-semibold"
                    />
                    <input
                      type="number"
                      value={fi.amount}
                      onChange={(e) => {
                        const updated = [...feeForm.feeItems];
                        updated[idx].amount = Number(e.target.value);
                        setFeeForm({ ...feeForm, feeItems: updated });
                      }}
                      className="w-28 px-2.5 py-1.5 rounded-lg border border-input bg-background font-bold text-right"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setFeeForm({
                          ...feeForm,
                          feeItems: feeForm.feeItems.filter((_: any, i: number) => i !== idx),
                        })
                      }
                      className="p-1 text-rose-500 hover:bg-rose-500/10 rounded-lg"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setIsEditFeeOpen(false)}
                  className="px-4 py-2 rounded-xl bg-muted font-bold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs"
                >
                  Save Fee Structure
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
