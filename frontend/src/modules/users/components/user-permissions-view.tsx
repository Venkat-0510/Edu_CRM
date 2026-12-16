"use client";

import React, { useState } from "react";
import { ArrowLeft, Save, ShieldAlert, Key, Check, Info } from "lucide-react";
import { toast } from "sonner";
import { UserRecord, mockUsers } from "@/mock/user-mock";
import { useCRMStore } from "@/store/use-crm-store";

interface UserPermissionsViewProps {
  userId: string;
  onViewChange: (view: string) => void;
}

interface PermissionRow {
  module: string;
  read: boolean;
  create: boolean;
  edit: boolean;
  delete: boolean;
}

const INITIAL_MODULES = [
  { module: "Dashboard Metrics", read: true, create: false, edit: false, delete: false },
  { module: "Branch Management", read: true, create: true, edit: true, delete: false },
  { module: "User Management", read: true, create: true, edit: true, delete: false },
  { module: "Lead Management", read: true, create: true, edit: true, delete: true },
  { module: "Admissions Portal", read: true, create: true, edit: false, delete: false },
  { module: "Student Directory", read: true, create: true, edit: true, delete: false },
  { module: "Financial Ledger", read: true, create: false, edit: false, delete: false },
  { module: "Audit Activity Logs", read: true, create: false, edit: false, delete: false }
];

