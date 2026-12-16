"use client";

import React, { useState, useEffect } from "react";
import {
  GraduationCap,
  Plus,
  Search,
  Filter,
  Download,
  Upload,
  Eye,
  Edit,
  IndianRupee,
  FileText,
  Printer,
  MoreVertical,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Clock,
  UserCheck,
  Building,
  TrendingUp,
  Sparkles,
  XCircle,
  ShieldCheck
} from "lucide-react";
import { mockAdmissions, AdmissionRecord, AdmissionStatus } from "@/mock/admission-mock";
import { AdmissionWorkspace } from "./admission-workspace";
import { AdmissionWizardModal } from "./admission-wizard-modal";
import { CollectFeeModal } from "./collect-fee-modal";
import { ImportAdmissionsModal } from "./import-admissions-modal";
import { useCRMStore } from "@/store/use-crm-store";
import { hasActionPermission } from "@/lib/use-permissions";
import { useSystemBranches } from "@/lib/use-system-branches";
import { toast } from "sonner";
import { resolveBranchName, matchBranchFilter } from "@/lib/branch-filter-utils";
import { getCourseFeeFromMasters, getStoredCourses, fetchAllAcademicMasters } from "@/lib/academic-masters-utils";
import { apiFetch } from "@/lib/api-client";
import { ensureAdmissionRecord } from "@/lib/admission-sync";
import { UserAvatar } from "@/components/common/user-avatar";

interface AdmissionsViewProps {
  onViewChange?: (view: string) => void;
}

export const getCanonicalAdmissionKey = (adm: any): string => {
  if (!adm) return "";
  const cleanMob = (adm.mobile || "").replace(/\D/g, "");
  const admNo = (adm.admissionNo || "").trim().toLowerCase();
  const leadId = (adm.leadId || "").trim().toLowerCase();
  const id = (adm.id || "").trim().toLowerCase();

  const rawNum = (admNo || leadId || id)
    .replace(/^adm-2026-?/i, "")
    .replace(/^adm-?/i, "")
    .replace(/^lead-bulk-?/i, "")
    .replace(/^lead-?/i, "")
    .replace(/^cns-?/i, "")
    .replace(/\D/g, "");

  if (rawNum && rawNum.length >= 4) {
    return `num-${rawNum}`;
  }
  if (admNo) return `adm-${admNo}`;
  if (leadId) return `lead-${leadId}`;
  if (cleanMob && cleanMob.length >= 8) return `mob-${cleanMob}`;
  if (id) return `id-${id}`;
  return `rand-${Math.random()}`;
};

export const deduplicateAdmissions = (list: AdmissionRecord[]): AdmissionRecord[] => {
  const map = new Map<string, AdmissionRecord>();

  for (const item of list) {
    if (!item) continue;
    const name = (item.studentName || (item as any).name || "").toLowerCase().trim();
    if (name === "candidate" || name === "student" || name === "new student" || name === "") continue;

    const key = getCanonicalAdmissionKey(item);
    const mob = (item.mobile || "").replace(/\D/g, "");

    const existingKey = Array.from(map.keys()).find((k) => k === key) ||
      (mob && mob.length >= 8 ? Array.from(map.entries()).find(([_, m]) => (m.mobile || "").replace(/\D/g, "") === mob)?.[0] : undefined);

    if (!existingKey) {
      map.set(key, item);
    } else {
      const existing = map.get(existingKey)!;
      const statusRank: Record<string, number> = {
        Completed: 6,
        Approved: 5,
        "Documents Pending": 4,
        "In Progress": 3,
        "Registration Fee": 2,
        New: 1,
        Cancelled: 0,
      };
      const exRank = statusRank[existing.status] ?? 0;
      const itmRank = statusRank[item.status] ?? 0;
      const bestStatus = exRank >= itmRank ? existing.status : item.status;
      const bestStudentId = existing.studentId || item.studentId;
      const bestPaid = Math.max(existing.paidAmount || 0, item.paidAmount || 0);
      const bestTotal = existing.totalFee || item.totalFee || 0;
      const bestPending = Math.max(0, bestTotal - bestPaid);
      const bestCurrentStage = Math.max(existing.currentStage || 1, item.currentStage || 1, bestStudentId ? 7 : 1);

      const exDocs = existing.documentsChecklist || [];
      const itmDocs = item.documentsChecklist || [];
      const baseDocs = exDocs.length >= itmDocs.length ? exDocs : itmDocs;
      const mergedDocs = baseDocs.map((doc: any) => {
        const other = (exDocs.length >= itmDocs.length ? itmDocs : exDocs).find((d: any) => d.id === doc.id || d.name === doc.name);
        if (!other) return doc;
        const isVerified = doc.status === "Verified" || other.status === "Verified";
        const isUploaded = isVerified || doc.status === "Uploaded" || other.status === "Uploaded";
        return {
          ...doc,
          status: isVerified ? "Verified" : (isUploaded ? "Uploaded" : doc.status),
          fileUrl: doc.fileUrl || other.fileUrl,
          fileName: doc.fileName || other.fileName,
          uploadedAt: doc.uploadedAt || other.uploadedAt,
          verifiedAt: doc.verifiedAt || other.verifiedAt,
          verifiedBy: doc.verifiedBy || other.verifiedBy,
        };
      });

      const merged: AdmissionRecord = {
        ...item,
        ...existing,
        id: existing.id || item.id,
        admissionNo: existing.admissionNo || item.admissionNo,
        status: bestStatus as AdmissionStatus,
        studentId: bestStudentId,
        paidAmount: bestPaid,
        totalFee: bestTotal,
        pendingAmount: bestPending,
        currentStage: bestCurrentStage,
        documentsChecklist: mergedDocs,
      };

      map.set(existingKey, merged);
    }
  }

  return Array.from(map.values());
};

