"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { X, Calendar, GraduationCap, CheckCircle2, AlertCircle } from "lucide-react";
import { CounselingRecord, SessionType } from "@/mock/counseling-mock";
import { apiFetch } from "@/lib/api-client";
import {
  BranchCounselorOption,
  CRM_API_BASE,
  EligibleLeadOption,
  fetchBranchCounselorsApi,
  fetchEligibleLeadsForSchedulingApi,
  mapBackendCounseling,
} from "@/lib/crm-workflow-api";
import { toast } from "sonner";
import { getStoredCourses, fetchAllAcademicMasters } from "@/lib/academic-masters-utils";
import { useSystemBranches } from "@/lib/use-system-branches";
import { useCRMStore } from "@/store/use-crm-store";

interface ScheduleCounselingModalProps {
  onClose: () => void;
  onSuccess: (newCounseling: CounselingRecord) => void;
}

export function ScheduleCounselingModal({ onClose, onSuccess }: ScheduleCounselingModalProps) {
  const user = useCRMStore((state) => state.user);
  const { branches } = useSystemBranches();

  const [entryMode, setEntryMode] = useState<"existing" | "new">("existing");
  const [eligibleLeads, setEligibleLeads] = useState<EligibleLeadOption[]>([]);
  const [loadingLeads, setLoadingLeads] = useState<boolean>(true);
  const [selectedLeadId, setSelectedLeadId] = useState<string>("");

  const [availableCounselors, setAvailableCounselors] = useState<BranchCounselorOption[]>([]);
  const [loadingCounselors, setLoadingCounselors] = useState<boolean>(true);

  const [coursesList, setCoursesList] = useState<any[]>(() => getStoredCourses());
  const [studentName, setStudentName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [course, setCourse] = useState(() => getStoredCourses()[0]?.name || "");
  const [branch, setBranch] = useState(() => user?.branchName || user?.branch || branches[0]?.name || "V-TECH SOLUTIONS");
  const [counselorId, setCounselorId] = useState("");
  const [sessionType, setSessionType] = useState<SessionType>("Campus Visit");
  const [sessionDate, setSessionDate] = useState(() =>
    new Date(Date.now() + 86400000).toISOString().split("T")[0],
  );
  const [sessionTime, setSessionTime] = useState("10:00 AM");
  const [remarks, setRemarks] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const modeTouchedRef = useRef(false);

  useEffect(() => {
    let active = true;
    setLoadingCounselors(true);
    fetchBranchCounselorsApi()
      .then((items) => {
        if (!active) return;
        setAvailableCounselors(items);
        if (items.length > 0) {
          const selfMatch = user?.id ? items.find((c) => c.id === user.id) : undefined;
          setCounselorId((prev) => prev || selfMatch?.id || items[0].id);
        }
      })
      .finally(() => {
        if (active) setLoadingCounselors(false);
      });

    setLoadingLeads(true);
    fetchEligibleLeadsForSchedulingApi()
      .then((choices) => {
        if (!active) return;
        setEligibleLeads(choices);
        if (choices.length > 0) {
          setSelectedLeadId((prev) => prev || choices[0].id);
        } else if (!modeTouchedRef.current) {
          setEntryMode("new");
        }
      })
      .catch(() => {
        if (active && !modeTouchedRef.current) setEntryMode("new");
      })
      .finally(() => {
        if (active) setLoadingLeads(false);
      });

    return () => {
      active = false;
    };
  }, [user?.id]);

  useEffect(() => {
    fetchAllAcademicMasters().then((d) => {
      if (d?.courses?.length) {
        setCoursesList(d.courses);
        setCourse((prev) => prev || d.courses[0]?.name || "");
      }
    });
  }, []);

  const selectedLeadObj = useMemo(
    () => eligibleLeads.find((l) => l.id === selectedLeadId),
    [eligibleLeads, selectedLeadId],
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (entryMode === "existing") {
      if (!selectedLeadId) {
        const msg = "Please select a lead or switch to New Student";
        setErrorMsg(msg);
        toast.error(msg);
        return;
      }
    } else {
      if (!studentName.trim()) {
        const msg = "Please enter the student's full name";
        setErrorMsg(msg);
        toast.error(msg);
        return;
      }
      const cleanMobile = mobile.replace(/\D/g, "");
      if (cleanMobile.length < 10) {
        const msg = "Please enter a valid 10-digit mobile number";
        setErrorMsg(msg);
        toast.error(msg);
        return;
      }
    }

    if (!sessionDate) {
      const msg = "Please select a counseling session date";
      setErrorMsg(msg);
      toast.error(msg);
      return;
    }

    const matchedCounselor = availableCounselors.find((c) => c.id === counselorId);
    if (!matchedCounselor) {
      const msg = "Please choose an authorized branch counselor";
      setErrorMsg(msg);
      toast.error(msg);
      return;
    }

    setIsSubmitting(true);
    try {
      const payload =
        entryMode === "existing"
          ? {
              leadId: selectedLeadId,
              counselorId: matchedCounselor.id,
              counselor: matchedCounselor.name,
              date: sessionDate,
              time: sessionTime,
              mode: sessionType,
              interestedCourse: selectedLeadObj?.interestedCourse || course || undefined,
              remarks: remarks.trim() || "Scheduled counseling session",
            }
          : {
              studentName: studentName.trim(),
              mobile: mobile.replace(/\D/g, ""),
              email: email.trim() || undefined,
              interestedCourse: course || undefined,
              branch: branch || undefined,
              counselorId: matchedCounselor.id,
              counselor: matchedCounselor.name,
              date: sessionDate,
              time: sessionTime,
              mode: sessionType,
              remarks: remarks.trim() || "Scheduled counseling session",
            };

      const res = await apiFetch(`${CRM_API_BASE}/counseling/schedule`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = (await res.json().catch(() => null)) as {
        success?: boolean;
        message?: string;
        data?: Record<string, unknown>;
      } | null;

      if (!res.ok || !json?.data) {
        const msg = json?.message || `Failed to schedule counseling session (${res.status})`;
        setErrorMsg(msg);
        toast.error(msg);
        return;
      }

      const scheduled = mapBackendCounseling(json.data);

      onSuccess(scheduled);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("counseling_updated"));
        window.dispatchEvent(new Event("leads_updated"));
      }
      toast.success(
        `Counseling session ${String(json.data.counselingId || "")} scheduled with ${matchedCounselor.name}!`,
      );
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to schedule counseling";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-purple-50 text-purple-600 border border-purple-100">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-800">Schedule Counseling Session</h3>
              <p className="text-xs text-slate-500 font-medium">Book online or offline counseling session for lead</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {(loadingLeads || eligibleLeads.length > 0 || entryMode === "new") && (
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 text-xs font-bold">
              <button
                type="button"
                disabled={!loadingLeads && eligibleLeads.length === 0}
                onClick={() => {
                  modeTouchedRef.current = true;
                  setEntryMode("existing");
                }}
                className={`py-2 rounded-lg transition cursor-pointer disabled:opacity-50 ${
                  entryMode === "existing"
                    ? "bg-white text-purple-700 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Existing Lead
              </button>
              <button
                type="button"
                onClick={() => {
                  modeTouchedRef.current = true;
                  setEntryMode("new");
                }}
                className={`py-2 rounded-lg transition cursor-pointer ${
                  entryMode === "new"
                    ? "bg-white text-purple-700 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                New Student Inquiry
              </button>
            </div>
          )}

          {entryMode === "existing" ? (
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Select Lead *</label>
              <select
                required
                disabled={loadingLeads || eligibleLeads.length === 0}
                value={selectedLeadId}
                onChange={(e) => setSelectedLeadId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white text-slate-800 p-2.5 text-xs font-semibold focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 focus:outline-none disabled:bg-slate-100"
              >
                {loadingLeads ? (
                  <option value="">Loading assigned leads...</option>
                ) : eligibleLeads.length === 0 ? (
                  <option value="">No existing leads found</option>
                ) : (
                  eligibleLeads.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.studentName}
                      {l.leadId ? ` (${l.leadId})` : ""}
                      {l.mobile ? ` • ${l.mobile}` : ""}
                    </option>
                  ))
                )}
              </select>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Student Name *</label>
                  <input
                    type="text"
                    required
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="Full student name"
                    className="w-full rounded-xl border border-slate-300 bg-white text-slate-800 p-2.5 text-xs font-semibold focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Mobile Number *</label>
                  <input
                    type="text"
                    required
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="10-digit mobile"
                    className="w-full rounded-xl border border-slate-300 bg-white text-slate-800 p-2.5 text-xs font-semibold focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Interested Course</label>
                  <select
                    value={course}
                    onChange={(e) => setCourse(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white text-slate-800 p-2.5 text-xs font-semibold focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 focus:outline-none"
                  >
                    {coursesList.length === 0 ? (
                      <option value="">General Inquiry</option>
                    ) : (
                      coursesList.map((c: any) => (
                        <option key={c.id || c.name} value={c.name}>
                          {c.name}
                        </option>
                      ))
                    )}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Branch</label>
                  <select
                    value={branch}
                    onChange={(e) => setBranch(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white text-slate-800 p-2.5 text-xs font-semibold focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 focus:outline-none"
                  >
                    {branches.length === 0 ? (
                      <option value={branch || "V-TECH SOLUTIONS"}>{branch || "V-TECH SOLUTIONS"}</option>
                    ) : (
                      branches.map((b) => (
                        <option key={b.id} value={b.name}>
                          {b.name}
                        </option>
                      ))
                    )}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Email (Optional)</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@example.com"
                  className="w-full rounded-xl border border-slate-300 bg-white text-slate-800 p-2.5 text-xs font-semibold focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 focus:outline-none"
                />
              </div>
            </>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Session Type *</label>
              <select
                value={sessionType}
                onChange={(e) => setSessionType(e.target.value as SessionType)}
                className="w-full rounded-xl border border-slate-300 bg-white text-slate-800 p-2.5 text-xs font-semibold focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 focus:outline-none"
              >
                <option value="Campus Visit">Campus Visit (Offline)</option>
                <option value="Offline Counseling">Offline Counseling</option>
                <option value="Online (Google Meet)">Online (Google Meet)</option>
                <option value="Zoom">Zoom Meeting</option>
                <option value="Phone Counseling">Phone Counseling</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Counselor *</label>
              <select
                required
                disabled={loadingCounselors || availableCounselors.length === 0}
                value={counselorId}
                onChange={(e) => setCounselorId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white text-slate-800 p-2.5 text-xs font-semibold focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 focus:outline-none disabled:bg-slate-100"
              >
                {loadingCounselors ? (
                  <option value="">Loading counselors...</option>
                ) : availableCounselors.length === 0 ? (
                  <option value="">No authorized counselors</option>
                ) : (
                  availableCounselors.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.role})
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Session Date *</label>
              <input
                type="date"
                required
                value={sessionDate}
                onChange={(e) => setSessionDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white text-slate-800 p-2.5 text-xs font-bold focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Session Time *</label>
              <input
                type="text"
                required
                value={sessionTime}
                onChange={(e) => setSessionTime(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white text-slate-800 p-2.5 text-xs font-bold focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Remarks / Agenda</label>
            <textarea
              rows={2}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Optional notes for the counseling session..."
              className="w-full rounded-xl border border-slate-300 bg-white text-slate-800 p-2.5 text-xs font-medium focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 focus:outline-none resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || loadingCounselors || !counselorId}
              className="flex items-center gap-1.5 rounded-xl bg-purple-600 px-5 py-2 text-xs font-bold text-white shadow-md shadow-purple-600/20 hover:bg-purple-700 transition-all cursor-pointer disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>{isSubmitting ? "Scheduling..." : "Schedule Counseling"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

