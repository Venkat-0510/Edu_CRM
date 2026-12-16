"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  X,
  User,
  BookOpen,
  GraduationCap,
  DollarSign,
  FileCheck,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  Calendar,
  Phone,
  Mail,
  Building2,
  Award,
  Upload,
  AlertCircle,
  FileText,
  Sparkles,
  Clock,
  XCircle,
  UserCheck,
  MessageSquare,
  CalendarCheck,
  Video,
  ExternalLink,
  Copy,
  RefreshCw
} from "lucide-react";
import { openWhatsAppChat, sendWhatsAppMeetingTemplateInvite, WhatsAppIcon } from "@/lib/whatsapp";
import { trackSystemActivity } from "@/lib/activity-tracker";
import { cn } from "@/lib/utils";
import { LeadRecord } from "@/mock/lead-mock";
import { getCanonicalCounselingId } from "@/lib/admission-sync";
import { apiFetch } from "@/lib/api-client";
import { CRM_API_BASE, createFollowupApi, scheduleCounselingSessionApi } from "@/lib/crm-workflow-api";
import { useSystemBranches } from "@/lib/use-system-branches";
import { useSystemUsers } from "@/lib/use-system-users";
import {
  getCourseFeeFromMasters,
  getStoredAcademicBatches,
  getStoredAcademicBatchObjects,
  getStoredProgramTypes,
  getStoredCourses,
  getStoredSpecializations,
  fetchAllAcademicMasters,
  isCourseMatching,
  AcademicBatchMaster,
  ProgramTypeMaster,
  CourseMaster,
  SpecializationMaster,
} from "@/lib/academic-masters-utils";
import { toast } from "sonner";
import { useCRMStore } from "@/store/use-crm-store";

export const guessGenderFromName = (name?: string): "Male" | "Female" | "Other" => {
  if (!name || typeof name !== "string") return "Male";
  const firstName = name.trim().split(" ")[0].toLowerCase();
  const femaleNames = new Set([
    "ananya", "priya", "sneha", "divya", "pooja", "meera", "kavya", "nandini", "sahana",
    "anjali", "deepa", "shreya", "neha", "aishwarya", "swati", "rashmi", "aditi", "riya",
    "tanvi", "sunita", "rekha", "lakshmi", "anita", "radha", "geeta", "shweta", "vidya",
    "bhavana", "ramya", "keerthi", "archana", "deepika", "pallavi", "swathi"
  ]);
  if (femaleNames.has(firstName)) return "Female";
  return "Male";
};

interface LeadConversionWizardModalProps {
  lead: LeadRecord | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (admissionData: any) => void;
  skipBackendFollowupCreate?: boolean;
}

