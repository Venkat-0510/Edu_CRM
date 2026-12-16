"use client";

import React, { useState, useEffect } from "react";
import {
  Building2,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  ShieldCheck,
  Calendar,
  CreditCard,
  UserCheck,
  Building,
  KeyRound,
  Copy,
  Check,
  X,
  Layers,
  AlertCircle
} from "lucide-react";
import { toast } from "sonner";
import { useCRMStore } from "@/store/use-crm-store";

interface OnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function CrafzioOnboardingWizardModal({ isOpen, onClose, onSuccess }: OnboardingModalProps) {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [plans, setPlans] = useState<any[]>([]);

  // Form State
  const [orgData, setOrgData] = useState({
    organizationName: "",
    organizationCode: "",
    organizationType: "Autonomous College",
    contactPerson: "",
    email: "",
    mobile: "",
    logo: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
  });

  const [selectedPlanId, setSelectedPlanId] = useState("");
  const [selectedPlan, setSelectedPlan] = useState<any>(null);

  const [subscriptionData, setSubscriptionData] = useState({
    billingCycle: "Annual",
    startDate: new Date().toISOString().split("T")[0],
    endDate: new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString().split("T")[0],
    amount: "45000",
  });

  const [adminData, setAdminData] = useState({
    adminName: "",
    adminEmail: "",
    adminMobile: "",
    adminUsername: "",
    adminTemporaryPassword: "",
  });

  const [createInitialBranch, setCreateInitialBranch] = useState(false);
  const [branchData, setBranchData] = useState({
    initialBranchName: "",
    initialBranchCode: "",
    isDefaultIntegrationBranch: true,
  });

  const [createdResult, setCreatedResult] = useState<any>(null);

  const resetFormState = () => {
    setStep(1);
    setOrgData({
      organizationName: "",
      organizationCode: "",
      organizationType: "Autonomous College",
      contactPerson: "",
      email: "",
      mobile: "",
      logo: "",
      address: "",
      city: "",
      state: "",
      pincode: "",
    });
    setSubscriptionData({
      billingCycle: "Annual",
      startDate: new Date().toISOString().split("T")[0],
      endDate: new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString().split("T")[0],
      amount: "45000",
    });
    setAdminData({
      adminName: "",
      adminEmail: "",
      adminMobile: "",
      adminUsername: "",
      adminTemporaryPassword: "",
    });
    setCreateInitialBranch(false);
    setBranchData({
      initialBranchName: "",
      initialBranchCode: "",
      isDefaultIntegrationBranch: true,
    });
    setCreatedResult(null);
    setLoading(false);
    setCopied(false);
  };

  const handleCloseModal = () => {
    resetFormState();
    onClose();
  };

  useEffect(() => {
    if (isOpen) {
      resetFormState();
      fetchPlans();
    }
  }, [isOpen]);

