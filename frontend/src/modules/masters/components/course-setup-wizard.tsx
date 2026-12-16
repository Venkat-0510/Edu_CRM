"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  CheckCircle,
  AlertCircle,
  ChevronRight,
  ChevronLeft,
  Plus,
  Trash2,
  BookOpen,
  GraduationCap,
  Calendar,
  Users,
  CreditCard,
  Sparkles,
  Save,
  Check,
  Building,
  Info
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export interface CourseSetupWizardProps {
  isOpen: boolean;
  onClose: () => void;
  initialCourse?: any | null;
  programTypes?: any[];
  existingSpecializations: any[];
  existingAcademicYears: any[];
  existingBatches?: any[];
  existingFeeStructures: any[];
  selectedBranch: string;
  onSuccess: (result: any) => void;
}

export type WizardStep = 1 | 2 | 3 | 4 | 5;

export function CourseSetupWizard({
  isOpen,
  onClose,
  initialCourse,
  programTypes = [],
  existingSpecializations,
  existingAcademicYears,
  existingFeeStructures,
  selectedBranch,
  onSuccess,
}: CourseSetupWizardProps) {
  const [currentStep, setCurrentStep] = useState<WizardStep>(1);
  const [saving, setSaving] = useState(false);

  // Wizard Master State
  const [courseData, setCourseData] = useState({
    id: "",
    name: "",
    code: "",
    programType: "Undergraduate (UG)",
    duration: "2 Years",
    description: "",
    status: "Active",
    branch: selectedBranch || "All Branches",
    noSpecializationRequired: false,
  });

  const [specializations, setSpecializations] = useState<any[]>([]);
  const [newSpecName, setNewSpecName] = useState("");
  const [newSpecCode, setNewSpecCode] = useState("");

  const [academicYear, setAcademicYear] = useState({
    academicYear: "",
    startDate: "",
    endDate: "",
    isCurrent: true,
  });

  const [feeStructure, setFeeStructure] = useState<{
    totalFee: number;
    feeItems: any[];
    installments: any[];
  }>({
    totalFee: 0,
    feeItems: [],
    installments: [],
  });

  // Always reset to step 1 whenever the wizard opens
  useEffect(() => {
    if (isOpen) {
      setCurrentStep(1);
    }
  }, [isOpen]);

  // Pre-fill when editing or resuming draft
  useEffect(() => {
    if (initialCourse) {
      setCourseData({
        id: initialCourse.id || "",
        name: initialCourse.name || "",
        code: initialCourse.code || "",
        programType: initialCourse.programType || (programTypes?.[0]?.name ?? "Undergraduate (UG)"),
        duration: initialCourse.duration || "2 Years",
        description: initialCourse.description || "",
        status: initialCourse.status || "Active",
        branch: initialCourse.branch || selectedBranch || "All Branches",
        noSpecializationRequired: Boolean(initialCourse.noSpecializationRequired),
      });

      // Filter existing matching relations
      const cName = (initialCourse.name || "").trim().toLowerCase();
      const cCode = (initialCourse.code || "").trim().toLowerCase();

      const matchedSpecs = existingSpecializations.filter((s) => {
        const sc = (s.course || "").trim().toLowerCase();
        return sc === cName || sc === cCode;
      });
      setSpecializations(matchedSpecs);

      const matchedFee = existingFeeStructures.find((f) => {
        const fc = (f.course || "").trim().toLowerCase();
        return fc === cName || fc === cCode;
      });
      if (matchedFee) {
        setFeeStructure({
          totalFee: Number(matchedFee.totalFee) || 0,
          feeItems: matchedFee.feeItems || [],
          installments: matchedFee.installments || [],
        });
      } else {
        setFeeStructure({
          totalFee: 150000,
          feeItems: [
            { id: "fi-1", name: "Tuition Fee", amount: 120000 },
            { id: "fi-2", name: "Registration Fee", amount: 15000 },
            { id: "fi-3", name: "Examination Fee", amount: 10000 },
            { id: "fi-4", name: "Library & Lab Fee", amount: 5000 },
          ],
          installments: [
            { id: "inst-1", name: "1st Installment (Admission)", amount: 75000, dueDate: "2026-06-15" },
            { id: "inst-2", name: "2nd Installment (Mid-Term)", amount: 75000, dueDate: "2026-11-15" },
          ],
        });
      }
    } else {
      // Default clean slate
      setCourseData({
        id: "",
        name: "",
        code: "",
        programType: programTypes?.[0]?.name || "Undergraduate (UG)",
        duration: "2 Years",
        description: "",
        status: "Active",
        branch: selectedBranch || "All Branches",
        noSpecializationRequired: false,
      });
      setSpecializations([]);
      setFeeStructure({
        totalFee: 150000,
        feeItems: [
          { id: "fi-1", name: "Tuition Fee", amount: 120000 },
          { id: "fi-2", name: "Registration Fee", amount: 15000 },
          { id: "fi-3", name: "Examination Fee", amount: 10000 },
          { id: "fi-4", name: "Library & Lab Fee", amount: 5000 },
        ],
        installments: [
          { id: "inst-1", name: "1st Installment (Admission)", amount: 75000, dueDate: "2026-06-15" },
          { id: "inst-2", name: "2nd Installment (Mid-Term)", amount: 75000, dueDate: "2026-11-15" },
        ],
      });
    }
  }, [isOpen, initialCourse, programTypes, selectedBranch, existingSpecializations, existingFeeStructures]);

  if (!isOpen) return null;

  // Validation
  const validateStep1 = () => {
    if (!courseData.name.trim()) {
      toast.error("Please enter a valid Course Name.");
      return false;
    }
    if (!courseData.code.trim()) {
      toast.error("Please enter a valid Course Code.");
      return false;
    }
    return true;
  };

  // Add Specialization
  const handleAddSpecialization = () => {
    if (!newSpecName.trim()) {
      toast.error("Specialization name is required");
      return;
    }
    const cleanPrefix = (courseData.code || "SPEC").slice(0, 4).toUpperCase();
    const code = newSpecCode.trim() || `${cleanPrefix}-${newSpecName.trim().slice(0, 3).toUpperCase()}`;

    // Prevent duplicate in local list
    if (specializations.some((s) => s.name.toLowerCase() === newSpecName.trim().toLowerCase())) {
      toast.error("Specialization already added to this course");
      return;
    }

    setSpecializations((prev) => [
      ...prev,
      { id: `spec-temp-${Date.now()}`, name: newSpecName.trim(), code, status: "Active" },
    ]);
    setNewSpecName("");
    setNewSpecCode("");
  };

  const handleRemoveSpecialization = (index: number) => {
    setSpecializations((prev) => prev.filter((_, i) => i !== index));
  };

  // Fee Structure Helpers
  const handleAddFeeItem = () => {
    setFeeStructure((prev) => ({
      ...prev,
      feeItems: [
        ...prev.feeItems,
        { id: `fi-${Date.now()}`, name: "Additional Fee Component", amount: 10000 },
      ],
    }));
  };

  const handleRemoveFeeItem = (index: number) => {
    setFeeStructure((prev) => ({
      ...prev,
      feeItems: prev.feeItems.filter((_, i) => i !== index),
    }));
  };

  const handleAutoSumFee = () => {
    const sum = feeStructure.feeItems.reduce((acc, item) => acc + (Number(item.amount) || 0), 0);
    setFeeStructure((prev) => ({ ...prev, totalFee: sum }));
    toast.success(`Total fee set to ₹${sum.toLocaleString("en-IN")}`);
  };

  const handleAddInstallment = () => {
    const count = feeStructure.installments.length + 1;
    const suffix = count === 1 ? "st" : count === 2 ? "nd" : count === 3 ? "rd" : "th";
    setFeeStructure((prev) => ({
      ...prev,
      installments: [
        ...prev.installments,
        {
          id: `inst-${Date.now()}`,
          name: `${count}${suffix} Installment`,
          amount: 25000,
          dueDate: "2026-08-15",
        },
      ],
    }));
  };

  const handleRemoveInstallment = (index: number) => {
    setFeeStructure((prev) => ({
      ...prev,
      installments: prev.installments.filter((_, i) => i !== index),
    }));
  };

  const handleApplyPreset = (type: "1" | "2" | "3" | "4") => {
    const total = Number(feeStructure.totalFee) || 0;
    if (type === "1") {
      setFeeStructure((prev) => ({
        ...prev,
        installments: [
          { id: `inst-${Date.now()}`, name: "Full Payment (100%)", amount: total, dueDate: "2026-06-15" },
        ],
      }));
    } else if (type === "2") {
      const half = Math.round(total / 2);
      setFeeStructure((prev) => ({
        ...prev,
        installments: [
          { id: `inst-${Date.now()}-1`, name: "1st Installment (50%)", amount: half, dueDate: "2026-06-15" },
          { id: `inst-${Date.now()}-2`, name: "2nd Installment (50%)", amount: total - half, dueDate: "2026-11-15" },
        ],
      }));
    } else if (type === "3") {
      const p1 = Math.round(total * 0.4);
      const p2 = Math.round(total * 0.3);
      const p3 = total - p1 - p2;
      setFeeStructure((prev) => ({
        ...prev,
        installments: [
          { id: `inst-${Date.now()}-1`, name: "1st Installment (40%)", amount: p1, dueDate: "2026-06-15" },
          { id: `inst-${Date.now()}-2`, name: "2nd Installment (30%)", amount: p2, dueDate: "2026-10-15" },
          { id: `inst-${Date.now()}-3`, name: "3rd Installment (30%)", amount: p3, dueDate: "2027-02-15" },
        ],
      }));
    } else if (type === "4") {
      const q = Math.round(total / 4);
      setFeeStructure((prev) => ({
        ...prev,
        installments: [
          { id: `inst-${Date.now()}-1`, name: "Quarter 1 (25%)", amount: q, dueDate: "2026-06-15" },
          { id: `inst-${Date.now()}-2`, name: "Quarter 2 (25%)", amount: q, dueDate: "2026-09-15" },
          { id: `inst-${Date.now()}-3`, name: "Quarter 3 (25%)", amount: q, dueDate: "2026-12-15" },
          { id: `inst-${Date.now()}-4`, name: "Quarter 4 (25%)", amount: total - q * 3, dueDate: "2027-03-15" },
        ],
      }));
    }
  };

  // Submit Wizard
  const handleSaveOrPublish = async (isDraft: boolean) => {
    if (!validateStep1()) {
      setCurrentStep(1);
      return;
    }

    setSaving(true);
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };

      const payload = {
        course: {
          ...courseData,
          academicYear: academicYear.academicYear,
        },
        specializations: courseData.noSpecializationRequired ? [] : specializations,
        academicYear,
        batches: [],
        feeStructure,
        isDraft,
        branch: selectedBranch || "All Branches",
      };

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/masters/courses/setup-wizard`, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      });

      const json = await res.json().catch(() => null);

      if (res.ok && json?.success) {
        toast.success(
          isDraft
            ? "Course saved as Draft successfully."
            : "Course setup published and live in directory!"
        );
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("crm_masters_updated"));
        }
        onSuccess(json.data);
        onClose();
      } else {
        throw new Error(json?.message || "Failed to save course configuration");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to complete course wizard");
    } finally {
      setSaving(false);
    }
  };

  // Evaluation for Step 5 Review
  const isDegree = ["mba", "mca", "b.com", "bcom", "m.com", "mcom", "bba", "bca"].some(
    (deg) => courseData.name.toLowerCase().includes(deg) || courseData.code.toLowerCase().includes(deg)
  );
  const hasFee = Number(feeStructure.totalFee) > 0;
  const willBeReady = hasFee;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 z-50 animate-in fade-in duration-150">
      <div className="bg-card border border-border w-full max-w-3xl max-h-[94vh] flex flex-col rounded-3xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-border bg-muted/20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-600/20">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-foreground">
                Course Setup Wizard
              </h2>
              <p className="text-xs text-muted-foreground">
                Configure course, specializations, sessions & fee structure
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-muted rounded-full text-muted-foreground hover:text-foreground transition-all"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Step Progress Chips */}
        <div className="px-5 py-3 border-b border-border bg-background/80 overflow-x-auto scrollbar-none flex items-center justify-between gap-2 text-xs font-bold">
          {[
            { step: 1, label: "Basic Details", icon: BookOpen },
            { step: 2, label: "Specializations", icon: GraduationCap },
            { step: 3, label: "Academic Year", icon: Calendar },
            { step: 4, label: "Fee Structure", icon: CreditCard },
            { step: 5, label: "Review & Publish", icon: CheckCircle },
          ].map((item) => {
            const Icon = item.icon;
            const isCompleted = currentStep > item.step;
            const isCurrent = currentStep === item.step;
            return (
              <button
                key={item.step}
                type="button"
                onClick={() => {
                  if (item.step < currentStep || validateStep1()) {
                    setCurrentStep(item.step as WizardStep);
                  }
                }}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-xl whitespace-nowrap transition-all",
                  isCurrent
                    ? "bg-indigo-600 text-white shadow-sm"
                    : isCompleted
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                    : "text-muted-foreground hover:bg-muted"
                )}
              >
                {isCompleted ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <Icon className="h-3.5 w-3.5" />
                )}
                <span>
                  {item.step}. {item.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Step Content Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5 text-xs">
          {/* STEP 1: BASIC DETAILS */}
          {currentStep === 1 && (
            <div className="space-y-4">
              <div className="bg-blue-500/10 border border-blue-500/20 p-3.5 rounded-2xl flex items-start gap-2.5">
                <Info className="h-4 w-4 text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" />
                <p className="text-muted-foreground font-medium">
                  Define the core course identity. Course codes must be unique within your branch.
                </p>
              </div>

              <div className="space-y-1">
                <label className="font-extrabold text-foreground">Course Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Master of Business Administration (MBA)"
                  value={courseData.name}
                  onChange={(e) => setCourseData({ ...courseData, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-input bg-background font-semibold text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-extrabold text-foreground">Course Code *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. MBA"
                    value={courseData.code}
                    onChange={(e) => setCourseData({ ...courseData, code: e.target.value.toUpperCase() })}
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-input bg-background font-mono font-bold text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-extrabold text-foreground">Program Type</label>
                  <select
                    value={courseData.programType}
                    onChange={(e) => {
                      const newPt = e.target.value;
                      const isVoc = newPt.toLowerCase().includes("vocational");
                      setCourseData({
                        ...courseData,
                        programType: newPt,
                        noSpecializationRequired: isVoc ? true : courseData.noSpecializationRequired,
                        duration: isVoc && courseData.duration === "2 Years" ? "6 Months" : courseData.duration,
                      });
                    }}
                    className="w-full px-3 py-2.5 rounded-2xl border border-input bg-background font-bold text-xs"
                  >
                    {(programTypes && programTypes.length > 0
                      ? programTypes
                      : [
                          { id: "ug", name: "Undergraduate (UG)" },
                          { id: "pg", name: "Postgraduate (PG)" },
                          { id: "voc", name: "Vocational Courses" },
                        ]
                    ).map((pt: any) => (
                      <option key={pt.id || pt.name} value={pt.name}>
                        {pt.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-extrabold text-foreground">Duration</label>
                  <input
                    type="text"
                    placeholder="e.g. 2 Years, 3 Years, 6 Months"
                    value={courseData.duration}
                    onChange={(e) => setCourseData({ ...courseData, duration: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-input bg-background font-semibold text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-extrabold text-foreground">Status</label>
                  <select
                    value={courseData.status}
                    onChange={(e) => setCourseData({ ...courseData, status: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-2xl border border-input bg-background font-bold text-xs"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-extrabold text-foreground">Course Description</label>
                <textarea
                  rows={3}
                  placeholder="Overview of syllabus, prerequisites, and program objectives..."
                  value={courseData.description}
                  onChange={(e) => setCourseData({ ...courseData, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-input bg-background font-semibold text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="font-extrabold text-foreground">Branch Scope</label>
                <input
                  type="text"
                  readOnly
                  value={courseData.branch}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-input bg-muted text-muted-foreground font-bold cursor-not-allowed text-xs"
                />
              </div>
            </div>
          )}

          {/* STEP 2: SPECIALIZATIONS */}
          {currentStep === 2 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3 bg-muted/40 p-3.5 rounded-2xl border border-border flex-wrap">
                <div>
                  <h4 className="font-extrabold text-foreground">Specializations Configuration</h4>
                  <p className="text-muted-foreground text-[11px]">
                    Define elective streams or concentration tracks for {courseData.name || "this course"}
                  </p>
                </div>
                <label className="flex items-center gap-2 cursor-pointer font-bold select-none text-[11px]">
                  <input
                    type="checkbox"
                    checked={courseData.noSpecializationRequired}
                    onChange={(e) =>
                      setCourseData({ ...courseData, noSpecializationRequired: e.target.checked })
                    }
                    className="rounded border-input text-blue-600 focus:ring-indigo-500 h-4 w-4"
                  />
                  <span>No Specialization Needed (Single Track)</span>
                </label>
              </div>

              {!courseData.noSpecializationRequired && (
                <>
                  {/* Add New Specialization Input Bar */}
                  <div className="bg-card border border-border p-3.5 rounded-2xl space-y-2">
                    <span className="font-extrabold text-foreground text-[11px]">Add Specialization Track</span>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                      <input
                        type="text"
                        placeholder="Track Name (e.g. Finance, Data Science)"
                        value={newSpecName}
                        onChange={(e) => setNewSpecName(e.target.value)}
                        className="sm:col-span-6 px-3 py-1.5 rounded-xl border border-input bg-background font-semibold"
                      />
                      <input
                        type="text"
                        placeholder="Code (e.g. FIN, DS)"
                        value={newSpecCode}
                        onChange={(e) => setNewSpecCode(e.target.value.toUpperCase())}
                        className="sm:col-span-3 px-3 py-1.5 rounded-xl border border-input bg-background font-mono font-bold"
                      />
                      <button
                        type="button"
                        onClick={handleAddSpecialization}
                        className="sm:col-span-3 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold flex items-center justify-center gap-1 shadow-sm"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add Track
                      </button>
                    </div>
                  </div>

                  {/* Configured Specializations List */}
                  <div className="space-y-2">
                    <span className="font-extrabold text-foreground text-[11px]">
                      Configured Tracks ({specializations.length})
                    </span>
                    {specializations.length === 0 ? (
                      <div className="text-center py-6 border border-dashed border-border rounded-2xl text-muted-foreground">
                        No specializations added yet. Add above or skip if single core track.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
                        {specializations.map((spec, index) => (
                          <div
                            key={spec.id || index}
                            className="flex items-center justify-between p-2.5 rounded-xl bg-muted/30 border border-border font-semibold"
                          >
                            <div>
                              <p className="font-bold text-foreground">{spec.name}</p>
                              <span className="text-[10px] font-mono text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                                {spec.code}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveSpecialization(index)}
                              className="p-1 text-rose-500 hover:bg-rose-500/10 rounded-lg"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {/* STEP 3: ACADEMIC YEAR */}
          {currentStep === 3 && (
            <div className="space-y-4">
              <div className="bg-muted/40 p-3.5 rounded-2xl border border-border">
                <h4 className="font-extrabold text-foreground">Academic Session & Cycle</h4>
                <p className="text-muted-foreground text-[11px]">
                  Link this course to an academic cycle or active session
                </p>
              </div>

              <div className="space-y-1">
                <label className="font-extrabold text-foreground">Select Academic Year *</label>
                <select
                  value={academicYear.academicYear}
                  onChange={(e) => {
                    const selVal = e.target.value;
                    const sel = existingAcademicYears.find((y) => (y.academicYear || y.name) === selVal);
                    if (sel) {
                      setAcademicYear({
                        academicYear: sel.academicYear || sel.name || selVal,
                        startDate: sel.startDate || "2026-06-01",
                        endDate: sel.endDate || "2027-05-31",
                        isCurrent: Boolean(sel.isCurrent),
                      });
                    } else {
                      setAcademicYear((prev) => ({ ...prev, academicYear: selVal }));
                    }
                  }}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-input bg-background font-bold text-xs"
                >
                  {existingAcademicYears.length > 0 ? (
                    existingAcademicYears.map((ay) => {
                      const yr = ay.academicYear || ay.name;
                      return (
                        <option key={ay.id || yr} value={yr}>
                          {yr} {ay.isCurrent ? "★ (Active Current Year)" : ""}
                        </option>
                      );
                    })
                  ) : (
                    <option value="" disabled>No Academic Years configured in Masters</option>
                  )}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-extrabold text-foreground">Session Start Date</label>
                  <input
                    type="date"
                    value={academicYear.startDate}
                    onChange={(e) => setAcademicYear({ ...academicYear, startDate: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-2xl border border-input bg-background font-semibold"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-extrabold text-foreground">Session End Date</label>
                  <input
                    type="date"
                    value={academicYear.endDate}
                    onChange={(e) => setAcademicYear({ ...academicYear, endDate: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-2xl border border-input bg-background font-semibold"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="wizardCurrentYear"
                  checked={academicYear.isCurrent}
                  onChange={(e) => setAcademicYear({ ...academicYear, isCurrent: e.target.checked })}
                  className="rounded border-input text-blue-600 focus:ring-indigo-500 h-4 w-4"
                />
                <label htmlFor="wizardCurrentYear" className="font-bold text-xs cursor-pointer select-none">
                  Mark as primary active session for new admissions
                </label>
              </div>
            </div>
          )}

          {/* STEP 4: FEE STRUCTURE */}
          {currentStep === 4 && (
            <div className="space-y-4">
              <div className="bg-muted/40 p-3.5 rounded-2xl border border-border">
                <h4 className="font-extrabold text-foreground">Fee Structure & Installment Schedule</h4>
                <p className="text-muted-foreground text-[11px]">
                  Specify tuition, admission charges, and payment installments
                </p>
              </div>

              <div className="bg-blue-500/10 border border-blue-500/20 p-4 rounded-2xl flex items-center justify-between flex-wrap gap-3">
                <div>
                  <span className="font-bold text-blue-600 dark:text-blue-400">Total Program Fee</span>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xl font-black text-blue-600 dark:text-blue-400">
                      ₹{Number(feeStructure.totalFee).toLocaleString("en-IN")}
                    </span>
                    <button
                      type="button"
                      onClick={handleAutoSumFee}
                      className="text-[10px] bg-indigo-600 text-white font-bold px-2 py-0.5 rounded-lg hover:bg-indigo-700"
                    >
                      Sum Components
                    </button>
                  </div>
                </div>
                <input
                  type="number"
                  min={0}
                  value={feeStructure.totalFee}
                  onChange={(e) =>
                    setFeeStructure({ ...feeStructure, totalFee: Number(e.target.value) })
                  }
                  className="w-36 px-3 py-1.5 rounded-xl border border-input bg-background font-black text-sm text-right"
                />
              </div>

              {/* Fee Items */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-foreground text-[11px]">Fee Breakdown Items</span>
                  <button
                    type="button"
                    onClick={handleAddFeeItem}
                    className="text-[11px] font-bold text-blue-600 hover:underline flex items-center gap-1"
                  >
                    <Plus className="h-3 w-3" /> Add Component
                  </button>
                </div>
                <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                  {feeStructure.feeItems.map((fi, idx) => (
                    <div
                      key={fi.id || idx}
                      className="flex items-center gap-2 bg-muted/40 p-2 rounded-xl border border-border"
                    >
                      <input
                        type="text"
                        value={fi.name}
                        onChange={(e) => {
                          const updated = [...feeStructure.feeItems];
                          updated[idx] = { ...updated[idx], name: e.target.value };
                          setFeeStructure({ ...feeStructure, feeItems: updated });
                        }}
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-input bg-background text-xs font-semibold"
                      />
                      <div className="relative w-32">
                        <span className="absolute left-2 top-1.5 text-xs text-muted-foreground font-bold">₹</span>
                        <input
                          type="number"
                          min={0}
                          value={fi.amount}
                          onChange={(e) => {
                            const updated = [...feeStructure.feeItems];
                            updated[idx] = { ...updated[idx], amount: Number(e.target.value) };
                            setFeeStructure({ ...feeStructure, feeItems: updated });
                          }}
                          className="w-full pl-6 pr-2 py-1.5 rounded-lg border border-input bg-background text-xs font-bold"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveFeeItem(idx)}
                        className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded-lg"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Installments */}
              <div className="space-y-2 pt-2 border-t border-border">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-foreground text-[11px]">Installment Schedule</span>
                  <button
                    type="button"
                    onClick={handleAddInstallment}
                    className="text-[11px] font-bold text-blue-600 hover:underline flex items-center gap-1"
                  >
                    <Plus className="h-3 w-3" /> Add Installment
                  </button>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] text-muted-foreground font-bold">Presets:</span>
                  <button
                    type="button"
                    onClick={() => handleApplyPreset("1")}
                    className="px-2 py-0.5 rounded-lg bg-muted text-[10px] font-bold hover:bg-muted/80"
                  >
                    100% Full
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplyPreset("2")}
                    className="px-2 py-0.5 rounded-lg bg-muted text-[10px] font-bold hover:bg-muted/80"
                  >
                    50 / 50
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplyPreset("3")}
                    className="px-2 py-0.5 rounded-lg bg-muted text-[10px] font-bold hover:bg-muted/80"
                  >
                    40 / 30 / 30
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplyPreset("4")}
                    className="px-2 py-0.5 rounded-lg bg-muted text-[10px] font-bold hover:bg-muted/80"
                  >
                    Quarterly
                  </button>
                </div>

                <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                  {feeStructure.installments.map((inst, idx) => (
                    <div
                      key={inst.id || idx}
                      className="grid grid-cols-12 gap-2 bg-muted/40 p-2 rounded-xl border border-border items-center"
                    >
                      <input
                        type="text"
                        value={inst.name}
                        onChange={(e) => {
                          const updated = [...feeStructure.installments];
                          updated[idx] = { ...updated[idx], name: e.target.value };
                          setFeeStructure({ ...feeStructure, installments: updated });
                        }}
                        className="col-span-5 px-2.5 py-1.5 rounded-lg border border-input bg-background text-xs font-semibold"
                      />
                      <input
                        type="date"
                        value={inst.dueDate || ""}
                        onChange={(e) => {
                          const updated = [...feeStructure.installments];
                          updated[idx] = { ...updated[idx], dueDate: e.target.value };
                          setFeeStructure({ ...feeStructure, installments: updated });
                        }}
                        className="col-span-3 px-2 py-1.5 rounded-lg border border-input bg-background text-[11px] font-medium"
                      />
                      <div className="relative col-span-3">
                        <span className="absolute left-2 top-1.5 text-xs text-muted-foreground font-bold">₹</span>
                        <input
                          type="number"
                          min={0}
                          value={inst.amount}
                          onChange={(e) => {
                            const updated = [...feeStructure.installments];
                            updated[idx] = { ...updated[idx], amount: Number(e.target.value) };
                            setFeeStructure({ ...feeStructure, installments: updated });
                          }}
                          className="w-full pl-6 pr-2 py-1.5 rounded-lg border border-input bg-background text-xs font-bold text-emerald-600 dark:text-emerald-400"
                        />
                      </div>
                      <div className="col-span-1 flex justify-center">
                        <button
                          type="button"
                          onClick={() => handleRemoveInstallment(idx)}
                          className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded-lg"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Validation Banner */}
                {(() => {
                  const instSum = feeStructure.installments.reduce(
                    (acc, item) => acc + (Number(item.amount) || 0),
                    0
                  );
                  const diff = Number(feeStructure.totalFee) - instSum;
                  return (
                    <div
                      className={cn(
                        "text-[11px] font-bold p-2.5 rounded-xl flex items-center justify-between",
                        diff === 0
                          ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                          : "bg-amber-500/10 text-amber-600 border border-amber-500/20"
                      )}
                    >
                      <span>Installments Sum: ₹{instSum.toLocaleString("en-IN")}</span>
                      <span>
                        {diff === 0
                          ? "✓ Perfectly Balanced"
                          : diff > 0
                          ? `Remaining: ₹${diff.toLocaleString("en-IN")}`
                          : `Exceeds by: ₹${Math.abs(diff).toLocaleString("en-IN")}`}
                      </span>
                    </div>
                  );
                })()}
              </div>
            </div>
          )}

          {/* STEP 5: REVIEW & PUBLISH */}
          {currentStep === 5 && (
            <div className="space-y-4">
              <div
                className={cn(
                  "p-4 rounded-2xl border flex items-center justify-between flex-wrap gap-2",
                  willBeReady
                    ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-700 dark:text-emerald-300"
                    : "bg-amber-500/10 border-amber-500/20 text-amber-700 dark:text-amber-300"
                )}
              >
                <div className="flex items-center gap-2">
                  {willBeReady ? (
                    <CheckCircle className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                  )}
                  <div>
                    <h4 className="font-extrabold text-sm">
                      Configuration Status: {willBeReady ? "Ready to Publish" : "Setup Incomplete"}
                    </h4>
                    <p className="text-[11px] opacity-90">
                      {willBeReady
                        ? "All academic components configured. The course is ready for full admissions."
                        : "Some optional steps were skipped. You can still publish or save as Draft."}
                    </p>
                  </div>
                </div>
                <span
                  className={cn(
                    "px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider",
                    willBeReady ? "bg-emerald-600 text-white" : "bg-amber-600 text-white"
                  )}
                >
                  {willBeReady ? "READY" : "INCOMPLETE"}
                </span>
              </div>

              {/* Review Sections Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Course Details Card */}
                <div className="bg-card border border-border p-3.5 rounded-2xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-foreground text-[11px]">Basic Details</span>
                    <button
                      type="button"
                      onClick={() => setCurrentStep(1)}
                      className="text-blue-600 text-[10px] font-bold hover:underline"
                    >
                      Edit
                    </button>
                  </div>
                  <p className="font-bold text-sm text-foreground">{courseData.name}</p>
                  <p className="text-muted-foreground text-[11px]">
                    Code: <span className="font-mono font-bold text-foreground">{courseData.code}</span> •{" "}
                    {courseData.programType || "Program"} • {courseData.duration}
                  </p>
                </div>

                {/* Specializations Card */}
                <div className="bg-card border border-border p-3.5 rounded-2xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-foreground text-[11px]">Specializations</span>
                    <button
                      type="button"
                      onClick={() => setCurrentStep(2)}
                      className="text-blue-600 text-[10px] font-bold hover:underline"
                    >
                      Edit
                    </button>
                  </div>
                  <p className="font-bold text-sm text-foreground">
                    {courseData.noSpecializationRequired
                      ? "None (Core Program)"
                      : `${specializations.length} Track(s) Configured`}
                  </p>
                  <p className="text-muted-foreground text-[11px]">
                    {specializations.map((s) => s.name).join(", ") || "Single Core Track"}
                  </p>
                </div>

                {/* Academic Year Card */}
                <div className="bg-card border border-border p-3.5 rounded-2xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-foreground text-[11px]">Academic Session</span>
                    <button
                      type="button"
                      onClick={() => setCurrentStep(3)}
                      className="text-blue-600 text-[10px] font-bold hover:underline"
                    >
                      Edit
                    </button>
                  </div>
                  <p className="font-bold text-sm text-foreground">
                    {academicYear.academicYear} {academicYear.isCurrent ? "(Primary Active Session)" : ""}
                  </p>
                  <p className="text-muted-foreground text-[11px]">
                    Cycle: {academicYear.startDate} to {academicYear.endDate}
                  </p>
                </div>

                {/* Fee Structure Card */}
                <div className="bg-card border border-border p-3.5 rounded-2xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-foreground text-[11px]">Fee Configuration</span>
                    <button
                      type="button"
                      onClick={() => setCurrentStep(4)}
                      className="text-blue-600 text-[10px] font-bold hover:underline"
                    >
                      Edit
                    </button>
                  </div>
                  <p className="font-bold text-sm text-emerald-600 dark:text-emerald-400">
                    Total: ₹{Number(feeStructure.totalFee).toLocaleString("en-IN")}
                  </p>
                  <p className="text-muted-foreground text-[11px]">
                    {feeStructure.feeItems.length} Fee Component(s) • {feeStructure.installments.length} Installment(s)
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Navigation Bar */}
        <div className="p-4 border-t border-border bg-muted/20 flex items-center justify-between gap-3 flex-wrap">
          <div>
            {currentStep > 1 && (
              <button
                type="button"
                onClick={() => setCurrentStep((prev) => (prev - 1) as WizardStep)}
                className="px-4 py-2 rounded-2xl bg-muted hover:bg-muted/80 text-foreground font-bold text-xs flex items-center gap-1.5 transition-all"
              >
                <ChevronLeft className="h-4 w-4" /> Back
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Save as Draft Button (Always accessible) */}
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSaveOrPublish(true)}
              className="px-4 py-2 rounded-2xl border border-input bg-background hover:bg-muted font-bold text-xs flex items-center gap-1.5 transition-all"
            >
              <Save className="h-4 w-4" /> Save as Draft
            </button>

            {/* Step navigation / Final Publish */}
            {currentStep < 5 ? (
              <button
                type="button"
                onClick={() => {
                  if (currentStep === 1 && !validateStep1()) return;
                  setCurrentStep((prev) => (prev + 1) as WizardStep);
                }}
                className="px-5 py-2 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-indigo-600/20 transition-all"
              >
                Continue <ChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSaveOrPublish(false)}
                className="px-6 py-2 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-emerald-600/20 transition-all"
              >
                <CheckCircle className="h-4 w-4" /> {saving ? "Publishing..." : "Publish Course Setup"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
