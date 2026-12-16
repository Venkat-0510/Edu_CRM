"use client";

import React, { useState, useRef } from "react";
import {
  ArrowLeft,
  X,
  User,
  GraduationCap,
  BookOpen,
  CreditCard,
  FileText,
  Clock,
  History,
  CheckCircle2,
  AlertCircle,
  Upload,
  Download,
  Eye,
  XCircle,
  Printer,
  Plus,
  ShieldCheck,
  Building,
  Phone,
  Mail,
  MapPin,
  Calendar,
  IndianRupee,
  Sparkles,
  Award,
  Check,
  FileCheck
} from "lucide-react";
import { getAuthHeaders } from "@/lib/api-client";
import {
  AdmissionRecord,
  DocumentChecklistItem,
  getDocumentUploadStatus,
  getDocumentVerificationStatus,
} from "@/mock/admission-mock";
import { toast } from "sonner";
import { CRMLifecycleStepper } from "@/components/common/crm-lifecycle-stepper";
import { getCourseFeeFromMasters } from "@/lib/academic-masters-utils";
import { useCRMStore } from "@/store/use-crm-store";
import { hasActionPermission } from "@/lib/use-permissions";
import { UserAvatar } from "@/components/common/user-avatar";

export const DEFAULT_ADMISSION_DOCUMENTS: DocumentChecklistItem[] = [
  {
    id: "doc-10th",
    name: "10th Standard Marks Card",
    type: "Marksheet",
    required: true,
    status: "Pending",
    uploadStatus: "Pending",
    verificationStatus: "Pending",
  },
  {
    id: "doc-12th",
    name: "12th Standard / Diploma Marks Card",
    type: "Marksheet",
    required: true,
    status: "Pending",
    uploadStatus: "Pending",
    verificationStatus: "Pending",
  },
  {
    id: "doc-tc",
    name: "Transfer Certificate (TC)",
    type: "Certificate",
    required: true,
    status: "Pending",
    uploadStatus: "Pending",
    verificationStatus: "Pending",
  },
  {
    id: "doc-aadhaar",
    name: "Aadhaar Card / ID Proof",
    type: "ID Proof",
    required: true,
    status: "Pending",
    uploadStatus: "Pending",
    verificationStatus: "Pending",
  },
];

interface AdmissionWorkspaceProps {
  admission: AdmissionRecord;
  onBack: () => void;
  onCollectFee: (admission: AdmissionRecord) => void;
  onUpdateAdmission: (updated: AdmissionRecord) => void;
}

