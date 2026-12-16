import { apiFetch } from "@/lib/api-client";

export interface AcademicMasterItem {
  id: string;
  name: string;
  code: string;
  type?: string;
  fee?: number;
  duration?: string;
  status?: string;
}

export interface ProgramTypeMaster {
  id: string;
  name: string;
  code?: string;
  level?: string;
  description?: string;
  status?: string;
  branch?: string;
}

export interface CourseMaster {
  id: string;
  name: string;
  courseName?: string;
  code?: string;
  courseCode?: string;
  duration?: string;
  programType?: string;
  program?: string;
  fee?: number;
  status?: string;
  branch?: string;
}

export interface SpecializationMaster {
  id: string;
  name: string;
  code?: string;
  course?: string;
  courseId?: string;
  courseName?: string;
  description?: string;
  status?: string;
  branch?: string;
}

export interface AcademicYearMaster {
  id: string;
  academicYear?: string;
  year?: string;
  course?: string;
  startDate?: string;
  endDate?: string;
  status?: string;
  isCurrent?: boolean;
  branch?: string;
}

export interface AcademicBatchMaster {
  id: string;
  name?: string;
  batchName?: string;
  code?: string;
  batchCode?: string;
  course?: string;
  specialization?: string;
  academicYear?: string;
  startDate?: string;
  endDate?: string;
  capacity?: number;
  status?: "Active" | "Inactive" | string;
  branch?: string;
}

export interface FeeStructureMaster {
  id: string;
  course: string;
  academicYear?: string;
  totalFee: number;
  status?: "Active" | "Inactive" | string;
  branch?: string;
  feeItems?: Array<{ id: string; name: string; amount: number }>;
  installments?: Array<{ id: string; name: string; amount: number; dueDate?: string }>;
}

export interface LeadSourceMaster {
  id: string;
  name: string;
  description?: string;
  sourceType?: string;
  status?: "Active" | "Inactive" | string;
  branch?: string;
}

// Strictly no mock batches - only batches configured in Masters
export const DEFAULT_ACADEMIC_BATCHES: string[] = [];

export function isCourseMatching(batchCourse?: string, selectedCourse?: string): boolean {
  if (!batchCourse || !batchCourse.trim()) return true; // Available for all courses
  const b = batchCourse.trim().toLowerCase();
  if (b === "all" || b === "all courses" || b === "all courses (campus wide)") return true;
  if (!selectedCourse || !selectedCourse.trim()) return true;
  const s = selectedCourse.trim().toLowerCase();

  if (b === s) return true;
  if (b.includes(s) || s.includes(b)) return true;

  const extractParen = (str: string) => {
    const match = str.match(/\(([^)]+)\)/);
    return match ? match[1].toLowerCase().trim() : "";
  };

  const bParen = extractParen(b);
  const sParen = extractParen(s);

  if (bParen && (bParen === s || s.includes(bParen))) return true;
  if (sParen && (sParen === b || b.includes(sParen))) return true;
  if (bParen && sParen && bParen === sParen) return true;

  return false;
}

// --- LOCAL STORAGE READERS FOR ONLY MASTER DATA ---

export function getStoredProgramTypes(): ProgramTypeMaster[] {
  if (typeof window !== "undefined") {
    try {
      const saved = localStorage.getItem("system_program_types_list");
      if (saved) {
        const list = JSON.parse(saved);
        if (Array.isArray(list) && list.length > 0) return list;
      }
    } catch (e) {
      console.warn("Failed reading system_program_types_list:", e);
    }
  }
  return [];
}

export function getStoredCourses(): CourseMaster[] {
  if (typeof window !== "undefined") {
    try {
      const saved = localStorage.getItem("system_courses_list") || localStorage.getItem("academic_masters_list");
      if (saved) {
        const list = JSON.parse(saved);
        if (Array.isArray(list) && list.length > 0) return list;
      }
    } catch (e) {
      console.warn("Failed reading system_courses_list:", e);
    }
  }
  return [];
}

