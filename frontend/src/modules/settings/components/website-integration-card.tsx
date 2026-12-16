"use client";

import React, { useState, useEffect } from "react";
import { Globe, Copy, Check, Play, ShieldCheck, Code, Layers, Sparkles, AlertCircle, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { useCRMStore } from "@/store/use-crm-store";

export function WebsiteIntegrationCard() {
  const [copiedEndpoint, setCopiedEndpoint] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<any>(null);
  const [activeSnippetTab, setActiveSnippetTab] = useState<"curl" | "html" | "js">("curl");

  const token = useCRMStore((state) => state.token);
  const [useNgrok, setUseNgrok] = useState(false);
  const [ngrokUrl, setNgrokUrl] = useState("");

  const loadProxySettings = () => {
    if (typeof window !== "undefined") {
      setUseNgrok(localStorage.getItem("system_use_ngrok") === "true");
      setNgrokUrl(localStorage.getItem("system_ngrok_url") || "");
    }
  };

  useEffect(() => {
    loadProxySettings();
    if (typeof window !== "undefined") {
      window.addEventListener("storage", loadProxySettings);
      return () => window.removeEventListener("storage", loadProxySettings);
    }
  }, []);

  const activeBaseUrl = useNgrok && ngrokUrl
    ? (ngrokUrl.startsWith("http") ? ngrokUrl.replace(/\/$/, "") : `https://${ngrokUrl.replace(/\/$/, "")}`)
    : `${(process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1").replace(/\/api\/v1\/?$/, "")}`;
  const publicEndpoint = `${activeBaseUrl}/api/v1/public/leads`;

  const handleCopyEndpoint = () => {
    navigator.clipboard.writeText(publicEndpoint);
    setCopiedEndpoint(true);
    toast.success("Public Lead API endpoint copied to clipboard!");
    setTimeout(() => setCopiedEndpoint(false), 3000);
  };

  const handleTestIntegration = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/integrations/test`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({}),
      });

      const json = await res.json();
      if (res.ok && json.success) {
        setTestResult(json.data);
        toast.success("Integration test passed! Endpoint and scope are ready.");
      } else {
        toast.error(json.message || "Integration test failed");
      }
    } catch (e) {
      toast.error("Connection error testing integration");
    } finally {
      setTesting(false);
    }
  };

  const curlSnippet = `curl -X POST "${publicEndpoint}" \\
  -H "X-API-Key: crm_live_YOUR_SECRET_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "firstName": "Rahul",
    "lastName": "Kumar",
    "mobile": "9876543210",
    "email": "rahul@example.com",
    "course": "BCA",
    "message": "Interested in 2026 admissions",
    "source": "Website"
  }'`;

  const jsSnippet = `// Server-Side Website Lead Submission (Node.js / Next.js API Route)
const response = await fetch("${publicEndpoint}", {
  method: "POST",
  headers: {
    "X-API-Key": process.env.CRM_API_KEY,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    firstName: "Rahul",
    lastName: "Kumar",
    mobile: "9876543210",
    email: "rahul@example.com",
    course: "BCA",
    message: "Interested in 2026 admissions",
    source: "Website",
    branchCode: "BLR" // Optional branch code override
  }),
});

const data = await response.json();
console.log("Lead created:", data);`;

  const htmlSnippet = `<!-- HTML Website Enquiry Form (Server-Side Proxy Recommended) -->
<form action="/api/enquiry" method="POST">
  <input type="text" name="firstName" placeholder="First Name" required />
  <input type="text" name="lastName" placeholder="Last Name" />
  <input type="tel" name="mobile" placeholder="Mobile Number" required />
  <input type="email" name="email" placeholder="Email Address" />
  <select name="course" required>
    <option value="BCA">BCA</option>
    <option value="BBA">BBA</option>
    <option value="BTech">B.Tech</option>
  </select>
  <button type="submit">Submit Enquiry</button>
</form>`;

  return (
    <div className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-5">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center flex-shrink-0">
            <Globe className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-slate-800">Website Lead Ingestion API</h3>
              <span className="text-[10px] font-extrabold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full border border-emerald-200 uppercase">
                Connected & Ready
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium">
              Accept inbound student leads directly from your official institute website or custom enquiry forms.
            </p>
          </div>
        </div>

        <button
          onClick={handleTestIntegration}
          disabled={testing}
          className="px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold rounded-xl border border-indigo-200 transition flex items-center gap-2"
        >
          <Play className="h-3.5 w-3.5 fill-current" />
          <span>{testing ? "Testing..." : "Test Integration"}</span>
        </button>
      </div>

      {/* Endpoint URL Display */}
      <div className="space-y-2">
        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600">Public API Endpoint URL</label>
        <div className="flex items-center gap-2 p-3 bg-slate-900 rounded-xl text-emerald-400 font-mono text-xs overflow-x-auto border border-slate-800">
          <span className="font-bold text-slate-400">POST</span>
          <span className="flex-1 select-all">{publicEndpoint}</span>
          <button
            onClick={handleCopyEndpoint}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-bold transition flex items-center gap-1 flex-shrink-0"
          >
            {copiedEndpoint ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copiedEndpoint ? "Copied" : "Copy Endpoint"}</span>
          </button>
        </div>
      </div>

      {/* Test Connection Results Card */}
      {testResult && (
        <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-xs space-y-2 text-emerald-950 animate-in fade-in duration-200">
          <div className="font-bold flex items-center gap-2 text-emerald-800 text-sm">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <span>Integration Health Check Passed</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 text-[11px]">
            <div>
              <span className="text-slate-500 block">Organization</span>
              <span className="font-bold">{testResult.organization} ({testResult.organizationCode})</span>
            </div>
            <div>
              <span className="text-slate-500 block">Default Branch</span>
              <span className="font-bold">{testResult.defaultBranchName}</span>
            </div>
            <div>
              <span className="text-slate-500 block">Active API Keys</span>
              <span className="font-bold">{testResult.activeApiKeysCount} Key(s)</span>
            </div>
            <div>
              <span className="text-slate-500 block">Endpoint Status</span>
              <span className="font-bold text-emerald-700">{testResult.status}</span>
            </div>
          </div>
        </div>
      )}

      {/* Developer Integration Code Snippets */}
      <div className="space-y-3 pt-2 border-t border-slate-100">
        <div className="flex justify-between items-center">
          <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
            <Code className="h-4 w-4 text-indigo-600" />
            <span>Developer Code Examples</span>
          </h4>
          <div className="flex gap-1 bg-slate-100 p-1 rounded-xl text-[11px] font-bold">
            <button
              onClick={() => setActiveSnippetTab("curl")}
              className={`px-3 py-1 rounded-lg transition ${activeSnippetTab === "curl" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
            >
              cURL
            </button>
            <button
              onClick={() => setActiveSnippetTab("js")}
              className={`px-3 py-1 rounded-lg transition ${activeSnippetTab === "js" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
            >
              Node.js / JS
            </button>
            <button
              onClick={() => setActiveSnippetTab("html")}
              className={`px-3 py-1 rounded-lg transition ${activeSnippetTab === "html" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
            >
              HTML Form
            </button>
          </div>
        </div>

        <div className="relative">
          <pre className="p-4 bg-slate-900 rounded-2xl text-slate-200 font-mono text-[11px] overflow-x-auto leading-relaxed border border-slate-800 select-all">
            {activeSnippetTab === "curl" && curlSnippet}
            {activeSnippetTab === "js" && jsSnippet}
            {activeSnippetTab === "html" && htmlSnippet}
          </pre>
        </div>
      </div>
    </div>
  );
}
