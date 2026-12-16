"use client";

import React, { useState, useEffect, useCallback } from "react";
import { X, CheckCircle2, Sparkles, Calendar, AlertTriangle, ChevronLeft, RefreshCw } from "lucide-react";
import { FollowupRecord, FollowupOutcome } from "@/mock/followup-mock";
import {
  BranchCounselorOption,
  completeFollowupApi,
  fetchBranchCounselorsApi,
} from "@/lib/crm-workflow-api";
import { useCRMStore } from "@/store/use-crm-store";
import { getCourseFeeFromMasters } from "@/lib/academic-masters-utils";
import { toast } from "sonner";

interface CompleteFollowupModalProps {
  followup: FollowupRecord;
  onClose: () => void;
  onSuccess: (updatedFollowup: FollowupRecord) => void;
  onBack?: () => void;
}

export function CompleteFollowupModal({
  followup,
  onClose,
  onSuccess,
  onBack,
}: CompleteFollowupModalProps) {
  const user = useCRMStore((state) => state.user);
  const activePanel = useCRMStore((state) => state.activePanel);
  const pathname = typeof window !== "undefined" ? window.location.pathname : "";
  const isSuperAdmin =
    activePanel === "SUPER_ADMIN" ||
    Boolean((user?.designation || user?.roleTemplate || user?.role || "").toLowerCase().includes("super admin"));
  const isCounselor =
    activePanel === "COUNSELOR" ||
    pathname.includes("/counsilor") ||
    pathname.includes("/counselor") ||
    Boolean((user?.designation || user?.roleTemplate || user?.role || "").toLowerCase().includes("counsel"));

  const [outcome, setOutcome] = useState<FollowupOutcome>("Interested");
  const [notes, setNotes] = useState("");
  const [nextAction, setNextAction] = useState<"next_followup" | "counseling" | "convert" | "close">(
    isCounselor ? "convert" : "next_followup"
  );

  // Dynamic next follow-up / counseling fields
  const [nextDate, setNextDate] = useState(() => new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [nextTime, setNextTime] = useState("10:30 AM");
  const [counselingMode, setCounselingMode] = useState("In-Person / Campus Visit");

  const [branchCounselors, setBranchCounselors] = useState<BranchCounselorOption[]>([]);
  const [loadingCounselors, setLoadingCounselors] = useState<boolean>(true);
  const [counselorLoadError, setCounselorLoadError] = useState<string | null>(null);
  const [selectedCounselorId, setSelectedCounselorId] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const loadAuthorizedCounselors = useCallback(async () => {
    setLoadingCounselors(true);
    setCounselorLoadError(null);
    try {
      const targetBranchFilter = isSuperAdmin ? (followup as any).branchId || followup.branch : undefined;
      const items = await fetchBranchCounselorsApi(targetBranchFilter);
      setBranchCounselors(items);

      if (items.length === 0) {
        setSelectedCounselorId("");
        setCounselorLoadError("No active counselors found for this branch.");
        return;
      }

      setSelectedCounselorId((prev) => {
        if (prev && items.some((c) => c.id === prev)) return prev;
        if (isCounselor && user?.id) {
          const selfMatch = items.find((c) => c.id === user.id);
          if (selfMatch) return selfMatch.id;
        }
        if (followup.counselor && followup.counselor !== "Unassigned") {
          const targetName = followup.counselor.toLowerCase().trim();
          const nameMatch = items.find((c) => c.name.toLowerCase().trim() === targetName);
          if (nameMatch) return nameMatch.id;
        }
        return items[0].id;
      });
    } catch {
      setBranchCounselors([]);
      setSelectedCounselorId("");
      setCounselorLoadError("Failed to load branch counselors.");
    } finally {
      setLoadingCounselors(false);
    }
  }, [isSuperAdmin, followup, isCounselor, user?.id]);

  useEffect(() => {
    void loadAuthorizedCounselors();
  }, [loadAuthorizedCounselors]);

  // Business Rules suggestion trigger
  useEffect(() => {
    if (outcome === "Interested") {
      setNextAction(isCounselor ? "convert" : "counseling");
    } else if (outcome === "Admission Confirmed") {
      setNextAction("convert");
    } else if (outcome === "Not Interested" || outcome === "Wrong Number") {
      setNextAction("close");
    } else {
      setNextAction("next_followup");
    }
  }, [outcome, isCounselor]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notes.trim()) {
      toast.error("Please enter follow-up notes");
      return;
    }

    let matchedCounselor: BranchCounselorOption | undefined;
    if (nextAction === "counseling") {
      matchedCounselor = branchCounselors.find((c) => c.id === selectedCounselorId);
      if (!matchedCounselor) {
        toast.error("Please select an authorized branch counselor before scheduling counseling");
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const apiResult = await completeFollowupApi(followup.id, {
        outcome,
        notes,
        nextAction,
        nextDate,
        nextTime,
        counselingMode,
        counselorId: matchedCounselor?.id,
        counselor: matchedCounselor?.name,
      });

      if (!apiResult || !apiResult.completedFollowup) {
        toast.error("Failed to persist follow-up completion on server");
        return;
      }

      onSuccess(apiResult.completedFollowup);

      if (nextAction === "counseling") {
        if (typeof window !== "undefined") {
          window.dispatchEvent(new Event("counseling_updated"));
          window.dispatchEvent(new Event("leads_updated"));
          window.dispatchEvent(new Event("followups_updated"));
        }
        toast.success(
          `Follow-up marked complete! Counseling session assigned to ${matchedCounselor?.name || "Counselor"}.`,
        );
    } else if (nextAction === "convert") {
      if (typeof window !== "undefined") {
        try {
          const existingAdmissions = JSON.parse(localStorage.getItem("system_admissions_list") || "[]");
          const masterCourseFee = getCourseFeeFromMasters(followup.course);
          const courseFeeVal = masterCourseFee || 0;
          const discountVal = 0;
          const scholarshipVal = 0;
          const totalFeeVal = Math.max(0, courseFeeVal - discountVal - scholarshipVal);
          const paidAmountVal = 0;
          const pendingAmountVal = totalFeeVal;
          const remainingInstallmentVal = totalFeeVal > 0 ? Math.ceil(totalFeeVal / 2) : 0;

          const leadIdVal = followup.leadId || followup.id;

          const newAdmission = {
            id: `adm-${Date.now()}`,
            admissionNo: `ADM-2026-${Math.floor(1000 + Math.random() * 9000)}`,
            leadId: leadIdVal,
            studentName: followup.studentName,
            fatherName: "-",
            motherName: "-",
            photoUrl: followup.photoUrl || "",
            mobile: followup.mobile,
            whatsapp: followup.whatsapp || followup.mobile,
            email: followup.email || "-",
            gender: "-",
            dob: "-",
            address: "-",
            city: "-",
            state: "-",
            pincode: "-",
            qualification: "-",
            board: "-",
            passingYear: "-",
            percentage: "-",
            course: followup.course || "-",
            specialization: "-",
            batch: "-",
            academicYear: "-",
            medium: "-",
            duration: "-",
            joiningDate: new Date().toISOString().split("T")[0],
            classTiming: "-",
            branch: followup.branch || "V-TECH SOLUTIONS",
            admissionDate: new Date().toISOString().split("T")[0],
            admissionType: "Regular",
            leadSource: followup.leadSource || "Counselor Follow-up Conversion",
            status: "New",
            assignedExecutive: "Admin Staff",
            assignedCounselor: followup.assignedUser,
            priority: "Medium",
            remarks: notes || "Converted to admission via counselor follow-up",
            feeDetails: {
              totalCourseFee: courseFeeVal,
              registrationFee: 0,
              admissionFee: 0,
              tuitionFee: courseFeeVal,
              examFee: 0,
              otherCharges: 0,
              applicableDiscounts: discountVal,
              scholarshipAmount: scholarshipVal,
              finalPayableFee: totalFeeVal,
              feeType: courseFeeVal > 0 ? "Standard" : "-",
              feeStructure: "-"
            },
            paymentSchedule: {
              plan: courseFeeVal > 0 ? "Standard" : "-",
              scheduleDetails: []
            },
            activityLogs: [
              {
                id: `log-${Date.now()}`,
                user: followup.assignedUser || "Counselor",
                action: "Converted to Admission from Counselor Follow-up",
                date: new Date().toLocaleDateString("en-GB"),
                time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                ipAddress: "192.168.1.60"
              }
            ]
          };

          localStorage.setItem("system_admissions_list", JSON.stringify([newAdmission, ...existingAdmissions]));

          // Update lead status
          const existingLeads = JSON.parse(localStorage.getItem("system_leads_list") || "[]");
          const updatedLeads = existingLeads.map((l: any) => {
            if (l.id === leadIdVal || l.leadId === leadIdVal) {
              return { ...l, status: "Converted", admissionNo: newAdmission.admissionNo };
            }
            return l;
          });
          localStorage.setItem("system_leads_list", JSON.stringify(updatedLeads));

          window.dispatchEvent(new Event("admissions_updated"));
          window.dispatchEvent(new Event("leads_updated"));
          window.dispatchEvent(new Event("storage"));
        } catch (e) {
          console.error("Error creating admission from followup:", e);
        }
      }
      toast.success("Follow-up completed! Lead converted to Student Admission.");
    } else if (nextAction === "close") {
      toast.info("Follow-up completed. Lead marked as closed.");
    } else {
      toast.success(`Follow-up completed! Next follow-up set for ${nextDate} at ${nextTime}.`);
    }

    onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-100">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-800">Complete Follow-up</h3>
              <p className="text-xs text-slate-500 font-medium">{followup.studentName} ({followup.followupId})</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Outcome Selection */}
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Select Interaction Outcome *</label>
            <select
              value={outcome}
              onChange={(e) => setOutcome(e.target.value as FollowupOutcome)}
              className="w-full rounded-xl border border-slate-300 bg-white text-slate-900 p-2.5 text-xs font-bold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none shadow-2xs cursor-pointer"
            >
              <option value="Interested" className="bg-white text-slate-900">Interested (Highly receptive)</option>
              <option value="Admission Confirmed" className="bg-white text-slate-900">Admission Confirmed (Ready to enroll)</option>
              <option value="Callback Later" className="bg-white text-slate-900">Callback Later (Busy / requested callback)</option>
              <option value="No Answer" className="bg-white text-slate-900">No Answer / Line Busy</option>
              <option value="Not Interested" className="bg-white text-slate-900">Not Interested</option>
              <option value="Wrong Number" className="bg-white text-slate-900">Wrong Number</option>
            </select>
          </div>

          {/* Business Rule System Suggestion Banner */}
          {outcome === "Interested" && (
            <div className="p-3 bg-blue-50 rounded-2xl border border-blue-100 text-xs flex items-center gap-2 text-blue-700 font-semibold">
              <Sparkles className="h-4 w-4 text-blue-600 shrink-0" />
              <span>System Recommendation: Schedule a Counseling Session or Convert to Admission!</span>
            </div>
          )}

          {(outcome === "Not Interested" || outcome === "Wrong Number") && (
            <div className="p-3 bg-amber-50 rounded-2xl border border-amber-100 text-xs flex items-center gap-2 text-amber-800 font-semibold">
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
              <span>System Recommendation: Mark lead as Closed or Disqualified.</span>
            </div>
          )}

          {/* Notes Area */}
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Follow-up Call Notes *</label>
            <textarea
              rows={3}
              required
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Enter details of conversation, requirements, or next steps..."
              className="w-full rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 p-2.5 text-xs font-medium focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none resize-none shadow-2xs"
            />
          </div>

          {/* Next Action Selection */}
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Recommended Next Action</label>
            <select
              value={nextAction}
              onChange={(e) => setNextAction(e.target.value as any)}
              className="w-full rounded-xl border border-slate-300 bg-white text-slate-900 p-2.5 text-xs font-semibold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none shadow-2xs cursor-pointer"
            >
              <option value="next_followup" className="bg-white text-slate-900">📅 Schedule Next Follow-up</option>
              <option value="counseling" className="bg-white text-slate-900">🎓 Schedule Counseling Session</option>
              {outcome !== "Not Interested" && outcome !== "Wrong Number" && (
                <option value="convert" className="bg-white text-slate-900">✔ Convert to Student Admission</option>
              )}
              <option value="close" className="bg-white text-slate-900">✖ Close Lead</option>
            </select>
          </div>

          {/* Counseling Scheduling Section */}
          {nextAction === "counseling" && (
            <div className="p-3.5 bg-purple-50 rounded-2xl border border-purple-200 space-y-3 animate-in fade-in duration-150">
              <h4 className="text-xs font-bold text-purple-900 flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-purple-600" />
                <span>Counseling Session Details</span>
              </h4>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 block mb-0.5 uppercase">Counseling Date</label>
                  <div className="relative">
                    <input
                      type="date"
                      value={nextDate}
                      onChange={(e) => setNextDate(e.target.value)}
                      className="w-full rounded-lg border border-purple-200 bg-white text-slate-900 p-2 pr-8 font-semibold date-input-with-icon cursor-pointer shadow-2xs"
                    />
                    <Calendar className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500 pointer-events-none" />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 block mb-0.5 uppercase">Time</label>
                  <input
                    type="text"
                    value={nextTime}
                    onChange={(e) => setNextTime(e.target.value)}
                    className="w-full rounded-lg border border-purple-200 bg-white text-slate-900 p-2 font-semibold shadow-2xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <div className="flex items-center justify-between mb-0.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Assign Counselor *</label>
                    {counselorLoadError && (
                      <button
                        type="button"
                        onClick={() => void loadAuthorizedCounselors()}
                        className="text-[10px] font-bold text-purple-700 hover:underline flex items-center gap-0.5 cursor-pointer"
                      >
                        <RefreshCw className="h-2.5 w-2.5" /> Retry
                      </button>
                    )}
                  </div>
                  <select
                    required={nextAction === "counseling"}
                    disabled={loadingCounselors || branchCounselors.length === 0}
                    value={selectedCounselorId}
                    onChange={(e) => setSelectedCounselorId(e.target.value)}
                    className="w-full rounded-lg border border-purple-200 bg-white text-slate-900 p-2 font-semibold focus:outline-none shadow-2xs cursor-pointer disabled:bg-slate-100 disabled:text-slate-400"
                  >
                    {loadingCounselors ? (
                      <option value="">Loading branch counselors...</option>
                    ) : branchCounselors.length === 0 ? (
                      <option value="">No authorized counselors available</option>
                    ) : (
                      branchCounselors.map((c) => (
                        <option key={c.id} value={c.id} className="bg-white text-slate-900">
                          {c.name} ({c.role})
                        </option>
                      ))
                    )}
                  </select>
                  {counselorLoadError && (
                    <p className="text-[10px] text-rose-600 font-semibold mt-1">{counselorLoadError}</p>
                  )}
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 block mb-0.5 uppercase">Session Mode</label>
                  <select
                    value={counselingMode}
                    onChange={(e) => setCounselingMode(e.target.value)}
                    className="w-full rounded-lg border border-purple-200 bg-white text-slate-900 p-2 font-semibold focus:outline-none shadow-2xs cursor-pointer"
                  >
                    <option value="In-Person / Campus Visit" className="bg-white text-slate-900">In-Person / Campus Visit</option>
                    <option value="Online (Google Meet)" className="bg-white text-slate-900">Online (Google Meet)</option>
                    <option value="Zoom" className="bg-white text-slate-900">Zoom</option>
                    <option value="Phone Counseling" className="bg-white text-slate-900">Phone Counseling</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Next Follow-up Scheduling Section */}
          {nextAction === "next_followup" && (
            <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-3 animate-in fade-in duration-150">
              <h4 className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-blue-600" />
                <span>Next Follow-up Date & Reminders</span>
              </h4>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 block mb-0.5 uppercase">Next Date</label>
                  <div className="relative">
                    <input
                      type="date"
                      value={nextDate}
                      onChange={(e) => setNextDate(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white text-slate-900 p-2 pr-8 font-semibold date-input-with-icon cursor-pointer shadow-2xs"
                    />
                    <Calendar className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500 pointer-events-none" />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 block mb-0.5 uppercase">Time</label>
                  <input
                    type="text"
                    value={nextTime}
                    onChange={(e) => setNextTime(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white text-slate-900 p-2 font-semibold shadow-2xs"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onBack || onClose}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors shadow-2xs cursor-pointer active:scale-95"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Back</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting || (nextAction === "counseling" && (loadingCounselors || !selectedCounselorId))}
                className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700 transition-all cursor-pointer active:scale-95 disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>{isSubmitting ? "Saving..." : "Mark Completed"}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
