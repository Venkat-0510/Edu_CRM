import { PaymentRecord, mockPayments } from "@/mock/finance-mock";
import { getAuthHeaders } from "@/lib/api-client";

const DUMMY_IDS = new Set([
  "adm-101", "adm-102", "adm-103", "adm-104", "adm-105",
  "std-101", "std-102", "std-103", "std-104", "std-105",
  "pmt-001", "pmt-002", "pmt-003", "pmt-004", "pmt-005",
  "cns-101", "flp-101", "usr-1", "usr-2", "usr-3", "usr-4", "usr-5", "usr-6",
  "rcpt-2026-000245", "rcpt-2026-000246", "rcpt-2026-000247", "rcpt-2026-000248"
]);

const DUMMY_NAMES = [
  "rohan verma", "ananya sharma", "karthik raja", "sneha patel", "pooja hegde",
  "arul sharma", "priya nair", "karthik r", "ramesh t", "anitha devi", "vijay kumar"
];

export function isDummyRecord(p: any): boolean {
  if (!p) return true;
  const id = (p.id || "").toString().toLowerCase();
  const admNo = (p.admissionNo || "").toString().toLowerCase();
  const rcptNo = (p.receiptNo || "").toString().toLowerCase();
  const name = (p.studentName || p.name || p.student || "").toString().toLowerCase();

  if (DUMMY_IDS.has(id) || DUMMY_IDS.has(admNo) || DUMMY_IDS.has(rcptNo)) return true;
  if (DUMMY_NAMES.some((dn) => name.includes(dn))) return true;

  return false;
}

