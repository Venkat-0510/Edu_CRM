"use client";

import React, { useState, useRef } from "react";
import * as XLSX from "xlsx";
import { X, Upload, Download, FileSpreadsheet, AlertCircle, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api-client";
import { useCRMStore } from "@/store/use-crm-store";
import { AdmissionRecord } from "@/mock/admission-mock";

interface ImportAdmissionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImported: (records: AdmissionRecord[]) => void;
}

interface ParsedRow {
  studentName: string;
  mobile: string;
  email?: string;
  course: string;
  batch?: string;
  admissionDate?: string;
  totalFee: number;
  paidFee: number;
  counselor?: string;
  notes?: string;
  valid: boolean;
  error?: string;
}

export function ImportAdmissionsModal({
  isOpen,
  onClose,
  onImported,
}: ImportAdmissionsModalProps) {
  const user = useCRMStore((s) => s.user);
  const selectedBranchId = useCRMStore((s) => s.selectedBranchId);
  const selectedBranchName = useCRMStore((s) => s.selectedBranchName);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [fileName, setFileName] = useState("");
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [importing, setImporting] = useState(false);

  if (!isOpen) return null;

  const handleDownloadTemplate = () => {
    const sample = [
      {
        "Student Name": "Rahul Sharma",
        Mobile: "9876543210",
        Email: "rahul@example.com",
        Course: "BCA",
        Batch: "2026-27",
        "Admission Date": new Date().toISOString().split("T")[0],
        "Total Fee": 50000,
        "Paid Fee": 10000,
        Counselor: user?.name || "Counselor",
        Notes: "Imported admission",
      },
    ];
    const ws = XLSX.utils.json_to_sheet(sample);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Admissions");
    XLSX.writeFile(wb, "admissions_import_template.xlsx");
    toast.success("Sample template downloaded");
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = new Uint8Array(evt.target?.result as ArrayBuffer);
        const wb = XLSX.read(data, { type: "array" });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const json: Record<string, any>[] = XLSX.utils.sheet_to_json(ws, { defval: "" });

        const parsed: ParsedRow[] = json.map((raw) => {
          const get = (...keys: string[]) => {
            for (const k of keys) {
              const found = Object.keys(raw).find(
                (rk) => rk.trim().toLowerCase() === k.toLowerCase()
              );
              if (found && String(raw[found]).trim() !== "") {
                return String(raw[found]).trim();
              }
            }
            return "";
          };

          const studentName = get("Student Name", "studentName", "Name", "student_name");
          const mobile = get("Mobile", "Phone", "mobile", "phone", "Contact");
          const email = get("Email", "email");
          const course = get("Course", "course", "Program");
          const batch = get("Batch", "batch");
          const admissionDate =
            get("Admission Date", "admissionDate", "Date") ||
            new Date().toISOString().split("T")[0];
          const totalFee = Number(get("Total Fee", "totalFee", "Fee") || 0) || 0;
          const paidFee = Number(get("Paid Fee", "paidFee", "Paid") || 0) || 0;
          const counselor = get("Counselor", "counselor") || user?.name || "System";
          const notes = get("Notes", "notes", "Remarks");

          const errors: string[] = [];
          if (!studentName) errors.push("Missing Student Name");
          if (!mobile) errors.push("Missing Mobile");
          if (!course) errors.push("Missing Course");

          return {
            studentName,
            mobile,
            email,
            course,
            batch,
            admissionDate,
            totalFee,
            paidFee,
            counselor,
            notes,
            valid: errors.length === 0,
            error: errors.join(", "),
          };
        });

        setRows(parsed);
        if (parsed.length === 0) {
          toast.error("No rows found in the uploaded file");
        }
      } catch (err) {
        console.error("Failed to parse import file:", err);
        toast.error("Could not read file. Please upload a valid CSV or Excel file.");
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleImport = async () => {
    const validRows = rows.filter((r) => r.valid);
    if (validRows.length === 0) {
      toast.error("No valid rows to import");
      return;
    }

    setImporting(true);
    const createdRecords: AdmissionRecord[] = [];
    let failedCount = 0;

    for (let i = 0; i < validRows.length; i++) {
      const r = validRows[i];
      const pendingFee = Math.max(0, r.totalFee - r.paidFee);
      const feeStatus =
        r.totalFee <= 0
          ? "Not Configured"
          : pendingFee === 0
          ? "Paid"
          : r.paidFee > 0
          ? "Partial"
          : "Pending";

      const payload = {
        studentName: r.studentName,
        mobile: r.mobile,
        email: r.email || undefined,
        course: r.course,
        batch: r.batch || undefined,
        admissionDate: r.admissionDate,
        totalFee: r.totalFee,
        paidFee: r.paidFee,
        counselor: r.counselor,
        notes: r.notes,
        branchId: selectedBranchId || user?.branchId || undefined,
        branchName: selectedBranchName || user?.branchName || "Main Branch",
      };

      let backendId = `adm-imp-${Date.now()}-${i}`;
      let admissionNo = `ADM-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

      try {
        const res = await apiFetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/admissions`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          const json = await res.json().catch(() => null);
          const data = json?.data || json;
          if (data?.id) backendId = data.id;
          if (data?.admissionNo) admissionNo = data.admissionNo;
        } else {
          failedCount++;
        }
      } catch {
        failedCount++;
      }

      createdRecords.push({
        id: backendId,
        admissionNo,
        leadId: "",
        studentName: r.studentName,
        fatherName: "",
        motherName: "",
        mobile: r.mobile,
        whatsapp: r.mobile,
        email: r.email || "",
        gender: "Male",
        dob: "",
        address: "",
        city: "",
        state: "",
        pincode: "",
        qualification: "",
        board: "",
        passingYear: "",
        percentage: "",
        course: r.course,
        specialization: "",
        batch: r.batch || "",
        academicYear: new Date().getFullYear().toString(),
        medium: "English",
        duration: "",
        joiningDate: r.admissionDate || new Date().toISOString().split("T")[0],
        classTiming: "",
        branch: selectedBranchName || user?.branchName || "Main Branch",
        admissionDate: r.admissionDate || new Date().toISOString().split("T")[0],
        admissionType: "Regular",
        leadSource: "Import",
        status: "New",
        assignedExecutive: user?.name || "System",
        assignedCounselor: r.counselor || "System",
        priority: "Medium",
        remarks: r.notes || "",
        registrationFee: 0,
        admissionFee: 0,
        courseFee: r.totalFee,
        totalFee: r.totalFee,
        discount: 0,
        netPayable: r.totalFee,
        paidAmount: r.paidFee,
        pendingAmount: pendingFee,
        feeStatus,
        documentStatus: "Pending",
        documents: [],
        installments: [],
        receipts: [],
        timeline: [],
        activityLogs: [],
      } as unknown as AdmissionRecord);
    }

    setImporting(false);
    if (createdRecords.length > 0) {
      onImported(createdRecords);
      toast.success(
        `Imported ${createdRecords.length} admission(s)${
          failedCount > 0 ? ` (${failedCount} saved locally)` : ""
        }`
      );
      setRows([]);
      setFileName("");
      onClose();
    } else {
      toast.error("Failed to import admissions");
    }
  };

  const validCount = rows.filter((r) => r.valid).length;
  const invalidCount = rows.length - validCount;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Import Admissions</h3>
              <p className="text-xs text-slate-500">Upload a CSV or Excel (.xlsx) file to bulk-import admissions</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-200 px-4 py-3">
            <div className="text-xs text-slate-600">
              Need the column format? Download the sample Excel template.
            </div>
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              <Download className="h-3.5 w-3.5" />
              Download Template
            </button>
          </div>

          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-slate-200 hover:border-indigo-400 rounded-xl p-6 text-center cursor-pointer transition-colors"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={handleFileChange}
              className="hidden"
            />
            <Upload className="h-8 w-8 text-slate-400 mx-auto mb-2" />
            <p className="text-xs font-semibold text-slate-700">
              {fileName ? fileName : "Click to select CSV or Excel file"}
            </p>
            <p className="text-[11px] text-slate-400 mt-1">
              Required columns: Student Name, Mobile, Course
            </p>
          </div>

          {rows.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-4 text-xs">
                <span className="flex items-center gap-1 text-emerald-600 font-semibold">
                  <CheckCircle2 className="h-3.5 w-3.5" /> {validCount} valid
                </span>
                {invalidCount > 0 && (
                  <span className="flex items-center gap-1 text-rose-600 font-semibold">
                    <AlertCircle className="h-3.5 w-3.5" /> {invalidCount} invalid (will be skipped)
                  </span>
                )}
              </div>

              <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 sticky top-0">
                    <tr>
                      <th className="px-3 py-2">Student Name</th>
                      <th className="px-3 py-2">Mobile</th>
                      <th className="px-3 py-2">Course</th>
                      <th className="px-3 py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rows.slice(0, 20).map((r, idx) => (
                      <tr key={idx}>
                        <td className="px-3 py-1.5 font-medium text-slate-800">{r.studentName || "—"}</td>
                        <td className="px-3 py-1.5 text-slate-600">{r.mobile || "—"}</td>
                        <td className="px-3 py-1.5 text-slate-600">{r.course || "—"}</td>
                        <td className="px-3 py-1.5">
                          {r.valid ? (
                            <span className="text-emerald-600 font-semibold">Ready</span>
                          ) : (
                            <span className="text-rose-600">{r.error}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-slate-100 bg-slate-50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={importing || validCount === 0}
            onClick={handleImport}
            className="px-4 py-2 rounded-xl bg-[#635BDB] text-xs font-bold text-white hover:bg-[#5148C7] disabled:opacity-50 cursor-pointer"
          >
            {importing ? "Importing..." : `Import ${validCount} Record(s)`}
          </button>
        </div>
      </div>
    </div>
  );
}
