import React, { useState, useEffect } from "react";
import { X, User, Mail, Phone, BookOpen, GraduationCap, UserCheck, Flame, Building2, FileText, CheckCircle2, FileSpreadsheet, UploadCloud, MapPin, Calendar, Lock } from "lucide-react";
import { LeadRecord } from "@/mock/lead-mock";
import { useSystemUsers } from "@/lib/use-system-users";
import { useSystemBranches } from "@/lib/use-system-branches";
import { useCRMStore } from "@/store/use-crm-store";
import { getUserRoleClassification, hasActionPermission } from "@/lib/use-permissions";
import { toast } from "sonner";
import {
  fetchAllAcademicMasters,
  getStoredCourses,
  getStoredSpecializations,
  getStoredAcademicBatches,
  getStoredAcademicBatchObjects,
  getStoredLeadSources,
  fetchAcademicBatchesList,
  isCourseMatching,
  CourseMaster,
  SpecializationMaster,
  AcademicBatchMaster,
  LeadSourceMaster,
} from "@/lib/academic-masters-utils";
import { trackSystemActivity } from "@/lib/activity-tracker";

interface AddLeadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (lead: Partial<LeadRecord>) => void;
  initialLead?: LeadRecord | null;
  onSwitchToBulkImport?: () => void;
}

