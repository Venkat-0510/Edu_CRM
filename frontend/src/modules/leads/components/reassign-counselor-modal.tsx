"use client";

import React, { useState, useEffect } from "react";
import { X, UserCheck, UserPlus, CheckCircle2, MessageSquare, User } from "lucide-react";
import { LeadRecord } from "@/mock/lead-mock";
import { useSystemUsers } from "@/lib/use-system-users";
import { toast } from "sonner";
import { trackSystemActivity } from "@/lib/activity-tracker";

interface ReassignCounselorModalProps {
  lead: LeadRecord | null;
  isOpen: boolean;
  onClose: () => void;
  onReassign: (leadId: string, newCounselor: string, notes: string, targetRole?: "TELECALLER" | "COUNSELOR") => void;
  targetRole?: "TELECALLER" | "COUNSELOR" | "ALL";
}

export function ReassignCounselorModal({ lead, isOpen, onClose, onReassign, targetRole = "ALL" }: ReassignCounselorModalProps) {
  const { systemUsers, assignableUsers } = useSystemUsers();
  const [selectedCounselors, setSelectedCounselors] = useState<string[]>([]);
  const [assignmentNotes, setAssignmentNotes] = useState<string>("");
  const [roleFilter, setRoleFilter] = useState<"ALL" | "TELECALLER" | "COUNSELOR">("ALL");

  const isTelecallerAssigned = Boolean(
    lead && (
      (lead.telecaller && lead.telecaller.trim() !== "" && lead.telecaller.trim() !== "Unassigned") ||
      (lead.assignedTelecaller && lead.assignedTelecaller.trim() !== "" && lead.assignedTelecaller.trim() !== "Unassigned")
    )
  );

  const isCounselorAssigned = Boolean(
    lead && (
      lead.counselor && lead.counselor.trim() !== "" && lead.counselor.trim() !== "Unassigned"
    )
  );

  const isAssigningTelecaller =
    targetRole === "TELECALLER" ||
    (targetRole !== "COUNSELOR" && roleFilter === "TELECALLER");

  const branchStaffList = React.useMemo(() => {
    const sourceList = systemUsers && systemUsers.length > 0 ? systemUsers : assignableUsers;
    const leadBranch = (lead?.branch || "").toLowerCase().trim();
    if (!leadBranch || leadBranch === "all" || leadBranch === "all branches") {
      return sourceList;
    }
    const filtered = sourceList.filter((u) => {
      const uBranch = (u.branchName || u.branchId || u.branch || "").toLowerCase().trim();
      if (!uBranch || uBranch === "-") return true;
      return (
        uBranch === leadBranch ||
        uBranch.includes(leadBranch) ||
        leadBranch.includes(uBranch) ||
        (leadBranch.includes("v-tech") && (uBranch.includes("v-tech") || uBranch.includes("vtech") || uBranch.includes("7f2587"))) ||
        (leadBranch.includes("vsfgc") && (uBranch.includes("vsfgc") || uBranch.includes("d4c551"))) ||
        (leadBranch.includes("vvfgc") && (uBranch.includes("vvfgc") || uBranch.includes("7f9764")))
      );
    });
    return filtered.length > 0 ? filtered : sourceList;
  }, [lead, systemUsers, assignableUsers]);

  const checkIsTelecaller = (u: any) => {
    const role = `${u.role || ""} ${(u as any).designation || ""} ${(u as any).roleTemplate || ""} ${(u as any).permissionTemplate?.name || ""}`.toLowerCase().trim();
    if (role.includes("admin") || role.includes("manager")) return false;
    return role.includes("telecaller") || role.includes("tele-caller") || role.includes("caller");
  };

  const checkIsCounselor = (u: any) => {
    const role = `${u.role || ""} ${(u as any).designation || ""} ${(u as any).roleTemplate || ""} ${(u as any).permissionTemplate?.name || ""}`.toLowerCase().trim();
    if (role.includes("admin") || role.includes("manager")) return false;
    return role.includes("counselor") || role.includes("councellor") || role.includes("counsel");
  };

  const assignableStaffPool = React.useMemo(() => {
    return branchStaffList.filter((u) => checkIsTelecaller(u) || checkIsCounselor(u));
  }, [branchStaffList]);

  const filteredBranchStaff = React.useMemo(() => {
    return assignableStaffPool.filter((u) => {
      const isTele = checkIsTelecaller(u);
      const isCoun = checkIsCounselor(u);

      if (roleFilter === "TELECALLER" && !isTele) return false;
      if (roleFilter === "COUNSELOR" && !isCoun) return false;
      return true;
    });
  }, [assignableStaffPool, roleFilter]);

  useEffect(() => {
    if (lead && isOpen) {
      setSelectedCounselors([]);
      setAssignmentNotes("");
      if (targetRole === "TELECALLER") {
        setRoleFilter("TELECALLER");
      } else if (targetRole === "COUNSELOR") {
        setRoleFilter("COUNSELOR");
      } else {
        const hasTele = Boolean(
          (lead.telecaller && lead.telecaller.trim() !== "" && lead.telecaller.trim() !== "Unassigned") ||
          (lead.assignedTelecaller && lead.assignedTelecaller.trim() !== "" && lead.assignedTelecaller.trim() !== "Unassigned")
        );
        setRoleFilter(hasTele ? "COUNSELOR" : "TELECALLER");
      }
    }
  }, [lead, isOpen, targetRole]);

  if (!isOpen || !lead) return null;

  const handleToggleSelect = (name: string) => {
    setSelectedCounselors((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lead || selectedCounselors.length === 0) return;

    const assignedTargetStr = selectedCounselors.join(", ");
    const selectedStaffUsers = branchStaffList.filter(
      (u) => selectedCounselors.includes(u.name) || selectedCounselors.includes(u.id)
    );
    const assignedUserIds = selectedStaffUsers.map((u) => u.id).filter(Boolean);

    // Determine target assignment role
    const isAssigningTele =
      targetRole === "TELECALLER" ||
      (targetRole !== "COUNSELOR" && (roleFilter === "TELECALLER" || (selectedStaffUsers.some(checkIsTelecaller) && !selectedStaffUsers.some(checkIsCounselor))));

    const resolvedRole: "TELECALLER" | "COUNSELOR" = isAssigningTele ? "TELECALLER" : "COUNSELOR";
    const assignedToRole = isAssigningTele ? "Telecaller" : "Counselor";

    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/leads/assign`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          leadId: lead.id,
          leadIds: [lead.id],
          assignedTo: assignedTargetStr,
          assignedUserIds,
          assignedToRole,
          telecaller: isAssigningTele ? assignedTargetStr : (lead.telecaller || undefined),
          counselor: !isAssigningTele ? assignedTargetStr : (lead.counselor && lead.counselor !== assignedTargetStr ? lead.counselor : "Unassigned"),
          leads: [{
            ...lead,
            assignedTo: assignedTargetStr,
            ...(isAssigningTele
              ? {
                  telecaller: assignedTargetStr,
                  assignedTelecaller: assignedTargetStr,
                  counselor: lead.counselor && lead.counselor !== assignedTargetStr ? lead.counselor : "Unassigned"
                }
              : {
                  counselor: assignedTargetStr,
                  telecaller: lead.telecaller || "Unassigned",
                  assignedTelecaller: lead.assignedTelecaller || lead.telecaller || "Unassigned"
                }
            ),
          }],
          remarks: assignmentNotes || `${isAssigningTele ? (isTelecallerAssigned ? "Reassigned telecaller" : "Assigned telecaller") : (isCounselorAssigned ? "Reassigned counselor" : "Assigned counselor")} for lead ${lead.leadId} to ${assignedTargetStr}`,
        }),
      }).catch(() => null);
    } catch (err) {
      console.warn("Backend lead assign sync:", err);
    }

    if (typeof window !== "undefined") {
      try {
        if (isAssigningTele) {
          const telecallerMap = JSON.parse(localStorage.getItem("crm_telecaller_leads_map") || "{}");
          telecallerMap[lead.id] = assignedTargetStr;
          if (lead.leadId) telecallerMap[lead.leadId] = assignedTargetStr;
          localStorage.setItem("crm_telecaller_leads_map", JSON.stringify(telecallerMap));

          // Clean up any accidental counselor map for this telecaller
          const storedCounMap = JSON.parse(localStorage.getItem("crm_reassigned_leads_map") || "{}");
          if (storedCounMap[lead.id] === assignedTargetStr) delete storedCounMap[lead.id];
          if (lead.leadId && storedCounMap[lead.leadId] === assignedTargetStr) delete storedCounMap[lead.leadId];
          localStorage.setItem("crm_reassigned_leads_map", JSON.stringify(storedCounMap));
        } else {
          const storedCounMap = JSON.parse(localStorage.getItem("crm_reassigned_leads_map") || "{}");
          storedCounMap[lead.id] = assignedTargetStr;
          if (lead.leadId) storedCounMap[lead.leadId] = assignedTargetStr;
          localStorage.setItem("crm_reassigned_leads_map", JSON.stringify(storedCounMap));
        }

        const storedLeads = JSON.parse(localStorage.getItem("system_leads_list") || "[]");
        const updatedLeads = storedLeads.map((l: any) =>
          l.id === lead.id || l.leadId === lead.leadId
            ? {
                ...l,
                assignedTo: assignedTargetStr,
                ...(isAssigningTele
                  ? {
                      telecaller: assignedTargetStr,
                      assignedTelecaller: assignedTargetStr,
                      counselor: l.counselor && l.counselor !== assignedTargetStr ? l.counselor : "Unassigned"
                    }
                  : {
                      counselor: assignedTargetStr,
                      telecaller: l.telecaller || "Unassigned",
                      assignedTelecaller: l.assignedTelecaller || l.telecaller || "Unassigned"
                    }
                ),
              }
            : l
        );
        localStorage.setItem("system_leads_list", JSON.stringify(updatedLeads));

        window.dispatchEvent(new Event("leads_updated"));
      } catch (err) {
        console.error("Local lead reassignment storage warning:", err);
      }
    }

    onReassign(lead.id, assignedTargetStr, assignmentNotes, resolvedRole);

    trackSystemActivity({
      action: "ASSIGN",
      entity: "Lead",
      description: isAssigningTele
        ? `Assigned telecaller ${assignedTargetStr} to lead ${lead.studentName} (${lead.leadId})`
        : `Assigned counselor ${assignedTargetStr} to lead ${lead.studentName} (${lead.leadId})`,
      details: assignmentNotes ? `Notes: ${assignmentNotes}` : undefined,
      branchName: lead.branch || "V-TECH SOLUTIONS",
    });

    toast.success(
      isAssigningTele
        ? `Lead ${lead.leadId} telecaller assigned to ${assignedTargetStr}`
        : `Lead ${lead.leadId} counselor assigned to ${assignedTargetStr}`
    );
    onClose();
  };

  const isReassign = isAssigningTelecaller ? isTelecallerAssigned : isCounselorAssigned;
  const modalTitle = isAssigningTelecaller
    ? isTelecallerAssigned
      ? "Reassign Telecaller"
      : "Assign Telecaller"
    : targetRole === "COUNSELOR"
    ? isCounselorAssigned
      ? "Reassign Counselor"
      : "Assign Counselor"
    : isTelecallerAssigned
    ? "Reassign Telecaller / Counselor"
    : "Assign Telecaller / Counselor";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-100 w-full max-w-md overflow-hidden transform transition-all animate-in fade-in zoom-in-95 duration-200">

        {/* HEADER */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white">
          <div className="flex items-center gap-2.5">
            <div className={`h-9 w-9 rounded-xl flex items-center justify-center border ${
              isAssigningTelecaller
                ? "bg-blue-500/20 text-blue-400 border-blue-500/30"
                : "bg-purple-500/20 text-purple-400 border-purple-500/30"
            }`}>
              {isReassign ? <UserCheck className="h-5 w-5" /> : <UserPlus className="h-5 w-5" />}
            </div>
            <div>
              <h3 className="text-base font-bold tracking-tight">
                {modalTitle}
              </h3>
              <p className="text-xs text-slate-400 font-normal">
                {lead.studentName} ({lead.leadId})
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

        {/* FORM */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                {targetRole === "TELECALLER"
                  ? "Select Telecaller(s)"
                  : targetRole === "COUNSELOR"
                  ? "Select Counselor(s)"
                  : "Select Staff Member(s)"} <span className="text-rose-500">*</span>
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedCounselors(filteredBranchStaff.map(c => c.name))}
                  className="text-[11px] font-bold text-purple-600 hover:text-purple-800 cursor-pointer"
                >
                  Select All
                </button>
                <span className="text-slate-300">|</span>
                <button
                  type="button"
                  onClick={() => setSelectedCounselors([])}
                  className="text-[11px] font-bold text-slate-500 hover:text-slate-700 cursor-pointer"
                >
                  Clear
                </button>
              </div>
            </div>

            {/* Role Filter Tabs */}
            <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl text-xs mb-2">
              <button
                type="button"
                onClick={() => setRoleFilter("ALL")}
                className={`flex-1 py-1 px-2.5 rounded-lg font-bold text-center transition-all cursor-pointer ${
                  roleFilter === "ALL" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500 hover:text-slate-800"
                }`}
              >
                All Staff ({assignableStaffPool.length})
              </button>
              <button
                type="button"
                onClick={() => setRoleFilter("TELECALLER")}
                className={`flex-1 py-1 px-2.5 rounded-lg font-bold text-center transition-all cursor-pointer ${
                  roleFilter === "TELECALLER" ? "bg-white text-blue-700 shadow-2xs" : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Telecallers ({assignableStaffPool.filter(checkIsTelecaller).length})
              </button>
              <button
                type="button"
                onClick={() => setRoleFilter("COUNSELOR")}
                className={`flex-1 py-1 px-2.5 rounded-lg font-bold text-center transition-all cursor-pointer ${
                  roleFilter === "COUNSELOR" ? "bg-white text-purple-700 shadow-2xs" : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Counselors ({assignableStaffPool.filter(checkIsCounselor).length})
              </button>
            </div>

            <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100 bg-white">
              {filteredBranchStaff.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-400 font-medium">
                  No {roleFilter === "TELECALLER" ? "telecallers" : roleFilter === "COUNSELOR" ? "counselors" : "staff"} available for this filter
                </div>
              ) : (
                filteredBranchStaff.map((counselor) => {
                  const isSelected = selectedCounselors.includes(counselor.name);
                  const isCounselorRole = checkIsCounselor(counselor);
                  const badgeText = isCounselorRole ? "Counselor" : "Telecaller";
                  return (
                    <label
                      key={counselor.id}
                      className={`p-2.5 flex items-center justify-between transition-all cursor-pointer ${
                        isSelected ? "bg-purple-50/60" : "hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelect(counselor.name)}
                          className="h-4 w-4 rounded border-slate-300 text-purple-600 focus:ring-purple-500 cursor-pointer"
                        />
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-slate-400" />
                          <span className="text-xs font-semibold text-slate-800">
                            {counselor.name}{" "}
                            <span
                              className={`text-[10px] font-bold px-1.5 py-0.5 rounded ml-1 ${
                                isCounselorRole
                                  ? "bg-purple-50 text-purple-700 border border-purple-200"
                                  : "bg-blue-50 text-blue-700 border border-blue-200"
                              }`}
                            >
                              {badgeText}
                            </span>
                          </span>
                        </div>
                      </div>
                      {isSelected && (
                        <span className="text-[10px] font-extrabold text-purple-700 bg-purple-100 px-2 py-0.5 rounded-md">
                          Selected
                        </span>
                      )}
                    </label>
                  );
                })
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
              <MessageSquare className="h-3.5 w-3.5 text-slate-400" />
              {isReassign ? "Reassignment Instructions / Remarks" : "Assignment Instructions / Remarks"}
            </label>
            <textarea
              rows={3}
              placeholder={isAssigningTelecaller ? "e.g. Assigning lead to telecaller for outreach..." : "e.g. Assigning lead to counselor for guidance..."}
              value={assignmentNotes}
              onChange={(e) => setAssignmentNotes(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white p-3 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 shadow-2xs"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`px-5 py-2 text-xs font-bold text-white rounded-xl shadow-xs transition cursor-pointer ${
                isAssigningTelecaller
                  ? "bg-indigo-600 hover:bg-indigo-700"
                  : "bg-purple-600 hover:bg-purple-700"
              }`}
            >
              {isReassign ? "Confirm Reassignment" : "Confirm Assignment"}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}
