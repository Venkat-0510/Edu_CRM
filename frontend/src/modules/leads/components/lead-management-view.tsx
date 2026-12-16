"use client";

import React, { useState, useMemo, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  Building2,
  Calendar,
  Plus,
  Search,
  RotateCcw,
  Filter,
  Eye,
  Phone,
  MoreHorizontal,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  Flame,
  ChevronDown,
  Sparkles,
  UserCheck,
  UserPlus,
  CheckCircle2,
  XCircle,
  Clock,
  ArrowUpRight,
  AlertTriangle,
  Trash2,
  ShieldCheck,
  Copy,
  Edit3,
  RefreshCw,
  MessageSquare,
  Users
} from "lucide-react";
import { mockLeads, leadStatsSummary, LeadRecord } from "@/mock/lead-mock";
import { apiFetch } from "@/lib/api-client";
import { hasActionPermission, getUserRoleClassification } from "@/lib/use-permissions";
import { mockUsers } from "@/mock/user-mock";
import { AddLeadModal } from "./add-lead-modal";
import { LeadDetailsModal } from "./lead-details-modal";
import { LeadDetailsView } from "./lead-details-view";
import { BulkImportModal } from "./bulk-import-modal";
import { ChangeStatusModal } from "./change-status-modal";
import { ReassignCounselorModal } from "./reassign-counselor-modal";
import { DeleteLeadDialog } from "./delete-lead-dialog";
import { DuplicateTimelineModal } from "./duplicate-timeline-modal";
import { WhatsAppGroupInviteModal } from "@/modules/communication/components/whatsapp-group-invite-modal";
import { DateRangePickerPopover } from "./date-range-picker-popover";
import { FileSpreadsheet as FileSpreadsheetIcon } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { resolveBranchName, matchBranchFilter } from "@/lib/branch-filter-utils";
import { openWhatsAppChat, openCrmWhatsApp, WhatsAppIcon } from "@/lib/whatsapp";
import {
  fetchAllAcademicMasters,
  getStoredCourses,
  getStoredLeadSources,
  CourseMaster,
  LeadSourceMaster,
} from "@/lib/academic-masters-utils";

import { useCRMStore } from "@/store/use-crm-store";
import { useSystemUsers } from "@/lib/use-system-users";
import { useSystemBranches } from "@/lib/use-system-branches";

interface LeadManagementViewProps {
  onViewChange?: (view: string) => void;
}

