"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  GraduationCap,
  BookOpen,
  Award,
  Layers,
  Search,
  Plus,
  Edit,
  Trash2,
  CheckCircle,
  XCircle,
  Building,
  Sparkles,
  Filter,
  Check,
  X,
  CreditCard,
  Calendar,
  Users,
  Target,
  MessageSquare,
  Palmtree,
  Eye,
  Building2,
  ChevronRight,
  ChevronLeft,
  AlertCircle,
  Clock,
  FileText,
  Copy,
  DollarSign,
  RotateCw
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useCRMStore } from "@/store/use-crm-store";
import { hasActionPermission } from "@/lib/use-permissions";
import { useSystemBranches } from "@/lib/use-system-branches";
import { CourseSetupWizard } from "./course-setup-wizard";
import { CourseDetailsView } from "./course-details-view";

export interface AcademicMastersViewProps {
  currentView?: string;
  onViewChange?: (view: string) => void;
}

export type MasterTab =
  | "OVERVIEW"
  | "PROGRAM_TYPES"
  | "COURSES"
  | "SPECIALIZATIONS"
  | "ACADEMIC_YEARS"
  | "ACADEMIC_BATCHES"
  | "FEE_STRUCTURES"
  | "LEAD_SOURCES"
  | "TEMPLATES"
  | "HOLIDAYS";

