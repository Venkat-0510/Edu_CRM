"use client";

import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import {
  X,
  ChevronRight,
  ChevronLeft,
  Save,
  Sparkles,
  Building2,
  Phone,
  Mail,
  BookOpen,
  Calendar,
  User,
  CheckCircle2,
  MapPin
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { BranchRecord } from "@/mock/branch-mock";
import { getBranchCoordinates } from "@/lib/geo-utils";

interface BranchFormProps {
  branchToEdit?: BranchRecord | null;
  onViewChange: (view: string) => void;
  onSave: (branch: any) => Promise<boolean | void> | void;
}

const AVAILABLE_COURSES = ["B.Com", "BBA", "BCA", "MBA", "CSE", "IT", "MCA", "Design"];
const WEEKDAYS = ["Sunday", "Saturday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

interface BranchFormInput {
  id?: string;
  code: string;
  name: string;
  organization: string;
  managerName: string;
  managerMobile: string;
  managerEmail: string;
  email: string;
  mobile: string;
  alternateMobile?: string;
  website?: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  district: string;
  state: string;
  country: string;
  pincode: string;
  googleMapUrl?: string;
  status: string;
  coursesOffered: string[];
  workingHours: string;
  weeklyHolidays: string[];
}

export function BranchForm({ branchToEdit, onViewChange, onSave }: BranchFormProps) {
  const isEdit = !!branchToEdit;
  const [currentStep, setCurrentStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const steps = [
    { id: "basic", label: "Basic Info" },
    { id: "contact", label: "Contact Info" },
    { id: "address", label: "Address" },
    { id: "review", label: "Review" }
  ];

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    trigger,
    formState: { errors }
  } = useForm<BranchFormInput>({
    mode: "onChange",
    defaultValues: branchToEdit
      ? {
        ...branchToEdit,
      }
      : {
        code: "",
        name: "",
        organization: "d3b07384-d113-4959-a5d2-fc39f7cf7f86",
        managerName: "",
        managerMobile: "",
        managerEmail: "",
        email: "",
        mobile: "",
        alternateMobile: "",
        website: "",
        addressLine1: "",
        addressLine2: "",
        city: "",
        district: "",
        state: "",
        country: "",
        pincode: "",
        googleMapUrl: "",
        status: "Active",
        coursesOffered: [],
        workingHours: "",
        weeklyHolidays: []
      }
  });

  const codeValue = watch("code");
  const nameValue = watch("name");
  const orgValue = watch("organization");
  const statusValue = watch("status");
  const emailValue = watch("email");
  const mobileValue = watch("mobile");
  const alternateMobileValue = watch("alternateMobile");
  const websiteValue = watch("website");
  const addressLine1Value = watch("addressLine1");
  const addressLine2Value = watch("addressLine2");
  const cityValue = watch("city");
  const stateValue = watch("state");
  const countryValue = watch("country");
  const pincodeValue = watch("pincode");
  const googleMapUrlValue = watch("googleMapUrl");
  const managerNameValue = watch("managerName");
  const managerMobileValue = watch("managerMobile");
  const managerEmailValue = watch("managerEmail");
  const coursesValue = watch("coursesOffered") || [];
  const holidaysValue = watch("weeklyHolidays") || [];
  const workingHoursValue = watch("workingHours");

  const detectedLocation = React.useMemo(() => {
    if (!cityValue && !googleMapUrlValue) return null;
    return getBranchCoordinates({ city: cityValue, state: stateValue, googleMapUrl: googleMapUrlValue });
  }, [cityValue, stateValue, googleMapUrlValue]);

  const [autoGenerateCode, setAutoGenerateCode] = useState(false);

  // Auto-generation template sync
  useEffect(() => {
    if (autoGenerateCode && !isEdit) {
      setValue("code", `BR${Math.floor(100 + Math.random() * 900)}`);
    }
  }, [autoGenerateCode, setValue, isEdit]);

  const handleNext = async () => {
    // Validate fields before proceeding to the next step
    let fieldsToValidate: any[] = [];
    if (currentStep === 0) fieldsToValidate = ["name", "code", "status"];
    if (currentStep === 1) fieldsToValidate = ["email", "mobile", "alternateMobile", "website"];
    if (currentStep === 2) fieldsToValidate = ["addressLine1", "city", "state", "country", "pincode"];

    const isValid = await trigger(fieldsToValidate);
    if (isValid) {
      setCurrentStep((prev) => Math.min(prev + 1, steps.length - 1));
    } else {
      toast.error("Please fill in all required fields correctly.");
    }
  };

  const handleBack = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 0));
  };

  const onSubmitForm = async (data: any) => {
    setSubmitting(true);
    try {
      const success = await onSave(data);
      if (success) {
        toast.success(
          isEdit ? "Branch updated successfully" : "Branch created successfully",
          { description: `Branch "${data.name}" was saved.` }
        );
        onViewChange("branches-all");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveAndCreateAdmin = async () => {
    const data = watch();
    setSubmitting(true);
    try {
      const success = await onSave(data);
      if (success) {
        toast.success("Branch saved! Navigating to Admin creation...", {
          description: "You can now configure permissions for the branch administrator.",
        });
        onViewChange("users");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const toggleCourse = (course: string) => {
    const current = [...coursesValue];
    const index = current.indexOf(course);
    if (index > -1) {
      current.splice(index, 1);
    } else {
      current.push(course);
    }
    setValue("coursesOffered", current);
  };

  const toggleHoliday = (day: string) => {
    const current = [...holidaysValue];
    const index = current.indexOf(day);
    if (index > -1) {
      current.splice(index, 1);
    } else {
      current.push(day);
    }
    setValue("weeklyHolidays", current);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm transition-opacity p-4">
      {/* Modal Box */}
      <div className="relative w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 flex-shrink-0 bg-slate-50/50">
          <div>
            <h2 className="text-[16px] font-bold text-slate-800 tracking-tight">
              {isEdit ? "Edit Branch" : "Add Branch"}
            </h2>
            <p className="text-[10px] text-slate-400 font-semibold">
              {isEdit ? "Update branch details" : "Create a new branch"}
            </p>
          </div>
          <button
            onClick={() => onViewChange("branches-all")}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Wizard Progress Tabs Indicator */}
        <div className="flex border-b border-slate-100 px-6 py-2 bg-white overflow-x-auto space-x-5 scrollbar-none flex-shrink-0">
          {steps.map((step, idx) => (
            <button
              key={step.id}
              disabled={idx > currentStep}
              onClick={() => setCurrentStep(idx)}
              className={cn(
                "pb-1.5 text-[11px] font-bold border-b-2 border-transparent transition-all outline-none",
                currentStep === idx
                  ? "border-indigo-600 text-indigo-600 font-extrabold"
                  : "text-slate-400 hover:text-slate-600 disabled:opacity-50"
              )}
            >
              {step.label}
            </button>
          ))}
        </div>

        {/* Scrollable Form Body container */}
        <div className="flex-1 overflow-y-auto p-6 scrollbar-thin">
          <input type="hidden" {...register("id")} />
          {/* Step 0: Basic Info */}
          {currentStep === 0 && (
            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase block">Branch Code *</label>
                <div className="flex items-center gap-4">
                  <input
                    type="text"
                    disabled={autoGenerateCode}
                    {...register("code", {
                      required: "Branch code is required",
                      minLength: { value: 2, message: "Branch code must be at least 2 characters" },
                      maxLength: { value: 30, message: "Branch code cannot exceed 30 characters" },
                      pattern: {
                        value: /^[A-Za-z0-9_-]+$/,
                        message: "Branch code must contain only letters, numbers, hyphens, or underscores"
                      }
                    })}
                    className={cn(
                      "flex-1 rounded-lg border bg-white px-3 py-2 text-xs text-slate-700 focus:outline-none transition-colors disabled:bg-slate-50 disabled:text-slate-400",
                      errors.code ? "border-rose-500 bg-rose-50/10 focus:border-rose-500" : "border-slate-200 focus:border-indigo-500"
                    )}
                  />
                  <label className="flex items-center gap-1.5 text-xs text-slate-600 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoGenerateCode}
                      onChange={(e) => setAutoGenerateCode(e.target.checked)}
                      className="rounded text-indigo-600 focus:ring-indigo-500 h-3.5 w-3.5 border-slate-300"
                    />
                    <span>Auto Generate</span>
                  </label>
                </div>
                {errors.code && (
                  <span className="text-[10px] font-bold text-rose-500 block mt-0.5">{errors.code.message}</span>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase block">Branch Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Bangalore Branch"
                  {...register("name", {
                    required: "Branch name is required",
                    minLength: { value: 2, message: "Branch name must be at least 2 characters" },
                    maxLength: { value: 255, message: "Branch name cannot exceed 255 characters" }
                  })}
                  className={cn(
                    "w-full rounded-lg border bg-white px-3 py-2 text-xs text-slate-700 focus:outline-none transition-colors",
                    errors.name ? "border-rose-500 bg-rose-50/10 focus:border-rose-500" : "border-slate-200 focus:border-indigo-500"
                  )}
                />
                {errors.name && (
                  <span className="text-[10px] font-bold text-rose-500 block mt-0.5">{errors.name.message}</span>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase block">Status *</label>
                <select
                  {...register("status", { required: "Status is required" })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:outline-none"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
                {errors.status && (
                  <span className="text-[10px] font-bold text-rose-500 block mt-0.5">{errors.status.message}</span>
                )}
              </div>
            </div>
          )}

          {/* Step 1: Contact Info */}
          {currentStep === 1 && (
            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase block">Email *</label>
                <input
                  type="email"
                  placeholder="e.g. admin@bangalore.abc.edu"
                  {...register("email", {
                    required: "Email address is required",
                    pattern: {
                      value: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
                      message: "Please enter a valid email address (e.g. name@domain.com)"
                    }
                  })}
                  className={cn(
                    "w-full rounded-lg border bg-white px-3 py-2 text-xs text-slate-700 focus:outline-none transition-colors",
                    errors.email ? "border-rose-500 bg-rose-50/10 focus:border-rose-500" : "border-slate-200 focus:border-indigo-500"
                  )}
                />
                {errors.email && (
                  <span className="text-[10px] font-bold text-rose-500 block mt-0.5">{errors.email.message}</span>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase block">Mobile *</label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="e.g. 9876543210"
                  {...register("mobile", {
                    required: "Mobile number is required",
                    pattern: {
                      value: /^[0-9]{10}$/,
                      message: "Mobile number must be exactly 10 digits"
                    },
                    onChange: (e) => {
                      const clean = e.target.value.replace(/\D/g, "").slice(0, 10);
                      setValue("mobile", clean, { shouldValidate: true });
                    }
                  })}
                  className={cn(
                    "w-full rounded-lg border bg-white px-3 py-2 text-xs text-slate-700 focus:outline-none transition-colors",
                    errors.mobile ? "border-rose-500 bg-rose-50/10 focus:border-rose-500" : "border-slate-200 focus:border-indigo-500"
                  )}
                />
                {errors.mobile && (
                  <span className="text-[10px] font-bold text-rose-500 block mt-0.5">{errors.mobile.message}</span>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase block">Alternate Mobile</label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="e.g. 9123456780"
                  {...register("alternateMobile", {
                    pattern: {
                      value: /^[0-9]{10}$/,
                      message: "Alternate mobile must be exactly 10 digits"
                    },
                    onChange: (e) => {
                      const clean = e.target.value.replace(/\D/g, "").slice(0, 10);
                      setValue("alternateMobile", clean, { shouldValidate: true });
                    }
                  })}
                  className={cn(
                    "w-full rounded-lg border bg-white px-3 py-2 text-xs text-slate-700 focus:outline-none transition-colors",
                    errors.alternateMobile ? "border-rose-500 bg-rose-50/10 focus:border-rose-500" : "border-slate-200 focus:border-indigo-500"
                  )}
                />
                {errors.alternateMobile && (
                  <span className="text-[10px] font-bold text-rose-500 block mt-0.5">{errors.alternateMobile.message}</span>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase block">Website</label>
                <input
                  type="text"
                  placeholder="e.g. https://abc.edu/bangalore"
                  {...register("website", {
                    pattern: {
                      value: /^(https?:\/\/)?([\w-]+\.)+[\w-]+(\/.*)?$/i,
                      message: "Please enter a valid website URL (e.g. https://example.com)"
                    }
                  })}
                  className={cn(
                    "w-full rounded-lg border bg-white px-3 py-2 text-xs text-slate-700 focus:outline-none transition-colors",
                    errors.website ? "border-rose-500 bg-rose-50/10 focus:border-rose-500" : "border-slate-200 focus:border-indigo-500"
                  )}
                />
                {errors.website && (
                  <span className="text-[10px] font-bold text-rose-500 block mt-0.5">{errors.website.message}</span>
                )}
              </div>
            </div>
          )}

          {/* Step 2: Address details */}
          {currentStep === 2 && (
            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase block">Address Line 1 *</label>
                <input
                  type="text"
                  placeholder="e.g. No, 45, MG Road"
                  {...register("addressLine1", {
                    required: "Address Line 1 is required",
                    minLength: { value: 3, message: "Address Line 1 must be at least 3 characters" }
                  })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:outline-none"
                />
                {errors.addressLine1 && (
                  <span className="text-[10px] font-bold text-rose-500 block mt-0.5">{errors.addressLine1.message}</span>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase block">Address Line 2</label>
                <input
                  type="text"
                  placeholder="e.g. Near Central Mall"
                  {...register("addressLine2")}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase block">City *</label>
                  <input
                    type="text"
                    placeholder="e.g. Bangalore"
                    {...register("city", {
                      required: "City is required",
                      pattern: { value: /^[a-zA-Z\s.-]+$/, message: "Letters only" }
                    })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:outline-none"
                  />
                  {errors.city && (
                    <span className="text-[10px] font-bold text-rose-500 block mt-0.5">{errors.city.message}</span>
                  )}
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase block">State *</label>
                  <input
                    type="text"
                    placeholder="e.g. Karnataka"
                    {...register("state", {
                      required: "State is required",
                      pattern: { value: /^[a-zA-Z\s.-]+$/, message: "Letters only" }
                    })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:outline-none"
                  />
                  {errors.state && (
                    <span className="text-[10px] font-bold text-rose-500 block mt-0.5">{errors.state.message}</span>
                  )}
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase block">Country *</label>
                  <input
                    type="text"
                    placeholder="e.g. India"
                    {...register("country", { required: "Country is required" })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:outline-none"
                  />
                  {errors.country && (
                    <span className="text-[10px] font-bold text-rose-500 block mt-0.5">{errors.country.message}</span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase block">Pincode *</label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="e.g. 560001"
                    {...register("pincode", {
                      required: "Pincode is required",
                      pattern: {
                        value: /^[0-9]{6}$/,
                        message: "Pincode must be exactly 6 digits"
                      },
                      onChange: (e) => {
                        const clean = e.target.value.replace(/\D/g, "").slice(0, 6);
                        setValue("pincode", clean, { shouldValidate: true });
                      }
                    })}
                    className={cn(
                      "w-full rounded-lg border bg-white px-3 py-2 text-xs text-slate-700 focus:outline-none transition-colors",
                      errors.pincode ? "border-rose-500 bg-rose-50/10 focus:border-rose-500" : "border-slate-200 focus:border-indigo-500"
                    )}
                  />
                  {errors.pincode && (
                    <span className="text-[10px] font-bold text-rose-500 block mt-0.5">{errors.pincode.message}</span>
                  )}
                </div>
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-bold text-slate-400 uppercase block">Map Coordinates / URL</label>
                    {cityValue && (
                      <button
                        type="button"
                        onClick={() => {
                          const coords = getBranchCoordinates({ city: cityValue, state: stateValue });
                          setValue("googleMapUrl", `${coords.lat.toFixed(4)}° N, ${coords.lng.toFixed(4)}° E`, { shouldValidate: true });
                          toast.success(`Coordinates auto-detected for ${cityValue}: ${coords.lat.toFixed(4)}° N, ${coords.lng.toFixed(4)}° E`);
                        }}
                        className="text-[9px] font-bold text-indigo-600 hover:text-indigo-800 transition cursor-pointer flex items-center gap-1"
                      >
                        <MapPin className="h-2.5 w-2.5" />
                        <span>Auto-detect from City</span>
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    placeholder="e.g. 12.9716° N, 77.5946° E or Google Maps URL"
                    {...register("googleMapUrl")}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:outline-none focus:border-indigo-500"
                  />
                  {detectedLocation && (
                    <span className="text-[9.5px] font-medium text-emerald-600 flex items-center gap-1 mt-0.5">
                      <MapPin className="h-3 w-3 text-emerald-500 shrink-0" />
                      <span>Plotted at: {detectedLocation.lat.toFixed(4)}° N, {detectedLocation.lng.toFixed(4)}° E ({detectedLocation.region})</span>
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Review & Submit */}
          {currentStep === 3 && (
            <div className="space-y-4">
              <div className="rounded-xl border border-indigo-50 bg-indigo-50/20 p-4 space-y-1 border-dashed">
                <h4 className="text-xs font-bold text-indigo-600 flex items-center gap-1.5 uppercase tracking-wider">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Review Branch Information</span>
                </h4>
                <p className="text-[10px] text-slate-400">Confirm fields details before submitting creation query.</p>
              </div>

              <div className="grid grid-cols-2 gap-x-6 gap-y-3.5 text-xs border border-slate-100 rounded-xl p-4 bg-white">
                <div>
                  <span className="text-[9px] font-bold text-slate-400 uppercase">Branch Code</span>
                  <p className="font-bold text-slate-700 mt-0.5">{codeValue}</p>
                </div>
                <div>
                  <span className="text-[9px] font-bold text-slate-400 uppercase">Branch Name</span>
                  <p className="font-bold text-slate-700 mt-0.5">{nameValue}</p>
                </div>
                <div>
                  <span className="text-[9px] font-bold text-slate-400 uppercase">Status</span>
                  <p className="font-bold text-slate-700 mt-0.5">{statusValue}</p>
                </div>
                <div>
                  <span className="text-[9px] font-bold text-slate-400 uppercase">Email</span>
                  <p className="font-bold text-slate-700 mt-0.5">{emailValue}</p>
                </div>
                <div>
                  <span className="text-[9px] font-bold text-slate-400 uppercase">Mobile</span>
                  <p className="font-bold text-slate-700 mt-0.5">{mobileValue}</p>
                </div>
                <div>
                  <span className="text-[9px] font-bold text-slate-400 uppercase">City</span>
                  <p className="font-bold text-slate-700 mt-0.5">{cityValue}, {stateValue}</p>
                </div>
                <div>
                  <span className="text-[9px] font-bold text-slate-400 uppercase">Map Location</span>
                  <p className="font-bold text-slate-700 mt-0.5 truncate">{detectedLocation ? `${detectedLocation.lat.toFixed(4)}° N, ${detectedLocation.lng.toFixed(4)}° E • ${detectedLocation.region}` : (googleMapUrlValue || "Auto-detected by City")}</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer Controls */}
        <div className="flex items-center justify-between border-t border-slate-100 px-6 py-4 flex-shrink-0 bg-slate-50/50">
          {/* Left Buttons: Back & Cancel */}
          <div className="flex gap-2">
            {currentStep > 0 ? (
              <button
                type="button"
                onClick={handleBack}
                className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-all outline-none border-none"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Back</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onViewChange("branches-all")}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-all outline-none border-none"
              >
                Cancel
              </button>
            )}
          </div>

          {/* Right Buttons: Save options / Next / Submit */}
          <div className="flex gap-2">
            {/* Save & Create Admin shortcut visible only on Review (last) step */}

            {currentStep < steps.length - 1 ? (
              <button
                type="button"
                onClick={handleNext}
                className="flex items-center gap-1 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 transition-all shadow shadow-indigo-500/10 outline-none"
              >
                <span>Save & Next</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSaveAndCreateAdmin}
                  className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-indigo-600 hover:bg-slate-50 hover:border-slate-300 transition-all shadow-sm disabled:opacity-50"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Save & Create Admin</span>
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSubmit(onSubmitForm)}
                  className="flex items-center gap-1 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 transition-all shadow shadow-indigo-500/10 outline-none disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <div className="h-3.5 w-3.5 border-2 border-t-transparent border-white rounded-full animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      <span>Submit Branch</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
