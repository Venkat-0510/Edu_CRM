"use client";

import { CounselingRecord } from "@/mock/counseling-mock";
import { getCourseFeeFromMasters } from "@/lib/academic-masters-utils";

export function getCanonicalCounselingId(item?: any, lead?: any): string {
  const candidateNum = lead?.leadNumber || lead?.leadId || item?.leadNumber || item?.leadId;
  if (candidateNum) {
    const raw = String(candidateNum)
      .replace(/^LEAD-(BULK-)?/i, "")
      .replace(/^LEAD-?/i, "")
      .replace(/^ld-?/i, "")
      .replace(/^cns-?/i, "")
      .trim();
    if (raw && !/^[0-9a-f]{8}-[0-9a-f]{4}/i.test(raw)) {
      return `CNS-${raw}`;
    }
  }

  // If item or lead already has a valid CNS ID
  const existingCnsId = item?.counselingId || lead?.counselingId;
  if (existingCnsId && /^CNS-[A-Za-z0-9_-]+$/i.test(existingCnsId) && !existingCnsId.toLowerCase().includes("undefined")) {
    const cleanExisting = existingCnsId.replace(/^CNS-?/i, "");
    if (candidateNum) {
      const raw = String(candidateNum).replace(/^LEAD-(BULK-)?/i, "").replace(/^LEAD-?/i, "");
      if (raw && raw !== cleanExisting && !/^[0-9a-f]{8}-[0-9a-f]{4}/i.test(raw)) {
        return `CNS-${raw}`;
      }
    }
    return existingCnsId;
  }

  const rawId = String(item?.id || lead?.id || "1001")
    .replace(/^cns-?/i, "")
    .replace(/^lead-bulk-?/i, "")
    .replace(/^lead-?/i, "")
    .trim();
  if (rawId && !/^[0-9a-f]{8}-[0-9a-f]{4}/i.test(rawId)) {
    return `CNS-${rawId}`;
  }
  if (/^[0-9a-f]{8}-[0-9a-f]{4}/i.test(rawId)) {
    const parts = rawId.split("-");
    const last = parts[parts.length - 1];
    const digits = last.replace(/\D/g, "");
    return `CNS-${digits.slice(0, 4) || last.slice(0, 4).toUpperCase()}`;
  }
  return "CNS-1001";
}

