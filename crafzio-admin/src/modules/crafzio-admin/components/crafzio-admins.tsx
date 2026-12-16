"use client";

import React, { useState, useEffect } from "react";
import {
  UserCheck,
  Search,
  Building2,
  KeyRound,
  ShieldCheck,
  CheckCircle2,
  Mail,
  Copy,
  Check
} from "lucide-react";
import { toast } from "sonner";
import { getAuthHeaders, getAuthToken } from "@/lib/api-client";

export function CrafzioAdmins() {
  const [admins, setAdmins] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  const [editingAdmin, setEditingAdmin] = useState<any>(null);
  const [adminFormData, setAdminFormData] = useState({
    name: "",
    email: "",
    mobile: "",
    password: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [savingAdmin, setSavingAdmin] = useState(false);

  const fetchAdmins = async () => {
    try {
      setLoading(true);
      const token = getAuthToken();
      if (!token) {
        setLoading(false);
        return;
      }
      const headers = getAuthHeaders();

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/crafzio/admins`, { headers }).catch(() => null);
      if (res && res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          setAdmins(json.data);
        }
      }
    } catch (e) {
      console.warn("Fetch admins error:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdmins();
  }, []);

  const openAdminEdit = (adm: any) => {
    setEditingAdmin(adm);
    setShowPassword(false);
    setAdminFormData({
      name: adm.name || "",
      email: adm.email || "",
      mobile: adm.mobile || "",
      password: "",
    });
  };

  const handleSaveAdmin = async () => {
    if (!editingAdmin) return;
    try {
      setSavingAdmin(true);
      const headers = getAuthHeaders({ "Content-Type": "application/json" });

      // Find org id or update via backend
      const orgsRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/crafzio/organizations`, { headers }).catch(() => null);
      let orgId = "";
      if (orgsRes && orgsRes.ok) {
        const orgsData = await orgsRes.json();
        const foundOrg = (orgsData.data || []).find((o: any) => o.name === editingAdmin.organization || o.adminEmail === editingAdmin.email);
        if (foundOrg) orgId = foundOrg.id;
      }

      if (orgId) {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/crafzio/organizations/${orgId}/credentials`, {
          method: "PUT",
          headers,
          body: JSON.stringify({
            adminName: adminFormData.name,
            adminEmail: adminFormData.email,
            adminMobile: adminFormData.mobile,
            adminPassword: adminFormData.password,
          }),
        });

        if (res.ok) {
          toast.success(`Admin credentials for '${adminFormData.name}' updated!`);
          setEditingAdmin(null);
          fetchAdmins();
        } else {
          toast.error("Failed to update admin credentials");
        }
      } else {
        toast.error("Could not locate organization for this admin");
      }
    } catch (e: any) {
      toast.error(e?.message || "Error updating credentials");
    } finally {
      setSavingAdmin(false);
    }
  };

  const filteredAdmins = admins.filter((a) => {
    return (
      !searchQuery ||
      a.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.organization.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  return (
    <div className="space-y-5 bg-[#f8f9fc]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800 tracking-tight">Organization Administrators</h2>
          <p className="text-xs text-slate-400 font-semibold mt-0.5">
            Platform overview of customer organization administrators. Edit login credentials and manage access.
          </p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
        <div className="relative w-full sm:w-80">
          <input
            type="text"
            placeholder="Search admin name, email, organization..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-4 py-2 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:border-indigo-500"
          />
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-slate-100 bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[900px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                <th className="py-3.5 px-4">Admin Name</th>
                <th className="py-3.5 px-4">Email</th>
                <th className="py-3.5 px-4">Organization</th>
                <th className="py-3.5 px-4">Role</th>
                <th className="py-3.5 px-4 text-center">Status</th>
                <th className="py-3.5 px-4">Last Login</th>
                <th className="py-3.5 px-4">Created Date</th>
                <th className="py-3.5 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400 font-semibold">
                    Loading organization administrators...
                  </td>
                </tr>
              ) : filteredAdmins.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400 font-semibold">
                    No organization administrators found.
                  </td>
                </tr>
              ) : (
                filteredAdmins.map((adm) => (
                  <tr key={adm.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3.5 px-4 font-extrabold text-slate-800">
                      <div className="flex items-center gap-2.5">
                        <div className="h-8 w-8 rounded-xl bg-indigo-50 text-indigo-600 font-black flex items-center justify-center text-xs border border-indigo-100">
                          {adm.name[0]}
                        </div>
                        <div>
                          <div className="font-bold text-slate-800">{adm.name}</div>
                          <div className="text-[10px] text-slate-400 font-medium">{adm.mobile}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-700">{adm.email}</td>
                    <td className="py-3.5 px-4 font-bold text-indigo-700">{adm.organization}</td>
                    <td className="py-3.5 px-4 font-bold text-slate-600">
                      <span className="bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full text-[10px]">
                        {adm.role}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          adm.status === "Active"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-rose-50 text-rose-700 border border-rose-200"
                        }`}
                      >
                        {adm.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 font-medium">{adm.lastLogin}</td>
                    <td className="py-3.5 px-4 text-slate-400 font-medium">{adm.createdDate}</td>
                    <td className="py-3.5 px-4 text-center">
                      <button
                        onClick={() => openAdminEdit(adm)}
                        title="Edit Admin Credentials"
                        className="px-2.5 py-1 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-bold text-xs flex items-center gap-1.5 mx-auto transition-colors cursor-pointer"
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                        <span>Edit Credentials</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* EDIT ADMIN CREDENTIALS MODAL */}
      {editingAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-slate-100 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 font-bold">
                  <KeyRound className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Edit Admin Credentials</h3>
                  <p className="text-xs text-slate-400 font-medium">{editingAdmin.organization}</p>
                </div>
              </div>
            </div>

            <div className="space-y-3.5 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-600 uppercase text-[10px]">Admin Name</label>
                <input
                  type="text"
                  value={adminFormData.name}
                  onChange={(e) => setAdminFormData({ ...adminFormData, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-600 uppercase text-[10px]">Admin Login Email</label>
                <input
                  type="email"
                  value={adminFormData.email}
                  onChange={(e) => setAdminFormData({ ...adminFormData, email: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-600 uppercase text-[10px]">Mobile Number</label>
                <input
                  type="text"
                  value={adminFormData.mobile}
                  onChange={(e) => setAdminFormData({ ...adminFormData, mobile: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-600 uppercase text-[10px]">New Password / Reset</label>
                  <button
                    type="button"
                    onClick={() => setAdminFormData({ ...adminFormData, password: `Vtech@${Math.floor(1000 + Math.random() * 9000)}` })}
                    className="text-[10px] text-indigo-600 font-bold hover:underline cursor-pointer"
                  >
                    Auto Generate
                  </button>
                </div>
                <input
                  type="text"
                  placeholder="Leave blank to keep current password"
                  value={adminFormData.password}
                  onChange={(e) => setAdminFormData({ ...adminFormData, password: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end gap-2 text-xs font-bold">
              <button
                type="button"
                onClick={() => setEditingAdmin(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveAdmin}
                disabled={savingAdmin}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-600/20 cursor-pointer disabled:opacity-50 flex items-center gap-2"
              >
                {savingAdmin ? (
                  <span>Saving...</span>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Save Credentials</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
