"use client";

import React, { useState, useEffect } from "react";
import {
  User,
  ShieldCheck,
  Mail,
  Phone,
  Save,
  Lock,
  BadgeCheck,
  Building2,
  Calendar,
  Users,
  Shield,
  Key,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useCRMStore } from "@/store/use-crm-store";

interface AdminProfileSettingsProps {
  onViewChange?: (view: string) => void;
}

export function AdminProfileSettings({ onViewChange }: AdminProfileSettingsProps) {
  const user = useCRMStore((state) => state.user);
  const updateUserPermissionsAndRole = useCRMStore((state) => state.updateUserPermissionsAndRole);

  const [adminName, setAdminName] = useState("");
  const [adminDesignation, setAdminDesignation] = useState("");
  const [adminEmpId, setAdminEmpId] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPhone, setAdminPhone] = useState("");
  const [adminAltPhone, setAdminAltPhone] = useState("");
  const [adminAvatar, setAdminAvatar] = useState("");
  const [assignedDate, setAssignedDate] = useState("");
  const [permissionScope, setPermissionScope] = useState("");
  const [supervisedStaff, setSupervisedStaff] = useState("24 Telecallers, Counselors & Executives");
  const [roleTemplate, setRoleTemplate] = useState("");
  const [mfaStatus, setMfaStatus] = useState("Enabled (Authenticator App)");

  useEffect(() => {
    if (user) {
      const fullName = `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.name || "User Account";
      setAdminName(fullName);
      setAdminDesignation(user.designation || user.roleTemplate || "Branch Admin");
      setAdminEmpId(user.employeeId || user.employeeCode || "EMP001");
      setAdminEmail(user.email || "admin@vtech.edu.in");
      setAdminPhone(user.mobile || "+91 98765 43210");
      setAdminAltPhone(user.alternateMobile || "+91 98765 43211");
      setAdminAvatar(user.profilePhoto || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80");
      setAssignedDate(user.joiningDate || "15 Jan 2024");
      setPermissionScope(user.branchName || user.branch || "VVFGC");
      setRoleTemplate(user.roleTemplate || user.designation || "Branch Admin");
    }
  }, [user]);

  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      if (user) {
        updateUserPermissionsAndRole({
          ...user,
          name: adminName,
          email: adminEmail,
          mobile: adminPhone,
          alternateMobile: adminAltPhone,
          designation: adminDesignation,
          roleTemplate: roleTemplate,
          profilePhoto: adminAvatar
        });
      }
      toast.success("Profile Settings Saved Successfully", {
        description: `Profile details updated for ${adminName}.`
      });
    } catch (err: any) {
      toast.error("Failed to save settings", { description: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 pb-12 w-full max-w-full min-w-0 overflow-x-hidden">
      {/* Top Header Banner */}
      <div className="bg-card border border-border p-6 rounded-3xl shadow-sm min-w-0 w-full flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="p-3 rounded-2xl bg-indigo-600/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 flex-shrink-0">
            <User className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-black text-foreground tracking-tight truncate">
                Admin Profile & Settings
              </h1>
              <span className="text-xs bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-extrabold px-2.5 py-0.5 rounded-full border border-emerald-500/20">
                Logged-in Admin
              </span>
            </div>
            <p className="text-xs text-muted-foreground truncate">
              Manage your personal admin profile, contact information, role scope, and security settings
            </p>
          </div>
        </div>

        {/* Top Save Button */}
        <button
          onClick={handleSave}
          disabled={saving}
          className="px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-2 transition-all shadow-md shadow-indigo-600/20 flex-shrink-0"
        >
          <Save className="h-4 w-4" /> {saving ? "Saving..." : "Save Profile"}
        </button>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Admin Profile Overview Card */}
        <div className="bg-card border border-border rounded-3xl p-6 shadow-sm space-y-6">
          <div className="border-b border-border pb-3 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-extrabold text-foreground flex items-center gap-2">
                <User className="h-4.5 w-4.5 text-blue-500" /> Branch Admin Personal Profile
              </h3>
              <p className="text-xs text-muted-foreground">Personal identification and contact details for your admin account</p>
            </div>
            <span className="text-xs font-bold text-emerald-600 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20 flex items-center gap-1">
              <BadgeCheck className="h-4 w-4" /> Active Branch Manager
            </span>
          </div>

          {/* Admin Avatar & Quick Header */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 p-5 rounded-3xl bg-gradient-to-r from-blue-900/10 via-indigo-900/10 to-slate-900/10 border border-blue-500/20">
            <img
              src={adminAvatar}
              alt="Admin Profile Avatar"
              className="h-20 w-20 rounded-full object-cover border-4 border-blue-500/30 shadow-lg flex-shrink-0"
            />
            <div className="space-y-1 min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-black text-foreground">{adminName}</h2>
                <span className="text-[10px] bg-indigo-600 text-white font-extrabold px-2.5 py-0.5 rounded-full shadow-sm">
                  {adminDesignation}
                </span>
              </div>
              <div className="text-xs text-muted-foreground flex flex-wrap items-center gap-3 pt-1">
                <span className="flex items-center gap-1 font-semibold text-foreground">
                  <Mail className="h-3.5 w-3.5 text-blue-500" /> {adminEmail}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1 font-semibold text-foreground">
                  <Phone className="h-3.5 w-3.5 text-emerald-500" /> {adminPhone}
                </span>
                <span>•</span>
                <span className="font-extrabold text-blue-600">ID: {adminEmpId}</span>
              </div>
            </div>
          </div>

          {/* Admin Details Form Fields */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs pt-2">
            <div className="space-y-1.5">
              <label className="font-bold text-foreground">Branch Admin Full Name *</label>
              <input
                type="text"
                required
                value={adminName}
                onChange={(e) => setAdminName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-2xl border border-input bg-background text-foreground font-semibold"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-foreground">Official Designation *</label>
              <input
                type="text"
                required
                value={adminDesignation}
                onChange={(e) => setAdminDesignation(e.target.value)}
                className="w-full px-3.5 py-2 rounded-2xl border border-input bg-background text-foreground font-semibold"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-foreground">Employee ID *</label>
              <input
                type="text"
                required
                value={adminEmpId}
                onChange={(e) => setAdminEmpId(e.target.value)}
                className="w-full px-3.5 py-2 rounded-2xl border border-input bg-background text-foreground font-semibold"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-foreground">Official Email *</label>
              <input
                type="email"
                required
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                className="w-full px-3.5 py-2 rounded-2xl border border-input bg-background text-foreground font-semibold"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-foreground">Direct Phone Number *</label>
              <input
                type="text"
                required
                value={adminPhone}
                onChange={(e) => setAdminPhone(e.target.value)}
                className="w-full px-3.5 py-2 rounded-2xl border border-input bg-background text-foreground font-semibold"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-foreground">Alternate Phone</label>
              <input
                type="text"
                value={adminAltPhone}
                onChange={(e) => setAdminAltPhone(e.target.value)}
                className="w-full px-3.5 py-2 rounded-2xl border border-input bg-background text-foreground font-semibold"
              />
            </div>
          </div>
        </div>

        {/* Admin Assignment & Permission Scope */}
        <div className="bg-card border border-border rounded-3xl p-6 shadow-sm space-y-6">
          <div className="border-b border-border pb-3">
            <h3 className="text-sm font-extrabold text-foreground flex items-center gap-2">
              <ShieldCheck className="h-4.5 w-4.5 text-emerald-500" /> Branch Assignment & Role Scope
            </h3>
            <p className="text-xs text-muted-foreground">Assigned branch, supervised staff, and security authorization level</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
            <div className="space-y-1.5">
              <label className="font-bold text-foreground">Assigned Date</label>
              <input
                type="text"
                value={assignedDate}
                onChange={(e) => setAssignedDate(e.target.value)}
                className="w-full px-3.5 py-2 rounded-2xl border border-input bg-background text-foreground font-semibold"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-foreground">Permission Scope</label>
              <input
                type="text"
                value={permissionScope}
                onChange={(e) => setPermissionScope(e.target.value)}
                className="w-full px-3.5 py-2 rounded-2xl border border-input bg-background text-foreground font-semibold"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-foreground">Supervised Branch Staff</label>
              <input
                type="text"
                value={supervisedStaff}
                onChange={(e) => setSupervisedStaff(e.target.value)}
                className="w-full px-3.5 py-2 rounded-2xl border border-input bg-background text-foreground font-semibold"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-foreground">Role Template</label>
              <input
                type="text"
                readOnly
                value={roleTemplate}
                className="w-full px-3.5 py-2 rounded-2xl border border-border bg-muted/60 text-muted-foreground font-extrabold cursor-not-allowed"
              />
            </div>

            <div className="md:col-span-2 space-y-1.5">
              <label className="font-bold text-foreground">Security & MFA Status</label>
              <div className="px-3.5 py-2 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-600 font-extrabold flex items-center gap-2">
                <ShieldCheck className="h-4 w-4" /> {mfaStatus}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Form Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-2 transition-all shadow-md shadow-indigo-600/20"
          >
            <Save className="h-4 w-4" /> {saving ? "Saving..." : "Save Settings"}
          </button>
        </div>
      </form>
    </div>
  );
}
