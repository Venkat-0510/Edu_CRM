"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  User,
  GraduationCap,
  BookOpen,
  CreditCard,
  FileText,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  Upload,
  Check
} from "lucide-react";
import { AdmissionRecord } from "@/mock/admission-mock";
import { toast } from "sonner";
import { useCRMStore } from "@/store/use-crm-store";
import { trackSystemActivity } from "@/lib/activity-tracker";
import {
  fetchAllAcademicMasters,
  fetchProgramTypesList,
  getStoredProgramTypes,
  getStoredCourses,
  getStoredAcademicBatches,
  getStoredAcademicBatchObjects,
  getStoredSpecializations,
  getStoredAcademicYears,
  getCourseFeeFromMasters,
  isCourseMatching,
  ProgramTypeMaster,
  CourseMaster,
  SpecializationMaster,
  AcademicBatchMaster,
  AcademicYearMaster,
} from "@/lib/academic-masters-utils";

interface AdmissionWizardModalProps {
  onClose: () => void;
  onSave: (newAdmission: AdmissionRecord) => void;
}

export function AdmissionWizardModal({ onClose, onSave }: AdmissionWizardModalProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [leadsList, setLeadsList] = useState<any[]>([]);
  const [selectedLeadId, setSelectedLeadId] = useState("");

  // Dynamic Masters State strictly from Masters module
  const [masterProgramTypes, setMasterProgramTypes] = useState<ProgramTypeMaster[]>(() => getStoredProgramTypes());
  const [masterCourses, setMasterCourses] = useState<CourseMaster[]>(() => getStoredCourses());
  const [masterSpecializations, setMasterSpecializations] = useState<SpecializationMaster[]>(() => getStoredSpecializations());
  const [masterBatches, setMasterBatches] = useState<AcademicBatchMaster[]>(() => getStoredAcademicBatchObjects());
  const [masterAcademicYears, setMasterAcademicYears] = useState<AcademicYearMaster[]>(() => getStoredAcademicYears());

  useEffect(() => {
    const loadMasters = async () => {
      try {
        const data = await fetchAllAcademicMasters();
        if (data) {
          if (data.programTypes?.length) setMasterProgramTypes(data.programTypes);
          if (data.courses?.length) setMasterCourses(data.courses);
          if (data.specializations?.length) setMasterSpecializations(data.specializations);
          if (data.batches?.length) setMasterBatches(data.batches);
          if (data.academicYears?.length) setMasterAcademicYears(data.academicYears);
        }
        // Direct fetch to guarantee strictly real-time Program Types from the Masters backend
        const pts = await fetchProgramTypesList();
        if (pts && pts.length > 0) {
          setMasterProgramTypes(pts);
        }
      } catch (err) {
        console.warn("Failed fetching masters in admission wizard:", err);
      }
    };
    loadMasters();

    const handleUpdate = () => {
      setMasterProgramTypes(getStoredProgramTypes());
      setMasterCourses(getStoredCourses());
      setMasterSpecializations(getStoredSpecializations());
      setMasterBatches(getStoredAcademicBatchObjects());
      setMasterAcademicYears(getStoredAcademicYears());
    };
    window.addEventListener("crm_masters_updated", handleUpdate);
    return () => window.removeEventListener("crm_masters_updated", handleUpdate);
  }, []);

  // Fetch leads on mount to support pre-filling details
  useEffect(() => {
    const fetchLeads = async () => {
      try {
        const token = useCRMStore.getState().token;
        const headers: Record<string, string> = {};
        if (token) {
          headers["Authorization"] = `Bearer ${token}`;
        }
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/leads`, { headers });
        if (res.ok) {
          const json = await res.json();
          if (json && json.success && json.data) {
            const apiLeads = [
              ...(json.data.importedLeads || []),
              ...(json.data.assignedLeads || []),
            ];
            setLeadsList(apiLeads);
            return;
          }
        }
      } catch (err) {
        console.warn("Backend leads fetch failed, using local storage fallback", err);
      }
      
      // Local fallback
      if (typeof window !== "undefined") {
        try {
          const storedLeads = JSON.parse(localStorage.getItem("system_leads_list") || "[]");
          setLeadsList(storedLeads);
        } catch (e) {
          console.error(e);
        }
      }
    };

    fetchLeads();
  }, []);

  const handleLeadSelect = (leadId: string) => {
    const selected = leadsList.find((l) => l.id === leadId || l.leadId === leadId);
    if (selected) {
      setSelectedLeadId(leadId);
      setFormData((prev) => ({
        ...prev,
        studentName: selected.studentName || prev.studentName,
        fatherName: selected.fatherName || selected.parentName || prev.fatherName,
        email: selected.email || prev.email,
        mobile: selected.mobile || prev.mobile,
        whatsapp: selected.whatsapp || selected.mobile || prev.whatsapp,
        gender: selected.gender || prev.gender,
        dob: selected.dateOfBirth || selected.dob || prev.dob,
        address: selected.address || prev.address,
        course: selected.interestedCourse || prev.course,
        programType: selected.programType || selected.preferredMode || prev.programType,
        branch: selected.branch || prev.branch,
        leadId: selected.id || selected.leadId || prev.leadId,
      }));
      toast.success(`Pre-filled details for ${selected.studentName}`);
    }
  };

  // Form state across 6 steps
  const [formData, setFormData] = useState({
    // Step 1: Student Info
    studentName: "",
    fatherName: "",
    motherName: "",
    mobile: "",
    whatsapp: "",
    email: "",
    gender: "Male" as "Male" | "Female" | "Other",
    dob: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
    leadId: "",

    // Step 2: Academic
    qualification: "",
    board: "",
    passingYear: "",
    percentage: "",
    previousCollege: "",
    entranceExam: "",
    rank: "",

    // Step 3: Course & Batch
    programType: "",
    course: "",
    specialization: "",
    batch: "",
    academicYear: "",
    medium: "",
    duration: "",
    branch: "",

    // Step 4: Fee Config
    registrationFee: 0,
    admissionFee: 0,
    courseFee: 0,
    hostelFee: 0,
    transportFee: 0,
    discount: 0,
    scholarship: 0,

    // Step 5: Documents
    docPhoto: false,
    docAadhaar: false,
    doc10th: false,
    doc12th: false,
    docTC: false,
  });

  // ONLY fetch & display Program Types that exist in the Masters module - strictly NO mock or dummy fallback data
  const availableProgramTypes = React.useMemo(() => {
    const names = masterProgramTypes
      .map((pt) => (typeof pt === "string" ? pt : pt?.name)?.trim())
      .filter((name): name is string => Boolean(name && name.length > 0));

    return Array.from(new Set(names));
  }, [masterProgramTypes]);

  // Filter specializations for the selected course
  const availableSpecializations = React.useMemo(() => {
    if (!formData.course) return masterSpecializations;
    const filtered = masterSpecializations.filter((s) => {
      const matchCourseId = s.courseId && masterCourses.some(c => (c.id === s.courseId || c.courseCode === s.courseId) && (c.name.toLowerCase() === formData.course.toLowerCase() || c.courseCode?.toLowerCase() === formData.course.toLowerCase()));
      const matchCourseName = s.courseName && isCourseMatching(s.courseName, formData.course);
      return matchCourseId || matchCourseName;
    });
    return filtered.length > 0 ? filtered : masterSpecializations;
  }, [formData.course, masterSpecializations, masterCourses]);

  // Filter courses by programType if specified
  const displayedCourses = React.useMemo(() => {
    if (!formData.programType) return masterCourses;
    const filtered = masterCourses.filter((c: any) => {
      const pt = (c.programType || c.program || c.type || "").trim().toLowerCase();
      const sel = formData.programType.trim().toLowerCase();
      return pt && (pt === sel || sel.includes(pt) || pt.includes(sel));
    });
    return filtered.length > 0 ? filtered : masterCourses;
  }, [formData.programType, masterCourses]);

  // Filter batches for the selected course
  const availableBatches = React.useMemo(() => {
    const active = masterBatches.filter((b) => b.status === "Active" || !b.status);
    if (!formData.course) return active;
    const filtered = active.filter((b) => isCourseMatching(b.course, formData.course));
    return filtered.length > 0 ? filtered : active;
  }, [formData.course, masterBatches]);

  const totalFee =
    formData.registrationFee +
    formData.admissionFee +
    formData.courseFee +
    formData.hostelFee +
    formData.transportFee -
    (formData.discount + formData.scholarship);

  const steps = [
    { num: 1, title: "Student Info", icon: User },
    { num: 2, title: "Academic", icon: GraduationCap },
    { num: 3, title: "Course Selection", icon: BookOpen },
    { num: 4, title: "Fee Config", icon: CreditCard },
    { num: 5, title: "Documents", icon: FileText },
    { num: 6, title: "Review & Confirm", icon: CheckCircle2 },
  ];

  const handleNext = () => {
    if (currentStep === 1) {
      if (!formData.studentName.trim()) {
        toast.error("Please enter Student Full Name");
        return;
      }
      if (!formData.fatherName.trim()) {
        toast.error("Please enter Father Name");
        return;
      }
      const cleanMobile = formData.mobile.replace(/\D/g, "");
      if (!cleanMobile) {
        toast.error("Please enter Mobile Number");
        return;
      }
      if (cleanMobile.length !== 10) {
        toast.error("Mobile Number must be a valid 10-digit number");
        return;
      }
      if (!formData.email.trim()) {
        toast.error("Please enter Email Address");
        return;
      }
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email.trim())) {
        toast.error("Please enter a valid Email Address");
        return;
      }
      if (formData.dob) {
        const today = new Date().toISOString().split("T")[0];
        if (formData.dob > today) {
          toast.error("Date of Birth cannot be a future date");
          return;
        }
      }
    }

    if (currentStep === 2) {
      if (!formData.qualification.trim()) {
        toast.error("Please enter Highest Qualification");
        return;
      }
      if (!formData.board.trim()) {
        toast.error("Please enter Board / University");
        return;
      }
      if (!formData.passingYear.trim()) {
        toast.error("Please enter Passing Year");
        return;
      }
      if (!/^\d+$/.test(formData.passingYear.trim())) {
        toast.error("Passing Year must be a number (e.g. 2024)");
        return;
      }
      const year = parseInt(formData.passingYear.trim(), 10);
      const currentYear = new Date().getFullYear();
      if (formData.passingYear.trim().length !== 4 || year < 1960 || year > currentYear + 5) {
        toast.error(`Please enter a valid 4-digit Passing Year between 1960 and ${currentYear + 5}`);
        return;
      }
      if (!formData.percentage.trim()) {
        toast.error("Please enter Marks Percentage / CGPA");
        return;
      }
      const cleanPct = formData.percentage.replace("%", "").trim();
      if (isNaN(Number(cleanPct)) || !/^[0-9]+(\.[0-9]+)?$/.test(cleanPct)) {
        toast.error("Percentage / CGPA must be a valid number (e.g. 85.5 or 9.2)");
        return;
      }
      const pctNum = parseFloat(cleanPct);
      if (pctNum < 0 || pctNum > 100) {
        toast.error("Percentage / CGPA must be between 0 and 100");
        return;
      }
    }

    if (currentStep === 3) {
      if (!formData.course.trim()) {
        toast.error("Please select Target Course");
        return;
      }
      if (!formData.batch.trim()) {
        toast.error("Please select Target Batch");
        return;
      }
      if (!formData.branch.trim()) {
        toast.error("Please enter Target Branch");
        return;
      }
    }

    if (currentStep === 4) {
      if (Number(formData.courseFee) <= 0) {
        toast.error("Course Tuition Fee must be configured and greater than 0");
        return;
      }
      if (Number(formData.registrationFee) <= 0) {
        toast.error("Registration Fee must be configured and greater than 0");
        return;
      }
    }

    if (currentStep < 6) setCurrentStep((prev) => prev + 1);
  };

  const handlePrev = () => {
    if (currentStep > 1) setCurrentStep((prev) => prev - 1);
  };

  const handleFinalSubmit = () => {
    const admissionNo = `ADM-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    const newRecord: AdmissionRecord = {
      id: `adm-${Date.now()}`,
      admissionNo,
      leadId: formData.leadId || `lead-${Math.floor(100 + Math.random() * 900)}`,
      studentName: formData.studentName,
      fatherName: formData.fatherName,
      motherName: formData.motherName,
      photoUrl: "",
      mobile: formData.mobile,
      whatsapp: formData.whatsapp,
      email: formData.email,
      gender: formData.gender,
      dob: formData.dob,
      address: formData.address,
      city: formData.city,
      state: formData.state,
      pincode: formData.pincode,

      qualification: formData.qualification,
      board: formData.board,
      passingYear: formData.passingYear,
      percentage: formData.percentage,
      previousCollege: formData.previousCollege,
      entranceExam: formData.entranceExam,
      rank: formData.rank,

      course: formData.course,
      specialization: formData.specialization,
      programType: formData.programType,
      batch: formData.batch,
      academicYear: formData.academicYear,
      medium: formData.medium,
      duration: formData.duration,
      joiningDate: new Date().toISOString().split("T")[0],
      classTiming: "",
      branch: formData.branch,

      admissionDate: new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }),
      admissionType: "Regular",
      leadSource: "Direct Admission Wizard",
      status: "New",
      assignedExecutive: useCRMStore.getState().user?.name || "",
      assignedCounselor: leadsList.find((l) => l.id === formData.leadId || l.leadId === formData.leadId)?.assignedCounselor || leadsList.find((l) => l.id === formData.leadId || l.leadId === formData.leadId)?.counselor || "",
      priority: "Medium",
      remarks: "New student admission created via wizard.",

      registrationFee: formData.registrationFee,
      admissionFee: formData.admissionFee,
      courseFee: formData.courseFee,
      hostelFee: formData.hostelFee,
      transportFee: formData.transportFee,
      discount: formData.discount,
      scholarship: formData.scholarship,
      totalFee: totalFee,
      paidAmount: formData.registrationFee,
      pendingAmount: Math.max(0, totalFee - formData.registrationFee),
      feeStatus: formData.registrationFee >= totalFee && totalFee > 0 ? "Paid" : (formData.registrationFee > 0 ? "Partial" : "Pending"),

      installments: formData.registrationFee > 0
        ? [
            { id: "inst-1", installmentNo: 1, dueDate: new Date().toISOString().split("T")[0], amount: formData.registrationFee, paidAmount: formData.registrationFee, pendingAmount: 0, status: "Paid" },
            ...(totalFee > formData.registrationFee
              ? [{ id: "inst-2", installmentNo: 2, dueDate: "", amount: totalFee - formData.registrationFee, paidAmount: 0, pendingAmount: totalFee - formData.registrationFee, status: "Pending" as const }]
              : [])
          ]
        : [],

      paymentHistory: formData.registrationFee > 0
        ? [
            { id: `rcpt-${Date.now()}`, receiptNo: `RCP-2026-${Math.floor(1000 + Math.random() * 9000)}`, date: new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }), amount: formData.registrationFee, paymentMode: "UPI", collectedBy: useCRMStore.getState().user?.name || "Branch Staff", remarks: "Registration Fee" },
          ]
        : [],

      documentStatus: [formData.docPhoto, formData.docAadhaar, formData.doc10th, formData.doc12th, formData.docTC].some(Boolean) ? "Uploaded" : "Pending",
      documentsChecklist: [
        { id: "doc-1", name: "Student Photo", type: "Photo", required: true, status: formData.docPhoto ? "Uploaded" : "Pending" },
        { id: "doc-2", name: "Aadhaar Card", type: "Identity", required: true, status: formData.docAadhaar ? "Uploaded" : "Pending" },
        { id: "doc-3", name: "10th Marks Card", type: "Academic", required: true, status: formData.doc10th ? "Uploaded" : "Pending" },
        { id: "doc-4", name: "12th Marks Card", type: "Academic", required: true, status: formData.doc12th ? "Uploaded" : "Pending" },
        { id: "doc-5", name: "TC Certificate", type: "Academic", required: true, status: formData.docTC ? "Uploaded" : "Pending" },
      ],

      currentStage: 2,
      timeline: [
        { id: "tl-1", stage: "Lead", title: "Lead Converted", description: "Converted to admission form", timestamp: "Today", completed: true },
        { id: "tl-2", stage: "Admission", title: "Admission Created", description: `Admission ${admissionNo} created`, timestamp: "Today", completed: true, active: true },
      ],

      activityLogs: [
        { id: "act-1", user: "Branch Admin", action: `Created Admission ${admissionNo}`, date: "Today", time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), ipAddress: "192.168.1.15" },
      ],
    };

    onSave(newRecord);

    trackSystemActivity({
      action: "CREATE",
      entity: "Admission",
      description: `Created new student admission dossier ${admissionNo} for ${formData.studentName}`,
      details: `Course: ${formData.course || 'N/A'} • Admission Fee: ₹${(formData.admissionFee || 0).toLocaleString('en-IN')} • Academic Year: ${formData.academicYear || '2026-27'}`,
      branchName: (newRecord as any).branch || "V-TECH SOLUTIONS",
    });

    toast.success(`Admission ${admissionNo} created successfully!`);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl rounded-3xl border border-slate-200 bg-white shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Top Title Bar */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-slate-900 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-md">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold tracking-tight">Admission Creation Wizard</h2>
              <p className="text-xs text-slate-400 font-medium">
                Step {currentStep} of 6 — {steps[currentStep - 1].title}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Step Indicator Header */}
        <div className="bg-slate-50 border-b border-slate-200/80 px-6 py-3">
          <div className="flex items-center justify-between">
            {steps.map((s) => {
              const Icon = s.icon;
              const isActive = s.num === currentStep;
              const isDone = s.num < currentStep;

              return (
                <div key={s.num} className="flex items-center gap-2">
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition-all ${
                      isActive
                        ? "bg-indigo-600 text-white ring-4 ring-blue-100 shadow-md"
                        : isDone
                        ? "bg-emerald-500 text-white"
                        : "bg-slate-200 text-slate-500"
                    }`}
                  >
                    {isDone ? <Check className="h-4 w-4" /> : s.num}
                  </div>
                  <span
                    className={`hidden md:inline text-xs font-bold ${
                      isActive ? "text-blue-600" : isDone ? "text-slate-800" : "text-slate-400"
                    }`}
                  >
                    {s.title}
                  </span>
                  {s.num < 6 && <ChevronRight className="h-4 w-4 text-slate-300 hidden md:inline ml-2" />}
                </div>
              );
            })}
          </div>
        </div>

        {/* Form Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* STEP 1: Student Information */}
          {currentStep === 1 && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-2">
                1. Personal & Contact Details (Pre-filled from Lead)
              </h3>

              {/* Lead Selector to pre-fill */}
              <div className="bg-blue-50/50 p-4 rounded-2xl border border-blue-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h4 className="text-xs font-bold text-slate-900">Pre-fill Student Info from Lead</h4>
                  <p className="text-[10px] text-slate-500 font-medium">Select a lead created by telecallers to auto-fill details</p>
                </div>
                <div className="w-full sm:w-64">
                  <select
                    value={selectedLeadId}
                    onChange={(e) => handleLeadSelect(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 font-semibold cursor-pointer"
                  >
                    <option value="">-- Choose Lead Profile --</option>
                    {leadsList.map((leadItem, idx) => (
                      <option key={`${leadItem.id || leadItem.leadId || 'lead'}-${idx}`} value={leadItem.id || leadItem.leadId}>
                        {leadItem.studentName} ({leadItem.mobile})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Student Full Name *</label>
                  <input
                    type="text"
                    value={formData.studentName}
                    onChange={(e) => setFormData({ ...formData, studentName: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                    placeholder="e.g. John Doe"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Father Name *</label>
                  <input
                    type="text"
                    value={formData.fatherName}
                    onChange={(e) => setFormData({ ...formData, fatherName: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                    placeholder="Father's full name"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Mother Name</label>
                  <input
                    type="text"
                    value={formData.motherName}
                    onChange={(e) => setFormData({ ...formData, motherName: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                    placeholder="Mother's full name"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Mobile Number *</label>
                  <input
                    type="text"
                    value={formData.mobile}
                    onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                    placeholder="10-digit mobile"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">WhatsApp Number</label>
                  <input
                    type="text"
                    value={formData.whatsapp}
                    onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                    placeholder="WhatsApp number"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Email Address *</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                    placeholder="student@example.com"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Gender</label>
                  <select
                    value={formData.gender}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value as any })}
                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs font-semibold text-slate-900 cursor-pointer focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Date of Birth</label>
                  <input
                    type="date"
                    max={new Date().toISOString().split("T")[0]}
                    value={formData.dob}
                    onChange={(e) => {
                      const val = e.target.value;
                      const today = new Date().toISOString().split("T")[0];
                      if (val && val > today) {
                        toast.error("Date of Birth cannot be a future date");
                        return;
                      }
                      setFormData({ ...formData, dob: val });
                    }}
                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs font-semibold text-slate-900 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">City</label>
                  <input
                    type="text"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                    placeholder="City name"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="text-xs font-bold text-slate-700 block mb-1">Residential Address</label>
                  <input
                    type="text"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                    placeholder="e.g. 77/B, Park Street"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">State</label>
                  <input
                    type="text"
                    value={formData.state}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                    placeholder="e.g. Karnataka"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Pincode</label>
                  <input
                    type="text"
                    value={formData.pincode}
                    onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                    placeholder="e.g. 560001"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Academic Details */}
          {currentStep === 2 && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-2">
                2. Academic Background & Entrance Scores
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Highest Qualification *</label>
                  <input
                    type="text"
                    value={formData.qualification}
                    onChange={(e) => setFormData({ ...formData, qualification: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                    placeholder="e.g. Class 12th (Science)"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Board / University *</label>
                  <input
                    type="text"
                    value={formData.board}
                    onChange={(e) => setFormData({ ...formData, board: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                    placeholder="e.g. CBSE"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Passing Year *</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    value={formData.passingYear}
                    onChange={(e) => setFormData({ ...formData, passingYear: e.target.value.replace(/[^0-9]/g, "").slice(0, 4) })}
                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                    placeholder="e.g. 2025"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Marks Percentage (%) *</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={formData.percentage}
                    onChange={(e) => {
                      let val = e.target.value.replace(/[^0-9.]/g, "");
                      const parts = val.split(".");
                      if (parts.length > 2) val = parts[0] + "." + parts.slice(1).join("");
                      setFormData({ ...formData, percentage: val });
                    }}
                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                    placeholder="e.g. 85.5"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Previous Institution</label>
                  <input
                    type="text"
                    value={formData.previousCollege}
                    onChange={(e) => setFormData({ ...formData, previousCollege: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                    placeholder="e.g. National High School"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Entrance Exam & Rank</label>
                  <input
                    type="text"
                    value={formData.entranceExam}
                    onChange={(e) => setFormData({ ...formData, entranceExam: e.target.value })}
                    placeholder="e.g. KCET / Rank 4520"
                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Course Selection */}
          {currentStep === 3 && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-2">
                3. Course, Specialization & Batch Assignment
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Program Type</label>
                  <select
                    value={formData.programType}
                    onChange={(e) => setFormData({ ...formData, programType: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs font-semibold text-slate-900 cursor-pointer focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="">-- Choose Program Type --</option>
                    {availableProgramTypes.length > 0 ? (
                      availableProgramTypes.map((pt) => (
                        <option key={pt} value={pt}>
                          {pt}
                        </option>
                      ))
                    ) : (
                      <option disabled value="">No program types configured in Masters</option>
                    )}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Target Course *</label>
                  <select
                    value={formData.course}
                    onChange={(e) => {
                      const selectedCourse = e.target.value;
                      const autoFee = getCourseFeeFromMasters(selectedCourse);
                      const matched = masterCourses.find(
                        (c) => c.name === selectedCourse || c.courseName === selectedCourse || c.code === selectedCourse
                      );
                      const autoPt = matched?.programType || matched?.program || (matched as any)?.type;
                      setFormData({
                        ...formData,
                        course: selectedCourse,
                        programType: autoPt || formData.programType,
                        specialization: "",
                        batch: "",
                        courseFee: autoFee > 0 ? autoFee : formData.courseFee,
                      });
                    }}
                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs font-semibold text-slate-900 cursor-pointer focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="">-- Choose Course --</option>
                    {displayedCourses.map((c) => (
                      <option key={c.id || c.name} value={c.name}>
                        {c.name} {c.courseCode ? `(${c.courseCode})` : ""}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Specialization</label>
                  {availableSpecializations.length > 0 ? (
                    <select
                      value={formData.specialization}
                      onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs font-semibold text-slate-900 cursor-pointer focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                    >
                      <option value="">-- Choose Specialization --</option>
                      {availableSpecializations.map((s) => (
                        <option key={s.id || s.name} value={s.name}>
                          {s.name} {s.code ? `(${s.code})` : ""}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={formData.specialization}
                      onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                      placeholder="e.g. Artificial Intelligence"
                    />
                  )}
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Target Batch *</label>
                  <select
                    value={formData.batch}
                    onChange={(e) => setFormData({ ...formData, batch: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs font-semibold text-slate-900 cursor-pointer focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="">-- Choose Batch --</option>
                    {availableBatches.length > 0 ? (
                      availableBatches.map((b) => (
                        <option key={b.id || b.batchName} value={b.batchName}>
                          {b.batchName} {b.academicYear ? `(${b.academicYear})` : ""}
                        </option>
                      ))
                    ) : (
                      <option disabled value="">No batches configured in Masters for this course</option>
                    )}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Target Branch *</label>
                  <input
                    type="text"
                    value={formData.branch}
                    onChange={(e) => setFormData({ ...formData, branch: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                    placeholder="e.g. Bangalore Main Branch"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Academic Year</label>
                  {masterAcademicYears.length > 0 ? (
                    <select
                      value={formData.academicYear}
                      onChange={(e) => setFormData({ ...formData, academicYear: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs font-semibold text-slate-900 cursor-pointer focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                    >
                      <option value="">-- Choose Academic Year --</option>
                      {masterAcademicYears.map((ay) => (
                        <option key={ay.id || ay.year} value={ay.year}>
                          {ay.year} {ay.isCurrent ? "(Current)" : ""}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={formData.academicYear}
                      onChange={(e) => setFormData({ ...formData, academicYear: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                      placeholder="e.g. 2026-2027"
                    />
                  )}
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: Fee Configuration */}
          {currentStep === 4 && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-2">
                4. Fee Structure, Discount & Scholarship Calculation
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Registration Fee (₹) *</label>
                  <input
                    type="number"
                    value={formData.registrationFee}
                    onWheel={(e) => e.currentTarget.blur()}
                    onChange={(e) => setFormData({ ...formData, registrationFee: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs font-bold text-slate-900 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Admission Fee (₹)</label>
                  <input
                    type="number"
                    value={formData.admissionFee}
                    onWheel={(e) => e.currentTarget.blur()}
                    onChange={(e) => setFormData({ ...formData, admissionFee: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs font-bold text-slate-900 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Course Tuition Fee (₹) *</label>
                  <input
                    type="number"
                    value={formData.courseFee}
                    onWheel={(e) => e.currentTarget.blur()}
                    onChange={(e) => setFormData({ ...formData, courseFee: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs font-bold text-slate-900 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Hostel Fee (₹)</label>
                  <input
                    type="number"
                    value={formData.hostelFee}
                    onWheel={(e) => e.currentTarget.blur()}
                    onChange={(e) => setFormData({ ...formData, hostelFee: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs font-bold text-slate-900 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-emerald-700 block mb-1">Discount Concession (₹)</label>
                  <input
                    type="number"
                    value={formData.discount}
                    onWheel={(e) => e.currentTarget.blur()}
                    onChange={(e) => setFormData({ ...formData, discount: Number(e.target.value) })}
                    className="w-full rounded-xl border border-emerald-300 bg-emerald-50/80 p-2.5 text-xs font-bold text-emerald-950 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-purple-700 block mb-1">Merit Scholarship (₹)</label>
                  <input
                    type="number"
                    value={formData.scholarship}
                    onWheel={(e) => e.currentTarget.blur()}
                    onChange={(e) => setFormData({ ...formData, scholarship: Number(e.target.value) })}
                    className="w-full rounded-xl border border-purple-300 bg-purple-50/80 p-2.5 text-xs font-bold text-purple-950 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                  />
                </div>
              </div>

              {/* Net Total Summary Box */}
              <div className="mt-4 rounded-2xl bg-indigo-600 text-white p-4 flex items-center justify-between shadow-md">
                <div>
                  <span className="text-xs text-blue-200 font-semibold uppercase tracking-wider block">Calculated Net Total Fee</span>
                  <span className="text-2xl font-black">₹{totalFee.toLocaleString("en-IN")}</span>
                </div>
                <div className="text-right text-xs text-blue-100">
                  <span>Token Reg Fee: ₹{formData.registrationFee.toLocaleString("en-IN")}</span>
                  <br />
                  <span>Remaining Installments: ₹{(totalFee - formData.registrationFee).toLocaleString("en-IN")}</span>
                </div>
              </div>
            </div>
          )}

          {/* STEP 5: Documents */}
          {currentStep === 5 && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-2">
                5. Mandatory Documents Upload Checklist
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {[
                  { key: "docPhoto", label: "Student Passport Size Photo" },
                  { key: "docAadhaar", label: "Aadhaar Card / ID Proof" },
                  { key: "doc10th", label: "10th Standard Marks Card" },
                  { key: "doc12th", label: "12th Standard Marks Card" },
                  { key: "docTC", label: "Transfer Certificate (TC)" },
                ].map((doc) => (
                  <div
                    key={doc.key}
                    onClick={() => setFormData({ ...formData, [doc.key]: !(formData as any)[doc.key] })}
                    className={`flex items-center justify-between p-3.5 rounded-2xl border cursor-pointer transition-all ${
                      (formData as any)[doc.key]
                        ? "border-emerald-300 bg-emerald-50/60 text-emerald-900"
                        : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`h-8 w-8 rounded-xl flex items-center justify-center ${
                        (formData as any)[doc.key] ? "bg-emerald-600 text-white" : "bg-slate-200 text-slate-500"
                      }`}>
                        <Upload className="h-4 w-4" />
                      </div>
                      <span className="text-xs font-bold">{doc.label}</span>
                    </div>
                    <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                      (formData as any)[doc.key] ? "bg-emerald-200 text-emerald-800" : "bg-slate-200 text-slate-500"
                    }`}>
                      {(formData as any)[doc.key] ? "Uploaded" : "Click to Upload"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 6: Review & Confirm */}
          {currentStep === 6 && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-2">
                6. Review Summary & Confirm Admission
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="rounded-2xl border border-slate-200 p-4 bg-slate-50 space-y-2">
                  <h4 className="font-bold text-slate-900 border-b border-slate-200 pb-1">Student Overview</h4>
                  <p><span className="text-slate-500">Name:</span> <strong className="text-slate-800">{formData.studentName}</strong></p>
                  <p><span className="text-slate-500">Father Name:</span> <strong className="text-slate-800">{formData.fatherName}</strong></p>
                  {formData.motherName && <p><span className="text-slate-500">Mother Name:</span> <strong className="text-slate-800">{formData.motherName}</strong></p>}
                  <p><span className="text-slate-500">Contact:</span> {formData.mobile} ({formData.email})</p>
                  <p><span className="text-slate-500">Location:</span> {formData.city}, {formData.state}</p>
                </div>

                <div className="rounded-2xl border border-slate-200 p-4 bg-slate-50 space-y-2">
                  <h4 className="font-bold text-slate-900 border-b border-slate-200 pb-1">Course & Fee Summary</h4>
                  <p><span className="text-slate-500">Program Type:</span> <strong className="text-slate-800">{formData.programType || "-"}</strong></p>
                  <p><span className="text-slate-500">Course:</span> <strong className="text-blue-600">{formData.course}</strong></p>
                  <p><span className="text-slate-500">Batch:</span> {formData.batch}</p>
                  <p><span className="text-slate-500">Net Fee:</span> <strong className="text-slate-900">₹{totalFee.toLocaleString("en-IN")}</strong></p>
                  <p><span className="text-slate-500">Token Paid:</span> <strong className="text-emerald-600">₹{formData.registrationFee.toLocaleString("en-IN")}</strong></p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
                <strong>Business Rule Confirmation:</strong> Submitting will automatically generate Admission ID (`ADM-2026-XXXX`), create fee ledger, link uploaded documents, and update the lead status to <em>Converted</em>.
              </div>
            </div>
          )}
        </div>

        {/* Footer Navigation Buttons */}
        <div className="border-t border-slate-200 bg-slate-50 p-4 flex items-center justify-between">
          <button
            type="button"
            onClick={handlePrev}
            disabled={currentStep === 1}
            className="flex items-center gap-1.5 rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-white transition-colors disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Previous</span>
          </button>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-500 hover:bg-white transition-colors"
            >
              Cancel
            </button>

            {currentStep < 6 ? (
              <button
                type="button"
                onClick={handleNext}
                className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-600/20 hover:bg-indigo-700 transition-all"
              >
                <span>Continue</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinalSubmit}
                className="flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-xs font-bold text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700 transition-all"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Confirm & Create Admission</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