export function UserPermissionsView({ userId, onViewChange }: UserPermissionsViewProps) {
  const user = React.useMemo(() => {
    if (typeof window !== "undefined") {
      const savedUsers = JSON.parse(localStorage.getItem("system_created_users") || "[]");
      const matchedLocal = savedUsers.find((u: any) => u.id === userId || u.email === userId);
      if (matchedLocal) return matchedLocal;
    }
    return mockUsers.find((u) => u.id === userId) || mockUsers[0];
  }, [userId]);

  const isBranchAdmin = (user?.roleTemplate || user?.designation || user?.role || "").toLowerCase().includes("branch admin");

  const [permissions, setPermissions] = useState<PermissionRow[]>(() => {
    if (user?.customPermissions && Array.isArray(user.customPermissions)) {
      if (typeof user.customPermissions[0] === "object" && "read" in user.customPermissions[0]) {
        return user.customPermissions;
      }
    }
    if (isBranchAdmin) {
      return INITIAL_MODULES.map((m) => ({
        module: m.module,
        read: true,
        create: true,
        edit: true,
        delete: true
      }));
    }
    return INITIAL_MODULES;
  });

  const handleCheckboxChange = (index: number, field: "read" | "create" | "edit" | "delete") => {
    setPermissions((prev) =>
      prev.map((row, idx) => {
        if (idx === index) {
          return { ...row, [field]: !row[field] };
        }
        return row;
      })
    );
  };

  const handleSavePermissions = (e: React.FormEvent) => {
    e.preventDefault();

    const enabledModules = permissions
      .filter((p) => p.read || p.create || p.edit || p.delete)
      .map((p) => p.module);

    const updatedUserObj = {
      ...user,
      customPermissions: permissions
    };

    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(`user_perms_${user.id}`, JSON.stringify(permissions));
        if (user.email) {
          localStorage.setItem(`user_perms_${user.email.toLowerCase()}`, JSON.stringify(permissions));
        }

        const savedUsers = JSON.parse(localStorage.getItem("system_created_users") || "[]");
        const updatedList = savedUsers.map((u: any) =>
          u.id === user.id || (user.email && u.email?.toLowerCase() === user.email.toLowerCase())
            ? { ...u, customPermissions: permissions }
            : u
        );
        localStorage.setItem("system_created_users", JSON.stringify(updatedList));
        window.dispatchEvent(new Event("user_permissions_updated"));
      } catch (err) {}
    }

    useCRMStore.getState().updateUserPermissionsAndRole(updatedUserObj);

    toast.success("Permissions updated successfully", {
      description: `Granular permissions for "${user.name}" have been saved and applied.`,
    });
    onViewChange("users");
  };

  const handleSelectAll = (field: "read" | "create" | "edit" | "delete") => {
    const allChecked = permissions.every((p) => p[field]);
    setPermissions((prev) =>
      prev.map((row) => ({ ...row, [field]: !allChecked }))
    );
  };

  return (
    <div className="space-y-5 bg-[#f8f9fc]">
      {/* Header controls */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => onViewChange("users")}
          className="rounded-lg border border-slate-200 bg-white p-2 hover:bg-slate-50 transition-colors shadow-sm"
        >
          <ArrowLeft className="h-4 w-4 text-slate-600" />
        </button>
        <div>
          <h2 className="text-[18px] font-bold text-slate-800 tracking-tight">Custom Permissions</h2>
          <p className="text-[11px] text-slate-400 font-semibold mt-0.5">
            Manage granular, module-level security overrides for individual users.
          </p>
        </div>
      </div>

      {/* User profile header card */}
      <div className="rounded-xl border border-slate-100 bg-white p-4.5 shadow-sm flex items-center gap-4">
        {user.profilePhoto ? (
          <img
            src={user.profilePhoto}
            alt={user.name}
            className="h-10 w-10 rounded-full object-cover border border-slate-100 flex-shrink-0"
          />
        ) : (
          <div className="h-10 w-10 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-[13px] border border-indigo-100 flex-shrink-0">
            {user.name.split(" ").map((w: string) => w[0]).join("").slice(0, 2)}
          </div>
        )}
        <div className="text-left">
          <h3 className="text-sm font-bold text-slate-800">{user.name}</h3>
          <p className="text-[10px] text-slate-400 font-semibold mt-0.5">
            Role: <span className="text-slate-600 font-bold">{user.roleTemplate}</span> | Branch:{" "}
            <span className="text-slate-600 font-bold">{user.branch}</span>
          </p>
        </div>
      </div>

      {/* Info Warning banner */}
      <div className="flex gap-2.5 items-start bg-amber-50/30 border border-amber-100 rounded-xl p-4 text-[11px] text-amber-700 font-semibold leading-normal">
        <ShieldAlert className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-bold text-amber-800 uppercase tracking-wider text-[9px]">Custom Role Overrides Active</p>
          <p className="text-slate-500 font-semibold">
            Modifying checkboxes below creates an explicit user-level permission overlay. This takes priority over default configuration mappings provided by the <span className="font-extrabold text-slate-700">"{user.roleTemplate}"</span> template.
          </p>
        </div>
      </div>

      {/* Permissions matrix grid */}
      <form onSubmit={handleSavePermissions} className="space-y-4">
        <div className="rounded-xl border border-slate-100 bg-white shadow-sm overflow-hidden flex flex-col">
          <div className="overflow-x-auto w-full">
            <table className="w-full text-left border-collapse min-w-[700px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-[10px] font-extrabold text-slate-500 uppercase">
                  <th className="py-3 px-6">System Module</th>
                  <th className="py-3 px-4 text-center cursor-pointer hover:bg-slate-100/50 transition-colors w-28" onClick={() => handleSelectAll("read")}>Read / View</th>
                  <th className="py-3 px-4 text-center cursor-pointer hover:bg-slate-100/50 transition-colors w-28" onClick={() => handleSelectAll("create")}>Create / Add</th>
                  <th className="py-3 px-4 text-center cursor-pointer hover:bg-slate-100/50 transition-colors w-28" onClick={() => handleSelectAll("edit")}>Edit / Modify</th>
                  <th className="py-3 px-4 text-center cursor-pointer hover:bg-slate-100/50 transition-colors w-28" onClick={() => handleSelectAll("delete")}>Delete / Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {permissions.map((row, index) => (
                  <tr key={row.module} className="hover:bg-slate-50/30 transition-colors">
                    <td className="py-3.5 px-6 font-bold text-slate-700">{row.module}</td>
                    
                    {/* Read */}
                    <td className="py-3.5 px-4 text-center">
                      <label className="inline-flex items-center justify-center cursor-pointer p-1">
                        <input
                          type="checkbox"
                          checked={row.read}
                          onChange={() => handleCheckboxChange(index, "read")}
                          className="rounded text-indigo-600 focus:ring-indigo-500 h-4 w-4 border-slate-300"
                        />
                      </label>
                    </td>

                    {/* Create */}
                    <td className="py-3.5 px-4 text-center">
                      <label className="inline-flex items-center justify-center cursor-pointer p-1">
                        <input
                          type="checkbox"
                          checked={row.create}
                          onChange={() => handleCheckboxChange(index, "create")}
                          className="rounded text-indigo-600 focus:ring-indigo-500 h-4 w-4 border-slate-300"
                        />
                      </label>
                    </td>

                    {/* Edit */}
                    <td className="py-3.5 px-4 text-center">
                      <label className="inline-flex items-center justify-center cursor-pointer p-1">
                        <input
                          type="checkbox"
                          checked={row.edit}
                          onChange={() => handleCheckboxChange(index, "edit")}
                          className="rounded text-indigo-600 focus:ring-indigo-500 h-4 w-4 border-slate-300"
                        />
                      </label>
                    </td>

                    {/* Delete */}
                    <td className="py-3.5 px-4 text-center">
                      <label className="inline-flex items-center justify-center cursor-pointer p-1">
                        <input
                          type="checkbox"
                          checked={row.delete}
                          onChange={() => handleCheckboxChange(index, "delete")}
                          className="rounded text-indigo-600 focus:ring-indigo-500 h-4 w-4 border-slate-300"
                        />
                      </label>
                    </td>

                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Action button controls */}
        <div className="flex gap-2 justify-end">
          <button
            type="button"
            onClick={() => onViewChange("users")}
            className="rounded-lg border border-slate-200 bg-white px-4.5 py-2.5 text-xs font-bold text-slate-650 hover:bg-slate-50 transition-colors shadow-sm"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-indigo-700 shadow shadow-blue-500/10 transition-colors"
          >
            <Save className="h-4 w-4" />
            <span>Save Custom Permissions</span>
          </button>
        </div>
      </form>
    </div>
  );
}