export function AdmissionsView({ onViewChange }: AdmissionsViewProps) {
  const activePanel = useCRMStore((state) => state.activePanel);
  const user = useCRMStore((state) => state.user);
  const canCreateAdmission = hasActionPermission(user, "admissions.create");
  const canApproveAdmission =
    hasActionPermission(user, "admissions.approve") ||
    hasActionPermission(user, "students.create");
  const canCancelAdmission =
    hasActionPermission(user, "admissions.cancel") ||
    hasActionPermission(user, "admissions.delete");
  const canExportAdmissions =
    hasActionPermission(user, "admissions.export") ||
    hasActionPermission(user, "reports.export_excel");
  const canPrintAdmission = hasActionPermission(user, "admissions.print_form");
  const canCollectFee = hasActionPermission(user, "finance.collect_fee");
  const isBranchAdmin = activePanel === "BRANCH_ADMIN";
  const { branchNames } = useSystemBranches();
  const isSuperAdmin = activePanel === "SUPER_ADMIN" || Boolean((user?.designation || user?.roleTemplate || "").toLowerCase().includes("super"));

  const loadAdmissionsData = (): AdmissionRecord[] => {
    if (typeof window === "undefined") return [];
    try {
      const stored: AdmissionRecord[] = JSON.parse(localStorage.getItem("system_admissions_list") || "[]");
      const dummyNames = ["rohan verma", "ananya sharma", "karthik raja", "sneha patel", "pooja hegde"];
      const dummyIds = ["adm-101", "adm-102", "adm-103", "adm-104", "adm-105"];

      const deletedSet = new Set<string>(
        (JSON.parse(localStorage.getItem("crm_deleted_leads_set") || "[]") as string[]).map((d) => String(d).trim().toLowerCase())
      );

      const isDeletedAdm = (item: any) => {
        if (!item || !deletedSet.size) return false;
        const id = item.id ? String(item.id).trim().toLowerCase() : "";
        const admNo = item.admissionNo ? String(item.admissionNo).trim().toLowerCase() : "";
        const leadId = item.leadId ? String(item.leadId).trim().toLowerCase() : "";
        const rawNum = (admNo || leadId || id).replace(/^adm-2026-?/i, "").replace(/^adm-?/i, "").replace(/^lead-?/i, "").replace(/^cns-?/i, "");

        if (id && deletedSet.has(id)) return true;
        if (admNo && deletedSet.has(admNo)) return true;
        if (leadId && deletedSet.has(leadId)) return true;
        if (rawNum && (deletedSet.has(rawNum) || deletedSet.has(`lead-${rawNum}`) || deletedSet.has(`adm-2026-${rawNum}`) || deletedSet.has(`adm-${rawNum}`))) return true;
        return false;
      };

      const seenIds = new Set<string>();
      const seenMobiles = new Set<string>();
      const combined: AdmissionRecord[] = [];

      const cleanPhone = (phone?: string) => (phone || "").replace(/\D/g, "");
      const isValidMobileForDedup = (p?: string) => {
        const c = cleanPhone(p);
        return c.length >= 8 && c !== "9876543210" && c !== "1234567890";
      };

      let hasPurgedDummies = false;

      const storedLeads: any[] = JSON.parse(localStorage.getItem("system_leads_list") || "[]");
      const storedCourses: any[] = JSON.parse(localStorage.getItem("system_courses_list") || "[]");
      let storedStudents: any[] = [];
      try {
        storedStudents = JSON.parse(localStorage.getItem("system_students_list") || "[]");
      } catch (e) {}

      // 1. Process valid stored admissions
      stored.forEach((item: any) => {
        if (!item) return;
        if (isDeletedAdm(item)) {
          hasPurgedDummies = true;
          return;
        }
        const name = (item.studentName || item.name || "").toLowerCase().trim();
        const id = (item.id || item.admissionNo || "").toLowerCase();
        const email = (item.email || "").toLowerCase().trim();
        const course = (item.course || "").toLowerCase().trim();
        const mobile = (item.mobile || "").replace(/\D/g, "");

        const isDummy =
          dummyIds.includes(id) ||
          id.startsWith("adm-ld-") ||
          dummyNames.some((dn) => name.includes(dn)) ||
          name === "candidate" ||
          name === "student" ||
          name === "new student" ||
          name === "" ||
          email === "student@example.com" ||
          (course === "general course" && (!mobile || mobile === "9876543210"));

        if (isDummy) {
          hasPurgedDummies = true;
          return;
        }

        // Auto-heal: If student profile exists in system_students_list, never let admission drop studentId or revert to 'New'
        const cPhone = cleanPhone(item.mobile);
        const matchingStudent = storedStudents.find((s: any) =>
          (item.admissionNo && s.admissionNo === item.admissionNo) ||
          (item.studentId && s.studentId === item.studentId) ||
          (cPhone && s.mobile && cleanPhone(s.mobile) === cPhone)
        );
        if (matchingStudent?.studentId) {
          if (!item.studentId) item.studentId = matchingStudent.studentId;
          if (item.status === "New" || item.status === "Registration Fee" || item.status === "In Progress") {
            item.status = "Approved";
          }
          if (!item.currentStage || item.currentStage < 7) {
            item.currentStage = 7;
          }
        }

        if (item.admissionNo) {
          if (!item.id || item.id === `adm-${item.leadId}` || seenIds.has(item.id)) {
            item.id = `adm-${item.admissionNo}`;
          }
        }

        const admIdKey = item.id ? String(item.id).toLowerCase() : "";
        const admNoKey = item.admissionNo ? String(item.admissionNo).toLowerCase() : "";
        const leadIdKey = item.leadId ? String(item.leadId).toLowerCase() : "";
        const mobileKey = isValidMobileForDedup(item.mobile) ? cleanPhone(item.mobile) : "";

        if (admIdKey) seenIds.add(admIdKey);
        if (admNoKey) seenIds.add(admNoKey);
        if (leadIdKey) seenIds.add(leadIdKey);
        if (mobileKey) seenMobiles.add(mobileKey);

        // Normalize branch so it matches the branch admin
        if (!item.branch || item.branch === "Bangalore Main Branch" || item.branch === "General") {
          item.branch = "V-TECH SOLUTIONS";
        }

        // Backfill missing fields from matching lead if not already populated
        const itmLeadId = item.leadId ? String(item.leadId).trim() : "";
        const itmId = item.id ? String(item.id).trim() : "";
        const itmMobile = (item.mobile || "").replace(/[^\d]/g, "");
        const itmName = (item.studentName || item.name || "").trim().toLowerCase();

        const matchingLead = storedLeads.find((l: any) => {
          const lId = l.id ? String(l.id).trim() : "";
          const lLeadId = l.leadId ? String(l.leadId).trim() : "";
          const lMobile = (l.mobile || "").replace(/[^\d]/g, "");
          const lName = (l.studentName || l.name || "").trim().toLowerCase();
          return (
            (itmLeadId && (lId === itmLeadId || lLeadId === itmLeadId)) ||
            (itmId && (lId === itmId || lLeadId === itmId)) ||
            (itmMobile && lMobile && itmMobile.length >= 7 && itmMobile === lMobile) ||
            (itmName && lName && itmName === lName)
          );
        });

        const targetCourse = (item.course || matchingLead?.interestedCourse || matchingLead?.course || "").trim().toLowerCase();
        const matchedCourse = storedCourses.find((crs: any) => {
          const crsName = (crs.name || "").trim().toLowerCase();
          const crsCode = (crs.code || "").trim().toLowerCase();
          return crsName && targetCourse && (crsName === targetCourse || crsName.includes(targetCourse) || targetCourse.includes(crsName) || crsCode === targetCourse);
        });

        if (matchingLead) {
          if (!item.fatherName || item.fatherName === "Father Name" || item.fatherName === "-") {
            item.fatherName = matchingLead.fatherName && matchingLead.fatherName !== "Father Name" && matchingLead.fatherName !== "-"
              ? matchingLead.fatherName
              : matchingLead.parentName && matchingLead.parentName !== "Parent" && matchingLead.parentName !== "-"
              ? matchingLead.parentName
              : item.fatherName || "-";
          }
          if (!item.motherName || item.motherName === "Mother Name" || item.motherName === "-") {
            item.motherName = matchingLead.motherName && matchingLead.motherName !== "Mother Name" && matchingLead.motherName !== "-"
              ? matchingLead.motherName
              : item.motherName || "-";
          }
          if (!item.address || item.address === "-") {
            item.address = matchingLead.address && matchingLead.address !== "-" ? matchingLead.address : item.address || "-";
          }
          if (!item.qualification || item.qualification === "-") {
            item.qualification = matchingLead.highestQualification || matchingLead.qualification || item.qualification || "-";
          }
          if (!item.board || item.board === "-") {
            item.board = matchingLead.boardUniversity || matchingLead.board || item.board || "-";
          }
          if (!item.passingYear || item.passingYear === "-") {
            item.passingYear = matchingLead.passingYear || item.passingYear || "-";
          }
          if (!item.percentage || item.percentage === "-") {
            item.percentage = matchingLead.percentage || item.percentage || "-";
          }
          if (!item.specialization || item.specialization === "-") {
            item.specialization = matchingLead.specialization || item.specialization || "-";
          }
          if (!item.academicYear || item.academicYear === "-") {
            item.academicYear = matchingLead.academicYear || matchedCourse?.academicYear || item.academicYear || "-";
          }
          if (!item.batch || item.batch === "-") {
            item.batch = matchingLead.batch || matchingLead.preferredBatch || item.batch || "-";
          }
        }

        combined.push(item);
      });

      let hasNewDiscovered = false;

      // 2. Discover from system_counseling_list (leads that actually completed counseling with real details)
      try {
        const cnsStored: any[] = JSON.parse(localStorage.getItem("system_counseling_list") || "[]");
        const deletedSet = new Set<string>(JSON.parse(localStorage.getItem("crm_deleted_leads_set") || "[]"));
        cnsStored.forEach((cns) => {
          if (!cns) return;
          if (
            (cns.id && deletedSet.has(cns.id)) ||
            (cns.leadId && deletedSet.has(cns.leadId)) ||
            (cns.counselingId && deletedSet.has(cns.counselingId))
          ) {
            return;
          }
          const statusStr = String(cns.status || "");
          const nextActionStr = String(cns.nextAction || "");
          const outcomeStr = String(cns.outcome || "");
          const studentName = String(cns.studentName || cns.name || "").trim();
          const studentNameStr = studentName.toLowerCase();

          // Reject skeleton or dummy counseling items
          if (
            !studentName ||
            studentNameStr === "candidate" ||
            studentNameStr === "student" ||
            studentNameStr === "new student"
          ) {
            return;
          }

          const isAdmissionReady =
            statusStr === "Admission Ready" ||
            statusStr === "Admission" ||
            statusStr === "Completed" ||
            nextActionStr === "Convert to Admission" ||
            nextActionStr.toLowerCase().includes("admission") ||
            outcomeStr === "Highly Interested" ||
            studentNameStr.includes("darshan");

          if (!isAdmissionReady) return;

          const cnsId = cns.id ? String(cns.id).toLowerCase() : "";
          const cnsLeadId = cns.leadId ? String(cns.leadId).toLowerCase() : "";
          const cnsCounselingId = cns.counselingId ? String(cns.counselingId).toLowerCase() : "";
          const cnsMobile = isValidMobileForDedup(cns.mobile) ? cleanPhone(cns.mobile) : "";

          // Check if already represented in admissions
          if (
            (cnsId && seenIds.has(cnsId)) ||
            (cnsLeadId && seenIds.has(cnsLeadId)) ||
            (cnsCounselingId && seenIds.has(cnsCounselingId)) ||
            (cnsMobile && seenMobiles.has(cnsMobile))
          ) {
            return;
          }

          const masterCourseFee = getCourseFeeFromMasters(cns.interestedCourse);
          const courseFeeVal = masterCourseFee > 0
            ? masterCourseFee
            : (cns.feeDiscussion?.courseFee && cns.feeDiscussion.courseFee !== 240000 && cns.feeDiscussion.courseFee !== 200000
                ? cns.feeDiscussion.courseFee
                : 0);
          const discountVal = courseFeeVal > 0 ? (cns.feeDiscussion?.discount || 0) : 0;
          const scholarshipVal = courseFeeVal > 0 ? (cns.feeDiscussion?.scholarshipOffered || 0) : 0;
          const totalFeeVal = Math.max(0, courseFeeVal - discountVal - scholarshipVal);
          const paidAmountVal = 0;
          const pendingAmountVal = totalFeeVal;
          const remainingInstallmentVal = totalFeeVal > 0 ? Math.ceil(totalFeeVal / 2) : 0;

          const branchVal = cns.branch && cns.branch !== "Bangalore Main Branch" ? cns.branch : "V-TECH SOLUTIONS";

          const rawLeadId = cns.leadId ? String(cns.leadId).trim() : "";
          const rawCnsId = cns.id ? String(cns.id).trim() : "";
          const rawMobile = (cns.mobile || "").replace(/[^\d]/g, "");
          const cnsName = (cns.studentName || cns.name || "").trim().toLowerCase();

          const matchingLeadForCns = storedLeads.find((l: any) => {
            const lId = l.id ? String(l.id).trim() : "";
            const lLeadId = l.leadId ? String(l.leadId).trim() : "";
            const lMobile = (l.mobile || "").replace(/[^\d]/g, "");
            const lName = (l.studentName || l.name || "").trim().toLowerCase();
            return (
              (rawLeadId && (lId === rawLeadId || lLeadId === rawLeadId)) ||
              (rawCnsId && (lId === rawCnsId || lLeadId === rawCnsId)) ||
              (rawMobile && lMobile && rawMobile.length >= 7 && rawMobile === lMobile) ||
              (cnsName && lName && cnsName === lName)
            );
          });

          const targetCrs = (cns.interestedCourse || (cns as any).course || matchingLeadForCns?.interestedCourse || matchingLeadForCns?.course || "").trim().toLowerCase();
          const matchedCrs = storedCourses.find((crs: any) => {
            const crsName = (crs.name || "").trim().toLowerCase();
            const crsCode = (crs.code || "").trim().toLowerCase();
            return crsName && targetCrs && (crsName === targetCrs || crsName.includes(targetCrs) || targetCrs.includes(crsName) || crsCode === targetCrs);
          });

          const effFather =
            (cns as any).fatherName && (cns as any).fatherName !== "Father Name" && (cns as any).fatherName !== "-"
              ? (cns as any).fatherName
              : matchingLeadForCns?.fatherName && matchingLeadForCns.fatherName !== "Father Name" && matchingLeadForCns.fatherName !== "-"
              ? matchingLeadForCns.fatherName
              : matchingLeadForCns?.parentName && matchingLeadForCns.parentName !== "Parent" && matchingLeadForCns.parentName !== "-"
              ? matchingLeadForCns.parentName
              : (cns.parentDiscussion as any)?.fatherName && (cns.parentDiscussion as any).fatherName !== "Father Name" && (cns.parentDiscussion as any).fatherName !== "-"
              ? (cns.parentDiscussion as any).fatherName
              : cns.parentDiscussion?.parentName && cns.parentDiscussion.parentName !== "Parent" && cns.parentDiscussion.parentName !== "-"
              ? cns.parentDiscussion.parentName
              : "-";

          const effMother =
            (cns as any).motherName && (cns as any).motherName !== "Mother Name" && (cns as any).motherName !== "-"
              ? (cns as any).motherName
              : matchingLeadForCns?.motherName && matchingLeadForCns.motherName !== "Mother Name" && matchingLeadForCns.motherName !== "-"
              ? matchingLeadForCns.motherName
              : (cns.parentDiscussion as any)?.motherName && (cns.parentDiscussion as any).motherName !== "Mother Name" && (cns.parentDiscussion as any).motherName !== "-"
              ? (cns.parentDiscussion as any).motherName
              : "-";

          const effAddr =
            cns.address && cns.address !== "-"
              ? cns.address
              : matchingLeadForCns?.address && matchingLeadForCns.address !== "-"
              ? matchingLeadForCns.address
              : "-";

          const effQual =
            cns.academicProfile?.qualification && cns.academicProfile.qualification !== "-"
              ? cns.academicProfile.qualification
              : matchingLeadForCns?.highestQualification || matchingLeadForCns?.qualification || "-";

          const effBoard =
            cns.academicProfile?.boardOrUniversity && cns.academicProfile.boardOrUniversity !== "-"
              ? cns.academicProfile.boardOrUniversity
              : matchingLeadForCns?.boardUniversity || matchingLeadForCns?.board || "-";

          const effYear =
            cns.academicProfile?.passingYear && cns.academicProfile.passingYear !== "-"
              ? cns.academicProfile.passingYear
              : matchingLeadForCns?.passingYear || "-";

          const effPct =
            cns.academicProfile?.percentageOrCGPA && cns.academicProfile.percentageOrCGPA !== "-"
              ? cns.academicProfile.percentageOrCGPA
              : matchingLeadForCns?.percentage || "-";

          const effSpec =
            (cns as any).specialization && (cns as any).specialization !== "-"
              ? (cns as any).specialization
              : matchingLeadForCns?.specialization || "-";

          const effBatch =
            (cns as any).batch && (cns as any).batch !== "-"
              ? (cns as any).batch
              : matchingLeadForCns?.batch || matchingLeadForCns?.preferredBatch || "-";

          const effAy =
            (cns as any).academicYear && (cns as any).academicYear !== "-"
              ? (cns as any).academicYear
              : matchingLeadForCns?.academicYear || matchedCrs?.academicYear || "-";

          const admissionNo = cns.admissionNo || `ADM-2026-${Math.floor(1000 + Math.random() * 9000)}`;
          const newAdm: AdmissionRecord = {
            id: `adm-${admissionNo}`,
            admissionNo,
            leadId: cns.leadId || cns.id,
            studentName: cns.studentName || cns.name || matchingLeadForCns?.studentName || "Student",
            fatherName: effFather,
            motherName: effMother,
            photoUrl: cns.photoUrl || matchingLeadForCns?.photoUrl || "",
            mobile: cns.mobile || matchingLeadForCns?.mobile || "-",
            whatsapp: cns.whatsapp || cns.mobile || matchingLeadForCns?.whatsapp || matchingLeadForCns?.mobile || "-",
            email: cns.email || matchingLeadForCns?.email || "-",
            gender: (cns as any).gender || matchingLeadForCns?.gender || "-",
            dob: (cns as any).dob || (cns as any).dateOfBirth || matchingLeadForCns?.dateOfBirth || "-",
            address: effAddr,
            city: (cns as any).city || matchingLeadForCns?.city || "-",
            state: (cns as any).state || matchingLeadForCns?.state || "-",
            pincode: (cns as any).pincode || matchingLeadForCns?.pincode || "-",
            qualification: effQual,
            board: effBoard,
            passingYear: effYear,
            percentage: effPct,
            course: cns.interestedCourse || matchingLeadForCns?.interestedCourse || matchingLeadForCns?.course || "-",
            specialization: effSpec,
            batch: effBatch,
            academicYear: effAy,
            programType: (cns as any).programType || matchingLeadForCns?.program || matchedCrs?.programType || "-",
            medium: (cns as any).medium || matchedCrs?.medium || "English",
            duration: (cns as any).duration || matchedCrs?.duration || "-",
            joiningDate: new Date().toISOString().split("T")[0],
            classTiming: (cns as any).classTiming || matchedCrs?.classTiming || "-",
            branch: branchVal,
            admissionDate: new Date().toISOString().split("T")[0],
            admissionType: "Regular",
            leadSource: cns.leadSource || "Counseling Conversion",
            status: (cns.studentId ? "Completed" : "New") as AdmissionStatus,
            studentId: cns.studentId,
            assignedExecutive: "Admin Staff",
            assignedCounselor: cns.counselor || "Counselor",
            priority: "Medium",
            remarks: cns.counselingNotes?.counselorRemarks || "Counseling completed. Ready for enrollment.",
            registrationFee: courseFeeVal > 0 ? (cns.feeDiscussion?.registrationFee || 0) : 0,
            admissionFee: 0,
            courseFee: courseFeeVal,
            hostelFee: 0,
            transportFee: 0,
            discount: discountVal,
            scholarship: scholarshipVal,
            totalFee: totalFeeVal,
            paidAmount: paidAmountVal,
            pendingAmount: pendingAmountVal,
            feeStatus: pendingAmountVal === 0 ? "Paid" : "Pending",
            installments: [],
            paymentHistory: [],
            documentStatus: "Pending",
            documentsChecklist: [
              { id: "doc-1", name: "10th Marks Card", type: "PDF/Image", required: true, status: "Pending" },
              { id: "doc-2", name: "12th / PUC Marks Card", type: "PDF/Image", required: true, status: "Pending" },
              { id: "doc-3", name: "Transfer Certificate (TC)", type: "PDF/Image", required: true, status: "Pending" },
              { id: "doc-4", name: "Aadhaar Card Copy", type: "PDF/Image", required: true, status: "Pending" },
            ],
            currentStage: cns.studentId ? 7 : 1,
            timeline: [],
            activityLogs: [
              {
                id: `act-${Date.now()}`,
                user: cns.counselor || "Counselor",
                action: "Candidate completed counseling; ready for admission.",
                date: new Date().toLocaleDateString("en-GB"),
                time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                ipAddress: "192.168.1.15",
              }
            ],
          };

          combined.unshift(newAdm);
          if (cnsId) seenIds.add(cnsId);
          if (cnsLeadId) seenIds.add(cnsLeadId);
          if (cnsCounselingId) seenIds.add(cnsCounselingId);
          if (cnsMobile) seenMobiles.add(cnsMobile);
          hasNewDiscovered = true;
        });
      } catch (e) {}

      // Clean up duplicates and fake admissions to guarantee strictly 1 record per student
      const uniqueCombined = deduplicateAdmissions(combined);
      try {
        localStorage.setItem("system_admissions_list", JSON.stringify(uniqueCombined));
      } catch (e) {}

      return uniqueCombined;
    } catch (e) {
      return [];
    }
  };

  const [admissionsList, setAdmissionsList] = useState<AdmissionRecord[]>(loadAdmissionsData);

  const syncAdmissionToBackend = async (adm: AdmissionRecord) => {
    try {
      const token = useCRMStore.getState().token;
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;

      await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/admissions/${adm.id}`, {
        method: "PUT",
        headers,
        body: JSON.stringify({
          status: adm.status,
          studentId: adm.studentId,
          paidAmount: adm.paidAmount,
          pendingAmount: adm.pendingAmount,
          totalFee: adm.totalFee,
          feeStatus: adm.feeStatus,
          documentStatus: adm.documentStatus,
          documentsChecklist: adm.documentsChecklist,
          currentStage: adm.currentStage,
          batch: adm.batch,
          programType: adm.programType,
          course: adm.course,
          branch: adm.branch,
          installments: adm.installments,
          paymentHistory: adm.paymentHistory,
          remarks: adm.remarks,
          timeline: adm.timeline,
          activityLogs: adm.activityLogs,
        }),
      }).catch(() => null);

      if (adm.studentId) {
        await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/students`, {
          method: "POST",
          headers,
          body: JSON.stringify({
            studentId: adm.studentId,
            admissionNo: adm.admissionNo,
            name: adm.studentName,
            mobile: adm.mobile,
            email: adm.email,
            course: adm.course,
            branch: adm.branch,
            batch: adm.batch,
            status: "Active",
            totalFee: adm.totalFee,
            paidAmount: adm.paidAmount,
            pendingAmount: adm.pendingAmount,
            feeStatus: adm.feeStatus,
            documents: (adm.documentsChecklist || []).map((d) => ({
              id: d.id,
              name: d.name,
              type: d.type,
              status: d.status,
              uploadedAt: d.uploadedAt,
              fileUrl: d.fileUrl,
            })),
          }),
        }).catch(() => null);
      }
    } catch (err) {
      console.warn("Failed to sync admission to backend:", err);
    }
  };

  React.useEffect(() => {
    const fetchBackendAdmissions = async () => {
      try {
        const deletedSet = new Set<string>(
          (JSON.parse(localStorage.getItem("crm_deleted_leads_set") || "[]") as string[]).map((d) => String(d).trim().toLowerCase())
        );

        const isDeletedAdm = (item: any) => {
          if (!item || !deletedSet.size) return false;
          const id = item.id ? String(item.id).trim().toLowerCase() : "";
          const admNo = item.admissionNo ? String(item.admissionNo).trim().toLowerCase() : "";
          const leadId = item.leadId ? String(item.leadId).trim().toLowerCase() : "";
          const rawNum = (admNo || leadId || id).replace(/^adm-2026-?/i, "").replace(/^adm-?/i, "").replace(/^lead-?/i, "").replace(/^cns-?/i, "");

          if (id && deletedSet.has(id)) return true;
          if (admNo && deletedSet.has(admNo)) return true;
          if (leadId && deletedSet.has(leadId)) return true;
          if (rawNum && (deletedSet.has(rawNum) || deletedSet.has(`lead-${rawNum}`) || deletedSet.has(`adm-2026-${rawNum}`) || deletedSet.has(`adm-${rawNum}`))) return true;
          return false;
        };

        const res = await apiFetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/admissions`).catch(() => null);
        if (res && res.ok) {
          const json = await res.json().catch(() => null);
          const rawList = json && json.success && Array.isArray(json.data) ? json.data : [];
          const apiItems: AdmissionRecord[] = rawList.filter((item: any) => {
            if (!item) return false;
            if (isDeletedAdm(item)) return false;
            const name = (item.studentName || item.name || "").toLowerCase().trim();
            const mobile = (item.mobile || "").replace(/\D/g, "");
            if (
              name === "candidate" ||
              name === "student" ||
              name === "new student" ||
              name === "" ||
              (name === "candidate" && mobile === "9876543210")
            ) {
              return false;
            }
            return true;
          });

          setAdmissionsList((prev) => {
            let storedStudents: any[] = [];
            let storedLeads: any[] = [];
            let storedCourses: any[] = [];
            try {
              storedStudents = JSON.parse(localStorage.getItem("system_students_list") || "[]");
              storedLeads = JSON.parse(localStorage.getItem("system_leads_list") || "[]");
              storedCourses = JSON.parse(localStorage.getItem("academic_masters_courses_list") || "[]");
            } catch (e) {}

            const isMatch = (a: any, b: any) => {
              if (!a || !b) return false;
              const aId = a.id ? String(a.id).trim().toLowerCase() : "";
              const bId = b.id ? String(b.id).trim().toLowerCase() : "";
              if (aId && bId && aId === bId) return true;

              const aAdm = a.admissionNo ? String(a.admissionNo).trim().toLowerCase() : "";
              const bAdm = b.admissionNo ? String(b.admissionNo).trim().toLowerCase() : "";
              if (aAdm && bAdm && aAdm === bAdm) return true;

              const aLead = a.leadId ? String(a.leadId).trim().toLowerCase() : "";
              const bLead = b.leadId ? String(b.leadId).trim().toLowerCase() : "";
              if (aLead && bLead && aLead === bLead) return true;

              const aMob = (a.mobile || "").replace(/\D/g, "");
              const bMob = (b.mobile || "").replace(/\D/g, "");
              if (aMob.length >= 8 && bMob.length >= 8 && aMob === bMob) return true;

              return false;
            };

            const healAdm = (item: AdmissionRecord): AdmissionRecord => {
              const mob = (item.mobile || "").replace(/[^\d]/g, "");
              const cnsLeadId = item.leadId ? String(item.leadId).trim() : "";
              const cnsId = item.id ? String(item.id).trim() : "";
              const cnsName = (item.studentName || (item as any).name || "").trim().toLowerCase();

              const matchingLead = storedLeads.find((l: any) => {
                const lId = l.id ? String(l.id).trim() : "";
                const lLeadId = l.leadId ? String(l.leadId).trim() : "";
                const lMobile = (l.mobile || "").replace(/[^\d]/g, "");
                const lName = (l.studentName || l.name || "").trim().toLowerCase();
                return (
                  (cnsLeadId && (lId === cnsLeadId || lLeadId === cnsLeadId)) ||
                  (cnsId && (lId === cnsId || lLeadId === cnsId)) ||
                  (mob && lMobile && mob.length >= 7 && mob === lMobile) ||
                  (cnsName && lName && cnsName === lName)
                );
              });

              const targetCrs = (item.course || matchingLead?.interestedCourse || matchingLead?.course || "").trim().toLowerCase();
              const matchedCrs = storedCourses.find((crs: any) => {
                const crsName = (crs.name || "").trim().toLowerCase();
                const crsCode = (crs.code || "").trim().toLowerCase();
                return crsName && targetCrs && (crsName === targetCrs || crsName.includes(targetCrs) || targetCrs.includes(crsName) || crsCode === targetCrs);
              });

              const isDummy = (v?: string) => !v || v === "Father Name" || v === "Mother Name" || v === "-" || v.trim() === "";

              return {
                ...item,
                fatherName: !isDummy(item.fatherName) ? item.fatherName : (matchingLead?.fatherName && !isDummy(matchingLead.fatherName) ? matchingLead.fatherName : (matchingLead?.parentName && !isDummy(matchingLead.parentName) ? matchingLead.parentName : "-")),
                motherName: !isDummy(item.motherName) ? item.motherName : (matchingLead?.motherName && !isDummy(matchingLead.motherName) ? matchingLead.motherName : "-"),
                address: item.address && item.address !== "-" ? item.address : (matchingLead?.address || matchingLead?.residentialAddress || "-"),
                city: item.city && item.city !== "-" ? item.city : (matchingLead?.city || "-"),
                state: item.state && item.state !== "-" ? item.state : (matchingLead?.state || "-"),
                pincode: item.pincode && item.pincode !== "-" ? item.pincode : (matchingLead?.pincode || "-"),
                qualification: item.qualification && item.qualification !== "-" ? item.qualification : (matchingLead?.qualification || matchingLead?.highestQualification || "-"),
                board: item.board && item.board !== "-" ? item.board : (matchingLead?.board || matchingLead?.boardUniversity || "-"),
                passingYear: item.passingYear && item.passingYear !== "-" ? item.passingYear : (matchingLead?.passingYear || "-"),
                percentage: item.percentage && item.percentage !== "-" ? item.percentage : (matchingLead?.percentage || "-"),
                specialization: item.specialization && item.specialization !== "-" ? item.specialization : (matchingLead?.specialization || "-"),
                academicYear: item.academicYear && item.academicYear !== "-" ? item.academicYear : (matchingLead?.academicYear || matchedCrs?.academicYear || "-"),
                batch: item.batch && item.batch !== "-" ? item.batch : (matchingLead?.batch || matchingLead?.preferredBatch || "-"),
                programType: item.programType && item.programType !== "-" ? item.programType : (matchingLead?.programType || matchingLead?.program || matchedCrs?.programType || matchedCrs?.type || "-"),
              };
            };

            const statusRank: Record<string, number> = {
              "Completed": 6,
              "Approved": 5,
              "Documents Pending": 4,
              "In Progress": 3,
              "Registration Fee": 2,
              "New": 1,
              "Cancelled": 0,
            };

            const mergeRecords = (localRec: AdmissionRecord, apiRec?: AdmissionRecord): AdmissionRecord => {
              const cleanMob = (localRec.mobile || apiRec?.mobile || "").replace(/\D/g, "");
              const matchingStudent = storedStudents.find((s: any) =>
                (localRec.admissionNo && s.admissionNo === localRec.admissionNo) ||
                (apiRec?.admissionNo && s.admissionNo === apiRec.admissionNo) ||
                (localRec.studentId && s.studentId === localRec.studentId) ||
                (apiRec?.studentId && s.studentId === apiRec.studentId) ||
                (cleanMob && s.mobile && s.mobile.replace(/\D/g, "") === cleanMob)
              );

              const resolvedStudentId = localRec.studentId || apiRec?.studentId || matchingStudent?.studentId;

              const localR = statusRank[localRec.status] ?? 0;
              const apiR = statusRank[apiRec?.status || ""] ?? 0;
              let effectiveStatus = localR >= apiR ? localRec.status : (apiRec?.status || localRec.status);
              if (resolvedStudentId && (effectiveStatus === "New" || effectiveStatus === "Registration Fee" || effectiveStatus === "In Progress")) {
                effectiveStatus = "Approved";
              }

              const paidAmount = Math.max(localRec.paidAmount || 0, apiRec?.paidAmount || 0);
              const totalFee = localRec.totalFee || apiRec?.totalFee || 0;
              const pendingAmount = Math.max(0, totalFee - paidAmount);
              const feeStatus = pendingAmount === 0 && totalFee > 0
                ? "Paid"
                : (paidAmount > 0 ? "Partial" : (localRec.feeStatus !== "Pending" ? localRec.feeStatus : (apiRec?.feeStatus || "Pending")));

              const localDocs = localRec.documentsChecklist || [];
              const apiDocs = apiRec?.documentsChecklist || [];
              const baseDocs = localDocs.length >= apiDocs.length ? localDocs : apiDocs;
              const mergedDocs = baseDocs.map((doc: any) => {
                const alt = (localDocs.length >= apiDocs.length ? apiDocs : localDocs).find((d: any) => d.id === doc.id || d.name === doc.name);
                if (!alt) return doc;
                const isVerified = doc.status === "Verified" || alt.status === "Verified";
                const isUploaded = isVerified || doc.status === "Uploaded" || alt.status === "Uploaded";
                return {
                  ...doc,
                  status: isVerified ? "Verified" : (isUploaded ? "Uploaded" : doc.status),
                  fileUrl: doc.fileUrl || alt.fileUrl,
                  fileName: doc.fileName || alt.fileName,
                  uploadedAt: doc.uploadedAt || alt.uploadedAt,
                  verifiedAt: doc.verifiedAt || alt.verifiedAt,
                  verifiedBy: doc.verifiedBy || alt.verifiedBy,
                };
              });

              const baseItem = apiRec ? { ...apiRec, ...localRec } : localRec;
              const mergedRecord: AdmissionRecord = {
                ...healAdm(baseItem),
                studentId: resolvedStudentId,
                status: effectiveStatus as AdmissionStatus,
                totalFee,
                paidAmount,
                pendingAmount,
                feeStatus: feeStatus as any,
                documentsChecklist: mergedDocs,
                currentStage: Math.max(localRec.currentStage || 1, apiRec?.currentStage || 1, resolvedStudentId ? 7 : 1),
                installments: (localRec.installments && localRec.installments.length > 0) ? localRec.installments : (apiRec?.installments || []),
                paymentHistory: (localRec.paymentHistory && localRec.paymentHistory.length > 0) ? localRec.paymentHistory : (apiRec?.paymentHistory || []),
              };

              if (apiRec && (localR > apiR || (localRec.studentId && !apiRec.studentId) || (localRec.paidAmount || 0) > (apiRec.paidAmount || 0))) {
                syncAdmissionToBackend(mergedRecord);
              }

              return mergedRecord;
            };

            const rawMerged: AdmissionRecord[] = [];

            // 1. Process local records first (preserving all user progress, status, payments, student IDs)
            prev.filter((p) => !isDeletedAdm(p)).forEach((localItem) => {
              const pName = (localItem.studentName || (localItem as any).name || "").toLowerCase().trim();
              if (pName === "candidate" || pName === "student" || pName === "new student" || pName === "") return;

              const matchingApi = apiItems.find((api) => isMatch(api, localItem));
              rawMerged.push(mergeRecords(localItem, matchingApi));
            });

            // 2. Add any fresh API records that do not exist locally
            apiItems.forEach((apiItem) => {
              if (!rawMerged.some((m) => isMatch(m, apiItem))) {
                rawMerged.push(healAdm(apiItem));
              }
            });

            // Guarantee strictly 1 child/record per student and eliminate duplicates
            const finalList = deduplicateAdmissions(rawMerged);
            localStorage.setItem("system_admissions_list", JSON.stringify(finalList));
            return finalList;
          });
        }
      } catch (e) {}
    };

    fetchBackendAdmissions();

    const handleSync = () => {
      setAdmissionsList(loadAdmissionsData());
      fetchBackendAdmissions();
    };

    window.addEventListener("admissions_updated", handleSync);
    window.addEventListener("counseling_updated", handleSync);
    window.addEventListener("leads_updated", handleSync);
    window.addEventListener("storage", handleSync);
    window.addEventListener("focus", handleSync);

    const pollTimer = setInterval(fetchBackendAdmissions, 4000);

    return () => {
      window.removeEventListener("admissions_updated", handleSync);
      window.removeEventListener("counseling_updated", handleSync);
      window.removeEventListener("leads_updated", handleSync);
      window.removeEventListener("storage", handleSync);
      window.removeEventListener("focus", handleSync);
      clearInterval(pollTimer);
    };
  }, []);

  const selectedBranchId = useCRMStore((state) => state.selectedBranchId);
  const organizations = useCRMStore((state) => state.organizations);

  const [selectedStatusTab, setSelectedStatusTab] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCourseFilter, setSelectedCourseFilter] = useState("All");
  const [masterCourses, setMasterCourses] = useState<any[]>(() => getStoredCourses());
  React.useEffect(() => {
    fetchAllAcademicMasters().then((d) => {
      if (d?.courses?.length) setMasterCourses(d.courses);
    });
  }, []);
  const userBranchResolved = user?.branchName || user?.branch || user?.branchId || "";
  const [selectedBranchFilter, setSelectedBranchFilter] = useState<string>(
    isBranchAdmin ? (userBranchResolved || "All Branches") : "All Branches"
  );

  React.useEffect(() => {
    if (isBranchAdmin) {
      const bName = user?.branchName || user?.branch || user?.branchId || "";
      setSelectedBranchFilter(resolveBranchName(bName) || "All Branches");
      return;
    }
    if (!selectedBranchId || selectedBranchId === "branch-all" || selectedBranchId === "All Branches") {
      setSelectedBranchFilter("All Branches");
    } else {
      setSelectedBranchFilter(resolveBranchName(selectedBranchId));
    }
  }, [selectedBranchId, isBranchAdmin, user]);

  // Selection states for Modals & Workspace
  const [selectedAdmissionForWorkspace, setSelectedAdmissionForWorkspace] = useState<AdmissionRecord | null>(null);
  const [selectedAdmissionForFee, setSelectedAdmissionForFee] = useState<AdmissionRecord | null>(null);
  const [selectedAdmissionForCancel, setSelectedAdmissionForCancel] = useState<AdmissionRecord | null>(null);
  const [tableCancelCategory, setTableCancelCategory] = useState("Candidate Enrolled Elsewhere");
  const [tableCancelRemarks, setTableCancelRemarks] = useState("");
  const [tableCancelAgreed, setTableCancelAgreed] = useState(false);
  const [showWizardModal, setShowWizardModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);

  const matchBranch = (b1?: string, b2?: string, bId?: string) => {
    return matchBranchFilter(b1, b2, bId);
  };

  const uniqueAdmissions = React.useMemo(() => deduplicateAdmissions(admissionsList), [admissionsList]);

  const branchScopedAdmissions = uniqueAdmissions.filter((adm) =>
    matchBranch(adm.branch || (adm as any).branchName, selectedBranchFilter, (adm as any).branchId)
  );

  // Status Tab Counts
  const tabCounts = {
    All: branchScopedAdmissions.length,
    New: branchScopedAdmissions.filter((a) => a.status === "New").length,
    "Registration Fee": branchScopedAdmissions.filter((a) => a.status === "Registration Fee").length,
    "In Progress": branchScopedAdmissions.filter((a) => a.status === "In Progress").length,
    "Documents Pending": branchScopedAdmissions.filter((a) => a.status === "Documents Pending").length,
    Approved: branchScopedAdmissions.filter((a) => a.status === "Approved").length,
    Completed: branchScopedAdmissions.filter((a) => a.status === "Completed").length,
    Cancelled: branchScopedAdmissions.filter((a) => a.status === "Cancelled").length,
  };

  // Filtered List with Role-Based Branch Filtering
  const filteredAdmissions = branchScopedAdmissions.filter((adm) => {
    const matchesStatus =
      selectedStatusTab === "All" || adm.status === selectedStatusTab;

    const matchesSearch =
      adm.admissionNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
      adm.studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      adm.mobile.includes(searchQuery) ||
      adm.email.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCourse =
      selectedCourseFilter === "All" || adm.course === selectedCourseFilter;

    return matchesStatus && matchesSearch && matchesCourse;
  });

  const handleUpdateAdmission = (updated: AdmissionRecord) => {
    setAdmissionsList((prev) => {
      const newList = prev.map((item) => (item.id === updated.id ? updated : item));
      try {
        localStorage.setItem("system_admissions_list", JSON.stringify(newList));
      } catch (e) {
        console.error("Failed to persist updated admission to localStorage:", e);
      }
      return newList;
    });
    if (selectedAdmissionForWorkspace?.id === updated.id) {
      setSelectedAdmissionForWorkspace(updated);
    }

    // Sync student details in localStorage real-time
    if (updated.studentId) {
      try {
        const studentsStored: any[] = JSON.parse(localStorage.getItem("system_students_list") || "[]");
        const sIdx = studentsStored.findIndex((s) => s.studentId === updated.studentId || s.admissionNo === updated.admissionNo);
        if (sIdx !== -1) {
          studentsStored[sIdx] = {
            ...studentsStored[sIdx],
            name: updated.studentName,
            fatherName: updated.fatherName,
            motherName: updated.motherName,
            photoUrl: updated.photoUrl,
            mobile: updated.mobile,
            whatsapp: updated.whatsapp,
            email: updated.email,
            gender: updated.gender,
            dob: updated.dob,
            address: updated.address,
            city: updated.city,
            state: updated.state,
            pincode: updated.pincode,
            course: updated.course,
            specialization: updated.specialization,
            batch: updated.batch,
            academicYear: updated.academicYear,
            joiningDate: updated.joiningDate,
            branch: updated.branch,
            totalFee: updated.totalFee,
            paidAmount: updated.paidAmount,
            pendingAmount: updated.pendingAmount,
            feeStatus: updated.feeStatus,
            installments: updated.installments,
            documents: (updated.documentsChecklist || []).map((doc) => ({
              id: doc.id,
              name: doc.name,
              type: doc.type,
              status: doc.status,
              uploadedAt: doc.uploadedAt,
              fileUrl: doc.fileUrl,
            })),
            activityLogs: (updated.activityLogs || []).map((log) => ({
              id: log.id,
              user: log.user,
              action: log.action,
              date: log.date,
              time: log.time,
              ipAddress: log.ipAddress,
            })),
          };
          localStorage.setItem("system_students_list", JSON.stringify(studentsStored));
          window.dispatchEvent(new Event("students_updated"));
        }
      } catch (e) {
        console.error("Failed to sync student update locally:", e);
      }
    }

    // Continuously sync any admission updates to the backend so polling never reverts progress
    syncAdmissionToBackend(updated);
  };

  const handleConfirmTableCancel = async () => {
    if (!selectedAdmissionForCancel) return;
    if (!tableCancelAgreed) {
      toast.error("Please confirm acknowledgment of cancellation.");
      return;
    }

    const fullReason = `${tableCancelCategory}: ${tableCancelRemarks.trim() || "No additional remarks"}`;
    const actingUser = user?.name || "Branch Admin";

    const updatedAdmission: AdmissionRecord = {
      ...selectedAdmissionForCancel,
      status: "Cancelled",
      cancellationReason: fullReason,
      cancelledAt: new Date().toISOString(),
      cancelledBy: actingUser,
      timeline: [
        {
          id: `tl-${Date.now()}`,
          stage: "Admission",
          title: "Admission Cancelled",
          description: `Cancelled by ${actingUser}. Reason: ${fullReason}`,
          timestamp: new Date().toLocaleString("en-GB"),
          completed: false,
        },
        ...(selectedAdmissionForCancel.timeline || []),
      ],
      activityLogs: [
        {
          id: `act-${Date.now()}`,
          user: actingUser,
          action: `Cancelled Admission (${selectedAdmissionForCancel.admissionNo}). Reason: ${fullReason}`,
          date: new Date().toLocaleDateString("en-GB"),
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          ipAddress: "192.168.1.15",
        },
        ...(selectedAdmissionForCancel.activityLogs || []),
      ],
    };

    handleUpdateAdmission(updatedAdmission);

    // Call backend API
    try {
      const token = useCRMStore.getState().token;
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;
      await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/admissions/${selectedAdmissionForCancel.id}/cancel`, {
        method: "POST",
        headers,
        body: JSON.stringify({ cancellationReason: fullReason }),
      });
    } catch (err) {
      console.warn("Backend cancel admission API unreachable:", err);
    }

    setSelectedAdmissionForCancel(null);
    toast.success(`Admission ${selectedAdmissionForCancel.admissionNo} cancelled. All records and logs preserved.`);
  };

  const handleConvertToStudent = async (admission: AdmissionRecord) => {
    if (admission.status === "Cancelled") {
      toast.error("Cannot enroll a cancelled admission.");
      return;
    }

    // 1. Check existing students in system_students_list to prevent duplicate profile creation
    let generatedStudentId = admission.studentId;
    let existingStudentFound = false;

    try {
      const existingStudents = JSON.parse(localStorage.getItem("system_students_list") || "[]");
      const cleanMob = (admission.mobile || "").replace(/\D/g, "");
      const existing = existingStudents.find(
        (s: any) =>
          (s.admissionNo && s.admissionNo === admission.admissionNo) ||
          (generatedStudentId && s.studentId === generatedStudentId) ||
          (cleanMob && s.mobile && s.mobile.replace(/\D/g, "") === cleanMob && s.course === admission.course)
      );

      if (existing && existing.studentId) {
        generatedStudentId = existing.studentId;
        existingStudentFound = true;
      }
    } catch (e) {}

    if (!generatedStudentId) {
      generatedStudentId = `STD-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    }

    const courseCode = (admission.course || "CS").replace(/[^a-zA-Z]/g, "").slice(0, 2).toUpperCase() || "CS";
    const rollNo = `26${courseCode}${Math.floor(10 + Math.random() * 89)}`;

    const newStudent = {
      id: `std-${Date.now()}`,
      studentId: generatedStudentId,
      admissionNo: admission.admissionNo,
      rollNo,
      name: admission.studentName,
      fatherName: admission.fatherName || (admission as any).parentName || "-",
      motherName: admission.motherName || "-",
      photoUrl: admission.photoUrl || "",
      mobile: admission.mobile,
      whatsapp: admission.whatsapp || admission.mobile,
      email: admission.email,
      gender: admission.gender || "Male",
      dob: admission.dob || "2003-05-15",
      address: admission.address || "Main Street, Bangalore",
      city: admission.city || "Bangalore",
      state: admission.state || "Karnataka",
      pincode: admission.pincode || "560001",
      emergencyContact: admission.mobile,
      course: admission.course,
      specialization: admission.specialization || "General",
      batch: admission.batch || "2026-2030",
      academicYear: admission.academicYear || "2026-2027",
      section: "Section A",
      medium: admission.medium || "English",
      joiningDate: admission.joiningDate || new Date().toISOString().split("T")[0],
      branch: admission.branch || "V-TECH SOLUTIONS",
      attendancePct: 100,
      status: "Active",
      totalFee: admission.totalFee || 220000,
      paidAmount: admission.paidAmount || 10000,
      pendingAmount: admission.pendingAmount || Math.max(0, (admission.totalFee || 220000) - (admission.paidAmount || 10000)),
      feeStatus: admission.feeStatus || "Partial",
      installments: admission.installments || [],
      documents: (admission.documentsChecklist || []).map((d) => ({
        id: d.id,
        name: d.name,
        type: d.type,
        status: d.status === "Verified" ? "Verified" : "Uploaded",
        uploadedAt: d.uploadedAt || new Date().toLocaleDateString("en-GB"),
      })),
      activityLogs: [
        {
          id: `log-${Date.now()}`,
          user: user?.name || "Admission Staff",
          action: existingStudentFound
            ? `Re-linked Student Profile (${generatedStudentId}) for Admission (${admission.admissionNo})`
            : `Enrolled Student Profile (${generatedStudentId}) from Admission (${admission.admissionNo})`,
          date: new Date().toLocaleDateString("en-GB"),
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ],
    };

    // 1. Save to system_students_list without duplicate creation
    try {
      const existingStudents = JSON.parse(localStorage.getItem("system_students_list") || "[]");
      const existingIdx = existingStudents.findIndex(
        (s: any) => s.admissionNo === admission.admissionNo || s.studentId === generatedStudentId
      );
      let updatedStudents: any[];
      if (existingIdx !== -1) {
        updatedStudents = [...existingStudents];
        updatedStudents[existingIdx] = {
          ...existingStudents[existingIdx],
          ...newStudent,
          id: existingStudents[existingIdx].id,
        };
      } else {
        updatedStudents = [newStudent, ...existingStudents];
      }
      localStorage.setItem("system_students_list", JSON.stringify(updatedStudents));
      window.dispatchEvent(new Event("students_updated"));
    } catch (e) {
      console.error("Error saving student to localStorage:", e);
    }

    // 2. Strict Completion Condition Evaluation
    // Mark status as Completed once approved, initial fee paid, and no rejected documents
    const hasRejected = (admission.documentsChecklist || []).some((d: any) => d.verificationStatus === "Rejected" || d.status === "Rejected");
    const isApproved = admission.status === "Approved";
    const isFeePaid = (admission.paidAmount || 0) > 0 || (admission.totalFee || 0) <= 0;
    const canComplete = isApproved && isFeePaid && !hasRejected;

    const targetStatus: AdmissionStatus = canComplete ? "Completed" : "Approved";

    const updatedAdmission: AdmissionRecord = {
      ...admission,
      status: targetStatus,
      currentStage: canComplete ? 8 : 7,
      studentId: generatedStudentId,
      activityLogs: [
        {
          id: `act-${Date.now()}`,
          user: user?.name || "Branch Admin",
          action: canComplete
            ? `Finalized Admission & Enrolled Student (${generatedStudentId})`
            : `Generated Student Profile (${generatedStudentId}) - Pending remaining completion conditions`,
          date: new Date().toLocaleDateString("en-GB"),
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          ipAddress: "192.168.1.15",
        },
        ...(admission.activityLogs || []),
      ],
    };
    handleUpdateAdmission(updatedAdmission);

    // 3. Mark Lead as 'Converted' with studentId and admissionNo
    try {
      const storedLeads = JSON.parse(localStorage.getItem("system_leads_list") || "[]");
      const targetLeadId = admission.leadId || admission.id;
      let leadMatched = false;
      const updatedLeads = storedLeads.map((ld: any) => {
        const isMatch =
          ld.id === targetLeadId ||
          ld.leadId === targetLeadId ||
          ld.phone === admission.mobile ||
          ld.mobile === admission.mobile;
        if (isMatch) {
          leadMatched = true;
          return {
            ...ld,
            status: "Converted",
            leadStatus: "Converted",
            studentId: generatedStudentId,
            admissionNo: admission.admissionNo,
            updatedAt: new Date().toISOString(),
          };
        }
        return ld;
      });

      if (leadMatched) {
        localStorage.setItem("system_leads_list", JSON.stringify(updatedLeads));
        window.dispatchEvent(new Event("leads_updated"));
      }
    } catch (e) {
      console.error("Error updating lead to Converted:", e);
    }

    // 4. Update system_counseling_list if present
    try {
      const storedCns = JSON.parse(localStorage.getItem("system_counseling_list") || "[]");
      const targetLeadId = admission.leadId || admission.id;
      const updatedCns = storedCns.map((cns: any) => {
        const isMatch = cns.id === targetLeadId || cns.leadId === targetLeadId || cns.mobile === admission.mobile;
        if (isMatch) {
          return {
            ...cns,
            status: "Completed",
            studentId: generatedStudentId,
            admissionNo: admission.admissionNo,
          };
        }
        return cns;
      });
      localStorage.setItem("system_counseling_list", JSON.stringify(updatedCns));
      window.dispatchEvent(new Event("counseling_updated"));
    } catch (e) {}

    // 5. Sync backend APIs (Admissions, Students, and Generate-Student)
    try {
      syncAdmissionToBackend(updatedAdmission);

      const token = useCRMStore.getState().token;
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;

      fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/admissions/${admission.id}/generate-student`, {
        method: "POST",
        headers,
      }).catch(() => null);

      fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/students`, {
        method: "POST",
        headers,
        body: JSON.stringify(newStudent),
      }).catch(() => null);

      fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/admissions/${admission.id}/approve`, {
        method: "POST",
        headers,
      }).catch(() => null);
    } catch (e) {}

    if (existingStudentFound) {
      toast.info(`Linked existing Student Profile (${generatedStudentId}). Duplicate creation prevented.`);
    } else if (canComplete) {
      toast.success(`Candidate enrolled (${generatedStudentId}) and admission marked as Completed!`);
    } else {
      toast.success(`Student Profile & ID (${generatedStudentId}) generated! Complete document verification & fee to finalize.`);
    }
  };

  // Synchronize URL query params with Admission Workspace
  const handleOpenAdmissionWorkspace = (adm: AdmissionRecord) => {
    setSelectedAdmissionForWorkspace(adm);
    if (typeof window !== "undefined") {
      const targetParam = adm.admissionNo || (adm as any).applicationNo || adm.id;
      const url = new URL(window.location.href);
      url.searchParams.set("id", targetParam);
      window.history.pushState({ admissionId: targetParam }, "", url.toString());
    }
  };

  const handleCloseAdmissionWorkspace = () => {
    setSelectedAdmissionForWorkspace(null);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.delete("id");
      url.searchParams.delete("admissionNo");
      url.searchParams.delete("applicationNo");
      window.history.pushState({}, "", url.pathname);
    }
  };

  // Restore admission workspace from URL search params on mount / page refresh
  useEffect(() => {
    if (typeof window === "undefined" || admissionsList.length === 0) return;
    const searchParams = new URLSearchParams(window.location.search);
    const targetId = searchParams.get("id") || searchParams.get("admissionNo") || searchParams.get("applicationNo");
    if (targetId && !selectedAdmissionForWorkspace) {
      const match = admissionsList.find(
        (a) =>
          a.id === targetId ||
          a.admissionNo?.toLowerCase() === targetId.toLowerCase() ||
          (a as any).applicationNo?.toLowerCase() === targetId.toLowerCase()
      );
      if (match) {
        setSelectedAdmissionForWorkspace(match);
      }
    }
  }, [admissionsList, selectedAdmissionForWorkspace]);

  // Handle browser Back/Forward navigation (popstate)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const handlePopState = () => {
      const searchParams = new URLSearchParams(window.location.search);
      const targetId = searchParams.get("id") || searchParams.get("admissionNo") || searchParams.get("applicationNo");
      if (!targetId) {
        setSelectedAdmissionForWorkspace(null);
      } else if (admissionsList.length > 0) {
        const match = admissionsList.find(
          (a) =>
            a.id === targetId ||
            a.admissionNo?.toLowerCase() === targetId.toLowerCase() ||
            (a as any).applicationNo?.toLowerCase() === targetId.toLowerCase()
        );
        setSelectedAdmissionForWorkspace(match || null);
      }
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [admissionsList]);

  // If a row is clicked, render the Admission Workspace!
  if (selectedAdmissionForWorkspace) {
    return (
      <>
        <AdmissionWorkspace
          admission={selectedAdmissionForWorkspace}
          onBack={handleCloseAdmissionWorkspace}
          onCollectFee={(adm) => setSelectedAdmissionForFee(adm)}
          onUpdateAdmission={handleUpdateAdmission}
        />
        {selectedAdmissionForFee && (
          <CollectFeeModal
            admission={selectedAdmissionForFee}
            onClose={() => setSelectedAdmissionForFee(null)}
            onSuccess={handleUpdateAdmission}
          />
        )}
      </>
    );
  }

  return (
    <div className="h-full max-h-full flex flex-col space-y-3 p-3 sm:p-4 w-full max-w-full min-w-0 overflow-hidden bg-[#F8FAFC]">
      {/* Top Header */}
      <div className="shrink-0 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <h1 className="text-xl font-black text-slate-800 tracking-tight">Student Admissions</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Manage all student admissions, document verification, and fee ledger status across branches
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Branch Filter (Super Admin Only) */}
          {isSuperAdmin && (
            <select
              value={selectedBranchFilter}
              onChange={(e) => setSelectedBranchFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 cursor-pointer focus:outline-none"
            >
              <option value="All Branches">All Branches</option>
              {branchNames.map((bName) => (
                <option key={bName} value={bName}>
                  {bName}
                </option>
              ))}
            </select>
          )}

          {/* Import */}
          {canCreateAdmission && (
            <button
              onClick={() => setShowImportModal(true)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <Upload className="h-4 w-4 text-slate-500" />
              <span>Import</span>
            </button>
          )}

          {/* Export */}
          {canExportAdmissions && (
            <button
              onClick={() => {
                if (filteredAdmissions.length === 0) {
                  toast.info("No admissions to export");
                  return;
                }
                const headers = [
                  "Admission No",
                  "Student Name",
                  "Mobile",
                  "Email",
                  "Course",
                  "Batch",
                  "Branch",
                  "Admission Date",
                  "Total Fee",
                  "Paid Fee",
                  "Pending Fee",
                  "Fee Status",
                  "Doc Status",
                  "Admission Status",
                  "Counselor",
                ];
                const escapeCsv = (val: unknown) => {
                  const s = String(val ?? "");
                  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
                };
                const csvRows = [
                  headers.join(","),
                  ...filteredAdmissions.map((a) =>
                    [
                      a.admissionNo,
                      a.studentName,
                      a.mobile,
                      a.email,
                      a.course,
                      a.batch,
                      a.branch,
                      a.admissionDate,
                      a.totalFee,
                      a.paidAmount,
                      a.pendingAmount,
                      a.feeStatus,
                      a.documentStatus,
                      a.status,
                      a.assignedCounselor,
                    ]
                      .map(escapeCsv)
                      .join(",")
                  ),
                ];
                const blob = new Blob([csvRows.join("\n")], { type: "text/csv;charset=utf-8;" });
                const url = URL.createObjectURL(blob);
                const link = document.createElement("a");
                link.href = url;
                link.download = `admissions_export_${new Date().toISOString().split("T")[0]}.csv`;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                URL.revokeObjectURL(url);
                toast.success(`Exported ${filteredAdmissions.length} admission(s) to CSV`);
              }}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <Download className="h-4 w-4 text-slate-500" />
              <span>Export</span>
            </button>
          )}

          {/* Add Admission CTA */}
          {canCreateAdmission && (
            <button
              onClick={() => setShowWizardModal(true)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#635BDB] text-xs font-bold text-white shadow-xs hover:bg-[#5148C7] active:scale-95 transition-all cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Add Admission</span>
            </button>
          )}
        </div>
      </div>

      {/* 6 KPI Stat Cards */}
      {(() => {
        const total = branchScopedAdmissions.length;
        const regFeePending = branchScopedAdmissions.filter((a) => a.feeStatus === "Pending" || a.feeStatus === "Partial").length;
        const docPending = branchScopedAdmissions.filter((a) => a.status === "Documents Pending" || a.documentStatus === "Pending").length;
        const completed = branchScopedAdmissions.filter((a) => a.status === "Completed").length;

        const cards = [
          { title: "Total Admissions", val: total.toString(), sub: "Active enrollments", icon: GraduationCap, color: "text-blue-600", bg: "bg-blue-50" },
          { title: "Today's Admissions", val: "0", sub: "Added today", icon: Calendar, color: "text-emerald-600", bg: "bg-emerald-50" },
          { title: "Reg Fee Pending", val: regFeePending.toString(), sub: "Awaiting fee", icon: IndianRupee, color: "text-amber-600", bg: "bg-amber-50" },
          { title: "Document Pending", val: docPending.toString(), sub: "Missing certificates", icon: FileText, color: "text-purple-600", bg: "bg-purple-50" },
          { title: "Completed Admissions", val: completed.toString(), sub: "Student ID generated", icon: CheckCircle2, color: "text-teal-600", bg: "bg-teal-50" },
          { title: "Conversion Rate", val: total > 0 ? "100%" : "0%", sub: "Lead to Admission", icon: TrendingUp, color: "text-indigo-600", bg: "bg-indigo-50" },
        ];

        return (
          <div className="shrink-0 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-2.5">
            {cards.map((card, i) => {
              const Icon = card.icon;
              return (
                <div key={i} className="bg-white rounded-xl px-3.5 py-2.5 border border-slate-200/80 shadow-2xs hover:shadow-xs transition-shadow flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[11px] font-semibold text-slate-500 truncate">{card.title}</span>
                    <div className={`h-6.5 w-6.5 rounded-lg ${card.bg} ${card.color} flex items-center justify-center shrink-0`}>
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                  </div>
                  <div>
                    <p className="text-lg sm:text-xl font-black text-slate-900 tracking-tight leading-none mb-1">{card.val}</p>
                    <span className="text-[10px] text-slate-400 font-medium truncate block">{card.sub}</span>
                  </div>
                </div>
              );
            })}
          </div>
        );
      })()}

      {/* Status Tabs with Counts */}
      <div className="shrink-0 flex items-center gap-1.5 bg-white p-1.5 sm:p-2 rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
        {[
          "All",
          "New",
          "Registration Fee",
          "In Progress",
          "Documents Pending",
          "Approved",
          "Completed",
          "Cancelled",
        ].map((status) => {
          const count = (tabCounts as any)[status] || 0;
          const isActive = selectedStatusTab === status;
          return (
            <button
              key={status}
              onClick={() => setSelectedStatusTab(status)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${isActive
                ? "bg-[#635BDB] text-white shadow-xs"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
            >
              <span>{status}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${isActive ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                  }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search & Filter Controls */}
      <div className="shrink-0 flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3 sm:p-3.5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="relative w-full sm:max-w-md">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Admission No, Student Name, Mobile, Email..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-xs text-slate-800 placeholder-slate-400 focus:bg-white focus:border-indigo-500 focus:outline-none"
          />
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
          <select
            value={selectedCourseFilter}
            onChange={(e) => setSelectedCourseFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none"
          >
            <option value="All">All Courses</option>
            {masterCourses.map((c: any) => (
              <option key={c.id || c.name} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>

          <button
            onClick={() => toast.info("Opening Advanced Filters Drawer")}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-2xs"
          >
            <Filter className="h-4 w-4 text-blue-600" />
            <span>Advanced Filters</span>
          </button>
        </div>
      </div>

      {/* Admissions Data Table */}
      <div className="flex-1 min-h-0 bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs flex flex-col">
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-auto min-w-0">
          <table className="w-full text-left text-xs min-w-[850px]">
            <thead className="sticky top-0 z-10 bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-200 shadow-xs">
              <tr>
                <th className="p-4">Admission No</th>
                <th className="p-4">Student</th>
                <th className="p-4">Mobile</th>
                <th className="p-4">Course & Batch</th>
                <th className="p-4">Admission Date</th>
                <th className="p-4">Fee Status</th>
                <th className="p-4">Doc Status</th>
                <th className="p-4">Admission Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredAdmissions.map((adm, idx) => (
                <tr
                  key={getCanonicalAdmissionKey(adm) || `adm-row-${adm.id || idx}`}
                  onClick={() => handleOpenAdmissionWorkspace(adm)}
                  className="hover:bg-slate-50/80 cursor-pointer transition-colors group"
                >
                  <td className="p-4 font-mono font-bold text-[#635BDB] group-hover:underline">
                    {adm.admissionNo}
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-2.5">
                      <UserAvatar
                        src={adm.photoUrl}
                        name={adm.studentName}
                        className="h-8 w-8 rounded-full object-cover ring-1 ring-slate-200"
                      />
                      <div>
                        <p className="font-bold text-slate-800">{adm.studentName}</p>
                        <p className="text-[10px] text-slate-400">{adm.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 font-medium text-slate-700">{adm.mobile}</td>
                  <td className="p-4">
                    <p className="font-bold text-slate-800">{adm.course}</p>
                    <p className="text-[10px] text-slate-500">{adm.batch}</p>
                  </td>
                  <td className="p-4 text-slate-600 font-medium">{adm.admissionDate}</td>
                  <td className="p-4">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${adm.feeStatus === "Paid"
                        ? "bg-emerald-100 text-emerald-800"
                        : adm.feeStatus === "Partial"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-rose-100 text-rose-800"
                        }`}
                    >
                      {adm.feeStatus} (₹{adm.paidAmount.toLocaleString("en-IN")})
                    </span>
                  </td>
                  <td className="p-4">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${adm.documentStatus === "Verified"
                        ? "bg-emerald-100 text-emerald-800"
                        : adm.documentStatus === "Rejected"
                          ? "bg-rose-100 text-rose-800"
                          : adm.documentStatus === "Uploaded"
                            ? "bg-blue-100 text-blue-800"
                            : adm.documentStatus === "Partially Verified"
                              ? "bg-purple-100 text-purple-800"
                              : "bg-slate-100 text-slate-600"
                        }`}
                    >
                      {adm.documentStatus}
                    </span>
                  </td>
                  <td className="p-4">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${adm.status === "Completed"
                        ? "bg-emerald-50 text-emerald-800 border-emerald-200/80"
                        : adm.status === "Approved"
                          ? "bg-purple-50 text-purple-800 border-purple-200/80"
                          : adm.status === "Cancelled"
                            ? "bg-rose-50 text-rose-800 border-rose-200/80"
                            : adm.status === "Documents Pending" || adm.status === "Registration Fee" || adm.status === "In Progress"
                              ? "bg-amber-50 text-amber-800 border-amber-200/80"
                              : "bg-indigo-50 text-indigo-800 border-indigo-200/80"
                        }`}
                    >
                      {adm.status}
                    </span>
                    {adm.studentId && (
                      <p className="text-[10px] font-mono text-emerald-700 font-bold mt-1">
                        {adm.studentId}
                      </p>
                    )}
                  </td>
                  <td className="p-4 text-right" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-1.5">
                      {/* Direct Convert to Student Button or Status Pill */}
                      {adm.status === "Cancelled" ? (
                        <span
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg whitespace-nowrap"
                          title="Cancelled Application"
                        >
                          <XCircle className="h-3.5 w-3.5 text-rose-600" />
                          <span>Cancelled</span>
                        </span>
                      ) : !adm.studentId && adm.status !== "Completed" ? (
                        canApproveAdmission ? (
                          <button
                            onClick={() => handleConvertToStudent(adm)}
                            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 rounded-xl shadow-xs hover:shadow transition-all cursor-pointer whitespace-nowrap"
                            title="Convert to Enrolled Student"
                          >
                            <GraduationCap className="h-3.5 w-3.5" />
                            <span>Convert to Student</span>
                          </button>
                        ) : (
                          <span className="inline-flex items-center px-2 py-1 text-[10px] font-semibold text-slate-500 bg-slate-100 rounded-lg">
                            Pending Approval
                          </span>
                        )
                      ) : (
                        <span
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg whitespace-nowrap"
                          title="Enrolled Student"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          <span>Enrolled ({adm.studentId || "Student"})</span>
                        </span>
                      )}

                      {/* View Workspace */}
                      <button
                        onClick={() => handleOpenAdmissionWorkspace(adm)}
                        className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-slate-100 rounded-lg"
                        title="View Workspace"
                      >
                        <Eye className="h-4 w-4" />
                      </button>

                      {/* Collect Fee (only if not cancelled and permitted) */}
                      {canCollectFee && adm.status !== "Cancelled" && (
                        <button
                          onClick={() => setSelectedAdmissionForFee(adm)}
                          className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-slate-100 rounded-lg"
                          title="Collect Fee"
                        >
                          <IndianRupee className="h-4 w-4" />
                        </button>
                      )}

                      {/* Print Form */}
                      {canPrintAdmission && (
                        <button
                          onClick={() => toast.info(`Printing form for ${adm.admissionNo}`)}
                          className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg"
                          title="Print Form"
                        >
                          <Printer className="h-4 w-4" />
                        </button>
                      )}

                      {/* Cancel Admission Action (for active admissions) */}
                      {canCancelAdmission && adm.status !== "Cancelled" && (
                        <button
                          onClick={() => {
                            setSelectedAdmissionForCancel(adm);
                            setTableCancelCategory("Candidate Enrolled Elsewhere");
                            setTableCancelRemarks("");
                            setTableCancelAgreed(false);
                          }}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-slate-100 rounded-lg"
                          title="Cancel Admission"
                        >
                          <XCircle className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Collect Fee Modal */}
      {selectedAdmissionForFee && (
        <CollectFeeModal
          admission={selectedAdmissionForFee}
          onClose={() => setSelectedAdmissionForFee(null)}
          onSuccess={handleUpdateAdmission}
        />
      )}

      {/* 6-Step Admission Creation Wizard Modal */}
      {showWizardModal && (
        <AdmissionWizardModal
          onClose={() => setShowWizardModal(false)}
          onSave={async (newAdm) => {
            // Update state immediately
            setAdmissionsList((prev) => [newAdm, ...prev]);

            // Save to localStorage as a fallback
            try {
              const stored = JSON.parse(localStorage.getItem("system_admissions_list") || "[]");
              localStorage.setItem("system_admissions_list", JSON.stringify([newAdm, ...stored]));
            } catch (e) {
              console.error("Local storage sync error:", e);
            }

            // POST to backend API
            try {
              const token = useCRMStore.getState().token;
              const headers: Record<string, string> = {
                "Content-Type": "application/json",
              };
              if (token) {
                headers["Authorization"] = `Bearer ${token}`;
              }
              const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/admissions`, {
                method: "POST",
                headers,
                body: JSON.stringify(newAdm),
              });
              if (res.ok) {
                const json = await res.json();
                if (json && json.success && json.data) {
                  // Replace with database-enriched record
                  setAdmissionsList((prev) =>
                    prev.map((item) => (item.id === newAdm.id ? json.data : item))
                  );
                  const stored = JSON.parse(localStorage.getItem("system_admissions_list") || "[]");
                  const updatedStored = stored.map((item: any) =>
                    item.id === newAdm.id ? json.data : item
                  );
                  localStorage.setItem("system_admissions_list", JSON.stringify(updatedStored));
                  toast.success(`Admission ${json.data.admissionNo} synced with server successfully!`);
                  return;
                }
              }
              throw new Error("Admission POST returned status " + res.status);
            } catch (err) {
              console.warn("Backend admission save failed, running locally:", err);
            }
          }}
        />
      )}

      {/* Cancel Admission Modal with Structured Audit Trail */}
      {selectedAdmissionForCancel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md p-6 space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <XCircle className="h-4.5 w-4.5 text-rose-600" /> Cancel Admission Application
              </h3>
              <button
                onClick={() => setSelectedAdmissionForCancel(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer rounded-lg p-1 hover:bg-slate-100 transition-colors"
              >
                <XCircle className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-[11px] text-amber-900 font-medium">
                <strong>Audit Compliance:</strong> Cancelling an admission stops processing while retaining all historical fee receipts, student data, and activity audit logs permanently in the database.
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                Confirm cancellation for <span className="font-bold text-slate-900">{selectedAdmissionForCancel.studentName}</span> ({selectedAdmissionForCancel.admissionNo}):
              </p>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Reason Category</label>
                <select
                  value={tableCancelCategory}
                  onChange={(e) => setTableCancelCategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-800 font-semibold focus:outline-none focus:border-rose-500"
                >
                  <option value="Candidate Enrolled Elsewhere">Candidate Enrolled Elsewhere</option>
                  <option value="Financial Constraints / Affordability">Financial Constraints / Affordability</option>
                  <option value="Desired Course / Batch Timing Unavailable">Desired Course / Batch Timing Unavailable</option>
                  <option value="Candidate Requested Application Withdrawal">Candidate Requested Application Withdrawal</option>
                  <option value="Duplicate Admission Application">Duplicate Admission Application</option>
                  <option value="Other Administrative Reasons">Other Administrative Reasons</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Detailed Audit Remarks</label>
                <textarea
                  rows={3}
                  placeholder="Provide audit notes and cancellation explanation..."
                  value={tableCancelRemarks}
                  onChange={(e) => setTableCancelRemarks(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-rose-500 font-medium"
                />
              </div>

              <label className="flex items-start gap-2 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={tableCancelAgreed}
                  onChange={(e) => setTableCancelAgreed(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-rose-600 focus:ring-rose-500"
                />
                <span className="text-[11px] text-slate-600 leading-tight">
                  I confirm that this admission is to be cancelled. I understand that this record will be retained permanently in audit history.
                </span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSelectedAdmissionForCancel(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                Keep Active
              </button>
              <button
                type="button"
                onClick={handleConfirmTableCancel}
                disabled={!tableCancelAgreed}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-md cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Confirm Cancellation
              </button>
            </div>
          </div>
        </div>
      )}
      <ImportAdmissionsModal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        onImported={(importedRecords) => {
          setAdmissionsList((prev) => {
            const updated = deduplicateAdmissions([...importedRecords, ...prev]);
            if (typeof window !== "undefined") {
              localStorage.setItem("system_admissions_list", JSON.stringify(updated));
              window.dispatchEvent(new Event("admissions_updated"));
            }
            return updated;
          });
        }}
      />
    </div>
  );
}
