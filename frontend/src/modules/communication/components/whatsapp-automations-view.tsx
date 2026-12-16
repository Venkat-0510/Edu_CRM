"use client";

import React, { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import {
  Zap,
  Plus,
  Play,
  Pause,
  Copy,
  Trash2,
  Edit,
  Eye,
  Clock,
  CheckCircle2,
  XCircle,
  Send,
  History,
  X,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api-client";
import { useSystemBranches } from "@/lib/use-system-branches";

const CATEGORIES = [
  "Fee Reminder",
  "Counseling Reminder",
  "Follow-up Reminder",
  "Admission Update",
  "Meeting Reminder",
  "Document Pending Reminder",
  "Custom Automation",
];

const TRIGGER_TYPES = [
  { value: "EVENT_BASED", label: "Event-based" },
  { value: "BEFORE_DATE", label: "Before a date" },
  { value: "ON_DATE", label: "On a date" },
  { value: "AFTER_DATE", label: "After a date" },
  { value: "RECURRING", label: "Recurring schedule" },
  { value: "CUSTOM_SCHEDULE", label: "Custom schedule" },
];

export function WhatsAppAutomationsView() {
  const { branches } = useSystemBranches();
  const [activeTab, setActiveTab] = useState<"automations" | "executions">("automations");
  const [automations, setAutomations] = useState<any[]>([]);
  const [executions, setExecutions] = useState<any[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [branchFilter, setBranchFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  // Builder Modal
  const [builderOpen, setBuilderOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [form, setForm] = useState({
    name: "",
    description: "",
    category: "Fee Reminder",
    triggerType: "BEFORE_DATE",
    triggerEvent: "installment_due_date",
    templateName: "",
    templateLanguage: "en",
    branchId: "",
    offsetDays: "3",
    scheduleTime: "10:00",
    timezone: "Asia/Kolkata",
    quietHoursStart: "21:00",
    quietHoursEnd: "08:00",
    status: "ACTIVE",
    conditions: [{ logicalOperator: "AND", field: "outstanding_fee", operator: "GT", value: "0" }],
  });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [autoRes, execRes, tplRes] = await Promise.all([
        apiFetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/whatsapp/automations`),
        apiFetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/whatsapp/automations/executions/history`),
        apiFetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/whatsapp/templates`),
      ]);
      const [autoJson, execJson, tplJson] = await Promise.all([
        autoRes.json().catch(() => null),
        execRes.json().catch(() => null),
        tplRes.json().catch(() => null),
      ]);
      if (autoJson?.success && Array.isArray(autoJson.data)) setAutomations(autoJson.data);
      if (execJson?.success && Array.isArray(execJson.data)) setExecutions(execJson.data);
      const tpls = Array.isArray(tplJson?.data) ? tplJson.data : Array.isArray(tplJson) ? tplJson : [];
      setTemplates(tpls);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const filteredAutomations = useMemo(() => {
    return automations.filter((a) => {
      if (categoryFilter !== "ALL" && a.category !== categoryFilter) return false;
      if (branchFilter !== "ALL" && (a.branchId || "") !== branchFilter) return false;
      if (statusFilter !== "ALL" && a.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        if (
          !String(a.name || "").toLowerCase().includes(q) &&
          !String(a.templateName || "").toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [automations, categoryFilter, branchFilter, statusFilter, search]);

  const openCreate = () => {
    setEditingItem(null);
    setForm({
      name: "",
      description: "",
      category: "Fee Reminder",
      triggerType: "BEFORE_DATE",
      triggerEvent: "installment_due_date",
      templateName: templates[0]?.name || "",
      templateLanguage: "en",
      branchId: "",
      offsetDays: "3",
      scheduleTime: "10:00",
      timezone: "Asia/Kolkata",
      quietHoursStart: "21:00",
      quietHoursEnd: "08:00",
      status: "ACTIVE",
      conditions: [{ logicalOperator: "AND", field: "outstanding_fee", operator: "GT", value: "0" }],
    });
    setBuilderOpen(true);
  };

  const openEdit = (item: any) => {
    setEditingItem(item);
    setForm({
      name: item.name || "",
      description: item.description || "",
      category: item.category || "Fee Reminder",
      triggerType: item.triggerType || "BEFORE_DATE",
      triggerEvent: item.triggerEvent || "",
      templateName: item.templateName || "",
      templateLanguage: item.templateLanguage || "en",
      branchId: item.branchId || "",
      offsetDays: String(item.scheduleConfig?.offsetDays ?? "3"),
      scheduleTime: item.scheduleConfig?.scheduleTime || "10:00",
      timezone: item.timezone || "Asia/Kolkata",
      quietHoursStart: item.quietHoursStart || "21:00",
      quietHoursEnd: item.quietHoursEnd || "08:00",
      status: item.status || "ACTIVE",
      conditions: item.conditions?.length
        ? item.conditions
        : [{ logicalOperator: "AND", field: "outstanding_fee", operator: "GT", value: "0" }],
    });
    setBuilderOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: form.name,
      description: form.description,
      category: form.category,
      triggerType: form.triggerType,
      triggerEvent: form.triggerEvent,
      templateName: form.templateName,
      templateLanguage: form.templateLanguage,
      branchId: form.branchId || null,
      scheduleConfig: { offsetDays: Number(form.offsetDays || 0), scheduleTime: form.scheduleTime },
      timezone: form.timezone,
      quietHoursStart: form.quietHoursStart,
      quietHoursEnd: form.quietHoursEnd,
      status: form.status,
      conditions: form.conditions,
    };

    const url = editingItem
      ? `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/whatsapp/automations/${editingItem.id}`
      : `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/whatsapp/automations`;
    const res = await apiFetch(url, {
      method: editingItem ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => null);
    if (res.ok && json?.success) {
      toast.success(editingItem ? "Automation updated" : "Automation created");
      setBuilderOpen(false);
      loadAll();
    } else {
      toast.error(json?.message || "Failed to save automation");
    }
  };

  const toggleStatus = async (item: any) => {
    const nextStatus = item.status === "ACTIVE" ? "PAUSED" : "ACTIVE";
    const res = await apiFetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/whatsapp/automations/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      toast.success(`Automation ${nextStatus === "ACTIVE" ? "activated" : "paused"}`);
      loadAll();
    }
  };

  const handleDuplicate = async (item: any) => {
    const res = await apiFetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/whatsapp/automations/${item.id}/duplicate`, {
      method: "POST",
    });
    if (res.ok) {
      toast.success("Automation duplicated");
      loadAll();
    }
  };

  const handleRunNow = async (item: any) => {
    const res = await apiFetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/whatsapp/automations/${item.id}/run-now`, {
      method: "POST",
    });
    const json = await res.json().catch(() => null);
    if (res.ok && json?.success) {
      toast.success(`Executed "${item.name}": ${json.data?.sent ?? 0} sent, ${json.data?.failed ?? 0} failed`);
      loadAll();
    }
  };

  const handleDelete = async (item: any) => {
    const res = await apiFetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/whatsapp/automations/${item.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      toast.success("Automation deleted");
      loadAll();
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100">
            <Zap className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-extrabold text-slate-900">WhatsApp Template Automations</h1>
            <p className="text-xs text-slate-500">
              Schedule automated Fee, Counseling, Follow-up, Admission, Meeting & Document reminders
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab(activeTab === "automations" ? "executions" : "automations")}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <History className="h-4 w-4 text-slate-500" />
            <span>{activeTab === "automations" ? "Execution History" : "Back to Automations"}</span>
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#635BDB] text-white text-xs font-bold hover:bg-[#5148C7] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Create Automation</span>
          </button>
        </div>
      </div>

      {activeTab === "automations" ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5 space-y-4">
          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search automations or templates..."
                className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-xs text-slate-700"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-700"
            >
              <option value="ALL">All Categories</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-700"
            >
              <option value="ALL">All Branches</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-700"
            >
              <option value="ALL">All Status</option>
              <option value="ACTIVE">Active</option>
              <option value="PAUSED">Paused</option>
            </select>
          </div>

          {/* Table */}
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                <tr>
                  <th className="p-3">Automation Name</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">Trigger</th>
                  <th className="p-3">WhatsApp Template</th>
                  <th className="p-3">Branch</th>
                  <th className="p-3">Next Execution</th>
                  <th className="p-3">Last Execution</th>
                  <th className="p-3">Sent</th>
                  <th className="p-3">Failed</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={11} className="p-8 text-center text-slate-400">Loading automations...</td>
                  </tr>
                ) : filteredAutomations.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="p-8 text-center text-slate-400">
                      No automations found. Click "Create Automation" to add one.
                    </td>
                  </tr>
                ) : (
                  filteredAutomations.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="p-3 font-bold text-slate-800">{item.name}</td>
                      <td className="p-3 text-slate-600">{item.category}</td>
                      <td className="p-3 text-slate-600">{item.triggerType}</td>
                      <td className="p-3 font-mono text-indigo-600">{item.templateName}</td>
                      <td className="p-3 text-slate-600">
                        {branches.find((b) => b.id === item.branchId)?.name || "All Branches"}
                      </td>
                      <td className="p-3 text-slate-500">
                        {item.nextExecutionAt ? new Date(item.nextExecutionAt).toLocaleString() : "—"}
                      </td>
                      <td className="p-3 text-slate-500">
                        {item.lastExecutionAt ? new Date(item.lastExecutionAt).toLocaleString() : "Never"}
                      </td>
                      <td className="p-3 font-bold text-emerald-600">{item.messagesSent ?? 0}</td>
                      <td className="p-3 font-bold text-rose-600">{item.failedMessages ?? 0}</td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                            item.status === "ACTIVE"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={() => openEdit(item)} title="Edit" className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer">
                            <Edit className="h-3.5 w-3.5" />
                          </button>
                          <button onClick={() => toggleStatus(item)} title={item.status === "ACTIVE" ? "Pause" : "Activate"} className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50 cursor-pointer">
                            {item.status === "ACTIVE" ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                          </button>
                          <button onClick={() => handleRunNow(item)} title="Run Now" className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 cursor-pointer">
                            <Send className="h-3.5 w-3.5" />
                          </button>
                          <button onClick={() => handleDuplicate(item)} title="Duplicate" className="p-1.5 rounded-lg text-indigo-600 hover:bg-indigo-50 cursor-pointer">
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button onClick={() => handleDelete(item)} title="Delete" className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5">
          <h2 className="text-sm font-bold text-slate-800 mb-3">Execution History</h2>
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                <tr>
                  <th className="p-3">Recipient</th>
                  <th className="p-3">Template</th>
                  <th className="p-3">Scheduled Time</th>
                  <th className="p-3">Actual Send Time</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Retries</th>
                  <th className="p-3">Error</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {executions.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-400">No execution logs yet.</td>
                  </tr>
                ) : (
                  executions.map((ex) => (
                    <tr key={ex.id}>
                      <td className="p-3 font-medium text-slate-800">
                        {ex.recipientName} ({ex.recipientPhone})
                      </td>
                      <td className="p-3 font-mono text-indigo-600">{ex.templateName}</td>
                      <td className="p-3 text-slate-500">{new Date(ex.scheduledFor).toLocaleString()}</td>
                      <td className="p-3 text-slate-500">{ex.sentAt ? new Date(ex.sentAt).toLocaleString() : "—"}</td>
                      <td className="p-3 font-bold">{ex.status}</td>
                      <td className="p-3">{ex.retryCount ?? 0}</td>
                      <td className="p-3 text-rose-600">{ex.errorMessage || "—"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Builder Modal */}
      {builderOpen && typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
            <div className="w-full max-w-2xl rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
                <h3 className="text-sm font-bold text-slate-900">
                  {editingItem ? "Edit WhatsApp Automation" : "Create WhatsApp Automation"}
                </h3>
                <button onClick={() => setBuilderOpen(false)} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleSave} className="p-6 space-y-4 overflow-y-auto text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Automation Name *</label>
                    <input
                      type="text"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      required
                      className="w-full rounded-xl border border-slate-200 px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Category *</label>
                    <select
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2"
                    >
                      {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Trigger Type *</label>
                    <select
                      value={form.triggerType}
                      onChange={(e) => setForm({ ...form, triggerType: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2"
                    >
                      {TRIGGER_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">WhatsApp Template *</label>
                    <select
                      value={form.templateName}
                      onChange={(e) => setForm({ ...form, templateName: e.target.value })}
                      required
                      className="w-full rounded-xl border border-slate-200 px-3 py-2"
                    >
                      <option value="">-- Select Approved Template --</option>
                      {templates.map((t) => <option key={t.name} value={t.name}>{t.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Branch Scope</label>
                    <select
                      value={form.branchId}
                      onChange={(e) => setForm({ ...form, branchId: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2"
                    >
                      <option value="">All Branches</option>
                      {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Schedule Time</label>
                    <input
                      type="time"
                      value={form.scheduleTime}
                      onChange={(e) => setForm({ ...form, scheduleTime: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                  <button type="button" onClick={() => setBuilderOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 font-semibold text-slate-600">
                    Cancel
                  </button>
                  <button type="submit" className="px-5 py-2 rounded-xl bg-[#635BDB] text-white font-bold hover:bg-[#5148C7] cursor-pointer">
                    {editingItem ? "Save Changes" : "Create Automation"}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