export function AddLeadModal({ isOpen, onClose, onSave, initialLead, onSwitchToBulkImport }: AddLeadModalProps) {
  const { assignableUsers } = useSystemUsers();
  const { branches } = useSystemBranches();
  const [allMasterBatches, setAllMasterBatches] = useState<AcademicBatchMaster[]>(() =>
    getStoredAcademicBatchObjects()
  );
  const [masterCourses, setMasterCourses] = useState<CourseMaster[]>(() => getStoredCourses());
  const [masterSpecializations, setMasterSpecializations] = useState<SpecializationMaster[]>(() =>
    getStoredSpecializations()
  );
  const [masterLeadSources, setMasterLeadSources] = useState<LeadSourceMaster[]>(() => getStoredLeadSources());

  useEffect(() => {
    const fetchMasters = async () => {
      try {
        const data = await fetchAllAcademicMasters();
        if (data) {
          if (data.courses?.length) setMasterCourses(data.courses);
          if (data.specializations?.length) setMasterSpecializations(data.specializations);
          if (data.batches?.length) setAllMasterBatches(data.batches);
          if (data.leadSources?.length) setMasterLeadSources(data.leadSources);
        }
      } catch (e) {
        console.warn("Failed fetching masters in add-lead-modal:", e);
      }
    };
    fetchMasters();

    const handleUpdate = () => {
      setMasterCourses(getStoredCourses());
      setMasterSpecializations(getStoredSpecializations());
      setAllMasterBatches(getStoredAcademicBatchObjects());
      setMasterLeadSources(getStoredLeadSources());
    };
    window.addEventListener("crm_masters_updated", handleUpdate);
    return () => window.removeEventListener("crm_masters_updated", handleUpdate);
  }, []);

  const user = useCRMStore((state) => state.user);
  const activePanel = useCRMStore((state) => state.activePanel);
  const roleClass = getUserRoleClassification(user, activePanel);
  const isSuperAdmin = roleClass.isSuperAdmin;
  const isBranchAdmin = roleClass.isBranchAdmin;
  const canAssignTelecaller = roleClass.isAdmin;
  const canImportLeads =
    roleClass.isAdmin &&
    (hasActionPermission(user, "leads.import") || hasActionPermission(user, "leads.bulk_add"));
  const isEditing = Boolean(initialLead);
  const isPersonalOnlyEdit = isEditing && !isSuperAdmin && !isBranchAdmin;
  
  const resolvedBranch = user?.branchName || user?.branch || user?.branchId || (user?.branchId ? branches.find((b: any) => b.id === user.branchId)?.name : "") || "V-TECH SOLUTIONS";
  const userBranchName = resolvedBranch;

  const [formData, setFormData] = useState<any>({
    studentName: "",
    email: "",
    mobile: "",
    fatherName: "" as any,
    motherName: "" as any,
    dateOfBirth: "" as any,
    gender: "" as any,
    address: "" as any,
    whatsapp: "" as any,
    leadSource: "" as any,
    interestedCourse: "" as any,
    specialization: "" as any,
    batch: "",
    preferredBatch: "",
    assignedTo: "",
    followUpDate: "",
    status: "" as any,
    priority: "" as any,
    branch: isSuperAdmin ? "" : userBranchName,
    notes: ""
  });

  useEffect(() => {
    if (isOpen) {
      if (initialLead) {
        setFormData({
          ...initialLead,
          studentName: initialLead.studentName || "",
          email: initialLead.email || "",
          mobile: initialLead.mobile || "",
          fatherName: (initialLead as any).fatherName || (initialLead as any).parentName || "",
          motherName: (initialLead as any).motherName || "",
          whatsapp: (initialLead as any).whatsapp || initialLead.mobile || "",
          dateOfBirth: (initialLead as any).dateOfBirth || (initialLead as any).dob || "",
          gender: (initialLead as any).gender || "",
          address: (initialLead as any).address || "",
          leadSource: initialLead.leadSource || "",
          interestedCourse: initialLead.interestedCourse || "",
          specialization: (initialLead as any).specialization || "",
          batch: (initialLead as any).preferredBatch || (initialLead as any).batch || "",
          preferredBatch: (initialLead as any).preferredBatch || (initialLead as any).batch || "",
          assignedTo: initialLead.assignedTo || "Unassigned",
          followUpDate: initialLead.followUpDate || "",
          status: initialLead.status || "Open",
          priority: initialLead.priority || "Medium",
          branch: initialLead.branch || userBranchName,
          notes: initialLead.notes || ""
        });
      } else {
        setFormData({
          studentName: "",
          email: "",
          mobile: "",
          fatherName: "",
          motherName: "",
          dateOfBirth: "",
          gender: "",
          address: "",
          whatsapp: "",
          leadSource: "",
          interestedCourse: "",
          specialization: "",
          batch: "",
          preferredBatch: "",
          assignedTo: "",
          followUpDate: "",
          status: "Open",
          priority: "Medium",
          branch: isSuperAdmin ? "" : userBranchName,
          notes: ""
        });
      }
    } else {
      setFormData({
        studentName: "",
        email: "",
        mobile: "",
        fatherName: "",
        dateOfBirth: "",
        gender: "",
        address: "",
        whatsapp: "",
        leadSource: "",
        interestedCourse: "",
        specialization: "",
        batch: "",
        preferredBatch: "",
        assignedTo: "",
        followUpDate: "",
        status: "Open",
        priority: "Medium",
        branch: userBranchName,
        notes: ""
      });
    }
  }, [isOpen, initialLead, masterLeadSources]);

  const availableSpecializations = React.useMemo(() => {
    const course = (formData.interestedCourse || "").trim();
    if (!course) return [];
    const matched = masterSpecializations.filter((s) => isCourseMatching(s.course, course));
    return Array.from(new Set(matched.map((s) => s.name).filter(Boolean) as string[]));
  }, [masterSpecializations, formData.interestedCourse]);

  const batchOptions = React.useMemo(() => {
    const course = formData.interestedCourse;
    const activeBatches = allMasterBatches.filter(
      (b) => (b.status || "Active").toLowerCase() === "active"
    );
    if (activeBatches.length === 0) return [];
    const matched = activeBatches.filter((b) => isCourseMatching(b.course, course));
    return Array.from(new Set(matched.map((b) => b.name || b.code).filter(Boolean) as string[]));
  }, [allMasterBatches, formData.interestedCourse]);

  // Synchronize formData.batch if current batch is not in batchOptions (never auto-select default batch)
  useEffect(() => {
    if (formData.batch && !batchOptions.includes(formData.batch)) {
      setFormData((prev: any) => ({
        ...prev,
        batch: "",
        preferredBatch: "",
      }));
    }
  }, [batchOptions, formData.batch]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanMobile = (formData.mobile || "").replace(/\D/g, "");

    if (!formData.studentName?.trim()) {
      toast.error("Please enter Student Name");
      return;
    }
    if (!cleanMobile) {
      toast.error("Please enter Contact Number");
      return;
    }
    if (cleanMobile.length < 10) {
      toast.error("Contact number must be a valid 10-digit mobile number");
      return;
    }

    if ((formData as any).dateOfBirth) {
      const today = new Date().toISOString().split("T")[0];
      if ((formData as any).dateOfBirth > today) {
        toast.error("Date of Birth cannot be a future date");
        return;
      }
    }

    const defaultAssigned = initialLead
      ? (initialLead.assignedTo || "Unassigned")
      : "Unassigned";

    const chosenAssignee = (formData.assignedTo && formData.assignedTo.trim() !== "" && formData.assignedTo !== "Unassigned")
      ? formData.assignedTo.trim()
      : defaultAssigned;

    const chosenUserObj = assignableUsers.find((u) => u.name === chosenAssignee || u.id === chosenAssignee);
    const isCounselorRole = (chosenUserObj?.role || "").toLowerCase().includes("counsel");

    const cleanCourse = formData.interestedCourse && formData.interestedCourse.trim() !== ""
      ? formData.interestedCourse.trim()
      : "-";
    const cleanBatch = formData.batch && formData.batch.trim() !== ""
      ? formData.batch.trim()
      : "-";
    const cleanSource = formData.leadSource && formData.leadSource.trim() !== ""
      ? formData.leadSource.trim()
      : "-";

    const matchedCourseObj = masterCourses.find((c) => isCourseMatching(c.name, cleanCourse) || isCourseMatching(c.code, cleanCourse));
    const detectedProgram = matchedCourseObj?.programType || matchedCourseObj?.program || (formData as any).program || "";

    const leadToSave: Partial<LeadRecord> = {
      ...formData,
      fatherName: (formData as any).fatherName || (formData as any).parentName || "",
      motherName: (formData as any).motherName || "",
      parentName: (formData as any).fatherName || (formData as any).motherName || (formData as any).parentName || "",
      interestedCourse: cleanCourse as any,
      course: cleanCourse as any,
      program: detectedProgram,
      specialization: (formData.specialization || "").trim(),
      batch: cleanBatch,
      preferredBatch: formData.preferredBatch && formData.preferredBatch.trim() !== "" ? formData.preferredBatch.trim() : cleanBatch,
      leadSource: cleanSource as any,
      assignedTo: chosenAssignee,
      telecaller: (chosenAssignee !== "Unassigned" && !isCounselorRole) ? chosenAssignee : "Unassigned",
      assignedTelecaller: (chosenAssignee !== "Unassigned" && !isCounselorRole) ? chosenAssignee : "Unassigned",
      counselor: isCounselorRole ? chosenAssignee : ((formData.counselor && formData.counselor !== "Unassigned") ? formData.counselor : "Unassigned"),
      status: (formData.status || "Open") as any,
      priority: (formData.priority || "Medium") as any,
      branch: formData.branch || userBranchName,
      branchId: user?.branchId || (initialLead as any)?.branchId,
      organizationId: user?.organizationId || (initialLead as any)?.organizationId || "5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3",
      id: initialLead?.id || `lead-${Date.now()}`,
      leadId: initialLead?.leadId || `LEAD-${Math.floor(1000 + Math.random() * 9000)}`,
      createdDate: initialLead?.createdDate || new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
    };

    onSave(leadToSave);

    trackSystemActivity({
      action: initialLead ? "UPDATE" : "CREATE",
      entity: "Lead",
      description: initialLead
        ? `Updated details for lead ${leadToSave.studentName} (${leadToSave.leadId})`
        : `Created new student inquiry lead for ${leadToSave.studentName} (${leadToSave.leadId})`,
      details: `Course: ${leadToSave.interestedCourse || 'N/A'} • Source: ${leadToSave.leadSource || 'N/A'} • Assigned to: ${leadToSave.assignedTo || 'Unassigned'}`,
      branchName: leadToSave.branch || userBranchName || "V-TECH SOLUTIONS",
    });

    toast.success(initialLead ? "Lead details updated successfully!" : "New lead added successfully!");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-100 w-full max-w-2xl flex flex-col overflow-hidden max-h-[90vh] transform transition-all animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-purple-600/20 text-purple-400 flex items-center justify-center border border-purple-500/30">
              <User className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold tracking-tight">
                {initialLead
                  ? isPersonalOnlyEdit
                    ? "Edit Personal Details"
                    : "Edit Lead Details"
                  : "Add New Student Lead"}
              </h3>
              <p className="text-xs text-slate-400 font-normal">
                {initialLead
                  ? isPersonalOnlyEdit
                    ? `Updating personal contact info for ${initialLead.studentName} (${initialLead.leadId})`
                    : `Updating lead ${initialLead.leadId}`
                  : "Enter information to create a new lead entry"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white hover:bg-slate-800 p-1.5 rounded-lg transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mode Selector Header Bar */}
        {!initialLead && canImportLeads && onSwitchToBulkImport && (
          <div className="bg-slate-100 px-6 py-2.5 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-white text-indigo-600 shadow-2xs border border-slate-200 cursor-pointer"
              >
                Manual Single Entry
              </button>
              <button
                type="button"
                onClick={onSwitchToBulkImport}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 transition flex items-center gap-1.5 cursor-pointer"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" /> Bulk Import (Excel / CSV / PDF)
              </button>
            </div>
            <span className="text-[11px] text-slate-400 font-medium hidden sm:inline">
              Need to upload 10+ students? Use Bulk Import
            </span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden"><div className="overflow-y-auto flex-1 p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Student Name */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Student Name <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  placeholder="e.g. Rohan Sharma"
                  value={formData.studentName || ""}
                  onChange={(e) => setFormData({ ...formData, studentName: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-2xs"
                />
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
              </div>
            </div>

            {/* Father Name */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Father Name
              </label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="e.g. Mahesh Sharma"
                  value={(formData as any).fatherName || ""}
                  onChange={(e) => setFormData({ ...formData, fatherName: e.target.value } as any)}
                  className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-2xs"
                />
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
              </div>
            </div>

            {/* Mother Name */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Mother Name
              </label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="e.g. Sunita Sharma"
                  value={(formData as any).motherName || ""}
                  onChange={(e) => setFormData({ ...formData, motherName: e.target.value } as any)}
                  className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-2xs"
                />
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
              </div>
            </div>

            {/* Mobile Number */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Mobile Number <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="tel"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={10}
                  required
                  placeholder="e.g. 9870543210"
                  value={formData.mobile || ""}
                  onChange={(e) => {
                    const onlyNums = e.target.value.replace(/\D/g, "").slice(0, 10);
                    setFormData({ ...formData, mobile: onlyNums });
                  }}
                  className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-2xs"
                />
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
              </div>
            </div>

            {/* WhatsApp Number */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                WhatsApp Number
              </label>
              <div className="relative">
                <input
                  type="tel"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={10}
                  placeholder="e.g. 9870543210"
                  value={(formData as any).whatsapp || ""}
                  onChange={(e) => {
                    const onlyNums = e.target.value.replace(/\D/g, "").slice(0, 10);
                    setFormData({ ...formData, whatsapp: onlyNums } as any);
                  }}
                  className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-2xs"
                />
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-emerald-500 pointer-events-none" />
              </div>
            </div>

            {/* Email Address */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <input
                  type="email"
                  placeholder="e.g. rohan.sharma@example.com"
                  value={formData.email || ""}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-2xs"
                />
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
              </div>
            </div>

            {/* Date of Birth & Gender */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Date of Birth</label>
                <input
                  type="date"
                  max={new Date().toISOString().split("T")[0]}
                  value={(formData as any).dateOfBirth || ""}
                  onChange={(e) => {
                    const val = e.target.value;
                    const today = new Date().toISOString().split("T")[0];
                    if (val && val > today) {
                      toast.error("Date of Birth cannot be a future date");
                      return;
                    }
                    setFormData({ ...formData, dateOfBirth: val } as any);
                  }}
                  className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-2xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Gender
                </label>
                <select
                  value={(formData as any).gender || ""}
                  onChange={(e) => setFormData({ ...formData, gender: e.target.value } as any)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer shadow-2xs"
                >
                  <option value="">-- Select Gender --</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            {/* Non-Personal Fields - Shown when creating new leads or when editing in Admin / Super Admin panels */}
            {!isPersonalOnlyEdit && (
              <>
                {/* Lead Source (Branch Admin / Super Admin only) */}
                {canAssignTelecaller && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Lead Source
                    </label>
                    <div className="relative">
                      <select
                        value={formData.leadSource || ""}
                        onChange={(e) => setFormData({ ...formData, leadSource: e.target.value as any })}
                        className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer shadow-2xs"
                      >
                        <option value="">-- Select Lead Source --</option>
                        {masterLeadSources.map((ls) => (
                          <option key={ls.id || ls.name} value={ls.name}>
                            {ls.name}
                          </option>
                        ))}
                      </select>
                      <Flame className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
                    </div>
                  </div>
                )}

                {/* Interested Course */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Interested Course
                  </label>
                  <div className="relative">
                    <select
                      value={formData.interestedCourse || ""}
                      onChange={(e) => setFormData({ ...formData, interestedCourse: e.target.value as any })}
                      className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer shadow-2xs"
                    >
                      <option value="">-- Select Interested Course --</option>
                      {masterCourses.length > 0 ? (
                        masterCourses.map((c) => (
                          <option key={c.id || c.name} value={c.name}>
                            {c.name} {c.courseCode ? `(${c.courseCode})` : ""}
                          </option>
                        ))
                      ) : (
                        <option disabled value="">No courses configured in Masters</option>
                      )}
                    </select>
                    <BookOpen className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
                  </div>
                </div>

                {/* Specialization */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Specialization
                  </label>
                  <div className="relative">
                    {availableSpecializations.length > 0 ? (
                      <select
                        value={formData.specialization || ""}
                        onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer shadow-2xs"
                      >
                        <option value="">-- Select Specialization --</option>
                        {formData.specialization && !availableSpecializations.includes(formData.specialization) && (
                          <option value={formData.specialization}>{formData.specialization}</option>
                        )}
                        {availableSpecializations.map((spec) => (
                          <option key={spec} value={spec}>
                            {spec}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        placeholder={formData.interestedCourse ? "e.g. Cloud Computing or General" : "Select course first or enter specialization"}
                        value={formData.specialization || ""}
                        onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-2xs"
                      />
                    )}
                    <GraduationCap className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
                  </div>
                </div>

                {/* Academic Batch */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Academic Batch
                  </label>
                  <div className="relative">
                    <select
                      value={formData.batch || ""}
                      onChange={(e) => setFormData({ ...formData, batch: e.target.value, preferredBatch: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer shadow-2xs"
                    >
                      {batchOptions.length === 0 ? (
                        <option value="">No batches for selected course</option>
                      ) : (
                        <>
                          <option value="">-- Select Academic Batch --</option>
                          {batchOptions.map((bName) => (
                            <option key={bName} value={bName}>
                              {bName}
                            </option>
                          ))}
                        </>
                      )}
                    </select>
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
                  </div>
                </div>

                {/* Assigned Telecaller (Branch Admin / Super Admin only) */}
                {canAssignTelecaller && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Assigned Telecaller
                    </label>
                    <div className="relative">
                      <select
                        value={formData.assignedTo || ""}
                        onChange={(e) => setFormData({ ...formData, assignedTo: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer shadow-2xs"
                      >
                        <option value="">-- Select Assigned Telecaller --</option>
                        {assignableUsers.map((u) => (
                          <option key={u.id} value={u.name}>
                            {u.name} ({u.role})
                          </option>
                        ))}
                        <option value="Unassigned">Unassigned</option>
                      </select>
                      <UserCheck className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
                    </div>
                  </div>
                )}

                {/* Status */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Lead Status
                  </label>
                  <select
                    value={formData.status || ""}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer shadow-2xs"
                  >
                    <option value="">-- Select Lead Status --</option>
                    <option value="Open">Open</option>
                    <option value="Today">Today</option>
                    <option value="Follow-up">Follow-up</option>
                    <option value="Hot / Interested">Hot / Interested</option>
                    <option value="Admission Ready">Admission Ready</option>
                    <option value="Closed / Lost">Closed / Lost</option>
                    <option value="Completed">Completed</option>
                    <option value="Converted">Converted</option>
                  </select>
                </div>

                {/* Priority */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Priority
                  </label>
                  <div className="relative">
                    <select
                      value={formData.priority || ""}
                      onChange={(e) => setFormData({ ...formData, priority: e.target.value as any })}
                      className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer shadow-2xs"
                    >
                      <option value="">-- Select Priority --</option>
                      <option value="High">High</option>
                      <option value="Medium">Medium</option>
                      <option value="Low">Low</option>
                    </select>
                    <Flame className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-amber-500 pointer-events-none" />
                  </div>
                </div>

                {/* Branch (Super Admin Only) */}
                {isSuperAdmin && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Branch
                    </label>
                    <div className="relative">
                      <select
                        value={formData.branch || ""}
                        onChange={(e) => setFormData({ ...formData, branch: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer shadow-2xs"
                      >
                        <option value="">-- Select Branch --</option>
                        {branches.map((b) => (
                          <option key={b.id} value={b.name}>
                            {b.name}
                          </option>
                        ))}
                      </select>
                      <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
                    </div>
                  </div>
                )}

                {/* Follow-up Date */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Follow-up Date
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 25 May 2024"
                    value={formData.followUpDate || ""}
                    onChange={(e) => setFormData({ ...formData, followUpDate: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-2xs"
                  />
                </div>
              </>
            )}

            {/* Permanent Address */}
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Address
              </label>
              <textarea
                rows={2}
                placeholder="House No, Street, City, State - Pincode"
                value={(formData as any).address || ""}
                onChange={(e) => setFormData({ ...formData, address: e.target.value } as any)}
                className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-2xs"
              />
            </div>
          </div>

          {/* Notes */}
          {!isPersonalOnlyEdit && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Counselor Notes / Remarks
              </label>
              <textarea
                rows={2}
                placeholder="Add initial notes or student preferences..."
                value={formData.notes || ""}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-2xs"
              />
            </div>
          )}

          </div>{/* end scrollable area */}

          {/* Sticky Action Buttons Footer */}
          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-100 bg-white flex-shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-md shadow-indigo-500/20 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" />
              {initialLead ? "Save Changes" : "Create Lead"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