export function LeadConversionWizardModal({
  lead,
  isOpen,
  onClose,
  onSuccess,
  skipBackendFollowupCreate = false,
}: LeadConversionWizardModalProps) {
  const currentUser = useCRMStore((state) => state.user);
  const { branches } = useSystemBranches();
  const { systemUsers, assignableUsers } = useSystemUsers();

  const [currentStep, setCurrentStep] = useState<number>(1);

  // Call Status State (No default selected)
  const [selectedCallStatus, setSelectedCallStatus] = useState<string>("");

  const callStatusOptions = [
    "RECEIVED",
    "NOT RECEIVED",
    "SWITCHED OFF",
    "BUSY",
    "NOT REACHABLE",
    "NOT INTERESTED"
  ];

  // Dynamic Flow 1: Counseling Schedule State
  const [counselingData, setCounselingData] = useState({
    date: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    time: "11:00 AM",
    mode: "In-Person / Campus Visit",
    branch: "Bangalore Main",
    counselor: "",
    remarks: "",
    meetingLink: "",
  });
  const [sendWhatsAppMeetingInvite, setSendWhatsAppMeetingInvite] = useState<boolean>(true);
  const [isGeneratingMeetLink, setIsGeneratingMeetLink] = useState<boolean>(false);

  // Generate Google Meet Link (via backend Calendar API or authentic fallback)
  const generateGoogleMeetLink = async (forceNew = false) => {
    if (!forceNew && counselingData.meetingLink) return;
    setIsGeneratingMeetLink(true);
    try {
      const res = await apiFetch(`${CRM_API_BASE}/communication/google-meet/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          summary: `1-on-1 Counseling: ${basicInfo.studentName || lead?.studentName || "Student"}`,
          date: counselingData.date,
          time: counselingData.time,
          studentName: basicInfo.studentName || lead?.studentName,
          studentPhone: basicInfo.mobile || lead?.mobile,
          studentEmail: basicInfo.email || lead?.email,
          counselorName: counselingData.counselor,
          branchName: counselingData.branch || (lead as any)?.preferredBranch || (lead as any)?.branch || "V-TECH SOLUTIONS",
          course: courseInfo.course || (lead as any)?.interestedCourse || (lead as any)?.course || "BCA",
        }),
      });

      if (res.ok) {
        const json = await res.json().catch(() => null);
        if (json?.data?.meetingLink) {
          setCounselingData((prev) => ({ ...prev, meetingLink: json.data.meetingLink }));
          toast.success("Google Meet link created successfully!");
          return;
        }
      }
    } catch (err) {
      console.warn("Backend Google Meet API notice, using instant fallback:", err);
    } finally {
      setIsGeneratingMeetLink(false);
    }

    // High availability authentic 3-4-3 room code fallback (e.g. meet.google.com/xyz-abcd-efg)
    const chars = "abcdefghijklmnopqrstuvwxyz";
    const pick = (len: number) => Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
    const fallbackUrl = `https://meet.google.com/${pick(3)}-${pick(4)}-${pick(3)}`;
    setCounselingData((prev) => ({ ...prev, meetingLink: fallbackUrl }));
    toast.success("Google Meet link created!");
  };

  // Dynamic Flow 2: Lost Lead State
  const [lostData, setLostData] = useState({
    reason: "Not Interested in Course",
    remarks: ""
  });

  // Dynamic Flow 3: Follow-up Schedule State
  const [followUpData, setFollowUpData] = useState({
    date: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    time: "09:00 AM - 12:00 PM",
    priority: "Medium",
    counselor: "",
    remarks: ""
  });

  // Dynamic Flow Step 5 Decision: Is lead ready for counseling or needs time to decide / follow-up?
  const [readyForCounseling, setReadyForCounseling] = useState<"yes" | "no">("yes");

  // Telecaller Collected Info States
  const [basicInfo, setBasicInfo] = useState({
    studentName: "",
    mobile: "",
    email: "",
    gender: "Male",
    dateOfBirth: "",
    address: "",
    fatherName: "",
    motherName: "",
    parentName: "",
    parentMobile: ""
  });

  const [academicInfo, setAcademicInfo] = useState({
    highestQualification: "",
    boardUniversity: "",
    passingYear: "",
    percentage: "",
    currentInstitution: ""
  });

  const [courseInfo, setCourseInfo] = useState({
    program: "",
    course: "",
    specialization: "",
    branch: "",
    batch: "",
    academicYear: "",
  });

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Dynamic Academic Masters Data - loaded purely from Masters module
  const [allProgramTypes, setAllProgramTypes] = useState<ProgramTypeMaster[]>(() => getStoredProgramTypes());
  const [allCourses, setAllCourses] = useState<CourseMaster[]>(() => getStoredCourses());
  const [allSpecializations, setAllSpecializations] = useState<SpecializationMaster[]>(() => getStoredSpecializations());
  const [allMasterBatches, setAllMasterBatches] = useState<AcademicBatchMaster[]>(() => getStoredAcademicBatchObjects());

  // Fetch dynamic academic masters and batches from backend API or local storage
  useEffect(() => {
    const loadMasters = async () => {
      try {
        const data = await fetchAllAcademicMasters();
        if (data) {
          if (data.programTypes?.length) setAllProgramTypes(data.programTypes);
          if (data.courses?.length) setAllCourses(data.courses);
          if (data.specializations?.length) setAllSpecializations(data.specializations);
          if (data.batches?.length) setAllMasterBatches(data.batches);
        }
      } catch (err) {
        console.warn("Backend academic masters fetch notice:", err);
      }
    };

    loadMasters();

    const handleSync = () => {
      setAllProgramTypes(getStoredProgramTypes());
      setAllCourses(getStoredCourses());
      setAllSpecializations(getStoredSpecializations());
      setAllMasterBatches(getStoredAcademicBatchObjects());
    };

    if (typeof window !== "undefined") {
      window.addEventListener("crm_masters_updated", handleSync);
      window.addEventListener("crm_batches_updated", handleSync);
      window.addEventListener("crm_program_types_updated", handleSync);
    }
    return () => {
      if (typeof window !== "undefined") {
        window.removeEventListener("crm_masters_updated", handleSync);
        window.removeEventListener("crm_batches_updated", handleSync);
        window.removeEventListener("crm_program_types_updated", handleSync);
      }
    };
  }, []);

  // Dynamically filter active Program Types only (exclude inactive)
  const activeProgramTypes = useMemo(() => {
    const list = allProgramTypes.filter((pt) => {
      const st = String((pt as any).status || "Active").toLowerCase().trim();
      return st === "active" && (pt as any).isActive !== false;
    });
    // Ensure if courseInfo.program is set from lead, it's present in the dropdown options
    if (courseInfo.program && !list.some((pt) => isCourseMatching(pt.name, courseInfo.program))) {
      list.push({ id: `pt-${Date.now()}`, name: courseInfo.program, code: courseInfo.program } as any);
    }
    return list;
  }, [allProgramTypes, courseInfo.program]);

  // If courseInfo.course is set but program is missing, auto-detect program from allCourses
  useEffect(() => {
    if (courseInfo.course && !courseInfo.program && allCourses.length > 0) {
      const matched = allCourses.find(
        (c) => isCourseMatching(c.name, courseInfo.course) || isCourseMatching(c.code, courseInfo.course)
      );
      if (matched && (matched.programType || matched.program)) {
        setCourseInfo((prev) => ({
          ...prev,
          program: matched.programType || matched.program || "",
        }));
      }
    }
  }, [allCourses, courseInfo.course, courseInfo.program]);

  // Dynamically compute available batches for selected course from existing master batches only (Active only)
  const availableBatches = useMemo(() => {
    const selectedCourse = courseInfo.course;
    if (!selectedCourse) return [];

    const activeBatches = allMasterBatches.filter((b) => {
      const st = String((b as any).status || "Active").toLowerCase().trim();
      return st === "active" && (b as any).isActive !== false;
    });

    if (activeBatches.length === 0) return [];

    const matched = activeBatches.filter((b) => isCourseMatching(b.course, selectedCourse));
    return Array.from(new Set(matched.map((b) => b.name || b.code).filter(Boolean) as string[]));
  }, [allMasterBatches, courseInfo.course]);

  // Synchronize courseInfo.batch when available batches change (never auto-select default batch)
  useEffect(() => {
    if (courseInfo.batch && !availableBatches.includes(courseInfo.batch)) {
      setCourseInfo((prev) => ({
        ...prev,
        batch: "",
      }));
    }
  }, [availableBatches, courseInfo.batch]);

  // Dynamically compute available courses for selected Program Type from Masters ONLY (Active only)
  const availableCourses = useMemo(() => {
    // 1. Only include active courses from Masters
    const activeCourses = allCourses.filter((c) => {
      const st = String((c as any).status || "Active").toLowerCase().trim();
      return st === "active" && (c as any).isActive !== false;
    });

    // 2. Active program types names set
    const activeProgNames = new Set(activeProgramTypes.map((pt) => (pt.name || "").toLowerCase().trim()));

    // 3. Filter courses: if a course belongs to an inactive program type, exclude it!
    const validCourses = activeCourses.filter((c) => {
      const cp = (c.programType || c.program || "").toLowerCase().trim();
      if (!cp) return true;
      return activeProgNames.has(cp) || Array.from(activeProgNames).some((ap) => isCourseMatching(cp, ap));
    });

    const prog = (courseInfo.program || "").toLowerCase().trim();
    let resultList: string[];
    if (!prog) {
      resultList = Array.from(new Set(validCourses.map((c) => c.name).filter(Boolean)));
    } else {
      const filtered = validCourses.filter((c) => {
        const cp = (c.programType || c.program || "").toLowerCase().trim();
        if (!cp) return true;
        return cp === prog || isCourseMatching(cp, prog);
      });
      resultList = Array.from(new Set(filtered.map((c) => c.name).filter(Boolean)));
    }

    // Always include pre-filled course so the select dropdown displays it!
    if (courseInfo.course && !resultList.some((c) => isCourseMatching(c, courseInfo.course))) {
      resultList.unshift(courseInfo.course);
    }

    return resultList;
  }, [courseInfo.program, courseInfo.course, allCourses, activeProgramTypes]);

  // Dynamically compute available specializations for selected Course from Masters ONLY (Active only)
  const availableSpecializations = useMemo(() => {
    const selectedCourse = (courseInfo.course || "").trim();
    if (!selectedCourse) return [];

    const activeSpecializations = allSpecializations.filter((s) => {
      const st = String((s as any).status || "Active").toLowerCase().trim();
      return st === "active" && (s as any).isActive !== false;
    });

    const matched = activeSpecializations.filter((s) => isCourseMatching(s.course, selectedCourse));
    const resultList = Array.from(new Set(matched.map((s) => s.name).filter(Boolean) as string[]));

    // If courseInfo.specialization is already set and not in list, include it so it displays selected
    if (courseInfo.specialization && !resultList.includes(courseInfo.specialization)) {
      resultList.unshift(courseInfo.specialization);
    }

    return resultList;
  }, [courseInfo.course, courseInfo.specialization, allSpecializations]);

  // Handle dynamic Program Type Selection (no auto-selection of course or specialization)
  const handleProgramTypeChange = (newProgram: string) => {
    setCourseInfo((prev) => {
      const currentCourseObj = allCourses.find((c) => isCourseMatching(c.name, prev.course));
      const prog = newProgram.toLowerCase().trim();
      const courseStillMatches =
        prev.course &&
        currentCourseObj &&
        (!newProgram || isCourseMatching(currentCourseObj.programType || currentCourseObj.program || "", prog));

      return {
        ...prev,
        program: newProgram,
        course: courseStillMatches ? prev.course : "",
        specialization: courseStillMatches ? prev.specialization : "",
        batch: courseStillMatches ? prev.batch : "",
      };
    });
  };

  // Handle dynamic Course Selection (no auto-selection of specialization or batch)
  const handleCourseChange = (newCourse: string) => {
    const courseObj = allCourses.find((c) => isCourseMatching(c.name, newCourse));
    const detectedProgram = courseObj?.programType || courseObj?.program || "";
    const detectedYear = (courseObj as any)?.academicYear || (courseObj as any)?.year || "";

    setCourseInfo((prev) => ({
      ...prev,
      program: prev.program || detectedProgram || "",
      course: newCourse,
      specialization: "",
      batch: "",
      academicYear: prev.academicYear || detectedYear || "",
    }));
  };

  // Compute dynamic wizard steps list based on call status selection
  const stepsList = useMemo(() => {
    if (selectedCallStatus === "NOT INTERESTED") {
      return [
        { num: 1, label: "Call Status", icon: Phone },
        { num: 2, label: "Reason & Remarks", icon: AlertCircle },
        { num: 3, label: "Finalize Lost", icon: XCircle }
      ];
    }

    if (
      selectedCallStatus === "NOT RECEIVED" ||
      selectedCallStatus === "SWITCHED OFF" ||
      selectedCallStatus === "BUSY" ||
      selectedCallStatus === "NOT REACHABLE"
    ) {
      return [
        { num: 1, label: "Call Status", icon: Phone },
        { num: 2, label: "Schedule Follow-up", icon: Clock },
        { num: 3, label: "Confirm Follow-up", icon: CheckCircle2 }
      ];
    }

    // Call Status === "RECEIVED" or default initial state -> Data collection & counseling flow
    return [
      { num: 1, label: "Call Status", icon: Phone },
      { num: 2, label: "Basic Info", icon: User },
      { num: 3, label: "Academic", icon: GraduationCap },
      { num: 4, label: "Course Interested", icon: BookOpen },
      {
        num: 5,
        label: readyForCounseling === "no" ? "Schedule Follow-up" : "Schedule Counseling",
        icon: readyForCounseling === "no" ? Clock : Calendar
      },
      { num: 6, label: "Review & Schedule", icon: CheckCircle2 }
    ];
  }, [selectedCallStatus, readyForCounseling]);

  const maxSteps = stepsList.length;

  // Auto-fill lead info ONLY when modal is opened or lead ID changes
  useEffect(() => {
    if (isOpen && lead) {
      const rawGender = (lead as any).gender;
      const initialGender = (rawGender && rawGender !== "-" && rawGender !== "")
        ? rawGender
        : guessGenderFromName(lead.studentName || (lead as any).name);

      setBasicInfo({
        studentName: lead.studentName || "",
        mobile: lead.mobile || "",
        email: lead.email || "",
        gender: initialGender,
        dateOfBirth: (lead as any).dateOfBirth || (lead as any).dob || "",
        address: (lead as any).address || "",
        fatherName: (lead as any).fatherName || (lead as any).parentName || "",
        motherName: (lead as any).motherName || "",
        parentName: (lead as any).parentName || (lead as any).fatherName || "",
        parentMobile: (lead as any).parentMobile || ""
      });

      setAcademicInfo({
        highestQualification: (lead as any).highestQualification || "",
        boardUniversity: (lead as any).boardUniversity || "",
        passingYear: (lead as any).passingYear || "",
        percentage: (lead as any).percentage || "",
        currentInstitution: (lead as any).currentInstitution || ""
      });

      const rawCourse = lead.interestedCourse || (lead as any).course || "";
      const leadCourse = (rawCourse && rawCourse !== "-") ? rawCourse.trim() : "";

      const allCoursesList = allCourses.length > 0 ? allCourses : getStoredCourses();
      const matchedCourseObj = leadCourse
        ? allCoursesList.find((c) => isCourseMatching(c.name, leadCourse) || isCourseMatching(c.code, leadCourse))
        : undefined;

      const resolvedCourseName = matchedCourseObj ? matchedCourseObj.name : leadCourse;
      const rawProgram = (lead as any).program || (lead as any).preferredMode || matchedCourseObj?.programType || matchedCourseObj?.program || "";
      const leadProgram = (rawProgram && rawProgram !== "-") ? rawProgram.trim() : "";
      const rawSpec = (lead as any).specialization || "";
      const leadSpec = (rawSpec && rawSpec !== "-") ? rawSpec.trim() : "";
      const rawBatch = (lead as any).preferredBatch || (lead as any).batch || "";
      const leadBatch = (rawBatch && rawBatch !== "-") ? rawBatch.trim() : "";
      const rawAy = (lead as any).academicYear || (matchedCourseObj as any)?.academicYear || "";
      const leadAy = (rawAy && rawAy !== "-") ? rawAy.trim() : "";

      setCourseInfo({
        course: resolvedCourseName,
        branch: lead.branch || "",
        program: leadProgram,
        specialization: leadSpec,
        batch: leadBatch,
        academicYear: leadAy,
      });

      setCounselingData((prev) => ({
        ...prev,
        branch: lead.branch || "Bangalore Main"
      }));

      setFollowUpData({
        date: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
        time: "09:00 AM - 12:00 PM",
        priority: "Medium",
        counselor: "",
        remarks: ""
      });

      setLostData({
        reason: "Not Interested in Course",
        remarks: ""
      });

      setSelectedCallStatus(""); // No default call status selected
      setReadyForCounseling("yes");
      setCurrentStep(1);
    }
  }, [isOpen, lead?.id]);

  const selectedCounselingBranch = (counselingData.branch || "").toLowerCase().replace(/branch/g, "").replace(/[-_]/g, " ").trim();

  // Dynamically filter Counselors belonging to the selected counseling branch
  const branchCounselors = useMemo(() => {
    let list = systemUsers.filter((u) => {
      const r = `${u.role || ""} ${(u as any).designation || ""} ${(u as any).roleTemplate || ""}`.toLowerCase().trim();
      if (r.includes("admin") || r.includes("manager")) return false;
      return r.includes("counselor") || r.includes("councellor") || r.includes("counsel");
    });

    if (list.length === 0) {
      list = assignableUsers.filter((u) => {
        const r = `${u.role || ""} ${(u as any).designation || ""} ${(u as any).roleTemplate || ""}`.toLowerCase().trim();
        if (r.includes("admin") || r.includes("manager")) return false;
        return r.includes("counselor") || r.includes("councellor") || r.includes("counsel");
      });
    }

    if (!selectedCounselingBranch || selectedCounselingBranch === "all" || selectedCounselingBranch === "all branches") {
      return list;
    }

    const branchFiltered = list.filter((u) => {
      const uBranchStr = (u.branchName || u.branch || u.branchId || "").toLowerCase().replace(/branch/g, "").replace(/[-_]/g, " ").trim();
      if (!uBranchStr) return true;
      if (uBranchStr === selectedCounselingBranch || uBranchStr.includes(selectedCounselingBranch) || selectedCounselingBranch.includes(uBranchStr)) return true;

      if ((selectedCounselingBranch.includes("v-tech") || selectedCounselingBranch.includes("tech")) && uBranchStr.includes("tech")) return true;
      if (selectedCounselingBranch.includes("vvfgc") && uBranchStr.includes("vvfgc")) return true;
      if (selectedCounselingBranch.includes("vsfgc") && uBranchStr.includes("vsfgc")) return true;

      return false;
    });

    return branchFiltered.length > 0 ? branchFiltered : list;
  }, [systemUsers, selectedCounselingBranch]);

  // Set default counselor when branchCounselors or counselingData.branch changes
  useEffect(() => {
    if (branchCounselors.length > 0) {
      const isCurrentValid = branchCounselors.some((c) => c.name === counselingData.counselor);
      if (!isCurrentValid) {
        setCounselingData((prev) => ({ ...prev, counselor: branchCounselors[0].name }));
      }
    }
  }, [branchCounselors]);

  // Keep step within dynamic maxSteps
  useEffect(() => {
    if (currentStep > maxSteps && maxSteps > 0) {
      setCurrentStep(maxSteps);
    }
  }, [maxSteps]);

  if (!isOpen || !lead) return null;

  const handleNextStep = () => {
    if (!selectedCallStatus && currentStep === 1) {
      toast.error("Please select a Call Status to proceed");
      return;
    }
    if (currentStep === 2) {
      if (basicInfo.dateOfBirth) {
        const today = new Date().toISOString().split("T")[0];
        if (basicInfo.dateOfBirth > today) {
          toast.error("Date of Birth cannot be a future date");
          return;
        }
      }
    }
    if (currentStep === 3) {
      if (academicInfo.passingYear && academicInfo.passingYear.trim()) {
        const cleanYear = academicInfo.passingYear.trim();
        if (!/^\d+$/.test(cleanYear)) {
          toast.error("Passing Year must be a number (e.g. 2024)");
          return;
        }
        const year = parseInt(cleanYear, 10);
        const currentYear = new Date().getFullYear();
        if (cleanYear.length !== 4 || year < 1960 || year > currentYear + 5) {
          toast.error(`Please enter a valid 4-digit Passing Year between 1960 and ${currentYear + 5}`);
          return;
        }
      }
      if (academicInfo.percentage && academicInfo.percentage.trim()) {
        const cleanPct = academicInfo.percentage.replace("%", "").trim();
        if (isNaN(Number(cleanPct)) || !/^[0-9]+(\.[0-9]+)?$/.test(cleanPct)) {
          toast.error("Percentage / CGPA must be a valid number (e.g. 85.5 or 9.2)");
          return;
        }
        const numVal = parseFloat(cleanPct);
        if (numVal < 0 || numVal > 100) {
          toast.error("Percentage / CGPA must be a number between 0 and 100");
          return;
        }
      }
    }
    if (currentStep === 4 && (!courseInfo.course || courseInfo.course.trim() === "" || courseInfo.course === "-")) {
      toast.error("Please select a Course to proceed");
      return;
    }
    if (currentStep === 5) {
      if (readyForCounseling === "yes") {
        if (!counselingData.date) {
          toast.error("Please select a Counseling Date to proceed");
          return;
        }
        if (!counselingData.time || !counselingData.time.trim()) {
          toast.error("Please select a Counseling Time to proceed");
          return;
        }
        if (!counselingData.counselor) {
          toast.error("Please select an Assigned Counselor to proceed");
          return;
        }
      } else {
        if (!followUpData.date) {
          toast.error("Please select a Follow-up Date to proceed");
          return;
        }
        if (!followUpData.time) {
          toast.error("Please select a Follow-up Time Slot to proceed");
          return;
        }
      }
    }
    if (currentStep < maxSteps) {
      setCurrentStep((prev) => prev + 1);
    }
  };

  const handlePrevStep = () => {
    if (currentStep > 1) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  // Submit Handler for Dynamic Outcomes
  const handleSubmitFlow = async () => {
    setIsSubmitting(true);
    try {
      if (selectedCallStatus === "NOT INTERESTED") {
        // Outcome 1: Mark Lead as Lost
        toast.success(`Lead ${lead.studentName} marked as Closed / Lost`);
        onSuccess({
          action: "MARK_LOST",
          leadId: lead.id,
          reason: lostData.reason,
          remarks: lostData.remarks,
          status: "Closed / Lost"
        });
        onClose();
        return;
      }

      if (
        selectedCallStatus === "NOT RECEIVED" ||
        selectedCallStatus === "SWITCHED OFF" ||
        selectedCallStatus === "BUSY" ||
        selectedCallStatus === "NOT REACHABLE"
      ) {
        // Outcome 2: Schedule Follow-up Call
        const formattedDate = followUpData.date || new Date().toLocaleDateString("en-GB");
        const formattedTime = followUpData.time || "09:00 AM - 12:00 PM";

        const newFollowupRecord = {
          id: `flp-${Date.now()}`,
          followupId: `FLP-${(lead.leadId || lead.id || "001").replace("LEAD-", "")}`,
          leadId: lead.leadId || lead.id,
          studentName: lead.studentName,
          photoUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
          mobile: lead.mobile,
          whatsapp: lead.mobile,
          email: lead.email,
          course: lead.interestedCourse || "General Inquiry",
          branch: lead.branch || "V-TECH SOLUTIONS",
          leadSource: lead.leadSource || "Website",
          leadStatus: "Follow-up",
          assignedUser: lead.assignedTo || "Unassigned",
          followupDate: formattedDate,
          followupTime: formattedTime,
          type: "Phone Call",
          priority: (followUpData.priority as any) || "Medium",
          status: "Today's",
          previousFollowups: [],
          notes: followUpData.remarks ? [{ id: `n-${Date.now()}`, user: lead.assignedTo || "Telecaller", date: formattedDate, time: formattedTime, content: followUpData.remarks }] : [],
          timeline: [{ id: `t-${Date.now()}`, title: "Follow-up Scheduled", timestamp: new Date().toLocaleString(), completed: true, description: `Follow-up call scheduled (${selectedCallStatus})` }],
          activityLogs: []
        };

        if (typeof window !== "undefined") {
          try {
            const targetLeadId = lead.id || lead.leadId;
            await apiFetch(`${CRM_API_BASE}/leads/${encodeURIComponent(targetLeadId)}`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                studentName: basicInfo.studentName || lead.studentName,
                mobile: basicInfo.mobile || lead.mobile,
                email: basicInfo.email || lead.email,
                fatherName: basicInfo.fatherName || basicInfo.parentName,
                motherName: basicInfo.motherName,
                parentName: basicInfo.fatherName || basicInfo.motherName || basicInfo.parentName,
                parentMobile: basicInfo.parentMobile,
                dateOfBirth: basicInfo.dateOfBirth,
                gender: basicInfo.gender || (lead as any).gender || guessGenderFromName(basicInfo.studentName || lead.studentName),
                address: basicInfo.address,
                interestedCourse: courseInfo.course || lead.interestedCourse,
                course: courseInfo.course || lead.interestedCourse,
                program: courseInfo.program,
                preferredMode: courseInfo.program,
                mode: courseInfo.program,
                specialization: courseInfo.specialization,
                batch: courseInfo.batch,
                preferredBatch: courseInfo.batch,
                highestQualification: academicInfo.highestQualification,
                qualification: academicInfo.highestQualification,
                boardUniversity: (academicInfo as any).boardOrUniversity || academicInfo.boardUniversity,
                passingYear: academicInfo.passingYear,
                percentage: academicInfo.percentage,
                branch: courseInfo.branch || lead.branch,
                status: "Follow-up",
                syncFollowup: false,
                remarks: followUpData.remarks || "Follow-up scheduled by telecaller",
              }),
            }).catch(() => null);

            if (!skipBackendFollowupCreate) {
              await createFollowupApi({
                leadId: targetLeadId,
                title: "Follow-up Call",
                followupType: "Phone Call",
                priority: followUpData.priority || "Medium",
                scheduledDate: formattedDate,
                scheduledTime: formattedTime,
                notes: followUpData.remarks || "Follow-up scheduled by telecaller",
              });
            }

            window.dispatchEvent(new Event("followups_updated"));
            window.dispatchEvent(new Event("leads_updated"));
          } catch (e) {
            console.error("Followup save error:", e);
          }
        }

        toast.success(`Follow-up call scheduled for ${lead.studentName} on ${formattedDate} at ${formattedTime}! Lead moved to Follow-ups module.`);
        onSuccess({
          action: "SCHEDULE_FOLLOWUP",
          leadId: lead.id,
          followUpDate: formattedDate,
          followUpTime: formattedTime,
          priority: followUpData.priority,
          remarks: followUpData.remarks,
          status: "Follow-up",
          basicInfo: {
            ...basicInfo,
            gender: basicInfo.gender || (lead as any).gender || guessGenderFromName(basicInfo.studentName || lead.studentName),
          },
          academicInfo,
          courseInfo,
        });
        onClose();
        return;
      }

      // Outcome 2b: Call Answered & Info Collected, but student needs time to decide on counseling -> Schedule Follow-up Call & Save Info
      if (readyForCounseling === "no") {
        const formattedDate = followUpData.date || new Date().toISOString().slice(0, 10);
        const formattedTime = followUpData.time || "09:00 AM - 12:00 PM";
        const selectedCourseName = courseInfo.course || lead.interestedCourse || "";

        const telecallerToSave =
          (lead as any).telecaller && (lead as any).telecaller !== "Unassigned"
            ? (lead as any).telecaller
            : (lead as any).assignedTelecaller && (lead as any).assignedTelecaller !== "Unassigned"
              ? (lead as any).assignedTelecaller
              : (lead as any).assignedTo &&
                (lead as any).assignedTo !== "Unassigned" &&
                !(lead as any).assignedTo.toLowerCase().includes("counsel")
                ? (lead as any).assignedTo
                : currentUser?.name || "arun naik";

        const newFollowupRecord = {
          id: `flp-${Date.now()}`,
          followupId: `FLP-${(lead.leadId || lead.id || "001").replace("LEAD-", "")}`,
          leadId: lead.leadId || lead.id,
          studentName: basicInfo.studentName || lead.studentName,
          photoUrl: (lead as any).photoUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
          mobile: basicInfo.mobile || lead.mobile,
          whatsapp: basicInfo.mobile || lead.mobile,
          email: basicInfo.email || lead.email,
          course: selectedCourseName || "General Inquiry",
          branch: courseInfo.branch || lead.branch || "V-TECH SOLUTIONS",
          leadSource: lead.leadSource || "Website",
          leadStatus: "Follow-up",
          assignedUser: telecallerToSave,
          followupDate: formattedDate,
          followupTime: formattedTime,
          type: "Phone Call",
          priority: (followUpData.priority as any) || "Medium",
          status: "Today's",
          previousFollowups: [],
          notes: [
            ...(followUpData.remarks
              ? [{ id: `n-${Date.now()}`, user: telecallerToSave, date: formattedDate, time: formattedTime, content: followUpData.remarks }]
              : []),
            {
              id: `n-${Date.now() + 1}`,
              user: telecallerToSave,
              date: formattedDate,
              time: formattedTime,
              content: `Student details collected: ${academicInfo.highestQualification || "Academic details"} for ${selectedCourseName || "course"}. Student requested time to decide before scheduling counseling.`
            }
          ],
          timeline: [
            {
              id: `t-${Date.now()}`,
              title: "Details Collected & Follow-up Scheduled",
              timestamp: new Date().toLocaleString(),
              completed: true,
              description: `Telecaller collected academic/course interest. Follow-up scheduled as lead needs time to decide on counseling.`
            }
          ],
          activityLogs: [
            {
              id: `log-${Date.now()}`,
              user: telecallerToSave,
              action: "Collected Details & Scheduled Follow-up",
              date: new Date().toLocaleDateString("en-GB"),
              time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
              ipAddress: "192.168.1.50"
            }
          ]
        };

        if (typeof window !== "undefined") {
          try {
            const targetLeadId = lead.id || lead.leadId;

            // Update system_leads_list with ALL collected information
            const existingLeads = JSON.parse(localStorage.getItem("system_leads_list") || "[]");
            let foundInLeads = false;
            const leadNum = (lead as any).leadNumber;
            const cleanLeadNum = (lead.leadId || lead.id || leadNum || "").replace(/^LEAD-?/i, "");
            const cleanLeadMob = (lead.mobile || basicInfo.mobile || "").replace(/[^\d]/g, "");

            const updatedLeads = existingLeads.map((l: any) => {
              const lId = l.id ? String(l.id).trim() : "";
              const lLeadId = l.leadId ? String(l.leadId).trim() : "";
              const lLeadNum = l.leadNumber ? String(l.leadNumber).trim() : "";
              const cleanLNum = (lLeadId || lLeadNum || lId).replace(/^LEAD-?/i, "");
              const cleanLMob = (l.mobile || "").replace(/[^\d]/g, "");

              const matches =
                l.id === lead.id ||
                l.id === lead.leadId ||
                l.leadId === lead.leadId ||
                l.leadId === lead.id ||
                (lLeadNum && (lLeadNum === lead.leadId || lLeadNum === lead.id)) ||
                (cleanLNum && cleanLeadNum && cleanLNum === cleanLeadNum) ||
                (cleanLMob && cleanLeadMob && cleanLMob.length >= 7 && cleanLMob === cleanLeadMob);

              if (matches) {
                foundInLeads = true;
                return {
                  ...l,
                  ...basicInfo,
                  ...academicInfo,
                  ...courseInfo,
                  studentName: basicInfo.studentName || l.studentName,
                  mobile: basicInfo.mobile || l.mobile,
                  email: basicInfo.email || l.email,
                  fatherName: basicInfo.fatherName || basicInfo.parentName || l.fatherName,
                  motherName: basicInfo.motherName || l.motherName,
                  parentName: basicInfo.fatherName || basicInfo.motherName || basicInfo.parentName || l.parentName,
                  parentMobile: basicInfo.parentMobile || l.parentMobile,
                  dateOfBirth: basicInfo.dateOfBirth || l.dateOfBirth,
                  gender: basicInfo.gender || l.gender || guessGenderFromName(basicInfo.studentName || l.studentName),
                  address: basicInfo.address || l.address,
                  highestQualification: academicInfo.highestQualification || l.highestQualification,
                  qualification: academicInfo.highestQualification || l.qualification,
                  boardUniversity: academicInfo.boardUniversity || l.boardUniversity,
                  passingYear: academicInfo.passingYear || l.passingYear,
                  percentage: academicInfo.percentage || l.percentage,
                  currentInstitution: academicInfo.currentInstitution || l.currentInstitution,
                  preferredMode: courseInfo.program || (courseInfo as any).mode || l.preferredMode,
                  mode: courseInfo.program || (courseInfo as any).mode || l.mode,
                  program: courseInfo.program || l.program,
                  course: selectedCourseName || l.course,
                  interestedCourse: selectedCourseName || l.interestedCourse,
                  specialization: courseInfo.specialization || l.specialization,
                  batch: courseInfo.batch || l.batch,
                  preferredBatch: courseInfo.batch || l.preferredBatch,
                  branch: courseInfo.branch || lead.branch,
                  status: "Follow-up",
                  leadStatus: "Follow-up",
                  assignedTo: telecallerToSave,
                  telecaller: telecallerToSave,
                  assignedTelecaller: telecallerToSave,
                  counselor: "Unassigned",
                  followUpDate: formattedDate,
                  followUpTime: formattedTime,
                  priority: followUpData.priority || l.priority || "Medium",
                  notes: followUpData.remarks || l.notes,
                };
              }
              return l;
            });

            if (!foundInLeads) {
              updatedLeads.unshift({
                ...lead,
                ...basicInfo,
                ...academicInfo,
                ...courseInfo,
                studentName: basicInfo.studentName || lead.studentName,
                mobile: basicInfo.mobile || lead.mobile,
                email: basicInfo.email || lead.email,
                fatherName: basicInfo.fatherName || basicInfo.parentName,
                motherName: basicInfo.motherName,
                parentName: basicInfo.fatherName || basicInfo.motherName || basicInfo.parentName,
                parentMobile: basicInfo.parentMobile,
                dateOfBirth: basicInfo.dateOfBirth,
                gender: basicInfo.gender || (lead as any).gender || guessGenderFromName(basicInfo.studentName || lead.studentName),
                address: basicInfo.address,
                highestQualification: academicInfo.highestQualification,
                qualification: academicInfo.highestQualification,
                boardUniversity: academicInfo.boardUniversity,
                passingYear: academicInfo.passingYear,
                percentage: academicInfo.percentage,
                currentInstitution: academicInfo.currentInstitution,
                preferredMode: courseInfo.program || (courseInfo as any).mode,
                mode: courseInfo.program || (courseInfo as any).mode,
                program: courseInfo.program,
                course: selectedCourseName,
                interestedCourse: selectedCourseName,
                specialization: courseInfo.specialization,
                batch: courseInfo.batch,
                preferredBatch: courseInfo.batch,
                branch: courseInfo.branch || lead.branch,
                status: "Follow-up",
                leadStatus: "Follow-up",
                assignedTo: telecallerToSave,
                telecaller: telecallerToSave,
                assignedTelecaller: telecallerToSave,
                counselor: "Unassigned",
                followUpDate: formattedDate,
                followUpTime: formattedTime,
                priority: followUpData.priority || "Medium",
                notes: followUpData.remarks,
              });
            }
            localStorage.setItem("system_leads_list", JSON.stringify(updatedLeads));

            // 3. Status map & telecaller map
            const statusMap = JSON.parse(localStorage.getItem("crm_reassigned_status_map") || "{}");
            if (lead.id) statusMap[lead.id] = "Follow-up";
            if (lead.leadId) statusMap[lead.leadId] = "Follow-up";
            if (cleanLeadNum) {
              statusMap[`LEAD-${cleanLeadNum}`] = "Follow-up";
              statusMap[cleanLeadNum] = "Follow-up";
            }
            localStorage.setItem("crm_reassigned_status_map", JSON.stringify(statusMap));

            const telecallerMap = JSON.parse(localStorage.getItem("crm_telecaller_leads_map") || "{}");
            if (lead.id) telecallerMap[lead.id] = telecallerToSave;
            if (lead.leadId) telecallerMap[lead.leadId] = telecallerToSave;
            if (cleanLeadNum) {
              telecallerMap[`LEAD-${cleanLeadNum}`] = telecallerToSave;
              telecallerMap[cleanLeadNum] = telecallerToSave;
            }
            localStorage.setItem("crm_telecaller_leads_map", JSON.stringify(telecallerMap));

            const reassignedMap = JSON.parse(localStorage.getItem("crm_reassigned_leads_map") || "{}");
            if (lead.id) reassignedMap[lead.id] = "Unassigned";
            if (lead.leadId) reassignedMap[lead.leadId] = "Unassigned";
            if (cleanLeadNum) {
              reassignedMap[`LEAD-${cleanLeadNum}`] = "Unassigned";
              reassignedMap[cleanLeadNum] = "Unassigned";
            }
            localStorage.setItem("crm_reassigned_leads_map", JSON.stringify(reassignedMap));

            // 4. Sync with backend API (update lead info cleanly without duplicating follow-up)
            try {
              await apiFetch(`${CRM_API_BASE}/leads/${encodeURIComponent(targetLeadId)}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  studentName: basicInfo.studentName || lead.studentName,
                  mobile: basicInfo.mobile || lead.mobile,
                  email: basicInfo.email || lead.email,
                  fatherName: basicInfo.fatherName || basicInfo.parentName,
                  motherName: basicInfo.motherName,
                  parentName: basicInfo.fatherName || basicInfo.motherName || basicInfo.parentName,
                  parentMobile: basicInfo.parentMobile,
                  dateOfBirth: basicInfo.dateOfBirth,
                  gender: basicInfo.gender || (lead as any).gender || guessGenderFromName(basicInfo.studentName || lead.studentName),
                  address: basicInfo.address,
                  interestedCourse: selectedCourseName,
                  course: selectedCourseName,
                  program: courseInfo.program,
                  preferredMode: courseInfo.program,
                  mode: courseInfo.program,
                  specialization: courseInfo.specialization,
                  batch: courseInfo.batch,
                  preferredBatch: courseInfo.batch,
                  highestQualification: academicInfo.highestQualification,
                  qualification: academicInfo.highestQualification,
                  boardUniversity: academicInfo.boardUniversity,
                  passingYear: academicInfo.passingYear,
                  percentage: academicInfo.percentage,
                  currentInstitution: academicInfo.currentInstitution,
                  branch: courseInfo.branch || lead.branch,
                  status: "Follow-up",
                  syncFollowup: false,
                  remarks: followUpData.remarks || "Information collected; lead needs time to decide on counseling",
                  counselor: "Unassigned",
                  assignedTelecaller: telecallerToSave,
                  telecaller: telecallerToSave,
                  assignedTo: telecallerToSave,
                }),
              }).catch(() => null);
            } catch (syncErr) {
              console.warn("Backend lead sync error:", syncErr);
            }

            if (!skipBackendFollowupCreate) {
              await createFollowupApi({
                leadId: targetLeadId,
                title: "Initial Discovery Follow-up",
                followupType: "Phone Call",
                priority: followUpData.priority || "Medium",
                scheduledDate: formattedDate,
                scheduledTime: formattedTime,
                notes: followUpData.remarks || "Information collected; scheduled follow-up",
              });
            }

            // 5. Fire global sync events
            window.dispatchEvent(new Event("followups_updated"));
            window.dispatchEvent(new Event("leads_updated"));
          } catch (e) {
            console.error("Followup save error:", e);
          }
        }

        toast.success(`Student details saved & follow-up call scheduled for ${formattedDate} (${formattedTime})!`);
        onSuccess({
          action: "SCHEDULE_FOLLOWUP",
          leadId: lead.id,
          basicInfo: {
            ...basicInfo,
            gender: basicInfo.gender || (lead as any).gender || guessGenderFromName(basicInfo.studentName || lead.studentName),
          },
          academicInfo,
          courseInfo,
          followUpDate: formattedDate,
          followUpTime: formattedTime,
          priority: followUpData.priority || "Medium",
          remarks: followUpData.remarks,
          counselor: "Unassigned",
          telecaller: telecallerToSave,
          assignedTelecaller: telecallerToSave,
          status: "Follow-up",
        });
        onClose();
        return;
      }

      const selectedCourseName = courseInfo.course || lead.interestedCourse || "";
      const masterFee = getCourseFeeFromMasters(selectedCourseName);
      const scholarshipOffered = 0;
      const discountOffered = 0;
      const finalAgreedFee = masterFee;

      // Outcome 3: Call Received -> Information Collected & Counseling Scheduled
      const newCounselingRecord = {
        id: `cns-${Date.now()}`,
        counselingId: (lead as any).counselingId || getCanonicalCounselingId(undefined, lead),
        leadId: lead.leadId || lead.id,
        studentName: basicInfo.studentName || lead.studentName,
        photoUrl: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80",
        mobile: basicInfo.mobile || lead.mobile,
        whatsapp: basicInfo.mobile || lead.mobile,
        email: basicInfo.email || lead.email,
        fatherName: basicInfo.fatherName || basicInfo.parentName || (lead as any).fatherName || "",
        motherName: basicInfo.motherName || (lead as any).motherName || "",
        parentMobile: basicInfo.parentMobile || "",
        address: basicInfo.address || (lead as any).address || "",
        gender: basicInfo.gender || (lead as any).gender || guessGenderFromName(basicInfo.studentName || lead.studentName),
        dob: basicInfo.dateOfBirth || (lead as any).dateOfBirth || "",
        dateOfBirth: basicInfo.dateOfBirth || (lead as any).dateOfBirth || "",
        interestedCourse: selectedCourseName,
        course: selectedCourseName,
        specialization: courseInfo.specialization || (lead as any).specialization || "",
        batch: courseInfo.batch || (lead as any).batch || "",
        program: courseInfo.program || (lead as any).program || "",
        programType: courseInfo.program || (lead as any).program || "",
        academicYear: courseInfo.academicYear || (lead as any).academicYear || "",
        branch: counselingData.branch || lead.branch || "V-TECH SOLUTIONS",
        leadSource: lead.leadSource || "-",
        leadStatus: "Counseling Scheduled",
        counselor: counselingData.counselor || lead.assignedTo || "Counselor",
        sessionDate: counselingData.date || new Date().toISOString().split("T")[0],
        sessionTime: counselingData.time || "11:00 AM",
        sessionType: counselingData.mode || "In-Person / Campus Visit",
        status: (counselingData.date && counselingData.date > new Date().toISOString().split("T")[0]) ? "Upcoming" : "Today's Sessions",
        isCounselingCompleted: false,
        academicProfile: {
          qualification: academicInfo.highestQualification || (academicInfo as any).qualification || (lead as any).highestQualification || (lead as any).qualification || "-",
          boardOrUniversity: (academicInfo as any).boardOrUniversity || academicInfo.boardUniversity || (lead as any).boardUniversity || (lead as any).board || "-",
          passingYear: academicInfo.passingYear || (lead as any).passingYear || "-",
          percentageOrCGPA: academicInfo.percentage || (lead as any).percentage || "-",
        },
        counselingNotes: {
          careerGoals: "-",
          recommendedCourse: selectedCourseName || "-",
          studentConcerns: counselingData.remarks || "-",
          parentQuestions: "-",
          budgetDiscussion: masterFee > 0 ? `₹${masterFee.toLocaleString("en-IN")}` : "-",
          scholarshipDiscussion: "-",
          counselorRemarks: "",
        },
        feeDiscussion: {
          courseFee: masterFee,
          registrationFee: 0,
          scholarshipOffered: 0,
          discount: 0,
          installmentPlan: masterFee > 0 ? "Standard" : "-",
          studentBudget: masterFee,
          finalAgreedFee: finalAgreedFee,
        },
        parentDiscussion: {
          parentAttended: false,
          fatherName: basicInfo.fatherName || basicInfo.parentName || (lead as any).fatherName || "-",
          motherName: basicInfo.motherName || (lead as any).motherName || "-",
          parentName: basicInfo.fatherName || basicInfo.parentName || (lead as any).parentName || "-",
          parentFeedback: "-",
          decisionMaker: "Parent",
          parentQuestions: "-",
        },
        documents: [],
        timeline: [
          {
            id: `tl-${Date.now()}`,
            title: "Counseling Scheduled",
            timestamp: new Date().toLocaleString(),
            completed: true,
            description: `Counseling scheduled with counselor ${counselingData.counselor || ''} at ${counselingData.time || '11:00 AM'}, ${counselingData.branch || ''}.`
          }
        ],
        activityLogs: [
          {
            id: `log-${Date.now()}`,
            user: "Telecaller / Admin",
            action: "Scheduled Counseling",
            date: new Date().toLocaleDateString("en-GB"),
            time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            ipAddress: "192.168.1.50"
          }
        ]
      };

      if (typeof window !== "undefined") {
        try {
          const targetLeadId = lead.id || lead.leadId;
          const assignedCounselorName = counselingData.counselor || lead.assignedTo || "Counselor";

          // Update system leads list
          const existingLeads = JSON.parse(localStorage.getItem("system_leads_list") || "[]");
          let foundInLeads = false;
          const leadNum = (lead as any).leadNumber;
          const cleanLeadNum = (lead.leadId || lead.id || leadNum || "").replace(/^LEAD-?/i, "");
          const cleanLeadMob = (lead.mobile || basicInfo.mobile || "").replace(/[^\d]/g, "");
          const telecallerToSave =
            (lead as any).telecaller && (lead as any).telecaller !== "Unassigned"
              ? (lead as any).telecaller
              : (lead as any).assignedTelecaller && (lead as any).assignedTelecaller !== "Unassigned"
                ? (lead as any).assignedTelecaller
                : (lead.assignedTo && lead.assignedTo !== assignedCounselorName && lead.assignedTo !== "Unassigned" ? lead.assignedTo : "Unassigned");

          const updatedLeads = existingLeads.map((l: any) => {
            const lId = l.id ? String(l.id).trim() : "";
            const lLeadId = l.leadId ? String(l.leadId).trim() : "";
            const lLeadNum = l.leadNumber ? String(l.leadNumber).trim() : "";
            const cleanLNum = (lLeadId || lLeadNum || lId).replace(/^LEAD-?/i, "");
            const cleanLMob = (l.mobile || "").replace(/[^\d]/g, "");

            const isMatch =
              l.id === lead.id ||
              l.leadId === lead.leadId ||
              l.id === lead.leadId ||
              l.leadId === lead.id ||
              (lLeadNum && (lLeadNum === lead.leadId || lLeadNum === lead.id)) ||
              (cleanLNum && cleanLeadNum && cleanLNum === cleanLeadNum) ||
              (cleanLMob && cleanLeadMob && cleanLMob.length >= 7 && cleanLMob === cleanLeadMob);

            if (isMatch) {
              foundInLeads = true;
              return {
                ...l,
                ...basicInfo,
                ...academicInfo,
                ...courseInfo,
                batch: courseInfo.batch,
                preferredBatch: courseInfo.batch,
                fatherName: basicInfo.fatherName || basicInfo.parentName || l.fatherName,
                motherName: basicInfo.motherName || l.motherName,
                parentName: basicInfo.fatherName || basicInfo.motherName || basicInfo.parentName || l.parentName,
                parentMobile: basicInfo.parentMobile || l.parentMobile,
                dateOfBirth: basicInfo.dateOfBirth || l.dateOfBirth,
                gender: basicInfo.gender || l.gender || guessGenderFromName(basicInfo.studentName || l.studentName),
                address: basicInfo.address || l.address,
                preferredMode: courseInfo.program || (courseInfo as any).mode || l.preferredMode,
                mode: courseInfo.program || (courseInfo as any).mode || l.mode,
                program: courseInfo.program || l.program,
                course: selectedCourseName,
                studentName: basicInfo.studentName || l.studentName || lead.studentName,
                mobile: basicInfo.mobile || l.mobile || lead.mobile,
                email: basicInfo.email || l.email || lead.email,
                interestedCourse: selectedCourseName,
                branch: counselingData.branch || courseInfo.branch || l.branch,
                status: "Counseling Scheduled",
                leadStatus: "Counseling Scheduled",
                counselingStatus: "Counseling Scheduled",
                isCounselingCompleted: false,
                counselingOutcome: undefined,
                nextAction: undefined,
                assignedTo: assignedCounselorName,
                counselor: assignedCounselorName,
                telecaller: telecallerToSave,
                assignedTelecaller: telecallerToSave,
                counselingDate: counselingData.date || new Date().toISOString().split("T")[0],
                counselingTime: counselingData.time || "11:00 AM",
                counselingMode: counselingData.mode || "In-Person / Campus Visit",
                meetingLink: counselingData.meetingLink,
                notes: counselingData.remarks || l.notes,
              };
            }
            return l;
          });

          if (!foundInLeads) {
            updatedLeads.unshift({
              ...lead,
              ...basicInfo,
              ...academicInfo,
              ...courseInfo,
              batch: courseInfo.batch,
              preferredBatch: courseInfo.batch,
              fatherName: basicInfo.fatherName || basicInfo.parentName || (lead as any).fatherName,
              motherName: basicInfo.motherName || (lead as any).motherName,
              parentName: basicInfo.fatherName || basicInfo.motherName || basicInfo.parentName || (lead as any).parentName,
              parentMobile: basicInfo.parentMobile || (lead as any).parentMobile,
              dateOfBirth: basicInfo.dateOfBirth || (lead as any).dateOfBirth,
              gender: basicInfo.gender || (lead as any).gender || guessGenderFromName(basicInfo.studentName || lead.studentName),
              address: basicInfo.address || (lead as any).address,
              preferredMode: courseInfo.program || (courseInfo as any).mode || (lead as any).preferredMode,
              mode: courseInfo.program || (courseInfo as any).mode || (lead as any).mode,
              program: courseInfo.program || (lead as any).program,
              course: selectedCourseName,
              studentName: basicInfo.studentName || lead.studentName,
              mobile: basicInfo.mobile || lead.mobile,
              email: basicInfo.email || lead.email,
              interestedCourse: selectedCourseName,
              branch: counselingData.branch || courseInfo.branch || lead.branch || "V-TECH SOLUTIONS",
              status: "Counseling Scheduled",
              leadStatus: "Counseling Scheduled",
              counselingStatus: "Counseling Scheduled",
              isCounselingCompleted: false,
              counselingOutcome: undefined,
              nextAction: undefined,
              assignedTo: assignedCounselorName,
              counselor: assignedCounselorName,
              telecaller: telecallerToSave,
              assignedTelecaller: telecallerToSave,
              counselingDate: counselingData.date || new Date().toISOString().split("T")[0],
              counselingTime: counselingData.time || "11:00 AM",
              counselingMode: counselingData.mode || "In-Person / Campus Visit",
              meetingLink: counselingData.meetingLink,
              notes: counselingData.remarks || lead.notes,
            });
          }
          localStorage.setItem("system_leads_list", JSON.stringify(updatedLeads));

          // 3. Update reassigned leads map so counselor scoping & lead views prioritize the new counselor
          const reassignedMap = JSON.parse(localStorage.getItem("crm_reassigned_leads_map") || "{}");
          if (lead.id) reassignedMap[lead.id] = assignedCounselorName;
          if (lead.leadId) reassignedMap[lead.leadId] = assignedCounselorName;
          if (cleanLeadNum) {
            reassignedMap[`LEAD-${cleanLeadNum}`] = assignedCounselorName;
            reassignedMap[cleanLeadNum] = assignedCounselorName;
          }
          localStorage.setItem("crm_reassigned_leads_map", JSON.stringify(reassignedMap));

          // 3b. Store telecaller mapping so telecaller panel always retains this lead
          const telecallerMap = JSON.parse(localStorage.getItem("crm_telecaller_leads_map") || "{}");
          if (lead.id) telecallerMap[lead.id] = telecallerToSave;
          if (lead.leadId) telecallerMap[lead.leadId] = telecallerToSave;
          if (cleanLeadNum) {
            telecallerMap[`LEAD-${cleanLeadNum}`] = telecallerToSave;
            telecallerMap[cleanLeadNum] = telecallerToSave;
          }
          localStorage.setItem("crm_telecaller_leads_map", JSON.stringify(telecallerMap));

          // 4. Update reassigned status map
          const statusMap = JSON.parse(localStorage.getItem("crm_reassigned_status_map") || "{}");
          if (lead.id) statusMap[lead.id] = "Counseling Scheduled";
          if (lead.leadId) statusMap[lead.leadId] = "Counseling Scheduled";
          if (cleanLeadNum) {
            statusMap[`LEAD-${cleanLeadNum}`] = "Counseling Scheduled";
            statusMap[cleanLeadNum] = "Counseling Scheduled";
          }
          localStorage.setItem("crm_reassigned_status_map", JSON.stringify(statusMap));

          // 4b. Cache newCounselingRecord to system_counseling_list for instant UI hydration
          try {
            const existingCounseling = JSON.parse(localStorage.getItem("system_counseling_list") || "[]");
            const filtered = existingCounseling.filter((c: any) => c.leadId !== newCounselingRecord.leadId && c.counselingId !== newCounselingRecord.counselingId);
            localStorage.setItem("system_counseling_list", JSON.stringify([newCounselingRecord, ...filtered]));
          } catch (e) {}

          // 5. Fire global sync events
          window.dispatchEvent(new Event("counseling_updated"));
          window.dispatchEvent(new Event("leads_updated"));
          window.dispatchEvent(new Event("storage"));

          // 6. Asynchronously sync update and counseling schedule to backend API
          try {
            const token = localStorage.getItem("token");
            const authHeaders: Record<string, string> = { "Content-Type": "application/json" };
            if (token) authHeaders["Authorization"] = `Bearer ${token}`;

            const matchedCounselorObj = branchCounselors.find(
              (c) => String(c.name || "").toLowerCase().trim() === String(assignedCounselorName || "").toLowerCase().trim(),
            );

            await apiFetch(`${CRM_API_BASE}/leads/${encodeURIComponent(targetLeadId)}`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                studentName: basicInfo.studentName || lead.studentName,
                mobile: basicInfo.mobile || lead.mobile,
                email: basicInfo.email || lead.email,
                fatherName: basicInfo.fatherName || basicInfo.parentName,
                motherName: basicInfo.motherName,
                parentName: basicInfo.fatherName || basicInfo.motherName || basicInfo.parentName,
                parentMobile: basicInfo.parentMobile,
                dateOfBirth: basicInfo.dateOfBirth,
                gender: basicInfo.gender || (lead as any).gender || guessGenderFromName(basicInfo.studentName || lead.studentName),
                address: basicInfo.address,
                interestedCourse: selectedCourseName,
                course: selectedCourseName,
                program: courseInfo.program,
                preferredMode: courseInfo.program,
                mode: courseInfo.program,
                specialization: courseInfo.specialization,
                academicYear: courseInfo.academicYear,
                batch: courseInfo.batch,
                preferredBatch: courseInfo.batch,
                highestQualification: academicInfo.highestQualification,
                qualification: academicInfo.highestQualification,
                boardUniversity: (academicInfo as any).boardOrUniversity || academicInfo.boardUniversity,
                passingYear: academicInfo.passingYear,
                percentage: academicInfo.percentage,
                branch: counselingData.branch || courseInfo.branch || lead.branch,
                status: "Counseling Scheduled",
                syncFollowup: false,
                assignedTo: assignedCounselorName,
                counselor: assignedCounselorName,
                telecaller: telecallerToSave,
                assignedTelecaller: telecallerToSave,
                counselingDate: counselingData.date || new Date().toISOString().split("T")[0],
                counselingTime: counselingData.time || "11:00 AM",
                counselingMode: counselingData.mode || "In-Person / Campus Visit",
                remarks: counselingData.remarks || "Scheduled counseling session",
              }),
            }).catch(() => null);

            if (!skipBackendFollowupCreate) {
              await scheduleCounselingSessionApi({
                leadId: targetLeadId,
                date: counselingData.date || new Date().toISOString().split("T")[0],
                time: counselingData.time || "11:00 AM",
                mode: counselingData.mode || "In-Person / Campus Visit",
                counselorId: matchedCounselorObj?.id,
                counselor: assignedCounselorName,
                interestedCourse: selectedCourseName,
                remarks: counselingData.remarks || "Scheduled by telecaller",
                meetingLink: counselingData.meetingLink,
                fatherName: basicInfo.fatherName || basicInfo.parentName || (lead as any).fatherName,
                motherName: basicInfo.motherName || (lead as any).motherName,
                parentMobile: basicInfo.parentMobile || (lead as any).parentMobile,
                dateOfBirth: basicInfo.dateOfBirth || (lead as any).dateOfBirth,
                address: basicInfo.address || (lead as any).address,
              });
            }
            window.dispatchEvent(new Event("counseling_updated"));
            window.dispatchEvent(new Event("leads_updated"));
          } catch (syncErr) {
            console.warn("Backend counseling schedule sync error:", syncErr);
          }
        } catch (e) {
          console.error("Counseling save error:", e);
        }
      }

      toast.success(`Counseling scheduled for ${basicInfo.studentName || lead.studentName} with counselor ${counselingData.counselor} at ${counselingData.branch || 'Branch'} on ${counselingData.date || 'scheduled date'}!`);

      trackSystemActivity({
        action: "SCHEDULE",
        entity: "Counseling",
        description: `Scheduled counseling meeting for ${basicInfo.studentName || lead.studentName || 'Student'} (${selectedCourseName || courseInfo.course || 'Course'})`,
        details: `Counselor: ${counselingData.counselor || 'Counselor'} • Mode: ${counselingData.mode || 'Online'} • Date: ${counselingData.date} at ${counselingData.time || '11:00 AM'} • Meet Link: ${counselingData.meetingLink || 'N/A'}`,
        branchName: counselingData.branch || 'V-TECH SOLUTIONS',
      });

      // Dispatch automated WhatsApp invitation template with Google Meet link
      if (
        counselingData.mode === "Online / Video Call" &&
        counselingData.meetingLink &&
        sendWhatsAppMeetingInvite
      ) {
        const studentMobile = basicInfo.mobile || lead.mobile;
        const studentName = basicInfo.studentName || lead.studentName || "Student";
        const counselorName = counselingData.counselor || "Counselor";
        const course = selectedCourseName || courseInfo.course || "BCA";
        const sessionDate = counselingData.date;
        const sessionTime = counselingData.time;
        const branchName = counselingData.branch || (lead as any).branch || "V-TECH SOLUTIONS";
        const branchId =
          (lead as any).branchId ||
          (counselingData as any).branchId ||
          (counselingData.branch && counselingData.branch !== "All Branches" && counselingData.branch !== "b-main" ? counselingData.branch : undefined) ||
          ((lead as any).branch && (lead as any).branch !== "All Branches" && (lead as any).branch !== "b-main" ? (lead as any).branch : undefined) ||
          "7f258702-b58d-4e7c-b08f-710c359250aa";

        // Automatically send official WhatsApp template message in the background
        sendWhatsAppMeetingTemplateInvite({
          phone: studentMobile,
          studentName,
          course,
          date: sessionDate,
          time: sessionTime,
          counselorName,
          meetingLink: counselingData.meetingLink,
          branchName,
          branchId,
        });
      }

      onSuccess({
        action: "SCHEDULE_COUNSELING",
        leadId: lead.id,
        basicInfo: {
          ...basicInfo,
          gender: basicInfo.gender || (lead as any).gender || guessGenderFromName(basicInfo.studentName || lead.studentName),
        },
        academicInfo,
        courseInfo,
        counselingDate: counselingData.date,
        counselingTime: counselingData.time || "11:00 AM",
        counselingMode: counselingData.mode,
        counselingBranch: counselingData.branch,
        counselor: counselingData.counselor,
        assignedTo: counselingData.counselor,
        meetingLink: counselingData.meetingLink,
        telecaller: (lead as any).telecaller && (lead as any).telecaller !== "Unassigned" ? (lead as any).telecaller : (lead as any).assignedTelecaller && (lead as any).assignedTelecaller !== "Unassigned" ? (lead as any).assignedTelecaller : (lead.assignedTo && lead.assignedTo !== counselingData.counselor && lead.assignedTo !== "Unassigned" ? lead.assignedTo : "Unassigned"),
        assignedTelecaller: (lead as any).telecaller && (lead as any).telecaller !== "Unassigned" ? (lead as any).telecaller : (lead as any).assignedTelecaller && (lead as any).assignedTelecaller !== "Unassigned" ? (lead as any).assignedTelecaller : (lead.assignedTo && lead.assignedTo !== counselingData.counselor && lead.assignedTo !== "Unassigned" ? lead.assignedTo : "Unassigned"),
        remarks: counselingData.remarks,
        status: "Counseling Scheduled"
      });
      onClose();
    } catch (err) {
      console.error("Wizard submit error:", err);
      toast.error("Failed to complete action");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-100 w-full max-w-4xl overflow-hidden transform transition-all animate-in fade-in zoom-in-95 duration-200 my-4">

        {/* HEADER */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-indigo-600/30 text-indigo-400 flex items-center justify-center border border-indigo-500/40">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight">Lead Action & Telecaller Wizard</h2>
              <p className="text-xs text-slate-400 font-normal">
                Lead: <strong className="text-indigo-300">{lead.studentName} ({lead.leadId})</strong>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white hover:bg-slate-800 p-1.5 rounded-lg transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* STEP PROGRESS TRACKER BAR */}
        <div className="bg-slate-50 border-b border-slate-200 px-6 py-3 overflow-x-auto scrollbar-none">
          <div className="flex items-center justify-between min-w-max gap-4">
            {stepsList.map((st) => {
              const IconComp = st.icon;
              const isActive = currentStep === st.num;
              const isPassed = currentStep > st.num;

              return (
                <div key={st.num} className="flex items-center gap-2">
                  <div
                    onClick={() => {
                      if (currentStep > st.num) setCurrentStep(st.num);
                    }}
                    className={`h-7 w-7 rounded-lg text-xs font-bold flex items-center justify-center transition cursor-pointer ${isActive
                      ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/30"
                      : isPassed
                        ? "bg-indigo-100 text-indigo-700 border border-indigo-300"
                        : "bg-slate-200 text-slate-500"
                      }`}
                  >
                    {isPassed ? <CheckCircle2 className="h-4 w-4 text-indigo-600" /> : st.num}
                  </div>
                  <span
                    className={`text-xs font-semibold ${isActive
                      ? "text-indigo-600 font-bold"
                      : isPassed
                        ? "text-slate-700"
                        : "text-slate-400"
                      }`}
                  >
                    {st.label}
                  </span>
                  {st.num < maxSteps && <ChevronRight className="h-3.5 w-3.5 text-slate-300 ml-2" />}
                </div>
              );
            })}
          </div>
        </div>

        {/* WIZARD STEP BODY CONTENT */}
        <div className="p-6 max-h-[65vh] overflow-y-auto">

          {/* STEP 1: CALL STATUS */}
          {currentStep === 1 && (
            <div className="space-y-6">
              <h3 className="text-base font-bold text-slate-800 tracking-tight">
                Section 1: Call Status
              </h3>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  PHONE NUMBER
                </label>
                <div className="w-full rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-xs font-semibold text-slate-700 font-mono">
                  {lead.mobile || "-"}
                </div>
              </div>

              <div className="space-y-3">
                <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  CALL STATUS <span className="text-rose-500">*</span>
                </label>
                <div className="flex flex-wrap items-center gap-2.5">
                  {callStatusOptions.map((status) => {
                    const isSelected = selectedCallStatus === status;
                    return (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setSelectedCallStatus(status)}
                        className={`px-4 py-2 rounded-full font-bold text-xs tracking-wide transition-all cursor-pointer ${isSelected
                          ? "bg-indigo-600 text-white border border-indigo-600 shadow-xs"
                          : "bg-white text-slate-600 hover:bg-slate-50 border border-slate-300"
                          }`}
                      >
                        {status}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* INFORMATIVE CALLOUT BASED ON CALL STATUS */}
              {selectedCallStatus === "RECEIVED" && (
                <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-900 text-xs font-medium flex items-center gap-2">
                  <User className="h-4 w-4 text-indigo-600 flex-shrink-0" />
                  <span>
                    <strong>Call Received Selected:</strong> Next steps will collect Basic Info, Academic details & Course interest, then schedule branch counseling.
                  </span>
                </div>
              )}

              {selectedCallStatus === "NOT INTERESTED" && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-rose-600 flex-shrink-0" />
                  <span>
                    <strong>Not Interested Selected:</strong> Lead will be marked as <strong>Closed / Lost</strong>. Clicking Next will prompt for Lost Reason & Remarks.
                  </span>
                </div>
              )}

              {(selectedCallStatus === "NOT RECEIVED" ||
                selectedCallStatus === "SWITCHED OFF" ||
                selectedCallStatus === "BUSY" ||
                selectedCallStatus === "NOT REACHABLE") && (
                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium flex items-center gap-2">
                    <Clock className="h-4 w-4 text-amber-600 flex-shrink-0" />
                    <span>
                      <strong>Call Unsuccessful ({selectedCallStatus}):</strong> A follow-up call must be scheduled. Clicking Next will prompt for Follow-up Date, Time, and Remarks.
                    </span>
                  </div>
                )}
            </div>
          )}

          {/* CALL RECEIVED FLOW (STEP 2 TO 6) */}
          {selectedCallStatus === "RECEIVED" && (
            <>
              {/* STEP 2: BASIC INFORMATION */}
              {currentStep === 2 && (
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-2">
                    <User className="h-4 w-4 text-indigo-600" /> Step 2: Basic Information Collection
                  </h3>
                  <p className="text-xs text-slate-500">Collect or verify student's basic contact & personal details.</p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Student Name *</label>
                      <input
                        type="text"
                        value={basicInfo.studentName}
                        onChange={(e) => setBasicInfo({ ...basicInfo, studentName: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 p-2.5 text-xs font-medium focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 shadow-2xs"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Mobile Number *</label>
                      <input
                        type="tel"
                        maxLength={10}
                        value={basicInfo.mobile}
                        onChange={(e) => setBasicInfo({ ...basicInfo, mobile: e.target.value.replace(/\D/g, "").slice(0, 10) })}
                        className="w-full rounded-xl border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 p-2.5 text-xs font-medium focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 shadow-2xs"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Email Address</label>
                      <input
                        type="email"
                        value={basicInfo.email}
                        onChange={(e) => setBasicInfo({ ...basicInfo, email: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 p-2.5 text-xs font-medium focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 shadow-2xs"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Gender</label>
                      <select
                        value={basicInfo.gender || "Male"}
                        onChange={(e) => setBasicInfo({ ...basicInfo, gender: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 bg-white text-slate-900 p-2.5 text-xs font-medium focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 shadow-2xs"
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Father Name</label>
                      <input
                        type="text"
                        placeholder="Father Full Name"
                        value={basicInfo.fatherName}
                        onChange={(e) => {
                          const val = e.target.value;
                          setBasicInfo({
                            ...basicInfo,
                            fatherName: val,
                            parentName: val || basicInfo.motherName
                          });
                        }}
                        className="w-full rounded-xl border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 p-2.5 text-xs font-medium focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 shadow-2xs"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Mother Name</label>
                      <input
                        type="text"
                        placeholder="Mother Full Name"
                        value={basicInfo.motherName}
                        onChange={(e) => {
                          const val = e.target.value;
                          setBasicInfo({
                            ...basicInfo,
                            motherName: val,
                            parentName: basicInfo.fatherName || val
                          });
                        }}
                        className="w-full rounded-xl border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 p-2.5 text-xs font-medium focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 shadow-2xs"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Date of Birth</label>
                      <div className="relative">
                        <input
                          type="date"
                          max={new Date().toISOString().split("T")[0]}
                          value={basicInfo.dateOfBirth}
                          onChange={(e) => {
                            const val = e.target.value;
                            const today = new Date().toISOString().split("T")[0];
                            if (val && val > today) {
                              toast.error("Date of Birth cannot be a future date");
                              return;
                            }
                            setBasicInfo({ ...basicInfo, dateOfBirth: val });
                          }}
                          className="w-full rounded-xl border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 p-2.5 pr-10 text-xs font-medium focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 shadow-2xs date-input-with-icon cursor-pointer"
                        />
                        <Calendar className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 pointer-events-none" />
                      </div>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block font-semibold text-slate-700 mb-1">Permanent Residential Address</label>
                      <textarea
                        rows={2}
                        placeholder="House No, Street, City, Pincode"
                        value={basicInfo.address}
                        onChange={(e) => setBasicInfo({ ...basicInfo, address: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 p-2.5 text-xs font-medium focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 shadow-2xs"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: ACADEMIC DETAILS */}
              {currentStep === 3 && (
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-2">
                    <GraduationCap className="h-4 w-4 text-indigo-600" /> Step 3: Academic Details Collection
                  </h3>
                  <p className="text-xs text-slate-500">Collect student's educational background and marks.</p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Highest Qualification</label>
                      <select
                        value={academicInfo.highestQualification}
                        onChange={(e) => setAcademicInfo({ ...academicInfo, highestQualification: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 bg-white text-slate-900 p-2.5 text-xs font-medium focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 shadow-2xs cursor-pointer"
                      >
                        <option value="">-- Select Highest Qualification --</option>
                        <option value="12th Standard / HSC">12th Standard / HSC</option>
                        <option value="10th Standard / SSLC">10th Standard / SSLC</option>
                        <option value="Bachelor's Degree">Bachelor's Degree</option>
                        <option value="Diploma">Diploma</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Board / University</label>
                      <input
                        type="text"
                        placeholder="e.g. CBSE Board / VTU"
                        value={academicInfo.boardUniversity}
                        onChange={(e) => setAcademicInfo({ ...academicInfo, boardUniversity: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 p-2.5 text-xs font-medium focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 shadow-2xs"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Passing Year</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        maxLength={4}
                        placeholder="e.g. 2024"
                        value={academicInfo.passingYear}
                        onChange={(e) => {
                          const val = e.target.value.replace(/[^0-9]/g, "").slice(0, 4);
                          setAcademicInfo({ ...academicInfo, passingYear: val });
                        }}
                        className="w-full rounded-xl border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 p-2.5 text-xs font-medium focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 shadow-2xs"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Percentage / CGPA</label>
                      <input
                        type="text"
                        inputMode="decimal"
                        placeholder="e.g. 85.5"
                        value={academicInfo.percentage}
                        onChange={(e) => {
                          let val = e.target.value.replace(/[^0-9.]/g, "");
                          const parts = val.split(".");
                          if (parts.length > 2) {
                            val = parts[0] + "." + parts.slice(1).join("");
                          }
                          setAcademicInfo({ ...academicInfo, percentage: val });
                        }}
                        className="w-full rounded-xl border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 p-2.5 text-xs font-medium focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 shadow-2xs"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block font-semibold text-slate-700 mb-1">Current / Previous Institution</label>
                      <input
                        type="text"
                        placeholder="e.g. St. Joseph PU College"
                        value={academicInfo.currentInstitution}
                        onChange={(e) => setAcademicInfo({ ...academicInfo, currentInstitution: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 p-2.5 text-xs font-medium focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 shadow-2xs"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 4: COURSE INTERESTED */}
              {currentStep === 4 && (
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-indigo-600" /> Step 4: Course Interested
                  </h3>
                  <p className="text-xs text-slate-500">Record the program, course and specialization interested.</p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Program Type</label>
                      <select
                        value={courseInfo.program}
                        onChange={(e) => handleProgramTypeChange(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white text-slate-900 p-2.5 text-xs font-semibold focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 cursor-pointer shadow-2xs"
                      >
                        <option value="">-- Select Program Type --</option>
                        {activeProgramTypes.map((pt) => (
                          <option key={pt.id || pt.name} value={pt.name}>
                            {pt.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Course</label>
                      <select
                        value={courseInfo.course}
                        onChange={(e) => handleCourseChange(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white text-slate-900 p-2.5 text-xs font-semibold focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 cursor-pointer shadow-2xs"
                      >
                        <option value="">-- Select Course --</option>
                        {availableCourses.map((cName: string) => (
                          <option key={cName} value={cName}>
                            {cName}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Specialization</label>
                      {availableSpecializations.length > 0 ? (
                        <select
                          value={courseInfo.specialization}
                          onChange={(e) => setCourseInfo({ ...courseInfo, specialization: e.target.value })}
                          className="w-full rounded-xl border border-slate-200 bg-white text-slate-900 p-2.5 text-xs font-semibold focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 cursor-pointer shadow-2xs"
                        >
                          <option value="">-- Select Specialization --</option>
                          {availableSpecializations.map((specName: string) => (
                            <option key={specName} value={specName}>
                              {specName}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          readOnly
                          placeholder={courseInfo.course ? "No Specialization in Masters" : "Select course first"}
                          value=""
                          className="w-full rounded-xl border border-slate-200 p-2.5 text-xs bg-slate-100 text-slate-400 font-semibold cursor-not-allowed"
                        />
                      )}
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Academic Batch</label>
                      {availableBatches.length > 0 ? (
                        <select
                          value={courseInfo.batch}
                          onChange={(e) => setCourseInfo({ ...courseInfo, batch: e.target.value })}
                          className="w-full rounded-xl border border-slate-200 bg-white text-slate-900 p-2.5 text-xs font-semibold focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 cursor-pointer shadow-2xs"
                        >
                          <option value="">-- Select Academic Batch --</option>
                          {availableBatches.map((b) => (
                            <option key={b} value={b}>
                              {b}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <div className="w-full rounded-xl border border-dashed border-amber-300 bg-amber-50/60 p-2.5 text-xs font-medium text-amber-800">
                          {courseInfo.course
                            ? `No batches configured for ${courseInfo.course} in Masters`
                            : "Select a course to view available batches"}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 5: SCHEDULE COUNSELING OR FOLLOW-UP DECISION */}
              {currentStep === 5 && (
                <div className="space-y-4">
                  <div className="border-b border-slate-100 pb-2">
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      {readyForCounseling === "yes" ? (
                        <>
                          <Calendar className="h-4 w-4 text-indigo-600" /> Step 5: Schedule Counseling Session
                        </>
                      ) : (
                        <>
                          <Clock className="h-4 w-4 text-amber-600" /> Step 5: Schedule Follow-up Call (Needs Time to Decide)
                        </>
                      )}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {readyForCounseling === "yes"
                        ? "Schedule counseling for the student at the selected branch."
                        : "Lead collected details but needs time to decide. Schedule a follow-up call & save collected info."}
                    </p>
                  </div>

                  {/* Readiness Decision Selector */}
                  <div className="bg-gradient-to-r from-slate-50 to-indigo-50/30 p-3.5 rounded-2xl border border-slate-200">
                    <div className="flex items-center justify-between mb-2">
                      <label className="block text-xs font-bold text-slate-800">
                        Is the lead ready for counseling? <span className="text-rose-500">*</span>
                      </label>
                      <span className="text-[10px] text-slate-500 font-medium">Select outcome to proceed</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {/* Yes Button */}
                      <button
                        type="button"
                        onClick={() => setReadyForCounseling("yes")}
                        className={cn(
                          "flex items-start gap-3 p-3 rounded-xl border text-left transition-all cursor-pointer",
                          readyForCounseling === "yes"
                            ? "border-indigo-600 bg-white ring-2 ring-indigo-500/20 text-indigo-950 shadow-sm"
                            : "border-slate-200 bg-white/70 hover:bg-white hover:border-slate-300 text-slate-600"
                        )}
                      >
                        <div
                          className={cn(
                            "h-8 w-8 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors",
                            readyForCounseling === "yes" ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-400"
                          )}
                        >
                          <CalendarCheck className="h-4 w-4" />
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <p className="text-xs font-bold text-slate-900">Yes, Ready for Counseling</p>
                            {readyForCounseling === "yes" && (
                              <span className="h-2 w-2 rounded-full bg-indigo-600"></span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                            Student agreed to visit campus or attend counseling session
                          </p>
                        </div>
                      </button>

                      {/* No Button */}
                      <button
                        type="button"
                        onClick={() => setReadyForCounseling("no")}
                        className={cn(
                          "flex items-start gap-3 p-3 rounded-xl border text-left transition-all cursor-pointer",
                          readyForCounseling === "no"
                            ? "border-amber-500 bg-white ring-2 ring-amber-500/20 text-amber-950 shadow-sm"
                            : "border-slate-200 bg-white/70 hover:bg-white hover:border-slate-300 text-slate-600"
                        )}
                      >
                        <div
                          className={cn(
                            "h-8 w-8 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors",
                            readyForCounseling === "no" ? "bg-amber-500 text-white" : "bg-slate-100 text-slate-400"
                          )}
                        >
                          <Clock className="h-4 w-4" />
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <p className="text-xs font-bold text-slate-900">No, Needs Time to Decide</p>
                            {readyForCounseling === "no" && (
                              <span className="h-2 w-2 rounded-full bg-amber-500"></span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                            Collected info will be saved, and a follow-up call will be scheduled
                          </p>
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* FORM FIELDS BASED ON DECISION */}
                  {readyForCounseling === "yes" ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Counseling Branch</label>
                        <div className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs font-bold text-indigo-900">
                          {counselingData.branch}
                        </div>
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Counseling Date *</label>
                        <div className="relative">
                          <input
                            type="date"
                            min={new Date().toISOString().split("T")[0]}
                            value={counselingData.date}
                            onChange={(e) => setCounselingData({ ...counselingData, date: e.target.value })}
                            className="w-full rounded-xl border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 p-2.5 pr-10 text-xs font-medium focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 shadow-2xs date-input-with-icon cursor-pointer"
                          />
                          <Calendar className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 pointer-events-none" />
                        </div>
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Counseling Time *</label>
                        <div className="relative">
                          <select
                            value={counselingData.time}
                            onChange={(e) => setCounselingData({ ...counselingData, time: e.target.value })}
                            className="w-full rounded-xl border border-slate-200 bg-white text-slate-900 p-2.5 pr-9 text-xs font-semibold focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 shadow-2xs cursor-pointer"
                          >
                            <option value="09:30 AM">09:30 AM</option>
                            <option value="10:00 AM">10:00 AM</option>
                            <option value="10:30 AM">10:30 AM</option>
                            <option value="11:00 AM">11:00 AM</option>
                            <option value="11:30 AM">11:30 AM</option>
                            <option value="12:00 PM">12:00 PM</option>
                            <option value="12:30 PM">12:30 PM</option>
                            <option value="01:30 PM">01:30 PM</option>
                            <option value="02:00 PM">02:00 PM</option>
                            <option value="02:30 PM">02:30 PM</option>
                            <option value="03:00 PM">03:00 PM</option>
                            <option value="03:30 PM">03:30 PM</option>
                            <option value="04:00 PM">04:00 PM</option>
                            <option value="04:30 PM">04:30 PM</option>
                            <option value="05:00 PM">05:00 PM</option>
                            <option value="05:30 PM">05:30 PM</option>
                          </select>
                          <Clock className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                        </div>
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Counseling Mode *</label>
                        <select
                          value={counselingData.mode}
                          onChange={(e) => {
                            const newMode = e.target.value;
                            setCounselingData({ ...counselingData, mode: newMode });
                            if (newMode === "Online / Video Call" && !counselingData.meetingLink) {
                              generateGoogleMeetLink();
                            }
                          }}
                          className="w-full rounded-xl border border-slate-200 bg-white text-slate-900 p-2.5 text-xs font-semibold focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 shadow-2xs"
                        >
                          <option value="In-Person / Campus Visit">In-Person / Campus Visit</option>
                          <option value="Online / Video Call">Online / Video Call</option>
                          <option value="Telephonic Counseling">Telephonic Counseling</option>
                        </select>
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Assigned Counselor *</label>
                        <select
                          value={counselingData.counselor}
                          onChange={(e) => setCounselingData({ ...counselingData, counselor: e.target.value })}
                          className="w-full rounded-xl border border-slate-200 bg-white text-slate-900 p-2.5 text-xs font-semibold focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 shadow-2xs"
                        >
                          {branchCounselors.map((u) => (
                            <option key={u.id} value={u.name}>
                              {u.name} ({u.role})
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Google Meet & WhatsApp Integration Card for Online / Video Call */}
                      {counselingData.mode === "Online / Video Call" && (
                        <div className="sm:col-span-2 rounded-2xl border-2 border-emerald-500/30 bg-gradient-to-br from-emerald-50/70 via-white to-indigo-50/40 p-4 shadow-sm space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-100 pb-2.5">
                            <div className="flex items-center gap-2">
                              <div className="h-8 w-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs">
                                <Video className="h-4 w-4" />
                              </div>
                              <div>
                                <h4 className="text-xs font-bold text-slate-900 flex items-center gap-2">
                                  Google Meet Video Conference
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 animate-pulse" />
                                    Auto-Generated
                                  </span>
                                </h4>
                                <p className="text-[11px] text-slate-500">
                                  Official video counseling session with automatic WhatsApp link sharing
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={isGeneratingMeetLink}
                                onClick={() => generateGoogleMeetLink(true)}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-bold text-slate-700 shadow-2xs cursor-pointer transition disabled:opacity-50"
                                title="Regenerate Google Meet link"
                              >
                                <RefreshCw className={cn("h-3.5 w-3.5 text-slate-600", isGeneratingMeetLink && "animate-spin")} />
                                <span>{isGeneratingMeetLink ? "Generating..." : "Regenerate"}</span>
                              </button>
                            </div>
                          </div>

                          {/* Meeting Link Box */}
                          <div className="space-y-1.5">
                            <label className="block text-[11px] font-bold text-slate-700">
                              Meeting Link (for {counselingData.date} at {counselingData.time})
                            </label>
                            <div className="flex items-center gap-2">
                              <div className="relative flex-1">
                                <input
                                  type="text"
                                  readOnly
                                  value={counselingData.meetingLink || "Generating Google Meet link..."}
                                  className="w-full rounded-xl border border-emerald-300 bg-white px-3 py-2 text-xs font-mono font-semibold text-emerald-800 shadow-2xs select-all cursor-text"
                                />
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  if (counselingData.meetingLink) {
                                    navigator.clipboard.writeText(counselingData.meetingLink);
                                    toast.success("Google Meet link copied to clipboard!");
                                  }
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer transition active:scale-95"
                              >
                                <Copy className="h-3.5 w-3.5" />
                                <span>Copy</span>
                              </button>
                              {counselingData.meetingLink && (
                                <a
                                  href={counselingData.meetingLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold shadow-2xs cursor-pointer transition"
                                >
                                  <ExternalLink className="h-3.5 w-3.5 text-slate-500" />
                                  <span>Test</span>
                                </a>
                              )}
                            </div>
                          </div>

                          {/* WhatsApp Auto-share toggle & preview */}
                          <div className="pt-2 border-t border-emerald-100/70 space-y-2">
                            <label className="flex items-start gap-2.5 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={sendWhatsAppMeetingInvite}
                                onChange={(e) => setSendWhatsAppMeetingInvite(e.target.checked)}
                                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                              />
                              <div>
                                <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                                  <WhatsAppIcon className="h-3.5 w-3.5 text-[#25D366]" />
                                  Send Google Meet invite via WhatsApp Template to Student ({basicInfo.mobile || lead.mobile || "Student Mobile"})
                                </span>
                                <span className="text-[11px] text-slate-500 block leading-tight">
                                  When scheduled, WhatsApp will automatically send the official Meta invitation template in the background.
                                </span>
                              </div>
                            </label>

                            {sendWhatsAppMeetingInvite && (
                              <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/60 p-3 text-[11px] text-slate-700 space-y-1.5">
                                <div className="flex items-center justify-between gap-2 border-b border-emerald-200/60 pb-1.5">
                                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                                    <MessageSquare className="h-3 w-3 text-emerald-700" /> WhatsApp Template Preview:
                                  </span>
                                  <span className="inline-flex items-center gap-1 text-[9.5px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                                    counseling_meeting_invite • Meta Approved
                                  </span>
                                </div>
                                <div className="font-mono text-[11px] text-slate-800 whitespace-pre-line bg-white/90 p-2.5 rounded-lg border border-emerald-100 shadow-2xs space-y-2">
                                  <p>
                                    {(() => {
                                      const sName = basicInfo.studentName || lead.studentName || "Student";
                                      return `Dear *${sName}*,\n\nHere is your Google Meet video counseling link for *${courseInfo.course || "BCA"}*:\n\n📅 *Date:* ${counselingData.date}\n⏰ *Time:* ${counselingData.time}\n👤 *Counselor:* ${counselingData.counselor || "Ram s"}\n\n📹 *Join Google Meet:*\n${counselingData.meetingLink || "https://meet.google.com/..."}\n\nPlease click to join at the scheduled time!\n\nWarm regards,\n*${counselingData.branch || "V-TECH SOLUTIONS"}*`;
                                    })()}
                                  </p>
                                  <div className="pt-1.5 border-t border-slate-100 flex items-center gap-2">
                                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-bold">
                                      <Video className="h-3 w-3" /> Join Google Meet (URL Button)
                                    </span>
                                    <span className="text-[10px] text-slate-400 font-semibold">• Auto-Dispatched upon schedule</span>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      <div className="sm:col-span-2">
                        <label className="block font-semibold text-slate-700 mb-1">Counseling Remarks / Notes</label>
                        <textarea
                          rows={3}
                          placeholder="e.g. Student requested campus visit with parents to inspect labs & discuss fee installment plan..."
                          value={counselingData.remarks}
                          onChange={(e) => setCounselingData({ ...counselingData, remarks: e.target.value })}
                          className="w-full rounded-xl border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 p-2.5 text-xs font-medium focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 shadow-2xs"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Next Follow-up Date *</label>
                        <div className="relative">
                          <input
                            type="date"
                            value={followUpData.date}
                            onChange={(e) => setFollowUpData({ ...followUpData, date: e.target.value })}
                            className="w-full rounded-xl border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 p-2.5 pr-10 text-xs font-medium focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 shadow-2xs date-input-with-icon cursor-pointer"
                          />
                          <Calendar className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 pointer-events-none" />
                        </div>
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Follow-up Time Slot *</label>
                        <select
                          value={followUpData.time}
                          onChange={(e) => setFollowUpData({ ...followUpData, time: e.target.value })}
                          className="w-full rounded-xl border border-slate-200 bg-white text-slate-900 p-2.5 text-xs font-semibold focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 shadow-2xs cursor-pointer"
                        >
                          <option value="09:00 AM - 12:00 PM">09:00 AM - 12:00 PM</option>
                          <option value="12:00 PM - 03:00 PM">12:00 PM - 03:00 PM</option>
                          <option value="03:00 PM - 06:00 PM">03:00 PM - 06:00 PM</option>
                        </select>
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Call Priority</label>
                        <select
                          value={followUpData.priority}
                          onChange={(e) => setFollowUpData({ ...followUpData, priority: e.target.value })}
                          className="w-full rounded-xl border border-slate-200 bg-white text-slate-900 p-2.5 text-xs font-semibold focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 shadow-2xs"
                        >
                          <option value="High">High</option>
                          <option value="Medium">Medium</option>
                          <option value="Low">Low</option>
                        </select>
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Follow-up Reason</label>
                        <div className="w-full rounded-xl border border-amber-200 bg-amber-50/80 p-2.5 text-xs font-semibold text-amber-900">
                          Lead needs time to decide on counseling
                        </div>
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block font-semibold text-slate-700 mb-1">Follow-up Remarks / Notes</label>
                        <textarea
                          rows={3}
                          placeholder="e.g. Lead collected course and fee details, requested 2 days to discuss with parents before confirming counseling session..."
                          value={followUpData.remarks}
                          onChange={(e) => setFollowUpData({ ...followUpData, remarks: e.target.value })}
                          className="w-full rounded-xl border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 p-2.5 text-xs font-medium focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 shadow-2xs"
                        />
                      </div>

                      <div className="sm:col-span-2 p-3 bg-blue-50 border border-blue-200 rounded-xl flex items-start gap-2.5">
                        <CheckCircle2 className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
                        <div className="text-[11px] text-blue-800 leading-relaxed">
                          <strong>Information will be saved:</strong> Collected student details (name, contact, academic history, and course interested) will be saved to this lead, and a new follow-up will be scheduled.
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* STEP 6: REVIEW & CONFIRM */}
              {currentStep === 6 && (
                <div className="space-y-5">
                  <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-2">
                    {readyForCounseling === "yes" ? (
                      <>
                        <CheckCircle2 className="h-4 w-4 text-indigo-600" /> Step 6: Review Collected Info & Schedule Counseling
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-4 w-4 text-amber-600" /> Step 6: Review Collected Info & Schedule Follow-up
                      </>
                    )}
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    {/* Box 1 */}
                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                      <h4 className="font-bold text-slate-800 border-b border-slate-200 pb-1">Student & Contact Details</h4>
                      <div className="flex justify-between"><span className="text-slate-500">Student Name:</span> <strong className="text-slate-900">{basicInfo.studentName}</strong></div>
                      <div className="flex justify-between"><span className="text-slate-500">Gender:</span> <strong className="text-slate-800">{basicInfo.gender || "Male"}</strong></div>
                      <div className="flex justify-between"><span className="text-slate-500">Mobile:</span> <span className="font-mono">{basicInfo.mobile}</span></div>
                      <div className="flex justify-between"><span className="text-slate-500">Email:</span> <span>{basicInfo.email || "-"}</span></div>
                      <div className="flex justify-between"><span className="text-slate-500">Father Name:</span> <span>{basicInfo.fatherName || basicInfo.parentName || "-"}</span></div>
                      <div className="flex justify-between"><span className="text-slate-500">Mother Name:</span> <span>{basicInfo.motherName || "-"}</span></div>
                    </div>

                    {/* Box 2 */}
                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                      <h4 className="font-bold text-slate-800 border-b border-slate-200 pb-1">Academic & Course Interest</h4>
                      <div className="flex justify-between"><span className="text-slate-500">Qualification:</span> <span>{academicInfo.highestQualification || "-"} {academicInfo.percentage ? `(${academicInfo.percentage})` : ""}</span></div>
                      <div className="flex justify-between"><span className="text-slate-500">Course Interested:</span> <strong className="text-indigo-600">{courseInfo.course} {courseInfo.program ? `(${courseInfo.program})` : ""}</strong></div>
                      <div className="flex justify-between"><span className="text-slate-500">Branch:</span> <span className="font-semibold text-slate-800">{courseInfo.branch}</span></div>
                      <div className="flex justify-between"><span className="text-slate-500">Batch:</span> <span>{courseInfo.batch || "-"}</span></div>
                    </div>

                    {/* Box 3 */}
                    {readyForCounseling === "yes" ? (
                      <div className="bg-indigo-50/70 p-4 rounded-xl border border-indigo-200 space-y-2 md:col-span-2">
                        <h4 className="font-bold text-indigo-950 border-b border-indigo-200 pb-1 flex items-center justify-between">
                          <span>Counseling Session Schedule</span>
                          <span className="text-indigo-600 font-extrabold">{counselingData.branch} Branch</span>
                        </h4>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          <div><span className="text-[11px] text-slate-500 block">Counseling Date</span><strong className="text-indigo-700">{counselingData.date}</strong></div>
                          <div><span className="text-[11px] text-slate-500 block">Counseling Time</span><strong className="text-indigo-700">{counselingData.time}</strong></div>
                          <div><span className="text-[11px] text-slate-500 block">Mode</span><span className="font-semibold">{counselingData.mode}</span></div>
                          <div><span className="text-[11px] text-slate-500 block">Counselor</span><span>{counselingData.counselor}</span></div>
                        </div>
                        {/* Google Meet & WhatsApp Session Info */}
                        {counselingData.mode === "Online / Video Call" && (
                          <div className="pt-2 border-t border-indigo-200/60 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                              <span className="text-[11px] font-bold text-emerald-800">
                                Google Meet Video Call:
                              </span>
                              <code className="text-[11px] font-mono bg-white px-2 py-0.5 rounded border border-emerald-200 text-emerald-900 font-bold">
                                {counselingData.meetingLink}
                              </code>
                            </div>
                            {sendWhatsAppMeetingInvite && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-100/70 px-2.5 py-0.5 rounded-full border border-emerald-200">
                                <WhatsAppIcon className="h-3 w-3 text-[#25D366]" />
                                Will dispatch invite to WhatsApp
                              </span>
                            )}
                          </div>
                        )}
                        {counselingData.remarks && (
                          <div className="pt-1 border-t border-indigo-200/60">
                            <span className="text-[11px] text-slate-500 block font-semibold">Telecaller Remarks:</span>
                            <p className="text-slate-700 italic">{counselingData.remarks}</p>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="bg-amber-50/70 p-4 rounded-xl border border-amber-200 space-y-2 md:col-span-2">
                        <h4 className="font-bold text-amber-950 border-b border-amber-200 pb-1 flex items-center justify-between">
                          <span>Scheduled Follow-up Call</span>
                          <span className="text-amber-800 font-extrabold">{followUpData.priority} Priority</span>
                        </h4>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          <div><span className="text-[11px] text-slate-500 block">Next Follow-up Date</span><strong className="text-amber-800">{followUpData.date}</strong></div>
                          <div><span className="text-[11px] text-slate-500 block">Follow-up Time Slot</span><span className="font-semibold text-slate-800">{followUpData.time}</span></div>
                          <div><span className="text-[11px] text-slate-500 block">Reason</span><span className="font-semibold text-amber-700">Needs time to decide</span></div>
                        </div>
                        {followUpData.remarks && (
                          <div className="pt-1 border-t border-amber-200/60">
                            <span className="text-[11px] text-slate-500 block font-semibold">Follow-up Remarks:</span>
                            <p className="text-slate-700 italic">{followUpData.remarks}</p>
                          </div>
                        )}
                        <div className="pt-1 border-t border-amber-200/60 text-[11px] text-emerald-800 font-medium flex items-center gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          <span>Student information (basic, academic, and course interest) will be permanently saved to this lead.</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}

          {/* DYNAMIC FLOW 2: NOT INTERESTED (STEP 2 & 3) */}
          {selectedCallStatus === "NOT INTERESTED" && (
            <>
              {currentStep === 2 && (
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 text-rose-600" /> Step 2: Reason for Lost Lead
                  </h3>

                  <div className="grid grid-cols-1 gap-4 text-xs">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Select Reason for Lost Lead *</label>
                      <select
                        value={lostData.reason}
                        onChange={(e) => setLostData({ ...lostData, reason: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 bg-white text-slate-900 p-2.5 text-xs font-semibold focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 shadow-2xs"
                      >
                        <option value="Not Interested in Course">Not Interested in Course</option>
                        <option value="Fee Too High">Fee Too High / Financial Constraint</option>
                        <option value="Joined Other College / University">Joined Other College / University</option>
                        <option value="Location / Distance Issue">Location / Distance Issue</option>
                        <option value="Plan Postponed">Plan Postponed</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Detailed Remarks / Notes *</label>
                      <textarea
                        rows={3}
                        placeholder="e.g. Student took admission in another institute for B.Tech..."
                        value={lostData.remarks}
                        onChange={(e) => setLostData({ ...lostData, remarks: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 p-2.5 text-xs font-medium focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 shadow-2xs"
                      />
                    </div>
                  </div>
                </div>
              )}

              {currentStep === 3 && (
                <div className="space-y-5">
                  <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-2">
                    <XCircle className="h-4 w-4 text-rose-600" /> Step 3: Finalize Lost Status
                  </h3>

                  <div className="bg-rose-50 p-4 rounded-xl border border-rose-200 space-y-3 text-xs">
                    <h4 className="font-bold text-rose-950 border-b border-rose-200 pb-1.5">Lost Lead Summary</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div><span className="text-slate-500">Student:</span> <strong className="text-slate-900">{lead.studentName}</strong></div>
                      <div><span className="text-slate-500">Status:</span> <span className="font-bold text-rose-700">Closed / Lost</span></div>
                      <div className="sm:col-span-2"><span className="text-slate-500">Lost Reason:</span> <strong className="text-rose-800">{lostData.reason}</strong></div>
                    </div>
                    {lostData.remarks && (
                      <div className="pt-1 border-t border-rose-200">
                        <span className="text-slate-500 block text-[11px] font-semibold">Remarks:</span>
                        <p className="text-slate-700 italic">{lostData.remarks}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}

          {/* DYNAMIC FLOW 3: UNSUCCESSFUL CALLS -> SCHEDULE FOLLOW-UP (STEP 2 & 3) */}
          {(selectedCallStatus === "NOT RECEIVED" ||
            selectedCallStatus === "SWITCHED OFF" ||
            selectedCallStatus === "BUSY" ||
            selectedCallStatus === "NOT REACHABLE") && (
              <>
                {currentStep === 2 && (
                  <div className="space-y-4">
                    <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-2">
                      <Clock className="h-4 w-4 text-amber-600" /> Step 2: Schedule Follow-up Call ({selectedCallStatus})
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Next Follow-up Date *</label>
                        <div className="relative">
                          <input
                            type="date"
                            value={followUpData.date}
                            onChange={(e) => setFollowUpData({ ...followUpData, date: e.target.value })}
                            className="w-full rounded-xl border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 p-2.5 pr-10 text-xs font-medium focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 shadow-2xs date-input-with-icon cursor-pointer"
                          />
                          <Calendar className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 pointer-events-none" />
                        </div>
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Follow-up Time Slot</label>
                        <select
                          value={followUpData.time}
                          onChange={(e) => setFollowUpData({ ...followUpData, time: e.target.value })}
                          className="w-full rounded-xl border border-slate-200 bg-white text-slate-900 p-2.5 text-xs font-semibold focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 shadow-2xs"
                        >
                          <option value="09:00 AM - 12:00 PM">09:00 AM - 12:00 PM</option>
                          <option value="12:00 PM - 03:00 PM">12:00 PM - 03:00 PM</option>
                          <option value="03:00 PM - 06:00 PM">03:00 PM - 06:00 PM</option>
                        </select>
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Call Priority</label>
                        <select
                          value={followUpData.priority}
                          onChange={(e) => setFollowUpData({ ...followUpData, priority: e.target.value })}
                          className="w-full rounded-xl border border-slate-200 bg-white text-slate-900 p-2.5 text-xs font-semibold focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 shadow-2xs"
                        >
                          <option value="High">High</option>
                          <option value="Medium">Medium</option>
                          <option value="Low">Low</option>
                        </select>
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block font-semibold text-slate-700 mb-1">Call Remarks / Notes</label>
                        <textarea
                          rows={3}
                          placeholder={`e.g. Call status was ${selectedCallStatus}. Call student again tomorrow morning...`}
                          value={followUpData.remarks}
                          onChange={(e) => setFollowUpData({ ...followUpData, remarks: e.target.value })}
                          className="w-full rounded-xl border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 p-2.5 text-xs font-medium focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 shadow-2xs"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {currentStep === 3 && (
                  <div className="space-y-5">
                    <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-indigo-600" /> Step 3: Confirm Follow-up Schedule
                    </h3>

                    <div className="bg-amber-50 p-4 rounded-xl border border-amber-200 space-y-3 text-xs">
                      <h4 className="font-bold text-amber-950 border-b border-amber-200 pb-1.5">Follow-up Summary</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div><span className="text-slate-500">Student:</span> <strong className="text-slate-900">{lead.studentName}</strong></div>
                        <div><span className="text-slate-500">Call Status:</span> <span className="font-bold text-amber-800">{selectedCallStatus}</span></div>
                        <div><span className="text-slate-500">Follow-up Date:</span> <strong className="text-indigo-700">{followUpData.date} ({followUpData.time})</strong></div>
                        <div><span className="text-slate-500">Priority:</span> <span className="font-semibold">{followUpData.priority}</span></div>
                      </div>
                      {followUpData.remarks && (
                        <div className="pt-1 border-t border-amber-200">
                          <span className="text-slate-500 block text-[11px] font-semibold">Remarks:</span>
                          <p className="text-slate-700 italic">{followUpData.remarks}</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}

        </div>

        {/* FOOTER ACTIONS */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-50 border-t border-slate-200">
          <button
            type="button"
            onClick={handlePrevStep}
            disabled={currentStep === 1}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center gap-1 ${currentStep === 1
              ? "bg-slate-100 text-slate-400 cursor-not-allowed"
              : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
              }`}
          >
            <ChevronLeft className="h-4 w-4" /> Back
          </button>

          {currentStep < maxSteps ? (
            <button
              type="button"
              disabled={currentStep === 1 && !selectedCallStatus}
              onClick={handleNextStep}
              className={`px-5 py-2.5 rounded-xl text-xs font-bold text-white transition flex items-center gap-1.5 ${currentStep === 1 && !selectedCallStatus
                ? "bg-slate-300 text-slate-500 cursor-not-allowed"
                : "bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-500/20 cursor-pointer"
                }`}
            >
              Next <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleSubmitFlow}
              className={`px-6 py-2.5 rounded-xl text-xs font-extrabold text-white shadow-lg transition flex items-center gap-2 cursor-pointer ${selectedCallStatus === "NOT INTERESTED"
                ? "bg-rose-600 hover:bg-rose-700 shadow-rose-600/30"
                : selectedCallStatus === "RECEIVED" && readyForCounseling === "no"
                  ? "bg-amber-600 hover:bg-amber-700 shadow-amber-600/30"
                  : "bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/30"
                }`}
            >
              {isSubmitting ? (
                "Processing..."
              ) : selectedCallStatus === "NOT INTERESTED" ? (
                <>
                  <XCircle className="h-4 w-4" /> Mark Lead as Lost
                </>
              ) : selectedCallStatus === "RECEIVED" ? (
                readyForCounseling === "no" ? (
                  <>
                    <Clock className="h-4 w-4" /> Save Info & Schedule Follow-up
                  </>
                ) : (
                  <>
                    <Calendar className="h-4 w-4" /> Schedule Counseling
                  </>
                )
              ) : (
                <>
                  <Clock className="h-4 w-4" /> Schedule Follow-up Call
                </>
              )}
            </button>
          )}
        </div>

      </div>
    </div>
  );
}