export function AcademicMastersView({ currentView = "masters", onViewChange }: AcademicMastersViewProps) {
  const { branches } = useSystemBranches();
  const user = useCRMStore((state) => state.user);
  const canCreateMaster = hasActionPermission(user, "masters.create");
  const canEditMaster = hasActionPermission(user, "masters.edit");
  const canToggleMasterStatus =
    canEditMaster ||
    hasActionPermission(user, "masters.activate") ||
    hasActionPermission(user, "masters.deactivate");
  const canDeleteMaster = hasActionPermission(user, "masters.delete");
  const activePanel = useCRMStore((state) => state.activePanel);
  const userRole = (user?.roleTemplate || user?.designation || user?.role || "").toLowerCase();
  const isSuperAdmin = activePanel === "SUPER_ADMIN" || userRole.includes("super") || user?.email === "admin@vtech.com";
  const userBranchName = user?.branchName || user?.branch || "";

  // Branch Selection Filter (only visible and selectable for Super Admin)
  const [selectedBranch, setSelectedBranch] = useState<string>(() => {
    if (!isSuperAdmin && userBranchName) {
      return userBranchName;
    }
    return "All Branches";
  });

  useEffect(() => {
    if (!isSuperAdmin && userBranchName) {
      setSelectedBranch(userBranchName);
    }
  }, [isSuperAdmin, userBranchName]);

  const [searchQuery, setSearchQuery] = useState("");

  // Map view prop to active tab
  const getTabFromView = (view: string): MasterTab => {
    if (view.includes("program")) return "PROGRAM_TYPES";
    if (view.includes("course")) return "COURSES";
    if (view.includes("spec")) return "SPECIALIZATIONS";
    if (view.includes("dept") || view.includes("department")) return "COURSES";
    if (view.includes("batch")) return "ACADEMIC_BATCHES";
    if (view.includes("year")) return "ACADEMIC_YEARS";
    if (view.includes("fee")) return "FEE_STRUCTURES";
    if (view.includes("source") || view.includes("lead")) return "LEAD_SOURCES";
    if (view.includes("template")) return "TEMPLATES";
    if (view.includes("holiday")) return "HOLIDAYS";
    return "OVERVIEW";
  };

  const [activeTab, setActiveTab] = useState<MasterTab>(getTabFromView(currentView));

  useEffect(() => {
    if (currentView) {
      setActiveTab(getTabFromView(currentView));
    }
  }, [currentView]);

  // Loading & Saving States
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Data States
  const [overviewData, setOverviewData] = useState<any>(null);
  const [programTypes, setProgramTypes] = useState<any[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("system_program_types_list");
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch (e) {}
    }
    return [
      {
        id: "pt-ug",
        name: "Undergraduate (UG)",
        code: "UG",
        level: "Bachelor Degree",
        description: "Undergraduate degree programs",
        status: "Active",
        branch: "V-TECH SOLUTIONS",
      },
      {
        id: "pt-pg",
        name: "Postgraduate (PG)",
        code: "PG",
        level: "Master Degree",
        description: "Postgraduate degree programs",
        status: "Active",
        branch: "V-TECH SOLUTIONS",
      },
      {
        id: "pt-voc",
        name: "Vocational Courses",
        code: "VOC",
        level: "Certification",
        description: "Short-term practical skill & IT certifications",
        status: "Active",
        branch: "V-TECH SOLUTIONS",
      },
    ];
  });
  const [programTypeStatusFilter, setProgramTypeStatusFilter] = useState<string>("All");
  const [courses, setCourses] = useState<any[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("system_courses_list") || localStorage.getItem("academic_masters_list");
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch (e) {}
    }
    return [];
  });
  const [directorySummary, setDirectorySummary] = useState<any>(null);
  const [specializations, setSpecializations] = useState<any[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("system_specializations_list");
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch (e) {}
    }
    return [];
  });
  const [academicYears, setAcademicYears] = useState<any[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("system_academic_years_list");
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch (e) {}
    }
    return [];
  });
  const [batches, setBatches] = useState<any[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("system_batches_list");
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch (e) { }
    }
    return [];
  });
  const [batchCourseFilter, setBatchCourseFilter] = useState<string>("All");
  const [batchYearFilter, setBatchYearFilter] = useState<string>("All");
  const [batchStatusFilter, setBatchStatusFilter] = useState<string>("All");
  const [feeStructures, setFeeStructures] = useState<any[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("system_fee_structures_list");
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch (e) {}
    }
    return [];
  });
  const [leadSources, setLeadSources] = useState<any[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("system_lead_sources_list");
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch (e) {}
    }
    return [];
  });
  const [templates, setTemplates] = useState<any[]>([]);
  const [holidays, setHolidays] = useState<any[]>([]);

  // Courses Master Directory & Wizard States
  const [selectedCourseIdForDetails, setSelectedCourseIdForDetails] = useState<string | null>(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      return params.get("id") || params.get("courseId") || null;
    }
    return null;
  });
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [wizardCourseToEdit, setWizardCourseToEdit] = useState<any | null>(null);
  const [courseDeptFilter, setCourseDeptFilter] = useState<string>("All");
  const [courseStatusFilter, setCourseStatusFilter] = useState<string>("All");
  const [coursePage, setCoursePage] = useState<number>(1);
  const coursesPerPage = 10;

  // Manage URL Course parameter for navigation & browser refresh support
  const handleSelectCourseForDetails = (courseId: string | null) => {
    setSelectedCourseIdForDetails(courseId);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (courseId) {
        url.searchParams.set("id", courseId);
      } else {
        url.searchParams.delete("id");
        url.searchParams.delete("courseId");
      }
      window.history.pushState({}, "", url.toString());
    }
  };

  useEffect(() => {
    const handlePopState = () => {
      if (typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        setSelectedCourseIdForDetails(params.get("id") || params.get("courseId") || null);
      }
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  // Template Channel Sub-filter
  const [templateChannel, setTemplateChannel] = useState<"All" | "WhatsApp" | "SMS" | "Email">("All");

  // Selected Fee Structure for Details Modal
  const [selectedFeeStructure, setSelectedFeeStructure] = useState<any | null>(null);
  const [isFeeDetailsOpen, setIsFeeDetailsOpen] = useState(false);

  // Generic Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any | null>(null);
  const [formData, setFormData] = useState<any>({});

  // Fetch Master Data from Backend / API
  const fetchMasterData = useCallback(async () => {
    try {
      setLoading(true);
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };

      const branchParam = encodeURIComponent(selectedBranch);

      if (activeTab === "COURSES") {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/masters/courses-directory?branch=${branchParam}`, {
          headers,
        }).catch(() => null);

        if (res && res.ok) {
          const json = await res.json().catch(() => null);
          if (json?.success && json?.data) {
            setCourses(Array.isArray(json.data.courses) ? json.data.courses : []);
            setDirectorySummary(json.data.summary || null);
          }
        }
      } else {
        const categoryEndpoint =
          activeTab === "OVERVIEW"
            ? "overview"
            : activeTab === "ACADEMIC_BATCHES"
              ? "batches"
              : activeTab.toLowerCase().replace("_", "-");
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/masters/${categoryEndpoint}?branch=${branchParam}`, {
          headers,
        }).catch(() => null);

        if (res && res.ok) {
          const json = await res.json().catch(() => null);
          if (json?.success && json?.data) {
            if (activeTab === "OVERVIEW") {
              setOverviewData(json.data);
            } else if (activeTab === "PROGRAM_TYPES") {
              setProgramTypes(Array.isArray(json.data) ? json.data : []);
              if (typeof window !== "undefined") {
                localStorage.setItem("system_program_types_list", JSON.stringify(json.data));
              }
            } else if (activeTab === "SPECIALIZATIONS") {
              setSpecializations(Array.isArray(json.data) ? json.data : []);
              if (typeof window !== "undefined") {
                localStorage.setItem("system_specializations_list", JSON.stringify(json.data));
              }
            } else if (activeTab === "ACADEMIC_YEARS") {
              setAcademicYears(Array.isArray(json.data) ? json.data : []);
              if (typeof window !== "undefined") {
                localStorage.setItem("system_academic_years_list", JSON.stringify(json.data));
              }
            } else if (activeTab === "ACADEMIC_BATCHES") {
              setBatches(Array.isArray(json.data) ? json.data : []);
              if (typeof window !== "undefined") {
                localStorage.setItem("system_batches_list", JSON.stringify(json.data));
              }
            } else if (activeTab === "FEE_STRUCTURES") {
              setFeeStructures(Array.isArray(json.data) ? json.data : []);
              if (typeof window !== "undefined") {
                localStorage.setItem("system_fee_structures_list", JSON.stringify(json.data));
              }
            } else if (activeTab === "LEAD_SOURCES") {
              setLeadSources(Array.isArray(json.data) ? json.data : []);
              if (typeof window !== "undefined") {
                localStorage.setItem("system_lead_sources_list", JSON.stringify(json.data));
              }
            } else if (activeTab === "TEMPLATES") {
              setTemplates(Array.isArray(json.data) ? json.data : []);
            } else if (activeTab === "HOLIDAYS") {
              setHolidays(Array.isArray(json.data) ? json.data : []);
            }
          }
        }
      }

      // Preload related entities for selectors and wizard
      if (programTypes.length === 0 || activeTab !== "PROGRAM_TYPES") {
        fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/masters/program-types?branch=${branchParam}`, { headers })
          .then((r) => r.json())
          .then((j) => {
            if (j?.data && Array.isArray(j.data) && j.data.length > 0) {
              setProgramTypes(j.data);
              if (typeof window !== "undefined") {
                localStorage.setItem("system_program_types_list", JSON.stringify(j.data));
              }
            }
          })
          .catch(() => { });
      }
      if (courses.length === 0 || activeTab !== "COURSES") {
        fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/masters/courses?branch=${branchParam}`, { headers })
          .then((r) => r.json())
          .then((j) => {
            if (j?.data && Array.isArray(j.data)) {
              setCourses(j.data);
              if (typeof window !== "undefined") {
                localStorage.setItem("system_courses_list", JSON.stringify(j.data));
                localStorage.setItem("academic_masters_list", JSON.stringify(j.data));
              }
            }
          })
          .catch(() => { });
      }
      if (specializations.length === 0 || activeTab !== "SPECIALIZATIONS") {
        fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/masters/specializations?branch=${branchParam}`, { headers })
          .then((r) => r.json())
          .then((j) => {
            if (j?.data && Array.isArray(j.data)) {
              setSpecializations(j.data);
              if (typeof window !== "undefined") {
                localStorage.setItem("system_specializations_list", JSON.stringify(j.data));
              }
            }
          })
          .catch(() => { });
      }
      if (academicYears.length === 0 || activeTab !== "ACADEMIC_YEARS") {
        fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/masters/academic-years?branch=${branchParam}`, { headers })
          .then((r) => r.json())
          .then((j) => {
            if (j?.data && Array.isArray(j.data)) {
              setAcademicYears(j.data);
              if (typeof window !== "undefined") {
                localStorage.setItem("system_academic_years_list", JSON.stringify(j.data));
              }
            }
          })
          .catch(() => { });
      }
      if (batches.length === 0 || activeTab !== "ACADEMIC_BATCHES") {
        fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/masters/batches?branch=${branchParam}`, { headers })
          .then((r) => r.json())
          .then((j) => {
            if (j?.data && Array.isArray(j.data)) {
              setBatches(j.data);
              if (typeof window !== "undefined") {
                localStorage.setItem("system_batches_list", JSON.stringify(j.data));
              }
            }
          })
          .catch(() => { });
      }
      if (feeStructures.length === 0 || activeTab !== "FEE_STRUCTURES") {
        fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/masters/fee-structures?branch=${branchParam}`, { headers })
          .then((r) => r.json())
          .then((j) => {
            if (j?.data && Array.isArray(j.data)) {
              setFeeStructures(j.data);
              if (typeof window !== "undefined") {
                localStorage.setItem("system_fee_structures_list", JSON.stringify(j.data));
              }
            }
          })
          .catch(() => { });
      }
      if (leadSources.length === 0 || activeTab !== "LEAD_SOURCES") {
        fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/masters/lead-sources?branch=${branchParam}`, { headers })
          .then((r) => r.json())
          .then((j) => {
            if (j?.data && Array.isArray(j.data)) {
              setLeadSources(j.data);
              if (typeof window !== "undefined") {
                localStorage.setItem("system_lead_sources_list", JSON.stringify(j.data));
              }
            }
          })
          .catch(() => { });
      }
    } catch (err) {
      console.warn("Backend masters fetch warning:", err);
    } finally {
      setLoading(false);
    }
  }, [activeTab, selectedBranch, courses.length, specializations.length, academicYears.length, batches.length, feeStructures.length, leadSources.length]);

  useEffect(() => {
    fetchMasterData();
  }, [fetchMasterData]);

  // Dynamic Helpers for Fee Structures
  const filteredCoursesForFee = useMemo(() => {
    if (!formData.programType) return courses;
    const ptLower = (formData.programType || "").trim().toLowerCase();
    const filtered = courses.filter((c: any) => {
      const cpt = (c.programType || c.program || c.type || "").trim().toLowerCase();
      return cpt && (cpt === ptLower || ptLower.includes(cpt) || cpt.includes(ptLower));
    });
    return filtered.length > 0 ? filtered : courses;
  }, [formData.programType, courses]);

  const filteredSpecsForFee = useMemo(() => {
    if (!formData.course) return [];
    const cLower = (formData.course || "").trim().toLowerCase();
    const matchedCourse = courses.find((c: any) => {
      const cName = (c.name || "").trim().toLowerCase();
      const cCode = (c.code || "").trim().toLowerCase();
      return cName === cLower || cCode === cLower;
    });

    return specializations.filter((s: any) => {
      const sc = (s.course || s.courseName || "").trim().toLowerCase();
      const scId = (s.courseId || "").trim().toLowerCase();
      const targetId = (matchedCourse?.id || "").trim().toLowerCase();
      const targetCode = (matchedCourse?.code || "").trim().toLowerCase();
      
      const matchByName = sc && (sc === cLower || sc.includes(cLower) || cLower.includes(sc));
      const matchById = Boolean(targetId && scId && (scId === targetId || scId === targetCode));
      return matchByName || matchById;
    });
  }, [formData.course, courses, specializations]);

  const calculateTotalFeeFromItems = () => {
    const sum = (formData.feeItems || []).reduce(
      (acc: number, item: any) => acc + (Number(item.amount) || 0),
      0
    );
    setFormData((prev: any) => ({ ...prev, totalFee: sum }));
  };

  const handleAddFeeItem = () => {
    const newItems = [
      ...(formData.feeItems || []),
      { id: `fi-${Date.now()}`, name: "", amount: 0 },
    ];
    setFormData((prev: any) => ({ ...prev, feeItems: newItems }));
  };

  const handleRemoveFeeItem = (index: number) => {
    const newItems = (formData.feeItems || []).filter((_: any, i: number) => i !== index);
    const sum = newItems.reduce((acc: number, item: any) => acc + (Number(item.amount) || 0), 0);
    setFormData((prev: any) => ({ ...prev, feeItems: newItems, totalFee: sum }));
  };

  const handleAddInstallment = () => {
    const count = (formData.installments || []).length + 1;
    const suffix = count === 1 ? "st" : count === 2 ? "nd" : count === 3 ? "rd" : "th";
    const newInst = [
      ...(formData.installments || []),
      {
        id: `inst-${Date.now()}`,
        name: `${count}${suffix} Installment`,
        amount: 0,
        dueDate: new Date().toISOString().split("T")[0],
      },
    ];
    setFormData((prev: any) => ({ ...prev, installments: newInst }));
  };

  const handleRemoveInstallment = (index: number) => {
    const newInst = (formData.installments || []).filter((_: any, i: number) => i !== index);
    setFormData((prev: any) => ({ ...prev, installments: newInst }));
  };

  const handleApplyInstallmentPreset = (type: "1" | "2" | "3" | "4") => {
    const total = Number(formData.totalFee) || 0;
    if (type === "1") {
      setFormData((prev: any) => ({
        ...prev,
        installments: [
          { id: `inst-${Date.now()}`, name: "Full Program Payment (100%)", amount: total, dueDate: "2026-06-15" },
        ],
      }));
    } else if (type === "2") {
      const half = Math.round(total / 2);
      setFormData((prev: any) => ({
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
      setFormData((prev: any) => ({
        ...prev,
        installments: [
          { id: `inst-${Date.now()}-1`, name: "1st Installment (40%)", amount: p1, dueDate: "2026-06-15" },
          { id: `inst-${Date.now()}-2`, name: "2nd Installment (30%)", amount: p2, dueDate: "2026-10-15" },
          { id: `inst-${Date.now()}-3`, name: "3rd Installment (30%)", amount: p3, dueDate: "2027-02-15" },
        ],
      }));
    } else if (type === "4") {
      const q = Math.round(total / 4);
      setFormData((prev: any) => ({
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

  // Open Modal for Create / Edit
  const handleOpenModal = (item: any = null) => {
    setEditingItem(item);
    if (item) {
      setFormData({ ...item });
    } else {
      // Default Form Values per Tab with rich relations
      const defaultCourse = courses[0]?.name || "MBA";
      const courseSpecs = specializations.filter(
        (s) => s.course === defaultCourse || s.course?.toLowerCase() === defaultCourse?.toLowerCase()
      );
      const defaultYear = academicYears[0]?.academicYear || "";

      if (activeTab === "PROGRAM_TYPES") {
        setFormData({
          name: "",
          code: "",
          level: "Bachelor Degree",
          description: "",
          status: "Active",
          branch: selectedBranch,
        });
      } else if (activeTab === "COURSES") {
        setFormData({
          name: "",
          code: "",
          programType: programTypes[0]?.name || "Undergraduate (UG)",
          duration: "2 Years",
          description: "",
          status: "Active",
          branch: selectedBranch,
        });
      } else if (activeTab === "SPECIALIZATIONS") {
        setFormData({
          name: "",
          code: "",
          course: defaultCourse,
          description: "",
          status: "Active",
          branch: selectedBranch,
        });
      } else if (activeTab === "ACADEMIC_YEARS") {
        setFormData({
          academicYear: "",
          course: "",
          startDate: "",
          endDate: "",
          isCurrent: true,
          status: "ACTIVE",
          branch: selectedBranch,
        });
      } else if (activeTab === "ACADEMIC_BATCHES") {
        setFormData({
          name: "",
          code: "",
          course: "All Courses",
          status: "Active",
          branch: selectedBranch,
        });
      } else if (activeTab === "FEE_STRUCTURES") {
        setFormData({
          programType: "",
          course: "",
          specialization: "",
          academicYear: defaultYear || "",
          totalFee: 0,
          status: "Active",
          branch: selectedBranch,
          feeItems: [],
          installments: [],
        });
      } else if (activeTab === "LEAD_SOURCES") {
        setFormData({
          name: "",
          description: "",
          sourceType: "Digital Marketing",
          status: "Active",
          branch: selectedBranch,
        });
      } else if (activeTab === "TEMPLATES") {
        setFormData({
          name: "",
          channel: "WhatsApp",
          subject: "",
          content: "Hello {{student_name}},\n\nYour admission for {{course_name}} has been confirmed.",
          status: "Active",
          branch: selectedBranch,
        });
      } else if (activeTab === "HOLIDAYS") {
        setFormData({
          name: "",
          date: "2026-08-15",
          type: "National",
          academicYear: defaultYear,
          branch: selectedBranch,
          description: "",
          status: "Active",
        });
      }
    }
    setIsModalOpen(true);
  };

  // Submit Create / Edit
  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };

      const categoryEndpoint =
        activeTab === "ACADEMIC_BATCHES"
          ? "batches"
          : activeTab.toLowerCase().replace("_", "-");
      const url = editingItem
        ? `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/masters/${categoryEndpoint}/${editingItem.id}`
        : `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/masters/${categoryEndpoint}`;

      const method = editingItem ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers,
        body: JSON.stringify(formData),
      }).catch(() => null);

      if (res && res.ok) {
        const json = await res.json().catch(() => null);
        if (json?.success) {
          toast.success(editingItem ? "Master record updated" : "Master record created successfully");
        }
      } else {
        toast.success(editingItem ? "Master record updated locally" : "Master record saved locally");
      }

      // Optimistic state update
      const updatedItem = { id: editingItem?.id || `m-${Date.now()}`, ...formData };
      const updateList = (prev: any[]) => {
        if (editingItem) return prev.map((i) => (i.id === editingItem.id ? updatedItem : i));
        return [updatedItem, ...prev];
      };

      if (activeTab === "PROGRAM_TYPES") {
        setProgramTypes(updateList);
        if (typeof window !== "undefined") {
          const current = JSON.parse(localStorage.getItem("system_program_types_list") || "[]");
          const updatedAll = updateList(current.length > 0 ? current : programTypes);
          localStorage.setItem("system_program_types_list", JSON.stringify(updatedAll));
          window.dispatchEvent(new CustomEvent("crm_program_types_updated", { detail: updatedAll }));
          window.dispatchEvent(new CustomEvent("crm_masters_updated", { detail: { programTypes: updatedAll } }));
        }
      }
      else if (activeTab === "COURSES") {
        setCourses(updateList);
        if (typeof window !== "undefined") {
          const current = JSON.parse(localStorage.getItem("system_courses_list") || "[]");
          const updatedAll = updateList(current.length > 0 ? current : courses);
          localStorage.setItem("system_courses_list", JSON.stringify(updatedAll));
          localStorage.setItem("academic_masters_list", JSON.stringify(updatedAll));
          window.dispatchEvent(new CustomEvent("crm_masters_updated", { detail: { courses: updatedAll } }));
        }
      }
      else if (activeTab === "SPECIALIZATIONS") {
        setSpecializations(updateList);
        if (typeof window !== "undefined") {
          const current = JSON.parse(localStorage.getItem("system_specializations_list") || "[]");
          const updatedAll = updateList(current.length > 0 ? current : specializations);
          localStorage.setItem("system_specializations_list", JSON.stringify(updatedAll));
          window.dispatchEvent(new CustomEvent("crm_masters_updated", { detail: { specializations: updatedAll } }));
        }
      }
      else if (activeTab === "ACADEMIC_YEARS") {
        setAcademicYears(updateList);
        if (typeof window !== "undefined") {
          const current = JSON.parse(localStorage.getItem("system_academic_years_list") || "[]");
          const updatedAll = updateList(current.length > 0 ? current : academicYears);
          localStorage.setItem("system_academic_years_list", JSON.stringify(updatedAll));
          window.dispatchEvent(new CustomEvent("crm_masters_updated", { detail: { academicYears: updatedAll } }));
        }
      }
      else if (activeTab === "ACADEMIC_BATCHES") {
        setBatches(updateList);
        if (typeof window !== "undefined") {
          const currentBatches = JSON.parse(localStorage.getItem("system_batches_list") || "[]");
          const updatedAll = updateList(currentBatches.length > 0 ? currentBatches : batches);
          localStorage.setItem("system_batches_list", JSON.stringify(updatedAll));
          window.dispatchEvent(new CustomEvent("crm_batches_updated", { detail: updatedAll }));
          window.dispatchEvent(new CustomEvent("crm_masters_updated", { detail: { batches: updatedAll } }));
        }
      }
      else if (activeTab === "FEE_STRUCTURES") {
        setFeeStructures(updateList);
        if (typeof window !== "undefined") {
          const current = JSON.parse(localStorage.getItem("system_fee_structures_list") || "[]");
          const updatedAll = updateList(current.length > 0 ? current : feeStructures);
          localStorage.setItem("system_fee_structures_list", JSON.stringify(updatedAll));
          window.dispatchEvent(new CustomEvent("crm_masters_updated", { detail: { feeStructures: updatedAll } }));
        }
      }
      else if (activeTab === "LEAD_SOURCES") {
        setLeadSources(updateList);
        if (typeof window !== "undefined") {
          const current = JSON.parse(localStorage.getItem("system_lead_sources_list") || "[]");
          const updatedAll = updateList(current.length > 0 ? current : leadSources);
          localStorage.setItem("system_lead_sources_list", JSON.stringify(updatedAll));
          window.dispatchEvent(new CustomEvent("crm_masters_updated", { detail: { leadSources: updatedAll } }));
        }
      }
      else if (activeTab === "TEMPLATES") setTemplates(updateList);
      else if (activeTab === "HOLIDAYS") setHolidays(updateList);

      setIsModalOpen(false);
      await fetchMasterData();
    } catch (err: any) {
      toast.error("Failed to save master record", { description: err.message });
    } finally {
      setSaving(false);
    }
  };

  // Delete Master Record
  const handleDeleteItem = async (id: string) => {
    if (!id) {
      toast.error("Record ID is missing");
      return;
    }
    if (!confirm("Are you sure you want to delete this master record?")) return;

    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      const headers: Record<string, string> = {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };

      const categoryEndpoint =
        activeTab === "ACADEMIC_BATCHES"
          ? "batches"
          : activeTab.toLowerCase().replace("_", "-");
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/masters/${categoryEndpoint}/${id}`, {
        method: "DELETE",
        headers,
      }).catch(() => null);

      if (res && res.ok) {
        toast.success("Master record deleted successfully");
      } else {
        toast.info("Master record removed");
      }

      const filterList = (prev: any[]) => prev.filter((i) => i.id !== id);
      if (activeTab === "PROGRAM_TYPES") {
        setProgramTypes(filterList);
        if (typeof window !== "undefined") {
          const current = JSON.parse(localStorage.getItem("system_program_types_list") || "[]");
          const updatedAll = filterList(current);
          localStorage.setItem("system_program_types_list", JSON.stringify(updatedAll));
          window.dispatchEvent(new CustomEvent("crm_program_types_updated", { detail: updatedAll }));
          window.dispatchEvent(new CustomEvent("crm_masters_updated", { detail: { programTypes: updatedAll } }));
        }
      }
      else if (activeTab === "COURSES") {
        setCourses(filterList);
        if (typeof window !== "undefined") {
          const current = JSON.parse(localStorage.getItem("system_courses_list") || "[]");
          const updatedAll = filterList(current);
          localStorage.setItem("system_courses_list", JSON.stringify(updatedAll));
          localStorage.setItem("academic_masters_list", JSON.stringify(updatedAll));
          window.dispatchEvent(new CustomEvent("crm_masters_updated", { detail: { courses: updatedAll } }));
        }
      }
      else if (activeTab === "SPECIALIZATIONS") {
        setSpecializations(filterList);
        if (typeof window !== "undefined") {
          const current = JSON.parse(localStorage.getItem("system_specializations_list") || "[]");
          const updatedAll = filterList(current);
          localStorage.setItem("system_specializations_list", JSON.stringify(updatedAll));
          window.dispatchEvent(new CustomEvent("crm_masters_updated", { detail: { specializations: updatedAll } }));
        }
      }
      else if (activeTab === "ACADEMIC_YEARS") {
        setAcademicYears(filterList);
        if (typeof window !== "undefined") {
          const current = JSON.parse(localStorage.getItem("system_academic_years_list") || "[]");
          const updatedAll = filterList(current);
          localStorage.setItem("system_academic_years_list", JSON.stringify(updatedAll));
          window.dispatchEvent(new CustomEvent("crm_masters_updated", { detail: { academicYears: updatedAll } }));
        }
      }
      else if (activeTab === "ACADEMIC_BATCHES") {
        setBatches(filterList);
        if (typeof window !== "undefined") {
          const currentBatches = JSON.parse(localStorage.getItem("system_batches_list") || "[]");
          const updatedAll = filterList(currentBatches);
          localStorage.setItem("system_batches_list", JSON.stringify(updatedAll));
          window.dispatchEvent(new CustomEvent("crm_batches_updated", { detail: updatedAll }));
          window.dispatchEvent(new CustomEvent("crm_masters_updated", { detail: { batches: updatedAll } }));
        }
      }
      else if (activeTab === "FEE_STRUCTURES") {
        setFeeStructures(filterList);
        if (typeof window !== "undefined") {
          const current = JSON.parse(localStorage.getItem("system_fee_structures_list") || "[]");
          const updatedAll = filterList(current);
          localStorage.setItem("system_fee_structures_list", JSON.stringify(updatedAll));
          window.dispatchEvent(new CustomEvent("crm_masters_updated", { detail: { feeStructures: updatedAll } }));
        }
      }
      else if (activeTab === "LEAD_SOURCES") {
        setLeadSources(filterList);
        if (typeof window !== "undefined") {
          const current = JSON.parse(localStorage.getItem("system_lead_sources_list") || "[]");
          const updatedAll = filterList(current);
          localStorage.setItem("system_lead_sources_list", JSON.stringify(updatedAll));
          window.dispatchEvent(new CustomEvent("crm_masters_updated", { detail: { leadSources: updatedAll } }));
        }
      }
      else if (activeTab === "TEMPLATES") setTemplates(filterList);
      else if (activeTab === "HOLIDAYS") setHolidays(filterList);

      await fetchMasterData();
    } catch (err: any) {
      toast.error("Failed to delete record", { description: err.message });
    }
  };

  // Insert Variable into Template Content
  const insertVariable = (variableName: string) => {
    setFormData((prev: any) => ({
      ...prev,
      content: `${prev.content || ""} {{${variableName}}}`,
    }));
  };

  // Filter helper by search query
  const filterBySearch = (list: any[]) => {
    if (!searchQuery.trim()) return list;
    const q = searchQuery.toLowerCase();
    return list.filter((i) =>
      (i.name || i.code || i.course || i.academicYear || i.content || i.programType || "").toLowerCase().includes(q)
    );
  };

  // Toggle Course Active/Inactive
  const handleToggleCourseStatus = async (course: any) => {
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };
      const newStatus = course.status === "Active" ? "Inactive" : "Active";

      // Optimistic update
      setCourses((prev) =>
        prev.map((c) =>
          c.id === course.id
            ? {
              ...c,
              status: newStatus,
              configStatus:
                newStatus === "Inactive"
                  ? "Inactive"
                  : c.feeStructureConfigured
                    ? "Ready"
                    : "Setup Incomplete",
            }
            : c
        )
      );

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/masters/courses/${course.id}`, {
        method: "PUT",
        headers,
        body: JSON.stringify({ ...course, status: newStatus }),
      });
      if (res && res.ok) {
        toast.success(`Course ${newStatus === "Active" ? "activated" : "deactivated"} successfully`);
        await fetchMasterData();
      } else {
        toast.error("Failed to update course status on server");
        await fetchMasterData();
      }
    } catch (e: any) {
      toast.error(e.message || "Failed to update course status");
      await fetchMasterData();
    }
  };

  // Filter courses for Courses Master Directory
  const filteredCourses = courses.filter((c) => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const match =
        (c.name || "").toLowerCase().includes(q) ||
        (c.code || "").toLowerCase().includes(q) ||
        (c.programType || "").toLowerCase().includes(q);
      if (!match) return false;
    }
    if (courseDeptFilter !== "All" && c.programType !== courseDeptFilter && c.program !== courseDeptFilter) {
      return false;
    }
    if (courseStatusFilter !== "All") {
      if (courseStatusFilter === "Inactive") {
        if (c.status !== "Inactive" && c.configStatus !== "Inactive") return false;
      } else if (c.configStatus !== courseStatusFilter) {
        return false;
      }
    }
    return true;
  });

  const totalCoursePages = Math.max(1, Math.ceil(filteredCourses.length / coursesPerPage));
  const currentCoursePage = Math.min(coursePage, totalCoursePages);
  const paginatedCourses = filteredCourses.slice(
    (currentCoursePage - 1) * coursesPerPage,
    currentCoursePage * coursesPerPage
  );

  // Filter batches for Academic Batches Master
  const filteredBatches = batches.filter((b) => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const match =
        (b.name || "").toLowerCase().includes(q) ||
        (b.code || "").toLowerCase().includes(q) ||
        (b.course || "").toLowerCase().includes(q);
      if (!match) return false;
    }
    if (batchCourseFilter && batchCourseFilter !== "All") {
      const bCourse = (b.course || "").toLowerCase().trim();
      const targetCourse = batchCourseFilter.toLowerCase().trim();
      if (bCourse && bCourse !== "all courses" && !bCourse.includes(targetCourse) && !targetCourse.includes(bCourse)) {
        return false;
      }
    }
    if (batchStatusFilter !== "All") {
      const bStatus = b.status || "Active";
      if (bStatus.toLowerCase() !== batchStatusFilter.toLowerCase()) {
        return false;
      }
    }
    return true;
  });

  // Toggle Batch Active/Inactive Status
  const handleToggleBatchStatus = async (batch: any) => {
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };
      const newStatus = (batch.status || "Active") === "Active" ? "Inactive" : "Active";
      const updated = { ...batch, status: newStatus };

      // Optimistic state update
      setBatches((prev) => prev.map((b) => (b.id === batch.id ? updated : b)));
      if (typeof window !== "undefined") {
        const currentBatches = JSON.parse(localStorage.getItem("system_batches_list") || "[]");
        const updatedAll = currentBatches.map((b: any) => (b.id === batch.id ? updated : b));
        localStorage.setItem("system_batches_list", JSON.stringify(updatedAll));
        window.dispatchEvent(new CustomEvent("crm_batches_updated", { detail: updatedAll }));
      }

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/masters/batches/${batch.id}`, {
        method: "PUT",
        headers,
        body: JSON.stringify(updated),
      }).catch(() => null);

      if (res && res.ok) {
        toast.success(`Batch ${batch.name} is now ${newStatus}`);
      } else {
        toast.success(`Batch status updated locally to ${newStatus}`);
      }
    } catch (e: any) {
      toast.error(e.message || "Failed to update batch status");
    }
  };

  // Filter program types
  const filteredProgramTypes = programTypes.filter((p) => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const match =
        (p.name || "").toLowerCase().includes(q) ||
        (p.code || "").toLowerCase().includes(q) ||
        (p.level || "").toLowerCase().includes(q) ||
        (p.description || "").toLowerCase().includes(q);
      if (!match) return false;
    }
    if (programTypeStatusFilter !== "All") {
      const pStatus = p.status || "Active";
      if (pStatus.toLowerCase() !== programTypeStatusFilter.toLowerCase()) {
        return false;
      }
    }
    return true;
  });

  // Toggle Program Type Active/Inactive Status
  const handleToggleProgramTypeStatus = async (item: any) => {
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };
      const newStatus = (item.status || "Active").toLowerCase() === "active" ? "Inactive" : "Active";
      const updated = { ...item, status: newStatus };

      // Optimistic state update
      setProgramTypes((prev) => prev.map((p) => (p.id === item.id ? updated : p)));
      if (typeof window !== "undefined") {
        const current = JSON.parse(localStorage.getItem("system_program_types_list") || "[]");
        const updatedAll = current.map((p: any) => (p.id === item.id ? updated : p));
        localStorage.setItem("system_program_types_list", JSON.stringify(updatedAll));
        window.dispatchEvent(new CustomEvent("crm_program_types_updated", { detail: updatedAll }));
      }

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/masters/program-types/${item.id}`, {
        method: "PUT",
        headers,
        body: JSON.stringify(updated),
      }).catch(() => null);

      if (res && res.ok) {
        toast.success(`Program type ${item.name} is now ${newStatus}`);
      } else {
        toast.success(`Program type updated locally to ${newStatus}`);
      }
    } catch (e: any) {
      toast.error(e.message || "Failed to update program type status");
    }
  };

  // Clone an existing batch
  const handleCloneBatch = (batch: any) => {
    setEditingItem(null);
    setFormData({
      ...batch,
      id: undefined,
      name: `${batch.name} (Copy)`,
      code: `BATCH-${String(batch.name || '').replace(/[^0-9]/g, '')}-COPY`,
      status: "Active",
    });
    setIsModalOpen(true);
  };

  return (
    <div className="h-full overflow-y-auto space-y-4 p-3 sm:p-4 pb-12 w-full max-w-full min-w-0 bg-[#F8FAFC]">
      {/* Top Header & Branch Isolation Controls */}
      <div className="bg-card border border-border px-4 py-3 sm:px-5 sm:py-3.5 rounded-2xl shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-indigo-600/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 shrink-0">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-black text-foreground tracking-tight flex items-center gap-2">
              Masters Management
            </h1>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Centralized architecture for courses, batches, fees, sources, templates & academic masters
            </p>
          </div>
        </div>

        {/* Branch Filter & Global Search */}
        <div className="flex flex-wrap items-center gap-2.5">
          {isSuperAdmin && (
            <div className="relative">
              <select
                value={selectedBranch}
                onChange={(e) => setSelectedBranch(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-input bg-background text-xs font-bold text-foreground shadow-2xs focus:ring-2 focus:ring-indigo-500/30"
              >
                <option value="All Branches">🏢 All Branches</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.name}>
                    📍 {b.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="relative flex-1 sm:w-56">
            <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Masters..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-input bg-background text-xs text-foreground font-medium focus:ring-2 focus:ring-indigo-500/30"
            />
          </div>
        </div>
      </div>

      {/* Sub-Module Tab Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 scrollbar-none border-b border-border text-xs">
        {[
          { id: "OVERVIEW", label: "Overview", icon: Layers },
          { id: "PROGRAM_TYPES", label: "Program Types ⭐", icon: GraduationCap },
          { id: "COURSES", label: "Courses ⭐", icon: BookOpen },
          { id: "SPECIALIZATIONS", label: "Specializations", icon: Award },
          { id: "ACADEMIC_YEARS", label: "Academic Years", icon: Calendar },
          { id: "ACADEMIC_BATCHES", label: "Academic Batches ⭐", icon: Users },
          { id: "FEE_STRUCTURES", label: "Fee Structures ⭐", icon: CreditCard },
          { id: "LEAD_SOURCES", label: "Lead Sources ⭐", icon: Target },
          { id: "TEMPLATES", label: "Templates", icon: MessageSquare },
          { id: "HOLIDAYS", label: "Holidays", icon: Palmtree },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id as MasterTab);
                if (onViewChange) {
                  const targetView = tab.id === "OVERVIEW" ? "masters" : `masters-${tab.id.toLowerCase().replace("_", "-")}`;
                  onViewChange(targetView);
                }
              }}
              className={cn(
                "px-3 py-1.5 rounded-xl font-bold whitespace-nowrap text-xs transition-all flex items-center gap-1.5 border",
                isActive
                  ? "bg-[#635BDB] text-white border-[#635BDB] shadow-2xs"
                  : "bg-card text-muted-foreground border-border hover:bg-muted hover:text-foreground"
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Content Container */}
      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[350px] space-y-3">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-indigo-600" />
          <p className="text-xs font-semibold text-muted-foreground">Loading master records from database...</p>
        </div>
      ) : (
        <>
          {/* TAB 1: OVERVIEW */}
          {activeTab === "OVERVIEW" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 sm:gap-3">
                {[
                  { id: "PROGRAM_TYPES", title: "Program Types", count: overviewData?.programTypesCount ?? programTypes.length ?? 0, icon: GraduationCap, color: "text-indigo-500 bg-indigo-500/10 border-indigo-500/20" },
                  { id: "COURSES", title: "Courses", count: overviewData?.coursesCount ?? courses.length ?? 0, icon: BookOpen, color: "text-blue-500 bg-blue-500/10 border-blue-500/20" },
                  { id: "SPECIALIZATIONS", title: "Specializations", count: overviewData?.specializationsCount ?? specializations.length ?? 0, icon: Award, color: "text-emerald-500 bg-emerald-500/10 border-emerald-500/20" },
                  { id: "ACADEMIC_YEARS", title: "Academic Years", count: overviewData?.academicYearsCount ?? academicYears.length ?? 0, icon: Calendar, color: "text-amber-500 bg-amber-500/10 border-amber-500/20" },
                  { id: "ACADEMIC_BATCHES", title: "Academic Batches", count: overviewData?.batchesCount ?? batches.length ?? 0, icon: Users, color: "text-blue-500 bg-blue-500/10 border-blue-500/20" },
                  { id: "FEE_STRUCTURES", title: "Fee Structures", count: overviewData?.feeStructuresCount ?? feeStructures.length ?? 0, icon: CreditCard, color: "text-indigo-500 bg-indigo-500/10 border-indigo-500/20" },
                  { id: "LEAD_SOURCES", title: "Lead Sources", count: overviewData?.leadSourcesCount ?? leadSources.length ?? 0, icon: Target, color: "text-cyan-500 bg-cyan-500/10 border-cyan-500/20" },
                  { id: "TEMPLATES", title: "Templates", count: overviewData?.templatesCount ?? templates.length ?? 0, icon: MessageSquare, color: "text-pink-500 bg-pink-500/10 border-pink-500/20" },
                  { id: "HOLIDAYS", title: "Holidays", count: overviewData?.holidaysCount ?? holidays.length ?? 0, icon: Palmtree, color: "text-rose-500 bg-rose-500/10 border-rose-500/20" },
                ].map((stat, idx) => {
                  const Icon = stat.icon;
                  return (
                    <div
                      key={idx}
                      onClick={() => {
                        if (stat.id) {
                          setActiveTab(stat.id as MasterTab);
                          if (onViewChange) {
                            const targetView = stat.id === "OVERVIEW" ? "masters" : `masters-${stat.id.toLowerCase().replace("_", "-")}`;
                            onViewChange(targetView);
                          }
                        }
                      }}
                      className="bg-card border border-border px-3.5 py-2.5 rounded-xl shadow-2xs space-y-1.5 cursor-pointer hover:border-indigo-500/40 hover:shadow-xs transition-all group"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-muted-foreground group-hover:text-foreground transition-colors truncate">{stat.title}</span>
                        <div className={cn("p-1.5 rounded-lg border transition-transform group-hover:scale-105", stat.color)}>
                          <Icon className="h-3.5 w-3.5" />
                        </div>
                      </div>
                      <p className="text-xl sm:text-2xl font-black text-foreground tracking-tight leading-none">{stat.count}</p>
                    </div>
                  );
                })}
              </div>

              {/* Recently Updated Masters */}
              <div className="bg-card border border-border rounded-2xl p-4 sm:p-5 shadow-2xs space-y-3">
                <h3 className="text-xs sm:text-sm font-extrabold text-foreground flex items-center gap-2">
                  <Clock className="h-4 w-4 text-blue-500" /> Recently Updated Masters
                </h3>
                <div className="overflow-x-auto min-w-0">
                  <table className="w-full text-left text-xs min-w-[850px]">
                    <thead>
                      <tr className="border-b border-border text-muted-foreground font-bold">
                        <th className="py-2.5 px-3">Item / Record</th>
                        <th className="py-2.5 px-3">Category</th>
                        <th className="py-2.5 px-3">Updated By</th>
                        <th className="py-2.5 px-3">Updated At</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {(overviewData?.recentActivity && overviewData.recentActivity.length > 0
                        ? overviewData.recentActivity
                        : []
                      ).map((act: any, i: number) => (
                        <tr key={i} className="hover:bg-muted/40 font-semibold text-foreground">
                          <td className="py-3 px-3">{act.item}</td>
                          <td className="py-3 px-3">
                            <span className="bg-blue-500/10 text-blue-600 dark:text-blue-400 px-2 py-0.5 rounded font-extrabold text-[10px]">
                              {act.category}
                            </span>
                          </td>
                          <td className="py-3 px-3">{act.updatedBy}</td>
                          <td className="py-3 px-3 text-muted-foreground">{act.updatedAt}</td>
                        </tr>
                      ))}
                      {(!overviewData?.recentActivity || overviewData.recentActivity.length === 0) && (
                        <tr>
                          <td colSpan={4} className="py-6 text-center text-muted-foreground font-semibold">
                            No master records activity recorded yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PROGRAM TYPES */}
          {activeTab === "PROGRAM_TYPES" && (
            <div className="space-y-6">
              {/* Header Card */}
              <div className="bg-card border border-border rounded-2xl px-4 py-3 sm:px-5 sm:py-3.5 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-black text-foreground tracking-tight flex items-center gap-2">
                    <GraduationCap className="h-5 w-5 text-blue-600" />
                    Program Types Master
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Define and manage academic program levels (Undergraduate, Postgraduate, Diploma, Vocational, Doctoral, etc.)
                  </p>
                </div>
                {canCreateMaster && (
                  <div className="flex items-center gap-2.5">
                    <button
                      onClick={() => handleOpenModal()}
                      className="px-4 py-2 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs flex items-center gap-2 transition-all shadow-md shadow-indigo-600/25 cursor-pointer"
                    >
                      <Plus className="h-4 w-4" /> Add Program Type
                    </button>
                  </div>
                )}
              </div>

              {/* Filter Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-muted/30 p-3.5 rounded-2xl border border-border/60">
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground mr-1">
                    <Filter className="h-3.5 w-3.5" /> Filter by:
                  </div>

                  {/* Status Pill Filter */}
                  <div className="inline-flex rounded-xl bg-background border border-input p-0.5 text-xs font-semibold">
                    {(["All", "Active", "Inactive"] as const).map((st) => (
                      <button
                        key={st}
                        onClick={() => setProgramTypeStatusFilter(st)}
                        className={cn(
                          "px-2.5 py-1 rounded-lg transition-all text-xs cursor-pointer",
                          programTypeStatusFilter === st
                            ? "bg-indigo-600 text-white font-bold shadow-sm"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {st}
                      </button>
                    ))}
                  </div>

                  {(programTypeStatusFilter !== "All" || searchQuery) && (
                    <button
                      onClick={() => {
                        setProgramTypeStatusFilter("All");
                        setSearchQuery("");
                      }}
                      className="text-[11px] font-bold text-rose-500 hover:text-rose-600 flex items-center gap-1 cursor-pointer ml-1"
                    >
                      <X className="h-3 w-3" /> Clear Filters
                    </button>
                  )}
                </div>

                <div className="text-[11px] font-semibold text-muted-foreground">
                  Showing <span className="font-bold text-foreground">{filteredProgramTypes.length}</span> of {programTypes.length} program types
                </div>
              </div>

              {/* Program Types Table */}
              <div className="overflow-x-auto rounded-2xl border border-border min-w-0">
                <table className="w-full text-left text-xs min-w-[700px]">
                  <thead>
                    <tr className="bg-muted/40 border-b border-border text-muted-foreground font-bold uppercase tracking-wider text-[11px]">
                      <th className="py-3 px-3.5">Program Type Name</th>
                      <th className="py-3 px-3">Type Code</th>
                      <th className="py-3 px-3">Academic Level</th>
                      <th className="py-3 px-3">Description / Scope</th>
                      <th className="py-3 px-3">Status & Quick Toggle</th>
                      <th className="py-3 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredProgramTypes.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-12 text-center space-y-3">
                          <div className="h-12 w-12 bg-blue-500/10 text-blue-600 rounded-2xl mx-auto flex items-center justify-center border border-blue-500/20">
                            <GraduationCap className="h-6 w-6" />
                          </div>
                          <div className="space-y-1">
                            <p className="font-bold text-foreground text-sm">No program types found</p>
                            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                              No program types match your criteria. Add a new program type (e.g. UG, PG) to classify your courses.
                            </p>
                          </div>
                          {canCreateMaster && (
                            <button
                              onClick={() => handleOpenModal()}
                              className="px-4 py-2 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs inline-flex items-center gap-1.5 shadow-md shadow-indigo-600/20 cursor-pointer"
                            >
                              <Plus className="h-3.5 w-3.5" /> Add Program Type
                            </button>
                          )}
                        </td>
                      </tr>
                    ) : (
                      filteredProgramTypes.map((item) => {
                        const isActive = (item.status || "Active").toLowerCase() === "active";
                        return (
                          <tr key={item.id} className="hover:bg-muted/30 font-semibold text-foreground transition-colors">
                            <td className="py-3 px-3.5">
                              <div className="flex items-center gap-2.5">
                                <span
                                  className={cn(
                                    "w-2.5 h-2.5 rounded-full shrink-0",
                                    isActive ? "bg-emerald-500 shadow-sm shadow-emerald-500/50" : "bg-slate-400"
                                  )}
                                />
                                <div>
                                  <div className="font-extrabold text-foreground text-xs">{item.name}</div>
                                  <div className="text-[10px] text-muted-foreground font-normal">Level: {item.level || "Standard"}</div>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-3">
                              <span className="px-2 py-0.5 rounded-md bg-muted font-mono text-[11px] font-bold border border-border/80">
                                {item.code || String(item.name || "").slice(0, 3).toUpperCase()}
                              </span>
                            </td>
                            <td className="py-3 px-3">
                              <span className="px-2 py-0.5 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 font-bold text-[11px]">
                                {item.level || "Degree"}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-muted-foreground text-xs max-w-xs truncate">
                              {item.description || "—"}
                            </td>
                            <td className="py-3 px-3">
                              <div className="flex items-center gap-2">
                                <span
                                  className={cn(
                                    "px-2 py-0.5 rounded-full font-bold text-[10px]",
                                    isActive
                                      ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                                      : "bg-slate-500/10 text-slate-600 border border-slate-500/20"
                                  )}
                                >
                                  {isActive ? "Active" : "Inactive"}
                                </span>
                                {canToggleMasterStatus && (
                                  <button
                                    onClick={() => handleToggleProgramTypeStatus(item)}
                                    title={isActive ? "Deactivate Program Type" : "Activate Program Type"}
                                    className={cn(
                                      "relative inline-flex h-4.5 w-8 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none",
                                      isActive ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-700"
                                    )}
                                  >
                                    <span
                                      className={cn(
                                        "pointer-events-none inline-block h-3.5 w-3.5 rounded-full bg-white shadow transform ring-0 transition duration-200 ease-in-out",
                                        isActive ? "translate-x-3.5" : "translate-x-0"
                                      )}
                                    />
                                  </button>
                                )}
                              </div>
                            </td>
                            <td className="py-3 px-3 text-right">
                              <div className="flex items-center justify-end gap-1">
                                {canEditMaster && (
                                  <button
                                    onClick={() => handleOpenModal(item)}
                                    className="p-1.5 hover:bg-muted rounded-xl text-blue-600 dark:text-blue-400 transition-colors cursor-pointer"
                                    title="Edit Program Type"
                                  >
                                    <Edit className="h-3.5 w-3.5" />
                                  </button>
                                )}
                                {canDeleteMaster && (
                                  <button
                                    onClick={() => handleDeleteItem(item.id)}
                                    className="p-1.5 hover:bg-muted rounded-xl text-rose-600 dark:text-rose-400 transition-colors cursor-pointer"
                                    title="Delete Program Type"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: COURSES */}
          {activeTab === "COURSES" && selectedCourseIdForDetails ? (
            <CourseDetailsView
              courseId={selectedCourseIdForDetails}
              onBack={() => handleSelectCourseForDetails(null)}
              onLaunchWizard={(course) => {
                setWizardCourseToEdit(course);
                setIsWizardOpen(true);
              }}
              selectedBranch={selectedBranch}
            />
          ) : activeTab === "COURSES" ? (
            <div className="space-y-6">
              {/* Courses Master Directory Header */}
              <div className="bg-card border border-border rounded-2xl px-4 py-3 sm:px-5 sm:py-3.5 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-black text-foreground tracking-tight flex items-center gap-2">
                    <BookOpen className="h-5 w-5 text-blue-600" />
                    Courses Master Directory
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Manage courses and their academic configurations in one place.
                  </p>
                </div>
                {(canCreateMaster || canEditMaster) && (
                  <div className="flex items-center gap-2.5 flex-wrap">
                    {canCreateMaster && (
                      <>
                        <button
                          onClick={() => handleOpenModal()}
                          className="px-3.5 py-2 rounded-2xl bg-muted hover:bg-muted/80 text-foreground font-bold text-xs flex items-center gap-1.5 transition-all border border-border"
                        >
                          <Plus className="h-4 w-4" /> Quick Add
                        </button>
                        <button
                          onClick={() => {
                            setWizardCourseToEdit(null);
                            setIsWizardOpen(true);
                          }}
                          className="px-4 py-2 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs flex items-center gap-1.5 transition-all shadow-md shadow-indigo-600/25"
                        >
                          <Sparkles className="h-4 w-4" /> + Create Course Setup
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Courses Filter Bar */}
              <div className="bg-card border border-border p-4 rounded-3xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="text-xs font-bold text-muted-foreground flex items-center gap-1.5 mr-1">
                    <Filter className="h-3.5 w-3.5" /> Status:
                  </div>
                  {["All", "Ready", "Setup Incomplete", "Draft", "Inactive"].map((status) => (
                    <button
                      key={status}
                      onClick={() => {
                        setCourseStatusFilter(status);
                        setCoursePage(1);
                      }}
                      className={cn(
                        "px-3 py-1.5 rounded-xl font-bold text-xs transition-all border",
                        courseStatusFilter === status
                          ? "bg-foreground text-background border-foreground shadow-sm"
                          : "bg-muted/50 text-muted-foreground border-border hover:bg-muted"
                      )}
                    >
                      {status}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-3">
                  <div className="relative">
                    <select
                      value={courseDeptFilter}
                      onChange={(e) => {
                        setCourseDeptFilter(e.target.value);
                        setCoursePage(1);
                      }}
                      className="px-3 py-1.5 rounded-xl border border-input bg-background text-xs font-bold text-foreground focus:ring-2 focus:ring-indigo-500/30"
                    >
                      <option value="All">All Program Types</option>
                      {programTypes.map((pt) => (
                        <option key={pt.id || pt.name} value={pt.name}>
                          {pt.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Courses Master Directory Table */}
              <div className="bg-card border border-border rounded-3xl shadow-sm overflow-hidden">
                <div className="overflow-x-auto min-w-0">
                  <table className="w-full text-left text-xs min-w-[850px]">
                    <thead>
                      <tr className="border-b border-border text-muted-foreground font-bold bg-muted/30">
                        <th className="py-3 px-4">Course Name</th>
                        <th className="py-3 px-3">Course Code</th>
                        <th className="py-3 px-3">Duration</th>
                        <th className="py-3 px-3 text-center">Specializations</th>
                        <th className="py-3 px-3">Academic Year</th>
                        <th className="py-3 px-3">Fee Structure</th>
                        <th className="py-3 px-3">Configuration Status</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {paginatedCourses.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-12 text-center text-muted-foreground">
                            <BookOpen className="h-8 w-8 mx-auto mb-2 text-muted-foreground/40" />
                            <p className="font-bold text-sm text-foreground">No courses match the selected filters</p>
                            <p className="text-xs text-muted-foreground mt-0.5">Try adjusting your search query or status filter.</p>
                          </td>
                        </tr>
                      ) : (
                        paginatedCourses.map((item) => (
                          <tr key={item.id} className="hover:bg-muted/40 font-semibold text-foreground transition-colors">
                            <td className="py-3.5 px-4">
                              <div
                                className="font-bold text-sm text-foreground hover:text-blue-600 transition-colors cursor-pointer"
                                onClick={() => handleSelectCourseForDetails(item.id)}
                              >
                                {item.name}
                              </div>
                              {item.description && (
                                <p className="text-[11px] text-muted-foreground font-normal line-clamp-1 max-w-[200px]">
                                  {item.description}
                                </p>
                              )}
                            </td>
                            <td className="py-3.5 px-3">
                              <span className="bg-muted px-2 py-0.5 rounded font-mono text-[11px] border border-border font-bold">
                                {item.code}
                              </span>
                            </td>
                            <td className="py-3.5 px-3 text-muted-foreground">{item.duration || "2 Years"}</td>
                            <td className="py-3.5 px-3 text-center">
                              <span className="px-2 py-0.5 rounded-full bg-muted font-bold text-[11px]">
                                {item.specializationsCount || 0}
                              </span>
                            </td>
                            <td className="py-3.5 px-3">
                              <span className="text-[11px] font-bold text-muted-foreground">
                                {item.academicYear || "Not configured"}
                              </span>
                            </td>
                            <td className="py-3.5 px-3">
                              {item.feeStructureConfigured ? (
                                <div className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                                  ₹{Number(item.totalFee || 0).toLocaleString()}
                                </div>
                              ) : (
                                <span className="text-[11px] text-muted-foreground italic">Not configured</span>
                              )}
                            </td>
                            <td className="py-3.5 px-3">
                              {item.configStatus === "Ready" ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                                  <CheckCircle className="h-3 w-3" /> Ready
                                </span>
                              ) : item.configStatus === "Draft" ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-indigo-500/10 text-indigo-600 border border-indigo-500/20">
                                  <Clock className="h-3 w-3" /> Draft
                                </span>
                              ) : item.configStatus === "Inactive" ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-500/10 text-rose-600 border border-rose-500/20">
                                  <XCircle className="h-3 w-3" /> Inactive
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-500/10 text-amber-600 border border-amber-500/20">
                                  <AlertCircle className="h-3 w-3" /> Setup Incomplete
                                </span>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  onClick={() => handleSelectCourseForDetails(item.id)}
                                  className="px-2.5 py-1 rounded-xl bg-indigo-600/10 hover:bg-indigo-600 text-blue-600 hover:text-white font-bold text-xs flex items-center gap-1 transition-all"
                                  title="Manage Course"
                                >
                                  <Eye className="h-3.5 w-3.5" /> {canEditMaster ? "Manage" : "View"}
                                </button>
                                {canEditMaster && (
                                  <button
                                    onClick={() => handleOpenModal(item)}
                                    className="p-1.5 hover:bg-muted rounded-xl text-muted-foreground hover:text-foreground"
                                    title="Edit Course Details"
                                  >
                                    <Edit className="h-3.5 w-3.5" />
                                  </button>
                                )}
                                {canToggleMasterStatus && (
                                  <button
                                    onClick={() => handleToggleCourseStatus(item)}
                                    className="p-1.5 hover:bg-muted rounded-xl text-muted-foreground hover:text-foreground"
                                    title={item.status === "Active" ? "Deactivate Course" : "Activate Course"}
                                  >
                                    {item.status === "Active" ? (
                                      <CheckCircle className="h-3.5 w-3.5 text-emerald-600" />
                                    ) : (
                                      <XCircle className="h-3.5 w-3.5 text-rose-500" />
                                    )}
                                  </button>
                                )}
                                {canDeleteMaster && (
                                  <button
                                    onClick={() => handleDeleteItem(item.id)}
                                    className="p-1.5 hover:bg-rose-500/10 rounded-xl text-rose-600"
                                    title="Delete Course"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                {totalCoursePages > 1 && (
                  <div className="p-4 border-t border-border flex items-center justify-between gap-4 flex-wrap bg-muted/10 text-xs">
                    <p className="text-muted-foreground font-semibold">
                      Showing {(currentCoursePage - 1) * coursesPerPage + 1} to{" "}
                      {Math.min(currentCoursePage * coursesPerPage, filteredCourses.length)} of {filteredCourses.length} courses
                    </p>
                    <div className="flex items-center gap-1.5">
                      <button
                        disabled={currentCoursePage === 1}
                        onClick={() => setCoursePage((p) => Math.max(1, p - 1))}
                        className="px-3 py-1.5 rounded-xl border border-border bg-card text-foreground font-bold disabled:opacity-40 disabled:cursor-not-allowed hover:bg-muted flex items-center gap-1"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" /> Prev
                      </button>
                      {Array.from({ length: totalCoursePages }).map((_, i) => (
                        <button
                          key={i}
                          onClick={() => setCoursePage(i + 1)}
                          className={cn(
                            "w-8 h-8 rounded-xl font-bold transition-all text-xs",
                            currentCoursePage === i + 1
                              ? "bg-indigo-600 text-white shadow-sm"
                              : "border border-border bg-card text-muted-foreground hover:bg-muted"
                          )}
                        >
                          {i + 1}
                        </button>
                      ))}
                      <button
                        disabled={currentCoursePage === totalCoursePages}
                        onClick={() => setCoursePage((p) => Math.min(totalCoursePages, p + 1))}
                        className="px-3 py-1.5 rounded-xl border border-border bg-card text-foreground font-bold disabled:opacity-40 disabled:cursor-not-allowed hover:bg-muted flex items-center gap-1"
                      >
                        Next <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : null}

          {/* TAB 3: SPECIALIZATIONS */}
          {activeTab === "SPECIALIZATIONS" && (
            <div className="bg-card border border-border rounded-3xl p-6 shadow-sm space-y-6">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div>
                  <h3 className="text-base font-extrabold text-foreground">Course Specializations</h3>
                  <p className="text-xs text-muted-foreground">Manage sub-track specializations for courses</p>
                </div>
                {canCreateMaster && (
                  <button
                    onClick={() => handleOpenModal()}
                    className="px-4 py-2 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-md shadow-indigo-600/20"
                  >
                    <Plus className="h-4 w-4" /> Add Specialization
                  </button>
                )}
              </div>

              <div className="overflow-x-auto min-w-0">
                <table className="w-full text-left text-xs min-w-[750px]">
                  <thead>
                    <tr className="border-b border-border text-muted-foreground font-bold">
                      <th className="py-2.5 px-3">Specialization Name</th>
                      <th className="py-2.5 px-3">Code</th>
                      <th className="py-2.5 px-3">Parent Course</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filterBySearch(specializations).map((item) => (
                      <tr key={item.id} className="hover:bg-muted/40 font-semibold text-foreground">
                        <td className="py-3 px-3 font-bold">{item.name}</td>
                        <td className="py-3 px-3 font-mono text-[11px]">{item.code}</td>
                        <td className="py-3 px-3 text-blue-600 font-bold">{item.course}</td>
                        <td className="py-3 px-3">
                          <span className={cn("px-2 py-0.5 rounded-full font-bold text-[10px]", item.status === "Active" ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20" : "bg-rose-500/10 text-rose-600 border border-rose-500/20")}>
                            {item.status}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right space-x-2">
                          {canEditMaster && (
                            <button onClick={() => handleOpenModal(item)} className="p-1.5 hover:bg-muted rounded-xl text-blue-600">
                              <Edit className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {canDeleteMaster && (
                            <button onClick={() => handleDeleteItem(item.id)} className="p-1.5 hover:bg-muted rounded-xl text-rose-600">
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}



          {/* TAB 5: ACADEMIC YEARS */}
          {activeTab === "ACADEMIC_YEARS" && (
            <div className="bg-card border border-border rounded-3xl p-6 shadow-sm space-y-6">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div>
                  <h3 className="text-base font-extrabold text-foreground">Academic Years</h3>
                  <p className="text-xs text-muted-foreground">Manage academic session cycles and active current year</p>
                </div>
                {canCreateMaster && (
                  <button
                    onClick={() => handleOpenModal()}
                    className="px-4 py-2 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-md shadow-indigo-600/20"
                  >
                    <Plus className="h-4 w-4" /> Add Academic Year
                  </button>
                )}
              </div>

              <div className="overflow-x-auto min-w-0">
                <table className="w-full text-left text-xs min-w-[750px]">
                  <thead>
                    <tr className="border-b border-border text-muted-foreground font-bold">
                      <th className="py-2.5 px-3">Academic Year</th>
                      <th className="py-2.5 px-3">Course</th>
                      <th className="py-2.5 px-3">Start Date</th>
                      <th className="py-2.5 px-3">End Date</th>
                      <th className="py-2.5 px-3">Current Year</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filterBySearch(academicYears).map((item) => (
                      <tr key={item.id} className="hover:bg-muted/40 font-semibold text-foreground">
                        <td className="py-3 px-3 font-bold text-blue-600">{item.academicYear}</td>
                        <td className="py-3 px-3">
                          <span className="bg-blue-500/10 text-blue-600 dark:text-blue-400 px-2.5 py-0.5 rounded-full font-bold text-[10px] border border-blue-500/20">
                            {item.course || "All Courses"}
                          </span>
                        </td>
                        <td className="py-3 px-3">{item.startDate || "-"}</td>
                        <td className="py-3 px-3">{item.endDate || "-"}</td>
                        <td className="py-3 px-3">
                          {item.isCurrent ? (
                            <span className="bg-blue-500/10 text-blue-600 dark:text-blue-400 px-2 py-0.5 rounded font-extrabold text-[10px] border border-blue-500/20">
                              Current Active Year
                            </span>
                          ) : (
                            <span className="text-muted-foreground text-[11px]">-</span>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          <span className={cn("px-2 py-0.5 rounded-full font-bold text-[10px]", item.status === "ACTIVE" ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20" : "bg-slate-500/10 text-slate-600 border border-slate-500/20")}>
                            {item.status}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right space-x-2">
                          {canEditMaster && (
                            <button onClick={() => handleOpenModal(item)} className="p-1.5 hover:bg-muted rounded-xl text-blue-600">
                              <Edit className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {canDeleteMaster && (
                            <button onClick={() => handleDeleteItem(item.id)} className="p-1.5 hover:bg-muted rounded-xl text-rose-600">
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: ACADEMIC BATCHES */}
          {activeTab === "ACADEMIC_BATCHES" && (
            <div className="space-y-6">
              {/* Main Card */}
              <div className="bg-card border border-border rounded-3xl p-6 shadow-sm space-y-6">
                {/* Header & Controls */}
                <div className="flex items-center justify-between gap-4 flex-wrap pb-4 border-b border-border">
                  <div>
                    <h3 className="text-base font-extrabold text-foreground flex items-center gap-2">
                      <Users className="h-5 w-5 text-blue-600" />
                      Academic Batches Master
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Manage academic years cohorts (e.g. 2023 - 2026, 2024 - 2027) for student admissions & tracking
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <button
                      onClick={() => fetchMasterData()}
                      className="p-2 rounded-2xl border border-input bg-background hover:bg-muted text-muted-foreground hover:text-foreground transition-all cursor-pointer"
                      title="Refresh Batches"
                    >
                      <RotateCw className="h-4 w-4" />
                    </button>
                    {canCreateMaster && (
                      <button
                        onClick={() => handleOpenModal()}
                        className="px-4 py-2 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-2 transition-all shadow-md shadow-indigo-600/25 cursor-pointer"
                      >
                        <Plus className="h-4 w-4" /> Create Academic Batch
                      </button>
                    )}
                  </div>
                </div>

                {/* Filter Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-3 bg-muted/30 p-3.5 rounded-2xl border border-border/60">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground mr-1">
                      <Filter className="h-3.5 w-3.5" /> Filter by:
                    </div>

                    {/* Course Filter */}
                    <select
                      value={batchCourseFilter}
                      onChange={(e) => setBatchCourseFilter(e.target.value)}
                      className="px-2.5 py-1 rounded-xl bg-background border border-input text-xs font-semibold"
                    >
                      <option value="All">All Courses</option>
                      {courses.map((c) => (
                        <option key={c.id || c.name} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>

                    {/* Status Pill Filter */}
                    <div className="inline-flex rounded-xl bg-background border border-input p-0.5 text-xs font-semibold">
                      {(["All", "Active", "Inactive"] as const).map((st) => (
                        <button
                          key={st}
                          onClick={() => setBatchStatusFilter(st)}
                          className={cn(
                            "px-2.5 py-1 rounded-lg transition-all text-xs cursor-pointer",
                            batchStatusFilter === st
                              ? "bg-indigo-600 text-white font-bold shadow-sm"
                              : "text-muted-foreground hover:text-foreground"
                          )}
                        >
                          {st}
                        </button>
                      ))}
                    </div>

                    {(batchStatusFilter !== "All" || batchCourseFilter !== "All" || searchQuery) && (
                      <button
                        onClick={() => {
                          setBatchStatusFilter("All");
                          setBatchCourseFilter("All");
                          setSearchQuery("");
                        }}
                        className="text-[11px] font-bold text-rose-500 hover:text-rose-600 flex items-center gap-1 cursor-pointer ml-1"
                      >
                        <X className="h-3 w-3" /> Clear Filters
                      </button>
                    )}
                  </div>

                  <div className="text-[11px] font-semibold text-muted-foreground">
                    Showing <span className="font-bold text-foreground">{filteredBatches.length}</span> of {batches.length} batches
                  </div>
                </div>

                {/* Batches Table */}
                <div className="overflow-x-auto rounded-2xl border border-border min-w-0">
                  <table className="w-full text-left text-xs min-w-[750px]">
                    <thead>
                      <tr className="bg-muted/40 border-b border-border text-muted-foreground font-bold uppercase tracking-wider text-[11px]">
                        <th className="py-3 px-3.5">Academic Batch (Years)</th>
                        <th className="py-3 px-3">Batch Code</th>
                        <th className="py-3 px-3">Course / Program</th>
                        <th className="py-3 px-3">Status & Quick Toggle</th>
                        <th className="py-3 px-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredBatches.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-12 text-center space-y-3">
                            <div className="h-12 w-12 bg-blue-500/10 text-blue-600 rounded-2xl mx-auto flex items-center justify-center border border-blue-500/20">
                              <Users className="h-6 w-6" />
                            </div>
                            <div className="space-y-1">
                              <p className="font-bold text-foreground text-sm">No academic batches found</p>
                              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                                No batches match your current filter criteria. Create a new batch to start assigning leads and tracking admissions.
                              </p>
                            </div>
                            {canCreateMaster && (
                              <button
                                onClick={() => handleOpenModal()}
                                className="px-4 py-2 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs inline-flex items-center gap-1.5 shadow-md shadow-indigo-600/20 cursor-pointer"
                              >
                                <Plus className="h-3.5 w-3.5" /> Create Academic Batch
                              </button>
                            )}
                          </td>
                        </tr>
                      ) : (
                        filteredBatches.map((item) => {
                          const isActive = (item.status || "Active") === "Active";
                          return (
                            <tr key={item.id} className="hover:bg-muted/30 font-semibold text-foreground transition-colors">
                              <td className="py-3 px-3.5">
                                <div className="flex items-center gap-2.5">
                                  <span
                                    className={cn(
                                      "w-2.5 h-2.5 rounded-full shrink-0",
                                      isActive ? "bg-emerald-500 shadow-sm shadow-emerald-500/50" : "bg-slate-400"
                                    )}
                                  />
                                  <div className="font-extrabold text-foreground text-xs">{item.name}</div>
                                </div>
                              </td>
                              <td className="py-3 px-3">
                                <span className="px-2 py-0.5 rounded-md bg-muted font-mono text-[11px] font-bold border border-border/80">
                                  {item.code || `BATCH-${String(item.name || '').replace(/[^0-9]/g, '')}`}
                                </span>
                              </td>
                              <td className="py-3 px-3">
                                {item.course && item.course !== "All Courses" ? (
                                  <div className="font-semibold text-foreground text-xs flex items-center gap-1.5">
                                    <BookOpen className="h-3.5 w-3.5 text-blue-500 shrink-0" />
                                    <span>{item.course}</span>
                                  </div>
                                ) : (
                                  <span className="text-muted-foreground text-xs italic">All Courses</span>
                                )}
                              </td>
                              <td className="py-3 px-3">
                                <div className="flex items-center gap-2">
                                  <span
                                    className={cn(
                                      "px-2 py-0.5 rounded-full font-bold text-[10px]",
                                      isActive
                                        ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                                        : "bg-slate-500/10 text-slate-600 border border-slate-500/20"
                                    )}
                                  >
                                    {isActive ? "Active" : "Inactive"}
                                  </span>
                                  {canToggleMasterStatus && (
                                    <button
                                      onClick={() => handleToggleBatchStatus(item)}
                                      title={isActive ? "Deactivate Batch" : "Activate Batch"}
                                      className={cn(
                                        "relative inline-flex h-4.5 w-8 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none",
                                        isActive ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-700"
                                      )}
                                    >
                                      <span
                                        className={cn(
                                          "pointer-events-none inline-block h-3.5 w-3.5 rounded-full bg-white shadow transform ring-0 transition duration-200 ease-in-out",
                                          isActive ? "translate-x-3.5" : "translate-x-0"
                                        )}
                                      />
                                    </button>
                                  )}
                                </div>
                              </td>
                              <td className="py-3 px-3 text-right">
                                <div className="flex items-center justify-end gap-1">
                                  {canEditMaster && (
                                    <button
                                      onClick={() => handleOpenModal(item)}
                                      className="p-1.5 hover:bg-muted rounded-xl text-blue-600 dark:text-blue-400 transition-colors cursor-pointer"
                                      title="Edit Batch"
                                    >
                                      <Edit className="h-3.5 w-3.5" />
                                    </button>
                                  )}
                                  {canDeleteMaster && (
                                    <button
                                      onClick={() => handleDeleteItem(item.id)}
                                      className="p-1.5 hover:bg-muted rounded-xl text-rose-600 dark:text-rose-400 transition-colors cursor-pointer"
                                      title="Delete Batch"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: FEE STRUCTURES */}
          {activeTab === "FEE_STRUCTURES" && (
            <div className="bg-card border border-border rounded-3xl p-6 shadow-sm space-y-6">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div>
                  <h3 className="text-base font-extrabold text-foreground">Fee Structures Master</h3>
                  <p className="text-xs text-muted-foreground">Tuition, registration, exam fees & installment schedules</p>
                </div>
                {canCreateMaster && (
                  <button
                    onClick={() => handleOpenModal()}
                    className="px-4 py-2 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-md shadow-indigo-600/20"
                  >
                    <Plus className="h-4 w-4" /> Create Fee Structure
                  </button>
                )}
              </div>

              <div className="overflow-x-auto min-w-0">
                <table className="w-full text-left text-xs min-w-[750px]">
                  <thead>
                    <tr className="border-b border-border text-muted-foreground font-bold">
                      <th className="py-2.5 px-3">Course / Program</th>
                      <th className="py-2.5 px-3">Specialization</th>
                      <th className="py-2.5 px-3">Academic Year</th>
                      <th className="py-2.5 px-3">Total Fee</th>
                      <th className="py-2.5 px-3">Fee Breakdown</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filterBySearch(feeStructures).map((item) => (
                      <tr key={item.id} className="hover:bg-muted/40 font-semibold text-foreground">
                        <td className="py-3 px-3">
                          <p className="font-bold text-blue-600">{item.course}</p>
                          {item.programType && (
                            <p className="text-[10px] text-muted-foreground">{item.programType}</p>
                          )}
                        </td>
                        <td className="py-3 px-3 text-slate-600 dark:text-slate-300">
                          {item.specialization || "Core / All"}
                        </td>
                        <td className="py-3 px-3">{item.academicYear}</td>
                        <td className="py-3 px-3 font-black text-emerald-600 dark:text-emerald-400">
                          ₹{Number(item.totalFee).toLocaleString("en-IN")}
                        </td>
                        <td className="py-3 px-3">
                          <button
                            onClick={() => {
                              setSelectedFeeStructure(item);
                              setIsFeeDetailsOpen(true);
                            }}
                            className="px-2.5 py-1 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 font-bold text-[11px] border border-blue-500/20 hover:bg-blue-500/20 flex items-center gap-1"
                          >
                            <Eye className="h-3.5 w-3.5" /> View Details
                          </button>
                        </td>
                        <td className="py-3 px-3">
                          <span className={cn("px-2 py-0.5 rounded-full font-bold text-[10px]", item.status === "Active" ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20" : "bg-rose-500/10 text-rose-600 border border-rose-500/20")}>
                            {item.status}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right space-x-2">
                          {canEditMaster && (
                            <button onClick={() => handleOpenModal(item)} className="p-1.5 hover:bg-muted rounded-xl text-blue-600">
                              <Edit className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {canDeleteMaster && (
                            <button onClick={() => handleDeleteItem(item.id)} className="p-1.5 hover:bg-muted rounded-xl text-rose-600">
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 8: LEAD SOURCES */}
          {activeTab === "LEAD_SOURCES" && (
            <div className="bg-card border border-border rounded-3xl p-6 shadow-sm space-y-6">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div>
                  <h3 className="text-base font-extrabold text-foreground">Lead Sources Directory</h3>
                  <p className="text-xs text-muted-foreground">Inbound inquiry channels for Lead Management</p>
                </div>
                {canCreateMaster && (
                  <button
                    onClick={() => handleOpenModal()}
                    className="px-4 py-2 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-md shadow-indigo-600/20"
                  >
                    <Plus className="h-4 w-4" /> Add Lead Source
                  </button>
                )}
              </div>

              <div className="overflow-x-auto min-w-0">
                <table className="w-full text-left text-xs min-w-[750px]">
                  <thead>
                    <tr className="border-b border-border text-muted-foreground font-bold">
                      <th className="py-2.5 px-3">Source Name</th>
                      <th className="py-2.5 px-3">Source Type</th>
                      <th className="py-2.5 px-3">Description</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filterBySearch(leadSources).map((item) => (
                      <tr key={item.id} className="hover:bg-muted/40 font-semibold text-foreground">
                        <td className="py-3 px-3 font-bold">{item.name}</td>
                        <td className="py-3 px-3">
                          <span className="bg-purple-500/10 text-purple-600 dark:text-purple-400 px-2 py-0.5 rounded font-extrabold text-[10px] border border-purple-500/20">
                            {item.sourceType}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-muted-foreground">{item.description || "-"}</td>
                        <td className="py-3 px-3">
                          <span className={cn("px-2 py-0.5 rounded-full font-bold text-[10px]", item.status === "Active" ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20" : "bg-rose-500/10 text-rose-600 border border-rose-500/20")}>
                            {item.status}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right space-x-2">
                          {canEditMaster && (
                            <button onClick={() => handleOpenModal(item)} className="p-1.5 hover:bg-muted rounded-xl text-blue-600">
                              <Edit className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {canDeleteMaster && (
                            <button onClick={() => handleDeleteItem(item.id)} className="p-1.5 hover:bg-muted rounded-xl text-rose-600">
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 9: TEMPLATES */}
          {activeTab === "TEMPLATES" && (
            <div className="bg-card border border-border rounded-3xl p-6 shadow-sm space-y-6">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div>
                  <h3 className="text-base font-extrabold text-foreground">Communication Templates</h3>
                  <p className="text-xs text-muted-foreground">Automated message templates with dynamic variables</p>
                </div>
                {canCreateMaster && (
                  <button
                    onClick={() => handleOpenModal()}
                    className="px-4 py-2 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-md shadow-indigo-600/20"
                  >
                    <Plus className="h-4 w-4" /> Create Template
                  </button>
                )}
              </div>

              {/* Channel Filter Sub-tabs */}
              <div className="flex items-center gap-2 border-b border-border pb-3">
                {["All", "WhatsApp", "SMS", "Email"].map((ch) => (
                  <button
                    key={ch}
                    onClick={() => setTemplateChannel(ch as any)}
                    className={cn(
                      "px-3 py-1 rounded-xl text-xs font-bold transition-all",
                      templateChannel === ch
                        ? "bg-indigo-600 text-white shadow-sm"
                        : "bg-muted text-muted-foreground hover:bg-muted/80"
                    )}
                  >
                    {ch}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filterBySearch(
                  templates.filter((t) => templateChannel === "All" || t.channel === templateChannel)
                ).map((item) => (
                  <div key={item.id} className="bg-muted/30 border border-border p-4 rounded-2xl space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="font-extrabold text-sm text-foreground">{item.name}</h4>
                      <span className="bg-blue-500/10 text-blue-600 dark:text-blue-400 px-2 py-0.5 rounded font-extrabold text-[10px] border border-blue-500/20">
                        {item.channel}
                      </span>
                    </div>
                    {item.subject && <p className="text-xs font-bold text-foreground">Subject: {item.subject}</p>}
                    <pre className="text-xs font-mono bg-background p-3 rounded-xl border border-border whitespace-pre-wrap text-muted-foreground">
                      {item.content}
                    </pre>
                    {(canEditMaster || canDeleteMaster) && (
                      <div className="flex items-center justify-end gap-2 pt-2">
                        {canEditMaster && (
                          <button onClick={() => handleOpenModal(item)} className="px-3 py-1 bg-muted hover:bg-muted/80 text-foreground font-bold text-xs rounded-xl flex items-center gap-1 border border-border">
                            <Edit className="h-3 w-3" /> Edit
                          </button>
                        )}
                        {canDeleteMaster && (
                          <button onClick={() => handleDeleteItem(item.id)} className="px-3 py-1 bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 font-bold text-xs rounded-xl flex items-center gap-1 border border-rose-500/20">
                            <Trash2 className="h-3 w-3" /> Delete
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 10: HOLIDAYS */}
          {activeTab === "HOLIDAYS" && (
            <div className="bg-card border border-border rounded-3xl p-6 shadow-sm space-y-6">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div>
                  <h3 className="text-base font-extrabold text-foreground">Holidays Master Calendar</h3>
                  <p className="text-xs text-muted-foreground">National, festival and academic holidays for scheduling</p>
                </div>
                {canCreateMaster && (
                  <button
                    onClick={() => handleOpenModal()}
                    className="px-4 py-2 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-md shadow-indigo-600/20"
                  >
                    <Plus className="h-4 w-4" /> Add Holiday
                  </button>
                )}
              </div>

              <div className="overflow-x-auto min-w-0">
                <table className="w-full text-left text-xs min-w-[750px]">
                  <thead>
                    <tr className="border-b border-border text-muted-foreground font-bold">
                      <th className="py-2.5 px-3">Holiday Name</th>
                      <th className="py-2.5 px-3">Date</th>
                      <th className="py-2.5 px-3">Holiday Type</th>
                      <th className="py-2.5 px-3">Academic Year</th>
                      <th className="py-2.5 px-3">Branch</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filterBySearch(holidays).map((item) => (
                      <tr key={item.id} className="hover:bg-muted/40 font-semibold text-foreground">
                        <td className="py-3 px-3 font-bold">{item.name}</td>
                        <td className="py-3 px-3 font-mono">{item.date}</td>
                        <td className="py-3 px-3">
                          <span className="bg-rose-500/10 text-rose-600 dark:text-rose-400 px-2 py-0.5 rounded font-extrabold text-[10px] border border-rose-500/20">
                            {item.type}
                          </span>
                        </td>
                        <td className="py-3 px-3">{item.academicYear}</td>
                        <td className="py-3 px-3 text-muted-foreground">{item.branch || "All Branches"}</td>
                        <td className="py-3 px-3">
                          <span className={cn("px-2 py-0.5 rounded-full font-bold text-[10px]", item.status === "Active" ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20" : "bg-rose-500/10 text-rose-600 border border-rose-500/20")}>
                            {item.status}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right space-x-2">
                          {canEditMaster && (
                            <button onClick={() => handleOpenModal(item)} className="p-1.5 hover:bg-muted rounded-xl text-blue-600">
                              <Edit className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {canDeleteMaster && (
                            <button onClick={() => handleDeleteItem(item.id)} className="p-1.5 hover:bg-muted rounded-xl text-rose-600">
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* FEE STRUCTURE DETAILS MODAL */}
      {isFeeDetailsOpen && selectedFeeStructure && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-card border border-border w-full max-w-xl rounded-3xl p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="text-lg font-black text-foreground">
                  Fee Structure: {selectedFeeStructure.course}
                </h3>
                <div className="flex items-center gap-3 text-xs text-muted-foreground mt-0.5 flex-wrap">
                  {selectedFeeStructure.programType && (
                    <span>Program: <strong className="text-foreground">{selectedFeeStructure.programType}</strong></span>
                  )}
                  {selectedFeeStructure.specialization && (
                    <span>Specialization: <strong className="text-foreground">{selectedFeeStructure.specialization}</strong></span>
                  )}
                  <span>Academic Year: <strong className="text-foreground">{selectedFeeStructure.academicYear}</strong></span>
                </div>
              </div>
              <button onClick={() => setIsFeeDetailsOpen(false)} className="p-2 hover:bg-muted rounded-full">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="bg-blue-500/10 border border-blue-500/20 p-4 rounded-2xl flex items-center justify-between">
                <span className="font-extrabold text-blue-600 dark:text-blue-400">Total Program Fee</span>
                <span className="text-xl font-black text-blue-600 dark:text-blue-400">
                  ₹{Number(selectedFeeStructure.totalFee).toLocaleString("en-IN")}
                </span>
              </div>

              {/* Fee Items Breakdown */}
              <div className="space-y-2">
                <h4 className="font-bold text-foreground">Fee Items Breakdown</h4>
                <div className="bg-muted/40 rounded-2xl p-3 border border-border space-y-2">
                  {(selectedFeeStructure.feeItems || []).map((fi: any, idx: number) => (
                    <div key={idx} className="flex items-center justify-between font-semibold">
                      <span>{fi.name}</span>
                      <span className="font-bold">₹{Number(fi.amount).toLocaleString("en-IN")}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Installments Schedule */}
              <div className="space-y-2">
                <h4 className="font-bold text-foreground">Installment Schedule</h4>
                <div className="bg-muted/40 rounded-2xl p-3 border border-border space-y-2">
                  {(selectedFeeStructure.installments || []).map((inst: any, idx: number) => (
                    <div key={idx} className="flex items-center justify-between font-semibold">
                      <div>
                        <p className="font-bold text-foreground">{inst.name}</p>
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

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setIsFeeDetailsOpen(false)}
                className="px-5 py-2 rounded-2xl bg-indigo-600 text-white font-bold text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CREATE / EDIT MASTER ITEM MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-card border border-border w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-3xl p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-base font-extrabold text-foreground">
                {editingItem ? "Edit" : "Create"} {activeTab.toLowerCase().replace("_", " ")} Record
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-muted rounded-full">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitForm} className="space-y-4 text-xs">
              {/* PROGRAM TYPES FORM */}
              {activeTab === "PROGRAM_TYPES" && (
                <>
                  <div className="space-y-1.5">
                    <label className="font-bold text-xs flex items-center justify-between">
                      <span>Program Type Name *</span>
                      <span className="text-[10px] text-muted-foreground font-normal">e.g. Undergraduate (UG), Postgraduate (PG)</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.name || ""}
                      onChange={(e) => {
                        const val = e.target.value;
                        const autoCode = val.includes("(") && val.includes(")")
                          ? val.substring(val.indexOf("(") + 1, val.indexOf(")")).toUpperCase()
                          : val.slice(0, 3).toUpperCase();
                        setFormData({
                          ...formData,
                          name: val,
                          code: formData.code || autoCode,
                        });
                      }}
                      placeholder="e.g. Undergraduate (UG)"
                      className="w-full px-3.5 py-2.5 rounded-2xl border border-input bg-background font-bold text-sm"
                    />
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <span className="text-[10px] text-muted-foreground self-center mr-1">Quick Suggestions:</span>
                      {[
                        { name: "Undergraduate (UG)", code: "UG", level: "Bachelor Degree", desc: "Undergraduate bachelor degree programs (B.Com, BBA, BCA, B.Tech)" },
                        { name: "Postgraduate (PG)", code: "PG", level: "Master Degree", desc: "Postgraduate master degree programs (MBA, MCA, M.Com, M.Sc)" },
                        { name: "Diploma / Polytechnic", code: "DIP", level: "Diploma", desc: "Technical & professional diploma courses" },
                        { name: "Vocational & Certification Courses", code: "VOC", level: "Certification", desc: "Short-term practical skill & IT certifications" },
                        { name: "Doctorate (Ph.D)", code: "PHD", level: "Doctoral", desc: "Doctoral and research programs" },
                        { name: "Integrated Degree", code: "INT", level: "Integrated", desc: "Integrated dual degree programs (e.g. 5-Year Integrated BBA+MBA)" },
                      ].map((preset) => (
                        <button
                          key={preset.name}
                          type="button"
                          onClick={() => {
                            setFormData({
                              ...formData,
                              name: preset.name,
                              code: preset.code,
                              level: preset.level,
                              description: preset.desc,
                            });
                          }}
                          className="px-2.5 py-1 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 text-blue-600 dark:text-blue-400 text-[11px] font-bold border border-blue-500/20 transition-colors cursor-pointer"
                        >
                          + {preset.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="font-bold text-xs">Program Code *</label>
                      <input
                        type="text"
                        required
                        value={formData.code || ""}
                        onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                        placeholder="e.g. UG, PG, DIP"
                        className="w-full px-3.5 py-2 rounded-2xl border border-input bg-background font-bold font-mono text-xs uppercase"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="font-bold text-xs">Academic Level</label>
                      <select
                        value={formData.level || "Bachelor Degree"}
                        onChange={(e) => setFormData({ ...formData, level: e.target.value })}
                        className="w-full px-3.5 py-2 rounded-2xl border border-input bg-background font-semibold text-xs"
                      >
                        <option value="Bachelor Degree">Bachelor Degree (Undergraduate)</option>
                        <option value="Master Degree">Master Degree (Postgraduate)</option>
                        <option value="Diploma">Diploma / Polytechnic</option>
                        <option value="Certification">Vocational & Certification</option>
                        <option value="Doctoral">Doctorate / Ph.D</option>
                        <option value="Integrated">Integrated Degree</option>
                        <option value="Other">Other Classification</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-xs">Description / Scope (Optional)</label>
                    <textarea
                      rows={2}
                      value={formData.description || ""}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="e.g. 3-4 year degree courses open for secondary/12th grade graduates"
                      className="w-full px-3.5 py-2 rounded-2xl border border-input bg-background font-semibold text-xs resize-none"
                    />
                  </div>
                </>
              )}

              {/* COURSES FORM */}
              {activeTab === "COURSES" && (
                <>
                  <div className="bg-blue-500/10 border border-blue-500/20 p-3.5 rounded-2xl flex items-center justify-between">
                    <div>
                      <p className="font-extrabold text-blue-700 dark:text-blue-300">Guided Setup Wizard</p>
                      <p className="text-[11px] text-muted-foreground">Configure batches, specializations and fees step-by-step</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setIsModalOpen(false);
                        setWizardCourseToEdit(editingItem || formData);
                        setIsWizardOpen(true);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white font-bold text-xs flex items-center gap-1.5 hover:bg-indigo-700 transition-all shadow-sm"
                    >
                      <Sparkles className="h-3.5 w-3.5" /> Open Wizard
                    </button>
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold">Course Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.name || ""}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g. Bachelor of Computer Applications (BCA)"
                      className="w-full px-3.5 py-2 rounded-2xl border border-input bg-background font-semibold"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="font-bold">Program Type</label>
                      <select
                        value={formData.programType || formData.program || "Undergraduate (UG)"}
                        onChange={(e) => setFormData({ ...formData, programType: e.target.value, program: e.target.value })}
                        className="w-full px-3.5 py-2 rounded-2xl border border-input bg-background font-semibold"
                      >
                        {programTypes.map((pt) => (
                          <option key={pt.id || pt.name} value={pt.name}>
                            {pt.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="font-bold">Course Code *</label>
                      <input
                        type="text"
                        required
                        value={formData.code || ""}
                        onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                        placeholder="e.g. BCA-001"
                        className="w-full px-3.5 py-2 rounded-2xl border border-input bg-background font-semibold"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold">Duration</label>
                    <input
                      type="text"
                      value={formData.duration || ""}
                      onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                      placeholder="e.g. 3 Years"
                      className="w-full px-3.5 py-2 rounded-2xl border border-input bg-background font-semibold"
                    />
                  </div>
                </>
              )}

              {/* SPECIALIZATIONS FORM */}
              {activeTab === "SPECIALIZATIONS" && (
                <>
                  <div className="space-y-1">
                    <label className="font-bold">Specialization Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.name || ""}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g. Data Science"
                      className="w-full px-3.5 py-2 rounded-2xl border border-input bg-background font-semibold"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="font-bold">Code</label>
                      <input
                        type="text"
                        value={formData.code || ""}
                        onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                        placeholder="e.g. BCA-DS"
                        className="w-full px-3.5 py-2 rounded-2xl border border-input bg-background font-semibold"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-bold">Parent Course *</label>
                      <select
                        required
                        value={formData.course || ""}
                        onChange={(e) => setFormData({ ...formData, course: e.target.value })}
                        className="w-full px-3.5 py-2 rounded-2xl border border-input bg-background font-semibold"
                      >
                        <option value="">-- Select Parent Course --</option>
                        {courses.map((c) => (
                          <option key={c.id} value={c.name}>
                            {c.name} ({c.code})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </>
              )}



              {/* ACADEMIC YEARS FORM */}
              {activeTab === "ACADEMIC_YEARS" && (
                <>
                  <div className="space-y-1">
                    <label className="font-bold">Select Course *</label>
                    <select
                      value={formData.course || "All Courses"}
                      onChange={(e) => setFormData({ ...formData, course: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-2xl border border-input bg-background font-semibold"
                    >
                      <option value="All Courses">All Courses (Institution Wide)</option>
                      {courses.map((c) => (
                        <option key={c.id} value={c.name}>
                          {c.name} ({c.code})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold">Academic Year *</label>
                    <input
                      type="text"
                      required
                      value={formData.academicYear || ""}
                      onChange={(e) => setFormData({ ...formData, academicYear: e.target.value })}
                      placeholder="e.g. 2026-27"
                      className="w-full px-3.5 py-2 rounded-2xl border border-input bg-background font-semibold"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="font-bold">Start Date</label>
                      <input
                        type="date"
                        value={formData.startDate || ""}
                        onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                        className="w-full px-3.5 py-2 rounded-2xl border border-input bg-background font-semibold"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-bold">End Date</label>
                      <input
                        type="date"
                        value={formData.endDate || ""}
                        onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                        className="w-full px-3.5 py-2 rounded-2xl border border-input bg-background font-semibold"
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="checkbox"
                      id="isCurrentYear"
                      checked={!!formData.isCurrent}
                      onChange={(e) => setFormData({ ...formData, isCurrent: e.target.checked })}
                      className="rounded border-input text-blue-600 focus:ring-indigo-500 h-4 w-4"
                    />
                    <label htmlFor="isCurrentYear" className="font-bold text-xs cursor-pointer select-none">
                      Set as Current Active Academic Year
                    </label>
                  </div>
                </>
              )}

              {/* ACADEMIC BATCHES FORM */}
              {activeTab === "ACADEMIC_BATCHES" && (
                <>
                  <div className="space-y-1.5">
                    <label className="font-bold text-xs flex items-center justify-between">
                      <span>Academic Batch (Years) *</span>
                      <span className="text-[10px] text-muted-foreground font-normal">e.g. 2023 - 2026, 2024 - 2027</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.name || ""}
                      onChange={(e) => {
                        const val = e.target.value;
                        const cleanCode = `BATCH-${val.replace(/[^0-9]/g, '')}`;
                        setFormData({
                          ...formData,
                          name: val,
                          code: formData.code && !formData.code.startsWith("BATCH-") ? formData.code : cleanCode,
                        });
                      }}
                      placeholder="e.g. 2024 - 2027"
                      className="w-full px-3.5 py-2.5 rounded-2xl border border-input bg-background font-bold text-sm"
                    />
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <span className="text-[10px] text-muted-foreground self-center mr-1">Quick Suggestions:</span>
                      {["2023 - 2026", "2024 - 2027", "2025 - 2028", "2026 - 2029", "2027 - 2030", "2022 - 2025"].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => {
                            const cleanCode = `BATCH-${preset.replace(/[^0-9]/g, '')}`;
                            setFormData({
                              ...formData,
                              name: preset,
                              code: cleanCode,
                            });
                          }}
                          className="px-2.5 py-1 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 text-blue-600 dark:text-blue-400 text-[11px] font-bold border border-blue-500/20 transition-colors cursor-pointer"
                        >
                          + {preset}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-xs flex items-center justify-between">
                      <span>Associated Course</span>
                      <span className="text-[10px] text-muted-foreground font-normal">Link batch to specific course</span>
                    </label>
                    <select
                      value={formData.course || "All Courses"}
                      onChange={(e) => setFormData({ ...formData, course: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-2xl border border-input bg-background font-semibold text-xs"
                    >
                      <option value="All Courses">All Courses (Campus Wide)</option>
                      {courses.map((c) => (
                        <option key={c.id || c.name} value={c.name}>
                          {c.name} {c.code ? `(${c.code})` : ""}
                        </option>
                      ))}
                    </select>
                    <p className="text-[10px] text-muted-foreground">Batches will automatically appear in telecaller wizard when this course is selected</p>
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-xs">Batch Code (Optional)</label>
                    <input
                      type="text"
                      value={formData.code || ""}
                      onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                      placeholder="e.g. BATCH-2024-27"
                      className="w-full px-3.5 py-2 rounded-2xl border border-input bg-background font-semibold font-mono text-xs"
                    />
                    <p className="text-[10px] text-muted-foreground">Auto-generated identifier for internal tracking and integrations</p>
                  </div>
                </>
              )}

              {/* FEE STRUCTURES FORM */}
              {activeTab === "FEE_STRUCTURES" && (
                <>
                  <div className="p-3.5 bg-blue-50/60 dark:bg-blue-950/20 border border-blue-200/60 dark:border-blue-900/40 rounded-2xl space-y-3">
                    <div className="flex items-center gap-2">
                      <span className="h-5 w-5 rounded-full bg-indigo-600 text-white flex items-center justify-center text-[10px] font-black">1</span>
                      <h4 className="font-extrabold text-xs text-foreground">Select Academic Context</h4>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {/* 1. Program Type */}
                      <div className="space-y-1">
                        <label className="font-bold text-xs text-slate-700 dark:text-slate-300">Program Type *</label>
                        <select
                          required
                          value={formData.programType || ""}
                          onChange={(e) => {
                            const pt = e.target.value;
                            setFormData({
                              ...formData,
                              programType: pt,
                              course: "",
                              specialization: "",
                            });
                          }}
                          className="w-full px-3.5 py-2 rounded-2xl border border-input bg-background font-semibold text-xs"
                        >
                          <option value="">-- Select Program Type --</option>
                          {programTypes.map((pt) => (
                            <option key={pt.id || pt.name} value={pt.name}>
                              {pt.name} {pt.code ? `(${pt.code})` : ""}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* 2. Course */}
                      <div className="space-y-1">
                        <label className="font-bold text-xs text-slate-700 dark:text-slate-300">Select Course *</label>
                        <select
                          required
                          value={formData.course || ""}
                          onChange={(e) => {
                            const selectedCourse = e.target.value;
                            const matched = courses.find((c) => c.name === selectedCourse || c.code === selectedCourse);
                            const autoPt = matched?.programType || matched?.program || (matched as any)?.type || formData.programType;
                            setFormData({
                              ...formData,
                              course: selectedCourse,
                              programType: autoPt || formData.programType,
                              specialization: "",
                            });
                          }}
                          className="w-full px-3.5 py-2 rounded-2xl border border-input bg-background font-semibold text-xs"
                        >
                          <option value="">-- Select Course --</option>
                          {filteredCoursesForFee.map((c) => (
                            <option key={c.id || c.name} value={c.name}>
                              {c.name} {c.code ? `(${c.code})` : ""}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* 3. Specialization - Only show if selected course has specializations */}
                      {filteredSpecsForFee.length > 0 && (
                        <div className="space-y-1">
                          <label className="font-bold text-xs text-slate-700 dark:text-slate-300">Specialization</label>
                          <select
                            value={formData.specialization || ""}
                            onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
                            className="w-full px-3.5 py-2 rounded-2xl border border-input bg-background font-semibold text-xs"
                          >
                            <option value="">-- Core / All Specializations --</option>
                            {filteredSpecsForFee.map((s) => (
                              <option key={s.id || s.name} value={s.name}>
                                {s.name} {s.code ? `(${s.code})` : ""}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      {/* 4. Academic Year */}
                      <div className={`space-y-1 ${filteredSpecsForFee.length === 0 ? "md:col-span-2" : ""}`}>
                        <label className="font-bold text-xs text-slate-700 dark:text-slate-300">Academic Year *</label>
                        <select
                          required
                          value={formData.academicYear || ""}
                          onChange={(e) => setFormData({ ...formData, academicYear: e.target.value })}
                          className="w-full px-3.5 py-2 rounded-2xl border border-input bg-background font-semibold text-xs"
                        >
                          <option value="">-- Select Academic Year --</option>
                          {academicYears.length > 0 ? (
                            academicYears.map((ay) => (
                              <option key={ay.id || ay.academicYear} value={ay.academicYear}>
                                {ay.academicYear} {ay.course ? `(${ay.course})` : ""}
                              </option>
                            ))
                          ) : (
                            <option value="" disabled>No Academic Years configured in Masters</option>
                          )}
                        </select>
                        {academicYears.length === 0 && (
                          <p className="text-[10px] text-amber-600 font-medium">
                            No academic years found. Please create one in Masters &rarr; Academic Years first.
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="p-3.5 bg-muted/20 border border-border rounded-2xl space-y-3">
                    <div className="flex items-center gap-2">
                      <span className="h-5 w-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-black">2</span>
                      <h4 className="font-extrabold text-xs text-foreground">Configure Program Fee & Installments</h4>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="font-bold text-xs text-slate-700 dark:text-slate-300">Total Program Fee (₹) *</label>
                        <button
                          type="button"
                          onClick={calculateTotalFeeFromItems}
                          className="text-[10px] text-blue-600 font-bold hover:underline cursor-pointer"
                        >
                          Auto-sum from Fee Components
                        </button>
                      </div>
                      <input
                        type="number"
                        required
                        min={0}
                        value={formData.totalFee ?? 0}
                        onChange={(e) => setFormData({ ...formData, totalFee: Number(e.target.value) })}
                        placeholder="0"
                        className="w-full px-3.5 py-2 rounded-2xl border border-input bg-background font-black text-sm text-emerald-600 dark:text-emerald-400"
                      />
                    </div>

                    {/* Fee Items Breakdown */}
                    <div className="space-y-2 pt-2 border-t border-border">
                      <div className="flex items-center justify-between">
                        <div>
                          <label className="font-extrabold text-foreground text-xs">Fee Components Breakdown</label>
                          <p className="text-[10px] text-muted-foreground">Add individual components like Tuition, Admission, Lab, Examination</p>
                        </div>
                        <button
                          type="button"
                          onClick={handleAddFeeItem}
                          className="px-2.5 py-1 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 font-bold text-[11px] hover:bg-blue-500/20 flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="h-3 w-3" /> Add Component
                        </button>
                      </div>

                      {(formData.feeItems || []).length === 0 ? (
                        <div className="p-3 rounded-xl border border-dashed border-border bg-background text-center text-muted-foreground text-xs">
                          No fee components added yet. Click &quot;Add Component&quot; to define itemized fees.
                        </div>
                      ) : (
                        <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                          {(formData.feeItems || []).map((fi: any, idx: number) => (
                            <div key={fi.id || idx} className="flex items-center gap-2 bg-background p-2 rounded-xl border border-border">
                              <input
                                type="text"
                                placeholder="Component name (e.g. Tuition Fee)"
                                value={fi.name || ""}
                                onChange={(e) => {
                                  const updated = [...(formData.feeItems || [])];
                                  updated[idx] = { ...updated[idx], name: e.target.value };
                                  setFormData({ ...formData, feeItems: updated });
                                }}
                                className="flex-1 px-2.5 py-1.5 rounded-lg border border-input bg-background text-xs font-semibold"
                              />
                              <div className="relative w-36">
                                <span className="absolute left-2.5 top-1.5 text-xs text-muted-foreground font-bold">₹</span>
                                <input
                                  type="number"
                                  min={0}
                                  placeholder="0"
                                  value={fi.amount ?? 0}
                                  onChange={(e) => {
                                    const val = Number(e.target.value) || 0;
                                    const updated = [...(formData.feeItems || [])];
                                    updated[idx] = { ...updated[idx], amount: val };
                                    const autoSum = updated.reduce((acc, item) => acc + (Number(item.amount) || 0), 0);
                                    setFormData({ ...formData, feeItems: updated, totalFee: autoSum });
                                  }}
                                  className="w-full pl-6 pr-2 py-1.5 rounded-lg border border-input bg-background text-xs font-bold"
                                />
                              </div>
                              <button
                                type="button"
                                onClick={() => handleRemoveFeeItem(idx)}
                                className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded-lg cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Installment Schedule */}
                    <div className="space-y-2 pt-2 border-t border-border">
                      <div className="flex items-center justify-between">
                        <div>
                          <label className="font-extrabold text-foreground text-xs">Installment Schedule</label>
                          <p className="text-[10px] text-muted-foreground">Define payment milestone due dates and amounts</p>
                        </div>
                        <button
                          type="button"
                          onClick={handleAddInstallment}
                          className="px-2.5 py-1 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 font-bold text-[11px] hover:bg-blue-500/20 flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="h-3 w-3" /> Add Installment
                        </button>
                      </div>

                      {/* Quick Presets */}
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] text-muted-foreground font-bold">Split Presets:</span>
                        <button
                          type="button"
                          onClick={() => handleApplyInstallmentPreset("1")}
                          className="px-2 py-0.5 rounded-lg bg-muted text-[10px] font-bold hover:bg-muted/80 cursor-pointer"
                        >
                          100% Full
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApplyInstallmentPreset("2")}
                          className="px-2 py-0.5 rounded-lg bg-muted text-[10px] font-bold hover:bg-muted/80 cursor-pointer"
                        >
                          2 Parts (50/50)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApplyInstallmentPreset("3")}
                          className="px-2 py-0.5 rounded-lg bg-muted text-[10px] font-bold hover:bg-muted/80 cursor-pointer"
                        >
                          3 Parts (40/30/30)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApplyInstallmentPreset("4")}
                          className="px-2 py-0.5 rounded-lg bg-muted text-[10px] font-bold hover:bg-muted/80 cursor-pointer"
                        >
                          4 Quarters (25% each)
                        </button>
                      </div>

                      {(formData.installments || []).length === 0 ? (
                        <div className="p-3 rounded-xl border border-dashed border-border bg-background text-center text-muted-foreground text-xs">
                          No installments added yet. Click &quot;Add Installment&quot; or choose a split preset above.
                        </div>
                      ) : (
                        <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                          {(formData.installments || []).map((inst: any, idx: number) => (
                            <div key={inst.id || idx} className="grid grid-cols-12 gap-2 bg-background p-2 rounded-xl border border-border items-center">
                              <input
                                type="text"
                                placeholder="Installment Name"
                                value={inst.name || ""}
                                onChange={(e) => {
                                  const updated = [...(formData.installments || [])];
                                  updated[idx] = { ...updated[idx], name: e.target.value };
                                  setFormData({ ...formData, installments: updated });
                                }}
                                className="col-span-5 px-2.5 py-1.5 rounded-lg border border-input bg-background text-xs font-semibold"
                              />
                              <input
                                type="date"
                                value={inst.dueDate || ""}
                                onChange={(e) => {
                                  const updated = [...(formData.installments || [])];
                                  updated[idx] = { ...updated[idx], dueDate: e.target.value };
                                  setFormData({ ...formData, installments: updated });
                                }}
                                className="col-span-3 px-2 py-1.5 rounded-lg border border-input bg-background text-[11px] font-medium"
                              />
                              <div className="relative col-span-3">
                                <span className="absolute left-2.5 top-1.5 text-xs text-muted-foreground font-bold">₹</span>
                                <input
                                  type="number"
                                  min={0}
                                  placeholder="0"
                                  value={inst.amount ?? 0}
                                  onChange={(e) => {
                                    const updated = [...(formData.installments || [])];
                                    updated[idx] = { ...updated[idx], amount: Number(e.target.value) || 0 };
                                    setFormData({ ...formData, installments: updated });
                                  }}
                                  className="w-full pl-6 pr-2 py-1.5 rounded-lg border border-input bg-background text-xs font-bold text-emerald-600 dark:text-emerald-400"
                                />
                              </div>
                              <div className="col-span-1 flex justify-center">
                                <button
                                  type="button"
                                  onClick={() => handleRemoveInstallment(idx)}
                                  className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded-lg cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Live installment allocation balance indicator */}
                      {(formData.installments || []).length > 0 && (() => {
                        const instSum = (formData.installments || []).reduce((acc: number, item: any) => acc + (Number(item.amount) || 0), 0);
                        const diff = (Number(formData.totalFee) || 0) - instSum;
                        return (
                          <div className={cn("text-[11px] font-bold p-2 rounded-xl flex items-center justify-between", diff === 0 ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20" : "bg-amber-500/10 text-amber-600 border border-amber-500/20")}>
                            <span>Installments Sum: ₹{instSum.toLocaleString("en-IN")}</span>
                            <span>{diff === 0 ? "✓ Perfectly Allocated" : diff > 0 ? `Remaining: ₹${diff.toLocaleString("en-IN")}` : `Exceeds by: ₹${Math.abs(diff).toLocaleString("en-IN")}`}</span>
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                </>
              )}

              {/* TEMPLATES FORM WITH VARIABLE PILL BAR */}
              {activeTab === "TEMPLATES" && (
                <>
                  <div className="space-y-1">
                    <label className="font-bold">Template Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.name || ""}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g. Admission Confirmation"
                      className="w-full px-3.5 py-2 rounded-2xl border border-input bg-background font-semibold"
                    />
                  </div>

                  {/* Variable insertion buttons */}
                  <div className="space-y-1">
                    <label className="font-bold text-[11px] text-muted-foreground">Click variable to insert into content:</label>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        "student_name",
                        "course_name",
                        "admission_number",
                        "receipt_number",
                        "amount",
                        "due_date",
                        "branch_name",
                        "counselor_name",
                      ].map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => insertVariable(v)}
                          className="px-2 py-0.5 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 font-mono text-[10px] font-bold border border-blue-500/20 hover:bg-blue-500/20"
                        >
                          {`{{${v}}}`}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold">Template Content *</label>
                    <textarea
                      rows={5}
                      required
                      value={formData.content || ""}
                      onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-2xl border border-input bg-background font-mono text-xs"
                    />
                  </div>
                </>
              )}

              {activeTab === "LEAD_SOURCES" && (
                <>
                  <div className="space-y-1">
                    <label className="font-bold">Source Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.name || ""}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g. Instagram Ads, Website Inquiry, Education Fair"
                      className="w-full px-3 py-2 rounded-2xl border border-input bg-background"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold">Source Type</label>
                    <select
                      value={formData.sourceType || "Digital Marketing"}
                      onChange={(e) => setFormData({ ...formData, sourceType: e.target.value })}
                      className="w-full px-3 py-2 rounded-2xl border border-input bg-background font-bold"
                    >
                      <option value="Digital Marketing">Digital Marketing</option>
                      <option value="Direct">Direct</option>
                      <option value="Referral">Referral</option>
                      <option value="Offline">Offline</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold">Description</label>
                    <textarea
                      rows={2}
                      value={formData.description || ""}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="Describe where leads from this source originate..."
                      className="w-full px-3 py-2 rounded-2xl border border-input bg-background resize-none"
                    />
                  </div>
                </>
              )}

              {/* COMMON STATUS & BRANCH */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="space-y-1">
                  <label className="font-bold">Status</label>
                  <select
                    value={formData.status || "Active"}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-3 py-2 rounded-2xl border border-input bg-background font-bold"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-bold">Branch</label>
                  {isSuperAdmin ? (
                    <select
                      value={formData.branch || selectedBranch}
                      onChange={(e) => setFormData({ ...formData, branch: e.target.value })}
                      className="w-full px-3 py-2 rounded-2xl border border-input bg-background font-bold"
                    >
                      <option value="All Branches">All Branches</option>
                      {branches.map((b) => (
                        <option key={b.id} value={b.name}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      readOnly
                      value={userBranchName || "All Branches"}
                      className="w-full px-3 py-2 rounded-2xl border border-input bg-muted text-muted-foreground font-bold cursor-not-allowed"
                    />
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-border">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-2xl bg-muted text-foreground font-bold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1.5"
                >
                  {saving ? "Saving..." : "Save Record"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Course Setup Wizard Modal */}
      <CourseSetupWizard
        isOpen={isWizardOpen}
        onClose={() => {
          setIsWizardOpen(false);
          setWizardCourseToEdit(null);
        }}
        initialCourse={wizardCourseToEdit}
        programTypes={programTypes}
        existingSpecializations={specializations}
        existingAcademicYears={academicYears}
        existingFeeStructures={feeStructures}
        selectedBranch={selectedBranch}
        onSuccess={() => {
          fetchMasterData();
        }}
      />
    </div>
  );
}
