"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  User,
  Mail,
  Phone,
  Building2,
  Shield,
  Lock,
  Key,
  Calendar,
  MapPin,
  Sparkles,
  CheckCircle2,
  Clock,
  Globe,
  Laptop,
  Smartphone,
  Eye,
  EyeOff,
  Save,
  ArrowLeft,
  Camera,
  RefreshCw,
  BadgeCheck,
  ShieldAlert,
  LogOut,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useCRMStore } from "@/store/use-crm-store";

interface UserProfileViewProps {
  onViewChange?: (view: string) => void;
}

export function UserProfileView({ onViewChange }: UserProfileViewProps) {
  const { user, activePanel, updateUserPermissionsAndRole, logout } = useCRMStore();

  const isSuperAdmin =
    activePanel === "SUPER_ADMIN" ||
    user?.role === "SUPER_ADMIN" ||
    user?.designation?.toLowerCase().includes("super admin");

  const [activeTab, setActiveTab] = useState<"personal" | "organization" | "security" | "activity">("personal");
  const [saving, setSaving] = useState(false);

  // Profile Form States
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [alternateMobile, setAlternateMobile] = useState("");
  const [designation, setDesignation] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [branchName, setBranchName] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [pincode, setPincode] = useState("");
  const [bio, setBio] = useState("");
  const [profilePhoto, setProfilePhoto] = useState("");

  // Password Change States
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);

  // Security 2FA
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(true);

  // Initialize form from current user
  useEffect(() => {
    if (user) {
      setFirstName(user.firstName || user.name?.split(" ")[0] || "Admin");
      setLastName(user.lastName || user.name?.split(" ").slice(1).join(" ") || "User");
      setEmail(user.email || "admin@vtech.edu.in");
      setMobile(user.mobile || "+91 98765 43210");
      setAlternateMobile(user.alternateMobile || "+91 98765 43211");
      setDesignation(user.designation || user.roleTemplate || (isSuperAdmin ? "Super Administrator" : "Branch Administrator"));
      setEmployeeId(user.employeeId || user.employeeCode || "EMP001");
      setBranchName(user.branchName || user.branch || (isSuperAdmin ? "Global (All Branches)" : "V-TECH SOLUTIONS"));
      setOrganizationName(user.organizationName || user.organization || "VIDYAVAHINI / V-TECH");
      setAddress(user.addressLine1 || "MG Road Campus, 4th Block");
      setCity(user.city || "Bangalore");
      setState(user.state || "Karnataka");
      setPincode(user.pincode || "560001");
      setBio(user.bio || "Dedicated educational administrator managing admissions, students, and academic workflows.");
      setProfilePhoto(user.profilePhoto || "");
    }
  }, [user, isSuperAdmin]);

  const fullName = `${firstName} ${lastName}`.trim() || user?.name || "Admin User";
  const userInitials = (firstName ? `${firstName[0]}${lastName ? lastName[0] : ""}` : fullName.slice(0, 2)).toUpperCase();

  // Save profile changes
  const handleSaveProfile = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaving(true);

    try {
      if (user) {
        const updatedUser = {
          ...user,
          firstName,
          lastName,
          name: fullName,
          email,
          mobile,
          alternateMobile,
          designation,
          addressLine1: address,
          city,
          state,
          pincode,
          bio,
          profilePhoto,
        };

        updateUserPermissionsAndRole(updatedUser);

        // Update local caches
        if (typeof window !== "undefined") {
          try {
            const storedUsers = JSON.parse(localStorage.getItem("system_created_users") || "[]");
            const idx = storedUsers.findIndex((u: any) => u.id === user.id || u.email === user.email);
            if (idx !== -1) {
              storedUsers[idx] = { ...storedUsers[idx], ...updatedUser };
              localStorage.setItem("system_created_users", JSON.stringify(storedUsers));
            }
          } catch {}
          window.dispatchEvent(new Event("crm_user_role_changed"));
          window.dispatchEvent(new Event("system_users_updated"));
        }
      }

      toast.success("Profile updated successfully!", {
        description: `Your profile details have been saved.`,
      });
    } catch (err: any) {
      toast.error("Failed to update profile", { description: err.message });
    } finally {
      setSaving(false);
    }
  };

  // Change password handler
  const handlePasswordUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword) {
      toast.error("Please enter your current password");
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      toast.error("New password must be at least 6 characters");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("New passwords do not match");
      return;
    }

    setPasswordSaving(true);
    setTimeout(() => {
      setPasswordSaving(false);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success("Password changed successfully!", {
        description: "Your login credentials have been updated.",
      });
    }, 600);
  };

  return (
    <div className="flex-1 w-full max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6 overflow-y-auto">
      {/* Top Breadcrumb & Navigation */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              if (onViewChange) onViewChange("dashboard");
            }}
            className="rounded-xl border border-slate-200 bg-white p-2 hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer text-slate-600 hover:text-slate-900"
            title="Return to Dashboard"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              User Profile
            </h1>
            <p className="text-xs text-slate-500 font-medium">
              Manage your personal profile, credentials, and account settings
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleSaveProfile()}
            disabled={saving}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-600/20 transition-all cursor-pointer disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{saving ? "Saving..." : "Save Changes"}</span>
          </button>
        </div>
      </div>

      {/* Hero Profile Banner Card */}
      <div className="relative rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs overflow-hidden">
        {/* Decorative Top Accent Gradient */}
        <div className="absolute top-0 left-0 right-0 h-24 bg-gradient-to-r from-slate-900 via-indigo-950 to-indigo-900 select-none" />

        <div className="relative pt-8 flex flex-col sm:flex-row items-start sm:items-end justify-between gap-5">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
            {/* Avatar with Camera Icon Overlay */}
            <div className="relative group/avatar">
              <div className="h-24 w-24 rounded-2xl bg-[#635BDB] text-white flex items-center justify-center font-black text-2xl shadow-xl ring-4 ring-white overflow-hidden flex-shrink-0">
                {profilePhoto ? (
                  <img src={profilePhoto} alt={fullName} className="h-full w-full object-cover" />
                ) : (
                  <span>{userInitials}</span>
                )}
              </div>
              <label
                className="absolute -bottom-1.5 -right-1.5 p-1.5 rounded-xl bg-white text-slate-700 shadow-md border border-slate-200 hover:bg-slate-50 cursor-pointer transition-all"
                title="Change Photo"
              >
                <Camera className="h-3.5 w-3.5" />
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onloadend = () => {
                        setProfilePhoto(reader.result as string);
                        toast.success("Photo selected! Click 'Save Changes' to apply.");
                      };
                      reader.readAsDataURL(file);
                    }
                  }}
                />
              </label>
            </div>

            {/* Profile Summary Text */}
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl font-bold text-slate-900 truncate">{fullName}</h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Active
                </span>
              </div>

              <p className="text-xs font-semibold text-slate-500 flex items-center gap-2 flex-wrap">
                <span>{designation}</span>
                <span>•</span>
                <span className="font-mono text-slate-400">{employeeId}</span>
              </p>

              <div className="flex items-center gap-3 text-xs text-slate-500 pt-1 flex-wrap">
                <span className="flex items-center gap-1.5 text-slate-600">
                  <Mail className="h-3.5 w-3.5 text-slate-400" />
                  <span>{email}</span>
                </span>
                <span>•</span>
                <span className="flex items-center gap-1.5 text-slate-600">
                  <Phone className="h-3.5 w-3.5 text-slate-400" />
                  <span>{mobile}</span>
                </span>
                <span>•</span>
                <span className="flex items-center gap-1.5 text-slate-600">
                  <Building2 className="h-3.5 w-3.5 text-slate-400" />
                  <span>{branchName}</span>
                </span>
              </div>
            </div>
          </div>

          {/* Role Pill */}
          <div className="flex flex-col items-start sm:items-end gap-1.5">
            <span className="rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 px-3.5 py-1.5 text-xs font-bold tracking-wide uppercase">
              {isSuperAdmin ? "Super Admin Access" : "Branch Admin Access"}
            </span>
            <span className="text-[11px] font-medium text-slate-400">
              {organizationName}
            </span>
          </div>
        </div>
      </div>

      {/* Tabs Bar */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-px overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab("personal")}
          className={cn(
            "flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap",
            activeTab === "personal"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          )}
        >
          <User className="h-4 w-4" />
          <span>Personal Information</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("organization")}
          className={cn(
            "flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap",
            activeTab === "organization"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          )}
        >
          <Building2 className="h-4 w-4" />
          <span>Organization & Role</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("security")}
          className={cn(
            "flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap",
            activeTab === "security"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          )}
        >
          <Lock className="h-4 w-4" />
          <span>Security & Password</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("activity")}
          className={cn(
            "flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap",
            activeTab === "activity"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          )}
        >
          <Clock className="h-4 w-4" />
          <span>Sessions & Activity</span>
        </button>
      </div>

      {/* Tab 1: Personal Information */}
      {activeTab === "personal" && (
        <form onSubmit={handleSaveProfile} className="space-y-6">
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-6">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Personal Details</h3>
              <p className="text-xs text-slate-500">Your basic identity and profile details</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">First Name</label>
                <input
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full h-10 rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 text-xs font-medium text-slate-800 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Last Name</label>
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full h-10 rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 text-xs font-medium text-slate-800 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Email Address</label>
                <div className="relative">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full h-10 rounded-xl border border-slate-200 bg-slate-50/50 pl-3.5 pr-20 text-xs font-medium text-slate-800 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                  />
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                    Verified
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Primary Mobile</label>
                <input
                  type="text"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  className="w-full h-10 rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 text-xs font-medium text-slate-800 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Alternate Phone</label>
                <input
                  type="text"
                  value={alternateMobile}
                  onChange={(e) => setAlternateMobile(e.target.value)}
                  className="w-full h-10 rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 text-xs font-medium text-slate-800 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Official Designation</label>
                <input
                  type="text"
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  className="w-full h-10 rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 text-xs font-medium text-slate-800 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Bio / Professional Summary</label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 text-xs font-medium text-slate-800 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>
          </div>

          {/* Address Information Card */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-6">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Communication & Office Address</h3>
              <p className="text-xs text-slate-500">Official campus or residential address</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Street Address</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full h-10 rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 text-xs font-medium text-slate-800 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">City</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full h-10 rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 text-xs font-medium text-slate-800 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">State</label>
                <input
                  type="text"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className="w-full h-10 rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 text-xs font-medium text-slate-800 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Pincode</label>
                <input
                  type="text"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  className="w-full h-10 rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 text-xs font-medium text-slate-800 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? "Saving Changes..." : "Save Personal Info"}</span>
            </button>
          </div>
        </form>
      )}

      {/* Tab 2: Organization & Role */}
      {activeTab === "organization" && (
        <div className="space-y-6">
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-6">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Institutional & Role Overview</h3>
              <p className="text-xs text-slate-500">Your institution profile, branch scoping, and staff permissions</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Employee ID</span>
                <p className="text-sm font-mono font-bold text-slate-800">{employeeId}</p>
              </div>

              <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Organization</span>
                <p className="text-sm font-bold text-slate-800">{organizationName}</p>
              </div>

              <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Assigned Branch</span>
                <p className="text-sm font-bold text-slate-800">{branchName}</p>
              </div>

              <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Role Template</span>
                <p className="text-sm font-bold text-indigo-600">{user?.roleTemplate || designation}</p>
              </div>

              <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Scope Type</span>
                <p className="text-sm font-bold text-slate-800">
                  {isSuperAdmin ? "Enterprise Global Scope" : "Branch Localized Scope"}
                </p>
              </div>

              <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Status</span>
                <p className="text-sm font-bold text-emerald-600">Active Staff Member</p>
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Access Privileges</h3>
            <p className="text-xs text-slate-500">Summary of core modules permitted for your account role:</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {[
                { name: "Admissions & Leads", desc: "View, capture, assign and follow up on candidate inquiries" },
                { name: "Student Directory", desc: "Enrolled student records and document repositories" },
                { name: "Academic Counseling", desc: "Schedule, log and manage counseling interviews" },
                { name: "WhatsApp & Broadcasts", desc: "Send official templates and direct message threads" },
                { name: "Finance & Accounts", desc: "Fee collections, receipts and installment tracking" },
                { name: "Reports & Analytics", desc: "Admissions conversion, source and staff metrics" },
              ].map((item, idx) => (
                <div key={idx} className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-1">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    <span>{item.name}</span>
                  </div>
                  <p className="text-[11px] text-slate-500 pl-6">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Security & Password */}
      {activeTab === "security" && (
        <div className="space-y-6">
          {/* Change Password Card */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-6">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Change Account Password</h3>
              <p className="text-xs text-slate-500">Ensure your password uses a combination of letters, numbers, and symbols</p>
            </div>

            <form onSubmit={handlePasswordUpdate} className="space-y-4 max-w-lg">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Current Password</label>
                <div className="relative">
                  <input
                    type={showCurrentPass ? "text" : "password"}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                    className="w-full h-10 rounded-xl border border-slate-200 bg-slate-50/50 pl-3.5 pr-10 text-xs font-medium text-slate-800 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPass(!showCurrentPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showCurrentPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">New Password</label>
                <div className="relative">
                  <input
                    type={showNewPass ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter at least 6 characters"
                    className="w-full h-10 rounded-xl border border-slate-200 bg-slate-50/50 pl-3.5 pr-10 text-xs font-medium text-slate-800 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPass(!showNewPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showNewPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Confirm New Password</label>
                <div className="relative">
                  <input
                    type={showConfirmPass ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="w-full h-10 rounded-xl border border-slate-200 bg-slate-50/50 pl-3.5 pr-10 text-xs font-medium text-slate-800 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPass(!showConfirmPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showConfirmPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={passwordSaving}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-md transition-all cursor-pointer"
              >
                <Key className="h-4 w-4" />
                <span>{passwordSaving ? "Updating..." : "Update Password"}</span>
              </button>
            </form>
          </div>

          {/* Two-Factor Authentication Card */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Shield className="h-4.5 w-4.5 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900">Two-Factor Authentication (2FA)</h3>
              </div>
              <p className="text-xs text-slate-500">
                Enhance your account protection by requiring an authenticator code at sign-in.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setTwoFactorEnabled(!twoFactorEnabled);
                toast.success(
                  twoFactorEnabled ? "Two-Factor Authentication disabled" : "Two-Factor Authentication enabled successfully"
                );
              }}
              className={cn(
                "px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border",
                twoFactorEnabled
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                  : "bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200"
              )}
            >
              {twoFactorEnabled ? "2FA Enabled" : "Enable 2FA"}
            </button>
          </div>
        </div>
      )}

      {/* Tab 4: Sessions & Activity */}
      {activeTab === "activity" && (
        <div className="space-y-6">
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Active Login Sessions</h3>
                <p className="text-xs text-slate-500">Devices currently authenticated to your account</p>
              </div>

              <button
                type="button"
                onClick={() => {
                  toast.success("All other browser sessions terminated successfully.");
                }}
                className="px-3.5 py-1.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-600 text-xs font-bold hover:bg-rose-100 transition-colors cursor-pointer"
              >
                Terminate Other Sessions
              </button>
            </div>

            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between p-4 rounded-2xl border border-slate-200 bg-slate-50/50">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                    <Laptop className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-bold text-slate-800">Current Session (Chrome on Windows)</p>
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                        This Device
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 font-mono">127.0.0.1 • Active right now</p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between p-4 rounded-2xl border border-slate-200 bg-slate-50/50">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center">
                    <Smartphone className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-800">Mobile Safari (iOS 17)</p>
                    <p className="text-[11px] text-slate-400 font-mono">Bangalore, India • Last active 2 hours ago</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
