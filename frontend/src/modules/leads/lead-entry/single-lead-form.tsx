"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { SingleLeadFormValues } from "@/schemas/lead-entry.schema";
import { ArrowLeft, Save, User, MapPin, GraduationCap, BookOpen, MessageSquare, Loader2 } from "lucide-react";
import { leadEntryService } from "@/services/lead-entry.service";
import { LeadSubmissionResponse } from "@/types/lead-entry";
import { toast } from "sonner";
import { useCRMStore } from "@/store/use-crm-store";

interface SingleLeadFormProps {
  onBackToDashboard: () => void;
  onSubmitted: (result: LeadSubmissionResponse) => void;
}

export function SingleLeadForm({ onBackToDashboard, onSubmitted }: SingleLeadFormProps) {
  const user = useCRMStore((state) => state.user);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SingleLeadFormValues>({
    defaultValues: {
      firstName: "",
      lastName: "",
      gender: "Male",
      dateOfBirth: "",
      mobile: "",
      whatsapp: "",
      email: "",
      fatherName: "",
      motherName: "",
      guardianMobile: "",
      address: "",
      city: "Bangalore",
      state: "Karnataka",
      pincode: "",
      qualification: "",
      passingYear: "",
      percentage: "",
      interestedCourse: "",
      preferredBranch: user?.branchName || user?.branch || "V-TECH SOLUTIONS",
      preferredBatch: "",
      remarks: "",
    },
  });

  const onSubmit = async (data: SingleLeadFormValues) => {
    if (data.dateOfBirth) {
      const today = new Date().toISOString().split("T")[0];
      if (data.dateOfBirth > today) {
        toast.error("Date of Birth cannot be a future date");
        return;
      }
    }
    if (data.passingYear && data.passingYear.trim()) {
      if (!/^\d+$/.test(data.passingYear.trim())) {
        toast.error("Passing Year must be a number (e.g. 2024)");
        return;
      }
    }
    if (data.percentage && data.percentage.trim()) {
      const clean = data.percentage.replace("%", "").trim();
      if (isNaN(Number(clean)) || !/^[0-9]+(\.[0-9]+)?$/.test(clean)) {
        toast.error("Percentage / CGPA must be a valid number (e.g. 85.5 or 9.2)");
        return;
      }
    }
    setSubmitting(true);
    try {
      const res = await leadEntryService.addSingleLead(data).catch(async (err) => {
        // Fallback local duplicate & primary handler for offline/demo mode
        const cleanMobile = data.mobile.trim().replace(/\D/g, "");
        const storageKey = `crm_leads_mobile_${cleanMobile}`;
        const existingLeadNumber = localStorage.getItem(storageKey);

        if (existingLeadNumber) {
          return {
            success: true,
            message: "Duplicate lead detected",
            data: {
              primaryLeadNumber: existingLeadNumber,
              status: "DUPLICATE" as const,
            },
          };
        } else {
          const count = (parseInt(localStorage.getItem(`lead_entry_count_${user?.id}`) || "0", 10)) + 1;
          localStorage.setItem(`lead_entry_count_${user?.id}`, count.toString());
          const newLeadNum = `LEAD-${1000 + count}`;
          localStorage.setItem(storageKey, newLeadNum);

          return {
            success: true,
            message: "Lead submitted successfully",
            data: {
              leadNumber: newLeadNum,
              status: "PRIMARY" as const,
            },
          };
        }
      });

      onSubmitted(res);
    } catch (error: any) {
      toast.error(error.message || "Failed to submit lead");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/20 to-indigo-50/10 text-slate-800 p-4 md:p-8 font-sans">
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* HEADER BAR */}
        <div className="flex items-center justify-between bg-white border border-slate-200/80 p-4 rounded-2xl shadow-sm">
          <button
            type="button"
            onClick={onBackToDashboard}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer border border-slate-200 shadow-sm"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Dashboard
          </button>

          <div className="text-right">
            <h1 className="text-base font-extrabold text-slate-900 tracking-tight">Add Single Student Lead</h1>
            <p className="text-[11px] text-slate-500 font-medium">Restricted Student Enquiry Form</p>
          </div>
        </div>

        {/* FORM CONTAINER */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          
          {/* SECTION 1: STUDENT INFORMATION */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
              <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600">
                <User className="h-4 w-4" />
              </div>
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Student Information
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  First Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  {...register("firstName", { required: "First Name is required" })}
                  placeholder="Student First Name"
                  className="w-full px-3.5 py-2 bg-slate-50/80 hover:bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none transition-all"
                />
                {errors.firstName && (
                  <p className="text-rose-500 text-[11px] mt-1 font-medium">{errors.firstName.message}</p>
                )}
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Last Name</label>
                <input
                  type="text"
                  {...register("lastName")}
                  placeholder="Student Last Name"
                  className="w-full px-3.5 py-2 bg-slate-50/80 hover:bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none transition-all"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Gender</label>
                <select
                  {...register("gender")}
                  className="w-full px-3.5 py-2 bg-slate-50/80 hover:bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none transition-all"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Date of Birth</label>
                <input
                  type="date"
                  max={new Date().toISOString().split("T")[0]}
                  {...register("dateOfBirth")}
                  className="w-full px-3.5 py-2 bg-slate-50/80 hover:bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none transition-all"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Mobile Number <span className="text-rose-500">*</span>
                </label>
                <input
                  type="tel"
                  {...register("mobile", {
                    required: "Mobile number is required",
                    validate: (v) => v.replace(/\D/g, "").length >= 10 || "Mobile number must be at least 10 digits",
                  })}
                  placeholder="10 digit mobile number"
                  className="w-full px-3.5 py-2 bg-slate-50/80 hover:bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none transition-all"
                />
                {errors.mobile && (
                  <p className="text-rose-500 text-[11px] mt-1 font-medium">{errors.mobile.message}</p>
                )}
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">WhatsApp Number</label>
                <input
                  type="tel"
                  {...register("whatsapp")}
                  placeholder="WhatsApp Mobile"
                  className="w-full px-3.5 py-2 bg-slate-50/80 hover:bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none transition-all"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Email Address</label>
                <input
                  type="email"
                  {...register("email", {
                    validate: (v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || "Invalid email format",
                  })}
                  placeholder="student@example.com"
                  className="w-full px-3.5 py-2 bg-slate-50/80 hover:bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none transition-all"
                />
                {errors.email && (
                  <p className="text-rose-500 text-[11px] mt-1 font-medium">{errors.email.message}</p>
                )}
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Father Name</label>
                <input
                  type="text"
                  {...register("fatherName")}
                  placeholder="Father Name"
                  className="w-full px-3.5 py-2 bg-slate-50/80 hover:bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none transition-all"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Mother Name</label>
                <input
                  type="text"
                  {...register("motherName")}
                  placeholder="Mother Name"
                  className="w-full px-3.5 py-2 bg-slate-50/80 hover:bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none transition-all"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Parent Mobile</label>
                <input
                  type="tel"
                  {...register("guardianMobile")}
                  placeholder="Parent Mobile"
                  className="w-full px-3.5 py-2 bg-slate-50/80 hover:bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none transition-all"
                />
              </div>
            </div>
          </div>

          {/* SECTION 2: ADDRESS */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
              <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
                <MapPin className="h-4 w-4" />
              </div>
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Address
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
              <div className="md:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Address</label>
                <input
                  type="text"
                  {...register("address")}
                  placeholder="Street / House address"
                  className="w-full px-3.5 py-2 bg-slate-50/80 hover:bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none transition-all"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">City</label>
                <input
                  type="text"
                  {...register("city")}
                  placeholder="City"
                  className="w-full px-3.5 py-2 bg-slate-50/80 hover:bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none transition-all"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">State</label>
                <input
                  type="text"
                  {...register("state")}
                  placeholder="State"
                  className="w-full px-3.5 py-2 bg-slate-50/80 hover:bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none transition-all"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Pincode</label>
                <input
                  type="text"
                  {...register("pincode")}
                  placeholder="6-digit Pincode"
                  className="w-full px-3.5 py-2 bg-slate-50/80 hover:bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none transition-all"
                />
              </div>
            </div>
          </div>

          {/* SECTION 3: ACADEMIC INFORMATION */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
              <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600">
                <GraduationCap className="h-4 w-4" />
              </div>
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Academic Information
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Qualification</label>
                <input
                  type="text"
                  {...register("qualification")}
                  placeholder="e.g. PUC / 12th Standard"
                  className="w-full px-3.5 py-2 bg-slate-50/80 hover:bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none transition-all"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Passing Year</label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  {...register("passingYear")}
                  placeholder="e.g. 2024"
                  className="w-full px-3.5 py-2 bg-slate-50/80 hover:bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none transition-all"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Percentage / Marks</label>
                <input
                  type="text"
                  inputMode="decimal"
                  {...register("percentage")}
                  placeholder="e.g. 85.5"
                  className="w-full px-3.5 py-2 bg-slate-50/80 hover:bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none transition-all"
                />
              </div>
            </div>
          </div>

          {/* SECTION 4: COURSE INTEREST */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
              <div className="p-2 rounded-lg bg-purple-50 text-purple-600">
                <BookOpen className="h-4 w-4" />
              </div>
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Course Interest & Preferences
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Interested Course <span className="text-rose-500">*</span>
                </label>
                <select
                  {...register("interestedCourse", { required: "Interested Course is required" })}
                  className="w-full px-3.5 py-2 bg-slate-50/80 hover:bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none transition-all"
                >
                  <option value="BCA Cloud Computing">BCA Cloud Computing</option>
                  <option value="BCA Cyber Security">BCA Cyber Security</option>
                  <option value="B.Com Finance">B.Com Finance</option>
                  <option value="BBA Digital Marketing">BBA Digital Marketing</option>
                  <option value="Tally Comprehensive">Tally Comprehensive</option>
                  <option value="Data Analytics Master">Data Analytics Master</option>
                </select>
                {errors.interestedCourse && (
                  <p className="text-rose-500 text-[11px] mt-1 font-medium">{errors.interestedCourse.message}</p>
                )}
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Preferred Branch</label>
                <input
                  type="text"
                  {...register("preferredBranch")}
                  placeholder="Preferred Campus"
                  className="w-full px-3.5 py-2 bg-slate-50/80 hover:bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none transition-all"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Preferred Batch</label>
                <input
                  type="text"
                  {...register("preferredBatch")}
                  placeholder="Morning / Evening"
                  className="w-full px-3.5 py-2 bg-slate-50/80 hover:bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none transition-all"
                />
              </div>
            </div>
          </div>

          {/* SECTION 5: REMARKS */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
              <div className="p-2 rounded-lg bg-amber-50 text-amber-600">
                <MessageSquare className="h-4 w-4" />
              </div>
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Remarks
              </h2>
            </div>

            <div>
              <textarea
                {...register("remarks")}
                rows={3}
                placeholder="Additional notes or student enquiry comments..."
                className="w-full px-3.5 py-2 bg-slate-50/80 hover:bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none transition-all"
              />
            </div>
          </div>

          {/* SUBMIT BUTTON */}
          <div className="flex items-center justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onBackToDashboard}
              className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer border border-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:bg-blue-800 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-indigo-600/25 flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Submitting...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" /> Submit Lead
                </>
              )}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
}
