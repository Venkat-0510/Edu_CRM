"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Users,
  X,
  FileSpreadsheet,
  UploadCloud,
  Check,
  Send,
  Link,
  ShieldCheck,
  AlertCircle,
  FileUp,
  Download,
  RotateCcw,
  Trash2,
  ExternalLink,
  CheckCircle2,
  UserCheck,
  Sparkles,
} from "lucide-react";
import * as XLSX from "xlsx";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useCRMStore } from "@/store/use-crm-store";
import { formatWhatsAppNumber } from "@/lib/whatsapp";

export interface GroupInviteRecipient {
  id: string;
  name: string;
  phone: string;
  course?: string;
  isExistingInCrm: boolean;
  leadId?: string;
  leadNumber?: string;
  status?: string;
  branchName?: string;
  source: "CRM" | "EXCEL";
}

interface WhatsAppGroupInviteModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialSelectedLeads?: any[];
  onInvitesSent?: () => void;
}

export function WhatsAppGroupInviteModal({
  isOpen,
  onClose,
  initialSelectedLeads = [],
  onInvitesSent,
}: WhatsAppGroupInviteModalProps) {
  const token = useCRMStore((state) => state.token);
  const user = useCRMStore((state) => state.user);
  const selectedBranchId = useCRMStore((state) => state.selectedBranchId);
  const effectiveBranchId =
    selectedBranchId && selectedBranchId !== "branch-all" && selectedBranchId !== "All Branches"
      ? selectedBranchId
      : user?.branchId || "";

  // Active sub-tab for audience
  const [activeTab, setActiveTab] = useState<"CRM_SELECTED" | "EXCEL_UPLOAD">("CRM_SELECTED");

  // Group Details Form
  const [groupName, setGroupName] = useState<string>("");
  const [groupLink, setGroupLink] = useState<string>("");
  const [customMessage, setCustomMessage] = useState<string>(
    "Please join our official WhatsApp group for all batch announcements, class schedules, and study resources."
  );
  const [autoSaveNewLeads, setAutoSaveNewLeads] = useState<boolean>(true);

  // Selected CRM leads mapped to GroupInviteRecipient
  const [crmRecipients, setCrmRecipients] = useState<GroupInviteRecipient[]>([]);
  // Excel uploaded recipients mapped to GroupInviteRecipient
  const [excelRecipients, setExcelRecipients] = useState<GroupInviteRecipient[]>([]);

  // Selection tracking
  const [selectedRecipientIds, setSelectedRecipientIds] = useState<string[]>([]);
  // Filter for Excel contacts: ALL, EXISTING, NEW
  const [excelFilter, setExcelFilter] = useState<"ALL" | "EXISTING" | "NEW">("ALL");

  // Excel Upload States
  const [uploadedFileName, setUploadedFileName] = useState<string>("");
  const [rawExcelRows, setRawExcelRows] = useState<any[]>([]);
  const [detectedHeaders, setDetectedHeaders] = useState<string[]>([]);
  const [phoneColumn, setPhoneColumn] = useState<string>("");
  const [nameColumn, setNameColumn] = useState<string>("");
  const [courseColumn, setCourseColumn] = useState<string>("");
  const [isValidatingExcel, setIsValidatingExcel] = useState<boolean>(false);
  const [isSending, setIsSending] = useState<boolean>(false);

  // Initialize CRM leads when modal opens
  useEffect(() => {
    if (isOpen) {
      if (initialSelectedLeads && initialSelectedLeads.length > 0) {
        const mapped: GroupInviteRecipient[] = initialSelectedLeads.map((l, idx) => ({
          id: l.id || `crm-${idx}`,
          name: l.studentName || l.name || [l.firstName, l.lastName].filter(Boolean).join(" ") || "Student",
          phone: l.mobile || l.phone || l.whatsapp || "",
          course: l.interestedCourse || l.course || "General",
          isExistingInCrm: true,
          leadId: l.id,
          leadNumber: l.leadNumber || undefined,
          status: l.status || "Active",
          branchName: l.branch || l.branchName || "Main Branch",
          source: "CRM",
        }));
        setCrmRecipients(mapped);
        setSelectedRecipientIds(mapped.map((r) => r.id));
        setActiveTab("CRM_SELECTED");
      } else {
        setCrmRecipients([]);
        setSelectedRecipientIds([]);
        setActiveTab("EXCEL_UPLOAD");
      }
    }
  }, [isOpen, initialSelectedLeads]);

  // Combined active recipients based on current tab or all
  const allAvailableRecipients = useMemo(() => {
    const combined = [...crmRecipients, ...excelRecipients];
    // deduplicate by normalized 10-digit phone
    const seen = new Set<string>();
    return combined.filter((r) => {
      const clean10 = r.phone.replace(/\D/g, "").slice(-10);
      if (!clean10) return false;
      if (seen.has(clean10)) return false;
      seen.add(clean10);
      return true;
    });
  }, [crmRecipients, excelRecipients]);

  // Filtered Excel list based on CRM presence
  const filteredExcelRecipients = useMemo(() => {
    if (excelFilter === "EXISTING") {
      return excelRecipients.filter((r) => r.isExistingInCrm);
    }
    if (excelFilter === "NEW") {
      return excelRecipients.filter((r) => !r.isExistingInCrm);
    }
    return excelRecipients;
  }, [excelRecipients, excelFilter]);

  // Validate Excel rows using the backend audience-preview API
  const validateExcelContacts = useCallback(
    async (contacts: any[]) => {
      if (!token || contacts.length === 0) return;
      setIsValidatingExcel(true);
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/broadcasts/audience-preview`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            "x-branch-id": effectiveBranchId || "",
          },
          body: JSON.stringify({
            sourceType: "EXCEL_UPLOAD",
            uploadedContacts: contacts,
            requireConsent: false,
            branchId: effectiveBranchId,
          }),
        });

        if (res.ok) {
          const json = await res.json();
          const eligible = json.data?.eligibleRecipients || [];
          const mappedExcel: GroupInviteRecipient[] = eligible.map((r: any, idx: number) => ({
            id: r.contactId || `excel-${idx}-${r.phoneNumber}`,
            name: r.recipientName || "Contact",
            phone: r.phoneNumber || "",
            course: r.course || "General",
            isExistingInCrm: Boolean(r.isExistingInCrm),
            leadId: r.existingLeadDetails?.id || undefined,
            leadNumber: r.existingLeadDetails?.leadNumber || undefined,
            status: r.existingLeadDetails?.status || (r.isExistingInCrm ? "CRM Lead" : "New Contact"),
            branchName: r.existingLeadDetails?.branchName || r.branchName || "Main Branch",
            source: "EXCEL",
          }));

          setExcelRecipients(mappedExcel);
          // Auto select all newly validated excel recipients
          setSelectedRecipientIds((prev) => Array.from(new Set([...prev, ...mappedExcel.map((m) => m.id)])));
          toast.success(
            `Validated ${mappedExcel.length} contacts: ${
              json.data?.existingInCrmCount || 0
            } existing in CRM, ${json.data?.newContactsCount || 0} new.`
          );
        } else {
          // Fallback if backend preview error: map locally
          const fallbackMapped: GroupInviteRecipient[] = contacts.map((c: any, idx: number) => ({
            id: `excel-fallback-${idx}`,
            name: c.name || "Contact",
            phone: c.phone || "",
            course: c.course || "General",
            isExistingInCrm: false,
            status: "New Contact",
            source: "EXCEL",
          }));
          setExcelRecipients(fallbackMapped);
          setSelectedRecipientIds((prev) => Array.from(new Set([...prev, ...fallbackMapped.map((m) => m.id)])));
        }
      } catch (err: any) {
        console.error("Error validating Excel contacts:", err);
      } finally {
        setIsValidatingExcel(false);
      }
    },
    [token, effectiveBranchId]
  );

  // File Upload Parser
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const data = evt.target?.result;
        const workbook = XLSX.read(data, { type: "array" });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const rows: any[] = XLSX.utils.sheet_to_json(worksheet, { defval: "" });

        if (!rows || rows.length === 0) {
          toast.error("Uploaded file has no rows.");
          return;
        }

        const headers = Object.keys(rows[0] || {});
        const detectedPhone =
          headers.find((h) => /phone|mobile|whatsapp|contact|cell|number/i.test(h)) || headers[0];
        const detectedName =
          headers.find((h) => /name|student|candidate|recipient|client/i.test(h)) || "";
        const detectedCourse =
          headers.find((h) => /course|program|batch|subject|interest/i.test(h)) || "";

        setRawExcelRows(rows);
        setDetectedHeaders(headers);
        setUploadedFileName(file.name);
        setPhoneColumn(detectedPhone);
        setNameColumn(detectedName);
        setCourseColumn(detectedCourse);

        const contactsPayload = rows.map((r, idx) => ({
          contactId: `row-${idx + 1}`,
          name: detectedName && r[detectedName] ? String(r[detectedName]).trim() : `Contact ${idx + 1}`,
          phone: detectedPhone && r[detectedPhone] ? String(r[detectedPhone]).trim() : "",
          course: detectedCourse && r[detectedCourse] ? String(r[detectedCourse]).trim() : "General",
        }));

        await validateExcelContacts(contactsPayload);
      } catch (err: any) {
        toast.error("Failed to parse Excel file: " + (err.message || "Invalid file format"));
      }
    };
    reader.readAsArrayBuffer(file);
    e.target.value = "";
  };

  // Re-process when column mapping changes
  const handleColumnChange = async (newPhone: string, newName: string, newCourse: string) => {
    setPhoneColumn(newPhone);
    setNameColumn(newName);
    setCourseColumn(newCourse);

    const contactsPayload = rawExcelRows.map((r, idx) => ({
      contactId: `row-${idx + 1}`,
      name: newName && r[newName] ? String(r[newName]).trim() : `Contact ${idx + 1}`,
      phone: newPhone && r[newPhone] ? String(r[newPhone]).trim() : "",
      course: newCourse && r[newCourse] ? String(r[newCourse]).trim() : "General",
    }));

    await validateExcelContacts(contactsPayload);
  };

  // Toggle selection
  const toggleSelectRecipient = (id: string) => {
    setSelectedRecipientIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const toggleSelectAllTab = (list: GroupInviteRecipient[]) => {
    const listIds = list.map((l) => l.id);
    const areAllSelected = listIds.every((id) => selectedRecipientIds.includes(id));
    if (areAllSelected) {
      setSelectedRecipientIds((prev) => prev.filter((id) => !listIds.includes(id)));
    } else {
      setSelectedRecipientIds((prev) => Array.from(new Set([...prev, ...listIds])));
    }
  };

  // Currently selected final recipients across all sources
  const finalSelectedRecipients = useMemo(() => {
    return allAvailableRecipients.filter((r) => selectedRecipientIds.includes(r.id));
  }, [allAvailableRecipients, selectedRecipientIds]);

  // Counts
  const existingInCrmTotal = finalSelectedRecipients.filter((r) => r.isExistingInCrm).length;
  const newContactsTotal = finalSelectedRecipients.filter((r) => !r.isExistingInCrm).length;

  // Handle Send Invites
  const handleSendGroupInvites = async () => {
    if (!groupLink || !groupLink.includes("chat.whatsapp.com")) {
      toast.error("Please enter a valid WhatsApp group link (must contain chat.whatsapp.com)");
      return;
    }
    if (finalSelectedRecipients.length === 0) {
      toast.error("Please select at least 1 recipient to invite.");
      return;
    }

    setIsSending(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/whatsapp/send-group-invite`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          "x-branch-id": effectiveBranchId || "",
        },
        body: JSON.stringify({
          groupName: groupName.trim() || "Official WhatsApp Group",
          groupLink: groupLink.trim(),
          message: customMessage.trim(),
          recipients: finalSelectedRecipients.map((r) => ({
            name: r.name,
            phone: r.phone,
            course: r.course,
            isExistingInCrm: r.isExistingInCrm,
            leadId: r.leadId,
          })),
          autoSaveNewLeads,
        }),
      });

      const json = await res.json();
      if (res.ok && json.success) {
        toast.success(
          `Sent group invite to ${json.sentCount || finalSelectedRecipients.length} contact(s)! ${
            json.autoSavedCount ? `(${json.autoSavedCount} new leads saved to CRM)` : ""
          }`
        );
        onInvitesSent?.();
        onClose();
      } else {
        toast.error(json.message || "Failed to send WhatsApp group invites");
      }
    } catch (err: any) {
      toast.error("Error sending WhatsApp invites: " + (err.message || "Network error"));
    } finally {
      setIsSending(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col my-auto max-h-[92vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/80 shrink-0">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-[#00a884] text-white flex items-center justify-center shadow-sm">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                Invite to WhatsApp Group
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                  {finalSelectedRecipients.length} Selected
                </span>
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                Send official WhatsApp group invitations to existing CRM leads and uploaded Excel contacts.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* 1. Group Information Details */}
          <div className="bg-slate-50/80 p-4 rounded-xl border border-slate-200/80 space-y-3">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Link className="h-4 w-4 text-[#00a884]" /> 1. WhatsApp Group Details
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Group Name / Batch <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder="e.g. Full Stack Web Development - 2024 Batch"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-medium"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  WhatsApp Group Invite Link <span className="text-rose-500">*</span>
                </label>
                <input
                  type="url"
                  value={groupLink}
                  onChange={(e) => setGroupLink(e.target.value)}
                  placeholder="https://chat.whatsapp.com/AbCdEfGhIjK123456"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Custom Invitation Message (Optional)
              </label>
              <textarea
                value={customMessage}
                onChange={(e) => setCustomMessage(e.target.value)}
                rows={2}
                placeholder="Add instructions, class schedules, or batch welcome notes..."
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-medium"
              />
            </div>
          </div>

          {/* 2. Target Audience & Excel Upload */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <Users className="h-4 w-4 text-[#00a884]" /> 2. Target Audience (CRM Leads & External Excel Contacts)
              </h3>

              {/* Source Switcher */}
              <div className="inline-flex p-1 bg-slate-100 rounded-xl border border-slate-200">
                <button
                  type="button"
                  onClick={() => setActiveTab("CRM_SELECTED")}
                  className={cn(
                    "px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer",
                    activeTab === "CRM_SELECTED"
                      ? "bg-white text-emerald-800 shadow-2xs font-bold"
                      : "text-slate-600 hover:text-slate-900"
                  )}
                >
                  <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                  Selected CRM Leads ({crmRecipients.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("EXCEL_UPLOAD")}
                  className={cn(
                    "px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer",
                    activeTab === "EXCEL_UPLOAD"
                      ? "bg-white text-emerald-800 shadow-2xs font-bold"
                      : "text-slate-600 hover:text-slate-900"
                  )}
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                  Upload Excel Sheet ({excelRecipients.length})
                </button>
              </div>
            </div>

            {/* TAB 1: Selected CRM Leads Table */}
            {activeTab === "CRM_SELECTED" && (
              <div className="space-y-3">
                {crmRecipients.length === 0 ? (
                  <div className="p-8 text-center bg-slate-50 border border-dashed border-slate-300 rounded-xl">
                    <p className="text-xs text-slate-500 font-medium mb-2">
                      No leads selected from the CRM table yet.
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab("EXCEL_UPLOAD")}
                      className="px-3 py-1.5 text-xs font-bold bg-[#00a884] text-white rounded-lg hover:bg-[#008f6f]"
                    >
                      Upload Contacts from Excel &rarr;
                    </button>
                  </div>
                ) : (
                  <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-2xs">
                    <div className="p-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={crmRecipients.every((r) => selectedRecipientIds.includes(r.id))}
                          onChange={() => toggleSelectAllTab(crmRecipients)}
                          className="h-4 w-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                        />
                        <span className="font-bold text-slate-700">Select All CRM Leads</span>
                      </div>
                      <span className="text-[11px] font-semibold text-slate-500">
                        {crmRecipients.filter((r) => selectedRecipientIds.includes(r.id)).length} of{" "}
                        {crmRecipients.length} selected
                      </span>
                    </div>

                    <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 text-xs">
                      {crmRecipients.map((lead) => {
                        const isChecked = selectedRecipientIds.includes(lead.id);
                        return (
                          <div
                            key={lead.id}
                            onClick={() => toggleSelectRecipient(lead.id)}
                            className={cn(
                              "p-2.5 flex items-center justify-between hover:bg-slate-50 cursor-pointer transition",
                              isChecked && "bg-emerald-50/40"
                            )}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => toggleSelectRecipient(lead.id)}
                                onClick={(e) => e.stopPropagation()}
                                className="h-4 w-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                              />
                              <div className="min-w-0">
                                <div className="font-bold text-slate-900 truncate flex items-center gap-2">
                                  <span>{lead.name}</span>
                                  {lead.leadNumber && (
                                    <span className="text-[10px] font-mono px-1.5 py-0.2 bg-slate-100 text-slate-600 rounded">
                                      {lead.leadNumber}
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-slate-500 font-mono">
                                  {lead.phone} • {lead.course}
                                </div>
                              </div>
                            </div>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                              {lead.status || "CRM Lead"}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: Upload Excel File with Automatic Lead Check */}
            {activeTab === "EXCEL_UPLOAD" && (
              <div className="space-y-4">
                {!uploadedFileName ? (
                  <div className="border-2 border-dashed border-emerald-300 hover:border-emerald-500 bg-emerald-50/40 rounded-xl p-6 text-center transition">
                    <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-2 shadow-2xs">
                      <FileUp className="w-5 h-5" />
                    </div>
                    <div className="text-xs font-bold text-slate-800 mb-0.5">
                      Upload Excel / CSV Contacts Sheet
                    </div>
                    <p className="text-[11px] text-slate-500 max-w-md mx-auto mb-3">
                      Upload phone numbers of students. The system will automatically check if each lead already exists in your CRM database.
                    </p>
                    <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#00a884] hover:bg-[#008f6f] cursor-pointer shadow-sm transition">
                      <UploadCloud className="w-4 h-4" />
                      Choose Excel/CSV File
                      <input
                        type="file"
                        accept=".xlsx,.xls,.csv"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                ) : (
                  <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs space-y-3">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                          <FileSpreadsheet className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                            {uploadedFileName}
                            <span className="px-2 py-0.2 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                              {excelRecipients.length} rows detected
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <label className="text-[11px] font-medium text-emerald-700 hover:text-emerald-800 cursor-pointer flex items-center gap-1 px-2.5 py-1 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100">
                          <RotateCcw className="w-3 h-3" /> Change File
                          <input
                            type="file"
                            accept=".xlsx,.xls,.csv"
                            onChange={handleFileUpload}
                            className="hidden"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setUploadedFileName("");
                            setExcelRecipients([]);
                            setRawExcelRows([]);
                          }}
                          className="text-[11px] font-medium text-rose-600 hover:text-rose-700 flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-200 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" /> Remove
                        </button>
                      </div>
                    </div>

                    {/* Column Mapping Selector */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-slate-50 p-2.5 rounded-lg border border-slate-200/80">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                          Phone Column <span className="text-rose-500">*</span>
                        </label>
                        <select
                          value={phoneColumn}
                          onChange={(e) => handleColumnChange(e.target.value, nameColumn, courseColumn)}
                          className="w-full px-2 py-1 text-xs rounded border border-slate-300 bg-white"
                        >
                          {detectedHeaders.map((h) => (
                            <option key={h} value={h}>
                              {h}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                          Name Column
                        </label>
                        <select
                          value={nameColumn}
                          onChange={(e) => handleColumnChange(phoneColumn, e.target.value, courseColumn)}
                          className="w-full px-2 py-1 text-xs rounded border border-slate-300 bg-white"
                        >
                          <option value="">-- No Name Column --</option>
                          {detectedHeaders.map((h) => (
                            <option key={h} value={h}>
                              {h}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                          Course Column
                        </label>
                        <select
                          value={courseColumn}
                          onChange={(e) => handleColumnChange(phoneColumn, nameColumn, e.target.value)}
                          className="w-full px-2 py-1 text-xs rounded border border-slate-300 bg-white"
                        >
                          <option value="">-- No Course Column --</option>
                          {detectedHeaders.map((h) => (
                            <option key={h} value={h}>
                              {h}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Automatic CRM Lead Check Summary & Filter Pills */}
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[11px] font-bold text-slate-700">Filter Contacts:</span>
                        <button
                          type="button"
                          onClick={() => setExcelFilter("ALL")}
                          className={cn(
                            "px-2.5 py-0.5 rounded-full text-[11px] font-bold transition cursor-pointer",
                            excelFilter === "ALL"
                              ? "bg-slate-900 text-white"
                              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                          )}
                        >
                          All ({excelRecipients.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setExcelFilter("EXISTING")}
                          className={cn(
                            "px-2.5 py-0.5 rounded-full text-[11px] font-bold transition cursor-pointer flex items-center gap-1",
                            excelFilter === "EXISTING"
                              ? "bg-emerald-600 text-white"
                              : "bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100"
                          )}
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          Exists in CRM ({excelRecipients.filter((r) => r.isExistingInCrm).length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setExcelFilter("NEW")}
                          className={cn(
                            "px-2.5 py-0.5 rounded-full text-[11px] font-bold transition cursor-pointer flex items-center gap-1",
                            excelFilter === "NEW"
                              ? "bg-blue-600 text-white"
                              : "bg-blue-50 text-blue-800 border border-blue-200 hover:bg-blue-100"
                          )}
                        >
                          <Sparkles className="w-3 h-3" />
                          New Contacts ({excelRecipients.filter((r) => !r.isExistingInCrm).length})
                        </button>
                      </div>

                      {/* Auto-save as CRM leads switch */}
                      <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={autoSaveNewLeads}
                          onChange={(e) => setAutoSaveNewLeads(e.target.checked)}
                          className="h-4 w-4 rounded text-emerald-600 focus:ring-emerald-500"
                        />
                        <span>Auto-Save New Contacts to CRM</span>
                      </label>
                    </div>

                    {/* Excel Contacts Table */}
                    <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-2xs">
                      <div className="p-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={
                              filteredExcelRecipients.length > 0 &&
                              filteredExcelRecipients.every((r) => selectedRecipientIds.includes(r.id))
                            }
                            onChange={() => toggleSelectAllTab(filteredExcelRecipients)}
                            className="h-4 w-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                          />
                          <span className="font-bold text-slate-700">Select All Filtered</span>
                        </div>
                        <span className="text-[11px] font-semibold text-slate-500">
                          {
                            filteredExcelRecipients.filter((r) => selectedRecipientIds.includes(r.id))
                              .length
                          }{" "}
                          of {filteredExcelRecipients.length} selected
                        </span>
                      </div>

                      <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 text-xs">
                        {filteredExcelRecipients.map((c) => {
                          const isChecked = selectedRecipientIds.includes(c.id);
                          return (
                            <div
                              key={c.id}
                              onClick={() => toggleSelectRecipient(c.id)}
                              className={cn(
                                "p-2.5 flex items-center justify-between hover:bg-slate-50 cursor-pointer transition",
                                isChecked && "bg-emerald-50/40"
                              )}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => toggleSelectRecipient(c.id)}
                                  onClick={(e) => e.stopPropagation()}
                                  className="h-4 w-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                                />
                                <div className="min-w-0">
                                  <div className="font-bold text-slate-900 truncate flex items-center gap-2">
                                    <span>{c.name}</span>
                                    {c.leadNumber && (
                                      <span className="text-[10px] font-mono px-1.5 py-0.2 bg-slate-100 text-slate-600 rounded">
                                        {c.leadNumber}
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[11px] text-slate-500 font-mono">
                                    {c.phone} • {c.course}
                                  </div>
                                </div>
                              </div>

                              <div>
                                {c.isExistingInCrm ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                    CRM Lead ({c.status || "Active"})
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
                                    <Sparkles className="w-3 h-3 text-blue-600" />
                                    New Contact (Not in CRM)
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 3. Live Invitation Message Preview */}
          <div className="p-3.5 bg-emerald-50/50 rounded-xl border border-emerald-200/80 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-emerald-900 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-emerald-700" /> WhatsApp Message Preview
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-300">
                Official WABA Delivery
              </span>
            </div>

            <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs text-xs space-y-2 text-slate-800">
              <p className="font-semibold text-slate-900">
                Hello {"{Student Name}"}! 👋
              </p>
              <p>
                You are invited to join our official{" "}
                <span className="font-bold text-[#00a884]">{groupName || "WhatsApp Group"}</span>.
              </p>
              <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 font-mono text-[11px] text-[#008069] break-all flex items-center gap-2">
                <Link className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>{groupLink || "https://chat.whatsapp.com/..."}</span>
              </div>
              {customMessage && (
                <p className="text-slate-600 text-[11px] italic whitespace-pre-wrap">{customMessage}</p>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-600 font-medium">
            Ready to invite: <span className="font-bold text-slate-900">{finalSelectedRecipients.length}</span>{" "}
            contacts (<span className="text-emerald-700 font-bold">{existingInCrmTotal}</span> existing CRM leads,{" "}
            <span className="text-blue-700 font-bold">{newContactsTotal}</span> new contacts)
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              disabled={isSending}
              className="flex-1 sm:flex-none px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSendGroupInvites}
              disabled={isSending || finalSelectedRecipients.length === 0}
              className="flex-1 sm:flex-none px-5 py-2 rounded-xl bg-[#00a884] hover:bg-[#008f6f] disabled:opacity-50 text-xs font-bold text-white shadow-sm transition flex items-center justify-center gap-2 cursor-pointer"
            >
              {isSending ? (
                <>
                  <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Sending Invites...</span>
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  <span>Send WhatsApp Invites ({finalSelectedRecipients.length})</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
