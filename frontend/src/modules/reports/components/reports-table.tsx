"use client";

import React, { useState } from "react";
import { ReportItem } from "@/mock/reports-mock";
import {
  FileText,
  Calendar,
  User,
  Download,
  Share2,
  Clock,
  Printer,
  Trash2,
  Eye,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
  FileCode,
  Sparkles
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useCRMStore } from "@/store/use-crm-store";
import { hasActionPermission } from "@/lib/use-permissions";

interface ReportsTableProps {
  reports: ReportItem[];
  onDeleteReport?: (id: string) => void;
  onOpenSchedule?: (report: ReportItem) => void;
  onOpenShare?: (report: ReportItem) => void;
}

export function ReportsTable({
  reports,
  onDeleteReport,
  onOpenSchedule,
  onOpenShare
}: ReportsTableProps) {
  const user = useCRMStore((state) => state.user);
  const canExportExcel = hasActionPermission(user, "reports.export_excel");
  const canExportPdf = hasActionPermission(user, "reports.export_pdf");
  const canExportAny = canExportExcel || canExportPdf;
  const canPrintReport = hasActionPermission(user, "reports.print_reports");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [exportOpenId, setExportOpenId] = useState<string | null>(null);

  const filteredReports = reports.filter((report) => {
    const matchesSearch = report.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      report.generatedBy.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === "All" || report.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleExport = (report: ReportItem, format: "Excel" | "CSV" | "PDF") => {
    toast.success(`Exporting "${report.name}" as ${format}`, {
      description: "File download will start automatically."
    });
  };

  const handlePrint = (report: ReportItem) => {
    toast.info(`Preparing print preview for ${report.name}`);
    window.print();
  };

  return (
    <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden flex flex-col space-y-4 p-5">
      {/* Table Header controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-foreground flex items-center gap-2">
            <FileText className="h-5 w-5 text-indigo-500" />
            Generated & Saved Reports Registry
          </h3>
          <p className="text-xs text-muted-foreground">
            View, export, schedule, or print your generated CRM reports
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          {/* Search input */}
          <input
            type="text"
            placeholder="Search report name or author..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="px-3.5 py-1.5 rounded-xl border border-input bg-background text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500/30 w-full sm:w-60"
          />

          {/* Category Filter */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-input bg-background text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
          >
            <option value="All">All Categories</option>
            <option value="Dashboard">Dashboard</option>
            <option value="Lead">Lead Reports</option>
            <option value="Follow-up">Follow-up</option>
            <option value="Counseling">Counseling</option>
            <option value="Admission">Admission</option>
            <option value="Finance">Finance</option>
            <option value="Student">Student</option>
            <option value="User Performance">User Performance</option>
            <option value="Branch Analytics">Branch Analytics</option>
            <option value="Custom">Custom Reports</option>
          </select>
        </div>
      </div>

      {/* Main Table */}
      <div className="overflow-x-auto rounded-2xl border border-border/80 shadow-sm">
        <table className="w-full text-left text-xs min-w-[700px]">
          <thead className="bg-muted/60 text-muted-foreground uppercase text-[10px] tracking-wider font-bold">
            <tr>
              <th className="px-4 py-3">Report Name</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Generated On</th>
              <th className="px-4 py-3">Author</th>
              <th className="px-4 py-3">Schedule Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border font-medium">
            {filteredReports.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                  No reports found matching criteria.
                </td>
              </tr>
            ) : (
              filteredReports.map((report) => (
                <tr key={report.id} className="hover:bg-muted/30 transition-colors group">
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-600 border border-blue-500/20">
                        <FileText className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="font-bold text-foreground flex items-center gap-1.5">
                          {report.name}
                          {report.isCustom && (
                            <span className="text-[9px] bg-purple-500/10 text-purple-600 font-extrabold px-1.5 py-0.5 rounded border border-purple-500/20">
                              Custom
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-muted-foreground flex items-center gap-2">
                          <span>Module: {report.module || report.category}</span>
                          <span>•</span>
                          <span>{report.recordsCount} Records</span>
                        </div>
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-3.5">
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                      {report.category}
                    </span>
                  </td>

                  <td className="px-4 py-3.5 text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      <span>{report.generatedOn}</span>
                    </div>
                  </td>

                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-1 text-foreground">
                      <User className="h-3.5 w-3.5 text-indigo-500" />
                      <span>{report.generatedBy}</span>
                    </div>
                  </td>

                  <td className="px-4 py-3.5">
                    {report.isScheduled ? (
                      <div className="flex flex-col gap-0.5">
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {report.scheduleFrequency} Auto Delivery
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          {report.scheduleDelivery?.join(", ")}
                        </span>
                      </div>
                    ) : (
                      <span className="text-muted-foreground text-[11px] flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" /> Manual Only
                      </span>
                    )}
                  </td>

                  <td className="px-4 py-3.5 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {/* View */}
                      <button
                        onClick={() => toast.info(`Viewing details for ${report.name}`)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-500/10 transition-colors"
                        title="View Report"
                      >
                        <Eye className="h-4 w-4" />
                      </button>

                      {/* Export Dropdown options */}
                      {canExportAny && (
                      <div className="relative">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setExportOpenId(exportOpenId === report.id ? null : report.id);
                          }}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-500/10 transition-colors"
                          title="Export Report Options"
                        >
                          <Download className="h-4 w-4" />
                        </button>
                        {exportOpenId === report.id && (
                          <>
                            <div
                              className="fixed inset-0 z-40"
                              onClick={() => setExportOpenId(null)}
                            />
                            <div className="absolute right-0 bottom-full mb-1 flex flex-col bg-popover border border-border rounded-xl shadow-2xl z-50 py-1.5 min-w-[140px] text-left animate-in fade-in zoom-in-95 duration-150">
                              {canExportExcel && (
                                <>
                                  <button
                                    onClick={() => {
                                      handleExport(report, "Excel");
                                      setExportOpenId(null);
                                    }}
                                    className="px-3.5 py-2 text-[11px] hover:bg-muted flex items-center gap-2 text-foreground font-semibold transition-colors"
                                  >
                                    <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-500" /> Excel (.xlsx)
                                  </button>
                                  <button
                                    onClick={() => {
                                      handleExport(report, "CSV");
                                      setExportOpenId(null);
                                    }}
                                    className="px-3.5 py-2 text-[11px] hover:bg-muted flex items-center gap-2 text-foreground font-semibold transition-colors"
                                  >
                                    <FileCode className="h-3.5 w-3.5 text-indigo-500" /> CSV Format
                                  </button>
                                </>
                              )}
                              {canExportPdf && (
                                <button
                                  onClick={() => {
                                    handleExport(report, "PDF");
                                    setExportOpenId(null);
                                  }}
                                  className="px-3.5 py-2 text-[11px] hover:bg-muted flex items-center gap-2 text-foreground font-semibold transition-colors"
                                >
                                  <FileText className="h-3.5 w-3.5 text-rose-500" /> PDF Document
                                </button>
                              )}
                            </div>
                          </>
                        )}
                      </div>
                      )}

                      {/* Print */}
                      {canPrintReport && (
                        <button
                          onClick={() => handlePrint(report)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-500/10 transition-colors"
                          title="Print Report"
                        >
                          <Printer className="h-4 w-4" />
                        </button>
                      )}

                      {/* Share */}
                      <button
                        onClick={() => onOpenShare?.(report)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-purple-600 hover:bg-purple-500/10 transition-colors"
                        title="Share Report"
                      >
                        <Share2 className="h-4 w-4" />
                      </button>

                      {/* Schedule */}
                      <button
                        onClick={() => onOpenSchedule?.(report)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-500/10 transition-colors"
                        title="Schedule Delivery"
                      >
                        <Clock className="h-4 w-4" />
                      </button>

                      {/* Delete (Custom reports only) */}
                      {report.isCustom && onDeleteReport && (
                        <button
                          onClick={() => onDeleteReport(report.id)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-500/10 transition-colors"
                          title="Delete Custom Report"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