export function getStoredSpecializations(courseName?: string): SpecializationMaster[] {
  if (typeof window !== "undefined") {
    try {
      const saved = localStorage.getItem("system_specializations_list");
      if (saved) {
        const list: SpecializationMaster[] = JSON.parse(saved);
        if (Array.isArray(list) && list.length > 0) {
          if (!courseName) return list;
          return list.filter((s) => isCourseMatching(s.course, courseName));
        }
      }
    } catch (e) {
      console.warn("Failed reading system_specializations_list:", e);
    }
  }
  return [];
}

export function getStoredAcademicYears(): AcademicYearMaster[] {
  if (typeof window !== "undefined") {
    try {
      const saved = localStorage.getItem("system_academic_years_list");
      if (saved) {
        const list = JSON.parse(saved);
        if (Array.isArray(list) && list.length > 0) return list;
      }
    } catch (e) {
      console.warn("Failed reading system_academic_years_list:", e);
    }
  }
  return [];
}

export function getStoredAcademicBatchObjects(courseName?: string): AcademicBatchMaster[] {
  if (typeof window !== "undefined") {
    try {
      const saved = localStorage.getItem("system_batches_list");
      if (saved) {
        const list: AcademicBatchMaster[] = JSON.parse(saved);
        if (Array.isArray(list) && list.length > 0) {
          if (!courseName) return list;
          return list.filter((b) => isCourseMatching(b.course, courseName));
        }
      }
    } catch (e) {
      console.warn("Failed reading system_batches_list:", e);
    }
  }
  return [];
}

export function getStoredAcademicBatches(courseName?: string): string[] {
  const list = getStoredAcademicBatchObjects(courseName);
  if (list && list.length > 0) {
    const active = list.filter((b) => (b.status || "Active").toLowerCase() === "active");
    const names = active.map((b) => b.batchName || b.name || b.code).filter(Boolean) as string[];
    return Array.from(new Set(names));
  }
  return [];
}

export function getStoredFeeStructures(courseName?: string): FeeStructureMaster[] {
  if (typeof window !== "undefined") {
    try {
      const saved = localStorage.getItem("system_fee_structures_list");
      if (saved) {
        const list: FeeStructureMaster[] = JSON.parse(saved);
        if (Array.isArray(list) && list.length > 0) {
          if (!courseName) return list;
          return list.filter((f) => isCourseMatching(f.course, courseName));
        }
      }
    } catch (e) {
      console.warn("Failed reading system_fee_structures_list:", e);
    }
  }
  return [];
}

export function getStoredLeadSources(): LeadSourceMaster[] {
  if (typeof window !== "undefined") {
    try {
      const saved = localStorage.getItem("system_lead_sources_list");
      if (saved) {
        const list = JSON.parse(saved);
        if (Array.isArray(list) && list.length > 0) return list;
      }
    } catch (e) {
      console.warn("Failed reading system_lead_sources_list:", e);
    }
  }
  return [];
}

export function getCourseFeeFromMasters(courseName?: string): number {
  if (!courseName) return 0;
  const target = courseName.trim().toLowerCase();

  // 1. Look in Fee Structures Master
  const feeStructures = getStoredFeeStructures();
  const matchedFee = feeStructures.find((f) => isCourseMatching(f.course, target));
  if (matchedFee && typeof matchedFee.totalFee === "number" && matchedFee.totalFee > 0) {
    return matchedFee.totalFee;
  }

  // 2. Look in Courses Master
  const courses = getStoredCourses();
  const matchedCourse = courses.find((c) => isCourseMatching(c.name, target) || isCourseMatching(c.code, target));
  if (matchedCourse && typeof matchedCourse.fee === "number" && matchedCourse.fee > 0) {
    return matchedCourse.fee;
  }

  return 0;
}

// --- CONSOLIDATED MASTERS API FETCHER ---

export interface AllMastersData {
  programTypes: ProgramTypeMaster[];
  courses: CourseMaster[];
  specializations: SpecializationMaster[];
  academicYears: AcademicYearMaster[];
  batches: AcademicBatchMaster[];
  feeStructures: FeeStructureMaster[];
  leadSources: LeadSourceMaster[];
}