export function loadAllFinancePayments(): PaymentRecord[] {
  if (typeof window === "undefined") return [];

  try {
    const rawSavedFinance = JSON.parse(localStorage.getItem("system_finance_payments") || "[]");
    const rawSavedAdmissions = JSON.parse(localStorage.getItem("system_admissions_list") || "[]");
    const rawSavedStudents = JSON.parse(localStorage.getItem("system_students_list") || "[]");

    const savedFinance = Array.isArray(rawSavedFinance) ? rawSavedFinance.filter((item) => !isDummyRecord(item)) : [];
    const savedAdmissions = Array.isArray(rawSavedAdmissions) ? rawSavedAdmissions.filter((item) => !isDummyRecord(item)) : [];
    const savedStudents = Array.isArray(rawSavedStudents) ? rawSavedStudents.filter((item) => !isDummyRecord(item)) : [];

    const admissionMap = new Map<string, PaymentRecord>();

    // 1. Load existing non-dummy saved finance records first
    savedFinance.forEach((p) => {
      const key = p.admissionNo || p.id;
      if (key) {
        if (p.admissionNo) {
          p.id = `pmt-${p.admissionNo}`;
        }
        admissionMap.set(key, p);
      }
    });

    // 2. Map non-dummy Admissions with payment receipts / fee structures
    savedAdmissions.forEach((adm: any) => {
      if (!adm.admissionNo) return;

      const paid = Number(adm.paidAmount) || 0;
      const total = Number(adm.totalFee) || 220000;
      const pending = Math.max(0, total - paid);
      const status = pending === 0 ? "Paid" : (paid > 0 ? "Partial" : "Pending");
      const receiptNo = adm.paymentHistory?.[0]?.receiptNo || `RCPT-2026-${Math.floor(1000 + Math.random() * 9000)}`;

      const existing = admissionMap.get(adm.admissionNo);

      const record: PaymentRecord = {
        id: `pmt-${adm.admissionNo}`,
        receiptNo: existing?.receiptNo || receiptNo,
        studentId: adm.studentId || existing?.studentId || `STD-2026-${Math.floor(1000 + Math.random() * 9000)}`,
        studentName: adm.studentName || existing?.studentName || "Student",
        photoUrl: adm.photoUrl || existing?.photoUrl || "",
        admissionNo: adm.admissionNo,
        course: adm.course || existing?.course || "Degree Program",
        batch: adm.batch || existing?.batch || "2026-2030",
        branch: adm.branch || existing?.branch || "VVFGC",
        mobile: adm.mobile || existing?.mobile || "9876543210",
        email: adm.email || existing?.email || "student@example.com",
        feeType: existing?.feeType || "Tuition Fee",
        totalFee: total,
        amount: paid,
        paidAmount: paid,
        pendingAmount: pending,
        dueDate: adm.joiningDate || existing?.dueDate || "2026-08-15",
        paymentDate: adm.admissionDate || existing?.paymentDate || new Date().toLocaleDateString("en-GB"),
        paymentStatus: status as any,
        paymentMode: adm.paymentHistory?.[0]?.paymentMode || existing?.paymentMode || "UPI",
        transactionId: existing?.transactionId || `TXN-2026-${Math.floor(1000 + Math.random() * 9000)}`,
        feeStructure: {
          totalFee: total,
          registrationFee: adm.registrationFee || 10000,
          admissionFee: adm.admissionFee || 15000,
          tuitionFee: adm.courseFee || Math.max(0, total - 25000),
          hostelFee: adm.hostelFee || 0,
          transportFee: adm.transportFee || 0,
          examFee: 0,
          otherCharges: 0,
          scholarship: adm.scholarship || 0,
          discount: adm.discount || 0,
          netFee: total,
          paidAmount: paid,
          pendingAmount: pending,
          balance: pending,
          components: [
            { name: "Tuition Fee", amount: total, paidAmount: paid, pendingAmount: pending, status: status as any }
          ],
        },
        installments: adm.installments || existing?.installments || [],
        receipts: (adm.paymentHistory || []).map((r: any) => ({
          id: r.id || `rcpt-${Date.now()}`,
          receiptNo: r.receiptNo || receiptNo,
          receiptDate: r.date || new Date().toLocaleDateString("en-GB"),
          feeType: "Tuition Fee",
          amount: Number(r.amount) || paid,
          paymentMode: r.paymentMode || "UPI",
          transactionId: `TXN-2026-${Math.floor(1000 + Math.random() * 9000)}`,
          collectedBy: r.collectedBy || "Branch Admin"
        })),
        refunds: existing?.refunds || [],
        collectedBy: adm.paymentHistory?.[0]?.collectedBy || existing?.collectedBy || "Branch Admin",
        paymentHistory: (adm.paymentHistory || []).map((r: any) => ({
          id: r.id || `rcpt-${Date.now()}`,
          receiptNo: r.receiptNo || receiptNo,
          receiptDate: r.date || new Date().toLocaleDateString("en-GB"),
          feeType: "Tuition Fee" as any,
          amount: Number(r.amount) || paid,
          paymentMode: r.paymentMode || "UPI",
          transactionId: `TXN-2026-${Math.floor(1000 + Math.random() * 9000)}`,
          collectedBy: r.collectedBy || "Branch Admin"
        })),
        timeline: existing?.timeline || [
          { id: "t-1", title: "Fee Collection Initiated", timestamp: new Date().toLocaleDateString("en-GB"), completed: true, description: "Payment recorded" }
        ],
        activityLogs: adm.activityLogs || existing?.activityLogs || []
      };

      admissionMap.set(adm.admissionNo, record);
    });

    // 3. Map non-dummy Students list
    savedStudents.forEach((std: any) => {
      if (!std.admissionNo && !std.studentId) return;

      const key = std.admissionNo || std.studentId;
      const existing = admissionMap.get(key);

      if (existing) {
        existing.studentId = std.studentId || existing.studentId;
        existing.studentName = std.name || existing.studentName;
        existing.paidAmount = Number(std.paidAmount) || existing.paidAmount;
        existing.pendingAmount = Math.max(0, existing.totalFee - existing.paidAmount);
        existing.paymentStatus = existing.pendingAmount === 0 ? "Paid" : (existing.paidAmount > 0 ? "Partial" : "Pending");
        admissionMap.set(key, existing);
      }
    });

    const seenPaymentIds = new Set<string>();
    const mergedList = Array.from(admissionMap.values())
      .filter((p) => !isDummyRecord(p))
      .map((p, idx) => {
        let uniqueId = p.id;
        if (!uniqueId || seenPaymentIds.has(uniqueId) || (p.admissionNo && !uniqueId.includes(p.admissionNo))) {
          uniqueId = p.admissionNo ? `pmt-${p.admissionNo}` : `pmt-rec-${idx + 1}`;
        }
        if (seenPaymentIds.has(uniqueId)) {
          uniqueId = `${uniqueId}-${idx + 1}`;
        }
        seenPaymentIds.add(uniqueId);
        return { ...p, id: uniqueId };
      });

    localStorage.setItem("system_finance_payments", JSON.stringify(mergedList));
    return mergedList;
  } catch (err) {
    console.error("Error loading finance payments:", err);
    return [];
  }
}

