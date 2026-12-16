"use client";

import React, { useState, useEffect } from "react";
import {
  ArrowRightLeft,
  RefreshCw,
  Plus,
  Play,
  CheckCircle2,
  AlertCircle,
  Clock,
  Globe,
  Lock,
  Building2,
  Trash2,
  Edit2,
  ChevronRight,
  ShieldCheck,
  Check,
  Copy,
  Layers,
  Sparkles,
  HelpCircle,
  ExternalLink,
  Loader2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useCRMStore } from "@/store/use-crm-store";
import { getAuthHeaders } from "@/lib/api-client";
import { cn } from "@/lib/utils";

interface ExternalConnector {
  id: string;
  name: string;
  organizationId: string;
  branchId?: string | null;
  integrationType: string;
  provider: string;
  defaultLeadSource?: string;
  status: "ACTIVE" | "INACTIVE";
  createdAt: string;
  updatedAt: string;
  organization?: {
    id: string;
    name: string;
    code?: string;
  };
  branch?: {
    id: string;
    branchName: string;
    branchCode?: string;
  };
  configuration?: {
    endpointUrl: string;
    method: "GET" | "POST";
    authHeader?: string;
    customHeaders?: Record<string, string>;
    syncInterval: string;
    fieldMapping?: {
      firstName?: string;
      lastName?: string;
      mobile?: string;
      email?: string;
      course?: string;
      branchCode?: string;
      remarks?: string;
    };
    lastSyncAt?: string | null;
    lastSyncStatus?: "SUCCESS" | "FAILED" | "PENDING";
    lastSyncSummary?: {
      totalFetched: number;
      totalCreated: number;
      totalDuplicates: number;
      totalErrors: number;
      syncedAt: string;
    };
    lastSyncError?: string | null;
  };
}

interface OrganizationOption {
  id: string;
  name: string;
  code?: string;
}