export function LeadManagementView({ onViewChange }: LeadManagementViewProps) {
  const { systemUsers, assignableUsers } = useSystemUsers();
  const { branchNames } = useSystemBranches();
  const [masterCourses, setMasterCourses] = useState<CourseMaster[]>(() => getStoredCourses());
  const [masterLeadSources, setMasterLeadSources] = useState<LeadSourceMaster[]>(() => getStoredLeadSources());

  React.useEffect(() => {
    const loadMasters = async () => {
      try {
        const data = await fetchAllAcademicMasters();
        if (data) {
          if (data.courses?.length) setMasterCourses(data.courses);
          if (data.leadSources?.length) setMasterLeadSources(data.leadSources);
        }
      } catch (err) {
        console.warn("Failed fetching masters in lead management view:", err);
      }
    };
    loadMasters();

    const handleUpdate = () => {
      setMasterCourses(getStoredCourses());
      setMasterLeadSources(getStoredLeadSources());
    };
    window.addEventListener("crm_masters_updated", handleUpdate);
    return () => window.removeEventListener("crm_masters_updated", handleUpdate);
  }, []);
  const user = useCRMStore((state) => state.user);
  const activePanel = useCRMStore((state) => state.activePanel);
  const pathname = typeof window !== "undefined" ? window.location.pathname.toLowerCase() : "";
  const roleClass = getUserRoleClassification(user, activePanel);

  const isTelecaller =
    roleClass.isTelecaller ||
    pathname.includes("/telecaller");

  const isCounselor =
    !isTelecaller && (
      roleClass.isCounselor ||
      pathname.includes("/counselor") ||
      pathname.includes("/counsilor")
    );

  const isSuperAdmin =
    !isTelecaller && !isCounselor && (
      roleClass.isSuperAdmin ||
      pathname.includes("/super-admin") ||
      pathname.includes("/crafzio")
    );

  const isBranchAdmin =
    !isTelecaller && !isCounselor && !isSuperAdmin && (
      roleClass.isBranchAdmin ||
      pathname.includes("/branch-admin")
    );

  const isLeadAdmin = isBranchAdmin || isSuperAdmin;

  const canCreateLead =
    hasActionPermission(user, "leads.create") || hasActionPermission(user, "leads.add_single");
  const canImportLeads =
    isLeadAdmin &&
    (hasActionPermission(user, "leads.import") || hasActionPermission(user, "leads.bulk_add"));
  const canEditLead = hasActionPermission(user, "leads.edit");
  const canDeleteLead = hasActionPermission(user, "leads.delete");
  const canExportLeads =
    hasActionPermission(user, "leads.export") || hasActionPermission(user, "reports.export_excel");
  const canAssignLeads = hasActionPermission(user, "leads.assign");

  // Helper to load and merge custom/imported leads + assignments from localStorage
  const loadLeadsData = (): LeadRecord[] => {
    if (typeof window === "undefined") return [];
    try {
      // Purge cached leads if purge flag is not set
      if (localStorage.getItem("crm_full_clean_slate_v6") !== "true") {
        localStorage.setItem("system_leads_list", "[]");
        localStorage.setItem("system_admissions_list", "[]");
        localStorage.setItem("system_students_list", "[]");
        localStorage.setItem("system_counseling_list", "[]");
        localStorage.setItem("system_followups_list", "[]");
        localStorage.setItem("system_finance_payments", "[]");
        localStorage.setItem("crm_student_payments", "[]");
        localStorage.setItem("crm_reassigned_leads_map", "{}");
        localStorage.setItem("crm_telecaller_leads_map", "{}");
        localStorage.setItem("crm_counselor_leads_map", "{}");
        localStorage.setItem("crm_active_whatsapp_lead", "");
        const purgeList = [
          '75e6e95b-e336-4571-a05e-66e3fcbaab6c', 'LEAD-5991', '5991', 'ADM-2026-5991', 'adm-ADM-2026-5991', 'adm-5991', 'adm-2026-5991',
          '5341be08-9c33-43f1-b725-49cf8a3c210e', 'LEAD-2927', '2927', 'ADM-2026-2927', 'adm-ADM-2026-2927', 'adm-2927', 'adm-2026-2927',
          'a5f886fa-8c94-4f3b-92af-97d26db2aa9c', 'LEAD-1554', '1554', 'ADM-2026-1554', 'adm-ADM-2026-1554', 'adm-1554', 'adm-2026-1554',
          'ac5e385a-dc9c-439b-bed7-8685840acd7f', 'LEAD-9541', '9541', 'ADM-2026-9541', 'adm-ADM-2026-9541', 'adm-9541', 'adm-2026-9541',
          'd3bff0d3-1ed3-4991-b5d4-e1fa43de4519', 'LEAD-6864', '6864', 'ADM-2026-6864', 'adm-ADM-2026-6864', 'adm-6864', 'adm-2026-6864',
          'dc7eec8d-0e73-41e1-9074-17d034794e60', 'LEAD-3548', '3548', 'ADM-2026-3548', 'adm-ADM-2026-3548', 'adm-3548', 'adm-2026-3548',
          '17ae7fa0-507f-4e71-a5f8-2849d54c176d', 'LEAD-2967', '2967', 'ADM-2026-2967', 'adm-ADM-2026-2967', 'adm-2967', 'adm-2026-2967',
          'LEAD-3773', '3773', 'CNS-3773', 'FLP-3773', 'lead-1792601022547'
        ];
        localStorage.setItem("crm_deleted_leads_set", JSON.stringify(purgeList.map(x => x.toLowerCase())));
        localStorage.setItem("crm_full_clean_slate_v6", "true");
        return [];
      }

      const storedMap = JSON.parse(localStorage.getItem("crm_reassigned_leads_map") || "{}");
      const telecallerMap = JSON.parse(localStorage.getItem("crm_telecaller_leads_map") || "{}");
      const storedLeads: LeadRecord[] = JSON.parse(localStorage.getItem("system_leads_list") || "[]");
      const rawDeletedList: string[] = JSON.parse(localStorage.getItem("crm_deleted_leads_set") || "[]");
      // Clean out any phone numbers from deletedSet so phone numbers never suppress active leads
      const sanitizedDeletedList = rawDeletedList.filter((item) => {
        const clean = String(item).replace(/^mob-/i, "").trim();
        return !/^\d{7,15}$/.test(clean);
      });
      if (sanitizedDeletedList.length !== rawDeletedList.length) {
        localStorage.setItem("crm_deleted_leads_set", JSON.stringify(sanitizedDeletedList));
      }
      const deletedSet = new Set<string>(sanitizedDeletedList);

      const seenIds = new Set<string>();
      const combined: LeadRecord[] = [];

      const isDeleted = (l: any) => {
        if (!deletedSet.size) return false;
        const id = l.id ? String(l.id).trim() : "";
        const leadId = l.leadId ? String(l.leadId).trim() : "";
        const rawNum = (leadId || id).replace(/^LEAD-?/i, "").replace(/^cns-?/i, "").replace(/^flp-?/i, "");

        if (id && deletedSet.has(id)) return true;
        if (leadId && deletedSet.has(leadId)) return true;
        if (rawNum && (deletedSet.has(rawNum) || deletedSet.has(`LEAD-${rawNum}`) || deletedSet.has(`CNS-${rawNum}`))) return true;
        return false;
      };

      const currentUser = useCRMStore.getState().user;
      const currentOrgId = currentUser?.organizationId;
      const isDefaultOrg = !currentOrgId || currentOrgId === "org-vidyavahini" || currentOrgId === "org-1" || currentOrgId === "5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3";

      const processLead = (l: any) => {
        const idVal = l.id;
        const leadIdVal = l.leadId;

        let studentName = (l.studentName || "").trim();
        let mobile = (l.mobile || "").trim();
        let interestedCourse = (l.interestedCourse || "").trim();
        let leadSource = (l.leadSource || "").trim();

        // If skeleton lead without student name and mobile, skip
        if (!studentName && (!mobile || mobile === "-")) {
          return;
        }

        // Never load removed lead-1792601022547
        if (idVal === "lead-1792601022547" || leadIdVal === "lead-1792601022547" || (mobile && mobile.includes("8777596422"))) {
          return;
        }

        const isDup =
          (idVal && seenIds.has(idVal)) ||
          (leadIdVal && seenIds.has(leadIdVal));

        const matchesOrg = !currentOrgId || !l.organizationId || l.organizationId === currentOrgId;

        if (matchesOrg && !isDup && !isDeleted(l)) {
          if (idVal) seenIds.add(idVal);
          if (leadIdVal) seenIds.add(leadIdVal);

          // Check explicit telecaller assignment in telecallerMap or lead object
          const rawTele =
            telecallerMap[l.id] ||
            telecallerMap[l.leadId] ||
            l.telecaller ||
            l.assignedTelecaller ||
            "";
          const resolvedTelecaller =
            rawTele && rawTele !== "Unassigned" ? rawTele : "Unassigned";

          // Check explicit counselor assignment in storedMap or lead object
          let rawCoun =
            storedMap[l.id] ||
            storedMap[l.leadId] ||
            l.counselor ||
            "";

          // Sanity check: If rawCoun matches the assigned telecaller name (e.g. "vishnu p"),
          // it was mistakenly saved to counselor map when only telecaller was assigned!
          if (rawCoun && resolvedTelecaller !== "Unassigned" && rawCoun.trim().toLowerCase() === resolvedTelecaller.trim().toLowerCase()) {
            rawCoun = "";
            if (storedMap[l.id]) delete storedMap[l.id];
            if (storedMap[l.leadId]) delete storedMap[l.leadId];
          }

          const resolvedCounselor =
            rawCoun && rawCoun !== "Unassigned" ? rawCoun : "Unassigned";

          // Overall assignedTo represents primary active assignee (telecaller or counselor), or "Unassigned"
          const resolvedAssigned =
            resolvedCounselor !== "Unassigned"
              ? resolvedCounselor
              : resolvedTelecaller !== "Unassigned"
              ? resolvedTelecaller
              : (l.assignedTo && l.assignedTo !== "Unassigned" && l.assignedTo !== "Rahul Kumar" ? l.assignedTo : "Unassigned");

          combined.push({
            ...l,
            studentName: studentName || l.studentName || "Student Lead",
            mobile: mobile || l.mobile || "-",
            interestedCourse: (interestedCourse || l.interestedCourse || "-") as any,
            leadSource: (leadSource || l.leadSource || "-") as any,
            assignedTo: resolvedAssigned,
            telecaller: resolvedTelecaller,
            assignedTelecaller: resolvedTelecaller,
            counselor: resolvedCounselor,
            status: l.status || "Open",
            priority: l.priority || "Medium",
            branch: l.branch || "V-TECH SOLUTIONS",
            createdDate: l.createdDate || new Date().toLocaleDateString("en-GB"),
          });
        }
      };

      // 1. Custom / Imported leads take priority (Never filter these by dummy names)
      storedLeads.forEach(processLead);

      return combined;
    } catch (e) {
      return [];
    }
  };

  // Leads Data State
  const [leads, setLeads] = useState<LeadRecord[]>(loadLeadsData);

  // Fetch backend leads and merge with localStorage for cross-browser and real-time sync
  const syncBackendLeads = React.useCallback(async () => {
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/leads?limit=1000`, {
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      }).catch(() => null);

      if (res && res.ok) {
        const json = await res.json().catch(() => null);
        if (json && json.success && json.data) {
          // 1. Sync assignments into crm_reassigned_leads_map and crm_telecaller_leads_map
          if (json.data.assignments) {
            try {
              const storedMap = JSON.parse(localStorage.getItem("crm_reassigned_leads_map") || "{}");
              const telecallerMap = JSON.parse(localStorage.getItem("crm_telecaller_leads_map") || "{}");
              Object.entries(json.data.assignments).forEach(([k, v]: [string, any]) => {
                const role = typeof v === "object" ? (v?.assignedToRole || "") : "";
                const isTeleRole = role.toLowerCase().includes("tele") || Boolean(v?.telecaller && v?.telecaller !== "Unassigned");

                const tele = typeof v === "object" ? (v?.telecaller || v?.assignedTelecaller || (isTeleRole ? v?.assignedTo : null)) : null;
                if (tele && tele !== "Unassigned") {
                  telecallerMap[k] = tele;
                }

                const coun = typeof v === "object" ? v?.counselor : null;
                if (coun && coun !== "Unassigned") {
                  storedMap[k] = coun;
                } else if (isTeleRole) {
                  if (storedMap[k] && (storedMap[k] === tele || storedMap[k] === v?.assignedTo)) {
                    delete storedMap[k];
                  }
                } else {
                  const assignee = typeof v === "object" ? v?.assignedTo : v;
                  if (assignee && assignee !== "Unassigned" && !isTeleRole) {
                    storedMap[k] = assignee;
                  }
                }
              });
              localStorage.setItem("crm_reassigned_leads_map", JSON.stringify(storedMap));
              localStorage.setItem("crm_telecaller_leads_map", JSON.stringify(telecallerMap));
            } catch (e) { }
          }

          // Sync any deleted leads tracked on backend (ignoring phone numbers)
          const rawStoredDeleted: string[] = JSON.parse(localStorage.getItem("crm_deleted_leads_set") || "[]");
          const deletedSet = new Set<string>(
            rawStoredDeleted.filter((item: string) => !/^\d{7,15}$/.test(String(item).replace(/^mob-/i, "").trim()))
          );
          if (json.data.deletedLeadIds && Array.isArray(json.data.deletedLeadIds)) {
            json.data.deletedLeadIds.forEach((id: string) => {
              const clean = String(id).replace(/^mob-/i, "").trim();
              if (!/^\d{7,15}$/.test(clean)) {
                deletedSet.add(id);
              }
            });
            localStorage.setItem("crm_deleted_leads_set", JSON.stringify(Array.from(deletedSet)));
          }

          const isDeletedRecord = (item: any) => {
            if (!item) return false;
            const id = item.id ? String(item.id).trim() : "";
            const leadId = item.leadId || item.leadNumber ? String(item.leadId || item.leadNumber).trim() : "";
            const rawNum = (leadId || id).replace(/^LEAD-?/i, "").replace(/^cns-?/i, "").replace(/^flp-?/i, "");

            if (id && deletedSet.has(id)) return true;
            if (leadId && deletedSet.has(leadId)) return true;
            if (rawNum && (deletedSet.has(rawNum) || deletedSet.has(`LEAD-${rawNum}`) || deletedSet.has(`CNS-${rawNum}`))) return true;
            return false;
          };

          const rawItems = [
            ...(json.data.importedLeads || []),
            ...(json.data.items || []),
            ...(json.data.assignedLeads || [])
          ].filter((bl: any) => !isDeletedRecord(bl));

          if (rawItems.length === 0) {
            localStorage.setItem("system_leads_list", JSON.stringify([]));
            setLeads([]);
          } else {
            const seenIds = new Set<string>();
            const seenMobiles = new Set<string>();

            let addedNew = false;
            const newToSave: any[] = [];

            rawItems.forEach((bl: any) => {
              const bId = bl.id;
              const bLeadId = bl.leadId;

              const matchIdx = newToSave.findIndex(
                (l: any) => (bId && (l.id === bId || l.leadId === bId)) || (bLeadId && (l.id === bLeadId || l.leadId === bLeadId))
              );

              if (matchIdx !== -1) {
                const prev = newToSave[matchIdx];
                const merged = {
                  ...prev,
                  ...bl,
                  // Preserve non-empty fields if bl is missing them
                  studentName: bl.studentName || prev.studentName,
                  mobile: bl.mobile || prev.mobile,
                  email: (bl.email && bl.email !== "-") ? bl.email : (prev.email || bl.email),
                  fatherName: bl.fatherName || bl.parentName || (prev as any).fatherName || (prev as any).parentName || "",
                  motherName: bl.motherName || (prev as any).motherName || "",
                  parentName: bl.parentName || bl.fatherName || (prev as any).parentName || (prev as any).fatherName || "",
                  parentMobile: bl.parentMobile || bl.guardianMobile || (prev as any).parentMobile || (prev as any).guardianMobile || "",
                  guardianMobile: bl.guardianMobile || bl.parentMobile || (prev as any).guardianMobile || (prev as any).parentMobile || "",
                  dateOfBirth: bl.dateOfBirth || (prev as any).dateOfBirth || "",
                  gender: bl.gender || (prev as any).gender || "",
                  address: bl.address || (prev as any).address || "",
                  city: bl.city || (prev as any).city || "",
                  state: bl.state || (prev as any).state || "",
                  pincode: bl.pincode || (prev as any).pincode || "",
                  leadSource: bl.leadSource || prev.leadSource || "-",
                  interestedCourse: bl.interestedCourse || prev.interestedCourse || "-",
                  course: bl.course || bl.interestedCourse || (prev as any).course || prev.interestedCourse || "-",
                  preferredMode: bl.preferredMode || bl.mode || bl.program || (prev as any).preferredMode || (prev as any).mode || (prev as any).program || "",
                  mode: bl.mode || bl.preferredMode || bl.program || (prev as any).mode || (prev as any).preferredMode || (prev as any).program || "",
                  program: bl.program || bl.preferredMode || (prev as any).program || "",
                  specialization: bl.specialization || (prev as any).specialization || "",
                  preferredBatch: bl.preferredBatch || bl.batch || (prev as any).preferredBatch || (prev as any).batch || "",
                  batch: bl.batch || bl.preferredBatch || (prev as any).batch || (prev as any).preferredBatch || "",
                  qualification: bl.qualification || (prev as any).qualification || "",
                  passingYear: bl.passingYear || (prev as any).passingYear || "",
                  percentage: bl.percentage || (prev as any).percentage || "",
                  assignedTo: (bl.assignedTo && bl.assignedTo !== "Unassigned") ? bl.assignedTo : (prev.assignedTo || bl.assignedTo),
                  counselor: (bl.counselor && bl.counselor !== "Unassigned") ? bl.counselor : (prev.counselor || bl.counselor),
                  telecaller: (bl.telecaller && bl.telecaller !== "Unassigned") ? bl.telecaller : (prev.telecaller || bl.telecaller),
                  assignedTelecaller: (bl.assignedTelecaller && bl.assignedTelecaller !== "Unassigned") ? bl.assignedTelecaller : (prev.assignedTelecaller || bl.assignedTelecaller),
                  status: bl.status || prev.status,
                  counselingDate: bl.counselingDate || (prev as any).counselingDate,
                  counselingMode: bl.counselingMode || (prev as any).counselingMode,
                };

                if (JSON.stringify(prev) !== JSON.stringify(merged)) {
                  newToSave[matchIdx] = merged;
                  addedNew = true;
                }
              } else {
                // Only push if bl has lead content (studentName or mobile)
                if (bl.studentName || bl.mobile || bl.firstName) {
                  if (bId) seenIds.add(bId);
                  if (bLeadId) seenIds.add(bLeadId);
                  newToSave.push(bl);
                  addedNew = true;
                }
              }
            });

            const finalFiltered = newToSave.filter((l: any) => !isDeletedRecord(l));
            localStorage.setItem("system_leads_list", JSON.stringify(finalFiltered));
            setLeads(loadLeadsData());
          }
        }
      }
    } catch (err) {
      // Silent fallback
    }
  }, []);

  React.useEffect(() => {
    void syncBackendLeads();

    const handleSync = () => {
      setLeads(loadLeadsData());
      void syncBackendLeads();
    };

    window.addEventListener("leads_updated", handleSync);
    window.addEventListener("counseling_updated", handleSync);
    window.addEventListener("followups_updated", handleSync);
    window.addEventListener("admissions_updated", handleSync);
    window.addEventListener("crm_lead_created", handleSync);
    window.addEventListener("storage", handleSync);
    window.addEventListener("focus", handleSync);

    const intervalTimer = setInterval(() => {
      void syncBackendLeads();
    }, 15000);

    return () => {
      window.removeEventListener("leads_updated", handleSync);
      window.removeEventListener("counseling_updated", handleSync);
      window.removeEventListener("followups_updated", handleSync);
      window.removeEventListener("admissions_updated", handleSync);
      window.removeEventListener("crm_lead_created", handleSync);
      window.removeEventListener("storage", handleSync);
      window.removeEventListener("focus", handleSync);
      clearInterval(intervalTimer);
    };
  }, [syncBackendLeads]);

  const handleBulkImportSuccess = (newLeads: LeadRecord[]) => {
    if (typeof window !== "undefined") {
      try {
        const existingStored: LeadRecord[] = JSON.parse(localStorage.getItem("system_leads_list") || "[]");
        const seenIds = new Set<string>();
        const seenMobiles = new Set<string>();

        existingStored.forEach((l: any) => {
          if (l.id) seenIds.add(l.id);
          if (l.leadId) seenIds.add(l.leadId);
          const mob = (l.mobile || "").replace(/[^\d]/g, "");
          if (mob && mob.length >= 7) seenMobiles.add(mob);
        });

        const uniqueNew = newLeads.filter((nl) => {
          const mob = (nl.mobile || "").replace(/[^\d]/g, "");
          if (nl.id && seenIds.has(nl.id)) return false;
          if (nl.leadId && seenIds.has(nl.leadId)) return false;
          if (mob && mob.length >= 7 && seenMobiles.has(mob)) return false;
          return true;
        });

        const updated = [...uniqueNew, ...existingStored];
        localStorage.setItem("system_leads_list", JSON.stringify(updated));
        window.dispatchEvent(new Event("leads_updated"));
        window.dispatchEvent(new Event("crm_lead_created"));
      } catch (err) {
        console.error("Local storage lead save error:", err);
      }
    }
  };

  const selectedBranchId = useCRMStore((state) => state.selectedBranchId);
  const organizations = useCRMStore((state) => state.organizations);

  const [activeTab, setActiveTab] = useState<string>("All Leads");

  // Filters State
  const userBranchNameResolved = user?.branchName || user?.branch || user?.branchId || "";
  const defaultBranch = !isSuperAdmin ? (resolveBranchName(userBranchNameResolved) || "All Branches") : "All Branches";
  const [selectedBranch, setSelectedBranch] = useState<string>(defaultBranch);

  // Sync selectedBranch filter with header branch selector in store
  React.useEffect(() => {
    if (!isSuperAdmin) {
      const bName = user?.branchName || user?.branch || user?.branchId || "";
      setSelectedBranch(resolveBranchName(bName) || "All Branches");
      return;
    }
    if (!selectedBranchId || selectedBranchId === "branch-all" || selectedBranchId === "All Branches") {
      setSelectedBranch("All Branches");
    } else {
      setSelectedBranch(resolveBranchName(selectedBranchId));
    }
  }, [selectedBranchId, isSuperAdmin, user]);
  const [dateRange, setDateRange] = useState<string>("01 May 2024 - 31 May 2024");
  const [selectedStartDate, setSelectedStartDate] = useState<string>("01 May 2024");
  const [selectedEndDate, setSelectedEndDate] = useState<string>("31 May 2024");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [sourceFilter, setSourceFilter] = useState<string>("All");

  // Listen for universal topbar search selection
  useEffect(() => {
    const handleLeadSearchSelect = (e: any) => {
      const q = e?.detail?.studentName || e?.detail?.mobile || e?.detail?.leadId || "";
      if (q) setSearchQuery(q);
    };
    const cached = typeof window !== "undefined" ? sessionStorage.getItem("crm_active_lead_search") : null;
    if (cached) {
      setSearchQuery(cached);
      sessionStorage.removeItem("crm_active_lead_search");
    }
    window.addEventListener("crm_lead_search_selected", handleLeadSearchSelect);
    return () => window.removeEventListener("crm_lead_search_selected", handleLeadSearchSelect);
  }, []);
  const [assignedFilter, setAssignedFilter] = useState<string>("All");
  const [courseFilter, setCourseFilter] = useState<string>("All");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [priorityFilter, setPriorityFilter] = useState<string>("All");

  // Pagination State
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [itemsPerPage, setItemsPerPage] = useState<number>(10);

  // Modal States
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState<boolean>(false);
  const [isBulkImportOpen, setIsBulkImportOpen] = useState<boolean>(false);
  const [isChangeStatusOpen, setIsChangeStatusOpen] = useState<boolean>(false);
  const [isReassignCounselorOpen, setIsReassignCounselorOpen] = useState<boolean>(false);
  const [assignModalRole, setAssignModalRole] = useState<"TELECALLER" | "COUNSELOR">("TELECALLER");
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState<boolean>(false);
  const [selectedLead, setSelectedLead] = useState<LeadRecord | null>(null);
  const [viewingLead, setViewingLead] = useState<LeadRecord | null>(null);
  const [targetActionLead, setTargetActionLead] = useState<LeadRecord | null>(null);
  const [leadToEdit, setLeadToEdit] = useState<LeadRecord | null>(null);
  const [websiteLeadsCount, setWebsiteLeadsCount] = useState<number>(0);
  const [isSyncingWebsiteLeads, setIsSyncingWebsiteLeads] = useState<boolean>(false);

  // Bulk Selection & Bulk Action States
  const [selectedLeadIds, setSelectedLeadIds] = useState<string[]>([]);
  const [isBulkAssignModalOpen, setIsBulkAssignModalOpen] = useState<boolean>(false);
  const [selectedTelecallers, setSelectedTelecallers] = useState<string[]>([]);
  const [telecallerSearchQuery, setTelecallerSearchQuery] = useState<string>("");
  const [assignDistributionMode, setAssignDistributionMode] = useState<"EVEN_SPLIT" | "JOINT">("EVEN_SPLIT");
  const [assignRoleFilter, setAssignRoleFilter] = useState<"ALL" | "TELECALLER" | "COUNSELOR">("ALL");
  const [bulkAssignCounselor, setBulkAssignCounselor] = useState<string>("");
  const [isBulkDeleteModalOpen, setIsBulkDeleteModalOpen] = useState<boolean>(false);
  const [isGroupInviteModalOpen, setIsGroupInviteModalOpen] = useState<boolean>(false);

  // Duplicate Grouping & Modal States
  const [groupDuplicatesOnly, setGroupDuplicatesOnly] = useState<boolean>(true);
  const [selectedDuplicateGroupLead, setSelectedDuplicateGroupLead] = useState<LeadRecord | null>(null);
  const [isDuplicateTimelineModalOpen, setIsDuplicateTimelineModalOpen] = useState<boolean>(false);

  // Floating Action Dropdown State
  const [dropdownPos, setDropdownPos] = useState<{ top: number; right: number } | null>(null);

  const branchScopedAssignableUsers = React.useMemo(() => {
    const targetBranch = selectedBranch !== "All Branches" ? selectedBranch : selectedBranchId !== "branch-all" ? selectedBranchId : "";
    const norm = (targetBranch || "").toLowerCase().trim();
    const sourceList = systemUsers && systemUsers.length > 0 ? systemUsers : assignableUsers;
    if (!norm || norm === "all" || norm === "branch-all" || norm === "all branches") {
      return sourceList;
    }
    const filtered = sourceList.filter((u) => {
      const uBranch = (u.branchName || u.branchId || u.branch || "").toLowerCase().trim();
      if (!uBranch || uBranch === "-") return true;
      return (
        uBranch === norm ||
        uBranch.includes(norm) ||
        norm.includes(uBranch) ||
        (norm.includes("v-tech") && (uBranch.includes("v-tech") || uBranch.includes("vtech") || uBranch.includes("7f2587"))) ||
        (norm.includes("vsfgc") && (uBranch.includes("vsfgc") || uBranch.includes("d4c551"))) ||
        (norm.includes("vvfgc") && (uBranch.includes("vvfgc") || uBranch.includes("7f9764")))
      );
    });
    return filtered.length > 0 ? filtered : sourceList;
  }, [selectedBranch, selectedBranchId, systemUsers, assignableUsers]);

  // Strictly restrict staff eligible for lead assignment to Telecallers and Counselors only
  const checkIsTelecaller = (u: any) => {
    const role = `${u.role || ""} ${(u as any).designation || ""} ${(u as any).roleTemplate || ""}`.toLowerCase().trim();
    if (role.includes("admin") || role.includes("manager")) return false;
    return role.includes("telecaller") || role.includes("tele-caller") || role.includes("caller");
  };

  const checkIsCounselor = (u: any) => {
    const role = `${u.role || ""} ${(u as any).designation || ""} ${(u as any).roleTemplate || ""}`.toLowerCase().trim();
    if (role.includes("admin") || role.includes("manager")) return false;
    return role.includes("counselor") || role.includes("councellor") || role.includes("counsel");
  };

  const assignableStaffPool = React.useMemo(() => {
    return branchScopedAssignableUsers.filter((u) => checkIsTelecaller(u) || checkIsCounselor(u));
  }, [branchScopedAssignableUsers]);

  const filteredAssignableTelecallers = React.useMemo(() => {
    const query = telecallerSearchQuery.toLowerCase().trim();
    return assignableStaffPool.filter((u) => {
      const isTelecaller = checkIsTelecaller(u);
      const isCounselor = checkIsCounselor(u);

      if (assignRoleFilter === "TELECALLER" && !isTelecaller) return false;
      if (assignRoleFilter === "COUNSELOR" && !isCounselor) return false;

      if (!query) return true;
      const role = (u.role || (u as any).designation || "").toLowerCase().trim();
      return u.name.toLowerCase().includes(query) || role.includes(query);
    });
  }, [assignableStaffPool, telecallerSearchQuery, assignRoleFilter]);

  React.useEffect(() => {
    if (isBulkAssignModalOpen) {
      setSelectedTelecallers([]);
      setTelecallerSearchQuery("");
      setAssignRoleFilter("ALL");
    }
  }, [isBulkAssignModalOpen]);

  const handleToggleTelecallerSelect = (name: string) => {
    setSelectedTelecallers((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    );
  };

  React.useEffect(() => {
    if (assignableStaffPool && assignableStaffPool.length > 0 && (!bulkAssignCounselor || bulkAssignCounselor === "Rahul Kumar" || !assignableStaffPool.some((u) => u.name === bulkAssignCounselor))) {
      setBulkAssignCounselor(assignableStaffPool[0].name);
    }
  }, [assignableStaffPool, bulkAssignCounselor]);

  const fetchWebsiteLeads = async () => {
    if (!isLeadAdmin) return;
    try {
      setIsSyncingWebsiteLeads(true);
      let dataItems: any[] = [];
      try {
        const res = await apiFetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/website-leads`).catch(() => null);
        if (res && res.ok) {
          const json = await res.json().catch(() => null);
          if (json && json.success && json.data) {
            dataItems = json.data;
          }
        }
      } catch (e) {
        // Ignored
      }

      if (dataItems.length > 0) {
        const mappedWebsiteLeads: LeadRecord[] = dataItems.map((w: any, idx: number) => {
          const shortCode = (w.id || `web-${idx}`).replace(/-/g, "").slice(0, 4).toUpperCase();
          const cleanName = w.name ? w.name.trim() : "";
          const formattedDate = w.createdAt
            ? new Date(w.createdAt).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
            : "";

          return {
            id: w.id || `web-lead-${idx}`,
            leadId: `LEAD-WEB-${shortCode}`,
            studentName: cleanName ? cleanName.split(" ").map((s: string) => s.charAt(0).toUpperCase() + s.slice(1)).join(" ") : "-",
            email: w.email || "-",
            mobile: w.phone || "-",
            leadSource: "Website",
            interestedCourse: (w.course || "-") as any,
            assignedTo: w.assignedTo || "Unassigned",
            followUpDate: w.followUpDate || "-",
            status: "Open",
            priority: (w.priority || "-") as any,
            branch: w.branch || "-",
            createdDate: formattedDate,
            notes: w.mode ? `Mode: ${w.mode}` : ""
          };
        });

        setWebsiteLeadsCount(mappedWebsiteLeads.length);
        setLeads((prev) => {
          const existingIds = new Set(mappedWebsiteLeads.map(m => m.id));
          const filteredPrev = prev.filter(p => !existingIds.has(p.id));
          return [...mappedWebsiteLeads, ...filteredPrev];
        });
      }
    } catch (err) {
      console.error("Failed to sync college website leads:", err);
    } finally {
      setIsSyncingWebsiteLeads(false);
    }
  };

  React.useEffect(() => {
    if (!isLeadAdmin) return;
    fetchWebsiteLeads();
    const interval = setInterval(fetchWebsiteLeads, 15000);
    return () => clearInterval(interval);
  }, [isLeadAdmin]);

  const handleStatusChangeSubmit = (leadId: string, newStatus: LeadRecord["status"], remark: string) => {
    const targetId = leadId || targetActionLead?.id || targetActionLead?.leadId;
    if (!targetId) return;

    setLeads((prev) =>
      prev.map((item) =>
        item.id === targetId || item.leadId === targetId || (targetActionLead && (item.id === targetActionLead.id || item.leadId === targetActionLead.leadId))
          ? { ...item, status: newStatus }
          : item
      )
    );

    if (typeof window !== "undefined") {
      try {
        const storedLeads: LeadRecord[] = JSON.parse(localStorage.getItem("system_leads_list") || "[]");
        const matchIdx = storedLeads.findIndex(
          (l) => l.id === targetId || l.leadId === targetId || (targetActionLead && (l.id === targetActionLead.id || l.leadId === targetActionLead.leadId))
        );
        if (matchIdx !== -1) {
          storedLeads[matchIdx].status = newStatus;
          localStorage.setItem("system_leads_list", JSON.stringify(storedLeads));
        }

        const statusMap = JSON.parse(localStorage.getItem("crm_reassigned_status_map") || "{}");
        statusMap[targetId] = newStatus;
        if (targetActionLead?.id) statusMap[targetActionLead.id] = newStatus;
        if (targetActionLead?.leadId) statusMap[targetActionLead.leadId] = newStatus;
        localStorage.setItem("crm_reassigned_status_map", JSON.stringify(statusMap));

        window.dispatchEvent(new Event("leads_updated"));
      } catch (err) { }
    }

    if (targetActionLead?.id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetActionLead.id)) {
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/leads/${targetActionLead.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ status: newStatus, remark })
      }).catch(() => null);
    }
  };

  const handleReassignCounselorSubmit = (
    leadId: string,
    newCounselor: string,
    notes: string,
    targetRole?: "TELECALLER" | "COUNSELOR"
  ) => {
    const targetId = leadId || targetActionLead?.id || targetActionLead?.leadId;
    if (!targetId) return;

    const staffPool = (systemUsers && systemUsers.length > 0 ? systemUsers : assignableUsers) || [];
    const matchedStaff = staffPool.find((u) => u.name === newCounselor || u.id === newCounselor);
    const roleStr = `${matchedStaff?.role || ""} ${(matchedStaff as any)?.designation || ""} ${(matchedStaff as any)?.roleTemplate || ""} ${(matchedStaff as any)?.permissionTemplate?.name || ""}`.toLowerCase();
    
    const isTele = targetRole ? targetRole === "TELECALLER" : (assignModalRole === "TELECALLER" || roleStr.includes("tele"));

    setLeads((prev) =>
      prev.map((item) => {
        if (
          item.id === targetId ||
          item.leadId === targetId ||
          (targetActionLead && (item.id === targetActionLead.id || item.leadId === targetActionLead.leadId))
        ) {
          if (isTele) {
            return {
              ...item,
              assignedTo: newCounselor,
              telecaller: newCounselor,
              assignedTelecaller: newCounselor,
              counselor: item.counselor && item.counselor !== newCounselor ? item.counselor : "Unassigned",
            };
          } else {
            return {
              ...item,
              assignedTo: newCounselor,
              counselor: newCounselor,
              telecaller: item.telecaller || "Unassigned",
              assignedTelecaller: item.assignedTelecaller || item.telecaller || "Unassigned",
            };
          }
        }
        return item;
      })
    );

    if (typeof window !== "undefined") {
      try {
        if (isTele) {
          const teleMap = JSON.parse(localStorage.getItem("crm_telecaller_leads_map") || "{}");
          teleMap[targetId] = newCounselor;
          if (targetActionLead?.id) teleMap[targetActionLead.id] = newCounselor;
          if (targetActionLead?.leadId) teleMap[targetActionLead.leadId] = newCounselor;
          localStorage.setItem("crm_telecaller_leads_map", JSON.stringify(teleMap));

          // Clean up counselor map if it had this telecaller
          const storedMap = JSON.parse(localStorage.getItem("crm_reassigned_leads_map") || "{}");
          if (storedMap[targetId] === newCounselor) delete storedMap[targetId];
          if (targetActionLead?.id && storedMap[targetActionLead.id] === newCounselor) delete storedMap[targetActionLead.id];
          if (targetActionLead?.leadId && storedMap[targetActionLead.leadId] === newCounselor) delete storedMap[targetActionLead.leadId];
          localStorage.setItem("crm_reassigned_leads_map", JSON.stringify(storedMap));
        } else {
          const storedMap = JSON.parse(localStorage.getItem("crm_reassigned_leads_map") || "{}");
          storedMap[targetId] = newCounselor;
          if (targetActionLead?.id) storedMap[targetActionLead.id] = newCounselor;
          if (targetActionLead?.leadId) storedMap[targetActionLead.leadId] = newCounselor;
          localStorage.setItem("crm_reassigned_leads_map", JSON.stringify(storedMap));
        }

        const storedLeads: LeadRecord[] = JSON.parse(localStorage.getItem("system_leads_list") || "[]");
        const matchIdx = storedLeads.findIndex(
          (l) => l.id === targetId || l.leadId === targetId || (targetActionLead && (l.id === targetActionLead.id || l.leadId === targetActionLead.leadId))
        );
        if (matchIdx !== -1) {
          storedLeads[matchIdx].assignedTo = newCounselor;
          if (isTele) {
            storedLeads[matchIdx].telecaller = newCounselor;
            storedLeads[matchIdx].assignedTelecaller = newCounselor;
            if (storedLeads[matchIdx].counselor === newCounselor) {
              storedLeads[matchIdx].counselor = "Unassigned";
            }
          } else {
            storedLeads[matchIdx].counselor = newCounselor;
          }
          localStorage.setItem("system_leads_list", JSON.stringify(storedLeads));
        }

        window.dispatchEvent(new Event("leads_updated"));
      } catch (err) { }
    }

    const targetLeadObj = leads.find((l) => l.id === targetId || l.leadId === targetId) || targetActionLead;
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/leads/assign`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          leadIds: [targetId],
          assignedTo: newCounselor,
          assignedUserIds: matchedStaff ? [matchedStaff.id] : [],
          assignedToRole: isTele ? "Telecaller" : "Counselor",
          telecaller: isTele ? newCounselor : (targetLeadObj?.telecaller || undefined),
          counselor: !isTele ? newCounselor : (targetLeadObj?.counselor && targetLeadObj.counselor !== newCounselor ? targetLeadObj.counselor : "Unassigned"),
          leads: targetLeadObj ? [{
            ...targetLeadObj,
            assignedTo: newCounselor,
            ...(isTele
              ? {
                  telecaller: newCounselor,
                  assignedTelecaller: newCounselor,
                  counselor: targetLeadObj.counselor && targetLeadObj.counselor !== newCounselor ? targetLeadObj.counselor : "Unassigned"
                }
              : {
                  counselor: newCounselor,
                  telecaller: targetLeadObj.telecaller || "Unassigned",
                  assignedTelecaller: targetLeadObj.assignedTelecaller || targetLeadObj.telecaller || "Unassigned"
                }
            ),
          }] : [],
          remarks: notes || `${isTele ? "Assigned telecaller" : "Assigned counselor"} to ${newCounselor}`,
        }),
      }).catch(() => null);
    } catch (e) { }
  };

  const purgeDeletedLeadsEverywhere = async (leadIds: string[], targetLeadObject?: LeadRecord | null) => {
    if ((!leadIds || leadIds.length === 0) && !targetLeadObject) return;

    // 1. Gather all ID variants (id, leadId, clean mobile, raw numbers, name_mobile)
    const allIdsToDelete = new Set<string>();
    const mobilesToDelete = new Set<string>();

    const registerItem = (item: any) => {
      if (!item) return;
      if (item.id) allIdsToDelete.add(String(item.id).trim());
      if (item.leadId) {
        const lid = String(item.leadId).trim();
        allIdsToDelete.add(lid);
        const raw = lid.replace(/^LEAD-?/i, "").replace(/^cns-?/i, "").replace(/^flp-?/i, "");
        if (raw) {
          allIdsToDelete.add(raw);
          allIdsToDelete.add(`LEAD-${raw}`);
          allIdsToDelete.add(`CNS-${raw}`);
          allIdsToDelete.add(`FLP-${raw}`);
          allIdsToDelete.add(`cns-lead-${raw}`);
          allIdsToDelete.add(`cns-lead-LEAD-${raw}`);
        }
      }
      if (item.counselingId) allIdsToDelete.add(String(item.counselingId).trim());
      if (item.followupId) allIdsToDelete.add(String(item.followupId).trim());
    };

    if (targetLeadObject) {
      registerItem(targetLeadObject);
    }

    leadIds.forEach((id) => {
      if (!id) return;
      allIdsToDelete.add(id);
      const raw = id.replace(/^LEAD-?/i, "").replace(/^cns-?/i, "").replace(/^flp-?/i, "");
      if (raw) {
        allIdsToDelete.add(raw);
        allIdsToDelete.add(`LEAD-${raw}`);
        allIdsToDelete.add(`CNS-${raw}`);
        allIdsToDelete.add(`FLP-${raw}`);
      }
    });

    leads.forEach((l) => {
      const match =
        (l.id && allIdsToDelete.has(l.id)) ||
        (l.leadId && allIdsToDelete.has(l.leadId));
      if (match) registerItem(l);
    });

    try {
      const stored: any[] = JSON.parse(localStorage.getItem("system_leads_list") || "[]");
      stored.forEach((l) => {
        const match =
          (l.id && allIdsToDelete.has(l.id)) ||
          (l.leadId && allIdsToDelete.has(l.leadId));
        if (match) registerItem(l);
      });
    } catch (e) {}

    try {
      const storedCns: any[] = JSON.parse(localStorage.getItem("system_counseling_list") || "[]");
      storedCns.forEach((c) => {
        const match =
          (c.id && allIdsToDelete.has(c.id)) ||
          (c.leadId && allIdsToDelete.has(c.leadId)) ||
          (c.counselingId && allIdsToDelete.has(c.counselingId)) ||
          (c.mobile && mobilesToDelete.has(c.mobile.replace(/[^\d]/g, "").slice(-10)));
        if (match) registerItem(c);
      });
    } catch (e) {}

    try {
      const storedFlp: any[] = JSON.parse(localStorage.getItem("system_followups_list") || "[]");
      storedFlp.forEach((f) => {
        const match =
          (f.id && allIdsToDelete.has(f.id)) ||
          (f.leadId && allIdsToDelete.has(f.leadId)) ||
          (f.followupId && allIdsToDelete.has(f.followupId)) ||
          (f.mobile && mobilesToDelete.has(f.mobile.replace(/[^\d]/g, "").slice(-10)));
        if (match) registerItem(f);
      });
    } catch (e) {}

    const targetIdsArray = Array.from(allIdsToDelete);

    // 2. Sync deletion to backend
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/leads`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ leadIds: targetIdsArray }),
      }).catch(() => null);

      targetIdsArray.forEach((id) => {
        fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/leads/${id}`, {
          method: "DELETE",
          headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        }).catch(() => null);
      });
    } catch (err) {
      console.warn("Backend delete sync:", err);
    }

    // 3. Purge across all localStorage stores (Counselor, Followup, Telecaller, Admissions)
    if (typeof window !== "undefined") {
      try {
        // a) crm_deleted_leads_set
        const deletedSet = new Set<string>(JSON.parse(localStorage.getItem("crm_deleted_leads_set") || "[]"));
        targetIdsArray.forEach((id) => deletedSet.add(id));
        mobilesToDelete.forEach((m) => {
          deletedSet.add(m);
          deletedSet.add(`mob-${m}`);
        });
        localStorage.setItem("crm_deleted_leads_set", JSON.stringify(Array.from(deletedSet)));

        const isItemDeleted = (item: any) => {
          if (!item) return false;
          if (item.id && allIdsToDelete.has(item.id)) return true;
          if (item.leadId && allIdsToDelete.has(item.leadId)) return true;
          if (item.counselingId && allIdsToDelete.has(item.counselingId)) return true;
          if (item.followupId && allIdsToDelete.has(item.followupId)) return true;
          const mob = (item.mobile || item.phone || "").replace(/[^\d]/g, "");
          if (mob && (mobilesToDelete.has(mob) || mobilesToDelete.has(mob.slice(-10)))) return true;
          const rawNum = (item.leadId || item.counselingId || item.id || "").replace(/^LEAD-?/i, "").replace(/^cns-?/i, "").replace(/^flp-?/i, "");
          if (rawNum && (allIdsToDelete.has(rawNum) || allIdsToDelete.has(`LEAD-${rawNum}`) || allIdsToDelete.has(`CNS-${rawNum}`))) return true;
          const name = (item.studentName || item.name || "").trim().toLowerCase();
          if (name && mob && allIdsToDelete.has(`${name}_${mob.slice(-10)}`)) return true;
          return false;
        };

        // b) system_leads_list
        const storedLeads: any[] = JSON.parse(localStorage.getItem("system_leads_list") || "[]");
        localStorage.setItem("system_leads_list", JSON.stringify(storedLeads.filter((l: any) => !isItemDeleted(l))));

        // c) system_counseling_list (Counselor panel)
        const storedCns: any[] = JSON.parse(localStorage.getItem("system_counseling_list") || "[]");
        localStorage.setItem("system_counseling_list", JSON.stringify(storedCns.filter((c: any) => !isItemDeleted(c))));

        // d) system_followups_list (Follow-ups & Telecaller panel)
        const storedFlp: any[] = JSON.parse(localStorage.getItem("system_followups_list") || "[]");
        localStorage.setItem("system_followups_list", JSON.stringify(storedFlp.filter((f: any) => !isItemDeleted(f))));

        // e) system_admissions_list
        const storedAdm: any[] = JSON.parse(localStorage.getItem("system_admissions_list") || "[]");
        localStorage.setItem("system_admissions_list", JSON.stringify(storedAdm.filter((a: any) => !isItemDeleted(a))));

        // f) Reassignment and Telecaller maps
        const reassignedMap = JSON.parse(localStorage.getItem("crm_reassigned_leads_map") || "{}");
        const telecallerMap = JSON.parse(localStorage.getItem("crm_telecaller_leads_map") || "{}");
        const statusMap = JSON.parse(localStorage.getItem("crm_reassigned_status_map") || "{}");
        targetIdsArray.forEach((id) => {
          delete reassignedMap[id];
          delete telecallerMap[id];
          delete statusMap[id];
        });
        localStorage.setItem("crm_reassigned_leads_map", JSON.stringify(reassignedMap));
        localStorage.setItem("crm_telecaller_leads_map", JSON.stringify(telecallerMap));
        localStorage.setItem("crm_reassigned_status_map", JSON.stringify(statusMap));

        // g) Notify all open panels and tabs
        window.dispatchEvent(new Event("leads_updated"));
        window.dispatchEvent(new Event("counseling_updated"));
        window.dispatchEvent(new Event("followups_updated"));
        window.dispatchEvent(new Event("storage"));
        window.dispatchEvent(new CustomEvent("leads_deleted", { detail: { leadIds: targetIdsArray } }));
        localStorage.setItem("crm_leads_sync_trigger", Date.now().toString());
      } catch (err) {
        console.error("Local lead deletion storage error:", err);
      }
    }

    // 4. Update current React state
    setLeads((prev) =>
      prev.filter((l) => {
        if (l.id && allIdsToDelete.has(l.id)) return false;
        if (l.leadId && allIdsToDelete.has(l.leadId)) return false;
        const mob = (l.mobile || "").replace(/[^\d]/g, "");
        if (mob && (mobilesToDelete.has(mob) || mobilesToDelete.has(mob.slice(-10)))) return false;
        return true;
      })
    );
  };

  const handleConfirmDeleteSubmit = async (targetLeadOrId: LeadRecord | string) => {
    if (isTelecaller) return;
    const leadObj = typeof targetLeadOrId === "object" ? targetLeadOrId : targetActionLead;
    const targetLeadId = typeof targetLeadOrId === "string" ? targetLeadOrId : (leadObj?.id || leadObj?.leadId || "");
    await purgeDeletedLeadsEverywhere([targetLeadId], leadObj);
    setIsDeleteDialogOpen(false);
    setTargetActionLead(null);
    toast.success("Lead successfully deleted from all panels");
  };

  // Actions Dropdown Menu state
  const [activeDropdownId, setActiveDropdownId] = useState<string | null>(null);

  // Calculate user-scoped leads based on role panel and branch selectors
  const scopedLeads = useMemo(() => {
    return leads.filter((lead) => {
      // 1. Telecaller Scoping:
      // In telecaller mode, show leads assigned to telecallers.
      // Unassigned leads or leads assigned only to counselors never appear.
      if (isTelecaller) {
        if (!user) return false;

        const storedTeleMap = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem("crm_telecaller_leads_map") || "{}") : {};
        const mappedTele = (storedTeleMap[lead.id] || storedTeleMap[lead.leadId] || '').toLowerCase().trim();
        const leadTele = ((lead as any).telecaller || (lead as any).assignedTelecaller || '').toLowerCase().trim();
        const leadAssigned = ((lead as any).assignedTo || '').toLowerCase().trim();

        // Must have an assigned telecaller (not Unassigned or empty)
        const hasTelecallerAssigned =
          (mappedTele && mappedTele !== "unassigned" && mappedTele !== "-") ||
          (leadTele && leadTele !== "unassigned" && leadTele !== "-") ||
          (leadAssigned && leadAssigned !== "unassigned" && leadAssigned !== "-" && (lead as any).counselor !== leadAssigned);

        if (!hasTelecallerAssigned) {
          return false;
        }

        // Check if current user is an actual dedicated Telecaller employee
        const userRoleLower = `${user.designation || ''} ${user.roleTemplate || ''} ${user.role || ''}`.toLowerCase();
        const isActualTelecallerStaff = userRoleLower.includes('telecaller') && !userRoleLower.includes('admin') && !userRoleLower.includes('super');

        // Dedicated telecallers only see leads assigned specifically to them
        if (isActualTelecallerStaff) {
          const uName = (user.name || `${user.firstName || ''} ${user.lastName || ''}`).trim().toLowerCase();
          const uFirstName = (user.firstName || uName.split(' ')[0] || '').trim().toLowerCase();
          const uEmail = (user.email || '').toLowerCase().trim();
          const uEmp = (user.employeeId || user.employeeCode || '').toLowerCase().trim();
          const uUsername = (user.username || '').toLowerCase().trim();
          const uId = (user.id || '').toLowerCase().trim();

          const matchesTele = (assignee: string) => {
            if (!assignee || assignee === "unassigned" || assignee === "-" || assignee === "telecaller") return false;
            return (
              (uName && (assignee.includes(uName) || uName.includes(assignee))) ||
              (uFirstName && uFirstName.length >= 3 && (assignee.includes(uFirstName) || uFirstName.includes(assignee))) ||
              (uUsername && (assignee.includes(uUsername) || uUsername.includes(assignee))) ||
              (uEmail && (assignee.includes(uEmail) || assignee.includes(uEmail.split('@')[0]))) ||
              (uEmp && (assignee.includes(uEmp) || uEmp.includes(assignee))) ||
              (uId && (assignee === uId || assignee.includes(uId)))
            );
          };

          const isMatched =
            (mappedTele && matchesTele(mappedTele)) ||
            (leadTele && matchesTele(leadTele)) ||
            (leadAssigned && matchesTele(leadAssigned));

          if (!isMatched) {
            return false;
          }
        }

        return true;
      }

      // 2. Counselor Scoping:
      // In counselor mode, show leads assigned to counselors.
      if (isCounselor) {
        if (!user) return false;

        const storedCounMap = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem("crm_reassigned_leads_map") || "{}") : {};
        const mappedCoun = (storedCounMap[lead.id] || storedCounMap[lead.leadId] || '').toLowerCase().trim();
        const leadCoun = ((lead as any).counselor || '').toLowerCase().trim();
        const leadAssigned = ((lead as any).assignedTo || '').toLowerCase().trim();

        const hasCounselorAssigned =
          (mappedCoun && mappedCoun !== "unassigned" && mappedCoun !== "-") ||
          (leadCoun && leadCoun !== "unassigned" && leadCoun !== "-") ||
          (leadAssigned && leadAssigned !== "unassigned" && leadAssigned !== "-" && (lead as any).telecaller !== leadAssigned);

        if (!hasCounselorAssigned) {
          return false;
        }

        const userRoleLower = `${user.designation || ''} ${user.roleTemplate || ''} ${user.role || ''}`.toLowerCase();
        const isActualCounselorStaff = (userRoleLower.includes('counselor') || userRoleLower.includes('councellor')) && !userRoleLower.includes('admin') && !userRoleLower.includes('super');

        if (isActualCounselorStaff) {
          const uName = (user.name || `${user.firstName || ''} ${user.lastName || ''}`).trim().toLowerCase();
          const uFirstName = (user.firstName || uName.split(' ')[0] || '').trim().toLowerCase();
          const uEmail = (user.email || '').toLowerCase().trim();
          const uEmp = (user.employeeId || user.employeeCode || '').toLowerCase().trim();
          const uUsername = (user.username || '').toLowerCase().trim();
          const uId = (user.id || '').toLowerCase().trim();

          const matchesCoun = (assignee: string) => {
            if (!assignee || assignee === "unassigned" || assignee === "-" || assignee === "counselor") return false;
            return (
              (uName && (assignee.includes(uName) || uName.includes(assignee))) ||
              (uFirstName && uFirstName.length >= 3 && (assignee.includes(uFirstName) || uFirstName.includes(assignee))) ||
              (uUsername && (assignee.includes(uUsername) || uUsername.includes(assignee))) ||
              (uEmail && (assignee.includes(uEmail) || assignee.includes(uEmail.split('@')[0]))) ||
              (uEmp && (assignee.includes(uEmp) || uEmp.includes(assignee))) ||
              (uId && (assignee === uId || assignee.includes(uId)))
            );
          };

          const isMatched =
            (mappedCoun && matchesCoun(mappedCoun)) ||
            (leadCoun && matchesCoun(leadCoun)) ||
            (leadAssigned && matchesCoun(leadAssigned));

          if (!isMatched) {
            return false;
          }
        }

        return true;
      }

      // 3. Branch Filtering for Admins (Super Admin & Branch Admin)
      if (selectedBranch && selectedBranch !== "All Branches" && selectedBranch !== "All" && selectedBranch !== "branch-all") {
        const branchMatches = matchBranchFilter(lead.branch, selectedBranch, (lead as any).branchId);
        if (!branchMatches) return false;
      }

      return true;
    });
  }, [leads, selectedBranch, activePanel, user, isSuperAdmin, isBranchAdmin, isTelecaller, isCounselor]);

  const [duplicateSubFilter, setDuplicateSubFilter] = useState<"ALL" | "PRIMARY" | "SECONDARY">("ALL");

  // Calculate real-time duplicate detection across all active leads with Primary vs Secondary classification
  const duplicateInfo = useMemo(() => {
    const mobileGroups = new Map<string, LeadRecord[]>();
    const emailGroups = new Map<string, LeadRecord[]>();
    const nameGroups = new Map<string, LeadRecord[]>();

    // 1. Group leads by unique fields
    scopedLeads.forEach((l) => {
      const mob = (l.mobile || "").trim();
      const email = (l.email || "").trim().toLowerCase();
      const name = (l.studentName || "").trim().toLowerCase();

      if (mob && mob !== "-" && mob !== "unassigned") {
        if (!mobileGroups.has(mob)) mobileGroups.set(mob, []);
        mobileGroups.get(mob)!.push(l);
      }
      if (email && email !== "-" && email !== "unassigned") {
        if (!emailGroups.has(email)) emailGroups.set(email, []);
        emailGroups.get(email)!.push(l);
      }
      if (name && name !== "-" && name !== "unassigned") {
        if (!nameGroups.has(name)) nameGroups.set(name, []);
        nameGroups.get(name)!.push(l);
      }
    });

    interface DuplicateEntry {
      isDuplicate: boolean;
      classification?: "PRIMARY" | "SECONDARY";
      isPrimary?: boolean;
      isSecondary?: boolean;
      reason?: string;
      primaryLeadId?: string;
      primaryLeadName?: string;
      groupTotal?: number;
      sequenceNumber?: number;
    }

    const duplicateMap = new Map<string, DuplicateEntry>();

    // Helper to sort duplicate group: oldest / first created entry is Primary (index 0)
    const getSortedGroup = (group: LeadRecord[]) => {
      return [...group].sort((a, b) => {
        const dateA = a.createdDate ? new Date(a.createdDate).getTime() : 0;
        const dateB = b.createdDate ? new Date(b.createdDate).getTime() : 0;
        if (dateA !== dateB && dateA > 0 && dateB > 0) {
          return dateA - dateB;
        }
        const numA = parseInt((a.leadId || a.id || "").replace(/\D/g, ""), 10) || 0;
        const numB = parseInt((b.leadId || b.id || "").replace(/\D/g, ""), 10) || 0;
        if (numA !== numB && numA > 0 && numB > 0) {
          return numA - numB;
        }
        return scopedLeads.indexOf(a) - scopedLeads.indexOf(b);
      });
    };

    scopedLeads.forEach((l) => {
      const mob = (l.mobile || "").trim();
      const email = (l.email || "").trim().toLowerCase();
      const name = (l.studentName || "").trim().toLowerCase();

      const mobGroup = mob && mob !== "-" ? mobileGroups.get(mob) : null;
      const emailGroup = email && email !== "-" ? emailGroups.get(email) : null;
      const nameGroup = name && name !== "-" ? nameGroups.get(name) : null;

      const targetGroup = (mobGroup && mobGroup.length > 1)
        ? mobGroup
        : (emailGroup && emailGroup.length > 1)
          ? emailGroup
          : (nameGroup && nameGroup.length > 1)
            ? nameGroup
            : null;

      if (targetGroup && targetGroup.length > 1) {
        const sorted = getSortedGroup(targetGroup);
        const primaryLead = sorted[0];
        const isPrimary = l.id === primaryLead.id;
        const seqIndex = sorted.findIndex((item) => item.id === l.id) + 1;
        const matchReasonType = (mobGroup && mobGroup.length > 1)
          ? `mobile (${mob})`
          : (emailGroup && emailGroup.length > 1)
            ? `email (${email})`
            : `name ("${l.studentName}")`;

        if (isPrimary) {
          duplicateMap.set(l.id, {
            isDuplicate: true,
            classification: "PRIMARY",
            isPrimary: true,
            isSecondary: false,
            reason: `Primary Lead (1st entry for ${matchReasonType} - ${sorted.length} total duplicates)`,
            primaryLeadId: primaryLead.leadId || primaryLead.id,
            primaryLeadName: primaryLead.studentName,
            groupTotal: sorted.length,
            sequenceNumber: 1,
          });
        } else {
          duplicateMap.set(l.id, {
            isDuplicate: true,
            classification: "SECONDARY",
            isPrimary: false,
            isSecondary: true,
            reason: `Secondary Lead (#${seqIndex}) — Duplicate of Primary ${primaryLead.leadId || primaryLead.id}`,
            primaryLeadId: primaryLead.leadId || primaryLead.id,
            primaryLeadName: primaryLead.studentName,
            groupTotal: sorted.length,
            sequenceNumber: seqIndex,
          });
        }
      } else {
        duplicateMap.set(l.id, { isDuplicate: false });
      }
    });

    const duplicateCount = Array.from(duplicateMap.values()).filter((v) => v.isDuplicate).length;
    const primaryCount = Array.from(duplicateMap.values()).filter((v) => v.isPrimary).length;
    const secondaryCount = Array.from(duplicateMap.values()).filter((v) => v.isSecondary).length;

    return { mobileGroups, emailGroups, nameGroups, duplicateMap, duplicateCount, primaryCount, secondaryCount };
  }, [scopedLeads]);

  // Status Tabs definitions
  const statusTabs = [
    { name: "All Leads", count: scopedLeads.length },
    { name: "Open", count: scopedLeads.filter((l) => l.status === "Open").length },
    { name: "Today", count: scopedLeads.filter((l) => l.status === "Today").length },
    { name: "Follow-up", count: scopedLeads.filter((l) => l.status === "Follow-up").length },
    { name: "Hot / Interested", count: scopedLeads.filter((l) => l.status === "Hot / Interested").length },
    { name: "Duplicates", count: duplicateInfo.duplicateCount },
    { name: "Closed / Lost", count: scopedLeads.filter((l) => l.status === "Closed / Lost").length },
    {
      name: "Completed",
      count: scopedLeads.filter(
        (l) => l.status === "Completed" || l.status === "Converted" || l.status === "Counseling Scheduled"
      ).length,
    },
  ];

  // Available Statuses for Filter Dropdown
  const availableStatuses = useMemo(() => {
    const predefined = [
      "Open",
      "Today",
      "Follow-up",
      "Hot / Interested",
      "Counseling Scheduled",
      "In Counseling",
      "Admission Ready",
      "Converted",
      "Completed",
      "Closed / Lost",
    ];
    const fromLeads = scopedLeads
      .map((l) => l.status)
      .filter((s): s is LeadRecord["status"] => Boolean(s && String(s) !== "-"));
    return Array.from(new Set([...predefined, ...fromLeads]));
  }, [scopedLeads]);

  // Filtering Logic
  const filteredLeads = useMemo(() => {
    return scopedLeads.filter((lead) => {
      // Status dropdown filter
      if (statusFilter !== "All" && lead.status !== statusFilter) return false;

      // Tab filter
      if (activeTab !== "All Leads") {
        if (activeTab === "Duplicates") {
          const dup = duplicateInfo.duplicateMap.get(lead.id);
          if (!dup?.isDuplicate) return false;
          if (duplicateSubFilter === "PRIMARY" && !dup.isPrimary) return false;
          if (duplicateSubFilter === "SECONDARY" && !dup.isSecondary) return false;
        } else {
          if (activeTab === "Open" && lead.status !== "Open") return false;
          if (activeTab === "Today" && lead.status !== "Today") return false;
          if (activeTab === "Follow-up" && lead.status !== "Follow-up") return false;
          if (activeTab === "Hot / Interested" && lead.status !== "Hot / Interested") return false;
          if (activeTab === "Closed / Lost" && lead.status !== "Closed / Lost") return false;
          if (
            activeTab === "Completed" &&
            lead.status !== "Completed" &&
            lead.status !== "Converted" &&
            lead.status !== "Counseling Scheduled"
          )
            return false;
        }
      }

      // Search Query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesName = lead.studentName.toLowerCase().includes(query);
        const matchesMobile = lead.mobile.includes(query);
        const matchesEmail = lead.email.toLowerCase().includes(query);
        const matchesLeadId = lead.leadId.toLowerCase().includes(query);
        if (!matchesName && !matchesMobile && !matchesEmail && !matchesLeadId) {
          return false;
        }
      }

      // Duplicate Grouping Filter: If grouping is enabled, only show Primary Lead rows in main table so duplicate rows don't clutter table
      if (groupDuplicatesOnly && activeTab !== "Duplicates" && !searchQuery.trim()) {
        const dup = duplicateInfo.duplicateMap.get(lead.id);
        if (dup?.isSecondary) return false;
      }

      // Dropdown filters
      if (isLeadAdmin && sourceFilter !== "All" && lead.leadSource !== sourceFilter) return false;
      if (isLeadAdmin && assignedFilter !== "All") {
        if (assignedFilter === "Unassigned") {
          const isTeleUnassigned = !lead.telecaller || lead.telecaller === "Unassigned";
          const isCounUnassigned = !lead.counselor || lead.counselor === "Unassigned";
          if (lead.assignedTo !== "Unassigned" && !isTeleUnassigned && !isCounUnassigned) return false;
        } else {
          const matchesAssignee =
            lead.assignedTo === assignedFilter ||
            lead.telecaller === assignedFilter ||
            lead.assignedTelecaller === assignedFilter ||
            lead.counselor === assignedFilter;
          if (!matchesAssignee) return false;
        }
      }
      if (courseFilter !== "All" && lead.interestedCourse !== courseFilter) return false;
      if (priorityFilter !== "All" && lead.priority !== priorityFilter) return false;

      return true;
    });
  }, [scopedLeads, isLeadAdmin, activeTab, searchQuery, sourceFilter, assignedFilter, courseFilter, statusFilter, priorityFilter, duplicateInfo, duplicateSubFilter, groupDuplicatesOnly]);

  // Dynamic Pagination Calculations
  const totalPages = Math.max(1, Math.ceil(filteredLeads.length / itemsPerPage));

  // Reset page when exceeding total pages (e.g. after filter change or bulk delete)
  React.useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(1);
    }
  }, [totalPages, currentPage]);

  const paginatedLeads = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredLeads.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredLeads, currentPage, itemsPerPage]);

  const paginationRange = useMemo(() => {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const pages: (number | string)[] = [];
    if (currentPage <= 3) {
      pages.push(1, 2, 3, 4, "...", totalPages);
    } else if (currentPage >= totalPages - 2) {
      pages.push(1, "...", totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
    } else {
      pages.push(1, "...", currentPage - 1, currentPage, currentPage + 1, "...", totalPages);
    }
    return pages;
  }, [totalPages, currentPage]);

  const startLeadIdx = filteredLeads.length === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const endLeadIdx = Math.min(filteredLeads.length, currentPage * itemsPerPage);

  // Reset Filters Handler (Resets ALL filter fields to default)
  const handleResetFilters = () => {
    setSearchQuery("");
    setSourceFilter("All");
    setAssignedFilter("All");
    setCourseFilter("All");
    setStatusFilter("All");
    setPriorityFilter("All");
    if (isSuperAdmin) {
      setSelectedBranch("All Branches");
    }
    setSelectedStartDate("");
    setSelectedEndDate("");
    setDateRange("01 May 2024 - 31 May 2024");
    setActiveTab("All Leads");
    setCurrentPage(1);
    toast.success("All filters have been reset to default.");
  };

  // Add / Edit Lead Handler
  const handleSaveLead = async (savedLead: Partial<LeadRecord> & { _skipBackendUpdate?: boolean }) => {
    const { _skipBackendUpdate, ...cleanSavedLead } = savedLead;
    const targetId = cleanSavedLead.id || cleanSavedLead.leadId || `lead-${Date.now()}`;
    const storedLeadsCurrent: LeadRecord[] = typeof window !== "undefined" ? JSON.parse(localStorage.getItem("system_leads_list") || "[]") : [];
    const existingInStore = storedLeadsCurrent.some((l) => (l.id && l.id === targetId) || (l.leadId && l.leadId === targetId));
    const isEditMode = Boolean(leadToEdit) || (existingInStore && !String(targetId).startsWith("lead-"));

    // 1. Sync with backend API unless caller already persisted the lead/workflow changes
    let backendLeadData: any = null;
    if (!_skipBackendUpdate) {
      try {
        const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
        const headers = {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        };

        if (isEditMode) {
          const prevLeadRef = leadToEdit || storedLeadsCurrent.find((l) => l.id === targetId || l.leadId === targetId);
          const followUpDateChanged =
            Boolean(cleanSavedLead.followUpDate) &&
            cleanSavedLead.followUpDate !== prevLeadRef?.followUpDate;
          const editPayload = {
            ...cleanSavedLead,
            syncFollowup: followUpDateChanged,
          };
          const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/leads/${targetId}`, {
            method: "PUT",
            headers,
            body: JSON.stringify(editPayload),
          }).catch(() => null);
          if (res && res.ok) {
            const json = await res.json().catch(() => null);
            if (json && json.success && json.data) {
              backendLeadData = json.data;
            }
          }
        } else {
          const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/leads`, {
            method: "POST",
            headers,
            body: JSON.stringify(cleanSavedLead),
          }).catch(() => null);
          if (res && res.ok) {
            const json = await res.json().catch(() => null);
            if (json && json.success && json.data) {
              backendLeadData = json.data;
            }
          }
        }
      } catch (e) {
        // Fallback to local persistence
      }
    }

    const finalLeadToSave: LeadRecord = {
      ...cleanSavedLead,
      ...(backendLeadData || {}),
      specialization: (cleanSavedLead.specialization && cleanSavedLead.specialization.trim() !== "")
        ? cleanSavedLead.specialization
        : (backendLeadData?.specialization || (cleanSavedLead as any).specialization || ""),
      program: (cleanSavedLead as any).program || backendLeadData?.program || "",
      course: ((cleanSavedLead as any).course && (cleanSavedLead as any).course !== "-") ? (cleanSavedLead as any).course : (backendLeadData?.course || cleanSavedLead.interestedCourse || "-"),
      interestedCourse: (cleanSavedLead.interestedCourse && cleanSavedLead.interestedCourse !== "-") ? cleanSavedLead.interestedCourse : (backendLeadData?.interestedCourse || (cleanSavedLead as any).course || "-"),
      preferredBatch: ((cleanSavedLead as any).preferredBatch && (cleanSavedLead as any).preferredBatch !== "-") ? (cleanSavedLead as any).preferredBatch : ((cleanSavedLead as any).batch && (cleanSavedLead as any).batch !== "-" ? (cleanSavedLead as any).batch : (backendLeadData?.preferredBatch || "-")),
      batch: ((cleanSavedLead as any).batch && (cleanSavedLead as any).batch !== "-") ? (cleanSavedLead as any).batch : ((cleanSavedLead as any).preferredBatch && (cleanSavedLead as any).preferredBatch !== "-" ? (cleanSavedLead as any).preferredBatch : (backendLeadData?.batch || "-")),
      id: backendLeadData?.id || cleanSavedLead.id || targetId,
      leadId: backendLeadData?.leadId || cleanSavedLead.leadId || `LEAD-${Math.floor(1000 + Math.random() * 9000)}`,
      branch: backendLeadData?.branch || cleanSavedLead.branch || userBranchNameResolved || "V-TECH SOLUTIONS",
      organizationId: backendLeadData?.organizationId || cleanSavedLead.organizationId || user?.organizationId || "5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3",
      assignedTo: cleanSavedLead.assignedTo && cleanSavedLead.assignedTo.trim() !== "" ? cleanSavedLead.assignedTo : "Unassigned",
      telecaller: cleanSavedLead.telecaller && cleanSavedLead.telecaller.trim() !== "" ? cleanSavedLead.telecaller : (cleanSavedLead.assignedTo && cleanSavedLead.assignedTo !== "Unassigned" ? cleanSavedLead.assignedTo : "Unassigned"),
      assignedTelecaller: cleanSavedLead.assignedTelecaller && cleanSavedLead.assignedTelecaller.trim() !== "" ? cleanSavedLead.assignedTelecaller : (cleanSavedLead.telecaller || "Unassigned"),
      counselor: cleanSavedLead.counselor && cleanSavedLead.counselor.trim() !== "" ? cleanSavedLead.counselor : "Unassigned",
    } as LeadRecord;

    // 2. Persist in localStorage
    if (typeof window !== "undefined") {
      try {
        const storedLeads: LeadRecord[] = JSON.parse(localStorage.getItem("system_leads_list") || "[]");
        const existingIdx = storedLeads.findIndex(
          (l) => (l.id && (l.id === finalLeadToSave.id || l.id === targetId)) ||
            (l.leadId && (l.leadId === finalLeadToSave.leadId || l.leadId === targetId))
        );

        let updated: LeadRecord[];
        if (existingIdx >= 0) {
          updated = [...storedLeads];
          updated[existingIdx] = { ...updated[existingIdx], ...finalLeadToSave };
        } else {
          updated = [finalLeadToSave, ...storedLeads];
        }

        const seenCleanKeys = new Set<string>();
        const dedupedUpdated: LeadRecord[] = [];
        updated.forEach((l) => {
          const uKey = (l.id || l.leadId || "").toString().trim().toLowerCase();
          if (uKey && seenCleanKeys.has(uKey)) return;
          if (uKey) seenCleanKeys.add(uKey);
          dedupedUpdated.push(l);
        });

        localStorage.setItem("system_leads_list", JSON.stringify(dedupedUpdated));

        // Sync to reassigned maps so counselor & telecaller scoping reflects immediately
        if (finalLeadToSave.counselor && finalLeadToSave.counselor !== "Unassigned") {
          const storedMap = JSON.parse(localStorage.getItem("crm_reassigned_leads_map") || "{}");
          if (finalLeadToSave.id) storedMap[finalLeadToSave.id] = finalLeadToSave.counselor;
          if (finalLeadToSave.leadId) storedMap[finalLeadToSave.leadId] = finalLeadToSave.counselor;
          localStorage.setItem("crm_reassigned_leads_map", JSON.stringify(storedMap));
        }

        if (finalLeadToSave.telecaller && finalLeadToSave.telecaller !== "Unassigned") {
          const teleMap = JSON.parse(localStorage.getItem("crm_telecaller_leads_map") || "{}");
          if (finalLeadToSave.id) teleMap[finalLeadToSave.id] = finalLeadToSave.telecaller;
          if (finalLeadToSave.leadId) teleMap[finalLeadToSave.leadId] = finalLeadToSave.telecaller;
          localStorage.setItem("crm_telecaller_leads_map", JSON.stringify(teleMap));
        }

        if (finalLeadToSave.status) {
          const statusMap = JSON.parse(localStorage.getItem("crm_reassigned_status_map") || "{}");
          if (finalLeadToSave.id) statusMap[finalLeadToSave.id] = finalLeadToSave.status;
          if (finalLeadToSave.leadId) statusMap[finalLeadToSave.leadId] = finalLeadToSave.status;
          localStorage.setItem("crm_reassigned_status_map", JSON.stringify(statusMap));
        }

        window.dispatchEvent(new Event("leads_updated"));
        window.dispatchEvent(new Event("counseling_updated"));
        window.dispatchEvent(new Event("storage"));
        window.dispatchEvent(new Event("crm_lead_created"));
      } catch (err) {
        console.error("Save lead persistence error:", err);
      }
    }

    // 3. Update viewingLead if currently open in view mode
    if (viewingLead) {
      const match = (viewingLead.id && (viewingLead.id === finalLeadToSave.id || viewingLead.id === targetId)) ||
        (viewingLead.leadId && (viewingLead.leadId === finalLeadToSave.leadId || viewingLead.leadId === targetId));
      if (match) {
        setViewingLead({ ...viewingLead, ...finalLeadToSave });
      }
    }

    setLeads((prev) => {
      const matchIdx = prev.findIndex(
        (l) => (l.id && (l.id === finalLeadToSave.id || l.id === targetId)) ||
          (l.leadId && (l.leadId === finalLeadToSave.leadId || l.leadId === targetId))
      );
      if (matchIdx >= 0) {
        const copy = [...prev];
        copy[matchIdx] = finalLeadToSave;
        return copy;
      }
      return [finalLeadToSave, ...prev];
    });

    setLeadToEdit(null);
    setIsAddModalOpen(false);
  };

  // Status Badge Helper
  const renderStatusBadge = (status: string) => {
    switch (status) {
      case "Open":
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
            Open
          </span>
        );
      case "Today":
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-800 border border-indigo-200/80">
            Today
          </span>
        );
      case "Follow-up":
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200/80">
            Follow-up
          </span>
        );
      case "Hot / Interested":
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-800 border border-rose-200/80">
            Hot / Interested
          </span>
        );
      case "Closed / Lost":
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-800 border border-rose-200/80">
            Closed / Lost
          </span>
        );
      case "Completed":
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200/80">
            Completed
          </span>
        );
      case "Counseling Scheduled":
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-50 text-purple-800 border border-purple-200/80">
            Counseling Scheduled
          </span>
        );
      case "In Counseling":
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-50 text-purple-800 border border-purple-200/80">
            In Counseling
          </span>
        );
      case "Admission Ready":
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200/80">
            Admission Ready
          </span>
        );
      case "Converted":
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200/80">
            Converted
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
            {status}
          </span>
        );
    }
  };

  // Priority Column Renderer
  const renderPriority = (priority: string) => {
    switch (priority) {
      case "High":
        return <span className="text-xs font-semibold text-rose-500">High</span>;
      case "Medium":
        return <span className="text-xs font-semibold text-amber-500">Medium</span>;
      case "Low":
        return <span className="text-xs font-semibold text-slate-500">Low</span>;
      default:
        return <span className="text-xs font-semibold text-slate-500">{priority}</span>;
    }
  };

  // Bulk Selection Helpers & Action Handlers (Scoped to visible paginated leads)
  const isAllSelected = useMemo(() => {
    if (paginatedLeads.length === 0) return false;
    return paginatedLeads.every((l) => selectedLeadIds.includes(l.id));
  }, [paginatedLeads, selectedLeadIds]);

  const selectedLeadsObjects = useMemo(() => {
    return leads.filter((l) => selectedLeadIds.includes(l.id));
  }, [leads, selectedLeadIds]);

  const handleSelectAll = () => {
    if (isAllSelected) {
      const pageIds = new Set(paginatedLeads.map((l) => l.id));
      setSelectedLeadIds((prev) => prev.filter((id) => !pageIds.has(id)));
    } else {
      const pageIds = paginatedLeads.map((l) => l.id);
      setSelectedLeadIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedLeadIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleExportSelected = () => {
    const targetLeads = leads.filter((l) => selectedLeadIds.includes(l.id));
    if (targetLeads.length === 0) {
      toast.error("No leads selected for export!");
      return;
    }

    const headers = [
      "Lead ID",
      "Student Name",
      "Mobile",
      "Email",
      ...(isLeadAdmin ? ["Lead Source"] : []),
      "Interested Course",
      ...(isLeadAdmin ? ["Assigned Telecaller", "Assigned Counselor"] : []),
      "Status",
      "Priority",
      "Branch",
      "Created Date"
    ];

    const rows = targetLeads.map((l) => {
      const tele = (l as any).telecaller || l.assignedTelecaller || (l.assignedTo && l.assignedTo !== l.counselor ? l.assignedTo : "") || (l.assignedTo && !l.counselor ? l.assignedTo : "") || (l.assignedTo && l.assignedTo !== "Unassigned" ? l.assignedTo : "Unassigned");
      const coun = l.counselor || (["Counseling Scheduled", "In Counseling", "Admission Ready", "Converted"].includes(l.status) && l.assignedTo && l.assignedTo !== "Unassigned" ? l.assignedTo : "Unassigned");
      return [
        `"${l.leadId || ""}"`,
        `"${l.studentName || ""}"`,
        `"${l.mobile || ""}"`,
        `"${l.email || ""}"`,
        ...(isLeadAdmin ? [`"${l.leadSource || ""}"`] : []),
        `"${l.interestedCourse || ""}"`,
        ...(isLeadAdmin ? [`"${tele}"`, `"${coun}"`] : []),
        `"${l.status || ""}"`,
        `"${l.priority || ""}"`,
        `"${l.branch || ""}"`,
        `"${l.createdDate || ""}"`
      ];
    });

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Selected_Leads_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast.success(`Exported ${targetLeads.length} selected lead(s) to CSV!`);
  };

  const handleBulkAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedLeadIds.length === 0) {
      toast.error("Please select at least 1 lead to assign.");
      return;
    }
    if (selectedTelecallers.length === 0) {
      toast.error("Please select at least 1 telecaller to assign leads.");
      return;
    }

    // Determine lead to telecaller mapping
    const leadAssignments = new Map<string, string>(); // leadId -> assignedTo Telecaller Name

    if (selectedTelecallers.length === 1) {
      const telecallerName = selectedTelecallers[0];
      selectedLeadIds.forEach((id) => leadAssignments.set(id, telecallerName));
    } else if (assignDistributionMode === "EVEN_SPLIT") {
      selectedLeadIds.forEach((id, index) => {
        const assignedTelecaller = selectedTelecallers[index % selectedTelecallers.length];
        leadAssignments.set(id, assignedTelecaller);
      });
    } else {
      const jointNames = selectedTelecallers.join(", ");
      selectedLeadIds.forEach((id) => leadAssignments.set(id, jointNames));
    }

    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      const headers = {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      };

      const staffPool = (systemUsers && systemUsers.length > 0 ? systemUsers : assignableUsers) || [];

      if (selectedTelecallers.length === 1 || assignDistributionMode === "JOINT") {
        const targetAssignee = selectedTelecallers.length === 1 ? selectedTelecallers[0] : selectedTelecallers.join(", ");
        const selectedStaff = staffPool.filter((u) => selectedTelecallers.includes(u.name) || selectedTelecallers.includes(u.id));
        const assignedUserIds = selectedStaff.map((u) => u.id).filter(Boolean);
        const selectedFullLeads = leads
          .filter((l) => selectedLeadIds.includes(l.id) || selectedLeadIds.includes(l.leadId))
          .map((fl) => ({ ...fl, assignedTo: targetAssignee }));

        await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/leads/assign`, {
          method: "POST",
          headers,
          body: JSON.stringify({
            leadIds: selectedLeadIds,
            assignedTo: targetAssignee,
            assignedUserIds,
            assignedToRole: selectedStaff[0]?.role || "Telecaller",
            leads: selectedFullLeads,
            remarks: `Assigned ${selectedLeadIds.length} lead(s) to ${targetAssignee}`,
          }),
        }).catch(() => null);
      } else {
        const telecallerGroupedLeads = new Map<string, string[]>();
        leadAssignments.forEach((telecaller, leadId) => {
          if (!telecallerGroupedLeads.has(telecaller)) telecallerGroupedLeads.set(telecaller, []);
          telecallerGroupedLeads.get(telecaller)!.push(leadId);
        });

        for (const [telecaller, leadIds] of telecallerGroupedLeads.entries()) {
          const matchedStaff = staffPool.find((u) => u.name === telecaller || u.id === telecaller);
          const matchingLeads = leads
            .filter((l) => leadIds.includes(l.id) || leadIds.includes(l.leadId))
            .map((fl) => ({ ...fl, assignedTo: telecaller }));

          await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/leads/assign`, {
            method: "POST",
            headers,
            body: JSON.stringify({
              leadIds,
              assignedTo: telecaller,
              assignedUserIds: matchedStaff ? [matchedStaff.id] : [],
              assignedToRole: matchedStaff?.role || "Telecaller",
              leads: matchingLeads,
              remarks: `Even split assignment: ${leadIds.length} lead(s) assigned to ${telecaller}`,
            }),
          }).catch(() => null);
        }
      }
    } catch (err) {
      console.warn("Backend bulk assign sync notice:", err);
    }

    if (typeof window !== "undefined") {
      try {
        const storedMap = JSON.parse(localStorage.getItem("crm_reassigned_leads_map") || "{}");
        const telecallerMap = JSON.parse(localStorage.getItem("crm_telecaller_leads_map") || "{}");

        leadAssignments.forEach((telecaller, id) => {
          telecallerMap[id] = telecaller;
          // Do NOT save telecaller to counselor map
          if (storedMap[id] === telecaller) delete storedMap[id];
          const foundLead = leads.find((l) => l.id === id || l.leadId === id);
          if (foundLead) {
            if (foundLead.id) {
              telecallerMap[foundLead.id] = telecaller;
              if (storedMap[foundLead.id] === telecaller) delete storedMap[foundLead.id];
            }
            if (foundLead.leadId) {
              telecallerMap[foundLead.leadId] = telecaller;
              if (storedMap[foundLead.leadId] === telecaller) delete storedMap[foundLead.leadId];
            }
          }
        });
        localStorage.setItem("crm_reassigned_leads_map", JSON.stringify(storedMap));
        localStorage.setItem("crm_telecaller_leads_map", JSON.stringify(telecallerMap));

        const storedLeads = JSON.parse(localStorage.getItem("system_leads_list") || "[]");
        const updatedLeads = storedLeads.map((l: any) => {
          const matchId = selectedLeadIds.find((id) => id === l.id || id === l.leadId);
          if (matchId && leadAssignments.has(matchId)) {
            const assignedName = leadAssignments.get(matchId)!;
            return {
              ...l,
              assignedTo: assignedName,
              telecaller: assignedName,
              assignedTelecaller: assignedName,
            };
          }
          return l;
        });
        localStorage.setItem("system_leads_list", JSON.stringify(updatedLeads));

        window.dispatchEvent(new Event("leads_updated"));
      } catch (err) {
        console.error("Local bulk lead assignment storage warning:", err);
      }
    }

    setLeads((prev) =>
      prev.map((lead) => {
        const matchId = selectedLeadIds.find((id) => id === lead.id || id === lead.leadId);
        if (matchId && leadAssignments.has(matchId)) {
          const assignedName = leadAssignments.get(matchId)!;
          return {
            ...lead,
            assignedTo: assignedName,
            telecaller: assignedName,
            assignedTelecaller: assignedName,
          };
        }
        return lead;
      })
    );

    setIsBulkAssignModalOpen(false);

    if (selectedTelecallers.length === 1) {
      toast.success(`Assigned ${selectedLeadIds.length} lead(s) to ${selectedTelecallers[0]}`);
    } else if (assignDistributionMode === "EVEN_SPLIT") {
      toast.success(`Distributed ${selectedLeadIds.length} lead(s) evenly across ${selectedTelecallers.length} telecallers (${selectedTelecallers.join(", ")})`);
    } else {
      toast.success(`Jointly assigned ${selectedLeadIds.length} lead(s) to ${selectedTelecallers.join(", ")}`);
    }
  };

  const handleConfirmBulkDelete = async () => {
    if (isTelecaller || selectedLeadIds.length === 0) return;

    const count = selectedLeadIds.length;
    await purgeDeletedLeadsEverywhere(selectedLeadIds);

    setSelectedLeadIds([]);
    setIsBulkDeleteModalOpen(false);
    toast.success(`Successfully deleted ${count} selected lead(s) from all panels`);
  };

  // Synchronize URL search params with Lead Details Workspace
  const handleOpenLeadWorkspace = (lead: LeadRecord) => {
    setViewingLead(lead);
    if (typeof window !== "undefined") {
      const targetParam = lead.leadId || lead.id;
      const url = new URL(window.location.href);
      url.searchParams.set("id", targetParam);
      window.history.pushState({ leadId: targetParam }, "", url.toString());
    }
  };

  const handleCloseLeadWorkspace = () => {
    setViewingLead(null);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.delete("id");
      url.searchParams.delete("leadId");
      window.history.pushState({}, "", url.pathname);
    }
  };

  // Restore viewingLead from URL search params on mount / page refresh
  useEffect(() => {
    if (typeof window === "undefined" || leads.length === 0) return;
    const searchParams = new URLSearchParams(window.location.search);
    const targetId = searchParams.get("id") || searchParams.get("leadId");
    if (targetId && !viewingLead) {
      const match = leads.find(
        (l) =>
          l.id === targetId ||
          l.leadId?.toLowerCase() === targetId.toLowerCase() ||
          l.mobile === targetId
      );
      if (match) {
        setViewingLead(match);
      }
    }
  }, [leads, viewingLead]);

  // Handle browser Back/Forward navigation (popstate)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const handlePopState = () => {
      const searchParams = new URLSearchParams(window.location.search);
      const targetId = searchParams.get("id") || searchParams.get("leadId");
      if (!targetId) {
        setViewingLead(null);
      } else if (leads.length > 0) {
        const match = leads.find(
          (l) =>
            l.id === targetId ||
            l.leadId?.toLowerCase() === targetId.toLowerCase() ||
            l.mobile === targetId
        );
        setViewingLead(match || null);
      }
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [leads]);

  if (viewingLead) {
    return (
      <>
        <LeadDetailsView
          lead={viewingLead}
          onBack={handleCloseLeadWorkspace}
          onEdit={(lead) => {
            setLeadToEdit(lead);
            setIsAddModalOpen(true);
          }}
          onUpdateLead={(updated) => {
            setViewingLead(updated);
            handleSaveLead(updated);
          }}
          onNavigateToAdmissions={() => {
            if (onViewChange) onViewChange("admissions");
          }}
          onNavigateToWhatsApp={(lead) => {
            try {
              sessionStorage.setItem("crm_active_whatsapp_phone", lead.mobile || "");
              sessionStorage.setItem("crm_active_whatsapp_lead", JSON.stringify(lead));
            } catch (e) { }
            if (onViewChange) onViewChange("whatsapp");
          }}
        />

        <AddLeadModal
          isOpen={isAddModalOpen}
          initialLead={leadToEdit}
          onClose={() => {
            setIsAddModalOpen(false);
            setLeadToEdit(null);
          }}
          onSave={handleSaveLead}
        />
      </>
    );
  }

  return (
    <div className="h-full max-h-full flex flex-col space-y-3 p-3 sm:p-4 w-full max-w-full min-w-0 overflow-hidden bg-[#F8FAFC]">
      {/* 1. TOP HEADER SECTION */}
      <div className="shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Lead Management</h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Sync Website Forms Button (Branch Admin / Super Admin only) */}
          {isLeadAdmin && (
            <button
              onClick={fetchWebsiteLeads}
              disabled={isSyncingWebsiteLeads}
              className="rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 px-3.5 py-2 text-xs font-bold shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              title="Sync Live Form Inquiries from College Website"
            >
              <Sparkles className={cn("h-4 w-4 text-blue-600", isSyncingWebsiteLeads && "animate-spin")} />
              <span>Sync Website Forms</span>
              {websiteLeadsCount > 0 && (
                <span className="bg-indigo-600 text-white font-extrabold text-[10px] px-1.5 py-0.5 rounded-full ml-0.5">
                  {websiteLeadsCount} Live
                </span>
              )}
            </button>
          )}

          {/* Bulk Import Button */}
          {canImportLeads && (
            <button
              onClick={() => setIsBulkImportOpen(true)}
              className="rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 px-3.5 py-2 text-xs font-semibold shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <FileSpreadsheetIcon className="h-4 w-4 text-emerald-600" />
              Bulk Import (Excel/PDF)
            </button>
          )}

          {/* + Add Lead Button */}
          {canCreateLead && (
            <button
              onClick={() => {
                setLeadToEdit(null);
                setIsAddModalOpen(true);
              }}
              className="rounded-xl bg-[#635BDB] hover:bg-[#5148C7] text-white px-4 py-2 text-xs font-semibold shadow-md shadow-[#635BDB]/20 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Add Lead
            </button>
          )}

          {/* WhatsApp Group Invite Button */}
          <button
            onClick={() => setIsGroupInviteModalOpen(true)}
            className="rounded-xl bg-[#00a884] hover:bg-[#008f6f] text-white px-3.5 py-2 text-xs font-semibold shadow-md shadow-emerald-500/20 transition-all flex items-center gap-1.5 cursor-pointer"
            title="Invite leads or uploaded contacts to WhatsApp Group"
          >
            <Users className="h-4 w-4" />
            Group Invite
          </button>
        </div>
      </div>

      {/* 2. STATUS TABS BAR */}
      <div className="shrink-0 border-b border-slate-200 overflow-x-auto scrollbar-none">
        <div className="flex items-center gap-8 min-w-max pb-0.5">
          {statusTabs.map((tab) => {
            const isActive = activeTab === tab.name;
            return (
              <button
                key={tab.name}
                onClick={() => {
                  setActiveTab(tab.name);
                  setStatusFilter("All");
                  setCurrentPage(1);
                }}
                className={`group flex flex-col items-center pb-3 pt-1 border-b-2 transition-all cursor-pointer ${isActive
                  ? "border-[#635BDB] text-[#635BDB]"
                  : "border-transparent text-slate-500 hover:text-slate-800"
                  }`}
              >
                <span className={`text-xs ${isActive ? "font-bold" : "font-semibold"}`}>{tab.name}</span>
                <span
                  className={`text-xs mt-1 ${isActive ? "font-bold text-[#635BDB]" : "font-medium text-slate-400 group-hover:text-slate-600"
                    }`}
                >
                  {tab.count.toLocaleString()}
                </span>
              </button>
            );
          })}
        </div>
        {activeTab === "Duplicates" && (
          <div className="flex items-center gap-2 py-2.5 px-1 border-t border-slate-100 bg-amber-50/40 rounded-b-xl my-1 flex-wrap">
            <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider pl-1">Classification:</span>
            <button
              type="button"
              onClick={() => setDuplicateSubFilter("ALL")}
              className={cn(
                "px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1.5",
                duplicateSubFilter === "ALL"
                  ? "bg-slate-900 text-white shadow-xs"
                  : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
              )}
            >
              <span>All Duplicates</span>
              <span className="bg-slate-700 text-white font-extrabold text-[10px] px-1.5 py-0.2 rounded-full">{duplicateInfo.duplicateCount}</span>
            </button>
            <button
              type="button"
              onClick={() => setDuplicateSubFilter("PRIMARY")}
              className={cn(
                "px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1.5",
                duplicateSubFilter === "PRIMARY"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "bg-blue-50 text-blue-800 hover:bg-blue-100 border border-blue-200"
              )}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Primary Leads (1st Entry)</span>
              <span className="bg-blue-800 text-white font-extrabold text-[10px] px-1.5 py-0.2 rounded-full">{duplicateInfo.primaryCount}</span>
            </button>
            <button
              type="button"
              onClick={() => setDuplicateSubFilter("SECONDARY")}
              className={cn(
                "px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1.5",
                duplicateSubFilter === "SECONDARY"
                  ? "bg-amber-600 text-white shadow-xs"
                  : "bg-amber-50 text-amber-900 hover:bg-amber-100 border border-amber-300"
              )}
            >
              <Copy className="h-3.5 w-3.5" />
              <span>Secondary Leads (Duplicates)</span>
              <span className="bg-amber-800 text-white font-extrabold text-[10px] px-1.5 py-0.2 rounded-full">{duplicateInfo.secondaryCount}</span>
            </button>
          </div>
        )}
      </div>

      {/* College Website Form Sync Banner (Branch Admin / Super Admin only) */}
      {isLeadAdmin && websiteLeadsCount > 0 && (
        <div className="flex items-center justify-between rounded-xl border border-blue-200 bg-blue-50/70 p-3 text-xs font-semibold text-blue-800 shadow-2xs">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-blue-600 flex-shrink-0" />
            <span>
              <strong>College Website Inquiries Synced:</strong> {websiteLeadsCount} live form submissions automatically imported from college portal.
            </span>
          </div>
          <button
            onClick={() => {
              setSourceFilter("Website");
              setCurrentPage(1);
            }}
            className="text-[11px] font-extrabold text-blue-700 hover:text-blue-900 underline ml-2 cursor-pointer"
          >
            Filter Website Leads
          </button>
        </div>
      )}

      {/* 4. SEARCH & FILTER CONTROLS BAR */}
      <div className="shrink-0 rounded-xl border border-slate-200/80 bg-white px-3 py-2 shadow-2xs flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
          {/* Search Bar */}
          <div className="relative w-44 sm:w-52 min-w-[140px]">
            <input
              type="text"
              placeholder="Search leads..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full rounded-lg border border-slate-200 bg-white pl-7 pr-2.5 py-1.5 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
          </div>

          {/* Lead Source Filter (Branch Admin / Super Admin only) */}
          {isLeadAdmin && (
            <div className="relative">
              <select
                value={sourceFilter}
                onChange={(e) => {
                  setSourceFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="appearance-none rounded-lg border border-slate-200 bg-white pl-2.5 pr-6 py-1.5 text-xs font-medium text-slate-700 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 cursor-pointer max-w-[130px] truncate"
              >
                <option value="All">All Sources</option>
                {masterLeadSources.map((ls) => (
                  <option key={ls.id || ls.name} value={ls.name}>
                    {ls.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-1.5 top-1/2 -translate-y-1/2 h-3 w-3 text-slate-400 pointer-events-none" />
            </div>
          )}

          {/* Assigned Staff Filter (Branch Admin / Super Admin only) */}
          {isLeadAdmin && (
            <div className="relative">
              <select
                value={assignedFilter}
                onChange={(e) => {
                  setAssignedFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="appearance-none rounded-lg border border-slate-200 bg-white pl-2.5 pr-6 py-1.5 text-xs font-medium text-slate-700 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 cursor-pointer max-w-[140px] truncate"
              >
                <option value="All">All Staff</option>
                {assignableStaffPool.map((u) => (
                  <option key={u.id} value={u.name}>
                    {u.name} ({checkIsCounselor(u) ? "Counselor" : "Telecaller"})
                  </option>
                ))}
                <option value="Unassigned">Unassigned</option>
              </select>
              <ChevronDown className="absolute right-1.5 top-1/2 -translate-y-1/2 h-3 w-3 text-slate-400 pointer-events-none" />
            </div>
          )}

          {/* Course Interested Filter */}
          <div className="relative">
            <select
              value={courseFilter}
              onChange={(e) => {
                setCourseFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="appearance-none rounded-lg border border-slate-200 bg-white pl-2.5 pr-6 py-1.5 text-xs font-medium text-slate-700 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 cursor-pointer max-w-[130px] truncate"
            >
              <option value="All">All Courses</option>
              {masterCourses.map((c) => (
                <option key={c.id || c.name} value={c.name}>
                  {c.name} {c.courseCode ? `(${c.courseCode})` : ""}
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-1.5 top-1/2 -translate-y-1/2 h-3 w-3 text-slate-400 pointer-events-none" />
          </div>

          {/* Lead Status Filter */}
          <div className="relative">
            <select
              value={statusFilter}
              onChange={(e) => {
                const val = e.target.value;
                setStatusFilter(val);
                if (val !== "All" && activeTab !== "All Leads" && activeTab !== "Duplicates") {
                  setActiveTab("All Leads");
                }
                setCurrentPage(1);
              }}
              className="appearance-none rounded-lg border border-slate-200 bg-white pl-2.5 pr-6 py-1.5 text-xs font-medium text-slate-700 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 cursor-pointer max-w-[125px] truncate"
            >
              <option value="All">All Statuses</option>
              {availableStatuses.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-1.5 top-1/2 -translate-y-1/2 h-3 w-3 text-slate-400 pointer-events-none" />
          </div>

          {/* More Filters */}
          <div className="relative">
            <select
              value={priorityFilter}
              onChange={(e) => {
                setPriorityFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="appearance-none rounded-lg border border-slate-200 bg-white pl-2.5 pr-6 py-1.5 text-xs font-medium text-slate-700 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 cursor-pointer max-w-[115px] truncate"
            >
              <option value="All">More Filters</option>
              <option value="High">High Priority</option>
              <option value="Medium">Medium Priority</option>
              <option value="Low">Low Priority</option>
            </select>
            <ChevronDown className="absolute right-1.5 top-1/2 -translate-y-1/2 h-3 w-3 text-slate-400 pointer-events-none" />
          </div>
        </div>

        {/* Action Buttons: Date Range Calendar Picker & Reset */}
        <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto sm:flex-shrink-0">
          {/* Dual-Month Range Calendar Picker Popover */}
          <DateRangePickerPopover
            startDate={selectedStartDate}
            endDate={selectedEndDate}
            className="rounded-lg border border-[#635BDB]/30 bg-indigo-50/50 hover:bg-indigo-50 text-[#635BDB] px-2.5 py-1.5 text-xs font-bold transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer whitespace-nowrap"
            onChange={(start, end) => {
              setSelectedStartDate(start);
              setSelectedEndDate(end);
              toast.success(`Date range selected: ${start} - ${end}`);
              setCurrentPage(1);
            }}
          />

          <button
            onClick={handleResetFilters}
            className="text-xs font-semibold text-slate-500 hover:text-slate-800 px-2 py-1.5 rounded-lg transition-colors cursor-pointer"
          >
            Reset
          </button>
        </div>
      </div>

      {/* BULK ACTION FLOATING BANNER (LIGHT THEME) */}
      {selectedLeadIds.length > 0 && (
        <div className="bg-gradient-to-r from-indigo-50 via-purple-50 to-blue-50 border border-indigo-200/90 text-slate-800 rounded-2xl p-3.5 px-5 flex flex-wrap items-center justify-between gap-3 shadow-md animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex items-center gap-3">
            <span className="bg-indigo-600 text-white px-2.5 py-1 rounded-lg text-xs font-extrabold font-mono shadow-xs">
              {selectedLeadIds.length} Selected
            </span>
            <span className="text-xs text-indigo-950 font-bold">
              {selectedLeadIds.length === 1 ? "1 lead selected" : `${selectedLeadIds.length} leads selected`}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {/* WhatsApp Group Invite Button */}
            <button
              onClick={() => setIsGroupInviteModalOpen(true)}
              className="px-3.5 py-2 bg-[#00a884] hover:bg-[#008f6f] text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <Users className="h-4 w-4 text-white" /> Invite to WhatsApp Group ({selectedLeadIds.length})
            </button>

            {/* Bulk Assign Button */}
            {canAssignLeads && (
              <button
                onClick={() => setIsBulkAssignModalOpen(true)}
                className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <UserCheck className="h-4 w-4 text-indigo-100" /> Assign Telecaller
              </button>
            )}

            {/* Export Selected Button */}
            {canExportLeads && (
              <button
                onClick={handleExportSelected}
                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <FileSpreadsheetIcon className="h-4 w-4 text-emerald-100" /> Export Selected (.CSV)
              </button>
            )}

            {/* Bulk Delete Button */}
            {canDeleteLead && (
              <button
                onClick={() => setIsBulkDeleteModalOpen(true)}
                className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Trash2 className="h-4 w-4 text-rose-100" /> Delete Selected
              </button>
            )}

            {/* Clear Selection */}
            <button
              onClick={() => setSelectedLeadIds([])}
              className="px-3.5 py-2 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition cursor-pointer shadow-2xs"
            >
              Deselect All
            </button>
          </div>
        </div>
      )}

      {/* 5. LEADS TABLE */}
      <div className="flex-1 min-h-0 rounded-2xl border border-slate-200/80 bg-white shadow-2xs flex flex-col overflow-hidden">
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-auto min-w-0">
          <table className="w-full text-left border-collapse min-w-[950px]">
            <thead className="sticky top-0 z-10 bg-slate-50 border-b border-slate-200 shadow-xs">
              <tr className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-3 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={isAllSelected}
                    onChange={handleSelectAll}
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    title={isAllSelected ? "Deselect All" : "Select All Visible Leads"}
                  />
                </th>
                <th className="py-3.5 px-4">Lead ID</th>
                <th className="py-3.5 px-4">Student Name</th>
                <th className="py-3.5 px-4">Mobile</th>
                {isLeadAdmin && <th className="py-3.5 px-4">Lead Source</th>}
                <th className="py-3.5 px-4">Interested Course</th>
                {isLeadAdmin && <th className="py-3.5 px-4">Assigned Telecaller</th>}
                {isLeadAdmin && <th className="py-3.5 px-4">Assigned Counselor</th>}
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Priority</th>
                <th className="py-3.5 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredLeads.length === 0 ? (
                <tr>
                  <td colSpan={isLeadAdmin ? 11 : 8} className="py-12 text-center text-slate-400 font-medium">
                    No leads found matching your selected filters.
                  </td>
                </tr>
              ) : (
                paginatedLeads.map((lead, idx) => {
                  const dupState = duplicateInfo.duplicateMap.get(lead.id);
                  const isDup = !!dupState?.isDuplicate;
                  const isSelected = selectedLeadIds.includes(lead.id);

                  return (
                    <tr
                      key={lead.id ? `${lead.id}-${idx}` : `lead-${idx}`}
                      className={cn(
                        "transition-colors hover:bg-slate-50/70",
                        isSelected && "bg-indigo-50/40 hover:bg-indigo-50/70",
                        !isSelected && isDup && dupState?.isPrimary && "bg-blue-50/20 hover:bg-blue-50/50 border-l-4 border-l-blue-500",
                        !isSelected && isDup && dupState?.isSecondary && "bg-amber-50/30 hover:bg-amber-50/60 border-l-4 border-l-amber-500"
                      )}
                    >
                      {/* Checkbox Column */}
                      <td className="py-3.5 px-3 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelect(lead.id)}
                          className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                      </td>
                      {/* Lead ID */}
                      <td className="py-3.5 px-4 font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer">
                        <button
                          onClick={() => {
                            handleOpenLeadWorkspace(lead);
                          }}
                          className="hover:underline font-mono"
                        >
                          {lead.leadId}
                        </button>
                      </td>

                      {/* Student Name */}
                      <td className="py-3.5 px-4 font-bold text-slate-800">
                        <div className="flex flex-col gap-0.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span>{lead.studentName}</span>
                            {((lead.duplicateCount && lead.duplicateCount > 0) || (isDup && dupState?.isPrimary)) && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedDuplicateGroupLead(lead);
                                  setIsDuplicateTimelineModalOpen(true);
                                }}
                                title="Click to view duplicate lead history & who submitted first"
                                className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-extrabold text-amber-900 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-md shadow-2xs transition-all cursor-pointer"
                              >
                                <Copy className="h-3 w-3 text-amber-700 flex-shrink-0" />
                                Duplicate: {lead.duplicateCount || (dupState?.groupTotal ? dupState.groupTotal - 1 : 1)}
                              </button>
                            )}
                          </div>
                          {isDup && dupState?.isPrimary && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedDuplicateGroupLead(lead);
                                setIsDuplicateTimelineModalOpen(true);
                              }}
                              className="text-left text-[10px] text-blue-700 hover:text-blue-900 font-medium font-mono hover:underline cursor-pointer"
                            >
                              🛡️ Primary record — 1st entry ({dupState?.groupTotal} total submissions). Click to view breakdown →
                            </button>
                          )}
                          {isDup && dupState?.isSecondary && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedDuplicateGroupLead(lead);
                                setIsDuplicateTimelineModalOpen(true);
                              }}
                              className="text-left text-[10px] text-amber-800 hover:text-amber-950 font-medium font-mono hover:underline cursor-pointer"
                            >
                              ⚠️ Secondary submission #{dupState?.sequenceNumber} of Primary <span className="font-bold underline text-indigo-700">{dupState?.primaryLeadId}</span>. Click for timeline →
                            </button>
                          )}
                        </div>
                      </td>

                      {/* Mobile */}
                      <td className="py-3.5 px-4 text-slate-600 font-mono">
                        {lead.mobile && lead.mobile !== "-" ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openCrmWhatsApp({
                                lead,
                                onViewChange,
                              });
                            }}
                            className={cn(
                              "inline-flex items-center gap-1.5 hover:text-[#25D366] hover:bg-emerald-50/70 transition-all px-1.5 py-1 -mx-1.5 rounded-md cursor-pointer group",
                              isDup && dupState?.isPrimary && "font-bold text-blue-900",
                              isDup && dupState?.isSecondary && "font-bold text-amber-900"
                            )}
                            title="Open CRM WhatsApp Chat"
                          >
                            <span>{lead.mobile}</span>
                            <WhatsAppIcon className="h-3.5 w-3.5 text-[#25D366] transition-transform group-hover:scale-110" />
                          </button>
                        ) : (
                          <span>{lead.mobile}</span>
                        )}
                      </td>

                      {/* Lead Source (Branch Admin / Super Admin only) */}
                      {isLeadAdmin && (
                        <td className="py-3.5 px-4 text-slate-700">
                          {lead.leadSource || "-"}
                        </td>
                      )}

                      {/* Interested Course */}
                      <td className="py-3.5 px-4 font-semibold text-slate-800">
                        {lead.interestedCourse || "-"}
                      </td>

                      {/* Assigned Telecaller (Branch Admin / Super Admin only) */}
                      {isLeadAdmin && (
                        <td className="py-3.5 px-4 text-slate-700 font-medium">
                          {(() => {
                            const tele =
                              (lead.telecaller && lead.telecaller.trim() !== "" ? lead.telecaller.trim() : null) ||
                              (lead.assignedTelecaller && lead.assignedTelecaller.trim() !== "" ? lead.assignedTelecaller.trim() : null);
                            if (!tele || tele === "Unassigned") {
                              return (
                                <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-500 border border-slate-200/80">
                                  Unassigned
                                </span>
                              );
                            }
                            return (
                              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                                <span className="h-1.5 w-1.5 rounded-full bg-blue-500 flex-shrink-0"></span>
                                {tele}
                              </span>
                            );
                          })()}
                        </td>
                      )}

                      {/* Assigned Counselor (Branch Admin / Super Admin only) */}
                      {isLeadAdmin && (
                        <td className="py-3.5 px-4 text-slate-700 font-medium">
                          {(() => {
                            const tele =
                              (lead.telecaller && lead.telecaller.trim() !== "" ? lead.telecaller.trim() : null) ||
                              (lead.assignedTelecaller && lead.assignedTelecaller.trim() !== "" ? lead.assignedTelecaller.trim() : null);

                            let coun =
                              lead.counselor && lead.counselor.trim() !== "" ? lead.counselor.trim() : null;

                            // If counselor mistakenly equals the assigned telecaller, do not display telecaller as counselor
                            if (coun && tele && coun.toLowerCase() === tele.toLowerCase()) {
                              coun = null;
                            }

                            if (!coun || coun === "Unassigned") {
                              return (
                                <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-500 border border-slate-200/80">
                                  Unassigned
                                </span>
                              );
                            }
                            return (
                              <span className="inline-flex items-center gap-1.5 font-semibold text-indigo-700">
                                <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 flex-shrink-0"></span>
                                {coun}
                              </span>
                            );
                          })()}
                        </td>
                      )}

                      {/* Status */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {renderStatusBadge(lead.status)}
                          {isDup && dupState?.isPrimary && (
                            <span className="text-[10px] font-extrabold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200">
                              Primary (1st)
                            </span>
                          )}
                          {isDup && dupState?.isSecondary && (
                            <span className="text-[10px] font-extrabold text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                              Secondary ({dupState?.sequenceNumber}nd)
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Priority */}
                      <td className="py-3.5 px-4">
                        {renderPriority(lead.priority)}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-center gap-1.5 text-slate-400">
                          {/* View Icon */}
                          <button
                            onClick={() => {
                              handleOpenLeadWorkspace(lead);
                            }}
                            className="p-1.5 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                            title="View Details"
                          >
                            <Eye className="h-4 w-4" />
                          </button>


                          {/* More Options Dropdown */}
                          <div className="relative">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                const key = lead.id || lead.leadId;
                                if (activeDropdownId === key) {
                                  setActiveDropdownId(null);
                                  setDropdownPos(null);
                                } else {
                                  const rect = e.currentTarget.getBoundingClientRect();
                                  const spaceBelow = window.innerHeight - rect.bottom;
                                  const isNearBottom = spaceBelow < 180;

                                  setDropdownPos({
                                    top: isNearBottom ? Math.max(10, rect.top - 165) : rect.bottom + 6,
                                    right: Math.max(16, window.innerWidth - rect.right),
                                  });
                                  setActiveDropdownId(key);
                                }
                              }}
                              className="p-1.5 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                              title="More Actions"
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* 6. PAGINATION FOOTER */}
        <div className="shrink-0 p-3 sm:p-3.5 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50/40 text-xs">
          {/* Items range */}
          <div className="text-slate-500 font-medium">
            Showing {startLeadIdx} to {endLeadIdx} of {filteredLeads.length.toLocaleString()} leads
          </div>

          {/* Page buttons */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage <= 1}
              className="h-8 w-8 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-500 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
              title="Previous Page"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            {paginationRange.map((pageItem, pIdx) => {
              if (pageItem === "...") {
                return (
                  <span key={`ellipsis-${pIdx}`} className="text-slate-400 font-bold px-1 select-none">
                    ...
                  </span>
                );
              }

              const pageNum = Number(pageItem);
              const isActive = currentPage === pageNum;

              return (
                <button
                  key={`page-${pageNum}`}
                  onClick={() => setCurrentPage(pageNum)}
                  className={`h-8 min-w-[32px] px-2 rounded-lg font-bold flex items-center justify-center transition-all cursor-pointer ${isActive
                    ? "bg-[#635BDB] text-white shadow-xs"
                    : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
                    }`}
                >
                  {pageNum}
                </button>
              );
            })}

            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages}
              className="h-8 w-8 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-500 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
              title="Next Page"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Items per page selector */}
          <div className="relative">
            <select
              value={itemsPerPage}
              onChange={(e) => {
                setItemsPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="appearance-none rounded-xl border border-slate-200 bg-white pl-3 pr-7 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
            >
              <option value={10}>10 / page</option>
              <option value={20}>20 / page</option>
              <option value={50}>50 / page</option>
              <option value={100}>100 / page</option>
            </select>
            <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* MODALS */}
      <AddLeadModal
        isOpen={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          setLeadToEdit(null);
        }}
        onSave={handleSaveLead}
        initialLead={leadToEdit}
        onSwitchToBulkImport={canImportLeads ? () => setIsBulkImportOpen(true) : undefined}
      />

      <LeadDetailsModal
        lead={selectedLead}
        duplicateStatus={selectedLead ? duplicateInfo.duplicateMap.get(selectedLead.id) : undefined}
        isOpen={isDetailsModalOpen}
        onClose={() => {
          setIsDetailsModalOpen(false);
          setSelectedLead(null);
        }}
        onEdit={(lead) => {
          setLeadToEdit(lead);
          setIsAddModalOpen(true);
        }}
      />

      {canImportLeads && (
        <BulkImportModal
          isOpen={isBulkImportOpen}
          onClose={() => setIsBulkImportOpen(false)}
          onImportSuccess={handleBulkImportSuccess}
        />
      )}

      {/* Change Status Modal */}
      <ChangeStatusModal
        lead={targetActionLead}
        isOpen={isChangeStatusOpen}
        onClose={() => {
          setIsChangeStatusOpen(false);
          setTargetActionLead(null);
        }}
        onStatusChange={handleStatusChangeSubmit}
      />

      {/* Reassign Counselor Modal */}
      <ReassignCounselorModal
        lead={targetActionLead}
        isOpen={isReassignCounselorOpen}
        targetRole={assignModalRole}
        onClose={() => {
          setIsReassignCounselorOpen(false);
          setTargetActionLead(null);
        }}
        onReassign={handleReassignCounselorSubmit}
      />

      {/* Delete Lead Dialog */}
      {!isTelecaller && (
        <DeleteLeadDialog
          lead={targetActionLead}
          isOpen={isDeleteDialogOpen}
          onClose={() => {
            setIsDeleteDialogOpen(false);
            setTargetActionLead(null);
          }}
          onConfirmDelete={handleConfirmDeleteSubmit}
        />
      )}

      {/* WhatsApp Group Invite Modal */}
      <WhatsAppGroupInviteModal
        isOpen={isGroupInviteModalOpen}
        onClose={() => setIsGroupInviteModalOpen(false)}
        initialSelectedLeads={selectedLeadsObjects}
        onInvitesSent={() => {
          setSelectedLeadIds([]);
          setLeads(loadLeadsData());
          window.dispatchEvent(new Event("leads_updated"));
        }}
      />

      {/* Bulk Assign Counselor Modal */}
      {isBulkAssignModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-100 w-full max-w-md overflow-hidden transform transition-all animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-indigo-600/20 text-indigo-400 flex items-center justify-center border border-indigo-500/30">
                  <UserCheck className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold tracking-tight">Assign Leads (Telecaller / Counselor)</h3>
                  <p className="text-xs text-slate-400 font-normal">
                    Assigning {selectedLeadIds.length} selected lead(s)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsBulkAssignModalOpen(false)}
                className="text-slate-400 hover:text-white hover:bg-slate-800 p-1.5 rounded-lg transition-colors cursor-pointer"
              >
                <XCircle className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleBulkAssignSubmit} className="p-6 space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Select Staff / Telecaller / Counselor <span className="text-rose-500">*</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedTelecallers(filteredAssignableTelecallers.map(u => u.name))}
                      className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                    >
                      Select All
                    </button>
                    <span className="text-slate-300">|</span>
                    <button
                      type="button"
                      onClick={() => setSelectedTelecallers([])}
                      className="text-[11px] font-bold text-slate-500 hover:text-slate-700 cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                {/* Role Category Tabs */}
                <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl text-xs">
                  <button
                    type="button"
                    onClick={() => setAssignRoleFilter("ALL")}
                    className={cn(
                      "flex-1 py-1 px-2.5 rounded-lg font-bold text-center transition-all cursor-pointer",
                      assignRoleFilter === "ALL" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500 hover:text-slate-800"
                    )}
                  >
                    All Staff ({assignableStaffPool.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setAssignRoleFilter("TELECALLER")}
                    className={cn(
                      "flex-1 py-1 px-2.5 rounded-lg font-bold text-center transition-all cursor-pointer",
                      assignRoleFilter === "TELECALLER" ? "bg-white text-blue-700 shadow-2xs" : "text-slate-500 hover:text-slate-800"
                    )}
                  >
                    Telecallers ({assignableStaffPool.filter(checkIsTelecaller).length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setAssignRoleFilter("COUNSELOR")}
                    className={cn(
                      "flex-1 py-1 px-2.5 rounded-lg font-bold text-center transition-all cursor-pointer",
                      assignRoleFilter === "COUNSELOR" ? "bg-white text-purple-700 shadow-2xs" : "text-slate-500 hover:text-slate-800"
                    )}
                  >
                    Counselors ({assignableStaffPool.filter(checkIsCounselor).length})
                  </button>
                </div>

                {/* Search Box */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search by name, role (Counselor / Telecaller)..."
                    value={telecallerSearchQuery}
                    onChange={(e) => setTelecallerSearchQuery(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                {/* Checkbox list of Telecallers & Counselors */}
                <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100 bg-white shadow-2xs">
                  {filteredAssignableTelecallers.length === 0 ? (
                    <div className="p-4 text-center text-xs text-slate-400 font-medium">
                      No staff members available for this role filter
                    </div>
                  ) : (
                    filteredAssignableTelecallers.map((u) => {
                      const isChecked = selectedTelecallers.includes(u.name);
                      const isCounselorRole = checkIsCounselor(u);
                      return (
                        <label
                          key={u.id}
                          className={cn(
                            "flex items-center justify-between p-2.5 hover:bg-slate-50 transition-colors cursor-pointer",
                            isChecked && (isCounselorRole ? "bg-purple-50/50" : "bg-indigo-50/40")
                          )}
                        >
                          <div className="flex items-center gap-3">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => handleToggleTelecallerSelect(u.name)}
                              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                            />
                            <div className="flex items-center gap-2">
                              <div className={cn("h-7 w-7 rounded-full font-bold text-xs flex items-center justify-center border", isCounselorRole ? "bg-purple-100 text-purple-700 border-purple-200" : "bg-blue-100 text-blue-700 border-blue-200")}>
                                {u.name.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <div className="text-xs font-bold text-slate-800">{u.name}</div>
                                <div className="text-[10px] text-slate-500 font-medium flex items-center gap-1">
                                  <span className={cn("px-1.5 py-0.2 rounded font-bold text-[9px]", isCounselorRole ? "bg-purple-100 text-purple-800" : "bg-blue-100 text-blue-800")}>
                                    {isCounselorRole ? "Counselor" : "Telecaller"}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                          {isChecked && (
                            <span className={cn("text-[10px] font-extrabold px-2 py-0.5 rounded-md", isCounselorRole ? "text-purple-800 bg-purple-100" : "text-indigo-600 bg-indigo-100")}>
                              Selected
                            </span>
                          )}
                        </label>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Assignment Strategy Option (Visible when multiple telecallers & multiple leads selected) */}
              {selectedTelecallers.length > 1 && selectedLeadIds.length > 1 && (
                <div className="bg-indigo-50/60 border border-indigo-200 rounded-xl p-3 space-y-2 text-xs">
                  <div className="font-bold text-indigo-950 flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
                    Multi-Telecaller Assignment Strategy:
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <label className={cn("flex items-center gap-2 p-2 rounded-lg border cursor-pointer transition-all", assignDistributionMode === "EVEN_SPLIT" ? "bg-white border-indigo-500 shadow-2xs" : "bg-white/60 border-indigo-100")}>
                      <input
                        type="radio"
                        name="assignMode"
                        checked={assignDistributionMode === "EVEN_SPLIT"}
                        onChange={() => setAssignDistributionMode("EVEN_SPLIT")}
                        className="text-indigo-600 focus:ring-indigo-500"
                      />
                      <div>
                        <div className="font-bold text-slate-800 text-[11px]">Even Distribution</div>
                        <div className="text-[10px] text-slate-500">Split leads evenly</div>
                      </div>
                    </label>

                    <label className={cn("flex items-center gap-2 p-2 rounded-lg border cursor-pointer transition-all", assignDistributionMode === "JOINT" ? "bg-white border-indigo-500 shadow-2xs" : "bg-white/60 border-indigo-100")}>
                      <input
                        type="radio"
                        name="assignMode"
                        checked={assignDistributionMode === "JOINT"}
                        onChange={() => setAssignDistributionMode("JOINT")}
                        className="text-indigo-600 focus:ring-indigo-500"
                      />
                      <div>
                        <div className="font-bold text-slate-800 text-[11px]">Joint Assignment</div>
                        <div className="text-[10px] text-slate-500">Assign all to leads</div>
                      </div>
                    </label>
                  </div>
                </div>
              )}

              {/* Assignment Summary Card */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-600 space-y-1">
                <div className="font-bold text-slate-800">Target Selected Leads:</div>
                <div className="flex items-center justify-between text-[11px]">
                  <span>Selected Leads:</span>
                  <span className="font-mono text-indigo-600 font-bold">{selectedLeadIds.length} Lead(s)</span>
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span>Selected Telecallers:</span>
                  <span className="font-mono text-indigo-600 font-bold">{selectedTelecallers.length} Telecaller(s)</span>
                </div>
                {selectedTelecallers.length === 0 ? (
                  <div className="pt-1.5 border-t border-slate-200/60 text-[11px] text-amber-700 font-semibold flex items-center gap-1">
                    ⚠️ Please select 1 or more telecallers above to assign leads
                  </div>
                ) : (
                  <div className="pt-1.5 border-t border-slate-200/60 text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                    {selectedTelecallers.length === 1 ? (
                      `All ${selectedLeadIds.length} lead(s) will be assigned to ${selectedTelecallers[0]}`
                    ) : assignDistributionMode === "EVEN_SPLIT" ? (
                      `⚡ ~${Math.ceil(selectedLeadIds.length / selectedTelecallers.length)} lead(s) per telecaller (${selectedTelecallers.join(", ")})`
                    ) : (
                      `👥 Jointly assigned to ${selectedTelecallers.join(", ")}`
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsBulkAssignModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={selectedTelecallers.length === 0}
                  className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-xl shadow-md shadow-indigo-500/20 transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Assign Leads
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Delete Confirmation Modal */}
      {!isTelecaller && isBulkDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-100 w-full max-w-sm overflow-hidden transform transition-all animate-in fade-in zoom-in-95 duration-200 p-6 text-center space-y-4">
            <div className="mx-auto h-12 w-12 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center">
              <Trash2 className="h-6 w-6" />
            </div>

            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-900">Delete Selected Leads?</h3>
              <p className="text-xs text-slate-500">
                Are you sure you want to delete <strong className="text-slate-800 font-mono">{selectedLeadIds.length}</strong> selected lead(s)? This action cannot be undone.
              </p>
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsBulkDeleteModalOpen(false)}
                className="flex-1 py-2.5 px-4 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmBulkDelete}
                className="flex-1 py-2.5 px-4 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" /> Delete ({selectedLeadIds.length})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Duplicate Timeline & History Breakdown Modal */}
      <DuplicateTimelineModal
        isOpen={isDuplicateTimelineModalOpen}
        onClose={() => setIsDuplicateTimelineModalOpen(false)}
        primaryLead={selectedDuplicateGroupLead}
        allLeads={leads}
        onSelectLeadForView={(targetLead) => {
          handleOpenLeadWorkspace(targetLead);
        }}
      />

      {/* Floating Lead Action Dropdown (Rendered outside table via Portal to prevent overflow clipping) */}
      {activeDropdownId && dropdownPos && typeof window !== "undefined" && createPortal(
        <div
          className="fixed inset-0 z-[9990]"
          onClick={(e) => {
            e.stopPropagation();
            setActiveDropdownId(null);
            setDropdownPos(null);
          }}
        >
          <div
            style={{
              position: "fixed",
              top: `${dropdownPos.top}px`,
              right: `${dropdownPos.right}px`,
            }}
            onClick={(e) => e.stopPropagation()}
            className="w-48 rounded-xl bg-white border border-slate-200/90 shadow-2xl z-[9999] py-1.5 text-xs text-slate-700 animate-in fade-in zoom-in-95 duration-150"
          >
            {(() => {
              const currentLead = leads.find((l) => (l.id || l.leadId) === activeDropdownId) || scopedLeads.find((l) => (l.id || l.leadId) === activeDropdownId);
              if (!currentLead) return null;

              const teleVal =
                (currentLead.telecaller && currentLead.telecaller.trim() !== "" ? currentLead.telecaller.trim() : null) ||
                (currentLead.assignedTelecaller && currentLead.assignedTelecaller.trim() !== "" ? currentLead.assignedTelecaller.trim() : null) ||
                (() => {
                  try {
                    const teleMap = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('crm_telecaller_leads_map') || '{}') : {};
                    const idMatch = currentLead.id ? teleMap[currentLead.id] : null;
                    const leadIdMatch = currentLead.leadId ? teleMap[currentLead.leadId] : null;
                    return idMatch || leadIdMatch || null;
                  } catch {
                    return null;
                  }
                })();

              const isTeleAssigned = Boolean(teleVal && teleVal !== "Unassigned" && teleVal.trim() !== "");

              const counVal =
                (currentLead.counselor && currentLead.counselor.trim() !== "" ? currentLead.counselor.trim() : null) ||
                (() => {
                  try {
                    const storedMap = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('crm_reassigned_leads_map') || '{}') : {};
                    const idMatch = currentLead.id ? storedMap[currentLead.id] : null;
                    const leadIdMatch = currentLead.leadId ? storedMap[currentLead.leadId] : null;
                    const resolved = idMatch || leadIdMatch || null;
                    if (resolved && teleVal && resolved.trim().toLowerCase() === teleVal.trim().toLowerCase()) return null;
                    return resolved;
                  } catch {
                    return null;
                  }
                })();

              const isCounAssigned = Boolean(counVal && counVal !== "Unassigned" && counVal.trim() !== "");

              return (
                <>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      openCrmWhatsApp({
                        lead: currentLead,
                        onViewChange,
                      });
                      setActiveDropdownId(null);
                      setDropdownPos(null);
                    }}
                    className="w-full text-left px-3.5 py-2 hover:bg-emerald-50 text-emerald-700 font-semibold cursor-pointer flex items-center gap-2"
                  >
                    <WhatsAppIcon className="h-3.5 w-3.5 text-[#25D366]" />
                    <span>CRM WhatsApp Chat</span>
                  </button>
                  {canEditLead && (
                    <>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setLeadToEdit(currentLead);
                          setIsAddModalOpen(true);
                          setActiveDropdownId(null);
                          setDropdownPos(null);
                        }}
                        className="w-full text-left px-3.5 py-2 hover:bg-slate-50 hover:text-indigo-600 font-semibold cursor-pointer flex items-center gap-2"
                      >
                        <Edit3 className="h-3.5 w-3.5 text-slate-400" />
                        <span>Edit Lead</span>
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setTargetActionLead(currentLead);
                          setIsChangeStatusOpen(true);
                          setActiveDropdownId(null);
                          setDropdownPos(null);
                        }}
                        className="w-full text-left px-3.5 py-2 hover:bg-slate-50 hover:text-indigo-600 font-semibold cursor-pointer flex items-center gap-2"
                      >
                        <RefreshCw className="h-3.5 w-3.5 text-slate-400" />
                        <span>Change Status</span>
                      </button>
                    </>
                  )}
                  {canAssignLeads && (
                    <>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setTargetActionLead(currentLead);
                          setAssignModalRole("TELECALLER");
                          setIsReassignCounselorOpen(true);
                          setActiveDropdownId(null);
                          setDropdownPos(null);
                        }}
                        className="w-full text-left px-3.5 py-2 hover:bg-slate-50 hover:text-indigo-600 font-semibold cursor-pointer flex items-center gap-2"
                      >
                        {isTeleAssigned ? (
                          <>
                            <UserCheck className="h-3.5 w-3.5 text-blue-500" />
                            <span>Reassign Telecaller</span>
                          </>
                        ) : (
                          <>
                            <UserPlus className="h-3.5 w-3.5 text-blue-500" />
                            <span>Assign Telecaller</span>
                          </>
                        )}
                      </button>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setTargetActionLead(currentLead);
                          setAssignModalRole("COUNSELOR");
                          setIsReassignCounselorOpen(true);
                          setActiveDropdownId(null);
                          setDropdownPos(null);
                        }}
                        className="w-full text-left px-3.5 py-2 hover:bg-slate-50 hover:text-purple-600 font-semibold cursor-pointer flex items-center gap-2"
                      >
                        {isCounAssigned ? (
                          <>
                            <UserCheck className="h-3.5 w-3.5 text-purple-500" />
                            <span>Reassign Counselor</span>
                          </>
                        ) : (
                          <>
                            <UserPlus className="h-3.5 w-3.5 text-purple-500" />
                            <span>Assign Counselor</span>
                          </>
                        )}
                      </button>
                    </>
                  )}
                  {canDeleteLead && (
                    <>
                      <div className="my-1 border-t border-slate-100"></div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setTargetActionLead(currentLead);
                          setIsDeleteDialogOpen(true);
                          setActiveDropdownId(null);
                          setDropdownPos(null);
                        }}
                        className="w-full text-left px-3.5 py-2 hover:bg-rose-50 text-rose-600 font-semibold cursor-pointer flex items-center gap-2"
                      >
                        <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                        <span>Delete Lead</span>
                      </button>
                    </>
                  )}
                </>
              );
            })()}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
