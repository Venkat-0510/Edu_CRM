"use client";

import React, { useState } from "react";
import { ReportItem } from "@/mock/reports-mock";
import { Share2, X, Copy, Mail, Check, Link2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

interface ShareReportModalProps {
  report: ReportItem | null;
  onClose: () => void;
}

export function ShareReportModal({ report, onClose }: ShareReportModalProps) {
  const [copied, setCopied] = useState(false);
  const [emailToShare, setEmailToShare] = useState("");
  const [accessLevel, setAccessLevel] = useState<"View" | "Export" | "Full">("View");

  if (!report) return null;

  const shareableUrl = `https://crm.vtech.edu/reports/share/${report.id}?token=exp_928172`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(shareableUrl);
    setCopied(true);
    toast.success("Shareable link copied to clipboard");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSendEmailShare = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailToShare) {
      toast.error("Please enter a valid email address.");
      return;
    }
    toast.success(`Report invitation sent to ${emailToShare}`, {
      description: `Access granted: ${accessLevel}`
    });
    setEmailToShare("");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-card border border-border rounded-2xl w-full max-w-lg shadow-2xl p-6 relative space-y-5 animate-in fade-in zoom-in-95 duration-150">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 text-muted-foreground hover:text-foreground p-1 rounded-lg hover:bg-muted"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-purple-500/10 text-purple-500 border border-purple-500/20">
            <Share2 className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-foreground">Share Report</h3>
            <p className="text-xs text-muted-foreground">
              Grant team members access to view or export this report
            </p>
          </div>
        </div>

        <div className="space-y-4 text-xs">
          {/* Report summary badge */}
          <div className="bg-muted/40 p-3.5 rounded-xl border border-border">
            <div className="font-bold text-foreground">{report.name}</div>
            <div className="text-muted-foreground text-[11px]">Category: {report.category} • Author: {report.generatedBy}</div>
          </div>

          {/* Copy Link Section */}
          <div className="space-y-1.5">
            <label className="font-bold text-foreground flex items-center gap-1.5">
              <Link2 className="h-3.5 w-3.5 text-indigo-500" /> Shareable Secure Link
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={shareableUrl}
                className="flex-1 px-3 py-2 rounded-xl border border-input bg-muted/60 text-muted-foreground font-mono text-[11px] select-all focus:outline-none"
              />
              <button
                type="button"
                onClick={handleCopyLink}
                className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold flex items-center gap-1.5 transition-colors shadow-sm"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
          </div>

          <div className="relative my-2">
            <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-border" /></div>
            <div className="relative flex justify-center text-[10px] uppercase tracking-wider font-bold text-muted-foreground bg-card px-2">Or Send Direct Invitation</div>
          </div>

          {/* Direct Email Invite */}
          <form onSubmit={handleSendEmailShare} className="space-y-3">
            <div className="space-y-1">
              <label className="font-bold text-foreground flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-purple-500" /> Recipient Email
              </label>
              <input
                type="email"
                placeholder="colleague@institution.edu"
                value={emailToShare}
                onChange={(e) => setEmailToShare(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-purple-500/30"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-foreground flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> Permission Level
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(["View", "Export", "Full"] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setAccessLevel(lvl)}
                    className={`py-1.5 px-3 rounded-xl font-bold border transition-all text-xs ${
                      accessLevel === lvl
                        ? "bg-purple-600 text-white border-purple-600 shadow-md shadow-purple-600/20"
                        : "bg-background text-foreground border-input hover:bg-muted"
                    }`}
                  >
                    {lvl} Access
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-input bg-background hover:bg-muted text-foreground font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold shadow-md shadow-purple-600/20"
              >
                Send Invite
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
