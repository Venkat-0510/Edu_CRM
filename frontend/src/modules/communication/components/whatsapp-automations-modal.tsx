"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { X, Clock, Plus, Play, Trash2, Zap } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api-client";

interface AutomationRule {
  id: string;
  name: string;
  triggerType: "FEE_REMINDER" | "COUNSELING_REMINDER" | "FOLLOWUP_REMINDER" | "NEW_LEAD" | "CUSTOM_SCHEDULE";
  templateName: string;
  scheduleTime: string;
  enabled: boolean;
  sentCount: number;
  lastRunAt?: string;
}

interface WhatsAppAutomationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  templates: { name: string }[];
}

export function WhatsAppAutomationsModal({
  isOpen,
  onClose,
  templates,
}: WhatsAppAutomationsModalProps) {
  const [rules, setRules] = useState<AutomationRule[]>([]);
  const [name, setName] = useState("");
  const [triggerType, setTriggerType] = useState<AutomationRule["triggerType"]>("FEE_REMINDER");
  const [templateName, setTemplateName] = useState("");
  const [scheduleDate, setScheduleDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [scheduleTime, setScheduleTime] = useState("10:00");
  const [saving, setSaving] = useState(false);

  const loadRules = async () => {
    try {
      const res = await apiFetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/whatsapp/automations`);
      const json = await res.json().catch(() => null);
      if (json?.success && Array.isArray(json.data)) {
        setRules(json.data);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadRules();
      if (!templateName && templates.length > 0) {
        setTemplateName(templates[0].name);
      }
    }
  }, [isOpen, templates]);

  if (!isOpen || typeof document === "undefined") return null;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !templateName) {
      toast.error("Please enter a rule name and select a template");
      return;
    }
    setSaving(true);
    try {
      const categoryMap: Record<string, string> = {
        FEE_REMINDER: "Fee Reminder",
        COUNSELING_REMINDER: "Counseling Reminder",
        FOLLOWUP_REMINDER: "Follow-up Reminder",
        NEW_LEAD: "Custom Automation",
        CUSTOM_SCHEDULE: "Custom Automation",
      };
      const res = await apiFetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/whatsapp/automations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          category: categoryMap[triggerType] || "Custom Automation",
          triggerType,
          templateName,
          startDate: scheduleDate ? new Date(`${scheduleDate}T${scheduleTime || "10:00"}:00`).toISOString() : undefined,
          nextExecutionAt: scheduleDate ? new Date(`${scheduleDate}T${scheduleTime || "10:00"}:00`).toISOString() : undefined,
          scheduleConfig: { scheduleDate, scheduleTime },
        }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success && json.data) {
        setRules((prev) => [json.data, ...prev]);
        setName("");
        toast.success("Automation rule created");
      } else {
        toast.error(json?.message || "Failed to create rule");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (rule: AutomationRule) => {
    const res = await apiFetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/whatsapp/automations/${rule.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enabled: !rule.enabled }),
    });
    if (res.ok) {
      setRules((prev) => prev.map((r) => (r.id === rule.id ? { ...r, enabled: !r.enabled } : r)));
      toast.success(`Rule ${!rule.enabled ? "enabled" : "paused"}`);
    }
  };

  const handleRunNow = async (rule: AutomationRule) => {
    const res = await apiFetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/whatsapp/automations/${rule.id}/run-now`, {
      method: "POST",
    });
    const json = await res.json().catch(() => null);
    if (res.ok && json?.success) {
      toast.success(`Executed "${rule.name}" (${json.data?.dispatched ?? 0} matched)`);
      loadRules();
    }
  };

  const handleDelete = async (id: string) => {
    const res = await apiFetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/whatsapp/automations/${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setRules((prev) => prev.filter((r) => r.id !== id));
      toast.success("Automation rule deleted");
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="w-full max-w-4xl rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Zap className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Automated Template Scheduler</h3>
              <p className="text-xs text-slate-500">
                Schedule automatic WhatsApp templates for Fee Reminders, Counseling, Follow-ups & more
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto">
          <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 bg-slate-50 p-4 rounded-xl border border-slate-200 items-center">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Rule name (e.g. Daily Fee Reminder)"
              className="lg:col-span-3 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800"
              required
            />
            <select
              value={triggerType}
              onChange={(e) => setTriggerType(e.target.value as any)}
              className="lg:col-span-2 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800"
            >
              <option value="FEE_REMINDER">Fee Reminder</option>
              <option value="COUNSELING_REMINDER">Counseling Reminder</option>
              <option value="FOLLOWUP_REMINDER">Follow-up Reminder</option>
              <option value="NEW_LEAD">New Lead Welcome</option>
              <option value="CUSTOM_SCHEDULE">Custom Schedule</option>
            </select>
            <select
              value={templateName}
              onChange={(e) => setTemplateName(e.target.value)}
              className="lg:col-span-2 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800"
              required
            >
              <option value="">Select Template</option>
              {templates.map((t) => (
                <option key={t.name} value={t.name}>
                  {t.name}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={scheduleDate}
              onChange={(e) => setScheduleDate(e.target.value)}
              className="lg:col-span-2 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800"
            />
            <input
              type="time"
              value={scheduleTime}
              onChange={(e) => setScheduleTime(e.target.value)}
              className="lg:col-span-2 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800"
            />
            <button
              type="submit"
              disabled={saving}
              className="lg:col-span-1 w-full flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </form>

          <div className="space-y-2">
            {rules.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-400">
                No automation rules yet. Create one above to start scheduling templates.
              </div>
            ) : (
              rules.map((r) => (
                <div
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 bg-white"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-800">{r.name}</span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                        {r.triggerType.replace("_", " ")}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-slate-500 mt-1">
                      <span>Template: <strong>{r.templateName}</strong></span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" /> {r.scheduleTime}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggle(r)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                        r.enabled ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {r.enabled ? "Active" : "Paused"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRunNow(r)}
                      title="Run Now"
                      className="p-1.5 rounded-lg text-indigo-600 hover:bg-indigo-50 cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(r.id)}
                      title="Delete"
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