export function CrafzioExternalApiSync() {
  const token = useCRMStore((state) => state.token);
  const [connectors, setConnectors] = useState<ExternalConnector[]>([]);
  const [organizations, setOrganizations] = useState<OrganizationOption[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingConnector, setEditingConnector] = useState<ExternalConnector | null>(null);
  const [saving, setSaving] = useState(false);

  // Form State
  const [selectedOrgId, setSelectedOrgId] = useState("");
  const [connectorName, setConnectorName] = useState("");
  const [endpointUrl, setEndpointUrl] = useState("");
  const [method, setMethod] = useState<"GET" | "POST">("GET");
  const [authHeader, setAuthHeader] = useState("");
  const [syncInterval, setSyncInterval] = useState("15m");
  const [defaultLeadSource, setDefaultLeadSource] = useState("College API");
  const [fieldMapping, setFieldMapping] = useState({
    firstName: "student_name",
    lastName: "last_name",
    mobile: "mobile",
    email: "email",
    course: "course",
    branchCode: "branch",
    remarks: "message",
  });

  // Test State
  const [testingEndpoint, setTestingEndpoint] = useState(false);
  const [testResult, setTestResult] = useState<any>(null);

  // Syncing state per connector ID
  const [syncingId, setSyncingId] = useState<string | null>(null);

  const fetchOrganizations = async () => {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/crafzio/organizations`, {
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          setOrganizations(
            json.data.map((o: any) => ({
              id: o.id,
              name: o.name || o.organizationName,
              code: o.code || o.organizationCode || o.tenantSlug,
            }))
          );
        }
      }
    } catch (e) {
      console.error("Failed to fetch organizations", e);
    }
  };

  const fetchConnectors = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/crafzio/external-connectors`, {
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          setConnectors(json.data);
        }
      }
    } catch (e) {
      console.error("Failed to fetch external connectors", e);
      toast.error("Failed to load external API connectors");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrganizations();
    fetchConnectors();
  }, [token]);

  const handleOpenAdd = () => {
    setEditingConnector(null);
    setSelectedOrgId(organizations[0]?.id || "");
    setConnectorName("");
    setEndpointUrl("");
    setMethod("GET");
    setAuthHeader("");
    setSyncInterval("15m");
    setDefaultLeadSource("College API");
    setFieldMapping({
      firstName: "student_name",
      lastName: "last_name",
      mobile: "mobile",
      email: "email",
      course: "course",
      branchCode: "branch",
      remarks: "message",
    });
    setTestResult(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (conn: ExternalConnector) => {
    setEditingConnector(conn);
    setSelectedOrgId(conn.organizationId);
    setConnectorName(conn.name);
    setEndpointUrl(conn.configuration?.endpointUrl || "");
    setMethod(conn.configuration?.method || "GET");
    setAuthHeader(conn.configuration?.authHeader || "");
    setSyncInterval(conn.configuration?.syncInterval || "15m");
    setDefaultLeadSource(conn.defaultLeadSource || "College API");
    setFieldMapping({
      firstName: conn.configuration?.fieldMapping?.firstName || "student_name",
      lastName: conn.configuration?.fieldMapping?.lastName || "last_name",
      mobile: conn.configuration?.fieldMapping?.mobile || "mobile",
      email: conn.configuration?.fieldMapping?.email || "email",
      course: conn.configuration?.fieldMapping?.course || "course",
      branchCode: conn.configuration?.fieldMapping?.branchCode || "branch",
      remarks: conn.configuration?.fieldMapping?.remarks || "message",
    });
    setTestResult(null);
    setIsModalOpen(true);
  };

  const handleTestConnection = async () => {
    if (!endpointUrl) {
      toast.error("Please enter a College API Endpoint URL to test");
      return;
    }
    setTestingEndpoint(true);
    setTestResult(null);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/crafzio/external-connectors/test`, {
        method: "POST",
        headers: getAuthHeaders({
          "Content-Type": "application/json",
        }),
        body: JSON.stringify({
          endpointUrl,
          method,
          authHeader,
        }),
      });
      const json = await res.json();
      setTestResult(json.data);
      if (res.ok && json.success && json.data?.success) {
        toast.success(`Connected! HTTP ${json.data.status} ${json.data.statusText} (${json.data.responseTimeMs}ms)`);
      } else {
        toast.error(json.data?.error || json.message || "Failed to reach endpoint");
      }
    } catch (e: any) {
      toast.error("Network error testing college API endpoint");
    } finally {
      setTestingEndpoint(false);
    }
  };

  const handleSaveConnector = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrgId) {
      toast.error("Please select a target institution / organization");
      return;
    }
    if (!endpointUrl) {
      toast.error("College API Endpoint URL is required");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        id: editingConnector?.id,
        organizationId: selectedOrgId,
        name: connectorName.trim() || undefined,
        endpointUrl: endpointUrl.trim(),
        method,
        authHeader: authHeader.trim() || undefined,
        syncInterval,
        defaultLeadSource,
        fieldMapping,
        status: "ACTIVE",
      };

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/crafzio/external-connectors`, {
        method: "POST",
        headers: getAuthHeaders({
          "Content-Type": "application/json",
        }),
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (res.ok && json.success) {
        toast.success(editingConnector ? "Connector updated successfully!" : "External API Connector created!");
        setIsModalOpen(false);
        fetchConnectors();
      } else {
        toast.error(json.message || "Failed to save connector");
      }
    } catch (e) {
      toast.error("Error saving external connector");
    } finally {
      setSaving(false);
    }
  };

  const handleSyncNow = async (id: string, name: string) => {
    setSyncingId(id);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/crafzio/external-connectors/${id}/sync`, {
        method: "POST",
        headers: getAuthHeaders(),
      });

      const json = await res.json();
      if (res.ok && json.success) {
        const stats = json.data;
        toast.success(
          `Sync Finished for ${name}! Fetched: ${stats.totalFetched}, Created: ${stats.totalCreated}, Duplicates Skipped: ${stats.totalDuplicates}`
        );
        fetchConnectors();
      } else {
        toast.error(json.message || "Sync failed");
      }
    } catch (e) {
      toast.error("Network error executing sync");
    } finally {
      setSyncingId(null);
    }
  };

  const handleDeleteConnector = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete the connector "${name}"?`)) return;
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/crafzio/external-connectors/${id}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        toast.success("Connector deleted successfully");
        fetchConnectors();
      } else {
        toast.error(json.message || "Failed to delete connector");
      }
    } catch (e) {
      toast.error("Error deleting connector");
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-6 rounded-3xl text-white shadow-xl border border-indigo-900/40">
        <div className="flex items-center gap-4">
          <div className="h-12 w-12 rounded-2xl bg-indigo-500/20 text-indigo-400 border border-indigo-400/30 flex items-center justify-center flex-shrink-0 shadow-inner">
            <ArrowRightLeft className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black tracking-tight">External API Pull / Sync Connector</h1>
              <span className="text-[10px] font-black uppercase tracking-wider bg-indigo-500/30 text-indigo-300 border border-indigo-400/30 px-2 py-0.5 rounded-full">
                Zero-Access Mode
              </span>
            </div>
            <p className="text-xs text-slate-300 font-medium mt-1">
              Pull student inquiry leads directly from an institution's existing external API or database on a schedule. Zero access required by the college.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchConnectors}
            disabled={loading}
            className="p-2.5 bg-slate-800/80 hover:bg-slate-700/80 text-slate-300 rounded-xl border border-slate-700 transition"
            title="Refresh List"
          >
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
          </button>

          <button
            onClick={handleOpenAdd}
            className="px-4 py-2.5 bg-gradient-to-r from-indigo-500 to-blue-600 hover:from-indigo-600 hover:to-blue-700 text-white text-xs font-black rounded-xl shadow-lg shadow-indigo-600/30 transition flex items-center gap-2 cursor-pointer"
          >
            <Plus className="h-4 w-4 stroke-[3]" />
            <span>Add External API Connector</span>
          </button>
        </div>
      </div>

      {/* Feature Explainer Pill */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl border border-slate-200 bg-white shadow-2xs flex items-start gap-3">
          <div className="h-8 w-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-800">100% In-Platform Control</div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              You configure everything in Crafzio. No credentials, tokens, or CRM write access are ever shared with the college.
            </p>
          </div>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200 bg-white shadow-2xs flex items-start gap-3">
          <div className="h-8 w-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Clock className="h-4 w-4" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-800">Automated Background Sync</div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Crafzio calls the college's endpoint every 15 minutes, hourly, or on-demand to fetch fresh inquiries automatically.
            </p>
          </div>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200 bg-white shadow-2xs flex items-start gap-3">
          <div className="h-8 w-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-800">Smart Deduplication & Mapping</div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Incoming data fields are translated to CRM lead fields, and duplicates are automatically detected and skipped.
            </p>
          </div>
        </div>
      </div>

      {/* Connectors Table / Grid */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-black text-slate-800">Active External API Connectors</h3>
            <span className="text-[11px] font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
              {connectors.length}
            </span>
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center text-slate-400">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2 text-indigo-500" />
            <p className="text-xs font-bold">Loading API connectors...</p>
          </div>
        ) : connectors.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="h-12 w-12 rounded-2xl bg-indigo-50 text-indigo-500 mx-auto flex items-center justify-center">
              <Globe className="h-6 w-6" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-700">No External API Connectors Configured</h4>
              <p className="text-xs text-slate-400 max-w-md mx-auto mt-1">
                Click "Add External API Connector" to connect an existing college's API endpoint and start pulling student leads into their CRM.
              </p>
            </div>
            <button
              onClick={handleOpenAdd}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition"
            >
              + Add First Connector
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {connectors.map((c) => {
              const config = c.configuration || ({} as any);
              const isSyncing = syncingId === c.id;

              return (
                <div key={c.id} className="p-5 hover:bg-slate-50/60 transition flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-extrabold text-sm text-slate-900">{c.name}</span>
                      <span className="text-[10px] font-black uppercase bg-indigo-50 text-indigo-700 border border-indigo-200 px-2 py-0.5 rounded-full">
                        {c.organization?.name || "Institution"}
                      </span>
                      <span className="text-[10px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full uppercase">
                        {c.status}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-xs font-mono text-slate-600 overflow-x-auto">
                      <span className="font-bold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded text-[10px]">
                        {config.method || "GET"}
                      </span>
                      <span className="truncate max-w-xl text-slate-700">{config.endpointUrl}</span>
                    </div>

                    <div className="flex items-center gap-4 text-[11px] text-slate-500 pt-1">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3 text-slate-400" />
                        <span>Interval: {config.syncInterval || "15m"}</span>
                      </span>
                      {config.lastSyncAt ? (
                        <span className="flex items-center gap-1 text-slate-600">
                          <span>Last Sync: {new Date(config.lastSyncAt).toLocaleString()}</span>
                          {config.lastSyncSummary && (
                            <span className="text-emerald-600 font-bold ml-1">
                              (+{config.lastSyncSummary.totalCreated} new, {config.lastSyncSummary.totalDuplicates} dupes)
                            </span>
                          )}
                        </span>
                      ) : (
                        <span className="text-slate-400">Never synced yet</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-start lg:self-center shrink-0">
                    <button
                      onClick={() => handleSyncNow(c.id, c.name)}
                      disabled={isSyncing}
                      className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold rounded-xl border border-indigo-200 transition flex items-center gap-1.5 cursor-pointer"
                    >
                      {isSyncing ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          <span>Syncing...</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-3.5 w-3.5 fill-current" />
                          <span>Sync Now</span>
                        </>
                      )}
                    </button>

                    <button
                      onClick={() => handleOpenEdit(c)}
                      className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition"
                      title="Edit Connector"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>

                    <button
                      onClick={() => handleDeleteConnector(c.id, c.name)}
                      className="p-2 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl transition"
                      title="Delete Connector"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-100 space-y-6 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-black text-slate-800">
                  {editingConnector ? "Edit External API Connector" : "Add External API Pull Connector"}
                </h3>
                <p className="text-xs text-slate-500 font-medium">
                  Connect to the college's existing API directly inside Crafzio without giving them CRM access.
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-full"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveConnector} className="space-y-4">
              {/* Target Organization */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Target Institution / Organization <span className="text-rose-500">*</span>
                </label>
                <select
                  value={selectedOrgId}
                  onChange={(e) => setSelectedOrgId(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 font-medium text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white"
                  required
                >
                  <option value="">-- Choose Institution --</option>
                  {organizations.map((org) => (
                    <option key={org.id} value={org.id}>
                      {org.name} ({org.code || "Org"})
                    </option>
                  ))}
                </select>
              </div>

              {/* Connector Label / Name */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Connector Label / Name (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Vidyavahini College Admission Portal API"
                  value={connectorName}
                  onChange={(e) => setConnectorName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 font-medium text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              {/* Endpoint URL & Method */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-1">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Method</label>
                  <select
                    value={method}
                    onChange={(e) => setMethod(e.target.value as "GET" | "POST")}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white"
                  >
                    <option value="GET">GET</option>
                    <option value="POST">POST</option>
                  </select>
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    College API Endpoint URL <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="url"
                    placeholder="https://college.edu/api/v1/inquiries"
                    value={endpointUrl}
                    onChange={(e) => setEndpointUrl(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 font-mono text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                    required
                  />
                </div>
              </div>

              {/* Authentication / Secret Header */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Authentication / Headers (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Bearer your_token_here OR X-API-Key: secret_key"
                  value={authHeader}
                  onChange={(e) => setAuthHeader(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 font-mono text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Leave empty if the college endpoint is publicly accessible without authorization headers.
                </p>
              </div>

              {/* Sync Interval & Lead Source */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Sync Interval</label>
                  <select
                    value={syncInterval}
                    onChange={(e) => setSyncInterval(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 font-medium text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white"
                  >
                    <option value="15m">Every 15 minutes</option>
                    <option value="30m">Every 30 minutes</option>
                    <option value="hourly">Hourly</option>
                    <option value="daily">Daily</option>
                    <option value="manual">On-Demand (Manual Sync Only)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Default Lead Source</label>
                  <input
                    type="text"
                    value={defaultLeadSource}
                    onChange={(e) => setDefaultLeadSource(e.target.value)}
                    placeholder="College API"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 font-medium text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* Field Mapping Section */}
              <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/70 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-bold text-slate-800">
                    Field Mapping (College Field Name → CRM Field)
                  </div>
                  <span className="text-[10px] text-slate-400">Match college response keys</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div>
                    <label className="block text-[11px] text-slate-500 font-semibold mb-0.5">First Name Key</label>
                    <input
                      type="text"
                      value={fieldMapping.firstName}
                      onChange={(e) => setFieldMapping({ ...fieldMapping, firstName: e.target.value })}
                      placeholder="e.g. student_name or name"
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-500 font-semibold mb-0.5">Last Name Key</label>
                    <input
                      type="text"
                      value={fieldMapping.lastName}
                      onChange={(e) => setFieldMapping({ ...fieldMapping, lastName: e.target.value })}
                      placeholder="e.g. last_name"
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-500 font-semibold mb-0.5">Mobile Phone Key *</label>
                    <input
                      type="text"
                      value={fieldMapping.mobile}
                      onChange={(e) => setFieldMapping({ ...fieldMapping, mobile: e.target.value })}
                      placeholder="e.g. mobile or contact"
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white font-mono"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-500 font-semibold mb-0.5">Email Key</label>
                    <input
                      type="text"
                      value={fieldMapping.email}
                      onChange={(e) => setFieldMapping({ ...fieldMapping, email: e.target.value })}
                      placeholder="e.g. email"
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-500 font-semibold mb-0.5">Course Key</label>
                    <input
                      type="text"
                      value={fieldMapping.course}
                      onChange={(e) => setFieldMapping({ ...fieldMapping, course: e.target.value })}
                      placeholder="e.g. course or program"
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-500 font-semibold mb-0.5">Message / Remarks Key</label>
                    <input
                      type="text"
                      value={fieldMapping.remarks}
                      onChange={(e) => setFieldMapping({ ...fieldMapping, remarks: e.target.value })}
                      placeholder="e.g. message or notes"
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Test Button & Test Output */}
              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={handleTestConnection}
                  disabled={testingEndpoint || !endpointUrl}
                  className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                >
                  {testingEndpoint ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Testing Endpoint...</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5 fill-current" />
                      <span>Test Endpoint Now</span>
                    </>
                  )}
                </button>

                {testResult && (
                  <span
                    className={cn(
                      "text-xs font-bold flex items-center gap-1",
                      testResult.success ? "text-emerald-600" : "text-rose-600"
                    )}
                  >
                    {testResult.success ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
                    <span>
                      {testResult.success
                        ? `Reachable! ${testResult.detectedItemsCount || 0} records detected`
                        : testResult.error || "Failed"}
                    </span>
                  </span>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black rounded-xl shadow-md transition flex items-center gap-2 cursor-pointer"
                >
                  {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{editingConnector ? "Update Connector" : "Save & Activate Connector"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
