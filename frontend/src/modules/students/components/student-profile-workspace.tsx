"use client";

import React, { useState } from "react";
import {
  ArrowLeft,
  User,
  GraduationCap,
  BookOpen,
  CreditCard,
  FileText,
  Clock,
  History,
  CheckCircle2,
  Award,
  Phone,
  Mail,
  MapPin,
  Calendar,
  IndianRupee,
  Printer,
  MessageSquare,
  BarChart3,
  Eye,
  Download
} from "lucide-react";
import { StudentRecord, StudentDocument } from "@/mock/student-mock";
import { StudentDocumentPreviewModal } from "./student-document-preview-modal";
import { toast } from "sonner";
import { openWhatsAppChat, openCrmWhatsApp, WhatsAppIcon } from "@/lib/whatsapp";
import { CRMLifecycleStepper } from "@/components/common/crm-lifecycle-stepper";
import { UserAvatar } from "@/components/common/user-avatar";
import { useCRMStore } from "@/store/use-crm-store";
import { hasActionPermission } from "@/lib/use-permissions";

interface StudentProfileWorkspaceProps {
  student: StudentRecord;
  onBack: () => void;
  onUpdateStudent: (updated: StudentRecord) => void;
}

export function StudentProfileWorkspace({
  student,
  onBack,
  onUpdateStudent,
}: StudentProfileWorkspaceProps) {
  const user = useCRMStore((state) => state.user);
  const canPrintIdCard = hasActionPermission(user, "students.print_id_card");
  const canDownloadDoc = hasActionPermission(user, "documents.download");
  const canExportTranscript =
    hasActionPermission(user, "students.print_id_card") ||
    hasActionPermission(user, "students.export") ||
    hasActionPermission(user, "reports.print_reports");
  const [activeTab, setActiveTab] = useState<
    "profile" | "academic" | "fee" | "attendance" | "documents" | "logs"
  >("profile");

  const [showIdCardModal, setShowIdCardModal] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<StudentDocument | null>(null);

  const handleDownloadDoc = (doc: StudentDocument) => {
    if (doc.fileUrl) {
      const a = document.createElement("a");
      a.href = doc.fileUrl;
      a.download = `${student.studentId}_${doc.name.replace(/\s+/g, "_")}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      toast.success(`Downloading ${doc.name}`);
    } else {
      const content = `========================================================\n` +
        `V-TECH SOLUTIONS - OFFICIAL STUDENT DOCUMENT RECORD\n` +
        `========================================================\n` +
        `Student Name     : ${student.name}\n` +
        `Student ID       : ${student.studentId}\n` +
        `Roll Number      : ${student.rollNo}\n` +
        `Admission Number : ${student.admissionNo}\n` +
        `Course & Batch   : ${student.course} (${student.batch})\n` +
        `Branch           : ${student.branch}\n` +
        `--------------------------------------------------------\n` +
        `Document Name    : ${doc.name}\n` +
        `Document Type    : ${doc.type}\n` +
        `Status           : ${doc.status}\n` +
        `Uploaded At      : ${doc.uploadedAt}\n` +
        `Verified By      : ${doc.verifiedBy || "Branch Admin Office"}\n` +
        `========================================================\n` +
        `This record has been authenticated and safely archived in the\n` +
        `Education CRM repository under institutional compliance.\n`;
      const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${student.studentId}_${doc.name.replace(/\s+/g, "_")}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success(`Downloaded record summary for ${doc.name}`);
    }
  };

  return (
    <div className="space-y-6 pb-12 w-full max-w-full min-w-0 overflow-x-hidden">
      {/* Header & Back Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <button
            onClick={onBack}
            className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-blue-600 transition-colors flex-shrink-0 cursor-pointer"
          >
            <ArrowLeft className="h-4.5 w-4.5" />
          </button>
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <UserAvatar
              src={student.photoUrl}
              name={student.name}
              shape="rounded"
              className="h-11 w-11 sm:h-14 sm:w-14 rounded-2xl object-cover ring-2 ring-blue-500/20 flex-shrink-0"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <h1 className="text-base sm:text-lg font-black text-slate-800 tracking-tight truncate">{student.name}</h1>
                <span className="font-mono text-[10px] sm:text-xs font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-lg border border-blue-100 flex items-center gap-1 whitespace-nowrap">
                  <Award className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                  {student.studentId}
                </span>
                <span className="font-mono text-[10px] sm:text-xs font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-lg border border-slate-200 whitespace-nowrap">
                  Roll: {student.rollNo}
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500 font-medium mt-0.5 leading-relaxed">
                {student.course} • {student.batch} • {student.branch}
              </p>
            </div>
          </div>
        </div>

        {/* Status Badges */}
        <div className="flex flex-wrap items-center gap-2 pt-1 sm:pt-0 border-t sm:border-t-0 border-slate-100 w-full sm:w-auto">
          <span className="px-2.5 py-1 rounded-full text-[11px] sm:text-xs font-bold bg-blue-50 text-blue-700 border border-blue-100 whitespace-nowrap">
            Branch: {student.branch}
          </span>
          <span
            className={`px-2.5 py-1 rounded-full text-[11px] sm:text-xs font-bold whitespace-nowrap ${
              student.status === "Active"
                ? "bg-emerald-100 text-emerald-800"
                : student.status === "Fee Pending"
                ? "bg-amber-100 text-amber-800"
                : "bg-slate-100 text-slate-800"
            }`}
          >
            {student.status}
          </span>
        </div>
      </div>

      {/* Grid Layout: Left 8 Cols (Workspace Tabs) & Right 4 Cols (Quick Summary) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Content Area */}
        <div className="lg:col-span-8 space-y-4">
          {/* Navigation Tabs */}
          <div className="flex items-center gap-1 bg-white p-1.5 rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
            {[
              { id: "profile", label: "Overview & Profile", icon: User },
              { id: "academic", label: "Academic & Batch", icon: GraduationCap },
              { id: "fee", label: "Fee & Ledger", icon: CreditCard },
              { id: "attendance", label: "Attendance Record", icon: BarChart3 },
              { id: "documents", label: "Documents", icon: FileText },
              { id: "logs", label: "Activity Logs", icon: History },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                    isActive
                      ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/20"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Tab Content Cards */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs min-h-[420px]">
            {/* 1. OVERVIEW & PROFILE */}
            {activeTab === "profile" && (
              <div className="space-y-6">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-800">Student Profile Information</h3>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-6 text-xs">
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Student Full Name</span>
                    <span className="font-bold text-slate-800 text-sm">{student.name}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Student ID</span>
                    <span className="font-mono font-bold text-blue-600 text-sm">{student.studentId}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Admission Number</span>
                    <span className="font-mono font-bold text-slate-800">{student.admissionNo}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Father Name</span>
                    <span className="font-bold text-slate-800">{student.fatherName || (student as any).parentName || "-"}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Mother Name</span>
                    <span className="font-bold text-slate-800">{student.motherName || "-"}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Mobile</span>
                    <span className="font-bold text-slate-800 flex items-center gap-1"><Phone className="h-3.5 w-3.5 text-blue-500" /> {student.mobile}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">WhatsApp</span>
                    <span className="font-bold text-emerald-600">{student.whatsapp}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Email</span>
                    <span className="font-bold text-slate-800 flex items-center gap-1"><Mail className="h-3.5 w-3.5 text-blue-500" /> {student.email}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Gender</span>
                    <span className="font-bold text-slate-800">{student.gender}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Date of Birth</span>
                    <span className="font-bold text-slate-800">{student.dob}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Emergency Contact</span>
                    <span className="font-bold text-rose-600">{student.emergencyContact}</span>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 space-y-1">
                  <span className="text-slate-400 font-semibold text-xs flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-rose-500" /> Permanent Residential Address</span>
                  <p className="text-xs font-semibold text-slate-800">
                    {student.address}, {student.city}, {student.state} - {student.pincode}
                  </p>
                </div>
              </div>
            )}

            {/* 2. ACADEMIC & BATCH */}
            {activeTab === "academic" && (
              <div className="space-y-6">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-800">Academic & Course Enrollment</h3>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-6 text-xs">
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Enrolled Course</span>
                    <span className="font-bold text-blue-600 text-sm">{student.course}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Specialization</span>
                    <span className="font-bold text-slate-800">{student.specialization}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Assigned Batch</span>
                    <span className="font-bold text-slate-800">{student.batch}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Section & Roll No</span>
                    <span className="font-bold text-slate-800">{student.section} • Roll #{student.rollNo}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Academic Year</span>
                    <span className="font-bold text-slate-800">{student.academicYear}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Assigned Branch</span>
                    <span className="font-bold text-purple-600">{student.branch}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Joining Date</span>
                    <span className="font-bold text-slate-800">{student.joiningDate}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Current Academic GPA</span>
                    <span className="font-bold text-emerald-600 text-sm">{student.gpa || "8.80"} / 10.0</span>
                  </div>
                </div>
              </div>
            )}

            {/* 3. FEE & LEDGER */}
            {activeTab === "fee" && (
              <div className="space-y-6">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-800">Student Fee Ledger</h3>
                </div>

                <div className="grid grid-cols-3 gap-4 text-center">
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <span className="text-[10px] uppercase font-bold text-slate-400">Total Course Fee</span>
                    <p className="text-base font-black text-slate-800">₹{student.totalFee.toLocaleString("en-IN")}</p>
                  </div>
                  <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200">
                    <span className="text-[10px] uppercase font-bold text-emerald-600">Total Paid</span>
                    <p className="text-base font-black text-emerald-700">₹{student.paidAmount.toLocaleString("en-IN")}</p>
                  </div>
                  <div className="p-3 bg-rose-50 rounded-xl border border-rose-200">
                    <span className="text-[10px] uppercase font-bold text-rose-600">Pending Due</span>
                    <p className="text-base font-black text-rose-700">₹{student.pendingAmount.toLocaleString("en-IN")}</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Installments Schedule</h4>
                  <div className="border border-slate-200 rounded-xl overflow-x-auto min-w-0">
                    <table className="w-full text-left text-xs min-w-[550px]">
                      <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                        <tr>
                          <th className="p-3">Installment</th>
                          <th className="p-3">Due Date</th>
                          <th className="p-3">Amount</th>
                          <th className="p-3">Paid</th>
                          <th className="p-3">Pending</th>
                          <th className="p-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {student.installments.map((inst) => (
                          <tr key={inst.id} className="hover:bg-slate-50">
                            <td className="p-3 font-bold">Installment #{inst.installmentNo}</td>
                            <td className="p-3 text-slate-600">{inst.dueDate}</td>
                            <td className="p-3 font-bold">₹{inst.amount.toLocaleString("en-IN")}</td>
                            <td className="p-3 font-semibold text-emerald-600">₹{inst.paidAmount.toLocaleString("en-IN")}</td>
                            <td className="p-3 font-semibold text-rose-600">₹{inst.pendingAmount.toLocaleString("en-IN")}</td>
                            <td className="p-3">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                inst.status === "Paid" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                              }`}>
                                {inst.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* 4. ATTENDANCE RECORD */}
            {activeTab === "attendance" && (
              <div className="space-y-6">
                <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-800">Attendance Statistics</h3>
                  <span className="text-xs font-black text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-100">
                    Overall: {student.attendancePct}% Attendance
                  </span>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <span className="text-[10px] uppercase font-bold text-slate-400">Total Classes</span>
                    <p className="text-base font-black text-slate-800">120</p>
                  </div>
                  <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200">
                    <span className="text-[10px] uppercase font-bold text-emerald-600">Present</span>
                    <p className="text-base font-black text-emerald-700">113</p>
                  </div>
                  <div className="p-3 bg-rose-50 rounded-xl border border-rose-200">
                    <span className="text-[10px] uppercase font-bold text-rose-600">Absent</span>
                    <p className="text-base font-black text-rose-700">5</p>
                  </div>
                  <div className="p-3 bg-amber-50 rounded-xl border border-amber-200">
                    <span className="text-[10px] uppercase font-bold text-amber-600">On Leave</span>
                    <p className="text-base font-black text-amber-700">2</p>
                  </div>
                </div>
              </div>
            )}

            {/* 5. DOCUMENTS */}
            {activeTab === "documents" && (
              <div className="space-y-6">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-800">Uploaded Student Documents</h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {!student.documents || student.documents.length === 0 ? (
                    <div className="col-span-2 py-12 text-center border-2 border-dashed border-slate-200 rounded-2xl">
                      <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">No Documents Uploaded</p>
                      <p className="text-[11px] text-slate-500 font-medium mt-1">No verified or uploaded files exist for this candidate profile.</p>
                    </div>
                  ) : (
                    student.documents.map((doc) => (
                      <div key={doc.id} className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
                            <FileText className="h-4 w-4" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="text-xs font-bold text-slate-800">{doc.name}</p>
                              <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${
                                doc.status === "Verified" ? "bg-emerald-100 text-emerald-800" :
                                doc.status === "Uploaded" ? "bg-blue-100 text-blue-800" :
                                doc.status === "Rejected" ? "bg-rose-100 text-rose-800" : "bg-slate-100 text-slate-600"
                              }`}>
                                {doc.status}
                              </span>
                            </div>
                            <span className="text-[10px] text-slate-500 font-medium">Uploaded at {doc.uploadedAt}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => setPreviewDoc(doc)}
                            className="p-1.5 rounded-lg transition-colors text-blue-600 hover:bg-blue-50 cursor-pointer"
                            title="View Document"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          {canDownloadDoc && (
                            <button
                              onClick={() => handleDownloadDoc(doc)}
                              className="p-1.5 rounded-lg transition-colors text-emerald-600 hover:bg-emerald-50 cursor-pointer"
                              title="Download Document"
                            >
                              <Download className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* 6. ACTIVITY LOGS */}
            {activeTab === "logs" && (
              <div className="space-y-6">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-800">Activity Logs</h3>
                </div>

                <div className="border border-slate-200 rounded-xl overflow-x-auto min-w-0">
                  <table className="w-full text-left text-xs min-w-[450px]">
                    <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                      <tr>
                        <th className="p-3">User</th>
                        <th className="p-3">Action Description</th>
                        <th className="p-3">Date & Time</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {student.activityLogs.map((log) => (
                        <tr key={log.id} className="hover:bg-slate-50">
                          <td className="p-3 font-bold text-slate-800">{log.user}</td>
                          <td className="p-3 font-medium text-slate-700">{log.action}</td>
                          <td className="p-3 text-slate-500">{log.date} at {log.time}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Summary Panel & Quick Action Controls */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 pb-2">
              Student Quick Summary
            </h3>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">Student ID:</span>
                <span className="font-mono font-bold text-blue-600">{student.studentId}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">Branch:</span>
                <span className="font-bold text-purple-600">{student.branch}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">Attendance %:</span>
                <span className="font-bold text-emerald-600">{student.attendancePct}%</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">Fee Status:</span>
                <span className="font-bold text-slate-800">{student.feeStatus}</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 pb-2">
              Quick Action Controls
            </h3>

            <div className="space-y-2">
              {canPrintIdCard && (
                <button
                  onClick={() => toast.info(`Generating Digital ID Card for ${student.studentId}`)}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2.5 px-4 text-xs font-bold text-white shadow-md shadow-indigo-600/20 hover:bg-indigo-700 transition-all"
                >
                  <Award className="h-4 w-4" />
                  <span>Generate Digital Student ID Card</span>
                </button>
              )}

              {canExportTranscript && (
                <button
                  onClick={() => toast.info(`Printing Academic Transcript for ${student.name}`)}
                  className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 px-4 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-all"
                >
                  <Printer className="h-4 w-4 text-slate-500" />
                  <span>Print Academic Transcript</span>
                </button>
              )}

              <button
                onClick={() => {
                  const targetNumber = student.whatsapp || student.mobile;
                  openCrmWhatsApp({
                    phone: targetNumber,
                    name: student.name,
                    course: student.course,
                    branch: student.branch,
                  });
                }}
                className="w-full flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 py-2.5 px-4 text-xs font-bold text-emerald-700 hover:bg-emerald-100 transition-all cursor-pointer shadow-2xs active:scale-[0.99]"
              >
                <WhatsAppIcon className="h-4 w-4 text-[#25D366]" />
                <span>Open CRM WhatsApp Chat</span>
              </button>
            </div>
          </div>
        </div>

      </div>

      {/* Document Preview Modal (In-page popup, does not open a separate tab) */}
      <StudentDocumentPreviewModal
        isOpen={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        document={previewDoc}
        student={student}
      />
    </div>
  );
}
