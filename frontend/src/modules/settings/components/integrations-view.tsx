"use client";

import React, { useState, useEffect } from "react";
import {
  Blocks,
  MessageSquare,
  Save,
  Link,
  HelpCircle,
  Copy,
  CheckCircle,
  Info,
  RefreshCw,
  Eye,
  EyeOff,
  Lock,
  Key,
  Database,
  Globe,
  FileSpreadsheet,
  Building2,
  Video,
  Calendar,
  ExternalLink
} from "lucide-react";
import { toast } from "sonner";
import { GoogleSheetsSyncCard } from "./google-sheets-sync-card";
import { useCRMStore } from "@/store/use-crm-store";
import { hasActionPermission } from "@/lib/use-permissions";
import { cn } from "@/lib/utils";
import { LeadSourcesManager } from "./lead-sources-manager";

interface IntegrationsViewProps {
  initialTab?: "integrations" | "api-keys" | "lead-sources" | "google-meet";
  onViewChange?: (view: string) => void;
}

export function IntegrationsView({ initialTab = "integrations", onViewChange }: IntegrationsViewProps) {
  const [activeTab, setActiveTab] = useState<"integrations" | "google-meet" | "lead-sources" | "website-api" | "google-sheets">(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get("tab");
      if (tabParam === "lead-sources" || tabParam === "google-meet" || tabParam === "integrations") return tabParam;
      if (window.location.pathname.includes("lead-sources")) return "lead-sources";
      if (window.location.pathname.includes("google-meet")) return "google-meet";
    }
    return initialTab === "lead-sources" ? "lead-sources" : initialTab === "google-meet" ? "google-meet" : "integrations";
  });

  const handleSelectTab = (tab: "integrations" | "google-meet" | "lead-sources" | "website-api" | "google-sheets") => {
    setActiveTab(tab);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", tab);
      window.history.pushState({}, "", url.toString());
    }
  };

  useEffect(() => {
    const handlePopState = () => {
      if (typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        const tabParam = params.get("tab");
        if (tabParam === "lead-sources" || tabParam === "google-meet" || tabParam === "integrations") {
          setActiveTab(tabParam);
        } else if (window.location.pathname.includes("lead-sources")) {
          setActiveTab("lead-sources");
        } else if (window.location.pathname.includes("google-meet")) {
          setActiveTab("google-meet");
        } else {
          setActiveTab("integrations");
        }
      }
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    if (initialTab && initialTab !== "api-keys") {
      const resolved = initialTab === "lead-sources" ? "lead-sources" : initialTab === "google-meet" ? "google-meet" : "integrations";
      setActiveTab(resolved);
    }
  }, [initialTab]);

  // WhatsApp settings state
  const [businessName, setBusinessName] = useState("");
  const [metaBusinessId, setMetaBusinessId] = useState("");
  const [whatsappBusinessAccountId, setWhatsappBusinessAccountId] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [phoneNumberId, setPhoneNumberId] = useState("");
  const [appId, setAppId] = useState("");
  const [appSecret, setAppSecret] = useState("");
  const [accessToken, setAccessToken] = useState("");
  const [verifyToken, setVerifyToken] = useState("");
  const [webhookSecret, setWebhookSecret] = useState("");
  const [graphApiVersion, setGraphApiVersion] = useState("v24.0");
  const [status, setStatus] = useState<"CONNECTED" | "DISCONNECTED">("DISCONNECTED");
  const [lastApiSync, setLastApiSync] = useState("Never");

  // Track whether secrets exist in backend (for masked display & selective updates)
  const [hasAccessToken, setHasAccessToken] = useState(false);
  const [hasVerifyToken, setHasVerifyToken] = useState(false);
  const [hasAppSecret, setHasAppSecret] = useState(false);
  const [hasWebhookSecret, setHasWebhookSecret] = useState(false);

  // Eye toggles for sensitive fields
  const [showAccessToken, setShowAccessToken] = useState(false);
  const [showVerifyToken, setShowVerifyToken] = useState(false);
  const [showAppSecret, setShowAppSecret] = useState(false);
  const [showWebhookSecret, setShowWebhookSecret] = useState(false);

  // Security password confirmation modal
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Environment proxy settings state
  const [useNgrok, setUseNgrok] = useState(false);
  const [ngrokUrl, setNgrokUrl] = useState("");
  const [copiedNgrok, setCopiedNgrok] = useState(false);

  // Google Meet settings state
  const [meetClientId, setMeetClientId] = useState("");
  const [meetClientSecret, setMeetClientSecret] = useState("");
  const [meetRefreshToken, setMeetRefreshToken] = useState("");
  const [showMeetSecret, setShowMeetSecret] = useState(false);
  const [showMeetRefreshToken, setShowMeetRefreshToken] = useState(false);
  const [meetStatus, setMeetStatus] = useState<"CONNECTED" | "DISCONNECTED">("DISCONNECTED");
  const [meetIsCustom, setMeetIsCustom] = useState(false);
  const [meetLoading, setMeetLoading] = useState(false);
  const [meetSaving, setMeetSaving] = useState(false);
  const [meetTesting, setMeetTesting] = useState(false);
  const [meetTestResult, setMeetTestResult] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  const token = useCRMStore((state) => state.token);
  const user = useCRMStore((state) => state.user);
  const canManageIntegrations = hasActionPermission(user, "integrations.manage");
  const activePanel = useCRMStore((state) => state.activePanel);
  const selectedBranchId = useCRMStore((state) => state.selectedBranchId);
  const activeBranchId = user?.branchId || selectedBranchId || "";

  const userRole = `${user?.roleTemplate || ''} ${user?.designation || ''} ${user?.role || ''}`.toLowerCase();
  const isSuperAdmin =
    activePanel === "SUPER_ADMIN" ||
    user?.role === "SUPER_ADMIN" ||
    userRole.includes("super admin") ||
    userRole.includes("superadmin") ||
    user?.email === "admin@vtech.com";

  // Branch selector state
  const [branchesList, setBranchesList] = useState<{ id: string; name: string }[]>([]);
  const [selectedBranch, setSelectedBranch] = useState<string>(() => {
    if (selectedBranchId && selectedBranchId !== "branch-all") return selectedBranchId;
    if (isSuperAdmin) return "";
    return activeBranchId && activeBranchId !== "branch-all" ? activeBranchId : "";
  });

  // Sync with sidebar branch selector; non-super-admin is always restricted to their assigned branch
  useEffect(() => {
    if (isSuperAdmin) {
      if (selectedBranchId && selectedBranchId !== "branch-all") {
        setSelectedBranch(selectedBranchId);
      } else if (selectedBranchId === "branch-all") {
        setSelectedBranch("");
      }
    } else {
      const userBranch = user?.branchId && user.branchId !== "branch-all" ? user.branchId : (selectedBranchId && selectedBranchId !== "branch-all" ? selectedBranchId : "");
      if (userBranch && selectedBranch !== userBranch) {
        setSelectedBranch(userBranch);
      }
    }
  }, [isSuperAdmin, user?.branchId, selectedBranchId]);

  const getEffectiveToken = () => {
    return token || (typeof window !== "undefined" ? localStorage.getItem("token") : null);
  };

  // Fetch branches list for dropdown (Super Admin only)
  useEffect(() => {
    if (!isSuperAdmin) return;
    const fetchBranches = async () => {
      try {
        const authToken = getEffectiveToken();
        const headers: Record<string, string> = {};
        if (authToken) headers["Authorization"] = `Bearer ${authToken}`;

        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/branches?limit=100`, { headers });
        if (res.ok) {
          const result = await res.json();
          if (result.success && result.data?.items) {
            const formatted = result.data.items.map((b: any) => ({
              id: b.id,
              name: b.branchCode ? `${b.branchName} (${b.branchCode})` : b.branchName,
            }));
            setBranchesList(formatted);
          }
        }
      } catch (err) {
        console.error("Failed to fetch branches list:", err);
      }
    };

    fetchBranches();
  }, []);

  // Load saved proxy settings immediately on component mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const storedUseNgrok = localStorage.getItem("system_use_ngrok") === "true";
      const storedNgrokUrl = localStorage.getItem("system_ngrok_url") || process.env.NEXT_PUBLIC_NGROK_URL || "";
      setUseNgrok(storedUseNgrok);
      setNgrokUrl(storedNgrokUrl);
    }
  }, []);

  const activeBaseUrl = useNgrok && ngrokUrl
    ? (ngrokUrl.startsWith("http") ? ngrokUrl.replace(/\/$/, "") : `https://${ngrokUrl.replace(/\/$/, "")}`)
    : `${(process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1").replace(/\/api\/v1\/?$/, "")}`;
  const webhookUrl = `${activeBaseUrl}/api/v1/whatsapp/webhook`;
  const ngrokCommand = "ngrok http 3001";

  const effectiveBranchId = selectedBranch || (activeBranchId && activeBranchId !== "branch-all" ? activeBranchId : "");

  useEffect(() => {
    const fetchWhatsAppSettings = async () => {
      try {
        setLoading(true);
        const authToken = getEffectiveToken();
        const headers: Record<string, string> = {};
        if (authToken) {
          headers["Authorization"] = `Bearer ${authToken}`;
        }
        if (effectiveBranchId) {
          headers["x-branch-id"] = effectiveBranchId;
        }

        const url = effectiveBranchId
          ? `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/whatsapp/integration?branchId=${encodeURIComponent(effectiveBranchId)}`
          : `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/whatsapp/integration`;

        const res = await fetch(url, { headers });

        if (res.ok) {
          const result = await res.json();
          if (result.success && result.data) {
            const data = result.data;
            setBusinessName(data.businessName || "");
            setMetaBusinessId(data.metaBusinessId || "");
            setWhatsappBusinessAccountId(data.whatsappBusinessAccountId || "");
            setPhoneNumber(data.phoneNumber || "");
            setPhoneNumberId(data.phoneNumberId || "");
            setAppId(data.appId || "");
            setGraphApiVersion(data.graphApiVersion || "v24.0");
            setStatus(data.status === "CONNECTED" ? "CONNECTED" : "DISCONNECTED");
            setLastApiSync(data.lastApiSync ? new Date(data.lastApiSync).toLocaleString() : "Never");

            setHasAccessToken(Boolean(data.hasAccessToken || (data.accessToken && data.accessToken !== "••••••••")));
            setHasVerifyToken(Boolean(data.hasVerifyToken || (data.verifyToken && data.verifyToken !== "••••••••")));
            setHasAppSecret(Boolean(data.hasAppSecret || (data.appSecret && data.appSecret !== "••••••••")));
            setHasWebhookSecret(Boolean(data.hasWebhookSecret || (data.webhookSecret && data.webhookSecret !== "••••••••")));

            // Keep secret inputs blank for security; backend retains stored values if submitted blank
            setAppSecret("");
            setAccessToken("");
            setVerifyToken("");
            setWebhookSecret("");
            return;
          }
        }

        // Reset form for branch with no integration configured
        setBusinessName("");
        setMetaBusinessId("");
        setWhatsappBusinessAccountId("");
        setPhoneNumber("");
        setPhoneNumberId("");
        setAppId("");
        setAppSecret("");
        setAccessToken("");
        setVerifyToken("");
        setWebhookSecret("");
        setHasAccessToken(false);
        setHasVerifyToken(false);
        setHasAppSecret(false);
        setHasWebhookSecret(false);
        setGraphApiVersion("v24.0");
        setStatus("DISCONNECTED");
        setLastApiSync("Never");
      } catch (err) {
        console.error("Failed to fetch WhatsApp settings:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchWhatsAppSettings();
  }, [token, effectiveBranchId]);

  const handleTestConnection = async () => {
    const authToken = getEffectiveToken();
    if (!authToken) return;
    try {
      setSaving(true);
      const headers: Record<string, string> = {
        Authorization: `Bearer ${authToken}`,
      };
      if (effectiveBranchId) headers["x-branch-id"] = effectiveBranchId;

      const url = effectiveBranchId
        ? `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/whatsapp/test-connection?branchId=${encodeURIComponent(effectiveBranchId)}`
        : `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/whatsapp/test-connection`;

      const res = await fetch(url, {
        method: "POST",
        headers,
      });
      const result = await res.json();
      if (res.ok && result.success) {
        setStatus("CONNECTED");
        setLastApiSync(new Date().toLocaleString());
        if (result.data?.businessName) setBusinessName(result.data.businessName);
        toast.success("WhatsApp Meta API connection test successful!", {
          description: `Verified with Meta Cloud API (${result.metaDetails?.display_phone_number || result.metaDetails?.verified_name || "Connected"}).`,
        });
      } else {
        setStatus("DISCONNECTED");
        toast.error(result.message || "WhatsApp connection test failed.");
      }
    } catch (err) {
      toast.error("Error testing Meta API connection.");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveWhatsAppTrigger = (e: React.FormEvent) => {
    e.preventDefault();
    const authToken = getEffectiveToken();
    if (!authToken) {
      toast.error("Authentication required.");
      return;
    }
    setConfirmPassword("");
    setShowConfirmPassword(false);
    setShowConfirmModal(true);
  };

  const executeSaveWhatsApp = async () => {
    if (!confirmPassword.trim()) {
      toast.error("Password verification required to authorize saving sensitive API credentials.");
      return;
    }

    setSaving(true);
    setShowConfirmModal(false);
    try {
      const authToken = getEffectiveToken();
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (authToken) headers["Authorization"] = `Bearer ${authToken}`;
      if (effectiveBranchId) headers["x-branch-id"] = effectiveBranchId;

      const url = effectiveBranchId
        ? `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/whatsapp/integration?branchId=${encodeURIComponent(effectiveBranchId)}`
        : `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/whatsapp/integration`;

      const res = await fetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify({
          businessName: businessName.trim(),
          metaBusinessId: metaBusinessId.trim(),
          whatsappBusinessAccountId: whatsappBusinessAccountId.trim(),
          phoneNumber: phoneNumber.trim(),
          phoneNumberId: phoneNumberId.trim(),
          appId: appId.trim(),
          appSecret: appSecret.trim(),
          accessToken: accessToken.trim(),
          verifyToken: verifyToken.trim(),
          webhookSecret: webhookSecret.trim(),
          graphApiVersion: graphApiVersion.trim(),
          status,
          confirmPassword,
        }),
      });

      const result = await res.json();
      if (res.ok && result.success) {
        const data = result.data;
        setStatus(data.status === "CONNECTED" ? "CONNECTED" : "DISCONNECTED");
        setLastApiSync(data.lastApiSync ? new Date(data.lastApiSync).toLocaleString() : "Never");
        if (data.businessName) setBusinessName(data.businessName);
        if (data.hasAccessToken !== undefined) setHasAccessToken(Boolean(data.hasAccessToken));
        if (data.hasVerifyToken !== undefined) setHasVerifyToken(Boolean(data.hasVerifyToken));
        if (data.hasAppSecret !== undefined) setHasAppSecret(Boolean(data.hasAppSecret));
        if (data.hasWebhookSecret !== undefined) setHasWebhookSecret(Boolean(data.hasWebhookSecret));
        setAccessToken("");
        setVerifyToken("");
        setAppSecret("");
        setWebhookSecret("");

        toast.success("WhatsApp credentials verified and updated successfully!", {
          description: `Integration connection status: ${data.status}.`,
        });
      } else {
        toast.error(result.message || "Failed to update and verify integration details.");
      }
    } catch (err) {
      toast.error("Network error occurred while saving integration.");
    } finally {
      setSaving(false);
      setConfirmPassword("");
    }
  };

  const fetchGoogleMeetSettings = async () => {
    try {
      setMeetLoading(true);
      const authToken = getEffectiveToken();
      const headers: Record<string, string> = {};
      if (authToken) headers["Authorization"] = `Bearer ${authToken}`;

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/communication/google-meet/status`, { headers });
      if (res.ok) {
        const json = await res.json();
        setMeetStatus(json.configured ? "CONNECTED" : "DISCONNECTED");
      }

      if (authToken) {
        const credRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/communication/google-meet/credentials`, { headers });
        if (credRes.ok) {
          const credData = await credRes.json();
          if (credData.isCustom && credData.details) {
            setMeetIsCustom(true);
            setMeetClientId(credData.details.clientId || "");
          } else if (credData.details?.clientId) {
            setMeetIsCustom(false);
            setMeetClientId(credData.details.clientId);
          }
        }
      }
    } catch (err) {
      console.warn("Failed to load Google Meet settings:", err);
    } finally {
      setMeetLoading(false);
    }
  };

  useEffect(() => {
    fetchGoogleMeetSettings();
  }, [effectiveBranchId]);

  const handleSaveGoogleMeet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!meetClientId.trim() || !meetClientSecret.trim() || !meetRefreshToken.trim()) {
      toast.error("Please fill in Client ID, Client Secret, and Refresh Token");
      return;
    }
    setMeetSaving(true);
    try {
      const authToken = getEffectiveToken();
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (authToken) headers["Authorization"] = `Bearer ${authToken}`;

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/communication/google-meet/credentials`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          clientId: meetClientId.trim(),
          clientSecret: meetClientSecret.trim(),
          refreshToken: meetRefreshToken.trim(),
          branchId: effectiveBranchId || undefined,
        }),
      });

      const json = await res.json();
      if (res.ok && json.success) {
        toast.success("Google Meet credentials updated successfully for your institution!");
        setMeetIsCustom(true);
        setMeetStatus("CONNECTED");
        setMeetClientSecret("");
        setMeetRefreshToken("");
      } else {
        toast.error(json.message || "Failed to update Google Meet credentials");
      }
    } catch (err) {
      toast.error("Network error occurred while saving credentials");
    } finally {
      setMeetSaving(false);
    }
  };

  const handleTestGoogleMeet = async () => {
    setMeetTesting(true);
    setMeetTestResult(null);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/communication/google-meet/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          summary: "Test 1-on-1 Student Counseling Session",
          date: new Date().toISOString().split("T")[0],
          time: "11:00 AM",
          studentName: "Test Student",
          counselorName: user?.firstName || "Counselor",
        }),
      });
      const json = await res.json();
      if (res.ok && json.data?.meetingLink) {
        setMeetTestResult(json.data.meetingLink);
        toast.success("Test Google Meet link generated successfully!");
      } else {
        toast.error("Failed to generate test meeting link");
      }
    } catch (err) {
      toast.error("Network error while generating test link");
    } finally {
      setMeetTesting(false);
    }
  };

  const handleSaveProxy = (e: React.FormEvent) => {
    e.preventDefault();
    if (typeof window !== "undefined") {
      let cleanedUrl = ngrokUrl.trim();
      if (cleanedUrl && !cleanedUrl.startsWith("http://") && !cleanedUrl.startsWith("https://")) {
        cleanedUrl = `https://${cleanedUrl}`;
      }
      cleanedUrl = cleanedUrl.replace(/\/$/, "");

      const activeNgrokMode = useNgrok || Boolean(cleanedUrl);

      localStorage.setItem("system_use_ngrok", activeNgrokMode ? "true" : "false");
      localStorage.setItem("system_ngrok_url", cleanedUrl);
      setUseNgrok(activeNgrokMode);
      setNgrokUrl(cleanedUrl);

      window.dispatchEvent(new Event("storage"));

      toast.success("API Proxy Environment configuration updated!", {
        description: activeNgrokMode
          ? `Switched to ngrok mode with URL: ${cleanedUrl || "(empty)"}`
          : "Switched to localhost development mode.",
      });
    }
  };

  const handleCopyWebhook = () => {
    navigator.clipboard.writeText(webhookUrl);
    setCopied(true);
    toast.success("Webhook URL copied to clipboard");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyNgrokCommand = () => {
    navigator.clipboard.writeText(ngrokCommand);
    setCopiedNgrok(true);
    toast.success("Ngrok command copied to clipboard");
    setTimeout(() => setCopiedNgrok(false), 2000);
  };

  return (
    <div className="space-y-6 pb-12 w-full max-w-full min-w-0 overflow-x-hidden">
      {/* Header Banner */}
      <div className="bg-card border border-border p-6 rounded-3xl shadow-sm min-w-0 w-full flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="p-3 rounded-2xl bg-indigo-600/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 flex-shrink-0">
            <Blocks className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-black text-foreground tracking-tight truncate">
              Integrations
            </h1>
            <p className="text-xs text-muted-foreground truncate">
              Configure branch integrations, WhatsApp Business APIs, Lead Sources, and live webhooks
            </p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-border gap-1 overflow-x-auto">
        <button
          onClick={() => {
            handleSelectTab("integrations");
            onViewChange?.("integrations");
          }}
          className={cn(
            "px-5 py-3 text-xs font-bold border-b-2 cursor-pointer transition-all flex-shrink-0 flex items-center gap-2",
            activeTab === "integrations"
              ? "border-[#635BDB] text-[#635BDB]"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <Blocks className="h-4 w-4" />
          WhatsApp Business API
        </button>
        <button
          onClick={() => {
            handleSelectTab("google-meet");
          }}
          className={cn(
            "px-5 py-3 text-xs font-bold border-b-2 cursor-pointer transition-all flex-shrink-0 flex items-center gap-2",
            activeTab === "google-meet"
              ? "border-[#635BDB] text-[#635BDB]"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <Video className="h-4 w-4 text-emerald-600" />
          Google Meet & Calendar
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("website-api")}
          className={cn(
            "px-5 py-3 text-xs font-bold border-b-2 cursor-pointer transition-all flex-shrink-0 flex items-center gap-2",
            activeTab === "website-api"
              ? "border-[#635BDB] text-[#635BDB]"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <Globe className="h-4 w-4" />
          Website API
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("google-sheets")}
          className={cn(
            "px-5 py-3 text-xs font-bold border-b-2 cursor-pointer transition-all flex-shrink-0 flex items-center gap-2",
            activeTab === "google-sheets"
              ? "border-[#635BDB] text-[#635BDB]"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <FileSpreadsheet className="h-4 w-4" />
          Google Sheets
        </button>
      </div>

      {isSuperAdmin && !selectedBranch ? (
        <div className="bg-card border border-border rounded-3xl p-8 shadow-sm flex flex-col items-center justify-center text-center space-y-4 max-w-lg mx-auto my-8">
          <div className="h-12 w-12 rounded-2xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center">
            <Building2 className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-extrabold text-foreground">Select a Branch</h3>
            <p className="text-xs text-muted-foreground">
              Choose which branch you want to configure integrations for.
            </p>
          </div>
          <select
            value={selectedBranch}
            onChange={(e) => setSelectedBranch(e.target.value)}
            className="w-full max-w-xs px-4 py-2.5 rounded-2xl border border-input bg-background text-xs font-bold text-foreground cursor-pointer outline-none focus:ring-2 focus:ring-indigo-500/30"
          >
            <option value="">-- Select Branch --</option>
            {branchesList.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
      ) : activeTab === "google-sheets" ? (
        <GoogleSheetsSyncCard />
      ) : activeTab === "website-api" ? (
        <div className="bg-card border border-border rounded-3xl p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b border-border pb-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-indigo-50 text-[#635BDB] flex items-center justify-center">
                <Globe className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-foreground">Website API & Lead Ingestion</h3>
                <p className="text-xs text-muted-foreground">
                  Connect your college website API or form webhook to sync leads automatically
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1.5">
              <label className="font-bold text-foreground block">Website Leads API URL</label>
              <input
                type="url"
                defaultValue={typeof window !== "undefined" ? localStorage.getItem("crm_website_api_url") || "" : ""}
                onChange={(e) => typeof window !== "undefined" && localStorage.setItem("crm_website_api_url", e.target.value)}
                placeholder="https://your-college-website.com/api/leads"
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <label className="font-bold text-foreground block">Website API Key / Token</label>
              <input
                type="password"
                defaultValue={typeof window !== "undefined" ? localStorage.getItem("crm_website_api_key") || "" : ""}
                onChange={(e) => typeof window !== "undefined" && localStorage.setItem("crm_website_api_key", e.target.value)}
                placeholder="Enter your website API key"
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="rounded-xl bg-muted/40 border border-border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-bold text-muted-foreground uppercase block">CRM Inbound Webhook URL</span>
              <code className="text-xs font-mono text-foreground">http://localhost:3001/api/v1/website-leads/webhook</code>
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/website-leads/webhook`);
                toast.success("Website Webhook URL copied");
              }}
              className="px-3 py-1.5 rounded-lg border border-border bg-background text-xs font-semibold hover:bg-muted cursor-pointer"
            >
              Copy URL
            </button>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => toast.success("Website API settings saved")}
              className="px-4 py-2 rounded-xl bg-[#635BDB] text-white text-xs font-bold hover:bg-[#5148C7] cursor-pointer"
            >
              Save Website API
            </button>
          </div>
        </div>
      ) : activeTab === "google-meet" ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Google Meet Config Card */}
            <div className="lg:col-span-8 bg-card border border-border rounded-3xl p-6 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-border pb-4 gap-3">
                <div>
                  <h3 className="text-sm font-extrabold text-foreground flex items-center gap-2">
                    <Video className="h-4.5 w-4.5 text-emerald-600" /> Google Meet & Calendar API Setup
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Automated Google Meet link generation for scheduled counseling & instant WhatsApp dispatch
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold border",
                      meetStatus === "CONNECTED"
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : "bg-slate-50 text-slate-500 border-slate-200"
                    )}
                  >
                    <span className={cn("h-1.5 w-1.5 rounded-full", meetStatus === "CONNECTED" ? "bg-emerald-500 animate-pulse" : "bg-slate-400")} />
                    {meetStatus === "CONNECTED" ? "CONNECTED" : "DISCONNECTED"}
                  </span>
                  {meetIsCustom ? (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                      Custom Org Creds
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                      Global System Default
                    </span>
                  )}
                </div>
              </div>

              {meetLoading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-emerald-600" />
                </div>
              ) : (
                <form onSubmit={handleSaveGoogleMeet} autoComplete="off" className="space-y-5 text-xs">
                  <div className="space-y-4">
                    {/* Client ID */}
                    <div className="space-y-1.5">
                      <label className="font-bold text-foreground">Google OAuth Client ID *</label>
                      <input
                        type="text"
                        required
                        autoComplete="off"
                        placeholder="e.g. YOUR_CLIENT_ID.apps.googleusercontent.com"
                        value={meetClientId}
                        onChange={(e) => setMeetClientId(e.target.value)}
                        className="w-full bg-background border border-input rounded-2xl px-4 py-2.5 text-xs font-mono font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                      />
                      <p className="text-[11px] text-muted-foreground">
                        From Google Cloud Console &gt; APIs &amp; Services &gt; Credentials &gt; OAuth 2.0 Client IDs
                      </p>
                    </div>

                    {/* Client Secret */}
                    <div className="space-y-1.5">
                      <label className="font-bold text-foreground">Google OAuth Client Secret *</label>
                      <div className="relative">
                        <input
                          type={showMeetSecret ? "text" : "password"}
                          required
                          autoComplete="new-password"
                          placeholder="Enter Google OAuth Client Secret"
                          value={meetClientSecret}
                          onChange={(e) => setMeetClientSecret(e.target.value)}
                          className="w-full bg-background border border-input rounded-2xl px-4 py-2.5 pr-10 text-xs font-mono font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                        />
                        <button
                          type="button"
                          onClick={() => setShowMeetSecret(!showMeetSecret)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1 cursor-pointer"
                        >
                          {showMeetSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    {/* Refresh Token */}
                    <div className="space-y-1.5">
                      <label className="font-bold text-foreground">Google OAuth Refresh Token *</label>
                      <div className="relative">
                        <input
                          type={showMeetRefreshToken ? "text" : "password"}
                          required
                          autoComplete="new-password"
                          placeholder="Enter Google OAuth Refresh Token"
                          value={meetRefreshToken}
                          onChange={(e) => setMeetRefreshToken(e.target.value)}
                          className="w-full bg-background border border-input rounded-2xl px-4 py-2.5 pr-10 text-xs font-mono font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                        />
                        <button
                          type="button"
                          onClick={() => setShowMeetRefreshToken(!showMeetRefreshToken)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1 cursor-pointer"
                        >
                          {showMeetRefreshToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        Permanent OAuth token with <code>https://www.googleapis.com/auth/calendar</code> scope to provision Meet sessions.
                      </p>
                    </div>
                  </div>

                  {/* Test Result Card */}
                  {meetTestResult && (
                    <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs flex items-center gap-1.5">
                          <CheckCircle className="h-4 w-4 text-emerald-600" />
                          Live Google Meet Created:
                        </span>
                        <a
                          href={meetTestResult}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-bold text-emerald-700 underline flex items-center gap-1"
                        >
                          <span>Open Test Room</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                      <code className="block bg-white p-2 rounded-xl text-xs font-mono border border-emerald-200 text-emerald-950 font-bold select-all">
                        {meetTestResult}
                      </code>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-border">
                    <button
                      type="button"
                      disabled={meetTesting}
                      onClick={handleTestGoogleMeet}
                      className="px-4 py-2.5 rounded-xl border border-border bg-background hover:bg-muted text-foreground text-xs font-bold transition cursor-pointer flex items-center gap-2 disabled:opacity-50"
                    >
                      <RefreshCw className={cn("h-3.5 w-3.5 text-emerald-600", meetTesting && "animate-spin")} />
                      <span>{meetTesting ? "Testing..." : "Test Connection & Generate Link"}</span>
                    </button>

                    <button
                      type="submit"
                      disabled={meetSaving}
                      className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer flex items-center gap-2 disabled:opacity-50 shadow-sm"
                    >
                      <Save className="h-4 w-4" />
                      <span>{meetSaving ? "Saving..." : "Save Institution Credentials"}</span>
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Google Cloud Setup Instructions Guide (Right Column) */}
            <div className="lg:col-span-4 space-y-6">
              <div className="bg-card border border-border rounded-3xl p-6 shadow-sm space-y-4">
                <h4 className="text-sm font-extrabold text-foreground flex items-center gap-2">
                  <Info className="h-4 w-4 text-emerald-600" /> How to Setup or Update Credentials
                </h4>

                <div className="space-y-3 text-xs text-muted-foreground leading-relaxed">
                  <div className="p-3 rounded-2xl bg-muted/40 border border-border space-y-1">
                    <strong className="text-foreground block font-bold">Step 1: Enable Google Calendar API</strong>
                    <p className="text-[11px]">
                      Visit Google Cloud Console and ensure the Google Calendar API is activated for your project:
                    </p>
                    <a
                      href="https://console.developers.google.com/apis/api/calendar-json.googleapis.com/overview"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] text-indigo-600 font-bold hover:underline inline-flex items-center gap-1 mt-1"
                    >
                      <span>Enable Calendar API</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>

                  <div className="p-3 rounded-2xl bg-muted/40 border border-border space-y-1">
                    <strong className="text-foreground block font-bold">Step 2: OAuth Consent Screen</strong>
                    <p className="text-[11px]">
                      Under <em>APIs &amp; Services &gt; OAuth consent screen</em>, set Publishing status to <strong>Testing</strong> and add your counselor email address to <strong>Test users</strong>.
                    </p>
                  </div>

                  <div className="p-3 rounded-2xl bg-muted/40 border border-border space-y-1">
                    <strong className="text-foreground block font-bold">Step 3: Web Client Credentials</strong>
                    <p className="text-[11px]">
                      Under <em>Credentials</em>, create an <strong>OAuth 2.0 Client ID</strong> (Web application) and add <code>https://developers.google.com/oauthplayground</code> to Authorized redirect URIs.
                    </p>
                  </div>

                  <div className="p-3 rounded-2xl bg-muted/40 border border-border space-y-1">
                    <strong className="text-foreground block font-bold">Step 4: Generate Refresh Token</strong>
                    <p className="text-[11px]">
                      Open OAuth Playground, configure your custom Client ID &amp; Secret, authorize the <code>https://www.googleapis.com/auth/calendar</code> scope, and click <em>Exchange authorization code for tokens</em>.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* WhatsApp Config Card */}
            <div className="lg:col-span-8 bg-card border border-border rounded-3xl p-6 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-border pb-4 gap-3">
                <div>
                  <h3 className="text-sm font-extrabold text-foreground flex items-center gap-2">
                    <MessageSquare className="h-4.5 w-4.5 text-emerald-500" /> WhatsApp Business API Setup
                  </h3>
                  <p className="text-xs text-muted-foreground">Setup branch-specific official Meta credentials</p>
                </div>

                <div className="flex items-center gap-3">
                  {isSuperAdmin && branchesList.length > 0 && (
                    <div className="flex items-center gap-2 bg-muted/40 border border-border px-3 py-1.5 rounded-2xl">
                      <Building2 className="h-3.5 w-3.5 text-indigo-500" />
                      <span className="text-[11px] font-bold text-muted-foreground whitespace-nowrap">Branch:</span>
                      <select
                        value={selectedBranch}
                        onChange={(e) => setSelectedBranch(e.target.value)}
                        className="text-xs font-extrabold bg-transparent text-foreground cursor-pointer outline-none"
                      >
                        {branchesList.map((b) => (
                          <option key={b.id} value={b.id} className="bg-card text-foreground">
                            {b.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Read-Only Status Indicator */}
                  <div className="flex items-center gap-1">
                    {status === "CONNECTED" ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        CONNECTED
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold bg-slate-50 text-slate-500 border border-slate-200">
                        <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                        DISCONNECTED
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-indigo-600" />
                </div>
              ) : (
                <form onSubmit={handleSaveWhatsAppTrigger} autoComplete="off" className="space-y-5 text-xs">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {/* Business Name */}
                    <div className="space-y-1.5">
                      <label className="font-bold text-foreground">Business Display Name *</label>
                      <input
                        type="text"
                        required
                        autoComplete="off"
                        placeholder="Enter business display name"
                        value={businessName}
                        onChange={(e) => setBusinessName(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-input bg-background text-foreground font-semibold placeholder:text-muted-foreground/50"
                      />
                    </div>

                    {/* Meta Business ID */}
                    <div className="space-y-1.5">
                      <label className="font-bold text-foreground">Business Portfolio ID (Meta Business ID)</label>
                      <input
                        type="text"
                        autoComplete="off"
                        placeholder="Enter Meta Business Suite ID"
                        value={metaBusinessId}
                        onChange={(e) => setMetaBusinessId(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-input bg-background text-foreground font-semibold placeholder:text-muted-foreground/50"
                      />
                    </div>

                    {/* WABA ID */}
                    <div className="space-y-1.5">
                      <label className="font-bold text-foreground">WhatsApp Business Account ID *</label>
                      <input
                        type="text"
                        required
                        autoComplete="off"
                        placeholder="Enter WABA Account ID"
                        value={whatsappBusinessAccountId}
                        onChange={(e) => setWhatsappBusinessAccountId(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-input bg-background text-foreground font-semibold placeholder:text-muted-foreground/50"
                      />
                    </div>

                    {/* Phone Number */}
                    <div className="space-y-1.5">
                      <label className="font-bold text-foreground">Phone Number *</label>
                      <input
                        type="text"
                        required
                        autoComplete="off"
                        placeholder="e.g. +91 98765 43210"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-input bg-background text-foreground font-semibold placeholder:text-muted-foreground/50"
                      />
                    </div>

                    {/* Phone Number ID */}
                    <div className="space-y-1.5">
                      <label className="font-bold text-foreground">Phone Number ID *</label>
                      <input
                        type="text"
                        required
                        autoComplete="off"
                        placeholder="Enter Phone Number ID (from Meta Developer Portal)"
                        value={phoneNumberId}
                        onChange={(e) => setPhoneNumberId(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-input bg-background text-foreground font-semibold placeholder:text-muted-foreground/50"
                      />
                    </div>

                    {/* App ID */}
                    <div className="space-y-1.5">
                      <label className="font-bold text-foreground">Meta App ID (optional)</label>
                      <input
                        type="text"
                        autoComplete="off"
                        placeholder="Enter App ID"
                        value={appId}
                        onChange={(e) => setAppId(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-input bg-background text-foreground font-semibold placeholder:text-muted-foreground/50"
                      />
                    </div>

                    {/* App Secret */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="font-bold text-foreground">Meta App Secret (optional)</label>
                        {hasAppSecret && (
                          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                            <CheckCircle className="h-3 w-3" /> Configured
                          </span>
                        )}
                      </div>
                      <div className="relative flex items-center">
                        <input
                          type={showAppSecret ? "text" : "password"}
                          autoComplete="new-password"
                          placeholder={hasAppSecret ? "Configured in database (leave blank to keep)" : "Enter App Secret"}
                          value={appSecret}
                          onChange={(e) => setAppSecret(e.target.value)}
                          className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-input bg-background text-foreground font-semibold placeholder:text-muted-foreground/50"
                        />
                        <button
                          type="button"
                          onClick={() => setShowAppSecret(!showAppSecret)}
                          className="absolute right-3 text-muted-foreground hover:text-foreground cursor-pointer focus:outline-none"
                        >
                          {showAppSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    {/* Verify Token */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="font-bold text-foreground">Verify Token *</label>
                        {hasVerifyToken && (
                          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                            <CheckCircle className="h-3 w-3" /> Configured
                          </span>
                        )}
                      </div>
                      <div className="relative flex items-center">
                        <input
                          type={showVerifyToken ? "text" : "password"}
                          required={!hasVerifyToken}
                          autoComplete="new-password"
                          placeholder={hasVerifyToken ? "Configured in database (leave blank to keep)" : "Define verification token"}
                          value={verifyToken}
                          onChange={(e) => setVerifyToken(e.target.value)}
                          className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-input bg-background text-foreground font-semibold placeholder:text-muted-foreground/50"
                        />
                        <button
                          type="button"
                          onClick={() => setShowVerifyToken(!showVerifyToken)}
                          className="absolute right-3 text-muted-foreground hover:text-foreground cursor-pointer focus:outline-none"
                        >
                          {showVerifyToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    {/* Webhook Secret */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="font-bold text-foreground">Webhook Secret (optional)</label>
                        {hasWebhookSecret && (
                          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                            <CheckCircle className="h-3 w-3" /> Configured
                          </span>
                        )}
                      </div>
                      <div className="relative flex items-center">
                        <input
                          type={showWebhookSecret ? "text" : "password"}
                          autoComplete="new-password"
                          placeholder={hasWebhookSecret ? "Configured in database (leave blank to keep)" : "Enter webhook secret"}
                          value={webhookSecret}
                          onChange={(e) => setWebhookSecret(e.target.value)}
                          className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-input bg-background text-foreground font-semibold placeholder:text-muted-foreground/50"
                        />
                        <button
                          type="button"
                          onClick={() => setShowWebhookSecret(!showWebhookSecret)}
                          className="absolute right-3 text-muted-foreground hover:text-foreground cursor-pointer focus:outline-none"
                        >
                          {showWebhookSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    {/* Graph API Version */}
                    <div className="space-y-1.5">
                      <label className="font-bold text-foreground">Graph API Version</label>
                      <input
                        type="text"
                        autoComplete="off"
                        placeholder="e.g. v24.0"
                        value={graphApiVersion}
                        onChange={(e) => setGraphApiVersion(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-input bg-background text-foreground font-semibold placeholder:text-muted-foreground/50"
                      />
                    </div>

                    {/* Last Sync */}
                    <div className="space-y-1.5">
                      <label className="font-bold text-muted-foreground flex items-center gap-1">
                        <RefreshCw className="h-3.5 w-3.5 text-slate-400" /> Last API Sync
                      </label>
                      <div className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-muted/30 text-muted-foreground font-bold">
                        {lastApiSync}
                      </div>
                    </div>
                  </div>

                  {/* Access Token */}
                  <div className="space-y-1.5">
                    <label className="font-bold text-foreground flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span>Meta Access Token *</span>
                        {hasAccessToken && (
                          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                            <CheckCircle className="h-3 w-3" /> Configured
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowAccessToken(!showAccessToken)}
                        className="text-indigo-600 hover:text-indigo-700 font-bold flex items-center gap-1 cursor-pointer focus:outline-none"
                      >
                        {showAccessToken ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        <span>{showAccessToken ? "Mask Secret" : "Show Secret"}</span>
                      </button>
                    </label>
                    <textarea
                      rows={3}
                      required={!hasAccessToken}
                      autoComplete="off"
                      placeholder={hasAccessToken ? "Token configured securely in database (leave blank to keep current token)" : "Paste permanent Meta Developer Access Token"}
                      value={accessToken}
                      onChange={(e) => setAccessToken(e.target.value)}
                      className={cn(
                        "w-full px-3.5 py-2.5 rounded-xl border border-input bg-background text-foreground font-semibold placeholder:text-muted-foreground/50 leading-relaxed font-mono text-[11px]",
                        !showAccessToken && "password-masked-textarea"
                      )}
                    />
                  </div>

                  {/* Form Actions */}
                  {canManageIntegrations && (
                    <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-4 border-t border-border">
                      <button
                        type="button"
                        onClick={handleTestConnection}
                        disabled={saving}
                        className="w-full sm:w-auto px-4 py-2.5 rounded-2xl border border-border bg-muted/30 hover:bg-muted text-foreground font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
                      >
                        <RefreshCw className={cn("h-3.5 w-3.5 text-emerald-600", saving && "animate-spin")} /> Test Live Connection
                      </button>
                      <button
                        type="submit"
                        disabled={saving}
                        className="w-full sm:w-auto px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md shadow-indigo-600/20 cursor-pointer"
                      >
                        <Save className="h-4 w-4" /> {saving ? "Verifying..." : "Save & Verify Credentials"}
                      </button>
                    </div>
                  )}
                </form>
              )}
            </div>

            {/* Webhook & Environment Cards */}
            <div className="lg:col-span-4 space-y-6">
              {/* Environment Proxy */}
              <div className="bg-card border border-border rounded-3xl p-5 shadow-sm space-y-4">
                <h4 className="text-xs font-extrabold text-foreground flex items-center gap-2">
                  <RefreshCw className="h-4 w-4 text-indigo-500" /> API Environment Mode
                </h4>
                <p className="text-[11px] text-muted-foreground leading-normal font-medium">
                  Switch environment to local development (localhost) or webhook testing mode (ngrok tunnel).
                </p>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setUseNgrok(false)}
                    className={cn(
                      "flex-1 py-2 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer",
                      !useNgrok
                        ? "bg-indigo-600 border-indigo-600 text-white shadow-sm"
                        : "bg-background border-border text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Development
                  </button>
                  <button
                    type="button"
                    onClick={() => setUseNgrok(true)}
                    className={cn(
                      "flex-1 py-2 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer",
                      useNgrok
                        ? "bg-indigo-600 border-indigo-600 text-white shadow-sm"
                        : "bg-background border-border text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Testing (Ngrok)
                  </button>
                </div>

                {useNgrok && (
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-extrabold text-muted-foreground uppercase tracking-wider">
                      Ngrok Tunnel URL
                    </label>
                    <input
                      type="url"
                      required
                      placeholder="https://xxxx.ngrok-free.app"
                      value={ngrokUrl}
                      onChange={(e) => setNgrokUrl(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-input bg-background text-[11px] text-foreground font-semibold placeholder:text-muted-foreground/50"
                    />
                  </div>
                )}

                <div className="space-y-1.5 bg-slate-500/5 border border-slate-500/10 rounded-2xl p-3 text-[10px] text-muted-foreground font-medium font-mono">
                  <div className="flex items-center justify-between mb-1.5 font-sans">
                    <span className="font-extrabold text-foreground">Ngrok Command Helper</span>
                    <button
                      type="button"
                      onClick={handleCopyNgrokCommand}
                      className="text-indigo-600 hover:text-indigo-700 font-bold hover:underline cursor-pointer"
                    >
                      {copiedNgrok ? "Copied!" : "Copy"}
                    </button>
                  </div>
                  <code className="block font-mono bg-muted/60 p-2 rounded border border-border text-slate-700 dark:text-slate-300 break-all select-all font-semibold">
                    {ngrokCommand}
                  </code>
                </div>

                <button
                  type="button"
                  onClick={handleSaveProxy}
                  className="w-full py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Save className="h-4.5 w-4.5" /> Save Proxy Mode
                </button>
              </div>

              {/* Webhook Info */}
              <div className="bg-card border border-border rounded-3xl p-5 shadow-sm space-y-4">
                <h4 className="text-xs font-extrabold text-foreground flex items-center gap-2">
                  <Link className="h-4 w-4 text-indigo-500" /> Webhook Integration Details
                </h4>
                <p className="text-[11px] text-muted-foreground leading-normal font-medium font-sans">
                  Incoming messages from all branches will land on a single central webhook callback. Meta routes them to appropriate branches based on phone number identifiers.
                </p>

                <div className="space-y-2">
                  <label className="text-[10px] font-extrabold text-muted-foreground uppercase tracking-wider">
                    Webhook URL
                  </label>
                  <div className="flex rounded-xl border border-border bg-muted/40 p-1.5 items-center justify-between gap-1 text-[11px]">
                    <span className="font-mono text-muted-foreground truncate select-all px-1">
                      {webhookUrl}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyWebhook}
                      className="p-1.5 rounded-lg bg-card hover:bg-muted text-foreground border border-border flex-shrink-0 cursor-pointer"
                      title="Copy Link"
                    >
                      {copied ? (
                        <CheckCircle className="h-3.5 w-3.5 text-emerald-500 animate-pulse" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="space-y-1 bg-indigo-500/5 border border-indigo-500/10 rounded-2xl p-3.5 text-xs text-indigo-800 dark:text-indigo-400 font-medium font-sans">
                  <div className="flex items-center gap-1.5 mb-1">
                    <Info className="h-4 w-4 text-indigo-500" />
                    <span className="font-extrabold">Active Verify Token</span>
                  </div>
                  <p className="text-[10px] text-muted-foreground mb-2">
                    Configure this value on your WhatsApp webhook subscription page:
                  </p>
                  <span className="font-mono bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 font-bold px-2 py-0.5 rounded border border-indigo-500/20">
                    {verifyToken
                      ? "(Unsaved verify token entered)"
                      : hasVerifyToken
                      ? "•••••••• (Configured securely in database)"
                      : "(Define in settings)"}
                  </span>
                </div>
              </div>

              {/* Instructions */}
              <div className="bg-card border border-border rounded-3xl p-5 shadow-sm space-y-4">
                <h4 className="text-xs font-extrabold text-foreground flex items-center gap-2 font-sans">
                  <HelpCircle className="h-4 w-4 text-slate-500" /> Integration Steps
                </h4>
                <ul className="space-y-2.5 text-[11px] text-muted-foreground font-medium list-decimal pl-4 font-sans">
                  <li>Log in to Meta Developer Portal and select your app.</li>
                  <li>Add "WhatsApp" product inside the app workspace.</li>
                  <li>Go to **WhatsApp &rarr; Configuration** on left menu.</li>
                  <li>Click **Edit** next to Webhooks, copy callback URL from above and input your Verify Token.</li>
                  <li>Click **Verify and Save** to verify endpoint.</li>
                  <li>Subscribe to **messages** webhook field.</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Admin Security Password Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 animate-fade-in p-4">
          <div className="bg-card border border-border w-full max-w-sm rounded-3xl p-6 shadow-2xl animate-scale-up space-y-5">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-2xl bg-indigo-600/10 text-indigo-600 flex items-center justify-center border border-indigo-500/20 flex-shrink-0">
                <Lock className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-foreground">Confirm Authorization</h3>
                <p className="text-[10px] text-muted-foreground">Admin verification required to save credentials</p>
              </div>
            </div>

            <p className="text-xs text-muted-foreground leading-normal">
              For security reasons, please enter your logged-in administrator password to authorize saving these WhatsApp API settings.
            </p>

            <div className="space-y-1.5">
              <label className="font-bold text-[10px] text-foreground uppercase tracking-wider">
                Admin Password
              </label>
              <div className="relative flex items-center">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  required
                  placeholder="Enter your login password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-input bg-background text-foreground font-semibold placeholder:text-muted-foreground/50 text-xs"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 text-muted-foreground hover:text-foreground cursor-pointer focus:outline-none"
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  setShowConfirmModal(false);
                  setConfirmPassword("");
                }}
                className="px-4 py-2 rounded-xl border border-border text-muted-foreground font-bold hover:text-foreground cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeSaveWhatsApp}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer"
              >
                Confirm & Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Password masking stylesheet */}
      <style jsx global>{`
        .password-masked-textarea {
          -webkit-text-security: disc;
          text-security: disc;
        }
      `}</style>
    </div>
  );
}
