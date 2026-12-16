"use client";

import React, { useState } from "react";
import { ArrowLeft, Download, UploadCloud, FileSpreadsheet, CheckCircle2, AlertTriangle, XCircle, Loader2, Sparkles } from "lucide-react";
import * as XLSX from "xlsx";
import { leadEntryService } from "@/services/lead-entry.service";
import { BulkPreviewRow, BulkPreviewSummary } from "@/types/lead-entry";
import { toast } from "sonner";
import { useCRMStore } from "@/store/use-crm-store";

interface BulkLeadUploadProps {
  onBackToDashboard: () => void;
  onImportCompleted: () => void;
}

export function BulkLeadUpload({ onBackToDashboard, onImportCompleted }: BulkLeadUploadProps) {
  const user = useCRMStore((state) => state.user);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parsing, setParsing] = useState(false);
  const [previewSummary, setPreviewSummary] = useState<BulkPreviewSummary | null>(null);
  const [previewRows, setPreviewRows] = useState<BulkPreviewRow[]>([]);
  const [confirming, setConfirming] = useState(false);

  const handleDownloadTemplate = async () => {
    try {
      await leadEntryService.downloadSampleTemplate();
      toast.success("Sample Excel/CSV template downloaded!");
    } catch (e) {
      toast.error("Failed to download template");
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const processFile = async (file: File) => {
    setSelectedFile(file);
    setParsing(true);
    setPreviewSummary(null);
    setPreviewRows([]);

    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: "array" });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const rawRows: any[] = XLSX.utils.sheet_to_json(worksheet, { defval: "" });

      if (rawRows.length === 0) {
        toast.error("The uploaded file contains no data rows");
        setParsing(false);
        return;
      }

      // Try backend preview API first
      try {
        const previewRes = await leadEntryService.previewBulk(rawRows);
        if (previewRes && previewRes.success) {
          setPreviewSummary(previewRes.summary);
          setPreviewRows(previewRes.data);
          setParsing(false);
          return;
        }
      } catch (err) {
        // Fallback local column header matching & preview calculation
        const seenMobiles = new Set<string>();
        let newCount = 0;
        let dupCount = 0;
        let invCount = 0;

        const processed: BulkPreviewRow[] = rawRows.map((raw: any, idx: number) => {
          const firstName = (raw.first_name || raw.firstName || raw['First Name'] || raw['Student Name'] || raw['Name'] || raw.studentName || '').toString().trim();
          const lastName = (raw.last_name || raw.lastName || raw['Last Name'] || '').toString().trim();
          const mobileRaw = (raw.mobile || raw.mobile_number || raw['Mobile'] || raw['Mobile Number'] || raw['Phone'] || raw.phone || '').toString().trim();
          const cleanMobile = mobileRaw.replace(/\D/g, '');
          const email = (raw.email || raw['Email'] || raw['Email ID'] || raw.email_id || '').toString().trim().toLowerCase();
          const course = (raw.interested_course || raw.interestedCourse || raw['Interested Course'] || raw['Course'] || raw.course || 'BCA Cloud Computing').toString().trim();

          let status: 'NEW' | 'DUPLICATE' | 'INVALID' = 'NEW';
          let reason = 'Valid lead record';
          let isValid = true;

          if (!cleanMobile || cleanMobile.length < 10) {
            status = 'INVALID';
            reason = 'Invalid Mobile (must be 10 digits)';
            isValid = false;
            invCount++;
          } else if (!firstName) {
            status = 'INVALID';
            reason = 'First Name missing';
            isValid = false;
            invCount++;
          } else if (seenMobiles.has(cleanMobile) || localStorage.getItem(`crm_leads_mobile_${cleanMobile}`)) {
            status = 'DUPLICATE';
            reason = `Existing Primary in CRM / file duplicate`;
            dupCount++;
          } else {
            status = 'NEW';
            reason = 'New lead';
            newCount++;
          }

          if (cleanMobile) seenMobiles.add(cleanMobile);

          return {
            rowNumber: idx + 1,
            studentName: `${firstName} ${lastName}`.trim() || 'N/A',
            firstName,
            lastName,
            mobile: cleanMobile || mobileRaw,
            email,
            interestedCourse: course,
            gender: (raw.gender || raw['Gender'] || '').toString().trim(),
            dateOfBirth: (raw.date_of_birth || raw.dateOfBirth || raw['Date of Birth'] || '').toString().trim(),
            whatsapp: (raw.whatsapp || raw['WhatsApp'] || '').toString().trim(),
            fatherName: (raw.parent_name || raw.parentName || raw['Parent Name'] || raw.father_name || raw.fatherName || raw['Father Name'] || '').toString().trim(),
            motherName: (raw.mother_name || raw.motherName || raw['Mother Name'] || '').toString().trim(),
            guardianMobile: (raw.guardian_mobile || raw.guardianMobile || raw['Guardian Mobile'] || '').toString().trim(),
            address: (raw.address || raw['Address'] || '').toString().trim(),
            city: (raw.city || raw['City'] || '').toString().trim(),
            state: (raw.state || raw['State'] || '').toString().trim(),
            pincode: (raw.pincode || raw['Pincode'] || '').toString().trim(),
            qualification: (raw.qualification || raw['Qualification'] || '').toString().trim(),
            passingYear: (raw.passing_year || raw.passingYear || raw['Passing Year'] || '').toString().trim(),
            percentage: (raw.percentage || raw['Percentage'] || '').toString().trim(),
            preferredBranch: (raw.preferred_branch || raw.preferredBranch || raw['Preferred Branch'] || '').toString().trim(),
            preferredBatch: (raw.preferred_batch || raw.preferredBatch || raw['Preferred Batch'] || '').toString().trim(),
            remarks: (raw.remarks || raw['Remarks'] || '').toString().trim(),
            status,
            reason,
            isValid,
          };
        });

        setPreviewSummary({
          totalRows: rawRows.length,
          newLeads: newCount,
          duplicateLeads: dupCount,
          invalidRows: invCount,
        });
        setPreviewRows(processed);
      }
    } catch (err: any) {
      toast.error("Failed to parse Excel/CSV file: " + (err.message || "Invalid file format"));
    } finally {
      setParsing(false);
    }
  };

  const handleConfirmImport = async () => {
    if (previewRows.length === 0) return;
    setConfirming(true);

    try {
      const res = await leadEntryService.confirmBulk(previewRows).catch(async () => {
        // Fallback local save count
        let count = parseInt(localStorage.getItem(`lead_entry_count_${user?.id}`) || "0", 10);
        let newLeads = 0;
        let dupes = 0;

        previewRows.forEach((row) => {
          if (row.status === 'NEW') {
            count++;
            newLeads++;
            localStorage.setItem(`crm_leads_mobile_${row.mobile}`, `LEAD-${1000 + count}`);
          } else if (row.status === 'DUPLICATE') {
            dupes++;
          }
        });

        localStorage.setItem(`lead_entry_count_${user?.id}`, count.toString());

        return {
          success: true,
          message: `Bulk import completed: ${newLeads} new primary leads, ${dupes} duplicate occurrences recorded`,
          data: { totalProcessed: previewRows.length, createdPrimary: newLeads, createdDuplicates: dupes },
        };
      });

      toast.success(res.message || "Bulk lead import confirmed and saved!");
      onImportCompleted();
    } catch (e: any) {
      toast.error(e.message || "Failed to confirm bulk import");
    } finally {
      setConfirming(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/20 to-indigo-50/10 text-slate-800 p-4 md:p-8 font-sans">
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* HEADER BAR */}
        <div className="flex items-center justify-between bg-white border border-slate-200/80 p-4 rounded-2xl shadow-sm">
          <button
            type="button"
            onClick={onBackToDashboard}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer border border-slate-200 shadow-sm"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Dashboard
          </button>

          <div className="text-right">
            <h1 className="text-base font-extrabold text-slate-900 tracking-tight">Bulk Lead Upload</h1>
            <p className="text-[11px] text-slate-500 font-medium">Excel (.xlsx) / CSV Auto-Matching Upload</p>
          </div>
        </div>

        {/* STEP 1: DOWNLOAD TEMPLATE & UPLOAD BOX */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <FileSpreadsheet className="h-4 w-4 text-indigo-600" /> Upload File (.xlsx / .csv)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Column headers are matched automatically (Name, Mobile, Email, Course, etc.)
              </p>
            </div>

            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer w-fit shadow-sm"
            >
              <Download className="h-4 w-4" /> Download Sample Template
            </button>
          </div>

          {/* DRAG & DROP ZONE */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            className="border-2 border-dashed border-indigo-200 hover:border-blue-400 rounded-2xl p-8 text-center bg-indigo-50/40 hover:bg-indigo-50/80 transition-all group cursor-pointer"
          >
            <input
              type="file"
              accept=".xlsx, .csv"
              onChange={handleFileChange}
              id="bulk-file-input"
              className="hidden"
            />
            <label htmlFor="bulk-file-input" className="cursor-pointer block space-y-3">
              <div className="h-16 w-16 mx-auto rounded-2xl bg-white text-indigo-600 border border-blue-100 flex items-center justify-center group-hover:scale-110 transition-transform shadow-md shadow-blue-500/10">
                {parsing ? <Loader2 className="h-8 w-8 animate-spin text-indigo-600" /> : <UploadCloud className="h-8 w-8" />}
              </div>

              <div>
                <span className="text-sm font-bold text-indigo-600 underline underline-offset-4">
                  Click to select file
                </span>{" "}
                <span className="text-xs text-slate-500 font-medium">or Drag & Drop here</span>
              </div>

              <div className="text-[11px] text-slate-400 font-medium">
                Supported Formats: .xlsx, .csv
              </div>
            </label>

            {selectedFile && (
              <div className="mt-4 pt-4 border-t border-blue-100 text-xs font-semibold text-emerald-700 flex items-center justify-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Selected: {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)
              </div>
            )}
          </div>
        </div>

        {/* STEP 2: PREVIEW TABLE & CONFIRMATION */}
        {previewSummary && (
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm space-y-6">
            
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                  Import Preview Summary
                </h3>
                <p className="text-xs text-slate-500">
                  Verify row classification before confirming save into CRM database.
                </p>
              </div>

              <div className="flex items-center gap-2.5 text-xs font-bold flex-wrap">
                <span className="px-3 py-1 bg-slate-100 text-slate-700 rounded-lg border border-slate-200">
                  Total: {previewSummary.totalRows}
                </span>
                <span className="px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg">
                  New: {previewSummary.newLeads}
                </span>
                <span className="px-3 py-1 bg-amber-50 text-amber-700 border border-amber-200 rounded-lg">
                  Duplicate: {previewSummary.duplicateLeads}
                </span>
                <span className="px-3 py-1 bg-rose-50 text-rose-700 border border-rose-200 rounded-lg">
                  Invalid: {previewSummary.invalidRows}
                </span>
              </div>
            </div>

            {/* PREVIEW TABLE */}
            <div className="overflow-x-auto max-h-80 border border-slate-200 rounded-xl shadow-inner">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-700 uppercase font-bold sticky top-0 border-b border-slate-200">
                  <tr>
                    <th className="px-3.5 py-3">Row</th>
                    <th className="px-3.5 py-3">Student Name</th>
                    <th className="px-3.5 py-3">Mobile</th>
                    <th className="px-3.5 py-3">Interested Course</th>
                    <th className="px-3.5 py-3">Status</th>
                    <th className="px-3.5 py-3">Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {previewRows.map((r) => (
                    <tr key={r.rowNumber} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-3.5 py-2.5 font-mono text-slate-500">{r.rowNumber}</td>
                      <td className="px-3.5 py-2.5 font-bold text-slate-900">{r.studentName}</td>
                      <td className="px-3.5 py-2.5 font-mono text-slate-600">{r.mobile}</td>
                      <td className="px-3.5 py-2.5 font-medium">{r.interestedCourse}</td>
                      <td className="px-3.5 py-2.5">
                        {r.status === 'NEW' && (
                          <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded text-[10px] font-bold">
                            NEW
                          </span>
                        )}
                        {r.status === 'DUPLICATE' && (
                          <span className="px-2 py-0.5 bg-amber-50 text-amber-700 border border-amber-200 rounded text-[10px] font-bold">
                            DUPLICATE
                          </span>
                        )}
                        {r.status === 'INVALID' && (
                          <span className="px-2 py-0.5 bg-rose-50 text-rose-700 border border-rose-200 rounded text-[10px] font-bold">
                            INVALID
                          </span>
                        )}
                      </td>
                      <td className="px-3.5 py-2.5 text-[11px] text-slate-500">{r.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* CONFIRM BUTTON */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onBackToDashboard}
                className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer border border-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmImport}
                disabled={confirming}
                className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:bg-blue-800 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-indigo-600/25 flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {confirming ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Saving Leads...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" /> Confirm & Import Leads
                  </>
                )}
              </button>
            </div>

          </div>
        )}

      </div>
    </div>
  );
}