export function AdmissionWorkspace({
  admission,
  onBack,
  onCollectFee,
  onUpdateAdmission,
}: AdmissionWorkspaceProps) {
  const user = useCRMStore((state) => state.user);
  const canCollectFee = hasActionPermission(user, "finance.collect_fee");
  const canApproveAdmission = hasActionPermission(user, "admissions.approve");
  const canGenerateStudent =
    hasActionPermission(user, "admissions.approve") ||
    hasActionPermission(user, "students.create");
  const canPrintAdmission = hasActionPermission(user, "admissions.print_form");
  const canPrintReceipt =
    hasActionPermission(user, "finance.print_receipt") ||
    hasActionPermission(user, "admissions.print_form");
  const canCancelAdmission =
    hasActionPermission(user, "admissions.cancel") ||
    hasActionPermission(user, "admissions.delete");
  const canUploadDoc =
    hasActionPermission(user, "documents.create") ||
    hasActionPermission(user, "documents.edit");
  const canVerifyDoc = hasActionPermission(user, "documents.verify");
  const canRejectDoc = hasActionPermission(user, "documents.reject");

  const [activeTab, setActiveTab] = useState<
    "overview" | "student" | "academic" | "course" | "fee" | "documents" | "timeline" | "logs"
  >("overview");

  // Local state for documents list with separate upload and verification tracking
  const [documents, setDocuments] = useState<DocumentChecklistItem[]>(() => {
    const raw =
      admission.documentsChecklist && admission.documentsChecklist.length > 0
        ? admission.documentsChecklist
        : DEFAULT_ADMISSION_DOCUMENTS;
    return raw.map((d) => ({
      ...d,
      uploadStatus: getDocumentUploadStatus(d),
      verificationStatus: getDocumentVerificationStatus(d),
    }));
  });

  const fileInputsRef = useRef<{ [key: string]: HTMLInputElement | null }>({});
  const [uploadingDocId, setUploadingDocId] = useState<string | null>(null);

  React.useEffect(() => {
    const raw =
      admission.documentsChecklist && admission.documentsChecklist.length > 0
        ? admission.documentsChecklist
        : DEFAULT_ADMISSION_DOCUMENTS;
    setDocuments(
      raw.map((d) => ({
        ...d,
        uploadStatus: getDocumentUploadStatus(d),
        verificationStatus: getDocumentVerificationStatus(d),
      }))
    );
  }, [admission.id, admission.documentsChecklist]);

  // Lookup Master Course Details configured in Academic Masters
  const getMasterCourseDetails = () => {
    if (typeof window === "undefined") return null;
    try {
      const masters = JSON.parse(localStorage.getItem("academic_masters_list") || "[]");
      const found = masters.find((m: any) =>
        m.name.toLowerCase().includes((admission.course || "").toLowerCase()) ||
        (admission.course || "").toLowerCase().includes(m.name.toLowerCase()) ||
        (m.code && m.code.toLowerCase() === (admission.course || "").toLowerCase())
      );
      return found || null;
    } catch (e) {
      return null;
    }
  };
  const masterCourseDetails = getMasterCourseDetails();
  const masterCourseFee = getCourseFeeFromMasters(admission.course);

  // Resolve matching Lead & Counseling records to ensure wizard details are never missing
  const matchingLead = React.useMemo(() => {
    if (typeof window === "undefined") return null;
    try {
      const rawLeads = JSON.parse(localStorage.getItem("system_leads_list") || "[]");
      const cleanPhone = (admission.mobile || "").replace(/[^0-9]/g, "").slice(-10);
      return (
        rawLeads.find(
          (l: any) =>
            (admission.leadId && (String(l.id) === String(admission.leadId) || String(l.leadNumber) === String(admission.leadId))) ||
            (cleanPhone && cleanPhone.length >= 7 && (l.phone || l.mobile || "").replace(/[^0-9]/g, "").slice(-10) === cleanPhone) ||
            (admission.email && l.email && l.email.toLowerCase() === admission.email.toLowerCase()) ||
            (admission.studentName && (l.studentName || l.name || `${l.firstName || ""} ${l.lastName || ""}`).trim().toLowerCase() === admission.studentName.trim().toLowerCase())
        ) || null
      );
    } catch (e) {
      return null;
    }
  }, [admission.id, admission.leadId, admission.mobile, admission.email, admission.studentName]);

  const matchingCounseling = React.useMemo(() => {
    if (typeof window === "undefined") return null;
    try {
      const rawCns = JSON.parse(localStorage.getItem("system_counseling_list") || "[]");
      const cleanPhone = (admission.mobile || "").replace(/[^0-9]/g, "").slice(-10);
      return (
        rawCns.find(
          (c: any) =>
            (cleanPhone && cleanPhone.length >= 7 && (c.mobile || c.phone || "").replace(/[^0-9]/g, "").slice(-10) === cleanPhone) ||
            (admission.leadId && (String(c.leadId) === String(admission.leadId) || String(c.id) === String(admission.leadId))) ||
            (admission.studentName && (c.studentName || c.candidateName || "").toLowerCase().trim() === admission.studentName.toLowerCase().trim())
        ) || null
      );
    } catch (e) {
      return null;
    }
  }, [admission.id, admission.leadId, admission.mobile, admission.studentName]);

  const isDummyName = (val?: string) => !val || val === "Father Name" || val === "Mother Name" || val === "-" || val.trim() === "";

  const resolvedFatherName = !isDummyName(admission.fatherName)
    ? admission.fatherName
    : (!isDummyName((admission as any).parentName)
      ? (admission as any).parentName
      : (!isDummyName(matchingLead?.fatherName)
        ? matchingLead.fatherName
        : (!isDummyName(matchingCounseling?.fatherName)
          ? matchingCounseling.fatherName
          : (!isDummyName(matchingCounseling?.parentDiscussion?.fatherName)
            ? matchingCounseling.parentDiscussion.fatherName
            : (!isDummyName(matchingLead?.parentName) ? matchingLead.parentName : "-")))));

  const resolvedMotherName = !isDummyName(admission.motherName)
    ? admission.motherName
    : (!isDummyName(matchingLead?.motherName)
      ? matchingLead.motherName
      : (!isDummyName(matchingCounseling?.motherName)
        ? matchingCounseling.motherName
        : (!isDummyName(matchingCounseling?.parentDiscussion?.motherName)
          ? matchingCounseling.parentDiscussion.motherName
          : "-")));

  const isInvalid = (val?: string) => !val || val === "-" || val.trim() === "";

  const resolvedAddress = !isInvalid(admission.address)
    ? admission.address
    : (!isInvalid(matchingLead?.address)
      ? matchingLead.address
      : (!isInvalid(matchingLead?.residentialAddress)
        ? matchingLead.residentialAddress
        : (!isInvalid(matchingCounseling?.address)
          ? matchingCounseling.address
          : "")));

  const resolvedCity = !isInvalid(admission.city) ? admission.city : (!isInvalid(matchingLead?.city) ? matchingLead.city : "");
  const resolvedState = !isInvalid(admission.state) ? admission.state : (!isInvalid(matchingLead?.state) ? matchingLead.state : "");
  const resolvedPincode = !isInvalid(admission.pincode) ? admission.pincode : (!isInvalid(matchingLead?.pincode) ? matchingLead.pincode : "");

  const fullAddressText = React.useMemo(() => {
    const parts = [resolvedAddress, resolvedCity, resolvedState].filter(
      (p) => p && p !== "-" && p.trim() !== ""
    );
    if (parts.length === 0) return "-";
    return `${parts.join(", ")}${resolvedPincode && resolvedPincode !== "-" ? ` - ${resolvedPincode}` : ""}`;
  }, [resolvedAddress, resolvedCity, resolvedState, resolvedPincode]);

  const resolvedQualification = !isInvalid(admission.qualification)
    ? admission.qualification
    : (!isInvalid(matchingLead?.qualification)
      ? matchingLead.qualification
      : (!isInvalid(matchingLead?.highestQualification)
        ? matchingLead.highestQualification
        : (!isInvalid(matchingCounseling?.academicProfile?.qualification)
          ? matchingCounseling.academicProfile.qualification
          : "-")));

  const resolvedBoard = !isInvalid(admission.board)
    ? admission.board
    : (!isInvalid(matchingLead?.board)
      ? matchingLead.board
      : (!isInvalid(matchingLead?.boardUniversity)
        ? matchingLead.boardUniversity
        : (!isInvalid(matchingCounseling?.academicProfile?.boardOrUniversity)
          ? matchingCounseling.academicProfile.boardOrUniversity
          : "-")));

  const resolvedPassingYear = !isInvalid(admission.passingYear)
    ? admission.passingYear
    : (!isInvalid(matchingLead?.passingYear)
      ? matchingLead.passingYear
      : (!isInvalid(matchingCounseling?.academicProfile?.passingYear)
        ? matchingCounseling.academicProfile.passingYear
        : "-"));

  const resolvedPercentage = !isInvalid(admission.percentage)
    ? admission.percentage
    : (!isInvalid(matchingLead?.percentage)
      ? matchingLead.percentage
      : (!isInvalid(matchingCounseling?.academicProfile?.percentageOrCGPA)
        ? matchingCounseling.academicProfile.percentageOrCGPA
        : "-"));

  const resolvedSpecialization = !isInvalid(admission.specialization)
    ? admission.specialization
    : (!isInvalid(matchingLead?.specialization)
      ? matchingLead.specialization
      : (!isInvalid(matchingCounseling?.specialization)
        ? matchingCounseling.specialization
        : "-"));

  const resolvedAcademicYear = !isInvalid(admission.academicYear)
    ? admission.academicYear
    : (!isInvalid(matchingLead?.academicYear)
      ? matchingLead.academicYear
      : (!isInvalid(matchingCounseling?.academicYear)
        ? matchingCounseling.academicYear
        : (!isInvalid(masterCourseDetails?.academicYear)
          ? masterCourseDetails.academicYear
          : "-")));

  const resolvedProgramType = !isInvalid(admission.programType)
    ? admission.programType
    : (!isInvalid(matchingLead?.programType)
      ? matchingLead.programType
      : (!isInvalid(matchingLead?.program)
        ? matchingLead.program
        : (masterCourseDetails?.type || masterCourseDetails?.programType || "-")));

  const resolvedBatch = !isInvalid(admission.batch)
    ? admission.batch
    : (!isInvalid(matchingLead?.batch)
      ? matchingLead.batch
      : (!isInvalid(matchingLead?.preferredBatch)
        ? matchingLead.preferredBatch
        : (!isInvalid(matchingCounseling?.batch)
          ? matchingCounseling.batch
          : "-")));

  React.useEffect(() => {
    let hasHealed = false;
    const healed = { ...admission };
    if (isDummyName(healed.fatherName) && resolvedFatherName !== "-") {
      healed.fatherName = resolvedFatherName;
      hasHealed = true;
    }
    if (isDummyName(healed.motherName) && resolvedMotherName !== "-") {
      healed.motherName = resolvedMotherName;
      hasHealed = true;
    }
    if (isInvalid(healed.address) && resolvedAddress) {
      healed.address = resolvedAddress;
      hasHealed = true;
    }
    if (isInvalid(healed.qualification) && resolvedQualification !== "-") {
      healed.qualification = resolvedQualification;
      hasHealed = true;
    }
    if (isInvalid(healed.board) && resolvedBoard !== "-") {
      healed.board = resolvedBoard;
      hasHealed = true;
    }
    if (isInvalid(healed.passingYear) && resolvedPassingYear !== "-") {
      healed.passingYear = resolvedPassingYear;
      hasHealed = true;
    }
    if (isInvalid(healed.percentage) && resolvedPercentage !== "-") {
      healed.percentage = resolvedPercentage;
      hasHealed = true;
    }
    if (isInvalid(healed.specialization) && resolvedSpecialization !== "-") {
      healed.specialization = resolvedSpecialization;
      hasHealed = true;
    }
    if (isInvalid(healed.academicYear) && resolvedAcademicYear !== "-") {
      healed.academicYear = resolvedAcademicYear;
      hasHealed = true;
    }
    if (isInvalid(healed.batch) && resolvedBatch !== "-") {
      healed.batch = resolvedBatch;
      hasHealed = true;
    }
    if (isInvalid(healed.programType) && resolvedProgramType !== "-") {
      healed.programType = resolvedProgramType;
      hasHealed = true;
    }
    if (hasHealed) {
      onUpdateAdmission(healed);
    }
  }, [admission.id, resolvedFatherName, resolvedMotherName, resolvedAddress, resolvedQualification, resolvedBoard, resolvedPassingYear, resolvedPercentage, resolvedSpecialization, resolvedAcademicYear, resolvedBatch, resolvedProgramType]);

  const discountAmount = Number(admission.discount || 0);
  const scholarshipAmount = Number(admission.scholarship || 0);
  const totalNetFee = Math.max(0, masterCourseFee - (discountAmount + scholarshipAmount));

  const paymentReceipts = admission.paymentHistory || [];
  const calculatedPaidAmount = paymentReceipts.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
  const calculatedPendingAmount = Math.max(0, totalNetFee - calculatedPaidAmount);

  // Fee Status: strictly evaluated from actual financial configuration & ledger
  let calculatedFeeStatus: "Not Configured" | "Paid" | "Partial" | "Pending" | "Overdue" = "Pending";
  if (totalNetFee <= 0 && (!admission.installments || admission.installments.length === 0)) {
    calculatedFeeStatus = "Not Configured";
  } else if (calculatedPendingAmount === 0 && totalNetFee > 0) {
    calculatedFeeStatus = "Paid";
  } else if (calculatedPaidAmount > 0) {
    calculatedFeeStatus = "Partial";
  } else {
    calculatedFeeStatus = "Pending";
  }

  // Distribute calculatedPaidAmount across installments dynamically
  let remainingPaidForInstallments = calculatedPaidAmount;
  const computedInstallments = (admission.installments || []).map((inst) => {
    const scheduledAmount = Number(inst.amount) || 0;
    const paidForInst = Math.min(scheduledAmount, remainingPaidForInstallments);
    remainingPaidForInstallments = Math.max(0, remainingPaidForInstallments - scheduledAmount);
    const pendingForInst = Math.max(0, scheduledAmount - paidForInst);
    const status = pendingForInst === 0 && scheduledAmount > 0 ? "Paid" : (paidForInst > 0 ? "Partial" : "Pending");
    return {
      ...inst,
      paidAmount: paidForInst,
      pendingAmount: pendingForInst,
      status: status as any,
    };
  });

  // Dynamic Document Statistics with Dual Tracking (Upload vs Verification)
  const requiredDocs = (documents || []).filter((d) => d.required);
  const uploadedDocs = (documents || []).filter((d) => getDocumentUploadStatus(d) === "Uploaded");
  const uploadedRequiredDocs = requiredDocs.filter((d) => getDocumentUploadStatus(d) === "Uploaded");
  const verifiedDocs = (documents || []).filter((d) => getDocumentVerificationStatus(d) === "Verified");
  const verifiedRequiredDocs = requiredDocs.filter((d) => getDocumentVerificationStatus(d) === "Verified");
  const rejectedDocs = (documents || []).filter((d) => getDocumentVerificationStatus(d) === "Rejected");
  const hasRejectedDocs = rejectedDocs.length > 0;
  const anyUploadedDocs = uploadedDocs.length > 0;
  const allRequiredUploaded = requiredDocs.length === 0 || (requiredDocs.length > 0 && uploadedRequiredDocs.length === requiredDocs.length);
  const allRequiredVerified = requiredDocs.length === 0 || (requiredDocs.length > 0 && verifiedRequiredDocs.length === requiredDocs.length);

  const uploadPct = documents.length > 0 ? Math.round((uploadedDocs.length / documents.length) * 100) : 0;
  const verificationPct = documents.length > 0 ? Math.round((verifiedDocs.length / documents.length) * 100) : 0;

  // Meaningful Document Summary
  let documentsSummaryText = "No documents configured";
  if (requiredDocs.length === 0) {
    documentsSummaryText = "No documents configured";
  } else if (verifiedRequiredDocs.length === 0) {
    documentsSummaryText = `0 of ${requiredDocs.length} verified (${uploadedRequiredDocs.length} uploaded)`;
  } else if (allRequiredVerified) {
    documentsSummaryText = "All required documents verified";
  } else {
    documentsSummaryText = `${verifiedRequiredDocs.length} of ${requiredDocs.length} verified (${uploadedRequiredDocs.length} uploaded)`;
  }

  // 9-Stage Recommended Admission Lifecycle
  const stages = [
    { id: 1, name: "Lead", label: "Lead Converted" },
    { id: 2, name: "Admission", label: "Admission Created" },
    { id: 3, name: "Course", label: "Course & Batch Assigned" },
    { id: 4, name: "Fee", label: "Fee Configured" },
    { id: 5, name: "Documents", label: "Docs Uploaded" },
    { id: 6, name: "Verification", label: "Docs Verified" },
    { id: 7, name: "Approval", label: "Admission Approved" },
    { id: 8, name: "Student", label: "Student Profile Created" },
    { id: 9, name: "Completion", label: "Admission Completed" },
  ];

  // Evaluate each stage's ACTUAL state from backend data
  const isLeadConverted = Boolean(admission.leadId);
  const isAdmissionCreated = Boolean(admission.admissionNo);
  const isCourseAssigned = Boolean(admission.course && admission.branch);
  const isFeeConfigured = Boolean(totalNetFee > 0 || (admission.installments && admission.installments.length > 0));
  const isStudentCreated = Boolean(admission.studentId);
  const isAdmissionCompleted = admission.status === "Completed";
  const isApprovalCompleted = admission.status === "Approved" || isAdmissionCompleted || isStudentCreated;
  const isDocsUploaded = requiredDocs.length === 0 || allRequiredUploaded || isStudentCreated || isApprovalCompleted;
  const isDocsVerified = requiredDocs.length === 0 || (requiredDocs.length > 0 && allRequiredVerified) || isStudentCreated || isApprovalCompleted;

  const stageStates = [
    { completed: isLeadConverted, status: isLeadConverted ? "Converted" : "Pending", rejected: false },
    { completed: isAdmissionCreated, status: isAdmissionCreated ? "Created" : "Pending", rejected: false },
    { completed: isCourseAssigned, status: isCourseAssigned ? "Assigned" : "Pending", rejected: false },
    { completed: isFeeConfigured, status: isFeeConfigured ? "Configured" : "Not Configured", rejected: false },
    { completed: isDocsUploaded, status: requiredDocs.length === 0 ? "Not Required" : (allRequiredUploaded ? "Uploaded" : (isStudentCreated ? "Uploaded & Verified" : `${uploadedRequiredDocs.length}/${requiredDocs.length} Uploaded`)), rejected: false },
    {
      completed: isDocsVerified,
      status: requiredDocs.length === 0 ? "Not Required" : (hasRejectedDocs ? "Rejected" : (isDocsVerified || isStudentCreated ? "Verified" : (verifiedRequiredDocs.length > 0 ? `${verifiedRequiredDocs.length}/${requiredDocs.length} Verified` : "Pending"))),
      rejected: hasRejectedDocs && !isStudentCreated,
    },
    {
      completed: isApprovalCompleted,
      status: admission.status === "Cancelled" ? "Cancelled" : (admission.status === "Rejected" ? "Rejected" : (isApprovalCompleted ? "Approved" : "Pending Approval")),
      rejected: admission.status === "Cancelled" || admission.status === "Rejected",
    },
    { completed: isStudentCreated, status: isStudentCreated ? "Profile Created" : "Not Created", rejected: false },
    { completed: isAdmissionCompleted, status: isAdmissionCompleted ? "Completed" : "In Progress", rejected: false },
  ];

  // Active stage determination: If completed or student created, stay at least at that stage
  let activeStageIndex: number;
  if (isAdmissionCompleted) {
    activeStageIndex = 8;
  } else if (isStudentCreated) {
    activeStageIndex = 7;
  } else if (isApprovalCompleted) {
    activeStageIndex = 6;
  } else {
    const firstIncompleteIdx = stageStates.findIndex((s) => !s.completed);
    activeStageIndex = firstIncompleteIdx === -1 ? 8 : firstIncompleteIdx;
  }

  // State for Document Upload Modal
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [uploadDocType, setUploadDocType] = useState("");
  const [customDocName, setCustomDocName] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // State for Document Reject Modal
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [rejectDocId, setRejectDocId] = useState("");
  const [rejectDocName, setRejectDocName] = useState("");
  const [rejectReason, setRejectReason] = useState("");

  // State for Document In-Page Preview Modal
  const [previewDoc, setPreviewDoc] = useState<DocumentChecklistItem | null>(null);

  // State for Admission Approval Validation Modal
  const [isApprovalModalOpen, setIsApprovalModalOpen] = useState(false);
  const [approvalCriteria, setApprovalCriteria] = useState<{
    id: string;
    title: string;
    description: string;
    passed: boolean;
  }[]>([]);

  // State for Admission Completion Modal
  const [isCompletionModalOpen, setIsCompletionModalOpen] = useState(false);
  const [completionCriteria, setCompletionCriteria] = useState<{
    id: string;
    title: string;
    description: string;
    passed: boolean;
    fixAction?: string;
  }[]>([]);

  // State for Admission Cancel Modal (with structured confirmation & audit notes)
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [cancelCategory, setCancelCategory] = useState("Candidate Enrolled Elsewhere");
  const [cancelRemarks, setCancelRemarks] = useState("");
  const [cancelAgreed, setCancelAgreed] = useState(false);

  const resetUploadState = () => {
    setUploadDocType("");
    setCustomDocName("");
    setSelectedFile(null);
    setIsUploading(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.size > 10 * 1024 * 1024) {
        toast.error("File size exceeds 10MB limit");
        return;
      }
      setSelectedFile(file);
    }
  };

  const handleDirectFileUpload = async (docId: string, file: File) => {
    if (file.size > 10 * 1024 * 1024) {
      toast.error("File size exceeds 10MB limit");
      return;
    }

    setUploadingDocId(docId);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const token = useCRMStore.getState().token;
      const uploadHeaders: Record<string, string> = {};
      if (token) uploadHeaders["Authorization"] = `Bearer ${token}`;

      let fileUrl = "";
      try {
        const uploadRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/uploads`, {
          method: "POST",
          headers: uploadHeaders,
          body: formData,
        });
        if (uploadRes.ok) {
          const uploadData = await uploadRes.json();
          if (uploadData && uploadData.success && uploadData.url) {
            fileUrl = uploadData.url;
          }
        }
      } catch (uploadErr) {
        console.warn("Backend upload failed, falling back to local object URL:", uploadErr);
      }

      if (!fileUrl) {
        fileUrl = URL.createObjectURL(file);
      }

      const actingUser = useCRMStore.getState().user?.name || "Staff Admin";
      let targetDocName = "Document";

      const updatedDocs = documents.map((d) => {
        if (d.id === docId) {
          targetDocName = d.name;
          return {
            ...d,
            status: "Uploaded" as const,
            uploadStatus: "Uploaded" as const,
            verificationStatus: "Pending" as const,
            fileName: file.name,
            fileUrl,
            uploadedAt: new Date().toISOString(),
            rejectionReason: undefined,
          };
        }
        return d;
      });

      setDocuments(updatedDocs);

      const reqDocs = updatedDocs.filter((d) => d.required);
      const evalDocs = reqDocs.length > 0 ? reqDocs : updatedDocs;
      const hasRej = updatedDocs.some((d) => getDocumentVerificationStatus(d) === "Rejected");
      const allVer = evalDocs.length > 0 && evalDocs.every((d) => getDocumentVerificationStatus(d) === "Verified");
      const anyVer = updatedDocs.some((d) => getDocumentVerificationStatus(d) === "Verified");
      const anyUploaded = updatedDocs.some((d) => getDocumentUploadStatus(d) === "Uploaded");

      let docStatus: "No Documents Configured" | "Pending" | "Uploaded" | "Partially Verified" | "Verified" | "Rejected" = "Pending";
      if (updatedDocs.length === 0) {
        docStatus = "No Documents Configured";
      } else if (hasRej) {
        docStatus = "Rejected";
      } else if (allVer) {
        docStatus = "Verified";
      } else if (anyVer) {
        docStatus = "Partially Verified";
      } else if (anyUploaded) {
        docStatus = "Uploaded";
      }

      const updatedRec: AdmissionRecord = {
        ...admission,
        documentsChecklist: updatedDocs,
        documentStatus: docStatus,
        timeline: [
          {
            id: `tl-${Date.now()}`,
            stage: "Documents",
            title: "Document Uploaded",
            description: `Uploaded candidate certificate: ${targetDocName} (${file.name})`,
            timestamp: new Date().toLocaleString("en-GB"),
            completed: true,
          },
          ...(admission.timeline || []),
        ],
        activityLogs: [
          {
            id: `act-${Date.now()}`,
            user: actingUser,
            action: `Uploaded candidate certificate: ${targetDocName}`,
            date: new Date().toLocaleDateString("en-GB"),
            time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            ipAddress: "192.168.1.15",
          },
          ...(admission.activityLogs || []),
        ],
      };

      onUpdateAdmission(updatedRec);

      if (typeof window !== "undefined") {
        try {
          const stored = JSON.parse(localStorage.getItem("system_admissions_list") || "[]");
          const idx = stored.findIndex((a: any) => a.id === admission.id || a.admissionNo === admission.admissionNo);
          if (idx !== -1) {
            stored[idx] = updatedRec;
          } else {
            stored.unshift(updatedRec);
          }
          localStorage.setItem("system_admissions_list", JSON.stringify(stored));
          window.dispatchEvent(new Event("admissions_updated"));
        } catch (e) {}
      }

      await syncAdmissionToBackend(updatedRec);
      toast.success(`"${targetDocName}" uploaded successfully!`);
    } catch (err: any) {
      toast.error(`Upload error: ${err.message || "Failed to upload"}`);
    } finally {
      setUploadingDocId(null);
    }
  };

  const syncAdmissionToBackend = async (updated: AdmissionRecord) => {
    try {
      const token = useCRMStore.getState().token;
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }
      await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/admissions/${updated.id}`, {
        method: "PUT",
        headers,
        body: JSON.stringify(updated),
      });
    } catch (err) {
      console.warn("Backend admission update API unreachable:", err);
    }
  };

  const handleVerifyDocument = async (docId: string) => {
    const actingUser = useCRMStore.getState().user?.name || "Branch Admin";
    let docName = "Document";
    const updatedDocs = documents.map((d) => {
      if (d.id === docId) {
        docName = d.name;
        return {
          ...d,
          status: "Verified" as const,
          uploadStatus: "Uploaded" as const,
          verificationStatus: "Verified" as const,
          verifiedBy: actingUser,
          verifiedAt: new Date().toISOString(),
          rejectionReason: undefined,
        };
      }
      return d;
    });
    setDocuments(updatedDocs);

    const reqDocs = updatedDocs.filter((d) => d.required);
    const evalDocs = reqDocs.length > 0 ? reqDocs : updatedDocs;
    const hasRej = updatedDocs.some((d) => getDocumentVerificationStatus(d) === "Rejected");
    const allVer = evalDocs.length > 0 && evalDocs.every((d) => getDocumentVerificationStatus(d) === "Verified");
    const anyVer = updatedDocs.some((d) => getDocumentVerificationStatus(d) === "Verified");
    const docStatus = updatedDocs.length === 0 ? ("No Documents Configured" as const) : hasRej ? ("Rejected" as const) : allVer ? ("Verified" as const) : anyVer ? ("Partially Verified" as const) : ("Uploaded" as const);

    const updatedRec: AdmissionRecord = {
      ...admission,
      documentsChecklist: updatedDocs,
      documentStatus: docStatus,
      timeline: [
        {
          id: `tl-${Date.now()}`,
          stage: "Verification",
          title: "Document Verified",
          description: `Verified document: ${docName}`,
          timestamp: new Date().toLocaleString("en-GB"),
          completed: true,
        },
        ...(admission.timeline || []),
      ],
      activityLogs: [
        {
          id: `act-${Date.now()}`,
          user: actingUser,
          action: `Verified candidate document: ${docName}`,
          date: new Date().toLocaleDateString("en-GB"),
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          ipAddress: "192.168.1.15",
        },
        ...(admission.activityLogs || []),
      ],
    };

    onUpdateAdmission(updatedRec);

    if (typeof window !== "undefined") {
      try {
        const stored = JSON.parse(localStorage.getItem("system_admissions_list") || "[]");
        const idx = stored.findIndex((a: any) => a.id === admission.id || a.admissionNo === admission.admissionNo);
        if (idx !== -1) {
          stored[idx] = updatedRec;
          localStorage.setItem("system_admissions_list", JSON.stringify(stored));
          window.dispatchEvent(new Event("admissions_updated"));
        }
      } catch (e) {}
    }

    try {
      const token = useCRMStore.getState().token;
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;
      await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/admissions/${admission.id}/verify-document`, {
        method: "POST",
        headers,
        body: JSON.stringify({ docId }),
      });
    } catch (e) {
      console.warn("Backend verify-document API unreachable:", e);
    }

    toast.success(`Document "${docName}" verified successfully`);
  };

  const handleOpenRejectModal = (docId: string, docName: string) => {
    setRejectDocId(docId);
    setRejectDocName(docName);
    setRejectReason("");
    setIsRejectModalOpen(true);
  };

  const confirmRejectDocument = async () => {
    if (!rejectDocId) return;
    const reason = rejectReason.trim() || "Document does not meet standard verification guidelines";
    const actingUser = useCRMStore.getState().user?.name || "Branch Admin";
    let docName = rejectDocName || "Document";

    const updatedDocs = documents.map((d) => {
      if (d.id === rejectDocId) {
        docName = d.name;
        return {
          ...d,
          status: "Rejected" as const,
          uploadStatus: "Uploaded" as const,
          verificationStatus: "Rejected" as const,
          rejectionReason: reason,
          verifiedBy: actingUser,
          verifiedAt: new Date().toISOString(),
        };
      }
      return d;
    });
    setDocuments(updatedDocs);

    const updatedRec: AdmissionRecord = {
      ...admission,
      documentsChecklist: updatedDocs,
      documentStatus: "Rejected",
      timeline: [
        {
          id: `tl-${Date.now()}`,
          stage: "Verification",
          title: "Document Rejected",
          description: `Rejected document: ${docName} - ${reason}`,
          timestamp: new Date().toLocaleString("en-GB"),
          completed: false,
        },
        ...(admission.timeline || []),
      ],
      activityLogs: [
        {
          id: `act-${Date.now()}`,
          user: actingUser,
          action: `Rejected document: ${docName} (Reason: ${reason})`,
          date: new Date().toLocaleDateString("en-GB"),
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          ipAddress: "192.168.1.15",
        },
        ...(admission.activityLogs || []),
      ],
    };

    onUpdateAdmission(updatedRec);

    if (typeof window !== "undefined") {
      try {
        const stored = JSON.parse(localStorage.getItem("system_admissions_list") || "[]");
        const idx = stored.findIndex((a: any) => a.id === admission.id || a.admissionNo === admission.admissionNo);
        if (idx !== -1) {
          stored[idx] = updatedRec;
          localStorage.setItem("system_admissions_list", JSON.stringify(stored));
          window.dispatchEvent(new Event("admissions_updated"));
        }
      } catch (e) {}
    }

    try {
      const token = useCRMStore.getState().token;
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;
      await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/admissions/${admission.id}/reject-document`, {
        method: "POST",
        headers,
        body: JSON.stringify({ docId: rejectDocId, rejectionReason: reason }),
      });
    } catch (e) {
      console.warn("Backend reject-document API unreachable:", e);
    }

    setIsRejectModalOpen(false);
    toast.error(`Rejected "${docName}": ${reason}`);
  };

  const handleUploadSubmit = async () => {
    if (!selectedFile || !uploadDocType) return;
    if (uploadDocType === "custom" && !customDocName.trim()) {
      toast.error("Please enter a custom document name");
      return;
    }

    setIsUploading(true);
    try {
      // 1. Upload file to backend
      const formData = new FormData();
      formData.append("file", selectedFile);

      const token = useCRMStore.getState().token;
      const uploadHeaders: Record<string, string> = {};
      if (token) {
        uploadHeaders["Authorization"] = `Bearer ${token}`;
      }

      let fileUrl = "";
      try {
        const uploadRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/uploads`, {
          method: "POST",
          headers: uploadHeaders,
          body: formData,
        });

        if (!uploadRes.ok) {
          throw new Error(`Upload failed with status ${uploadRes.status}`);
        }

        const uploadData = await uploadRes.json();
        if (!uploadData || !uploadData.success || !uploadData.url) {
          throw new Error(uploadData?.message || "Upload response invalid");
        }
        fileUrl = uploadData.url;
      } catch (uploadErr) {
        console.warn("Backend upload failed, falling back to local object URL:", uploadErr);
        fileUrl = URL.createObjectURL(selectedFile);
        toast.info("Offline: Saved document locally in browser session.");
      }

      // 2. Update documentsChecklist locally
      let updatedDocs = [...documents];
      const targetDocName = uploadDocType === "custom" ? customDocName.trim() : "";

      if (uploadDocType === "custom") {
        const newDoc: DocumentChecklistItem = {
          id: `doc-custom-${Date.now()}`,
          name: targetDocName,
          type: "PDF/Image",
          required: false,
          status: "Uploaded" as const,
          uploadStatus: "Uploaded" as const,
          verificationStatus: "Pending" as const,
          fileName: selectedFile.name,
          uploadedAt: new Date().toISOString(),
          fileUrl,
        };
        updatedDocs.push(newDoc);
      } else {
        updatedDocs = updatedDocs.map((doc) => {
          if (doc.id === uploadDocType) {
            return {
              ...doc,
              status: "Uploaded" as const,
              uploadStatus: "Uploaded" as const,
              verificationStatus: "Pending" as const,
              fileName: selectedFile.name,
              uploadedAt: new Date().toISOString(),
              fileUrl,
              rejectionReason: undefined,
            };
          }
          return doc;
        });
      }

      setDocuments(updatedDocs);

      // 3. Prepare updated admission record
      const reqDocs = updatedDocs.filter((d) => d.required);
      const evalDocs = reqDocs.length > 0 ? reqDocs : updatedDocs;
      const hasRej = updatedDocs.some((d) => getDocumentVerificationStatus(d) === "Rejected");
      const allVer = evalDocs.length > 0 && evalDocs.every((d) => getDocumentVerificationStatus(d) === "Verified");
      const anyVer = updatedDocs.some((d) => getDocumentVerificationStatus(d) === "Verified");
      const anyUploaded = updatedDocs.some((d) => getDocumentUploadStatus(d) === "Uploaded");

      let documentStatus: "No Documents Configured" | "Pending" | "Uploaded" | "Partially Verified" | "Verified" | "Rejected" = "Pending";
      if (updatedDocs.length === 0) {
        documentStatus = "No Documents Configured";
      } else if (hasRej) {
        documentStatus = "Rejected";
      } else if (allVer) {
        documentStatus = "Verified";
      } else if (anyVer) {
        documentStatus = "Partially Verified";
      } else if (anyUploaded) {
        documentStatus = "Uploaded";
      }

      const updatedRec: AdmissionRecord = {
        ...admission,
        documentsChecklist: updatedDocs,
        documentStatus,
        activityLogs: [
          {
            id: `act-${Date.now()}`,
            user: "Branch Admin",
            action: `Uploaded candidate document: ${uploadDocType === "custom" ? targetDocName : (documents.find((d) => d.id === uploadDocType)?.name || "Document")}`,
            date: new Date().toLocaleDateString("en-GB"),
            time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            ipAddress: "192.168.1.15",
          },
          ...(admission.activityLogs || []),
        ],
      };

      // 4. Call parent callback
      onUpdateAdmission(updatedRec);

      // 5. Backend update sync
      await syncAdmissionToBackend(updatedRec);

      toast.success("Document uploaded successfully");
      setIsUploadModalOpen(false);
      resetUploadState();
    } catch (err: any) {
      console.error("Document upload error:", err);
      toast.error(`Upload failed: ${err.message || "Please check backend connection."}`);
    } finally {
      setIsUploading(false);
    }
  };

  const syncApprovedStudent = async (approvedAdmission: AdmissionRecord) => {
    const actingUser = useCRMStore.getState().user?.name || "Admission Cell";
    let generatedStudentId = approvedAdmission.studentId;

    if (typeof window !== "undefined") {
      try {
        const existingStudents = JSON.parse(localStorage.getItem("system_students_list") || "[]");
        const cleanMob = (approvedAdmission.mobile || "").replace(/\D/g, "");

        // Find existing student by admissionNo, studentId, or mobile+course to prevent duplicates
        const existingStudent = existingStudents.find(
          (s: any) =>
            s.admissionNo === approvedAdmission.admissionNo ||
            (generatedStudentId && s.studentId === generatedStudentId) ||
            (cleanMob && s.mobile && s.mobile.replace(/\D/g, "") === cleanMob && s.course === approvedAdmission.course)
        );

        if (existingStudent && existingStudent.studentId) {
          generatedStudentId = existingStudent.studentId;
        } else if (!generatedStudentId) {
          generatedStudentId = `STD-2026-${Math.floor(1000 + Math.random() * 9000)}`;
        }

        const newStudent = {
          id: existingStudent ? existingStudent.id : `std-${Date.now()}`,
          studentId: generatedStudentId,
          admissionNo: approvedAdmission.admissionNo,
          rollNo: existingStudent?.rollNo || `26CS${Math.floor(10 + Math.random() * 89)}`,
          name: approvedAdmission.studentName,
          fatherName: resolvedFatherName !== "-" ? resolvedFatherName : (approvedAdmission.fatherName || "-"),
          motherName: resolvedMotherName !== "-" ? resolvedMotherName : (approvedAdmission.motherName || "-"),
          photoUrl: approvedAdmission.photoUrl || "",
          mobile: approvedAdmission.mobile,
          whatsapp: approvedAdmission.whatsapp || approvedAdmission.mobile,
          email: approvedAdmission.email,
          gender: approvedAdmission.gender || "Male",
          dob: approvedAdmission.dob || "2003-05-15",
          address: resolvedAddress || approvedAdmission.address || "-",
          city: resolvedCity || approvedAdmission.city || "-",
          state: resolvedState || approvedAdmission.state || "-",
          pincode: resolvedPincode || approvedAdmission.pincode || "-",
          emergencyContact: approvedAdmission.mobile,
          course: approvedAdmission.course,
          specialization: resolvedSpecialization !== "-" ? resolvedSpecialization : (approvedAdmission.specialization || "-"),
          batch: resolvedBatch !== "-" ? resolvedBatch : (approvedAdmission.batch || "-"),
          academicYear: resolvedAcademicYear !== "-" ? resolvedAcademicYear : (approvedAdmission.academicYear || "-"),
          section: "Section A",
          medium: approvedAdmission.medium || "English",
          joiningDate: approvedAdmission.joiningDate || new Date().toISOString().split("T")[0],
          branch: approvedAdmission.branch || "VVFGC",
          attendancePct: 98,
          status: "Active",
          totalFee: approvedAdmission.totalFee || 220000,
          paidAmount: calculatedPaidAmount,
          pendingAmount: calculatedPendingAmount,
          feeStatus: calculatedFeeStatus,
          installments: computedInstallments || [],
          documents: (approvedAdmission.documentsChecklist || []).map((d) => ({
            id: d.id,
            name: d.name,
            type: d.type,
            status: d.status === "Verified" ? "Verified" : "Uploaded",
            uploadStatus: getDocumentUploadStatus(d),
            verificationStatus: getDocumentVerificationStatus(d),
            uploadedAt: d.uploadedAt || new Date().toLocaleDateString("en-GB"),
            fileUrl: d.fileUrl,
            verifiedBy: d.verifiedBy || "Admission Office",
          })),
          activityLogs: [
            {
              id: `log-${Date.now()}`,
              user: actingUser,
              action: existingStudent
                ? `Updated Student Profile (${generatedStudentId})`
                : `Enrolled Student Profile (${generatedStudentId})`,
              date: new Date().toLocaleDateString("en-GB"),
              time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
            },
            ...(existingStudent?.activityLogs || [])
          ]
        };

        const existingIdx = existingStudents.findIndex(
          (s: any) => s.admissionNo === approvedAdmission.admissionNo || s.studentId === generatedStudentId
        );

        let updatedStudents: any[];
        if (existingIdx !== -1) {
          updatedStudents = [...existingStudents];
          updatedStudents[existingIdx] = newStudent;
        } else {
          updatedStudents = [newStudent, ...existingStudents];
        }

        localStorage.setItem("system_students_list", JSON.stringify(updatedStudents));
        window.dispatchEvent(new Event("students_updated"));
        toast.success(`Student Profile (${generatedStudentId}) synced to Students Module!`);

        // Update system_leads_list: mark lead as 'Converted' with studentId & admissionNo
        try {
          const storedLeads = JSON.parse(localStorage.getItem("system_leads_list") || "[]");
          const targetLeadId = approvedAdmission.leadId || approvedAdmission.id;
          let leadMatched = false;
          const updatedLeads = storedLeads.map((ld: any) => {
            const isMatch =
              ld.id === targetLeadId ||
              ld.leadId === targetLeadId ||
              ld.phone === approvedAdmission.mobile ||
              ld.mobile === approvedAdmission.mobile;
            if (isMatch) {
              leadMatched = true;
              return {
                ...ld,
                status: "Converted",
                leadStatus: "Converted",
                studentId: generatedStudentId,
                admissionNo: approvedAdmission.admissionNo,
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

        // Update system_counseling_list: mark as 'Completed'
        try {
          const storedCns = JSON.parse(localStorage.getItem("system_counseling_list") || "[]");
          const targetLeadId = approvedAdmission.leadId || approvedAdmission.id;
          const updatedCns = storedCns.map((cns: any) => {
            const isMatch =
              cns.id === targetLeadId ||
              cns.leadId === targetLeadId ||
              cns.mobile === approvedAdmission.mobile;
            if (isMatch) {
              return {
                ...cns,
                status: "Completed",
                studentId: generatedStudentId,
                admissionNo: approvedAdmission.admissionNo,
              };
            }
            return cns;
          });
          localStorage.setItem("system_counseling_list", JSON.stringify(updatedCns));
          window.dispatchEvent(new Event("counseling_updated"));
        } catch (e) {}

        // Backend sync
        try {
          await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/students`, {
            method: "POST",
            headers: getAuthHeaders({ "Content-Type": "application/json" }),
            body: JSON.stringify(newStudent),
          });
        } catch (err) {
          console.warn("Backend student API unreachable:", err);
        }
      } catch (err) {
        console.error("Student sync error:", err);
      }
    }
  };

  const handleApproveAdmission = async () => {
    if (admission.status === "Approved" || admission.status === "Completed") {
      toast.info("Admission is already approved.");
      return;
    }
    if (admission.status === "Cancelled") {
      toast.error("Cannot approve a cancelled admission.");
      return;
    }

    // Comprehensive Approval Validation
    const criteria = [
      {
        id: "student-info",
        title: "Candidate Personal & Contact Information",
        description: "Candidate name, valid 10-digit mobile number, and email must be present.",
        passed: Boolean(
          admission.studentName?.trim() &&
          admission.mobile?.replace(/\D/g, "").length >= 10 &&
          (admission.email?.includes("@") || Boolean(admission.mobile))
        ),
      },
      {
        id: "course-branch",
        title: "Course & Branch Allocation",
        description: "An academic course and branch center must be configured.",
        passed: Boolean(admission.course?.trim() && admission.branch?.trim()),
      },
      {
        id: "fee-structure",
        title: "Fee Structure Configuration",
        description: "Course tuition or initial fee structure must be assigned.",
        passed: Boolean(totalNetFee > 0 || (admission.totalFee && admission.totalFee > 0)),
      },
    ];

    const hasFailedCriteria = criteria.some((c) => !c.passed);
    if (hasFailedCriteria) {
      setApprovalCriteria(criteria);
      setIsApprovalModalOpen(true);
      toast.error("Approval validation failed. Fulfill all mandatory requirements before approving.");
      return;
    }

    const actingUser = useCRMStore.getState().user?.name || "Branch Admin";
    const updatedRec: AdmissionRecord = {
      ...admission,
      status: "Approved",
      approvedAt: new Date().toISOString(),
      approvedBy: actingUser,
      currentStage: Math.max(admission.currentStage || 1, 6),
      timeline: [
        {
          id: `tl-${Date.now()}`,
          stage: "Approval",
          title: "Admission Approved",
          description: `Admission officially approved by ${actingUser}`,
          timestamp: new Date().toLocaleString("en-GB"),
          completed: true,
        },
        ...(admission.timeline || []),
      ],
      activityLogs: [
        {
          id: `act-${Date.now()}`,
          user: actingUser,
          action: `Approved Admission Application (${admission.admissionNo})`,
          date: new Date().toLocaleDateString("en-GB"),
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          ipAddress: "192.168.1.15",
        },
        ...(admission.activityLogs || []),
      ],
    };

    onUpdateAdmission(updatedRec);

    // Persist to system_admissions_list
    if (typeof window !== "undefined") {
      try {
        const stored = JSON.parse(localStorage.getItem("system_admissions_list") || "[]");
        const idx = stored.findIndex((a: any) => a.id === admission.id || a.admissionNo === admission.admissionNo);
        if (idx !== -1) {
          stored[idx] = updatedRec;
          localStorage.setItem("system_admissions_list", JSON.stringify(stored));
          window.dispatchEvent(new Event("admissions_updated"));
        }
      } catch (e) {}
    }

    // Backend sync
    try {
      const token = useCRMStore.getState().token;
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;
      await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/admissions/${admission.id}/approve`, {
        method: "POST",
        headers,
      });
    } catch (err) {
      console.warn("Backend admission approve API unreachable:", err);
    }

    toast.success(`Admission ${admission.admissionNo} approved successfully!`);
  };

  const handleGenerateStudentId = async () => {
    if (admission.studentId) {
      toast.info(`Active Student Profile already assigned: ${admission.studentId}`);
      setActiveTab("student");
      return;
    }

    const actingUser = useCRMStore.getState().user?.name || "System Admin";

    // Deduplication check: Check existing students by admissionNo or mobile+course
    let studentId = "";
    let isExistingLinked = false;

    if (typeof window !== "undefined") {
      try {
        const storedStudents = JSON.parse(localStorage.getItem("system_students_list") || "[]");
        const cleanMob = (admission.mobile || "").replace(/\D/g, "");
        const existingStudent = storedStudents.find(
          (s: any) =>
            (s.admissionNo && s.admissionNo === admission.admissionNo) ||
            (cleanMob && s.mobile && s.mobile.replace(/\D/g, "") === cleanMob && s.course === admission.course)
        );

        if (existingStudent && existingStudent.studentId) {
          studentId = existingStudent.studentId;
          isExistingLinked = true;
        }
      } catch (e) {}
    }

    if (!studentId) {
      studentId = `STD-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    }

    const updatedRec: AdmissionRecord = {
      ...admission,
      studentId,
      currentStage: Math.max(admission.currentStage || 1, 7),
      timeline: [
        {
          id: `tl-${Date.now()}`,
          stage: "Student",
          title: isExistingLinked ? "Student Profile Re-linked" : "Student Profile Created",
          description: isExistingLinked
            ? `Linked existing Student Profile (${studentId}) to prevent duplicates`
            : `Generated Student ID ${studentId}`,
          timestamp: new Date().toLocaleString("en-GB"),
          completed: true,
        },
        ...(admission.timeline || []),
      ],
      activityLogs: [
        {
          id: `act-${Date.now()}`,
          user: actingUser,
          action: isExistingLinked
            ? `Linked existing Student Profile (${studentId}) without duplicates`
            : `Activated Student Profile (${studentId})`,
          date: new Date().toLocaleDateString("en-GB"),
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          ipAddress: "192.168.1.15",
        },
        ...(admission.activityLogs || []),
      ],
    };

    onUpdateAdmission(updatedRec);
    await syncApprovedStudent(updatedRec);

    // Persist to system_admissions_list
    if (typeof window !== "undefined") {
      try {
        const stored = JSON.parse(localStorage.getItem("system_admissions_list") || "[]");
        const idx = stored.findIndex((a: any) => a.id === admission.id || a.admissionNo === admission.admissionNo);
        if (idx !== -1) {
          stored[idx] = updatedRec;
          localStorage.setItem("system_admissions_list", JSON.stringify(stored));
          window.dispatchEvent(new Event("admissions_updated"));
        }
      } catch (e) {}
    }

    // Backend sync
    try {
      const token = useCRMStore.getState().token;
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;
      await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/admissions/${admission.id}/generate-student`, {
        method: "POST",
        headers,
      });
    } catch (err) {
      console.warn("Backend generate student API unreachable:", err);
    }

    if (isExistingLinked) {
      toast.success(`Linked existing Student Profile (${studentId})! Duplicates prevented.`);
    } else {
      toast.success(`Student Profile & ID ${studentId} generated and synced!`);
    }
  };

  const handleCompleteAdmission = async () => {
    if (admission.status === "Completed") {
      toast.info("Admission is already marked as completed.");
      return;
    }
    if (admission.status === "Cancelled") {
      toast.error("Cannot complete a cancelled admission.");
      return;
    }

    // Enforce 4 mandatory completion conditions:
    const cond1Approved = admission.status === "Approved";
    const cond2StudentId = Boolean(admission.studentId);
    const cond3DocsVerified = !hasRejectedDocs;
    const cond4FeePaid = totalNetFee > 0 ? calculatedPaidAmount > 0 : true;

    const completionConditions = [
      {
        id: "cond-approval",
        title: "Admission Must Be Approved",
        description: "The admission application must be officially approved by authorized staff.",
        passed: cond1Approved,
        fixAction: "approve",
      },
      {
        id: "cond-student",
        title: "Student Profile & ID Generated",
        description: "An official Student Profile & ID (e.g. STD-2026-XXXX) must be created.",
        passed: cond2StudentId,
        fixAction: "studentId",
      },
      {
        id: "cond-docs",
        title: "Candidate Document Verification",
        description: !hasRejectedDocs
          ? (allRequiredVerified ? "All mandatory candidate documents verified." : "Candidate documents can be managed in Documents module anytime.")
          : "Please resolve or re-upload rejected candidate documents before completion.",
        passed: cond3DocsVerified,
        fixAction: "documents",
      },
      {
        id: "cond-fee",
        title: "Initial Fee or Registration Payment Recorded",
        description: `Candidate must record initial fee or registration payment (Paid: ₹${calculatedPaidAmount.toLocaleString()}, Total: ₹${totalNetFee.toLocaleString()}).`,
        passed: cond4FeePaid,
        fixAction: "fee",
      },
    ];

    const hasFailedConditions = completionConditions.some((c) => !c.passed);
    if (hasFailedConditions) {
      setCompletionCriteria(completionConditions);
      setIsCompletionModalOpen(true);
      toast.error("Admission completion requirements not satisfied. Review required conditions.");
      return;
    }

    const actingUser = useCRMStore.getState().user?.name || "Branch Admin";
    const updatedRec: AdmissionRecord = {
      ...admission,
      status: "Completed",
      completedAt: new Date().toISOString(),
      completedBy: actingUser,
      currentStage: 8,
      timeline: [
        {
          id: `tl-${Date.now()}`,
          stage: "Completion",
          title: "Admission Completed",
          description: `Admission lifecycle officially completed by ${actingUser}`,
          timestamp: new Date().toLocaleString("en-GB"),
          completed: true,
        },
        ...(admission.timeline || []),
      ],
      activityLogs: [
        {
          id: `act-${Date.now()}`,
          user: actingUser,
          action: "Marked Admission lifecycle as Completed",
          date: new Date().toLocaleDateString("en-GB"),
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          ipAddress: "192.168.1.15",
        },
        ...(admission.activityLogs || []),
      ],
    };

    onUpdateAdmission(updatedRec);

    // Persist to system_admissions_list
    if (typeof window !== "undefined") {
      try {
        const stored = JSON.parse(localStorage.getItem("system_admissions_list") || "[]");
        const idx = stored.findIndex((a: any) => a.id === admission.id || a.admissionNo === admission.admissionNo);
        if (idx !== -1) {
          stored[idx] = updatedRec;
          localStorage.setItem("system_admissions_list", JSON.stringify(stored));
          window.dispatchEvent(new Event("admissions_updated"));
        }
      } catch (e) {}
    }

    // Backend sync
    try {
      const token = useCRMStore.getState().token;
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;
      await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/admissions/${admission.id}/complete`, {
        method: "POST",
        headers,
      });
    } catch (err) {
      console.warn("Backend complete admission API unreachable:", err);
    }

    setIsCompletionModalOpen(false);
    toast.success(`Admission ${admission.admissionNo} completed successfully!`);
  };

  const confirmCancelAdmission = async () => {
    if (admission.status === "Cancelled") {
      toast.info("This admission has already been cancelled.");
      setIsCancelModalOpen(false);
      return;
    }

    if (!cancelAgreed) {
      toast.error("Please confirm acknowledgment of cancellation.");
      return;
    }

    const fullReason = `${cancelCategory}: ${cancelRemarks.trim() || "No additional remarks"}`;
    const actingUser = useCRMStore.getState().user?.name || "Branch Admin";

    const updatedRec: AdmissionRecord = {
      ...admission,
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
        ...(admission.timeline || []),
      ],
      activityLogs: [
        {
          id: `act-${Date.now()}`,
          user: actingUser,
          action: `Cancelled Admission Application (${admission.admissionNo}). Reason: ${fullReason}`,
          date: new Date().toLocaleDateString("en-GB"),
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          ipAddress: "192.168.1.15",
        },
        ...(admission.activityLogs || []),
      ],
    };

    onUpdateAdmission(updatedRec);

    // Persist to system_admissions_list - Keep the record, never delete!
    if (typeof window !== "undefined") {
      try {
        const stored = JSON.parse(localStorage.getItem("system_admissions_list") || "[]");
        const idx = stored.findIndex((a: any) => a.id === admission.id || a.admissionNo === admission.admissionNo);
        if (idx !== -1) {
          stored[idx] = updatedRec;
          localStorage.setItem("system_admissions_list", JSON.stringify(stored));
          window.dispatchEvent(new Event("admissions_updated"));
        }
      } catch (e) {}
    }

    // Call backend API
    try {
      const token = useCRMStore.getState().token;
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;
      await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/admissions/${admission.id}/cancel`, {
        method: "POST",
        headers,
        body: JSON.stringify({ cancellationReason: fullReason }),
      });
    } catch (err) {
      console.warn("Backend cancel admission API unreachable:", err);
    }

    setIsCancelModalOpen(false);
    toast.success(`Admission ${admission.admissionNo} cancelled. All records and logs preserved.`);
  };

  const handlePrintAdmissionForm = () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      toast.error("Popup blocked! Please allow popups to view the print layout.");
      return;
    }

    const docsChecklistHtml = (admission.documentsChecklist || [])
      .map(
        (d) => `
        <div class="doc-item">
          <span class="doc-name">${d.name}</span>
          <span class="doc-status ${d.status === "Verified" ? "status-verified" : "status-pending"}">
            ${d.status}
          </span>
        </div>
      `
      )
      .join("");

    const installmentsHtml = (admission.installments || [])
      .map(
        (i) => `
        <tr>
          <td>Installment #${i.installmentNo}</td>
          <td>${i.dueDate}</td>
          <td>₹${i.amount.toLocaleString("en-IN")}</td>
          <td>₹${i.paidAmount.toLocaleString("en-IN")}</td>
          <td>₹${i.pendingAmount.toLocaleString("en-IN")}</td>
          <td><span class="badge ${i.status === "Paid" ? "badge-paid" : "badge-pending"}">${i.status}</span></td>
        </tr>
      `
      )
      .join("");

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Admission Form - ${admission.studentName} (${admission.admissionNo})</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;900&display=swap');
            * { box-sizing: border-box; margin: 0; padding: 0; }
            body {
              font-family: 'Inter', sans-serif;
              color: #1e293b;
              background-color: #ffffff;
              padding: 40px;
              line-height: 1.5;
            }
            .no-print-bar {
              background-color: #f8fafc;
              border: 1px solid #e2e8f0;
              padding: 16px 24px;
              border-radius: 16px;
              margin-bottom: 30px;
              display: flex;
              justify-content: space-between;
              align-items: center;
              box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
            }
            .no-print-bar span {
              font-size: 14px;
              font-weight: 700;
              color: #475569;
            }
            .print-btn {
              background-color: #2563eb;
              color: #ffffff;
              border: none;
              padding: 10px 24px;
              border-radius: 12px;
              font-size: 13px;
              font-weight: 700;
              cursor: pointer;
              transition: all 0.2s;
              box-shadow: 0 4px 10px rgba(37, 99, 235, 0.2);
            }
            .print-btn:hover {
              background-color: #1d4ed8;
            }
            .header-container {
              display: flex;
              justify-content: space-between;
              align-items: flex-start;
              border-bottom: 3px double #e2e8f0;
              padding-bottom: 24px;
              margin-bottom: 30px;
            }
            .logo-title {
              flex: 1;
            }
            .logo-title h1 {
              font-size: 26px;
              font-weight: 900;
              color: #1e3a8a;
              letter-spacing: -0.5px;
              text-transform: uppercase;
            }
            .logo-title p {
              font-size: 13px;
              color: #64748b;
              font-weight: 600;
              margin-top: 4px;
              text-transform: uppercase;
            }
            .photo-box {
              width: 110px;
              height: 135px;
              border: 2px dashed #cbd5e1;
              border-radius: 12px;
              overflow: hidden;
              display: flex;
              align-items: center;
              justify-content: center;
              background-color: #f8fafc;
              text-align: center;
              font-size: 10px;
              color: #94a3b8;
              font-weight: 700;
            }
            .photo-box img {
              width: 100%;
              height: 100%;
              object-fit: cover;
            }
            .app-meta {
              margin-top: 12px;
            }
            .meta-badge {
              display: inline-block;
              background-color: #eff6ff;
              border: 1px solid #bfdbfe;
              color: #1d4ed8;
              font-size: 12px;
              font-weight: 800;
              padding: 4px 12px;
              border-radius: 8px;
              font-family: monospace;
            }
            .section-title {
              font-size: 13px;
              font-weight: 800;
              color: #1e3a8a;
              text-transform: uppercase;
              letter-spacing: 0.5px;
              background-color: #f1f5f9;
              padding: 8px 16px;
              border-radius: 8px;
              margin: 24px 0 16px 0;
              border-left: 5px solid #2563eb;
            }
            .details-grid {
              display: grid;
              grid-template-cols: repeat(2, 1fr);
              gap: 12px 30px;
              padding: 0 8px;
            }
            .detail-field {
              display: flex;
              justify-content: space-between;
              align-items: center;
              font-size: 12px;
              border-bottom: 1px dashed #f1f5f9;
              padding-bottom: 6px;
            }
            .field-label {
              color: #64748b;
              font-weight: 500;
            }
            .field-value {
              font-weight: 700;
              color: #0f172a;
            }
            .full-width {
              grid-column: span 2;
            }
            .doc-grid {
              display: grid;
              grid-template-cols: repeat(3, 1fr);
              gap: 12px;
              padding: 0 8px;
            }
            .doc-item {
              border: 1px solid #e2e8f0;
              background-color: #f8fafc;
              padding: 10px 14px;
              border-radius: 10px;
              display: flex;
              justify-content: space-between;
              align-items: center;
              font-size: 11px;
            }
            .doc-name {
              font-weight: 600;
            }
            .doc-status {
              font-size: 9px;
              font-weight: 800;
              padding: 2px 8px;
              border-radius: 20px;
              text-transform: uppercase;
            }
            .status-verified {
              background-color: #d1fae5;
              color: #065f46;
            }
            .status-pending {
              background-color: #f1f5f9;
              color: #475569;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              font-size: 11px;
              margin: 10px 0;
            }
            th, td {
              border: 1px solid #e2e8f0;
              padding: 8px 12px;
              text-align: left;
            }
            th {
              background-color: #f8fafc;
              color: #475569;
              font-weight: 700;
            }
            .badge {
              font-size: 9px;
              font-weight: 800;
              padding: 2px 6px;
              border-radius: 6px;
            }
            .badge-paid {
              background-color: #d1fae5;
              color: #065f46;
            }
            .badge-pending {
              background-color: #fef3c7;
              color: #92400e;
            }
            .footer-sig {
              margin-top: 60px;
              display: flex;
              justify-content: space-between;
              padding: 0 20px;
            }
            .sig-box {
              width: 200px;
              text-align: center;
              font-size: 11px;
              font-weight: 600;
              color: #475569;
            }
            .sig-line {
              border-top: 1px solid #94a3b8;
              margin-bottom: 8px;
              padding-top: 8px;
            }
            @media print {
              .no-print-bar { display: none; }
              body { padding: 0; }
            }
          </style>
        </head>
        <body>
          <div class="no-print-bar">
            <span>Admission Form Print Preview</span>
            <button onclick="window.print()" class="print-btn">Print Admission Form</button>
          </div>

          <div class="header-container">
            <div class="logo-title">
              <h1>V-TECH SOLUTIONS ACADEMY</h1>
              <p>Admission & Enrollment Application Profile</p>
              <div class="app-meta">
                <span class="meta-badge">Application No: ${admission.admissionNo}</span>
              </div>
            </div>
            <div class="photo-box">
              <img src="${admission.photoUrl || "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80"}" onerror="this.style.display='none'; this.parentNode.innerText='PASSPORT PHOTO';" />
            </div>
          </div>

          <div class="section-title">1. Personal & Contact Details</div>
          <div class="details-grid">
            <div class="detail-field"><span class="field-label">Student Full Name:</span><span class="field-value">${admission.studentName}</span></div>
            <div class="detail-field"><span class="field-label">Gender:</span><span class="field-value">${admission.gender}</span></div>
            <div class="detail-field"><span class="field-label">Mobile Number:</span><span class="field-value">${admission.mobile}</span></div>
            <div class="detail-field"><span class="field-label">WhatsApp Number:</span><span class="field-value">${admission.whatsapp}</span></div>
            <div class="detail-field"><span class="field-label">Email Address:</span><span class="field-value">${admission.email}</span></div>
            <div class="detail-field"><span class="field-label">Date of Birth:</span><span class="field-value">${admission.dob}</span></div>
            <div class="detail-field"><span class="field-label">City / Town:</span><span class="field-value">${admission.city}</span></div>
            <div class="detail-field"><span class="field-label">State:</span><span class="field-value">${admission.state}</span></div>
            <div class="detail-field full-width"><span class="field-label">Residential Address:</span><span class="field-value">${admission.address}</span></div>
          </div>

          <div class="section-title">2. Parent & Family Details</div>
          <div class="details-grid">
            <div class="detail-field"><span class="field-label">Father Name:</span><span class="field-value">${admission.fatherName || '-'}</span></div>
            <div class="detail-field"><span class="field-label">Mother Name:</span><span class="field-value">${admission.motherName || '-'}</span></div>
          </div>

          <div class="section-title">3. Academic Qualifications</div>
          <div class="details-grid">
            <div class="detail-field"><span class="field-label">Highest Qualification:</span><span class="field-value">${admission.qualification}</span></div>
            <div class="detail-field"><span class="field-label">Board / University:</span><span class="field-value">${admission.board}</span></div>
            <div class="detail-field"><span class="field-label">Passing Year:</span><span class="field-value">${admission.passingYear}</span></div>
            <div class="detail-field"><span class="field-label">Marks Percentage (%):</span><span class="field-value">${admission.percentage}</span></div>
            <div class="detail-field full-width"><span class="field-label">Previous Institution:</span><span class="field-value">${admission.previousCollege}</span></div>
          </div>

          <div class="section-title">4. Enrollment & Batch Assignment</div>
          <div class="details-grid">
            <div class="detail-field"><span class="field-label">Selected Course:</span><span class="field-value" style="color: #2563eb;">${admission.course}</span></div>
            <div class="detail-field"><span class="field-label">Specialization:</span><span class="field-value">${admission.specialization || "General"}</span></div>
            <div class="detail-field"><span class="field-label">Target Batch:</span><span class="field-value">${admission.batch}</span></div>
            <div class="detail-field"><span class="field-label">Academic Year:</span><span class="field-value">${admission.academicYear}</span></div>
            <div class="detail-field"><span class="field-label">Admission Date:</span><span class="field-value">${admission.admissionDate}</span></div>
            <div class="detail-field"><span class="field-label">Campus Branch:</span><span class="field-value">${admission.branch}</span></div>
          </div>

          <div class="section-title">5. Document Verification Status</div>
          <div class="doc-grid">
            ${docsChecklistHtml}
          </div>

          <div class="section-title">6. Payment Ledger & Installment Plan</div>
          <table>
            <thead>
              <tr>
                <th>Item / Description</th>
                <th>Due Date</th>
                <th>Total Fee</th>
                <th>Paid Amount</th>
                <th>Balance Due</th>
                <th>Payment Status</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Total Course Fee Configuration</td>
                <td>-</td>
                <td>₹${admission.totalFee.toLocaleString("en-IN")}</td>
                <td>₹${admission.paidAmount.toLocaleString("en-IN")}</td>
                <td>₹${admission.pendingAmount.toLocaleString("en-IN")}</td>
                <td><span class="badge ${admission.feeStatus === "Paid" ? "badge-paid" : "badge-pending"}">${admission.feeStatus}</span></td>
              </tr>
              ${installmentsHtml}
            </tbody>
          </table>

          <div class="footer-sig">
            <div class="sig-box">
              <div class="sig-line"></div>
              <span>Signature of Applicant</span>
            </div>
            <div class="sig-box">
              <div class="sig-line"></div>
              <span>Signature of Parent</span>
            </div>
            <div class="sig-box">
              <div class="sig-line"></div>
              <span>Authorised Representative</span>
            </div>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="space-y-6 pb-12 w-full max-w-full min-w-0 overflow-x-hidden">
      {/* Top Header & Back Button */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="flex items-center gap-4">
          <button
            onClick={onBack}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-blue-600 transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-3.5">
            <UserAvatar
              src={admission.photoUrl}
              name={admission.studentName}
              shape="rounded"
              className="h-12 w-12 rounded-2xl object-cover ring-2 ring-blue-500/20"
            />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-black text-slate-800 tracking-tight">{admission.studentName}</h1>
                <span className="font-mono text-xs font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-lg border border-blue-100">
                  {admission.admissionNo}
                </span>
                {admission.studentId && (
                  <span className="font-mono text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-100 flex items-center gap-1">
                    <Award className="h-3.5 w-3.5" />
                    {admission.studentId}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                {admission.course} • {admission.batch} • {admission.branch}
              </p>
            </div>
          </div>
        </div>

        {/* Quick Action Badges */}
        <div className="flex items-center gap-2">
          <span
            className={`px-3 py-1 rounded-full text-xs font-bold shadow-2xs ${
              admission.status === "Completed"
                ? "bg-emerald-100 text-emerald-800"
                : admission.status === "Approved"
                ? "bg-purple-100 text-purple-800"
                : "bg-blue-100 text-blue-800"
            }`}
          >
            {admission.status}
          </span>
          <span
            className={`px-3 py-1 rounded-full text-xs font-bold shadow-2xs ${
              admission.feeStatus === "Paid"
                ? "bg-emerald-100 text-emerald-800"
                : admission.feeStatus === "Partial"
                ? "bg-amber-100 text-amber-800"
                : "bg-rose-100 text-rose-800"
            }`}
          >
            Fee: {admission.feeStatus}
          </span>
        </div>
      </div>

      {/* Top Progress Tracker Bar */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xs uppercase font-bold tracking-wider text-slate-400">
            Admission Lifecycle Progress
          </h3>
          <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-100">
            Stage {activeStageIndex + 1} of {stages.length}: {stages[activeStageIndex]?.label}
          </span>
        </div>

        <div className="relative py-2 overflow-x-auto custom-scrollbar">
          {/* Connecting line background */}
          <div className="absolute top-6 left-8 right-8 h-1 bg-slate-100 rounded-full z-0 hidden sm:block" />
          
          {/* Active progress fill line */}
          <div
            className="absolute top-6 left-8 h-1 bg-gradient-to-r from-blue-600 to-emerald-600 rounded-full z-0 transition-all duration-500 hidden sm:block"
            style={{
              width: `${Math.min(100, Math.max(0, (stageStates.filter((s) => s.completed).length / (stages.length - 1)) * 92))}%`,
            }}
          />

          <div className="flex items-center justify-between min-w-[760px] relative z-1 px-2">
            {stages.map((stage, idx) => {
              const state = stageStates[idx];
              const isCompleted = state.completed;
              const isCurrent = idx === activeStageIndex;
              const isRejected = state.rejected;

              return (
                <div key={stage.id} className="flex flex-col items-center text-center px-1">
                  <div
                    className={`h-9 w-9 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                      isRejected
                        ? "bg-rose-600 text-white ring-4 ring-rose-100 shadow-md shadow-rose-500/20"
                        : isCompleted
                        ? "bg-emerald-600 text-white ring-4 ring-emerald-50 shadow-md shadow-emerald-500/20"
                        : isCurrent
                        ? "bg-indigo-600 text-white ring-4 ring-blue-100 shadow-md shadow-indigo-500/30 scale-105"
                        : "bg-slate-100 text-slate-400 border border-slate-200"
                    }`}
                  >
                    {isRejected ? (
                      <XCircle className="h-4 w-4 stroke-[2.5]" />
                    ) : isCompleted ? (
                      <Check className="h-4 w-4 stroke-[3]" />
                    ) : (
                      idx + 1
                    )}
                  </div>
                  <span
                    className={`text-[11px] font-bold mt-2 whitespace-nowrap ${
                      isRejected
                        ? "text-rose-600 font-extrabold"
                        : isCurrent
                        ? "text-blue-600 font-extrabold"
                        : isCompleted
                        ? "text-slate-800"
                        : "text-slate-400"
                    }`}
                  >
                    {stage.name}
                  </span>
                  <span
                    className={`text-[9px] whitespace-nowrap mt-0.5 ${
                      isRejected
                        ? "text-rose-600 font-bold"
                        : isCompleted
                        ? "text-emerald-700 font-bold"
                        : isCurrent
                        ? "text-blue-600 font-bold"
                        : "text-slate-400 font-medium"
                    }`}
                  >
                    {state.status}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Prominent Banner if Cancelled */}
      {admission.status === "Cancelled" && (
        <div className="p-4 rounded-2xl border border-rose-200 bg-rose-50/90 text-rose-950 flex items-start gap-3.5 shadow-xs">
          <div className="h-10 w-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0 mt-0.5">
            <XCircle className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-bold text-rose-900">Admission Application Cancelled</h4>
              <span className="text-[10px] font-black uppercase tracking-wider bg-rose-200 text-rose-800 px-2 py-0.5 rounded">
                Preserved Record
              </span>
            </div>
            <p className="text-xs text-rose-700">
              This admission application was cancelled on{" "}
              <span className="font-semibold">
                {admission.cancelledAt ? new Date(admission.cancelledAt).toLocaleString("en-GB") : "Recently"}
              </span>{" "}
              by <span className="font-semibold">{admission.cancelledBy || "Authorized Staff"}</span>.
            </p>
            {admission.cancellationReason && (
              <p className="text-xs text-rose-800 font-medium bg-white/80 p-2.5 rounded-xl border border-rose-200/60 mt-1">
                <span className="font-bold">Cancellation Reason:</span> {admission.cancellationReason}
              </p>
            )}
            <p className="text-[11px] text-rose-600 font-medium pt-0.5">
              Audit Note: All recorded payments, receipts, documents, and historical logs are permanently retained and cannot be deleted.
            </p>
          </div>
        </div>
      )}

      {/* Grid: 8 Workspace Tabs (Left 8 cols) & Summary Panel (Right 4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* Main Content Area */}
        <div className="lg:col-span-8 space-y-4">
          {/* Navigation Tabs */}
          <div className="flex items-center gap-1 bg-white p-1.5 rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
            {[
              { id: "overview", label: "Overview", icon: Building },
              { id: "student", label: "Student Info", icon: User },
              { id: "academic", label: "Academic", icon: GraduationCap },
              { id: "course", label: "Course & Batch", icon: BookOpen },
              { id: "fee", label: "Fee Details", icon: CreditCard },
              { id: "documents", label: "Documents", icon: FileText },
              { id: "timeline", label: "Timeline", icon: Clock },
              { id: "logs", label: "Activity Logs", icon: History },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                    isActive
                      ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/20"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Tab Content Panels */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs min-h-[420px]">
            {/* 1. OVERVIEW */}
            {activeTab === "overview" && (
              <div className="space-y-6">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-800">General Information</h3>
                </div>

                <div className="grid grid-cols-1 xs:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6 text-xs">
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Admission Number</span>
                    <span className="font-mono font-bold text-slate-800 text-sm">{admission.admissionNo}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Admission Date</span>
                    <span className="font-bold text-slate-800">{admission.admissionDate}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Admission Type</span>
                    <span className="font-bold text-slate-800">{admission.admissionType}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Lead Source</span>
                    <span className="font-bold text-slate-800">{admission.leadSource}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Assigned Executive</span>
                    <span className="font-bold text-slate-800">{admission.assignedExecutive}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Assigned Counselor</span>
                    <span className="font-bold text-slate-800">{admission.assignedCounselor}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Priority</span>
                    <span className="font-bold text-rose-600">{admission.priority} Priority</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Current Status</span>
                    <span className="font-bold text-blue-600">{admission.status}</span>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100">
                  <span className="text-slate-400 font-semibold block mb-1 text-xs">Remarks & Counselor Notes</span>
                  <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-200">
                    {admission.remarks}
                  </p>
                </div>
              </div>
            )}

            {/* 2. STUDENT INFO */}
            {activeTab === "student" && (
              <div className="space-y-6">
                <div className="flex items-center gap-4 border-b border-slate-100 pb-4">
                  <UserAvatar
                    src={admission.photoUrl}
                    name={admission.studentName}
                    shape="rounded"
                    className="h-16 w-16 rounded-2xl object-cover ring-2 ring-blue-500/20"
                  />
                  <div>
                    <h3 className="text-base font-bold text-slate-800">{admission.studentName}</h3>
                    <p className="text-xs text-slate-500 font-medium">DOB: {admission.dob} • Gender: {admission.gender}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 xs:grid-cols-2 md:grid-cols-2 gap-4 sm:gap-6 text-xs">
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Father Name</span>
                    <span className="font-bold text-slate-800">{resolvedFatherName}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Mother Name</span>
                    <span className="font-bold text-slate-800">{resolvedMotherName}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Gender</span>
                    <span className="font-bold text-slate-800">{admission.gender || "-"}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Date of Birth</span>
                    <span className="font-bold text-slate-800">{admission.dob || "-"}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Mobile</span>
                    <span className="font-bold text-slate-800 flex items-center gap-1"><Phone className="h-3.5 w-3.5 text-blue-500" /> {admission.mobile}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">WhatsApp</span>
                    <span className="font-bold text-emerald-600">{admission.whatsapp}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Email</span>
                    <span className="font-bold text-slate-800 flex items-center gap-1"><Mail className="h-3.5 w-3.5 text-blue-500" /> {admission.email}</span>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 space-y-1">
                  <span className="text-slate-400 font-semibold text-xs flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-rose-500" /> Residential Address</span>
                  <p className="text-xs font-semibold text-slate-800">
                    {fullAddressText}
                  </p>
                </div>
              </div>
            )}

            {/* 3. ACADEMIC */}
            {activeTab === "academic" && (
              <div className="space-y-6">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-800">Previous Academic Background</h3>
                </div>

                <div className="grid grid-cols-1 xs:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6 text-xs">
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Highest Qualification</span>
                    <span className="font-bold text-slate-800">{resolvedQualification}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Board / University</span>
                    <span className="font-bold text-slate-800">{resolvedBoard}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Passing Year</span>
                    <span className="font-bold text-slate-800">{resolvedPassingYear}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Marks Percentage</span>
                    <span className="font-bold text-emerald-600 text-sm">{resolvedPercentage}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Previous Institution</span>
                    <span className="font-bold text-slate-800">{admission.previousCollege || "N/A"}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Entrance Exam & Rank</span>
                    <span className="font-bold text-purple-600">{admission.entranceExam || "N/A"} (Rank: {admission.rank || "N/A"})</span>
                  </div>
                </div>
              </div>
            )}

            {/* 4. COURSE & BATCH */}
            {activeTab === "course" && (
              <div className="space-y-6">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-800">Course & Academic Schedule</h3>
                </div>

                <div className="grid grid-cols-1 xs:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6 text-xs">
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Program Type</span>
                    <span className="font-bold text-slate-800">{resolvedProgramType}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Enrolled Course</span>
                    <span className="font-bold text-blue-600 text-sm">{admission.course}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Specialization</span>
                    <span className="font-bold text-slate-800">{resolvedSpecialization}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Assigned Batch</span>
                    <span className="font-bold text-slate-800">{resolvedBatch}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Academic Year</span>
                    <span className="font-bold text-slate-800">{resolvedAcademicYear}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Medium & Duration</span>
                    <span className="font-bold text-slate-800">{admission.medium} • {admission.duration}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Class Timings</span>
                    <span className="font-bold text-slate-800">{admission.classTiming}</span>
                  </div>
                </div>

                {/* Academic Master Record Connected Info */}
                {masterCourseDetails && (
                  <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-200/60 pb-2">
                      <div className="flex items-center gap-2">
                        <BookOpen className="h-4 w-4 text-blue-600" />
                        <h4 className="text-xs font-bold text-slate-800">Connected Academic Master Configuration</h4>
                      </div>
                      <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-700 font-mono">
                        Code: {masterCourseDetails.code || "MASTER"}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                      <div>
                        <span className="text-slate-400 font-medium block mb-0.5">Program Category</span>
                        <span className="font-bold text-slate-800">{masterCourseDetails.type || "UG"}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 font-medium block mb-0.5">Duration / Provider</span>
                        <span className="font-bold text-slate-800">{masterCourseDetails.duration || masterCourseDetails.offeredBy || "Standard"}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 font-medium block mb-0.5">Configured Master Fee</span>
                        <span className="font-bold font-mono text-emerald-600">₹{masterCourseDetails.fee ? masterCourseDetails.fee.toLocaleString("en-IN") : "N/A"}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 font-medium block mb-0.5">Master Status</span>
                        <span className="font-bold text-emerald-600">{masterCourseDetails.status || "Active"}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 5. FEE DETAILS */}
            {activeTab === "fee" && (
              <div className="space-y-6">
                {/* Fee Action Header */}
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div>
                    <h3 className="text-sm font-bold text-slate-800">Fee Ledger & Payment Schedule</h3>
                    <p className="text-xs text-slate-500 font-medium">Detailed breakdown of total fees, discounts, and installment history</p>
                  </div>
                  <button
                    onClick={() => onCollectFee(admission)}
                    className="flex items-center gap-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold px-4 py-2 hover:bg-emerald-700 shadow-md shadow-emerald-600/20 transition-all"
                  >
                    <IndianRupee className="h-4 w-4" />
                    <span>Collect Fee</span>
                  </button>
                </div>

                {/* Master Configured Fee Banner */}
                {masterCourseFee && (
                  <div className="flex items-center justify-between p-3.5 bg-blue-50/90 border border-blue-200 rounded-2xl text-xs shadow-xs">
                    <div className="flex items-center gap-2.5">
                      <div className="h-7 w-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold">
                        <Sparkles className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="font-bold text-slate-800">
                          Academic Master Program Fee for <span className="text-blue-600">{admission.course}</span>
                        </p>
                        <p className="text-[11px] text-slate-500 font-medium">
                          Configured in Masters Module
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Standard Base Fee</span>
                      <span className="font-mono font-extrabold text-blue-700 text-sm">
                        ₹{masterCourseFee.toLocaleString("en-IN")}
                      </span>
                    </div>
                  </div>
                )}

                {/* Fee Breakdown Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <span className="text-[10px] uppercase font-bold text-slate-400">Total Net Fee</span>
                    <p className="text-base font-black text-slate-800">₹{totalNetFee.toLocaleString("en-IN")}</p>
                  </div>
                  <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200">
                    <span className="text-[10px] uppercase font-bold text-emerald-600">Total Paid</span>
                    <p className="text-base font-black text-emerald-700">₹{calculatedPaidAmount.toLocaleString("en-IN")}</p>
                  </div>
                  <div className="p-3 bg-rose-50 rounded-xl border border-rose-200">
                    <span className="text-[10px] uppercase font-bold text-rose-600">Total Pending</span>
                    <p className="text-base font-black text-rose-700">₹{calculatedPendingAmount.toLocaleString("en-IN")}</p>
                  </div>
                  <div className="p-3 bg-purple-50 rounded-xl border border-purple-200">
                    <span className="text-[10px] uppercase font-bold text-purple-600">Scholarship/Discount</span>
                    <p className="text-base font-black text-purple-700">₹{(discountAmount + scholarshipAmount).toLocaleString("en-IN")}</p>
                  </div>
                </div>

                {/* Installments Table */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Installment Schedule</h4>
                  <div className="border border-slate-200 rounded-xl overflow-x-auto min-w-0">
                    <table className="w-full text-left text-xs min-w-[550px]">
                      <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                        <tr>
                          <th className="p-3">#</th>
                          <th className="p-3">Due Date</th>
                          <th className="p-3">Amount</th>
                          <th className="p-3">Paid</th>
                          <th className="p-3">Pending</th>
                          <th className="p-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(computedInstallments || []).map((inst) => (
                          <tr key={inst.id} className="hover:bg-slate-50">
                            <td className="p-3 font-bold">Installment #{inst.installmentNo}</td>
                            <td className="p-3 text-slate-600">{inst.dueDate}</td>
                            <td className="p-3 font-bold">₹{inst.amount.toLocaleString("en-IN")}</td>
                            <td className="p-3 font-semibold text-emerald-600">₹{inst.paidAmount.toLocaleString("en-IN")}</td>
                            <td className="p-3 font-semibold text-rose-600">₹{inst.pendingAmount.toLocaleString("en-IN")}</td>
                            <td className="p-3">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                inst.status === "Paid" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                              }`}>
                                {inst.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Receipts History */}
                <div className="space-y-2 pt-2">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Payment Receipts</h4>
                  <div className="border border-slate-200 rounded-xl overflow-x-auto min-w-0">
                    <table className="w-full text-left text-xs min-w-[550px]">
                      <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                        <tr>
                          <th className="p-3">Receipt No</th>
                          <th className="p-3">Date</th>
                          <th className="p-3">Amount</th>
                          <th className="p-3">Mode</th>
                          <th className="p-3">Collected By</th>
                          <th className="p-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(admission.paymentHistory || []).map((rcpt) => (
                          <tr key={rcpt.id} className="hover:bg-slate-50">
                            <td className="p-3 font-mono font-bold text-blue-600">{rcpt.receiptNo}</td>
                            <td className="p-3 text-slate-600">{rcpt.date}</td>
                            <td className="p-3 font-bold text-slate-800">₹{rcpt.amount.toLocaleString("en-IN")}</td>
                            <td className="p-3 font-medium text-slate-600">{rcpt.paymentMode}</td>
                            <td className="p-3 text-slate-600">{rcpt.collectedBy}</td>
                            <td className="p-3 text-right">
                              {canPrintReceipt && (
                                <button
                                  onClick={() => toast.info(`Printing Receipt ${rcpt.receiptNo}`)}
                                  className="text-blue-600 hover:text-blue-800 font-bold flex items-center justify-end gap-1 ml-auto"
                                >
                                  <Printer className="h-3.5 w-3.5" /> Print
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* 6. DOCUMENTS */}
            {activeTab === "documents" && (
              <div className="space-y-6">
                <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-800">Mandatory Certificates & Documents</h3>
                    <p className="text-xs text-slate-500 mt-0.5">Verification status must be complete before admission can be finalized.</p>
                  </div>
                  {canUploadDoc && (
                    <button
                      onClick={() => setIsUploadModalOpen(true)}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-600 rounded-xl text-xs font-bold hover:bg-blue-100 transition-colors cursor-pointer"
                    >
                      <Upload className="h-4 w-4" /> Upload Document
                    </button>
                  )}
                </div>

                {/* Dual Tracking: Upload Progress vs Verification Progress */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Upload Progress Card */}
                  <div className="p-4 rounded-2xl border border-blue-200 bg-blue-50/60 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                        <Upload className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-blue-600">Document Uploads</p>
                        <h4 className="text-sm font-black text-slate-800">
                          {uploadedDocs.length} of {documents.length} Uploaded ({uploadPct}%)
                        </h4>
                        <div className="w-32 bg-blue-200/80 rounded-full h-1.5 mt-1.5 overflow-hidden">
                          <div className="bg-indigo-600 h-1.5 rounded-full transition-all" style={{ width: `${uploadPct}%` }} />
                        </div>
                      </div>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-black ${
                      allRequiredUploaded
                        ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                        : "bg-amber-100 text-amber-800 border border-amber-200"
                    }`}>
                      {allRequiredUploaded ? "Required Uploaded" : `${uploadedRequiredDocs.length}/${requiredDocs.length} Uploaded`}
                    </span>
                  </div>

                  {/* Verification Progress Card */}
                  <div className="p-4 rounded-2xl border border-emerald-200 bg-emerald-50/60 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                        <ShieldCheck className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">Verification Reviews</p>
                        <h4 className="text-sm font-black text-slate-800">
                          {verifiedDocs.length} of {documents.length} Verified ({verificationPct}%)
                        </h4>
                        <div className="w-32 bg-emerald-200/80 rounded-full h-1.5 mt-1.5 overflow-hidden">
                          <div className="bg-emerald-600 h-1.5 rounded-full transition-all" style={{ width: `${verificationPct}%` }} />
                        </div>
                      </div>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-black ${
                      allRequiredVerified
                        ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                        : hasRejectedDocs
                        ? "bg-rose-100 text-rose-800 border border-rose-200"
                        : "bg-blue-100 text-blue-800 border border-blue-200"
                    }`}>
                      {allRequiredVerified ? "All Required Verified" : hasRejectedDocs ? "Action Required" : `${verifiedRequiredDocs.length}/${requiredDocs.length} Verified`}
                    </span>
                  </div>
                </div>
 
                {/* Documents Checklist Grid with Dedicated Individual Upload Buttons */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {documents.length === 0 ? (
                    <div className="col-span-full py-10 text-center text-slate-400 text-xs font-semibold bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                      No documents configured. Click "Upload Document" to configure and upload candidate certificates.
                    </div>
                  ) : (
                    documents.map((doc) => {
                      const isDocUploaded = doc.uploadStatus === "Uploaded" || Boolean(doc.fileUrl);
                      const isDocVerified = doc.verificationStatus === "Verified";
                      const isDocRejected = doc.verificationStatus === "Rejected";

                      return (
                        <div
                          key={doc.id}
                          className={`p-5 rounded-2xl border transition-all shadow-xs flex flex-col justify-between gap-4 bg-white ${
                            isDocVerified
                              ? "border-emerald-200/90 hover:border-emerald-300"
                              : isDocRejected
                              ? "border-rose-200/90 hover:border-rose-300 bg-rose-50/15"
                              : isDocUploaded
                              ? "border-blue-200/90 hover:border-blue-300"
                              : "border-slate-200/90 hover:border-slate-300"
                          }`}
                        >
                          {/* Top: Info & Separate Status Badges */}
                          <div>
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-start gap-3">
                                <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                                  isDocVerified
                                    ? "bg-emerald-100 text-emerald-700"
                                    : isDocRejected
                                    ? "bg-rose-100 text-rose-700"
                                    : isDocUploaded
                                    ? "bg-blue-100 text-blue-700"
                                    : "bg-slate-100 text-slate-400"
                                }`}>
                                  <FileText className="h-5 w-5" />
                                </div>
                                <div>
                                  <div className="flex items-center gap-2">
                                    <h4 className="text-sm font-bold text-slate-900">{doc.name}</h4>
                                    <span className={`text-[9px] px-2 py-0.5 rounded font-extrabold uppercase ${
                                      doc.required ? "bg-rose-50 text-rose-700 border border-rose-200" : "bg-slate-100 text-slate-600"
                                    }`}>
                                      {doc.required ? "Required" : "Optional"}
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-slate-400 font-medium mt-0.5">
                                    Category: {doc.type || "Official Document"}
                                  </p>
                                </div>
                              </div>

                              {/* Separate Badges for Upload & Verification */}
                              <div className="flex flex-col items-end gap-1.5 shrink-0">
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1 ${
                                  isDocUploaded
                                    ? "bg-blue-50 text-blue-700 border border-blue-200"
                                    : "bg-slate-100 text-slate-500 border border-slate-200"
                                }`}>
                                  <Upload className="h-3 w-3" />
                                  <span>{isDocUploaded ? "Uploaded" : "Pending Upload"}</span>
                                </span>

                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1 ${
                                  isDocVerified
                                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                    : isDocRejected
                                    ? "bg-rose-50 text-rose-700 border border-rose-200"
                                    : isDocUploaded
                                    ? "bg-amber-50 text-amber-700 border border-amber-200"
                                    : "bg-slate-100 text-slate-400 border border-slate-200"
                                }`}>
                                  {isDocVerified ? (
                                    <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                                  ) : isDocRejected ? (
                                    <AlertCircle className="h-3 w-3 text-rose-600" />
                                  ) : (
                                    <Clock className="h-3 w-3 text-amber-600" />
                                  )}
                                  <span>
                                    {isDocVerified
                                      ? "Verified"
                                      : isDocRejected
                                      ? "Rejected"
                                      : isDocUploaded
                                      ? "Pending Review"
                                      : "Unverified"}
                                  </span>
                                </span>
                              </div>
                            </div>

                            {/* Rejection notice banner */}
                            {isDocRejected && doc.rejectionReason && (
                              <div className="mt-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-start gap-2">
                                <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                                <div>
                                  <span className="font-bold">Rejection Reason: </span>
                                  <span>{doc.rejectionReason}</span>
                                </div>
                              </div>
                            )}

                            {/* Verified By Details */}
                            {isDocVerified && doc.verifiedBy && (
                              <p className="text-[11px] text-emerald-700 font-semibold mt-2 flex items-center gap-1.5">
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                                <span>Verified by {doc.verifiedBy}</span>
                                {doc.verifiedAt && (
                                  <span className="text-[10px] text-slate-400 font-normal">
                                    ({new Date(doc.verifiedAt).toLocaleDateString("en-GB")})
                                  </span>
                                )}
                              </p>
                            )}
                          </div>

                          {/* Middle: File Attachment Status / Preview */}
                          {doc.fileUrl ? (
                            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between text-xs">
                              <div className="flex items-center gap-2 truncate">
                                <FileCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                                <span className="font-semibold text-slate-800 truncate">
                                  {doc.fileName || `${doc.name.replace(/[^a-zA-Z0-9]/g, "_")}.pdf`}
                                </span>
                                {doc.uploadedAt && (
                                  <span className="text-[10px] text-slate-400 font-medium shrink-0">
                                    • {new Date(doc.uploadedAt).toLocaleDateString("en-GB")}
                                  </span>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => setPreviewDoc(doc)}
                                className="text-blue-600 hover:text-blue-800 font-bold text-xs flex items-center gap-1 shrink-0 ml-2 cursor-pointer hover:underline"
                                title="View Document in Popup"
                              >
                                <Eye className="h-3.5 w-3.5" /> View
                              </button>
                            </div>
                          ) : (
                            <div
                              onClick={() => fileInputsRef.current[doc.id]?.click()}
                              className="p-3 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 hover:bg-slate-100/60 hover:border-blue-300 transition-colors text-center text-xs text-slate-500 font-medium cursor-pointer"
                            >
                              <Upload className="h-4 w-4 text-slate-400 mx-auto mb-1" />
                              <span>No file uploaded yet. Click to select file.</span>
                            </div>
                          )}

                          {/* Dedicated hidden file input for this individual document */}
                          <input
                            type="file"
                            ref={(el) => {
                              fileInputsRef.current[doc.id] = el;
                            }}
                            onChange={(e) => {
                              if (e.target.files && e.target.files[0]) {
                                handleDirectFileUpload(doc.id, e.target.files[0]);
                                e.target.value = "";
                              }
                            }}
                            className="hidden"
                            accept=".pdf,.png,.jpg,.jpeg"
                          />

                          {/* Bottom: Dedicated Individual Upload Button & Review Actions */}
                          <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                            {/* Individual Upload / Re-upload Button */}
                            {canUploadDoc ? (
                              <button
                                type="button"
                                onClick={() => fileInputsRef.current[doc.id]?.click()}
                                disabled={uploadingDocId === doc.id}
                                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50 ${
                                  isDocRejected
                                    ? "bg-rose-600 hover:bg-rose-700 text-white shadow-rose-600/20"
                                    : isDocUploaded
                                    ? "bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200"
                                    : "bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-600/20"
                                }`}
                              >
                                {uploadingDocId === doc.id ? (
                                  <>
                                    <div className="h-3.5 w-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                                    <span>Uploading...</span>
                                  </>
                                ) : (
                                  <>
                                    <Upload className="h-3.5 w-3.5" />
                                    <span>{isDocUploaded ? "Re-upload File" : `Upload ${doc.name.split(" ")[0]}`}</span>
                                  </>
                                )}
                              </button>
                            ) : <div />}

                            {/* Verification Actions (when file is uploaded) */}
                            <div className="flex items-center gap-1.5">
                              {canVerifyDoc && isDocUploaded && !isDocVerified && (
                                <button
                                  type="button"
                                  onClick={() => handleVerifyDocument(doc.id)}
                                  className="px-3 py-1.5 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 shadow-xs transition-all cursor-pointer flex items-center gap-1"
                                >
                                  <Check className="h-3.5 w-3.5" /> Verify
                                </button>
                              )}

                              {canRejectDoc && isDocUploaded && !isDocRejected && (
                                <button
                                  type="button"
                                  onClick={() => handleOpenRejectModal(doc.id, doc.name)}
                                  className="px-2.5 py-1.5 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold hover:bg-rose-100 transition-all cursor-pointer"
                                >
                                  Reject
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* 7. TIMELINE */}
            {activeTab === "timeline" && (
              <div className="space-y-6">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-800">Automated Progression History</h3>
                </div>

                <div className="space-y-4 relative pl-3 before:absolute before:left-5 before:top-2 before:bottom-2 before:w-0.5 before:bg-blue-100">
                  {(admission.timeline || []).map((event) => (
                    <div key={event.id} className="flex items-start gap-4 relative z-10">
                      <div
                        className={`h-6 w-6 rounded-full flex items-center justify-center text-xs shrink-0 ring-4 ring-white ${
                          event.completed ? "bg-indigo-600 text-white" : "bg-slate-200 text-slate-400"
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" />
                      </div>
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex-1">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-bold text-slate-800">{event.title}</h4>
                          <span className="text-[10px] font-medium text-slate-400">{event.timestamp}</span>
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5">{event.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 8. ACTIVITY LOGS */}
            {activeTab === "logs" && (
              <div className="space-y-6">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-800">Audit & Change Logs</h3>
                </div>

                <div className="border border-slate-200 rounded-xl overflow-x-auto min-w-0">
                  <table className="w-full text-left text-xs min-w-[500px]">
                    <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                      <tr>
                        <th className="p-3">User</th>
                        <th className="p-3">Action Description</th>
                        <th className="p-3">Date & Time</th>
                        <th className="p-3">IP Address</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(admission.activityLogs || []).map((log) => (
                        <tr key={log.id} className="hover:bg-slate-50">
                          <td className="p-3 font-bold text-slate-800">{log.user}</td>
                          <td className="p-3 font-medium text-slate-700">{log.action}</td>
                          <td className="p-3 text-slate-500">{log.date} at {log.time}</td>
                          <td className="p-3 font-mono text-slate-400">{log.ipAddress}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Summary & Quick Action Panel (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          {/* Quick Summary Card */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 pb-2">
              Workspace Quick Summary
            </h3>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">Admission Status:</span>
                <span className={`font-bold ${
                  admission.status === "Completed"
                    ? "text-emerald-600"
                    : admission.status === "Approved"
                    ? "text-purple-600"
                    : admission.status === "Cancelled"
                    ? "text-rose-600"
                    : "text-blue-600"
                }`}>
                  {admission.status}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">Fee Status:</span>
                <span className={`font-bold ${
                  calculatedFeeStatus === "Paid"
                    ? "text-emerald-600"
                    : calculatedFeeStatus === "Partial"
                    ? "text-amber-600"
                    : calculatedFeeStatus === "Not Configured"
                    ? "text-slate-500"
                    : "text-rose-600"
                }`}>
                  {calculatedFeeStatus}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">Documents Verified:</span>
                <span className={`font-bold ${
                  allRequiredVerified
                    ? "text-emerald-600"
                    : hasRejectedDocs
                    ? "text-rose-600"
                    : "text-purple-600"
                }`}>
                  {documentsSummaryText}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">Student Profile ID:</span>
                <span className="font-mono font-bold text-slate-800">
                  {admission.studentId || "Not Created Yet"}
                </span>
              </div>
              <div className="flex justify-between items-center pt-1 border-t border-slate-100">
                <span className="text-slate-500 font-medium">Outstanding Balance:</span>
                <span className={`font-bold ${calculatedPendingAmount === 0 ? "text-emerald-600" : "text-rose-600"}`}>
                  ₹{calculatedPendingAmount.toLocaleString("en-IN")}
                </span>
              </div>
            </div>
          </div>

          {/* Quick Action Buttons */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 pb-2">
              Quick Action Controls
            </h3>

            <div className="space-y-2">
              {/* 1. Collect Fee Payment */}
              {canCollectFee && (
                <button
                  onClick={() => onCollectFee(admission)}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 px-4 text-xs font-bold text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700 transition-all cursor-pointer"
                >
                  <IndianRupee className="h-4 w-4" />
                  <span>Collect Fee Payment</span>
                </button>
              )}

              {/* 2. Approve Admission */}
              {admission.status === "Approved" || admission.status === "Completed" ? (
                <button
                  disabled
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-purple-50 border border-purple-200 py-2.5 px-4 text-xs font-bold text-purple-700 cursor-not-allowed opacity-90"
                >
                  <CheckCircle2 className="h-4 w-4 text-purple-600" />
                  <span>Admission Approved</span>
                </button>
              ) : admission.status === "Cancelled" ? (
                <button
                  disabled
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-slate-100 border border-slate-200 py-2.5 px-4 text-xs font-bold text-slate-400 cursor-not-allowed"
                >
                  <XCircle className="h-4 w-4 text-slate-400" />
                  <span>Admission Cancelled</span>
                </button>
              ) : canApproveAdmission ? (
                <button
                  onClick={handleApproveAdmission}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-purple-600 py-2.5 px-4 text-xs font-bold text-white shadow-md shadow-purple-600/20 hover:bg-purple-700 transition-all cursor-pointer"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Approve Admission</span>
                </button>
              ) : null}

              {/* 3. Generate Student Profile & ID (Idempotent) */}
              {admission.studentId ? (
                <button
                  onClick={() => {
                    toast.info(`Active Student Profile: ${admission.studentId}`);
                    setActiveTab("student");
                  }}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-blue-50 border border-blue-200 py-2.5 px-4 text-xs font-bold text-blue-700 hover:bg-blue-100 transition-all cursor-pointer"
                >
                  <Award className="h-4 w-4 text-blue-600" />
                  <span>View Student Profile ({admission.studentId})</span>
                </button>
              ) : canGenerateStudent ? (
                <button
                  onClick={handleGenerateStudentId}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2.5 px-4 text-xs font-bold text-white shadow-md shadow-indigo-600/20 hover:bg-indigo-700 transition-all cursor-pointer"
                >
                  <Award className="h-4 w-4" />
                  <span>Generate Student Profile & ID</span>
                </button>
              ) : null}

              {/* 4. Complete Admission */}
              {admission.status === "Completed" ? (
                <button
                  disabled
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 py-2.5 px-4 text-xs font-bold text-emerald-700 cursor-not-allowed opacity-90"
                >
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  <span>Admission Completed</span>
                </button>
              ) : canApproveAdmission ? (
                <button
                  onClick={handleCompleteAdmission}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-slate-900 py-2.5 px-4 text-xs font-bold text-white shadow-md shadow-slate-900/20 hover:bg-slate-800 transition-all cursor-pointer"
                >
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                  <span>Complete Admission</span>
                </button>
              ) : null}

              {/* 5. Print Admission Form */}
              {canPrintAdmission && (
                <button
                  onClick={handlePrintAdmissionForm}
                  className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 px-4 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-all cursor-pointer"
                >
                  <Printer className="h-4 w-4 text-slate-500" />
                  <span>Print Admission Form</span>
                </button>
              )}

              {/* 6. Cancel Admission */}
              {admission.status === "Cancelled" ? (
                <button
                  disabled
                  className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-100 py-2.5 px-4 text-xs font-bold text-slate-400 cursor-not-allowed"
                >
                  <XCircle className="h-4 w-4 text-slate-400" />
                  <span>Admission Cancelled</span>
                </button>
              ) : canCancelAdmission ? (
                <button
                  onClick={() => {
                    setCancelCategory("Candidate Enrolled Elsewhere");
                    setCancelRemarks("");
                    setCancelAgreed(false);
                    setIsCancelModalOpen(true);
                  }}
                  className="w-full flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 py-2.5 px-4 text-xs font-bold text-rose-700 hover:bg-rose-100 transition-all cursor-pointer"
                >
                  <XCircle className="h-4 w-4 text-rose-600" />
                  <span>Cancel Admission</span>
                </button>
              ) : null}
            </div>
          </div>
        </div>

      {/* Upload Document Modal */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md p-6 space-y-4 animate-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Upload className="h-4.5 w-4.5 text-blue-600" /> Upload Candidate Document
              </h3>
              <button
                onClick={() => {
                  setIsUploadModalOpen(false);
                  resetUploadState();
                }}
                className="text-slate-400 hover:text-slate-700 cursor-pointer rounded-lg p-1 hover:bg-slate-100 transition-colors"
              >
                <XCircle className="h-5 w-5" />
              </button>
            </div>

            {/* Form Content */}
            <div className="space-y-4">
              {/* Document Type Dropdown */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Document Type</label>
                <select
                  value={uploadDocType}
                  onChange={(e) => {
                    setUploadDocType(e.target.value);
                    if (e.target.value !== "custom") {
                      setCustomDocName("");
                    }
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 font-semibold"
                >
                  <option value="" disabled>Select document type...</option>
                  {documents.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.status})
                    </option>
                  ))}
                  <option value="custom">Other / Custom Document</option>
                </select>
              </div>

              {/* Custom Document Name Input */}
              {uploadDocType === "custom" && (
                <div className="animate-in slide-in-from-top-2 duration-200">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Custom Document Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Income Certificate, Migration Certificate"
                    value={customDocName}
                    onChange={(e) => setCustomDocName(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 font-semibold"
                  />
                </div>
              )}

              {/* File Drop/Selection Area */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Select Document File</label>
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
                    selectedFile
                      ? "border-blue-500 bg-blue-50/20"
                      : "border-slate-300 hover:border-blue-400 bg-slate-50 hover:bg-slate-100/50"
                  }`}
                >
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    className="hidden"
                    accept=".pdf,.png,.jpg,.jpeg"
                  />
                  {selectedFile ? (
                    <div className="space-y-2">
                      <FileText className="h-8 w-8 text-blue-600 mx-auto animate-bounce" />
                      <div>
                        <p className="text-xs font-bold text-slate-800 truncate max-w-[280px] mx-auto">
                          {selectedFile.name}
                        </p>
                        <p className="text-[10px] text-slate-400 font-semibold">
                          {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedFile(null);
                        }}
                        className="text-[10px] text-red-500 font-bold hover:underline cursor-pointer"
                      >
                        Remove File
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <Upload className="h-8 w-8 text-slate-400 mx-auto" />
                      <div className="text-xs text-slate-500 font-medium">
                        <span className="text-blue-600 font-bold">Click to upload</span> or drag and drop
                      </div>
                      <p className="text-[10px] text-slate-400 font-semibold">
                        Supports PDF, PNG, JPG up to 10MB
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setIsUploadModalOpen(false);
                  resetUploadState();
                }}
                disabled={isUploading}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleUploadSubmit}
                disabled={isUploading || !selectedFile || !uploadDocType || (uploadDocType === "custom" && !customDocName.trim())}
                className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-md cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
              >
                {isUploading ? (
                  <>
                    <div className="h-3 w-3 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Uploading...</span>
                  </>
                ) : (
                  <>
                    <Upload className="h-3.5 w-3.5" />
                    <span>Upload Document</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Document Reason Modal */}
      {isRejectModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md p-6 space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <AlertCircle className="h-4.5 w-4.5 text-rose-600" /> Reject Candidate Document
              </h3>
              <button
                onClick={() => setIsRejectModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer rounded-lg p-1 hover:bg-slate-100 transition-colors"
              >
                <XCircle className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              <p className="text-xs text-slate-600 leading-relaxed">
                You are rejecting <span className="font-bold text-slate-900">{rejectDocName}</span>. Please specify the verification failure reason so the candidate or branch officer can take corrective action:
              </p>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Rejection Reason</label>
                <textarea
                  rows={3}
                  placeholder="e.g. Blurred photocopy, certificate expired, name mismatch, missing official seal..."
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-rose-500 font-semibold"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsRejectModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmRejectDocument}
                disabled={!rejectReason.trim()}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-md cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Approval Validation Modal */}
      {isApprovalModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-lg p-6 space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <ShieldCheck className="h-4.5 w-4.5 text-purple-600" /> Admission Approval Validation
              </h3>
              <button
                onClick={() => setIsApprovalModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer rounded-lg p-1 hover:bg-slate-100 transition-colors"
              >
                <XCircle className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              <p className="text-xs text-slate-600 leading-relaxed">
                Before approving admission for <span className="font-bold text-slate-900">{admission.studentName}</span>, all mandatory institutional requirements must be satisfied:
              </p>

              <div className="space-y-2">
                {approvalCriteria.map((item) => (
                  <div
                    key={item.id}
                    className={`p-3 rounded-xl border flex items-start justify-between gap-3 ${
                      item.passed
                        ? "bg-emerald-50/60 border-emerald-200/80 text-emerald-950"
                        : "bg-rose-50/70 border-rose-200 text-rose-950"
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      {item.passed ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <h4 className="text-xs font-bold">{item.title}</h4>
                        <p className="text-[11px] opacity-80 mt-0.5">{item.description}</p>
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full shrink-0 ${
                        item.passed
                          ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                          : "bg-rose-100 text-rose-800 border border-rose-300"
                      }`}
                    >
                      {item.passed ? "Passed" : "Incomplete"}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsApprovalModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                Close & Review
              </button>
              {approvalCriteria.every((c) => c.passed) && (
                <button
                  type="button"
                  onClick={() => {
                    setIsApprovalModalOpen(false);
                    handleApproveAdmission();
                  }}
                  className="px-4 py-2 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-xl shadow-md cursor-pointer"
                >
                  Confirm Approval
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Completion Conditions Modal */}
      {isCompletionModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-lg p-6 space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600" /> Complete Admission Requirements
              </h3>
              <button
                onClick={() => setIsCompletionModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer rounded-lg p-1 hover:bg-slate-100 transition-colors"
              >
                <XCircle className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="p-3 bg-blue-50 rounded-xl border border-blue-200 text-xs text-blue-900">
                To finalize and mark an admission as <strong>Completed</strong>, all 4 prerequisite institutional conditions must be verified and satisfied.
              </div>

              <div className="space-y-2">
                {completionCriteria.map((cond) => (
                  <div
                    key={cond.id}
                    className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 ${
                      cond.passed
                        ? "bg-emerald-50/70 border-emerald-200 text-emerald-950"
                        : "bg-rose-50/70 border-rose-200 text-rose-950"
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      {cond.passed ? (
                        <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <AlertCircle className="h-4.5 w-4.5 text-rose-600 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs font-bold">{cond.title}</h4>
                          <span
                            className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                              cond.passed
                                ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                                : "bg-rose-100 text-rose-800 border border-rose-200"
                            }`}
                          >
                            {cond.passed ? "Passed" : "Incomplete"}
                          </span>
                        </div>
                        <p className="text-[11px] opacity-80 mt-1">{cond.description}</p>
                      </div>
                    </div>

                    {!cond.passed && cond.fixAction && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsCompletionModalOpen(false);
                          if (cond.fixAction === "approve") {
                            handleApproveAdmission();
                          } else if (cond.fixAction === "studentId") {
                            handleGenerateStudentId();
                          } else if (cond.fixAction === "documents") {
                            setActiveTab("documents");
                          } else if (cond.fixAction === "fee") {
                            onCollectFee(admission);
                          }
                        }}
                        className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 shrink-0 shadow-2xs cursor-pointer"
                      >
                        {cond.fixAction === "approve"
                          ? "Approve"
                          : cond.fixAction === "studentId"
                          ? "Generate ID"
                          : cond.fixAction === "documents"
                          ? "Documents"
                          : "Collect Fee"}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsCompletionModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleCompleteAdmission}
                disabled={!completionCriteria.every((c) => c.passed)}
                className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-md cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>Finalize & Complete Admission</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Admission Confirmation Modal with Audit Trail */}
      {isCancelModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md p-6 space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <XCircle className="h-4.5 w-4.5 text-rose-600" /> Cancel Admission Application
              </h3>
              <button
                onClick={() => setIsCancelModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer rounded-lg p-1 hover:bg-slate-100 transition-colors"
              >
                <XCircle className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-[11px] text-amber-900 font-medium">
                <strong>Audit Compliance Notice:</strong> Cancelling an admission stops further processing. All student records, recorded fee receipts, document proofs, and activity logs remain permanently preserved in the system for regulatory auditing.
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                Confirm cancellation for candidate <span className="font-bold text-slate-900">{admission.studentName}</span> ({admission.admissionNo}):
              </p>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Reason Category</label>
                <select
                  value={cancelCategory}
                  onChange={(e) => setCancelCategory(e.target.value)}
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
                  placeholder="Provide detailed explanation and notes for institutional audit..."
                  value={cancelRemarks}
                  onChange={(e) => setCancelRemarks(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-rose-500 font-medium"
                />
              </div>

              <label className="flex items-start gap-2 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cancelAgreed}
                  onChange={(e) => setCancelAgreed(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-rose-600 focus:ring-rose-500"
                />
                <span className="text-[11px] text-slate-600 leading-tight">
                  I confirm that this admission is to be cancelled. I understand that this action is irreversible and the record will be retained permanently in audit history.
                </span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsCancelModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                Keep Active
              </button>
              <button
                type="button"
                onClick={confirmCancelAdmission}
                disabled={!cancelAgreed}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-md cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Confirm Cancellation
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Document In-Page Preview Modal (Does not open separate tab) */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setPreviewDoc(null)}
        >
          <div
            className="relative w-full max-w-4xl h-[85vh] bg-white rounded-3xl shadow-2xl flex flex-col overflow-hidden border border-slate-100"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/90">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2.5 rounded-2xl bg-blue-50 text-blue-600 border border-blue-100/80 shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-slate-800 truncate">
                      {previewDoc.name}
                    </h3>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                        previewDoc.status === "Verified"
                          ? "bg-emerald-100 text-emerald-800"
                          : previewDoc.status === "Rejected"
                          ? "bg-rose-100 text-rose-800"
                          : "bg-blue-100 text-blue-800"
                      }`}
                    >
                      {previewDoc.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 truncate mt-0.5">
                    {admission.studentName} • {admission.admissionNo} • {admission.course}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {previewDoc.fileUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      const a = document.createElement("a");
                      a.href = previewDoc.fileUrl!;
                      a.download = previewDoc.fileName || `${previewDoc.name.replace(/\s+/g, "_")}`;
                      document.body.appendChild(a);
                      a.click();
                      document.body.removeChild(a);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors shadow-2xs cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-slate-600" />
                    <span>Download</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setPreviewDoc(null)}
                  className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                  title="Close Preview"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Viewer Body */}
            <div className="flex-1 bg-slate-900/90 flex items-center justify-center p-4 min-h-0 overflow-auto">
              {previewDoc.fileUrl ? (
                previewDoc.fileUrl.match(/\.(jpg|jpeg|png|webp|gif|svg)$/i) || previewDoc.fileUrl.startsWith("data:image/") ? (
                  <img
                    src={previewDoc.fileUrl}
                    alt={previewDoc.name}
                    className="max-h-full max-w-full object-contain rounded-lg shadow-2xl"
                  />
                ) : (
                  <iframe
                    src={`${previewDoc.fileUrl}#toolbar=0`}
                    title={previewDoc.name}
                    className="w-full h-full rounded-2xl bg-white shadow-xl border border-slate-700/50"
                  />
                )
              ) : (
                <div className="text-center p-8 bg-slate-800 rounded-2xl border border-slate-700 max-w-md text-white">
                  <FileText className="w-12 h-12 text-blue-400 mx-auto mb-3" />
                  <p className="font-bold text-sm">No preview file found</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  </div>
);
}
