"use client";

import React, { useState } from "react";
import {
  ArrowLeft,
  User,
  CreditCard,
  FileText,
  Clock,
  History,
  CheckCircle2,
  Printer,
  Download,
  Mail,
  MessageSquare,
  IndianRupee,
  RotateCcw,
  Building,
  Award,
  Check
} from "lucide-react";
import { PaymentRecord, ReceiptRecord } from "@/mock/finance-mock";
import { toast } from "sonner";
import { UserAvatar } from "@/components/common/user-avatar";
import { useCRMStore } from "@/store/use-crm-store";
import { hasActionPermission } from "@/lib/use-permissions";

interface FinanceWorkspaceProps {
  paymentRecord: PaymentRecord;
  onBack: () => void;
  onCollectFee: (record: PaymentRecord) => void;
  onRefund: (record: PaymentRecord) => void;
}

export function FinanceWorkspace({
  paymentRecord,
  onBack,
  onCollectFee,
  onRefund,
}: FinanceWorkspaceProps) {
  const user = useCRMStore((state) => state.user);
  const canCollectFee = hasActionPermission(user, "finance.collect_fee");
  const canPrintReceipt = hasActionPermission(user, "finance.print_receipt");
  const canRefundFee = hasActionPermission(user, "finance.refund");
  const [activeTab, setActiveTab] = useState<
    "overview" | "structure" | "installments" | "payments" | "receipts" | "refunds" | "timeline" | "logs"
  >("overview");

  return (
    <div className="space-y-6 pb-12">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="flex items-center gap-4">
          <button
            onClick={onBack}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-blue-600 transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-3.5">
            <UserAvatar
              src={paymentRecord.photoUrl}
              name={paymentRecord.studentName}
              shape="rounded"
              className="h-12 w-12 rounded-2xl object-cover ring-2 ring-blue-500/20"
            />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-black text-slate-800 tracking-tight">{paymentRecord.studentName}</h1>
                <span className="font-mono text-xs font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-lg border border-blue-100">
                  {paymentRecord.admissionNo}
                </span>
                <span className="font-mono text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-100">
                  {paymentRecord.receiptNo}
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                {paymentRecord.course}{(paymentRecord as any).specialization && (paymentRecord as any).specialization !== "-" ? ` (${(paymentRecord as any).specialization})` : ""} • {paymentRecord.batch} • {paymentRecord.branch}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`px-3 py-1 rounded-full text-xs font-bold ${
              paymentRecord.paymentStatus === "Paid"
                ? "bg-emerald-100 text-emerald-800"
                : paymentRecord.paymentStatus === "Partial"
                ? "bg-amber-100 text-amber-800"
                : "bg-rose-100 text-rose-800"
            }`}
          >
            Status: {paymentRecord.paymentStatus}
          </span>
        </div>
      </div>

      {/* Grid: 8 Workspace Tabs (Left 8 cols) & Summary Panel (Right 4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Main Content Area */}
        <div className="lg:col-span-8 space-y-4">
          {/* Navigation Tabs */}
          <div className="flex items-center gap-1 bg-white p-1.5 rounded-2xl border border-slate-200/80 overflow-x-auto shadow-xs">
            {[
              { id: "overview", label: "Overview", icon: User },
              { id: "structure", label: "Fee Structure", icon: Building },
              { id: "installments", label: "Installments", icon: CreditCard },
              { id: "payments", label: "Payments", icon: IndianRupee },
              { id: "receipts", label: "Receipts", icon: FileText },
              { id: "refunds", label: "Refunds", icon: RotateCcw },
              { id: "timeline", label: "Timeline", icon: Clock },
              { id: "logs", label: "Activity Logs", icon: History },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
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
            {/* 1. OVERVIEW */}
            {activeTab === "overview" && (
              <div className="space-y-6">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-800">Student & Financial Overview</h3>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-6 text-xs">
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Student Name</span>
                    <span className="font-bold text-slate-800 text-sm">{paymentRecord.studentName}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Admission Number</span>
                    <span className="font-mono font-bold text-blue-600 text-sm">{paymentRecord.admissionNo}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Course & Batch</span>
                    <span className="font-bold text-slate-800">{paymentRecord.course} ({paymentRecord.batch})</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Specialization</span>
                    <span className="font-bold text-slate-800">{(paymentRecord as any).specialization || "-"}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Branch</span>
                    <span className="font-bold text-purple-600">{paymentRecord.branch}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Contact Mobile</span>
                    <span className="font-bold text-slate-800">{paymentRecord.mobile}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1">Fee Status</span>
                    <span className="font-bold text-emerald-600">{paymentRecord.paymentStatus}</span>
                  </div>
                </div>

                {/* Financial Summary Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center pt-2">
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <span className="text-[10px] uppercase font-bold text-slate-400">Total Net Fee</span>
                    <p className="text-base font-black text-slate-800">₹{paymentRecord.totalFee.toLocaleString("en-IN")}</p>
                  </div>
                  <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200">
                    <span className="text-[10px] uppercase font-bold text-emerald-600">Total Paid</span>
                    <p className="text-base font-black text-emerald-700">₹{paymentRecord.paidAmount.toLocaleString("en-IN")}</p>
                  </div>
                  <div className="p-3 bg-rose-50 rounded-xl border border-rose-200">
                    <span className="text-[10px] uppercase font-bold text-rose-600">Pending Amount</span>
                    <p className="text-base font-black text-rose-700">₹{paymentRecord.pendingAmount.toLocaleString("en-IN")}</p>
                  </div>
                  <div className="p-3 bg-purple-50 rounded-xl border border-purple-200">
                    <span className="text-[10px] uppercase font-bold text-purple-600">Scholarship / Discount</span>
                    <p className="text-base font-black text-purple-700">₹{(paymentRecord.feeStructure.scholarship + paymentRecord.feeStructure.discount).toLocaleString("en-IN")}</p>
                  </div>
                </div>
              </div>
            )}

            {/* 2. FEE STRUCTURE */}
            {activeTab === "structure" && (
              <div className="space-y-6">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-800">Complete Fee Component Breakdown</h3>
                </div>

                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                      <tr>
                        <th className="p-3">Fee Component</th>
                        <th className="p-3">Total Amount</th>
                        <th className="p-3">Paid Amount</th>
                        <th className="p-3">Pending Amount</th>
                        <th className="p-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {paymentRecord.feeStructure.components.map((comp, i) => (
                        <tr key={i} className="hover:bg-slate-50">
                          <td className="p-3 font-bold text-slate-800">{comp.name}</td>
                          <td className="p-3 font-bold">₹{comp.amount.toLocaleString("en-IN")}</td>
                          <td className="p-3 font-semibold text-emerald-600">₹{comp.paidAmount.toLocaleString("en-IN")}</td>
                          <td className="p-3 font-semibold text-rose-600">₹{comp.pendingAmount.toLocaleString("en-IN")}</td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              comp.status === "Paid" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                            }`}>
                              {comp.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 3. INSTALLMENTS */}
            {activeTab === "installments" && (
              <div className="space-y-6">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-800">Installment Schedules</h3>
                </div>

                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                      <tr>
                        <th className="p-3">#</th>
                        <th className="p-3">Due Date</th>
                        <th className="p-3">Amount</th>
                        <th className="p-3">Paid Date</th>
                        <th className="p-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {paymentRecord.installments.map((inst) => (
                        <tr key={inst.id} className="hover:bg-slate-50">
                          <td className="p-3 font-bold">Installment #{inst.installmentNo}</td>
                          <td className="p-3 text-slate-600">{inst.dueDate}</td>
                          <td className="p-3 font-bold">₹{inst.amount.toLocaleString("en-IN")}</td>
                          <td className="p-3 text-slate-500">{inst.paidDate || "Not Paid Yet"}</td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              inst.status === "Paid"
                                ? "bg-emerald-100 text-emerald-800"
                                : inst.status === "Overdue"
                                ? "bg-rose-100 text-rose-800"
                                : "bg-amber-100 text-amber-800"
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
            )}

            {/* 4. PAYMENTS */}
            {activeTab === "payments" && (
              <div className="space-y-6">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-800">Payment Collection History</h3>
                </div>

                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                      <tr>
                        <th className="p-3">Receipt No</th>
                        <th className="p-3">Date</th>
                        <th className="p-3">Fee Component</th>
                        <th className="p-3">Amount</th>
                        <th className="p-3">Mode</th>
                        <th className="p-3">Transaction ID</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(paymentRecord.paymentHistory || []).map((pmt, idx) => (
                        <tr key={pmt.id ? `${pmt.id}-${idx}` : `hist-${idx}`} className="hover:bg-slate-50">
                          <td className="p-3 font-mono font-bold text-blue-600">{pmt.receiptNo}</td>
                          <td className="p-3 text-slate-600">{pmt.receiptDate}</td>
                          <td className="p-3 font-bold text-slate-800">{pmt.feeType}</td>
                          <td className="p-3 font-bold text-emerald-600">₹{pmt.amount.toLocaleString("en-IN")}</td>
                          <td className="p-3 text-slate-600">{pmt.paymentMode}</td>
                          <td className="p-3 font-mono text-slate-500">{pmt.transactionId}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 5. RECEIPTS */}
            {activeTab === "receipts" && (
              <div className="space-y-6">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-800">Generated Payment Receipts</h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {paymentRecord.receipts.map((rcpt, idx) => (
                    <div key={rcpt.id ? `${rcpt.id}-${idx}` : `rcpt-${idx}`} className="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-between">
                      <div>
                        <p className="font-mono font-bold text-blue-600 text-xs">{rcpt.receiptNo}</p>
                        <p className="text-xs font-bold text-slate-800 mt-0.5">₹{rcpt.amount.toLocaleString("en-IN")} ({rcpt.feeType})</p>
                        <p className="text-[10px] text-slate-400">{rcpt.receiptDate} • Mode: {rcpt.paymentMode}</p>
                      </div>
                      <div className="flex items-center gap-1">
                        {canPrintReceipt && (
                          <button onClick={() => toast.info(`Printing Receipt ${rcpt.receiptNo}`)} className="p-1.5 text-slate-500 hover:text-blue-600 rounded-lg">
                            <Printer className="h-4 w-4" />
                          </button>
                        )}
                        <button onClick={() => toast.success(`Receipt emailed to student`)} className="p-1.5 text-slate-500 hover:text-emerald-600 rounded-lg">
                          <Mail className="h-4 w-4" />
                        </button>
                        <button onClick={() => toast.success(`Receipt sent via WhatsApp`)} className="p-1.5 text-slate-500 hover:text-emerald-600 rounded-lg">
                          <MessageSquare className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 6. REFUNDS */}
            {activeTab === "refunds" && (
              <div className="space-y-6">
                <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-800">Refund Requests & Approvals</h3>
                  {canRefundFee && (
                    <button
                      onClick={() => onRefund(paymentRecord)}
                      className="flex items-center gap-1 text-xs font-bold text-rose-600 hover:text-rose-800"
                    >
                      <RotateCcw className="h-4 w-4" /> Process Refund
                    </button>
                  )}
                </div>

                {paymentRecord.refunds.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-8">No refund requests logged for this payment record.</p>
                ) : (
                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                        <tr>
                          <th className="p-3">Refund ID</th>
                          <th className="p-3">Reason</th>
                          <th className="p-3">Amount</th>
                          <th className="p-3">Approved By</th>
                          <th className="p-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {paymentRecord.refunds.map((rfnd, idx) => (
                          <tr key={rfnd.id ? `${rfnd.id}-${idx}` : `rfnd-${idx}`} className="hover:bg-slate-50">
                            <td className="p-3 font-mono font-bold text-rose-600">{rfnd.refundId}</td>
                            <td className="p-3 font-medium text-slate-800">{rfnd.reason}</td>
                            <td className="p-3 font-bold text-rose-700">₹{rfnd.amount.toLocaleString("en-IN")}</td>
                            <td className="p-3 text-slate-600">{rfnd.approvedBy}</td>
                            <td className="p-3">
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                                {rfnd.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* 7. TIMELINE */}
            {activeTab === "timeline" && (
              <div className="space-y-6">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-800">Financial Progress Timeline</h3>
                </div>

                <div className="space-y-4 relative pl-3 before:absolute before:left-5 before:top-2 before:bottom-2 before:w-0.5 before:bg-blue-100">
                  {paymentRecord.timeline.map((event, idx) => (
                    <div key={event.id ? `${event.id}-${idx}` : `event-${idx}`} className="flex items-start gap-4 relative z-10">
                      <div
                        className={`h-6 w-6 rounded-full flex items-center justify-center text-xs shrink-0 ring-4 ring-white ${
                          event.completed ? "bg-emerald-600 text-white" : "bg-slate-200 text-slate-400"
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" />
                      </div>
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex-1">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-bold text-slate-800">{event.title}</h4>
                          <span className="text-[10px] font-medium text-slate-400">{event.timestamp}</span>
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5">{event.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 8. ACTIVITY LOGS */}
            {activeTab === "logs" && (
              <div className="space-y-6">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-800">Financial Activity Audit Trail</h3>
                </div>

                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                      <tr>
                        <th className="p-3">User</th>
                        <th className="p-3">Action</th>
                        <th className="p-3">Date & Time</th>
                        <th className="p-3">IP Address</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {paymentRecord.activityLogs.map((log, idx) => (
                        <tr key={log.id ? `${log.id}-${idx}` : `log-${idx}`} className="hover:bg-slate-50">
                          <td className="p-3 font-bold text-slate-800">{log.user}</td>
                          <td className="p-3 font-medium text-slate-700">{log.action}</td>
                          <td className="p-3 text-slate-500">{log.date} at {log.time}</td>
                          <td className="p-3 font-mono text-slate-400">{log.ipAddress}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Summary & Quick Action Control Panel (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 pb-2">
              Financial Summary
            </h3>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">Receipt No:</span>
                <span className="font-mono font-bold text-blue-600">{paymentRecord.receiptNo}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">Pending Dues:</span>
                <span className="font-bold text-rose-600">₹{paymentRecord.pendingAmount.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">Paid Amount:</span>
                <span className="font-bold text-emerald-600">₹{paymentRecord.paidAmount.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">Payment Mode:</span>
                <span className="font-bold text-slate-800">{paymentRecord.paymentMode}</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 pb-2">
              Quick Actions
            </h3>

            <div className="space-y-2">
              {canCollectFee && (
                <button
                  onClick={() => onCollectFee(paymentRecord)}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 px-4 text-xs font-bold text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700 transition-all"
                >
                  <IndianRupee className="h-4 w-4" />
                  <span>Collect Fee</span>
                </button>
              )}

              {canPrintReceipt && (
                <button
                  onClick={() => toast.info(`Printing Receipt ${paymentRecord.receiptNo}`)}
                  className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 px-4 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-all"
                >
                  <Printer className="h-4 w-4 text-slate-500" />
                  <span>Print Receipt</span>
                </button>
              )}

              {canRefundFee && (
                <button
                  onClick={() => onRefund(paymentRecord)}
                  className="w-full flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 py-2.5 px-4 text-xs font-bold text-rose-700 hover:bg-rose-100 transition-all"
                >
                  <RotateCcw className="h-4 w-4 text-rose-600" />
                  <span>Issue Refund</span>
                </button>
              )}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
