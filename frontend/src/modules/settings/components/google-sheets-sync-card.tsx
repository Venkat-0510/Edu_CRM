"use client";

import React, { useState, useEffect } from "react";
import { FileSpreadsheet, RefreshCw, Copy, CheckCircle2, Lock, Save } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api-client";
import { useCRMStore } from "@/store/use-crm-store";

const ALL_SYNC_MODULES = [
  "Leads",
  "Follow-ups",
  "Counseling",
  "Admissions",
  "Students",
  "Finance",
] as const;

export function GoogleSheetsSyncCard() {
  const user = useCRMStore((s) => s.user);
  const activeCatalogKeys: string[] = (user as any)?.activeCatalogKeys || [];
  const isSuperAdmin =
    (user?.role || "").toLowerCase().includes("super") ||
    (user?.designation || "").toLowerCase().includes("super") ||
    (user as any)?.isPlatformOwner;

  // Gated by Crafzio subscription catalog key `google_sheets_sync` (if catalog keys are enforced)
  const hasSubscriptionAccess =
    isSuperAdmin ||
    activeCatalogKeys.length === 0 ||
    activeCatalogKeys.includes("google_sheets_sync");

  const [spreadsheetId, setSpreadsheetId] = useState("");
  const [enabledModules, setEnabledModules] = useState<string[]>([
    "Leads",
    "Follow-ups",
    "Counseling",
    "Admissions",
    "Students",
    "Finance",
  ]);
  const [appsScript, setAppsScript] = useState("");
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [showScript, setShowScript] = useState(false);

  useEffect(() => {
    if (!hasSubscriptionAccess) return;
    apiFetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/google-sheets/config`)
      .then((r) => r.json())
      .then((json) => {
        if (json?.success && json?.data) {
          setSpreadsheetId(json.data.spreadsheetId || "");
          if (Array.isArray(json.data.enabledModules)) {
            setEnabledModules(json.data.enabledModules);
          }
          if (json.data.lastSyncedAt) setLastSyncedAt(json.data.lastSyncedAt);
        }
      })
      .catch(() => null);
  }, [hasSubscriptionAccess]);

  const toggleModule = (mod: string) => {
    setEnabledModules((prev) =>
      prev.includes(mod) ? prev.filter((m) => m !== mod) : [...prev, mod]
    );
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await apiFetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/google-sheets/config`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spreadsheetId, enabledModules }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success) {
        toast.success("Google Sheets configuration saved");
      } else {
        toast.error(json?.message || "Failed to save configuration");
      }
    } catch {
      toast.error("Failed to connect to backend");
    } finally {
      setSaving(false);
    }
  };

  const handleSyncNow = async () => {
    setSyncing(true);
    try {
      const res = await apiFetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/google-sheets/sync-now`, {
        method: "POST",
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success) {
        setLastSyncedAt(json.data?.lastSyncedAt || new Date().toISOString());
        toast.success("Synced CRM modules to Google Sheets!");
      } else {
        toast.error(json?.message || "Sync failed");
      }
    } catch {
      toast.error("Failed to sync with Google Sheets");
    } finally {
      setSyncing(false);
    }
  };

  const handleLoadScript = async () => {
    if (appsScript) {
      setShowScript(!showScript);
      return;
    }
    try {
      const res = await apiFetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/google-sheets/apps-script`);
      const json = await res.json().catch(() => null);
      if (json?.success && json?.data?.script) {
        setAppsScript(json.data.script);
        setShowScript(true);
      }
    } catch {
      toast.error("Could not load Apps Script template");
    }
  };

  if (!hasSubscriptionAccess) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
            <Lock className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">Google Sheets Two-Way Sync</h3>
            <p className="text-xs text-slate-600">
              This feature requires the <code className="font-mono">google_sheets_sync</code> subscription add-on in Crafzio Admin.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100">
            <FileSpreadsheet className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">Google Sheets Two-Way Sync</h3>
            <p className="text-xs text-slate-500">
              Sync Leads, Follow-ups, Counseling, Admissions, Students, and Finance with Google Drive
            </p>
          </div>
        </div>
        {lastSyncedAt && (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Last synced: {new Date(lastSyncedAt).toLocaleString()}
          </span>
        )}
      </div>

      <div className="space-y-2">
        <label className="text-xs font-bold text-slate-700 block">
          Google Spreadsheet ID
        </label>
        <input
          type="text"
          value={spreadsheetId}
          onChange={(e) => setSpreadsheetId(e.target.value)}
          placeholder="e.g. 1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms"
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
        />
      </div>

      <div className="space-y-2">
        <label className="text-xs font-bold text-slate-700 block">
          Modules to Sync (Tabs in Spreadsheet)
        </label>
        <div className="flex flex-wrap gap-2">
          {ALL_SYNC_MODULES.map((mod) => {
            const active = enabledModules.includes(mod);
            return (
              <button
                key={mod}
                type="button"
                onClick={() => toggleModule(mod)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  active
                    ? "bg-emerald-50 border-emerald-300 text-emerald-700"
                    : "bg-slate-50 border-slate-200 text-slate-500"
                }`}
              >
                {mod}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-2">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
        >
          <Save className="h-3.5 w-3.5" />
          <span>{saving ? "Saving..." : "Save Config"}</span>
        </button>

        <button
          type="button"
          onClick={handleSyncNow}
          disabled={syncing || !spreadsheetId}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
          <span>{syncing ? "Syncing..." : "Sync All Now"}</span>
        </button>

        <button
          type="button"
          onClick={handleLoadScript}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
        >
          <Copy className="h-3.5 w-3.5" />
          <span>{showScript ? "Hide Apps Script" : "Get Two-Way Apps Script"}</span>
        </button>
      </div>

      {showScript && appsScript && (
        <div className="space-y-2 pt-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700">
              Google Apps Script (Extensions → Apps Script)
            </span>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(appsScript);
                toast.success("Apps Script copied to clipboard");
              }}
              className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
            >
              Copy Script
            </button>
          </div>
          <pre className="p-3 rounded-xl bg-slate-900 text-slate-100 text-[11px] overflow-x-auto max-h-56">
            {appsScript}
          </pre>
        </div>
      )}
    </div>
  );
}