  const fetchPlans = async () => {
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/crafzio/plans`, { headers }).catch(() => null);
      if (res && res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          setPlans(json.data);
          if (json.data.length > 0) {
            const prof = json.data.find((p: any) => p.name === "Professional") || json.data[0];
            setSelectedPlanId(prof.id);
            setSelectedPlan(prof);
            setSubscriptionData((prev) => ({ ...prev, amount: String(prof.price) }));
          }
        }
      }
    } catch (e) {
      console.warn("Fetch plans failed:", e);
    }
  };

  if (!isOpen) return null;

  const handleNextStep1 = () => {
    if (!orgData.organizationName.trim()) {
      toast.error("Please enter Organization Name");
      return;
    }
    if (!orgData.organizationCode.trim()) {
      toast.error("Please enter Organization Code (e.g. ABC001)");
      return;
    }
    if (!orgData.contactPerson.trim()) {
      toast.error("Please enter Contact Person Name");
      return;
    }
    if (!orgData.email.trim()) {
      toast.error("Please enter Organization Email");
      return;
    }

    // Auto-prefill Admin and Branch if empty
    if (!adminData.adminName) setAdminData((prev) => ({ ...prev, adminName: orgData.contactPerson }));
    if (!adminData.adminEmail) setAdminData((prev) => ({ ...prev, adminEmail: orgData.email }));
    if (!adminData.adminUsername) setAdminData((prev) => ({ ...prev, adminUsername: `${orgData.organizationCode.toLowerCase()}_admin` }));
    if (!adminData.adminTemporaryPassword) setAdminData((prev) => ({ ...prev, adminTemporaryPassword: `Pass@${orgData.organizationCode}2026` }));
    if (!branchData.initialBranchName) setBranchData((prev) => ({ ...prev, initialBranchName: `${orgData.organizationName} Main Campus` }));
    if (!branchData.initialBranchCode) setBranchData((prev) => ({ ...prev, initialBranchCode: `${orgData.organizationCode}-MAIN` }));

    setStep(2);
  };

  const handleSelectPlan = (plan: any) => {
    setSelectedPlanId(plan.id);
    setSelectedPlan(plan);
    setSubscriptionData((prev) => ({ ...prev, amount: String(plan.price) }));
  };

  const handleNextStep2 = () => {
    if (!selectedPlanId) {
      toast.error("Please select a Subscription Plan");
      return;
    }
    setStep(3);
  };

  const handleNextStep3 = () => {
    setStep(4);
  };

  const handleNextStep4 = () => {
    if (!adminData.adminName.trim()) {
      toast.error("Please enter Organization Admin Name");
      return;
    }
    if (!adminData.adminEmail.trim()) {
      toast.error("Please enter Organization Admin Email");
      return;
    }
    if (!adminData.adminUsername.trim()) {
      toast.error("Please enter Organization Admin Username");
      return;
    }
    if (!adminData.adminTemporaryPassword.trim()) {
      toast.error("Please enter Temporary Password");
      return;
    }

    if (!branchData.initialBranchName) {
      const code = (orgData.organizationCode || orgData.organizationName.substring(0, 3)).toUpperCase();
      setBranchData({
        initialBranchName: `${orgData.organizationName} Main Campus`,
        initialBranchCode: `${code}-MAIN`,
        isDefaultIntegrationBranch: true,
      });
    }

    setStep(5);
  };

  const handleNextStep5 = () => {
    if (createInitialBranch) {
      if (!branchData.initialBranchName.trim()) {
        toast.error("Please enter Initial Branch Name or uncheck branch creation");
        return;
      }
      if (!branchData.initialBranchCode.trim()) {
        toast.error("Please enter Initial Branch Code or uncheck branch creation");
        return;
      }
    }
    setStep(6);
  };

  const handleActivateOrganization = async () => {
    setLoading(true);
    try {
      const payload = {
        organizationName: orgData.organizationName,
        organizationCode: orgData.organizationCode.toUpperCase().trim(),
        organizationType: orgData.organizationType,
        contactPerson: orgData.contactPerson,
        email: orgData.email,
        mobile: orgData.mobile,
        logo: orgData.logo || null,
        address: orgData.address,
        city: orgData.city,
        state: orgData.state,
        pincode: orgData.pincode,
        planId: selectedPlanId,
        billingCycle: subscriptionData.billingCycle,
        startDate: subscriptionData.startDate,
        endDate: subscriptionData.endDate,
        adminName: adminData.adminName,
        adminEmail: adminData.adminEmail,
        adminMobile: adminData.adminMobile || orgData.mobile,
        adminUsername: adminData.adminUsername,
        adminTemporaryPassword: adminData.adminTemporaryPassword,
        createBranch: createInitialBranch,
        ...(createInitialBranch ? {
          initialBranchName: branchData.initialBranchName,
          initialBranchCode: branchData.initialBranchCode.toUpperCase().trim(),
          isDefaultIntegrationBranch: branchData.isDefaultIntegrationBranch,
        } : {}),
      };

      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/crafzio/organizations/onboard`, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          setCreatedResult(json.data);
          setStep(7);
          toast.success(`Organization ${orgData.organizationName} activated!`);
          onSuccess();
        }
      } else {
        const err = await res.json().catch(() => ({}));
        let errMsg = "Failed to onboard organization";
        if (typeof err.message === "string") {
          errMsg = err.message;
        } else if (Array.isArray(err.message) && err.message.length > 0) {
          errMsg = err.message[0];
        } else if (typeof err.error === "string") {
          errMsg = err.error;
        }
        toast.error(errMsg);
      }
    } catch (e: any) {
      toast.error(e.message || "Connection error while onboarding organization");
    } finally {
      setLoading(false);
    }
  };

  const handleCopyCredentials = () => {
    if (!createdResult?.adminCredentials) return;
    const text = `CRAFZIO CRM PLATFORM - ORGANIZATION ADMIN CREDENTIALS\nOrganization: ${createdResult.adminCredentials.organization}\nAdmin Name: ${createdResult.adminCredentials.name}\nEmail: ${createdResult.adminCredentials.email}\nUsername: ${createdResult.adminCredentials.username}\nTemporary Password: ${createdResult.adminCredentials.temporaryPassword}\nLogin Portal: http://localhost:3000`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success("Admin Credentials copied to clipboard!");
    setTimeout(() => setCopied(false), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-4xl rounded-3xl bg-white shadow-2xl border border-slate-100 overflow-hidden flex flex-col my-8">

        {/* Modal Header */}
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-950 p-6 text-white relative">
          <button
            onClick={handleCloseModal}
            className="absolute top-5 right-5 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-3 mb-2">
            <div className="h-10 w-10 rounded-2xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center">
              <Building2 className="h-5 w-5 text-indigo-400" />
            </div>
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-indigo-400">
                Crafzio Platform Administration
              </span>
              <h2 className="text-xl font-bold tracking-tight">Organization Guided Onboarding</h2>
            </div>
          </div>

          {/* Stepper Progress Bar */}
          <div className="mt-5 grid grid-cols-7 gap-1.5 pt-3 border-t border-white/10">
            {[
              { num: 1, label: "Organization" },
              { num: 2, label: "Plan" },
              { num: 3, label: "Subscription" },
              { num: 4, label: "Admin User" },
              { num: 5, label: "Initial Branch" },
              { num: 6, label: "Review" },
              { num: 7, label: "Activation" },
            ].map((s) => (
              <div key={s.num} className="flex flex-col items-center gap-1">
                <div
                  className={`h-2 w-full rounded-full transition-all duration-300 ${
                    step === s.num
                      ? "bg-indigo-400 shadow-sm shadow-indigo-400/50"
                      : step > s.num
                      ? "bg-emerald-400"
                      : "bg-white/15"
                  }`}
                />
                <span
                  className={`text-[9px] font-bold tracking-tight ${
                    step === s.num ? "text-indigo-300" : step > s.num ? "text-emerald-300" : "text-white/40"
                  }`}
                >
                  {s.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 sm:p-8 max-h-[70vh] overflow-y-auto space-y-6 bg-slate-50/50">

          {/* STEP 1: ORGANIZATION INFORMATION */}
          {step === 1 && (
            <div className="space-y-5 animate-in fade-in duration-200">
              <div className="border-b border-slate-200 pb-3">
                <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-indigo-600" />
                  <span>Step 1: Organization Primary Details</span>
                </h3>
                <p className="text-xs text-slate-500 font-medium">Enter the customer institution/college organization profile.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 uppercase">Organization Name *</label>
                  <input
                    type="text"
                    placeholder="e.g. ABC College of Engineering"
                    value={orgData.organizationName}
                    onChange={(e) => setOrgData({ ...orgData, organizationName: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 uppercase">Organization Code *</label>
                  <input
                    type="text"
                    placeholder="e.g. ABC001"
                    value={orgData.organizationCode}
                    onChange={(e) => setOrgData({ ...orgData, organizationCode: e.target.value.toUpperCase() })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-800 font-bold uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 uppercase">Organization Type</label>
                  <select
                    value={orgData.organizationType}
                    onChange={(e) => setOrgData({ ...orgData, organizationType: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  >
                    <option value="Education Group">Education Group / Trust</option>
                    <option value="Autonomous College">Autonomous College</option>
                    <option value="Deemed University">Deemed University</option>
                    <option value="Degree College">Degree College</option>
                    <option value="Institute">Professional Institute</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 uppercase">Contact Person Name *</label>
                  <input
                    type="text"
                    placeholder="e.g. John Mathew"
                    value={orgData.contactPerson}
                    onChange={(e) => setOrgData({ ...orgData, contactPerson: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 uppercase">Contact Email *</label>
                  <input
                    type="email"
                    placeholder="e.g. admin@abccollege.edu.in"
                    value={orgData.email}
                    onChange={(e) => setOrgData({ ...orgData, email: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 uppercase">Contact Mobile *</label>
                  <input
                    type="text"
                    placeholder="e.g. 9876543210"
                    value={orgData.mobile}
                    onChange={(e) => setOrgData({ ...orgData, mobile: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                {/* ORGANIZATION LOGO UPLOAD & PREVIEW */}
                <div className="space-y-1 sm:col-span-2 p-3.5 bg-slate-50/80 border border-slate-200/80 rounded-2xl flex flex-col sm:flex-row items-center gap-4">
                  <div className="flex-shrink-0 h-16 w-16 rounded-2xl bg-white border border-slate-200 flex items-center justify-center overflow-hidden shadow-sm">
                    {orgData.logo ? (
                      <img src={orgData.logo} alt="Logo preview" className="h-full w-full object-contain p-1" />
                    ) : (
                      <Building2 className="h-7 w-7 text-indigo-500/60" />
                    )}
                  </div>
                  <div className="flex-1 w-full space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-extrabold text-slate-800 uppercase">
                        Organization Logo (Upload File or Image URL)
                      </label>
                      {orgData.logo && (
                        <button
                          type="button"
                          onClick={() => setOrgData({ ...orgData, logo: "" })}
                          className="text-[10px] text-rose-600 font-bold hover:underline cursor-pointer"
                        >
                          Remove Logo
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Paste image URL (https://...) or upload file ->"
                        value={orgData.logo}
                        onChange={(e) => setOrgData({ ...orgData, logo: e.target.value })}
                        className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      />
                      <label className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer transition-colors flex-shrink-0 shadow-sm shadow-indigo-600/20">
                        Upload File
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const reader = new FileReader();
                              reader.onloadend = () => {
                                setOrgData({ ...orgData, logo: reader.result as string });
                              };
                              reader.readAsDataURL(file);
                            }
                          }}
                        />
                      </label>
                    </div>
                  </div>
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <label className="text-[11px] font-bold text-slate-600 uppercase">Address</label>
                  <input
                    type="text"
                    placeholder="Campus Address Line 1"
                    value={orgData.address}
                    onChange={(e) => setOrgData({ ...orgData, address: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 uppercase">City</label>
                  <input
                    type="text"
                    placeholder="e.g. Bangalore"
                    value={orgData.city}
                    onChange={(e) => setOrgData({ ...orgData, city: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 uppercase">State</label>
                  <input
                    type="text"
                    placeholder="e.g. Karnataka"
                    value={orgData.state}
                    onChange={(e) => setOrgData({ ...orgData, state: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: SUBSCRIPTION PLAN */}
          {step === 2 && (
            <div className="space-y-5 animate-in fade-in duration-200">
              <div className="border-b border-slate-200 pb-3">
                <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                  <Layers className="h-5 w-5 text-indigo-600" />
                  <span>Step 2: Select SaaS Subscription Plan</span>
                </h3>
                <p className="text-xs text-slate-500 font-medium">Choose a plan based on campus size, branches, and user quota.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {plans.map((p) => {
                  const isSelected = selectedPlanId === p.id;
                  return (
                    <div
                      key={p.id}
                      onClick={() => handleSelectPlan(p)}
                      className={`relative cursor-pointer rounded-2xl border p-5 transition-all duration-200 flex flex-col justify-between ${
                        isSelected
                          ? "border-indigo-600 bg-indigo-50/50 shadow-md ring-2 ring-indigo-500/20"
                          : "border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm"
                      }`}
                    >
                      {isSelected && (
                        <div className="absolute top-3 right-3 h-6 w-6 rounded-full bg-indigo-600 text-white flex items-center justify-center">
                          <Check className="h-4 w-4" />
                        </div>
                      )}

                      <div className="space-y-3">
                        <span className="text-[10px] font-black uppercase tracking-wider text-indigo-600 bg-indigo-100/80 px-2.5 py-1 rounded-md">
                          {p.name}
                        </span>
                        <div>
                          <div className="text-2xl font-black text-slate-900">
                            ₹{Number(p.price).toLocaleString("en-IN")}
                            <span className="text-xs font-semibold text-slate-400">/{p.billingCycle.toLowerCase()}</span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-1">{p.description}</p>
                        </div>

                        <div className="space-y-1.5 pt-2 border-t border-slate-100 text-xs font-semibold text-slate-700">
                          <div className="flex justify-between">
                            <span className="text-slate-400">Max Branches:</span>
                            <span className="font-bold text-slate-800">{p.maxBranches}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-400">Max Users:</span>
                            <span className="font-bold text-slate-800">{p.maxUsers}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-400">Lead Entry Users:</span>
                            <span className="font-bold text-slate-800">{p.maxLeadEntryUsers}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-400">Lead Quota:</span>
                            <span className="font-bold text-slate-800">{Number(p.maxLeads).toLocaleString()}</span>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-100">
                        <button
                          type="button"
                          className={`w-full py-2 rounded-xl text-xs font-bold transition-colors ${
                            isSelected ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                          }`}
                        >
                          {isSelected ? "Selected Plan" : "Choose Plan"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 3: SUBSCRIPTION PERIOD */}
          {step === 3 && (
            <div className="space-y-5 animate-in fade-in duration-200">
              <div className="border-b border-slate-200 pb-3">
                <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-indigo-600" />
                  <span>Step 3: Subscription Period & Billing</span>
                </h3>
                <p className="text-xs text-slate-500 font-medium">Set subscription active period, cycle, and agreed contract amount.</p>
              </div>

              <div className="rounded-2xl border border-indigo-100 bg-indigo-50/40 p-4 flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold">
                  {selectedPlan?.name?.[0] || "P"}
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900">{selectedPlan?.name} Plan</h4>
                  <p className="text-xs text-slate-500">Max {selectedPlan?.maxBranches} Branches • {selectedPlan?.maxUsers} Users • {Number(selectedPlan?.maxLeads).toLocaleString()} Leads</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 uppercase">Billing Cycle</label>
                  <select
                    value={subscriptionData.billingCycle}
                    onChange={(e) => setSubscriptionData({ ...subscriptionData, billingCycle: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  >
                    <option value="Annual">Annual (Yearly)</option>
                    <option value="Monthly">Monthly</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 uppercase">Subscription Amount (₹)</label>
                  <input
                    type="number"
                    value={subscriptionData.amount}
                    onChange={(e) => setSubscriptionData({ ...subscriptionData, amount: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-800 font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 uppercase">Start Date</label>
                  <input
                    type="date"
                    value={subscriptionData.startDate}
                    onChange={(e) => setSubscriptionData({ ...subscriptionData, startDate: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 uppercase">Expiry Date</label>
                  <input
                    type="date"
                    value={subscriptionData.endDate}
                    onChange={(e) => setSubscriptionData({ ...subscriptionData, endDate: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: CREATE ORGANIZATION ADMIN */}
          {step === 4 && (
            <div className="space-y-5 animate-in fade-in duration-200">
              <div className="border-b border-slate-200 pb-3">
                <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                  <UserCheck className="h-5 w-5 text-indigo-600" />
                  <span>Step 4: Create Initial Organization Administrator</span>
                </h3>
                <p className="text-xs text-slate-500 font-medium">Create the administrator account for {orgData.organizationName}. Admin will manage own org branches & CRM.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 uppercase">Admin Full Name *</label>
                  <input
                    type="text"
                    placeholder="e.g. John Mathew"
                    value={adminData.adminName}
                    onChange={(e) => setAdminData({ ...adminData, adminName: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 uppercase">Admin Email *</label>
                  <input
                    type="email"
                    placeholder="e.g. john@abccollege.edu.in"
                    value={adminData.adminEmail}
                    onChange={(e) => setAdminData({ ...adminData, adminEmail: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 uppercase">Admin Username *</label>
                  <input
                    type="text"
                    placeholder="e.g. abc_admin"
                    value={adminData.adminUsername}
                    onChange={(e) => setAdminData({ ...adminData, adminUsername: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-800 font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 uppercase">Temporary Password *</label>
                  <input
                    type="text"
                    placeholder="e.g. Pass@12345"
                    value={adminData.adminTemporaryPassword}
                    onChange={(e) => setAdminData({ ...adminData, adminTemporaryPassword: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-800 font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <label className="text-[11px] font-bold text-slate-600 uppercase">Assigned Organization</label>
                  <div className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-xs text-slate-700 font-bold flex items-center justify-between">
                    <span>{orgData.organizationName} ({orgData.organizationCode})</span>
                    <span className="text-[10px] text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">Auto-Linked</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 5: INITIAL BRANCH (OPTIONAL) */}
          {step === 5 && (
            <div className="space-y-5 animate-in fade-in duration-200">
              <div className="border-b border-slate-200 pb-3">
                <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                  <Building className="h-5 w-5 text-indigo-600" />
                  <span>Step 5: Primary Branch Setup (Optional)</span>
                </h3>
                <p className="text-xs text-slate-500 font-medium">Branch creation is optional during Crafzio onboarding. Organization Super Admin can create branches after logging in.</p>
              </div>

              <div className="p-3.5 rounded-2xl bg-indigo-50/60 border border-indigo-100 text-xs space-y-1">
                <div className="font-extrabold text-indigo-900 flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-indigo-600" />
                  <span>Organization Super Admin Ownership</span>
                </div>
                <p className="text-slate-600 leading-relaxed font-medium">
                  Crafzio provisions the organization profile and Super Admin account. Creating a branch now is completely optional.
                </p>
              </div>

              <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/80 space-y-3">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={createInitialBranch}
                    onChange={(e) => setCreateInitialBranch(e.target.checked)}
                    className="h-4.5 w-4.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                  />
                  <div>
                    <span className="font-extrabold text-slate-900 text-xs">Create an Initial Branch Now (Optional)</span>
                    <p className="text-[11px] text-slate-500 font-medium">Leave unchecked if you want the organization to start without any initial branches.</p>
                  </div>
                </label>

                {createInitialBranch ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-200">
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-600 uppercase">Initial Branch Name *</label>
                      <input
                        type="text"
                        placeholder="e.g. ABC College Main Campus"
                        value={branchData.initialBranchName}
                        onChange={(e) => setBranchData({ ...branchData, initialBranchName: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-600 uppercase">Initial Branch Code *</label>
                      <input
                        type="text"
                        placeholder="e.g. ABC-MAIN"
                        value={branchData.initialBranchCode}
                        onChange={(e) => setBranchData({ ...branchData, initialBranchCode: e.target.value.toUpperCase() })}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-800 font-bold uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      />
                    </div>
                    <div className="col-span-1 sm:col-span-2 pt-1">
                      <label className="flex items-center gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={branchData.isDefaultIntegrationBranch}
                          onChange={(e) => setBranchData({ ...branchData, isDefaultIntegrationBranch: e.target.checked })}
                          className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                        <span className="text-xs font-semibold text-slate-700">Use this branch as the default branch for external lead integrations</span>
                      </label>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-amber-600 flex-shrink-0" />
                    <span>Branch creation skipped. The Organization Super Admin will create and manage all branches after logging into the CRM.</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 6: REVIEW & SUMMARY */}
          {step === 6 && (
            <div className="space-y-5 animate-in fade-in duration-200">
              <div className="border-b border-slate-200 pb-3">
                <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-indigo-600" />
                  <span>Step 6: Review & Final Confirmation</span>
                </h3>
                <p className="text-xs text-slate-500 font-medium">Review the complete onboarding summary before activating the organization.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                {/* Org Summary */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
                  <h4 className="font-extrabold text-slate-800 border-b border-slate-100 pb-2 uppercase tracking-wider text-[11px] text-indigo-600">
                    Organization Info
                  </h4>
                  <div className="flex justify-between"><span className="text-slate-400">Name:</span> <span className="font-bold text-slate-800">{orgData.organizationName}</span></div>
                  <div className="flex justify-between"><span className="text-slate-400">Code:</span> <span className="font-bold text-slate-800">{orgData.organizationCode}</span></div>
                  <div className="flex justify-between"><span className="text-slate-400">Contact Person:</span> <span className="font-bold text-slate-800">{orgData.contactPerson}</span></div>
                  <div className="flex justify-between"><span className="text-slate-400">Email:</span> <span className="font-bold text-slate-800">{orgData.email}</span></div>
                </div>

                {/* Plan & Subscription */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
                  <h4 className="font-extrabold text-slate-800 border-b border-slate-100 pb-2 uppercase tracking-wider text-[11px] text-indigo-600">
                    Subscription Plan
                  </h4>
                  <div className="flex justify-between"><span className="text-slate-400">Plan:</span> <span className="font-bold text-indigo-600">{selectedPlan?.name}</span></div>
                  <div className="flex justify-between"><span className="text-slate-400">Amount:</span> <span className="font-bold text-slate-800">₹{Number(subscriptionData.amount).toLocaleString("en-IN")}</span></div>
                  <div className="flex justify-between"><span className="text-slate-400">Period:</span> <span className="font-bold text-slate-800">{subscriptionData.startDate} to {subscriptionData.endDate}</span></div>
                  <div className="flex justify-between"><span className="text-slate-400">Billing:</span> <span className="font-bold text-slate-800">{subscriptionData.billingCycle}</span></div>
                </div>

                {/* Org Admin Summary */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
                  <h4 className="font-extrabold text-slate-800 border-b border-slate-100 pb-2 uppercase tracking-wider text-[11px] text-indigo-600">
                    Organization Admin
                  </h4>
                  <div className="flex justify-between"><span className="text-slate-400">Admin Name:</span> <span className="font-bold text-slate-800">{adminData.adminName}</span></div>
                  <div className="flex justify-between"><span className="text-slate-400">Admin Email:</span> <span className="font-bold text-slate-800">{adminData.adminEmail}</span></div>
                  <div className="flex justify-between"><span className="text-slate-400">Username:</span> <span className="font-bold text-slate-800">{adminData.adminUsername}</span></div>
                  <div className="flex justify-between"><span className="text-slate-400">Password:</span> <span className="font-bold text-slate-800">••••••••</span></div>
                </div>

                {/* Initial Branch Summary */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
                  <h4 className="font-extrabold text-slate-800 border-b border-slate-100 pb-2 uppercase tracking-wider text-[11px] text-indigo-600">
                    Initial Branch
                  </h4>
                  <div className="flex justify-between"><span className="text-slate-400">Branch Name:</span> <span className="font-bold text-slate-800">{branchData.initialBranchName}</span></div>
                  <div className="flex justify-between"><span className="text-slate-400">Branch Code:</span> <span className="font-bold text-slate-800">{branchData.initialBranchCode}</span></div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 7: ACTIVATION & CREDENTIALS DISPLAY */}
          {step === 7 && createdResult && (
            <div className="space-y-5 text-center animate-in zoom-in-95 duration-300">
              <div className="mx-auto h-16 w-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-500/10">
                <CheckCircle2 className="h-10 w-10" />
              </div>

              <div className="space-y-1">
                <h3 className="text-xl font-black text-slate-900">Organization Created & Activated Successfully!</h3>
                <p className="text-xs text-slate-500 font-medium">
                  {createdResult.organization?.organizationName || orgData.organizationName} is now initialized with a completely clean CRM environment.
                </p>
              </div>

              {/* Clean Initial Tenant Metrics */}
              <div className="mx-auto max-w-md grid grid-cols-5 gap-2 text-center bg-slate-100/80 p-3 rounded-2xl border border-slate-200/80">
                <div>
                  <div className="text-base font-black text-slate-900">{createdResult.stats?.branchesCount ?? (createInitialBranch ? 1 : 0)}</div>
                  <div className="text-[9px] font-bold text-slate-400 uppercase">Branches</div>
                </div>
                <div>
                  <div className="text-base font-black text-slate-900">{createdResult.stats?.usersCount ?? (adminData.adminEmail ? 1 : 0)}</div>
                  <div className="text-[9px] font-bold text-slate-400 uppercase">Users</div>
                </div>
                <div>
                  <div className="text-base font-black text-indigo-600">0</div>
                  <div className="text-[9px] font-bold text-slate-400 uppercase">Leads</div>
                </div>
                <div>
                  <div className="text-base font-black text-emerald-600">0</div>
                  <div className="text-[9px] font-bold text-slate-400 uppercase">Students</div>
                </div>
                <div>
                  <div className="text-base font-black text-teal-600">0</div>
                  <div className="text-[9px] font-bold text-slate-400 uppercase">Admissions</div>
                </div>
              </div>

              {/* Action Buttons: [Complete Setup], [Manage Organization], [Go to CRM] */}
              <div className="mx-auto max-w-md pt-2 flex flex-col sm:flex-row items-center justify-center gap-2">
                <button
                  onClick={() => {
                    useCRMStore.getState().switchToOrganizationContext({
                      id: createdResult.organization?.id || "",
                      name: createdResult.organization?.organizationName || orgData.organizationName,
                      code: createdResult.organization?.organizationCode || orgData.organizationCode,
                    });
                    toast.success(`Switched to ${orgData.organizationName} CRM Context!`);
                    handleCloseModal();
                  }}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-md shadow-emerald-600/20 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ArrowRight className="h-4 w-4" />
                  <span>Go to CRM</span>
                </button>

                <button
                  onClick={() => {
                    handleCloseModal();
                    onSuccess();
                  }}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold shadow-md shadow-indigo-600/20 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Building2 className="h-4 w-4" />
                  <span>Manage Organization</span>
                </button>

                <button
                  onClick={() => setStep(1)}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
                >
                  <span>Complete Setup</span>
                </button>
              </div>

              {/* Credentials Box (if admin user created) */}
              {createdResult.adminCredentials && (
                <div className="mx-auto max-w-md rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5 text-left space-y-3 font-mono text-xs text-slate-800 shadow-sm mt-3">
                  <div className="flex items-center justify-between border-b border-emerald-200/60 pb-2">
                    <span className="font-extrabold text-emerald-800 font-sans uppercase tracking-wider text-[11px]">
                      Admin Login Credentials
                    </span>
                    <button
                      onClick={handleCopyCredentials}
                      className="flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:text-indigo-800 font-sans cursor-pointer"
                    >
                      {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                      <span>{copied ? "Copied" : "Copy Credentials"}</span>
                    </button>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-slate-500 font-sans">Organization:</span>
                    <span className="font-bold">{createdResult.adminCredentials?.organization}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 font-sans">Admin User:</span>
                    <span className="font-bold">{createdResult.adminCredentials?.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 font-sans">Email:</span>
                    <span className="font-bold">{createdResult.adminCredentials?.email}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 font-sans">Username:</span>
                    <span className="font-bold text-indigo-700">{createdResult.adminCredentials?.username}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 font-sans">Temporary Password:</span>
                    <span className="font-bold text-emerald-700">{createdResult.adminCredentials?.temporaryPassword}</span>
                  </div>
                </div>
              )}
            </div>
          )}

        </div>

        {/* Modal Footer Controls */}
        <div className="p-4 sm:px-8 border-t border-slate-100 bg-white flex justify-between items-center">
          {step > 1 && step < 7 ? (
            <button
              onClick={() => setStep(step - 1)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back</span>
            </button>
          ) : (
            <div />
          )}

          {step === 1 && (
            <button
              onClick={handleNextStep1}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md shadow-indigo-600/20 transition-all cursor-pointer ml-auto"
            >
              <span>Next: Select Plan</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}

          {step === 2 && (
            <button
              onClick={handleNextStep2}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
            >
              <span>Next: Subscription Period</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}

          {step === 3 && (
            <button
              onClick={handleNextStep3}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
            >
              <span>Next: Create Admin</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}

          {step === 4 && (
            <button
              onClick={handleNextStep4}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
            >
              <span>Next: Initial Branch</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}

          {step === 5 && (
            <button
              onClick={handleNextStep5}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
            >
              <span>Next: Review & Confirm</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}

          {step === 6 && (
            <button
              onClick={handleActivateOrganization}
              disabled={loading}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-extrabold shadow-lg shadow-emerald-600/20 transition-all disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <span>Activating Organization...</span>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Activate Organization</span>
                </>
              )}
            </button>
          )}

          {step === 7 && (
            <button
              onClick={handleCloseModal}
              className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-md cursor-pointer ml-auto"
            >
              <span>Done & Close</span>
            </button>
          )}
        </div>

      </div>
    </div>
  );
}
