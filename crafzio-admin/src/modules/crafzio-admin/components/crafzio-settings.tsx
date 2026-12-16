"use client";

import React, { useState, useEffect } from "react";
import {
  Settings,
  Building,
  Mail,
  Phone,
  Globe,
  Clock,
  Save,
  CheckCircle2,
  ShieldCheck,
  Palette,
  Sparkles,
  Eye,
  FileCode2,
  LayoutTemplate,
  UploadCloud,
  Image as ImageIcon,
  Trash2,
  Loader2,
  RefreshCw,
  FileUp,
  Check
} from "lucide-react";
import { toast } from "sonner";
import { EducationCrmLoginSvg, resolveCustomMediaUrl } from "@/modules/auth/components/education-crm-login-svg";

export function CrafzioSettings() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [customMode, setCustomMode] = useState<"upload" | "code">("upload");
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const [settings, setSettings] = useState({
    platformName: "Crafzio SaaS Platform",
    companyName: "Crafzio Edutech",
    supportEmail: "support@crafzio.com",
    supportPhone: "+91 98765 43210",
    defaultCurrency: "INR",
    defaultTimezone: "Asia/Kolkata",
    defaultTrialDays: 14,
    autoNotifyExpiryDays: 30,
    loginSentence: "Empowering educational institutions with unified student admissions, counselor telecalling, and multi-campus intelligence.",
    loginBrandName: "TheCubeFactory",
    loginSvgType: "counselor_ok",
    loginSvgCustom: "",
    loginThemeColor: "#5e4896",
  });

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/crafzio/settings`, { headers }).catch(() => null);
      if (res && res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          setSettings((prev) => ({
            ...prev,
            ...json.data,
            loginSentence: json.data.loginSentence || prev.loginSentence,
            loginBrandName: json.data.loginBrandName || prev.loginBrandName,
            loginSvgType: json.data.loginSvgType || prev.loginSvgType,
            loginSvgCustom: json.data.loginSvgCustom || prev.loginSvgCustom,
            loginThemeColor: json.data.loginThemeColor || prev.loginThemeColor,
          }));
        }
      }
    } catch (e) {
      console.warn("Fetch settings error:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      toast.error("File size exceeds 10MB limit. Please choose a smaller file.");
      return;
    }

    setUploadingImage(true);
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/uploads`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      }).catch(() => null);

      if (res && res.ok) {
        const json = await res.json().catch(() => ({}));
        if (json.url) {
          setSettings((prev) => ({
            ...prev,
            loginSvgType: "custom",
            loginSvgCustom: json.url,
          }));
          toast.success("Image uploaded successfully! Live preview updated.");
          setUploadingImage(false);
          return;
        }
      }

      // Fallback: read file directly via client FileReader (supports offline/data URI & raw SVG)
      const reader = new FileReader();
      if (file.type === "image/svg+xml") {
        reader.onload = () => {
          const content = reader.result as string;
          setSettings((prev) => ({
            ...prev,
            loginSvgType: "custom",
            loginSvgCustom: content,
          }));
          toast.success("SVG file loaded successfully! Live preview updated.");
        };
        reader.readAsText(file);
      } else {
        reader.onload = () => {
          const dataUrl = reader.result as string;
          setSettings((prev) => ({
            ...prev,
            loginSvgType: "custom",
            loginSvgCustom: dataUrl,
          }));
          toast.success("Image file loaded successfully! Live preview updated.");
        };
        reader.readAsDataURL(file);
      }
    } catch (err) {
      toast.error("Error reading image file");
    } finally {
      setUploadingImage(false);
      if (e.target) e.target.value = "";
    }
  };

  const handleRemoveImage = () => {
    setSettings((prev) => ({
      ...prev,
      loginSvgType: "counselor_ok",
      loginSvgCustom: "",
    }));
    toast.info("Custom image removed. Reverted to default illustration.");
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/crafzio/settings`, {
        method: "PUT",
        headers,
        body: JSON.stringify(settings),
      });

      if (res.ok) {
        // Sync with localStorage so the login page instantly reflects changes
        if (typeof window !== "undefined") {
          localStorage.setItem(
            "crafzio_login_branding",
            JSON.stringify({
              loginSentence: settings.loginSentence,
              loginBrandName: settings.loginBrandName,
              loginSvgType: settings.loginSvgType,
              loginSvgCustom: settings.loginSvgCustom,
              loginThemeColor: settings.loginThemeColor,
              platformName: settings.platformName,
            })
          );
        }
        toast.success("Crafzio Platform Settings & Login UI saved successfully!");
      } else {
        toast.error("Failed to save settings");
      }
    } catch (e) {
      toast.error("Connection error saving settings");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 bg-[#f8f9fc] pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800 tracking-tight">Crafzio Platform Settings</h2>
          <p className="text-xs text-slate-400 font-semibold mt-0.5">
            Global platform configuration for Crafzio SaaS owner & customized Education CRM login page.
          </p>
        </div>
      </div>

      <form onSubmit={handleSaveSettings} className="space-y-6">
        
        {/* ================================================================= */}
        {/* NEW: Education CRM Login UI & SVG Customization Panel             */}
        {/* ================================================================= */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">
          <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-purple-50 text-[#5e4896]">
                <Palette className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Education CRM Login UI & SVG Customization</h3>
                <p className="text-[11px] text-slate-400 font-medium">
                  Modify the CRM sentence, SVG graphic, theme color, and brand title shown on the login page.
                </p>
              </div>
            </div>
            <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              Live Synchronized
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Controls (7 cols) */}
            <div className="lg:col-span-7 space-y-4 text-xs">
              
              {/* CRM Sentence / Tagline */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700 uppercase flex items-center justify-between">
                  <span>Small Sentence about CRM (Login Banner)</span>
                  <span className="text-[10px] text-purple-600 lowercase font-medium">Modifiable in Crafzio</span>
                </label>
                <textarea
                  rows={3}
                  value={settings.loginSentence}
                  onChange={(e) => setSettings({ ...settings, loginSentence: e.target.value })}
                  placeholder="e.g. Empowering educational institutions with unified student admissions..."
                  className="w-full rounded-xl border border-slate-200 bg-white p-3 font-medium text-slate-800 focus:outline-none focus:border-[#5e4896] focus:ring-2 focus:ring-purple-500/10 transition-all text-xs"
                />
              </div>

              {/* Login Brand Name */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-700 uppercase">
                    Login Brand Name
                  </label>
                  <input
                    type="text"
                    value={settings.loginBrandName}
                    onChange={(e) => setSettings({ ...settings, loginBrandName: e.target.value })}
                    placeholder="Enter login brand name"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-bold text-slate-800 focus:outline-none focus:border-[#5e4896]"
                  />
                </div>

                {/* Primary Theme Accent Color */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-700 uppercase">
                    Primary Accent Color
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={settings.loginThemeColor || "#5e4896"}
                      onChange={(e) => setSettings({ ...settings, loginThemeColor: e.target.value })}
                      className="h-10 w-12 rounded-lg border border-slate-200 p-1 cursor-pointer bg-white"
                    />
                    <input
                      type="text"
                      value={settings.loginThemeColor}
                      onChange={(e) => setSettings({ ...settings, loginThemeColor: e.target.value })}
                      placeholder="#5e4896"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-xs font-bold text-slate-800 uppercase focus:outline-none focus:border-[#5e4896]"
                    />
                  </div>
                </div>
              </div>

              {/* SVG Graphic Preset Selection */}
              <div className="space-y-1 pt-1">
                <label className="text-[11px] font-bold text-slate-700 uppercase">
                  SVG Illustration Model / Preset
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[
                    { id: "counselor_ok", title: "Counselor with Headset & OK Sign", desc: "Reference Image Vector" },
                    { id: "campus_learning", title: "Campus & Digital Learning", desc: "Graduation & Analytics" },
                    { id: "telecalling_admissions", title: "Telecalling & Funnel", desc: "Admissions Workflow" },
                    { id: "custom", title: "Upload Image / Custom SVG", desc: "Upload image/SVG file or paste code" },
                  ].map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setSettings({ ...settings, loginSvgType: preset.id })}
                      className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                        settings.loginSvgType === preset.id
                          ? "border-[#5e4896] bg-purple-50/50 shadow-xs ring-1 ring-[#5e4896]"
                          : "border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      <p className="font-bold text-xs text-slate-800">{preset.title}</p>
                      <p className="text-[10px] text-slate-400 font-medium">{preset.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom SVG or Image Upload Section */}
              {settings.loginSvgType === "custom" && (
                <div className="space-y-3 animate-in fade-in pt-1 border border-purple-100 rounded-2xl p-4 bg-purple-50/30">
                  {/* Mode Selector Tabs: Upload File vs Raw SVG/URL */}
                  <div className="flex items-center justify-between border-b border-purple-100 pb-2.5">
                    <span className="text-[11px] font-bold text-slate-800 uppercase flex items-center gap-1.5">
                      <ImageIcon className="h-3.5 w-3.5 text-purple-600" />
                      <span>Custom Illustration Source</span>
                    </span>

                    <div className="flex items-center gap-1 bg-white p-0.5 rounded-lg border border-slate-200 text-[10px] font-bold">
                      <button
                        type="button"
                        onClick={() => setCustomMode("upload")}
                        className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                          customMode === "upload"
                            ? "bg-[#5e4896] text-white shadow-xs"
                            : "text-slate-500 hover:text-slate-800"
                        }`}
                      >
                        Upload Image File
                      </button>
                      <button
                        type="button"
                        onClick={() => setCustomMode("code")}
                        className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                          customMode === "code"
                            ? "bg-[#5e4896] text-white shadow-xs"
                            : "text-slate-500 hover:text-slate-800"
                        }`}
                      >
                        Paste SVG / URL
                      </button>
                    </div>
                  </div>

                  {/* TAB 1: Direct Image File Upload */}
                  {customMode === "upload" && (
                    <div className="space-y-3">
                      {/* Active File Card if already uploaded */}
                      {settings.loginSvgCustom && (
                        <div className="flex items-center justify-between p-3 rounded-xl border border-emerald-200 bg-emerald-50/60">
                          <div className="flex items-center gap-3 min-w-0">
                            {settings.loginSvgCustom.startsWith("<svg") ? (
                              <div className="h-12 w-12 rounded-lg bg-white p-1 border border-emerald-200 flex items-center justify-center shrink-0">
                                <FileCode2 className="h-6 w-6 text-emerald-600" />
                              </div>
                            ) : (
                              <img
                                src={resolveCustomMediaUrl(settings.loginSvgCustom)}
                                alt="Uploaded preview"
                                className="h-12 w-12 rounded-lg object-contain bg-white p-1 border border-emerald-200 shrink-0"
                              />
                            )}
                            <div className="truncate">
                              <p className="text-xs font-bold text-slate-800 truncate">
                                Custom Graphic Active
                              </p>
                              <p className="text-[10px] text-slate-500 font-mono truncate max-w-[240px]">
                                {settings.loginSvgCustom.startsWith("<svg")
                                  ? "Inline SVG vector code"
                                  : settings.loginSvgCustom}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => fileInputRef.current?.click()}
                              className="px-2.5 py-1 text-[11px] font-bold text-purple-700 bg-white border border-purple-200 hover:bg-purple-50 rounded-lg transition-colors cursor-pointer"
                            >
                              Replace
                            </button>
                            <button
                              type="button"
                              onClick={handleRemoveImage}
                              className="p-1.5 text-rose-600 hover:bg-rose-100 rounded-lg transition-colors cursor-pointer"
                              title="Remove custom image"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Dropzone Upload Button */}
                      <div
                        onClick={() => fileInputRef.current?.click()}
                        className="cursor-pointer border-2 border-dashed border-purple-200 hover:border-purple-500 rounded-2xl p-5 text-center bg-white hover:bg-purple-50/40 transition-all flex flex-col items-center justify-center gap-2 group"
                      >
                        <input
                          type="file"
                          ref={fileInputRef}
                          onChange={handleImageUpload}
                          accept=".svg,.png,.jpg,.jpeg,.webp,.gif,image/*"
                          className="hidden"
                        />
                        {uploadingImage ? (
                          <div className="flex flex-col items-center gap-2 py-2">
                            <Loader2 className="h-7 w-7 text-purple-600 animate-spin" />
                            <p className="text-xs font-bold text-purple-700">Uploading image to cloud storage...</p>
                          </div>
                        ) : (
                          <>
                            <div className="p-3 rounded-full bg-purple-50 text-[#5e4896] group-hover:scale-110 transition-transform">
                              <UploadCloud className="h-6 w-6" />
                            </div>
                            <div>
                              <p className="text-xs font-bold text-slate-800">
                                Click to choose an image or SVG file
                              </p>
                              <p className="text-[10px] text-slate-400 font-medium mt-0.5">
                                Supports SVG, PNG, JPG, WebP, GIF up to 10MB
                              </p>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  )}

                  {/* TAB 2: Paste Raw SVG Markup or External URL */}
                  {customMode === "code" && (
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-600 uppercase flex items-center justify-between">
                        <span>Paste SVG markup or external image URL</span>
                        <span className="text-purple-600 font-mono text-[9px]">e.g. &lt;svg&gt; or https://...</span>
                      </label>
                      <textarea
                        rows={4}
                        value={settings.loginSvgCustom}
                        onChange={(e) => setSettings({ ...settings, loginSvgCustom: e.target.value })}
                        placeholder='<svg viewBox="0 0 500 500">...</svg> or https://cdn.example.com/illustration.png'
                        className="w-full rounded-xl border border-slate-200 bg-slate-900 font-mono text-[11px] text-emerald-400 p-3 focus:outline-none focus:border-purple-500"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right Live Preview Box (5 cols) */}
            <div className="lg:col-span-5 flex flex-col items-center justify-center p-4 rounded-2xl bg-gradient-to-br from-slate-100 to-slate-200/80 border border-slate-200">
              <div className="w-full flex items-center justify-between pb-2 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                <span className="flex items-center gap-1">
                  <Eye className="h-3 w-3 text-purple-600" />
                  Live Preview
                </span>
                <span className="text-purple-600 font-mono text-[9px]">{settings.loginSvgType}</span>
              </div>

              {/* Mini Mockup Container - Clean White Background */}
              <div
                className="w-full rounded-xl p-4 shadow-sm bg-white border border-slate-200 flex flex-col justify-between overflow-hidden relative"
                style={{
                  minHeight: "280px",
                }}
              >
                {/* Mini Vector SVG Render */}
                <div className="my-auto flex items-center justify-center w-full max-h-[190px]">
                  <EducationCrmLoginSvg
                    svgType={settings.loginSvgType}
                    customSvg={settings.loginSvgCustom}
                    themeColor={settings.loginThemeColor}
                    className="w-full max-h-[180px]"
                  />
                </div>

                <div className="text-[10px] text-slate-400 font-semibold flex justify-between items-center pt-2 border-t border-slate-100">
                  <span className="font-bold text-slate-700">{settings.loginBrandName || "TheCubeFactory"}</span>
                  <span className="text-purple-600 font-medium">Education CRM</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Platform Identity */}
        <div className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm space-y-4">
          <div className="border-b border-slate-100 pb-3 flex items-center gap-2">
            <Globe className="h-5 w-5 text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-800">Platform Identity & Provider</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-600 uppercase">Platform Name</label>
              <input
                type="text"
                value={settings.platformName}
                onChange={(e) => setSettings({ ...settings, platformName: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-bold text-slate-800 focus:outline-none focus:border-indigo-600"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-600 uppercase">Platform Provider Company</label>
              <input
                type="text"
                value={settings.companyName}
                onChange={(e) => setSettings({ ...settings, companyName: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-bold text-slate-800 focus:outline-none focus:border-indigo-600"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-600 uppercase">Support Email</label>
              <input
                type="email"
                value={settings.supportEmail}
                onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-bold text-slate-800 focus:outline-none focus:border-indigo-600"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-600 uppercase">Support Phone</label>
              <input
                type="text"
                value={settings.supportPhone}
                onChange={(e) => setSettings({ ...settings, supportPhone: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-bold text-slate-800 focus:outline-none focus:border-indigo-600"
              />
            </div>
          </div>
        </div>

        {/* Subscription Defaults */}
        <div className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm space-y-4">
          <div className="border-b border-slate-100 pb-3 flex items-center gap-2">
            <Clock className="h-5 w-5 text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-800">Subscription & Currency Defaults</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-600 uppercase">Default Currency</label>
              <select
                value={settings.defaultCurrency}
                onChange={(e) => setSettings({ ...settings, defaultCurrency: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-bold text-slate-800 focus:outline-none"
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-600 uppercase">Default Timezone</label>
              <select
                value={settings.defaultTimezone}
                onChange={(e) => setSettings({ ...settings, defaultTimezone: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-bold text-slate-800 focus:outline-none"
              >
                <option value="Asia/Kolkata">Asia/Kolkata (IST +5:30)</option>
                <option value="UTC">UTC (+0:00)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-600 uppercase">Default Trial Period (Days)</label>
              <input
                type="number"
                value={settings.defaultTrialDays}
                onChange={(e) => setSettings({ ...settings, defaultTrialDays: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-bold text-slate-800 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-600 uppercase">Auto Expiry Notice Alert (Days)</label>
              <input
                type="number"
                value={settings.autoNotifyExpiryDays}
                onChange={(e) => setSettings({ ...settings, autoNotifyExpiryDays: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-bold text-slate-800 focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-6 py-2.5 rounded-2xl bg-[#5e4896] hover:bg-[#4f3a80] text-white text-xs font-extrabold shadow-lg shadow-purple-600/20 transition-all cursor-pointer"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? "Saving..." : "Save Crafzio Platform & Login UI"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
