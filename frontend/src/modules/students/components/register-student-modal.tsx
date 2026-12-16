"use client";

import React, { useState, useEffect, useMemo } from "react";
import { X, UserPlus, CheckCircle, Sparkles } from "lucide-react";
import { StudentRecord } from "@/mock/student-mock";
import { toast } from "sonner";
import { useSystemBranches } from "@/lib/use-system-branches";
import {
  fetchAllAcademicMasters,
  getStoredCourses,
  getStoredAcademicBatchObjects,
  getCourseFeeFromMasters,
  isCourseMatching,
  CourseMaster,
  AcademicBatchMaster,
} from "@/lib/academic-masters-utils";

interface RegisterStudentModalProps {
  onClose: () => void;
  onSave: (newStudent: StudentRecord) => void;
}

export function RegisterStudentModal({ onClose, onSave }: RegisterStudentModalProps) {
  const { branches } = useSystemBranches();
  const [masterCourses, setMasterCourses] = useState<CourseMaster[]>(() => getStoredCourses());
  const [masterBatches, setMasterBatches] = useState<AcademicBatchMaster[]>(() => getStoredAcademicBatchObjects());

  useEffect(() => {
    const loadMasters = async () => {
      try {
        const data = await fetchAllAcademicMasters();
        if (data) {
          if (data.courses?.length) setMasterCourses(data.courses);
          if (data.batches?.length) setMasterBatches(data.batches);
        }
      } catch (err) {
        console.warn("Failed fetching masters in register student modal:", err);
      }
    };
    loadMasters();

    const handleUpdate = () => {
      setMasterCourses(getStoredCourses());
      setMasterBatches(getStoredAcademicBatchObjects());
    };
    window.addEventListener("crm_masters_updated", handleUpdate);
    return () => window.removeEventListener("crm_masters_updated", handleUpdate);
  }, []);

  const [formData, setFormData] = useState({
    name: "",
    fatherName: "",
    motherName: "",
    mobile: "",
    email: "",
    gender: "Male" as "Male" | "Female" | "Other",
    dob: "2004-01-01",
    course: "",
    batch: "",
    branch: "",
    address: "",
    city: "Bangalore",
    state: "Karnataka",
    pincode: "560001",
    totalFee: 0,
    paidAmount: 0,
  });

  // Set default initial course/batch/branch when available
  useEffect(() => {
    if (branches.length > 0 && !formData.branch) {
      setFormData((prev) => ({ ...prev, branch: branches[0].name }));
    }
  }, [branches]);

  useEffect(() => {
    if (masterCourses.length > 0 && !formData.course) {
      const defaultCourse = masterCourses[0].name;
      const autoFee = getCourseFeeFromMasters(defaultCourse);
      setFormData((prev) => ({
        ...prev,
        course: defaultCourse,
        totalFee: autoFee > 0 ? autoFee : prev.totalFee,
      }));
    }
  }, [masterCourses]);

  const availableBatches = useMemo(() => {
    const active = masterBatches.filter((b) => b.status === "Active" || !b.status);
    if (!formData.course) return active;
    const filtered = active.filter((b) => isCourseMatching(b.course, formData.course));
    return filtered.length > 0 ? filtered : active;
  }, [formData.course, masterBatches]);

  useEffect(() => {
    if (availableBatches.length > 0 && (!formData.batch || !availableBatches.some(b => (b.batchName || b.name) === formData.batch))) {
      setFormData((prev) => ({ ...prev, batch: availableBatches[0].batchName || availableBatches[0].name || "" }));
    }
  }, [availableBatches]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.mobile || !formData.email) {
      toast.error("Please fill in all required fields");
      return;
    }

    const studentId = `STD-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const admissionNo = `ADM-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const rollNo = `26${formData.course.substring(0, 2).toUpperCase()}${Math.floor(100 + Math.random() * 900)}`;

    const newStudent: StudentRecord = {
      id: `std-${Date.now()}`,
      studentId,
      admissionNo,
      rollNo,
      name: formData.name,
      fatherName: formData.fatherName || "-",
      motherName: formData.motherName || "-",
      photoUrl: "",
      mobile: formData.mobile,
      whatsapp: formData.mobile,
      email: formData.email,
      gender: formData.gender,
      dob: formData.dob,
      address: formData.address || "",
      city: formData.city,
      state: formData.state,
      pincode: formData.pincode,
      emergencyContact: formData.mobile,

      course: formData.course,
      specialization: "",
      batch: formData.batch,
      academicYear: "",
      section: "",
      medium: "English",
      joiningDate: new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }),
      branch: formData.branch,

      attendancePct: 100.0,
      status: "Active",

      totalFee: formData.totalFee,
      paidAmount: formData.paidAmount,
      pendingAmount: Math.max(0, formData.totalFee - formData.paidAmount),
      feeStatus: formData.paidAmount >= formData.totalFee ? "Paid" : "Partial",

      installments: [],
      documents: [],

      activityLogs: [
        { id: "act-1", user: "System Admin", action: `Registered Student ${studentId}`, date: "Today", time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) },
      ]
    };

    onSave(newStudent);
    toast.success(`Student ${formData.name} registered with ID ${studentId}!`);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 border border-blue-100">
              <UserPlus className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-800">Register New Student</h3>
              <p className="text-xs text-slate-500 font-medium">Create a new student profile and generate Student ID</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Student Full Name *</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Rahul Verma"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Father Name</label>
              <input
                type="text"
                value={formData.fatherName}
                onChange={(e) => setFormData({ ...formData, fatherName: e.target.value })}
                placeholder="Father Name"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Mother Name</label>
              <input
                type="text"
                value={formData.motherName}
                onChange={(e) => setFormData({ ...formData, motherName: e.target.value })}
                placeholder="Mother Name"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Mobile Number *</label>
              <input
                type="text"
                required
                value={formData.mobile}
                onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                placeholder="10-digit mobile"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Email Address *</label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="student@example.com"
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Assigned Branch *</label>
              <select
                value={formData.branch}
                onChange={(e) => setFormData({ ...formData, branch: e.target.value })}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.name}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Target Course *</label>
              <select
                value={formData.course}
                onChange={(e) => {
                  const selectedCourse = e.target.value;
                  const autoFee = getCourseFeeFromMasters(selectedCourse);
                  setFormData({
                    ...formData,
                    course: selectedCourse,
                    totalFee: autoFee > 0 ? autoFee : formData.totalFee,
                  });
                }}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none"
              >
                {masterCourses.map((c) => (
                  <option key={c.id || c.name} value={c.name}>
                    {c.name} {c.courseCode ? `(${c.courseCode})` : ""}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Academic Batch *</label>
              <select
                value={formData.batch}
                onChange={(e) => setFormData({ ...formData, batch: e.target.value })}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none"
              >
                {availableBatches.length > 0 ? (
                  availableBatches.map((b) => (
                    <option key={b.id || b.batchName} value={b.batchName}>
                      {b.batchName} {b.academicYear ? `(${b.academicYear})` : ""}
                    </option>
                  ))
                ) : (
                  <option value="">No batches configured in Masters</option>
                )}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Total Fee (₹)</label>
              <input
                type="number"
                value={formData.totalFee}
                onChange={(e) => setFormData({ ...formData, totalFee: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-bold text-slate-800 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Initial Paid Amount (₹)</label>
              <input
                type="number"
                value={formData.paidAmount}
                onChange={(e) => setFormData({ ...formData, paidAmount: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-bold text-emerald-700 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2 text-xs font-bold text-white shadow-md shadow-indigo-600/20 hover:bg-indigo-700 transition-all"
            >
              <CheckCircle className="h-4 w-4" />
              <span>Register Student</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