export function ensureAdmissionRecord(c: CounselingRecord) {
  if (typeof window === "undefined" || !c) return "";
  const cName = (c.studentName || "").trim().toLowerCase();
  const cMobile = (c.mobile || "").replace(/[^\d]/g, "");
  // Do not process ghost candidate with no name and no mobile
  if (!cName && (!cMobile || cMobile.length < 7)) return "";

  try {
    const existingAdmissions: any[] = JSON.parse(localStorage.getItem("system_admissions_list") || "[]");
    const cLeadId = c.leadId || c.id;
    const cId = c.id;
    const targetBranch = c.branch && c.branch !== "Bangalore Main Branch" ? c.branch : "V-TECH SOLUTIONS";

    const matchIndex = existingAdmissions.findIndex((a: any) => {
      const aLeadId = a.leadId || a.id;
      const aId = a.id;
      const aName = (a.studentName || a.name || "").trim().toLowerCase();
      const aMobile = (a.mobile || "").replace(/[^\d]/g, "");
      return (
        (cLeadId && aLeadId === cLeadId) ||
        (cId && aId === cId) ||
        (cName && aName && cName === aName) ||
        (cMobile && aMobile && cMobile.length >= 7 && cMobile === aMobile)
      );
    });

    const storedLeads: any[] = JSON.parse(localStorage.getItem("system_leads_list") || "[]");
    const matchingLead = storedLeads.find((l: any) => {
      const lId = l.id ? String(l.id).trim() : "";
      const lLeadId = l.leadId ? String(l.leadId).trim() : "";
      const lMobile = (l.mobile || "").replace(/[^\d]/g, "");
      const lName = (l.studentName || l.name || "").trim().toLowerCase();
      return (
        (cLeadId && (lId === cLeadId || lLeadId === cLeadId)) ||
        (cId && (lId === cId || lLeadId === cId)) ||
        (cMobile && lMobile && cMobile.length >= 7 && cMobile === lMobile) ||
        (cName && lName && cName === lName)
      );
    });

    const storedCourses: any[] = JSON.parse(localStorage.getItem("system_courses_list") || "[]");
    const targetCourse = (c.interestedCourse || (c as any).course || matchingLead?.interestedCourse || matchingLead?.course || "").trim().toLowerCase();
    const matchedCourse = storedCourses.find((crs: any) => {
      const crsName = (crs.name || "").trim().toLowerCase();
      const crsCode = (crs.code || "").trim().toLowerCase();
      return crsName && targetCourse && (crsName === targetCourse || crsName.includes(targetCourse) || targetCourse.includes(crsName) || crsCode === targetCourse);
    });

    const effectiveFatherName =
      (c as any).fatherName && (c as any).fatherName !== "Father Name" && (c as any).fatherName !== "-"
        ? (c as any).fatherName
        : matchingLead?.fatherName && matchingLead.fatherName !== "Father Name" && matchingLead.fatherName !== "-"
        ? matchingLead.fatherName
        : matchingLead?.parentName && matchingLead.parentName !== "Parent" && matchingLead.parentName !== "-"
        ? matchingLead.parentName
        : (c.parentDiscussion as any)?.fatherName && (c.parentDiscussion as any).fatherName !== "Father Name" && (c.parentDiscussion as any).fatherName !== "-"
        ? (c.parentDiscussion as any).fatherName
        : c.parentDiscussion?.parentName && c.parentDiscussion.parentName !== "Parent" && c.parentDiscussion.parentName !== "-"
        ? c.parentDiscussion.parentName
        : "-";

    const effectiveMotherName =
      (c as any).motherName && (c as any).motherName !== "Mother Name" && (c as any).motherName !== "-"
        ? (c as any).motherName
        : matchingLead?.motherName && matchingLead.motherName !== "Mother Name" && matchingLead.motherName !== "-"
        ? matchingLead.motherName
        : (c.parentDiscussion as any)?.motherName && (c.parentDiscussion as any).motherName !== "Mother Name" && (c.parentDiscussion as any).motherName !== "-"
        ? (c.parentDiscussion as any).motherName
        : "-";

    const effectiveAddress =
      c.address && c.address !== "-"
        ? c.address
        : matchingLead?.address && matchingLead.address !== "-"
        ? matchingLead.address
        : "-";

    const effectiveQualification =
      c.academicProfile?.qualification && c.academicProfile.qualification !== "-"
        ? c.academicProfile.qualification
        : matchingLead?.highestQualification || matchingLead?.qualification || "-";

    const effectiveBoard =
      c.academicProfile?.boardOrUniversity && c.academicProfile.boardOrUniversity !== "-"
        ? c.academicProfile.boardOrUniversity
        : matchingLead?.boardUniversity || matchingLead?.board || "-";

    const effectivePassingYear =
      c.academicProfile?.passingYear && c.academicProfile.passingYear !== "-"
        ? c.academicProfile.passingYear
        : matchingLead?.passingYear || "-";

    const effectivePercentage =
      c.academicProfile?.percentageOrCGPA && c.academicProfile.percentageOrCGPA !== "-"
        ? c.academicProfile.percentageOrCGPA
        : matchingLead?.percentage || "-";

    const effectiveSpecialization =
      (c as any).specialization && (c as any).specialization !== "-"
        ? (c as any).specialization
        : matchingLead?.specialization || "-";

    const effectiveBatch =
      (c as any).batch && (c as any).batch !== "-"
        ? (c as any).batch
        : matchingLead?.batch || matchingLead?.preferredBatch || "-";

    const effectiveAcademicYear =
      (c as any).academicYear && (c as any).academicYear !== "-"
        ? (c as any).academicYear
        : matchingLead?.academicYear || matchedCourse?.academicYear || "-";

    const effectiveProgramType =
      (c as any).programType || (c as any).program || matchingLead?.program || matchedCourse?.programType || matchedCourse?.program || "-";

    if (matchIndex >= 0) {
      const existing = existingAdmissions[matchIndex];
      let updated = false;
      if (!existing.branch || existing.branch === "Bangalore Main Branch" || existing.branch !== targetBranch) {
        existing.branch = targetBranch;
        updated = true;
      }
      if ((!existing.fatherName || existing.fatherName === "Father Name" || existing.fatherName === "-") && effectiveFatherName !== "-") {
        existing.fatherName = effectiveFatherName;
        updated = true;
      }
      if ((!existing.motherName || existing.motherName === "Mother Name" || existing.motherName === "-") && effectiveMotherName !== "-") {
        existing.motherName = effectiveMotherName;
        updated = true;
      }
      if ((!existing.address || existing.address === "-") && effectiveAddress !== "-") {
        existing.address = effectiveAddress;
        updated = true;
      }
      if ((!existing.qualification || existing.qualification === "-") && effectiveQualification !== "-") {
        existing.qualification = effectiveQualification;
        updated = true;
      }
      if ((!existing.board || existing.board === "-") && effectiveBoard !== "-") {
        existing.board = effectiveBoard;
        updated = true;
      }
      if ((!existing.passingYear || existing.passingYear === "-") && effectivePassingYear !== "-") {
        existing.passingYear = effectivePassingYear;
        updated = true;
      }
      if ((!existing.percentage || existing.percentage === "-") && effectivePercentage !== "-") {
        existing.percentage = effectivePercentage;
        updated = true;
      }
      if ((!existing.specialization || existing.specialization === "-") && effectiveSpecialization !== "-") {
        existing.specialization = effectiveSpecialization;
        updated = true;
      }
      if ((!existing.academicYear || existing.academicYear === "-") && effectiveAcademicYear !== "-") {
        existing.academicYear = effectiveAcademicYear;
        updated = true;
      }
      if ((!existing.batch || existing.batch === "-") && effectiveBatch !== "-") {
        existing.batch = effectiveBatch;
        updated = true;
      }
      if ((!existing.city || existing.city === "-") && ((c as any).city || matchingLead?.city)) {
        existing.city = (c as any).city || matchingLead?.city;
        updated = true;
      }
      if ((!existing.state || existing.state === "-") && ((c as any).state || matchingLead?.state)) {
        existing.state = (c as any).state || matchingLead?.state;
        updated = true;
      }
      if ((!existing.pincode || existing.pincode === "-") && ((c as any).pincode || matchingLead?.pincode)) {
        existing.pincode = (c as any).pincode || matchingLead?.pincode;
        updated = true;
      }
      if ((!existing.programType || existing.programType === "-") && effectiveProgramType !== "-") {
        existing.programType = effectiveProgramType;
        updated = true;
      }
      if (updated) {
        existingAdmissions[matchIndex] = existing;
        localStorage.setItem("system_admissions_list", JSON.stringify(existingAdmissions));
        setTimeout(() => {
          window.dispatchEvent(new Event("admissions_updated"));
        }, 0);
      }
      try {
        const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
        const authHeaders: Record<string, string> = { "Content-Type": "application/json" };
        if (token) authHeaders["Authorization"] = `Bearer ${token}`;
        fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/admissions`, {
          method: "POST",
          headers: authHeaders,
          body: JSON.stringify(existing),
        }).catch(() => null);
      } catch (e) {}
      return existing.admissionNo;
    }

    const masterCourseFee = getCourseFeeFromMasters(c.interestedCourse);
    const courseFeeVal = masterCourseFee > 0
      ? masterCourseFee
      : (c.feeDiscussion?.courseFee && c.feeDiscussion.courseFee !== 240000 && c.feeDiscussion.courseFee !== 200000
          ? c.feeDiscussion.courseFee
          : 0);
    const discountVal = courseFeeVal > 0 ? (c.feeDiscussion?.discount || 0) : 0;
    const scholarshipVal = courseFeeVal > 0 ? (c.feeDiscussion?.scholarshipOffered || 0) : 0;
    const totalFeeVal = Math.max(0, courseFeeVal - discountVal - scholarshipVal);
    const paidAmountVal = 0;
    const pendingAmountVal = totalFeeVal;
    const remainingInstallmentVal = totalFeeVal > 0 ? Math.ceil(totalFeeVal / 2) : 0;
    const admNo = `ADM-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    const newAdmission = {
      id: `adm-${c.id || Date.now()}`,
      admissionNo: admNo,
      leadId: c.leadId || c.id,
      studentName: c.studentName || matchingLead?.studentName || "Student",
      fatherName: effectiveFatherName,
      motherName: effectiveMotherName,
      photoUrl: c.photoUrl || matchingLead?.photoUrl || "",
      mobile: c.mobile || matchingLead?.mobile || "-",
      whatsapp: c.whatsapp || c.mobile || matchingLead?.whatsapp || matchingLead?.mobile || "-",
      email: c.email || matchingLead?.email || "-",
      gender: (c as any).gender || matchingLead?.gender || "-",
      dob: (c as any).dob || (c as any).dateOfBirth || matchingLead?.dateOfBirth || "-",
      address: effectiveAddress,
      city: (c as any).city || matchingLead?.city || "-",
      state: (c as any).state || matchingLead?.state || "-",
      pincode: (c as any).pincode || matchingLead?.pincode || "-",
      qualification: effectiveQualification,
      board: effectiveBoard,
      passingYear: effectivePassingYear,
      percentage: effectivePercentage,
      course: c.interestedCourse || matchingLead?.interestedCourse || matchingLead?.course || "-",
      specialization: effectiveSpecialization,
      batch: effectiveBatch,
      academicYear: effectiveAcademicYear,
      programType: effectiveProgramType,
      medium: (c as any).medium || matchedCourse?.medium || "English",
      duration: (c as any).duration || matchedCourse?.duration || "-",
      joiningDate: new Date().toISOString().split("T")[0],
      classTiming: (c as any).classTiming || matchedCourse?.classTiming || "-",
      branch: targetBranch,
      admissionDate: new Date().toISOString().split("T")[0],
      admissionType: "Regular",
      leadSource: c.leadSource || "Counseling Conversion",
      status: "New",
      assignedExecutive: "Admin Staff",
      assignedCounselor: c.counselor,
      priority: "Medium",
      remarks: c.counselingNotes?.counselorRemarks || "Counseling completed. Candidate ready for enrollment.",
      registrationFee: courseFeeVal > 0 ? (c.feeDiscussion?.registrationFee || 0) : 0,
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
      currentStage: 1,
      timeline: [],
      activityLogs: [
        {
          id: `act-${Date.now()}`,
          user: c.counselor || "Counselor",
          action: "Generated admission application from completed counseling",
          date: new Date().toLocaleDateString("en-GB"),
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          ipAddress: "192.168.1.20"
        }
      ]
    };

    localStorage.setItem("system_admissions_list", JSON.stringify([newAdmission, ...existingAdmissions]));

    // Sync with backend API
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      const authHeaders: Record<string, string> = { "Content-Type": "application/json" };
      if (token) authHeaders["Authorization"] = `Bearer ${token}`;

      fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/admissions`, {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify(newAdmission),
      }).catch(() => null);

      if (cLeadId) {
        fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/leads/${cLeadId}/complete-counseling`, {
          method: "POST",
          headers: authHeaders,
          body: JSON.stringify({
            status: "Admission Ready",
            nextAction: "Convert to Admission",
            outcome: c.outcome || "Highly Interested",
            recommendation: c.recommendation || "Strongly Recommend",
            counselor: c.counselor || "Ram s",
            remarks: c.counselingNotes?.counselorRemarks || "Counseling completed. Candidate ready for admission enrollment.",
            feeDiscussion: c.feeDiscussion,
            branch: targetBranch,
          }),
        }).catch(() => null);

        fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/leads/${cLeadId}`, {
          method: "PUT",
          headers: authHeaders,
          body: JSON.stringify({
            status: "Admission Ready",
            counselor: c.counselor || "Ram s",
            assignedTo: c.counselor || "Ram s",
            remarks: c.counselingNotes?.counselorRemarks || "Counseling completed. Candidate ready for admission enrollment.",
          }),
        }).catch(() => null);
      }
    } catch (e) {}

    // Also update system_counseling_list so this candidate is always present as Admission Ready
    try {
      const storedCns: any[] = JSON.parse(localStorage.getItem("system_counseling_list") || "[]");
      let cnsFound = false;
      const updatedCns = storedCns.map((item: any) => {
        if (
          item.id === c.id ||
          item.leadId === c.leadId ||
          (cName && item.studentName && item.studentName.toLowerCase() === cName)
        ) {
          const isScheduled =
            item.status === "Today's Sessions" ||
            item.status === "Upcoming" ||
            item.status === "Missed" ||
            item.leadStatus === "Counseling Scheduled";

          if (isScheduled && !item.isCounselingCompleted) {
            return item;
          }

          cnsFound = true;
          return {
            ...item,
            counselingId: getCanonicalCounselingId(item, c),
            status: "Admission Ready",
            branch: targetBranch,
            nextAction: "Convert to Admission",
            outcome: "Highly Interested",
            isCounselingCompleted: true,
          };
        }
        return item;
      });
      if (!cnsFound && cName) {
        const resolvedCnsId = getCanonicalCounselingId(c, matchingLead);
        updatedCns.unshift({
          ...c,
          id: c.id && String(c.id).startsWith("cns-") ? c.id : `cns-${c.id || cLeadId || Date.now()}`,
          counselingId: resolvedCnsId,
          leadId: cLeadId || c.leadId || "-",
          studentName: c.studentName,
          mobile: c.mobile || "-",
          interestedCourse: c.interestedCourse || (c as any).course || "General Inquiry",
          sessionDate: (c as any).sessionDate || (c as any).counselingDate || new Date().toISOString().split("T")[0],
          sessionTime: (c as any).sessionTime || (c as any).counselingTime || "10:30 AM",
          sessionType: (c as any).sessionType || (c as any).counselingMode || "Campus Visit",
          status: "Admission Ready",
          branch: targetBranch,
          nextAction: "Convert to Admission",
          outcome: "Highly Interested",
        });
      }
      localStorage.setItem("system_counseling_list", JSON.stringify(updatedCns));
      setTimeout(() => {
        window.dispatchEvent(new Event("counseling_updated"));
      }, 0);
    } catch (e) {}

    // Also update system_leads_list
    try {
      const storedLeads = JSON.parse(localStorage.getItem("system_leads_list") || "[]");
      const updatedLeads = storedLeads.map((ld: any) => {
        if (ld.id === cLeadId || ld.leadId === cLeadId || (cName && ld.studentName && ld.studentName.toLowerCase() === cName)) {
          return {
            ...ld,
            status: "Admission Ready",
            leadStatus: "Admission Ready",
            counselingStatus: "Admission Ready",
            branch: targetBranch,
            admissionNo: admNo,
          };
        }
        return ld;
      });
      localStorage.setItem("system_leads_list", JSON.stringify(updatedLeads));
    } catch (e) {}

    // Also update crm_reassigned_status_map
    try {
      const statusMap = JSON.parse(localStorage.getItem("crm_reassigned_status_map") || "{}");
      if (c.id) statusMap[c.id] = "Admission Ready";
      if (c.leadId) statusMap[c.leadId] = "Admission Ready";
      localStorage.setItem("crm_reassigned_status_map", JSON.stringify(statusMap));
    } catch (e) {}

    setTimeout(() => {
      window.dispatchEvent(new Event("admissions_updated"));
      window.dispatchEvent(new Event("leads_updated"));
    }, 0);
    return admNo;
  } catch (err) {
    console.error("ensureAdmissionRecord error:", err);
    return "";
  }
}
