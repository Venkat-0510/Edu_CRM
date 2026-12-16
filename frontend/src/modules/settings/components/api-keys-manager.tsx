"use client";

import React, { useState, useEffect } from "react";
import { Key, Plus, ShieldCheck, Copy, Check, Trash2, RefreshCw, AlertCircle, Lock, Calendar, Layers } from "lucide-react";
import { toast } from "sonner";
import { useCRMStore } from "@/store/use-crm-store";
import { hasActionPermission } from "@/lib/use-permissions";

export function ApiKeysManager() {
  const [keys, setKeys] = useState<any[]>([]);
  const [branches, setBranches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Create Modal state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [formData, setFormData] = useState({
    name: "Website Lead API Key",
    branchId: "",
    expiresAt: "",
  });

  // Secret display modal (Shown ONCE upon creation/regeneration)
  const [secretModalData, setSecretModalData] = useState<{ name: string; secretKey: string; keyPrefix: string } | null>(null);
  const [copiedSecret, setCopiedSecret] = useState(false);

  const token = useCRMStore((state) => state.token);
  const currentUser = useCRMStore((state) => state.user);
  const canManageIntegrations = hasActionPermission(currentUser, "integrations.manage");

  const fetchKeysAndBranches = async () => {
    try {
      setLoading(true);
      if (!token) return;

      const headers = { Authorization: `Bearer ${token}` };

      const [resKeys, resBranches] = await Promise.all([
        fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/integrations/api-keys`, { headers }).catch(() => null),
        fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/branches`, { headers }).catch(() => null),
      ]);

      if (resKeys && resKeys.ok) {
        const json = await resKeys.json();
        if (json.success && Array.isArray(json.data)) setKeys(json.data);
      }

      if (resBranches && resBranches.ok) {
        const json = await resBranches.json();
        if (json.success && Array.isArray(json.data)) setBranches(json.data);
      }
    } catch (e) {
      console.warn("Failed to load API keys:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchKeysAndBranches();
  }, [token]);

  const handleCreateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error("Please enter a key name");
      return;
    }

    setCreating(true);
    try {
      const headers = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      };

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/integrations/api-keys`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          name: formData.name.trim(),
          branchId: formData.branchId || undefined,
          scopes: ["lead:create"],
          expiresAt: formData.expiresAt ? formData.expiresAt : undefined,
        }),
      });

      const json = await res.json();
      if (res.ok && json.success && json.data) {
        setIsCreateOpen(false);
        setSecretModalData({
          name: json.data.name,
          secretKey: json.data.secretKey,
          keyPrefix: json.data.keyPrefix,
        });
        toast.success("API Key generated successfully!");
        fetchKeysAndBranches();
      } else {
        toast.error(json.message || "Failed to generate API Key");
      }
    } catch (e) {
      toast.error("Connection error generating API key");
    } finally {
      setCreating(false);
    }
  };

  const handleRevokeKey = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to revoke the API key '${name}'? This action cannot be undone.`)) return;

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/integrations/api-keys/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (res.ok && json.success) {
        toast.success(`API Key '${name}' revoked`);
        fetchKeysAndBranches();
      } else {
        toast.error(json.message || "Failed to revoke API key");
      }
    } catch (e) {
      toast.error("Connection error revoking API key");
    }
  };

  const handleRegenerateKey = async (id: string, name: string) => {
    if (!confirm(`Regenerate API key for '${name}'? The old secret key will immediately stop working.`)) return;

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/integrations/api-keys/${id}/regenerate`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (res.ok && json.success && json.data) {
        setSecretModalData({
          name: json.data.name,
          secretKey: json.data.secretKey,
          keyPrefix: json.data.keyPrefix,
        });
        toast.success("API Key regenerated successfully!");
        fetchKeysAndBranches();
      } else {
        toast.error(json.message || "Failed to regenerate API key");
      }
    } catch (e) {
      toast.error("Connection error regenerating API key");
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSecret(true);
    toast.success("API secret copied to clipboard!");
    setTimeout(() => setCopiedSecret(false), 3000);
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <Key className="h-5 w-5 text-indigo-600" />
            <span>Organization API Keys</span>
          </h3>
          <p className="text-xs text-slate-500 font-medium mt-1">
            Manage secure authentication tokens for website forms, landing pages, and external lead ingestion.
          </p>
        </div>
        {canManageIntegrations && (
          <button
            onClick={() => {
              setFormData({ name: "Website Lead API Key", branchId: "", expiresAt: "" });
              setIsCreateOpen(true);
            }}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-sm"
          >
            <Plus className="h-4 w-4" />
            <span>Create API Key</span>
          </button>
        )}
      </div>

      {/* API Keys Table */}
      <div className="rounded-2xl border border-slate-100 bg-white shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400 font-medium animate-pulse">Loading API keys...</div>
        ) : keys.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <div className="h-12 w-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
              <Key className="h-6 w-6" />
            </div>
            <h4 className="text-sm font-bold text-slate-800">No API keys created yet</h4>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Create an API key to securely connect your institute website or custom enquiry forms.
            </p>
            <button
              onClick={() => setIsCreateOpen(true)}
              className="px-4 py-2 bg-indigo-600 text-white text-xs font-bold rounded-xl hover:bg-indigo-700 transition"
            >
              + Create First API Key
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-100 text-slate-500 uppercase font-bold text-[10px] tracking-wider">
                <tr>
                  <th className="py-3 px-4">Key Name & Prefix</th>
                  <th className="py-3 px-4">Allowed Branch</th>
                  <th className="py-3 px-4">Scopes</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Last Used</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {keys.map((k) => (
                  <tr key={k.id} className="hover:bg-slate-50/60 transition">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">{k.name}</div>
                      <div className="text-[11px] text-slate-400 font-mono flex items-center gap-1.5 mt-0.5">
                        <Lock className="h-3 w-3 text-indigo-500" />
                        <span>{k.keyPrefix}*****************</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      {k.branch ? (
                        <span className="bg-slate-100 text-slate-700 font-bold px-2 py-1 rounded-md text-[11px]">
                          {k.branch.branchName} ({k.branch.branchCode})
                        </span>
                      ) : (
                        <span className="text-indigo-600 font-bold text-[11px] bg-indigo-50 px-2 py-1 rounded-md">
                          All Branches / Org Default
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex gap-1 flex-wrap">
                        {(k.scopes || ["lead:create"]).map((s: string) => (
                          <span key={s} className="bg-emerald-50 text-emerald-700 text-[10px] font-bold px-2 py-0.5 rounded border border-emerald-200">
                            {s}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      {k.status === "ACTIVE" && !k.revokedAt ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                          <Check className="h-3 w-3" /> Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200">
                          Revoked
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 text-[11px]">
                      {k.lastUsedAt ? new Date(k.lastUsedAt).toLocaleString() : "Never"}
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-2">
                      {canManageIntegrations && k.status === "ACTIVE" && (
                        <>
                          <button
                            onClick={() => handleRegenerateKey(k.id, k.name)}
                            title="Regenerate Key Secret"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition"
                          >
                            <RefreshCw className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleRevokeKey(k.id, k.name)}
                            title="Revoke Key"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition"
                          >
                            <Trash2 className="h-4 w-4" />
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

      {/* CREATE API KEY MODAL */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-xl border border-slate-100 space-y-5 animate-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Key className="h-5 w-5 text-indigo-600" />
                <span>Create New API Key</span>
              </h3>
              <button onClick={() => setIsCreateOpen(false)} className="text-slate-400 hover:text-slate-600 text-sm font-bold">✕</button>
            </div>

            <form onSubmit={handleCreateKey} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 uppercase text-[10px] tracking-wider mb-1">Key Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Website Lead Ingestion API"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase text-[10px] tracking-wider mb-1">Target Branch (Optional)</label>
                <select
                  value={formData.branchId}
                  onChange={(e) => setFormData({ ...formData, branchId: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  <option value="">All Branches / Organization Default</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>{b.branchName} ({b.branchCode})</option>
                  ))}
                </select>
                <p className="text-[10px] text-slate-400 mt-1">If specified, leads created with this key will default to this branch.</p>
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase text-[10px] tracking-wider mb-1">Expiration Date (Optional)</label>
                <input
                  type="date"
                  value={formData.expiresAt}
                  onChange={(e) => setFormData({ ...formData, expiresAt: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div className="p-3 bg-indigo-50/70 border border-indigo-100 rounded-xl text-indigo-900 text-[11px] space-y-1">
                <div className="font-bold flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-indigo-600" />
                  <span>Granted Permissions</span>
                </div>
                <p className="text-slate-600">Scope: <code className="bg-white px-1.5 py-0.5 rounded font-mono text-[10px] text-indigo-700 border">lead:create</code> (Public Lead Ingestion)</p>
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 font-bold hover:bg-slate-100 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold transition shadow-sm disabled:opacity-50"
                >
                  {creating ? "Generating..." : "Generate Secret Key"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ONE-TIME SECRET DISPLAY MODAL */}
      {secretModalData && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
              <div className="h-10 w-10 rounded-2xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center flex-shrink-0">
                <Lock className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">API Key Secret Generated</h3>
                <p className="text-xs text-slate-500 font-medium">{secretModalData.name}</p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 text-amber-900 text-xs space-y-2">
              <div className="font-extrabold flex items-center gap-1.5 text-amber-950">
                <AlertCircle className="h-4 w-4 text-amber-600" />
                <span>IMPORTANT SECURITY WARNING</span>
              </div>
              <p className="leading-relaxed font-medium">
                Save this API secret key securely! For security reasons, this full secret value will <strong>NEVER</strong> be displayed again.
              </p>
            </div>

            <div className="space-y-2">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600">Your API Secret Key</label>
              <div className="flex items-center gap-2 p-3 bg-slate-900 rounded-xl text-emerald-400 font-mono text-xs overflow-x-auto border border-slate-800">
                <span className="flex-1 select-all break-all">{secretModalData.secretKey}</span>
                <button
                  onClick={() => copyToClipboard(secretModalData.secretKey)}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition flex items-center gap-1 flex-shrink-0"
                >
                  {copiedSecret ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedSecret ? "Copied" : "Copy"}</span>
                </button>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setSecretModalData(null)}
                className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition"
              >
                I Have Saved This Key Safely
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
