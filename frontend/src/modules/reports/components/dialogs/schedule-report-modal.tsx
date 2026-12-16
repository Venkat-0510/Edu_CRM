"use client";

import React, { useState } from "react";
import { ReportItem } from "@/mock/reports-mock";
import { Clock, X, Mail, MessageSquare, Download, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

interface ScheduleReportModalProps {
  report: ReportItem | null;
  onClose: () => void;
  onSaveSchedule: (updatedReport: ReportItem) => void;
}

export function ScheduleReportModal({ report, onClose, onSaveSchedule }: ScheduleReportModalProps) {
  const [frequency, setFrequency] = useState<"Daily" | "Weekly" | "Monthly">(report?.scheduleFrequency || "Weekly");
  const [emailDelivery, setEmailDelivery] = useState(report?.scheduleDelivery?.includes("Email") ?? true);
  const [whatsappDelivery, setWhatsappDelivery] = useState(report?.scheduleDelivery?.includes("WhatsApp (PDF)") ?? true);
  const [downloadDelivery, setDownloadDelivery] = useState(report?.scheduleDelivery?.includes("Download") ?? false);
  const [recipientEmails, setRecipientEmails] = useState("admin@vtech.edu, director@vtech.edu");
  const [whatsappNumbers, setWhatsappNumbers] = useState("+91 9876543210, +91 9123456789");

  if (!report) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const deliveryChannels: string[] = [];
    if (emailDelivery) deliveryChannels.push("Email");
    if (whatsappDelivery) deliveryChannels.push("WhatsApp (PDF)");
    if (downloadDelivery) deliveryChannels.push("Download");

    if (deliveryChannels.length === 0) {
      toast.error("Please select at least one delivery channel.");
      return;
    }

    const updated: ReportItem = {
      ...report,
      isScheduled: true,
      scheduleFrequency: frequency,
      scheduleDelivery: deliveryChannels,
      lastUpdated: "Just now"
    };

    onSaveSchedule(updated);
    toast.success(`Automated delivery scheduled for "${report.name}"`, {
      description: `Frequency: ${frequency} via ${deliveryChannels.join(", ")}`
    });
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
          <div className="p-3 rounded-xl bg-amber-500/10 text-amber-500 border border-amber-500/20">
            <Clock className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-foreground">Schedule Automated Report Delivery</h3>
            <p className="text-xs text-muted-foreground">
              Automate report generation and delivery via Email or WhatsApp
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="bg-muted/40 p-3.5 rounded-xl border border-border">
            <div className="font-bold text-foreground">{report.name}</div>
            <div className="text-muted-foreground text-[11px]">Category: {report.category} • Module: {report.module || "General"}</div>
          </div>

          {/* Delivery Frequency */}
          <div className="space-y-1.5">
            <label className="font-bold text-foreground">Delivery Frequency</label>
            <div className="grid grid-cols-3 gap-2">
              {(["Daily", "Weekly", "Monthly"] as const).map((freq) => (
                <button
                  key={freq}
                  type="button"
                  onClick={() => setFrequency(freq)}
                  className={`py-2 px-3 rounded-xl font-bold border transition-all text-xs ${
                    frequency === freq
                      ? "bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-600/20"
                      : "bg-background text-foreground border-input hover:bg-muted"
                  }`}
                >
                  {freq}
                </button>
              ))}
            </div>
          </div>

          {/* Delivery Channels */}
          <div className="space-y-2">
            <label className="font-bold text-foreground">Delivery Channels</label>
            <div className="space-y-2">
              <label className="flex items-center gap-3 p-3 rounded-xl border border-border hover:bg-muted/30 cursor-pointer">
                <input
                  type="checkbox"
                  checked={emailDelivery}
                  onChange={(e) => setEmailDelivery(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-indigo-500 h-4 w-4"
                />
                <Mail className="h-4 w-4 text-indigo-500" />
                <div className="flex-1">
                  <div className="font-bold text-foreground">Email Delivery</div>
                  <div className="text-[10px] text-muted-foreground">Send formatted PDF & Excel attachments</div>
                </div>
              </label>

              <label className="flex items-center gap-3 p-3 rounded-xl border border-border hover:bg-muted/30 cursor-pointer">
                <input
                  type="checkbox"
                  checked={whatsappDelivery}
                  onChange={(e) => setWhatsappDelivery(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500 h-4 w-4"
                />
                <MessageSquare className="h-4 w-4 text-emerald-500" />
                <div className="flex-1">
                  <div className="font-bold text-foreground">WhatsApp PDF Delivery</div>
                  <div className="text-[10px] text-muted-foreground">Send automated WhatsApp PDF report to stakeholders</div>
                </div>
              </label>

              <label className="flex items-center gap-3 p-3 rounded-xl border border-border hover:bg-muted/30 cursor-pointer">
                <input
                  type="checkbox"
                  checked={downloadDelivery}
                  onChange={(e) => setDownloadDelivery(e.target.checked)}
                  className="rounded text-purple-600 focus:ring-purple-500 h-4 w-4"
                />
                <Download className="h-4 w-4 text-purple-500" />
                <div className="flex-1">
                  <div className="font-bold text-foreground">Auto Cloud Save & Direct Download</div>
                  <div className="text-[10px] text-muted-foreground">Store in CRM Cloud Drive on schedule</div>
                </div>
              </label>
            </div>
          </div>

          {/* Email Recipients */}
          {emailDelivery && (
            <div className="space-y-1">
              <label className="font-bold text-foreground">Email Recipients (comma separated)</label>
              <input
                type="text"
                value={recipientEmails}
                onChange={(e) => setRecipientEmails(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>
          )}

          {/* WhatsApp Recipients */}
          {whatsappDelivery && (
            <div className="space-y-1">
              <label className="font-bold text-foreground">WhatsApp Recipients (with country code)</label>
              <input
                type="text"
                value={whatsappNumbers}
                onChange={(e) => setWhatsappNumbers(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>
          )}

          {/* Action buttons */}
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
              className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold shadow-md shadow-amber-600/20 flex items-center gap-1.5"
            >
              <CheckCircle2 className="h-4 w-4" /> Save Schedule
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