export function syncPaymentToFinance(updatedPayment: PaymentRecord) {
  if (typeof window === "undefined") return;

  try {
    const list = loadAllFinancePayments();
    if (updatedPayment.admissionNo) {
      updatedPayment.id = `pmt-${updatedPayment.admissionNo}`;
    }
    const idx = list.findIndex((p) => p.admissionNo === updatedPayment.admissionNo || p.id === updatedPayment.id);

    let newList: PaymentRecord[];
    if (idx !== -1) {
      list[idx] = { ...list[idx], ...updatedPayment, id: updatedPayment.id || list[idx].id };
      newList = list;
    } else {
      newList = [updatedPayment, ...list];
    }

    localStorage.setItem("system_finance_payments", JSON.stringify(newList));
    window.dispatchEvent(new Event("finance_updated"));

    // Sync back to system_admissions_list in localStorage
    try {
      const admissionsStored: any[] = JSON.parse(localStorage.getItem("system_admissions_list") || "[]");
      const aIdx = admissionsStored.findIndex((a) => a.admissionNo === updatedPayment.admissionNo || a.studentId === updatedPayment.studentId);
      if (aIdx !== -1) {
        admissionsStored[aIdx] = {
          ...admissionsStored[aIdx],
          totalFee: updatedPayment.totalFee,
          paidAmount: updatedPayment.paidAmount,
          pendingAmount: updatedPayment.pendingAmount,
          feeStatus: updatedPayment.paymentStatus,
          installments: updatedPayment.installments,
          paymentHistory: (updatedPayment.receipts || []).map((r) => ({
            id: r.id,
            receiptNo: r.receiptNo,
            date: r.receiptDate,
            amount: r.amount,
            paymentMode: r.paymentMode,
            collectedBy: r.collectedBy,
            remarks: r.referenceNo || "Fee collection entry",
          })),
        };
        localStorage.setItem("system_admissions_list", JSON.stringify(admissionsStored));
        window.dispatchEvent(new Event("admissions_updated"));
      }
    } catch (e) {
      console.error("Error syncing payment back to admissions list:", e);
    }

    // Sync back to system_students_list in localStorage
    try {
      const studentsStored: any[] = JSON.parse(localStorage.getItem("system_students_list") || "[]");
      const sIdx = studentsStored.findIndex((s) => s.studentId === updatedPayment.studentId || s.admissionNo === updatedPayment.admissionNo);
      if (sIdx !== -1) {
        studentsStored[sIdx] = {
          ...studentsStored[sIdx],
          totalFee: updatedPayment.totalFee,
          paidAmount: updatedPayment.paidAmount,
          pendingAmount: updatedPayment.pendingAmount,
          feeStatus: updatedPayment.paymentStatus,
          installments: updatedPayment.installments,
          activityLogs: (updatedPayment.activityLogs || []).map((log) => ({
            id: log.id,
            user: log.user,
            action: log.action,
            date: log.date,
            time: log.time,
            ipAddress: log.ipAddress,
          })),
        };
        localStorage.setItem("system_students_list", JSON.stringify(studentsStored));
        window.dispatchEvent(new Event("students_updated"));
      }
    } catch (e) {
      console.error("Error syncing payment back to students list:", e);
    }

    // Async Backend Sync
    fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/finance/payments`, {
      method: "POST",
      headers: getAuthHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify(updatedPayment),
    }).catch((err) => console.warn("Backend finance payment sync unreachable:", err));
  } catch (err) {
    console.error("Error syncing payment to finance:", err);
  }
}
