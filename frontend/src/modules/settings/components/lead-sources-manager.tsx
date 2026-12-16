"use client";

import React, { useState, useEffect } from "react";
import { Database, Plus, Check, Power, Edit3, Layers, Tag, HelpCircle } from "lucide-react";
import { toast } from "sonner";
import { useCRMStore } from "@/store/use-crm-store";
import { hasActionPermission } from "@/lib/use-permissions";

export function LeadSourcesManager() {
  const [sources, setSources] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    code: "",
    description: "",
  });

  const token = useCRMStore((state) => state.token);
  const currentUser = useCRMStore((state) => state.user);
  const canManageIntegrations = hasActionPermission(currentUser, "integrations.manage");

  const fetchSources = async () => {
    try {
      setLoading(true);
      if (!token) return;

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/lead-sources`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) setSources(json.data);
      }
    } catch (e) {
      console.warn("Failed to fetch lead sources:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSources();
  }, [token]);

  const handleOpenAddModal = () => {
    setEditingId(null);
    setFormData({ name: "", code: "", description: "" });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (src: any) => {
    setEditingId(src.id);
    setFormData({
      name: src.name,
      code: src.code || "",
      description: src.description || "",
    });
    setIsModalOpen(true);
  };

  const handleSaveSource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error("Please enter a source name");
      return;
    }

    setSaving(true);
    try {
      const headers = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      };

      const url = editingId
        ? `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/lead-sources/${editingId}`
        : `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/lead-sources`;
      const method = editingId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers,
        body: JSON.stringify(formData),
      });

      const json = await res.json();
      if (res.ok && json.success) {
        toast.success(editingId ? "Lead source updated!" : "Custom lead source added!");
        setIsModalOpen(false);
        fetchSources();
        if (typeof window !== "undefined") {
          window.dispatchEvent(new Event("lead_sources_updated"));
        }
      } else {
        toast.error(json.message || "Failed to save lead source");
      }
    } catch (e) {
      toast.error("Connection error saving lead source");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (src: any) => {
    const newStatus = src.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/lead-sources/${src.id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: newStatus }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        toast.success(`Lead source '${src.name}' is now ${newStatus}`);
        fetchSources();
      } else {
        toast.error(json.message || "Failed to update status");
      }
    } catch (e) {
      toast.error("Connection error updating status");
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <Tag className="h-5 w-5 text-indigo-600" />
            <span>Lead Sources Management</span>
          </h3>
          <p className="text-xs text-slate-500 font-medium mt-1">
            Configure default and custom origin channels for student lead tracking and analytics.
          </p>
        </div>
        {canManageIntegrations && (
          <button
            onClick={handleOpenAddModal}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-sm"
          >
            <Plus className="h-4 w-4" />
            <span>Add Lead Source</span>
          </button>
        )}
      </div>

      {/* Lead Sources Table */}
      <div className="rounded-2xl border border-slate-100 bg-white shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400 font-medium animate-pulse">Loading lead sources...</div>
        ) : sources.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <Tag className="h-8 w-8 text-slate-300 mx-auto" />
            <h4 className="text-sm font-bold text-slate-800">No lead sources found</h4>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-100 text-slate-500 uppercase font-bold text-[10px] tracking-wider">
                <tr>
                  <th className="py-3 px-4">Source Name</th>
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {sources.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/60 transition">
                    <td className="py-3.5 px-4 font-bold text-slate-900">{s.name}</td>
                    <td className="py-3.5 px-4 text-slate-500 font-mono text-[11px]">{s.code || "-"}</td>
                    <td className="py-3.5 px-4">
                      {s.type === "SYSTEM" ? (
                        <span className="bg-slate-100 text-slate-700 font-bold px-2 py-0.5 rounded text-[10px]">
                          SYSTEM DEFAULT
                        </span>
                      ) : (
                        <span className="bg-indigo-50 text-indigo-700 font-bold px-2 py-0.5 rounded text-[10px]">
                          CUSTOM
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 text-[11px] max-w-xs truncate">
                      {s.description || "No description provided"}
                    </td>
                    <td className="py-3.5 px-4">
                      {s.status === "ACTIVE" ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                          <Check className="h-3 w-3" /> Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-full border border-slate-200">
                          Inactive
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-2">
                      {canManageIntegrations && (
                        <>
                          <button
                            onClick={() => handleOpenEditModal(s)}
                            title="Edit Lead Source"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleToggleStatus(s)}
                            title={s.status === "ACTIVE" ? "Deactivate" : "Activate"}
                            className={`p-1.5 rounded-lg transition ${
                              s.status === "ACTIVE"
                                ? "text-slate-400 hover:text-amber-600 hover:bg-amber-50"
                                : "text-slate-400 hover:text-emerald-600 hover:bg-emerald-50"
                            }`}
                          >
                            <Power className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ADD / EDIT MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-xl border border-slate-100 space-y-5 animate-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Tag className="h-5 w-5 text-indigo-600" />
                <span>{editingId ? "Edit Lead Source" : "Add Custom Lead Source"}</span>
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 text-sm font-bold">✕</button>
            </div>

            <form onSubmit={handleSaveSource} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 uppercase text-[10px] tracking-wider mb-1">Source Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Education Fair 2026"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase text-[10px] tracking-wider mb-1">Short Code (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. ED_FAIR_26"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs text-slate-800 font-semibold uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase text-[10px] tracking-wider mb-1">Description (Optional)</label>
                <textarea
                  rows={3}
                  placeholder="Describe where leads from this source originate..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 font-bold hover:bg-slate-100 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold transition shadow-sm disabled:opacity-50"
                >
                  {saving ? "Saving..." : editingId ? "Save Changes" : "Create Lead Source"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