export async function fetchAllAcademicMasters(branch?: string): Promise<AllMastersData> {
  const branchQuery = branch && branch !== "All Branches" ? `?branch=${encodeURIComponent(branch)}` : "";
  try {
    const res = await apiFetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/masters/academic${branchQuery}`).catch(() => null);
    if (res && res.ok) {
      const json = await res.json().catch(() => null);
      if (json?.data) {
        const d = json.data;
        const pt = Array.isArray(d.programTypes) ? d.programTypes : [];
        const crs = Array.isArray(d.courses) ? d.courses : (Array.isArray(d.all) ? d.all : []);
        const spc = Array.isArray(d.specializations) ? d.specializations : [];
        const ay = Array.isArray(d.academicYears) ? d.academicYears : [];
        const bth = Array.isArray(d.batches) ? d.batches : [];
        const fee = Array.isArray(d.feeStructures) ? d.feeStructures : [];
        const ls = Array.isArray(d.leadSources) ? d.leadSources : [];

        if (typeof window !== "undefined") {
          if (pt.length > 0) localStorage.setItem("system_program_types_list", JSON.stringify(pt));
          if (crs.length > 0) {
            localStorage.setItem("system_courses_list", JSON.stringify(crs));
            localStorage.setItem("academic_masters_list", JSON.stringify(crs));
          }
          if (spc.length > 0) localStorage.setItem("system_specializations_list", JSON.stringify(spc));
          if (ay.length > 0) localStorage.setItem("system_academic_years_list", JSON.stringify(ay));
          if (bth.length > 0) localStorage.setItem("system_batches_list", JSON.stringify(bth));
          if (fee.length > 0) localStorage.setItem("system_fee_structures_list", JSON.stringify(fee));
          if (ls.length > 0) localStorage.setItem("system_lead_sources_list", JSON.stringify(ls));

          window.dispatchEvent(new CustomEvent("crm_masters_updated", { detail: { pt, crs, spc, ay, bth, fee, ls } }));
        }

        return {
          programTypes: pt.length > 0 ? pt : getStoredProgramTypes(),
          courses: crs.length > 0 ? crs : getStoredCourses(),
          specializations: spc.length > 0 ? spc : getStoredSpecializations(),
          academicYears: ay.length > 0 ? ay : getStoredAcademicYears(),
          batches: bth.length > 0 ? bth : getStoredAcademicBatchObjects(),
          feeStructures: fee.length > 0 ? fee : getStoredFeeStructures(),
          leadSources: ls.length > 0 ? ls : getStoredLeadSources(),
        };
      }
    }
  } catch (e) {
    console.warn("Failed fetching all academic masters from backend:", e);
  }

  return {
    programTypes: getStoredProgramTypes(),
    courses: getStoredCourses(),
    specializations: getStoredSpecializations(),
    academicYears: getStoredAcademicYears(),
    batches: getStoredAcademicBatchObjects(),
    feeStructures: getStoredFeeStructures(),
    leadSources: getStoredLeadSources(),
  };
}

export async function fetchProgramTypesList(branch?: string): Promise<ProgramTypeMaster[]> {
  try {
    const branchQuery = branch && branch !== "All Branches" ? `?branch=${encodeURIComponent(branch)}` : "";
    const res = await apiFetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/masters/program-types${branchQuery}`).catch(() => null);
    if (res && res.ok) {
      const json = await res.json().catch(() => null);
      if (json?.data && Array.isArray(json.data)) {
        if (typeof window !== "undefined") {
          localStorage.setItem("system_program_types_list", JSON.stringify(json.data));
        }
        return json.data;
      }
    }
  } catch (e) {
    console.warn("Error fetching program types:", e);
  }
  return getStoredProgramTypes();
}

export async function fetchAcademicBatchesList(branch?: string): Promise<AcademicBatchMaster[]> {
  try {
    const branchQuery = branch && branch !== "All Branches" ? `?branch=${encodeURIComponent(branch)}` : "";
    const res = await apiFetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/masters/batches${branchQuery}`).catch(() => null);
    if (res && res.ok) {
      const json = await res.json().catch(() => null);
      if (json?.data && Array.isArray(json.data)) {
        if (typeof window !== "undefined") {
          localStorage.setItem("system_batches_list", JSON.stringify(json.data));
        }
        return json.data;
      }
    }
  } catch (e) {
    console.warn("Error fetching academic batches:", e);
  }
  return getStoredAcademicBatchObjects();
}
