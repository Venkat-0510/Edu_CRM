import { toast } from "sonner";
import { updateUrlPathForView } from "@/lib/route-utils";
import { getAuthToken } from "@/lib/api-client";
import { trackSystemActivity } from "@/lib/activity-tracker";
import { useCRMStore } from "@/store/use-crm-store";
export { WhatsAppIcon } from "@/components/ui/whatsapp-icon";

export interface WhatsAppChatOptions {
  phone?: string;
  name?: string;
  course?: string;
  branch?: string;
  message?: string;
}

export interface CrmWhatsAppOptions {
  lead?: any;
  phone?: string;
  name?: string;
  course?: string;
  branch?: string;
  notes?: string;
  onViewChange?: (view: string) => void;
}

/**
 * Normalizes a phone number into the WhatsApp international format (digits only).
 * Handles Indian numbers (10 digits -> prepends 91), strips leading 0, etc.
 */
export function formatWhatsAppNumber(phone?: string): string {
  if (!phone || phone === "-" || typeof phone !== "string") return "";

  // Strip all non-digit characters
  let clean = phone.replace(/\D/g, "");

  // If 11 digits starting with '0' (e.g. 08217286727), remove leading 0
  if (clean.length === 11 && clean.startsWith("0")) {
    clean = clean.slice(1);
  }

  // If 10 digits (standard Indian mobile without country code), prepend '91'
  if (clean.length === 10) {
    clean = `91${clean}`;
  }

  return clean;
}

/**
 * Returns a direct WhatsApp Web / App chat URL.
 */
export function getWhatsAppUrl(phone?: string, message?: string): string {
  const clean = formatWhatsAppNumber(phone);
  if (!clean) return "";

  let url = `https://api.whatsapp.com/send?phone=${clean}`;
  if (message && message.trim()) {
    url += `&text=${encodeURIComponent(message.trim())}`;
  }
  return url;
}

/**
 * Opens WhatsApp chat directly in a new window/tab for external WhatsApp Web.
 */
export function openWhatsAppChat(options: WhatsAppChatOptions): boolean {
  const { phone, name, message } = options;
  const cleanNumber = formatWhatsAppNumber(phone);

  if (!cleanNumber || cleanNumber.length < 10) {
    toast.error(`Valid phone number not found for ${name ? name : "this lead"}.`);
    return false;
  }

  // Pre-fill message if provided
  const finalMessage = message !== undefined ? message : "";
  const url = getWhatsAppUrl(phone, finalMessage);

  try {
    if (typeof window !== "undefined") {
      sessionStorage.setItem("crm_active_whatsapp_phone", cleanNumber);
    }
  } catch (e) {}

  toast.success(`Opening WhatsApp chat with ${name || phone}...`);
  window.open(url, "_blank", "noopener,noreferrer");
  return true;
}

/**
 * Redirects internally to the CRM WhatsApp module and selects the specific contact's chat.
 */
export function openCrmWhatsApp(options: CrmWhatsAppOptions): boolean {
  const rawNumber =
    options.phone ||
    options.lead?.mobile ||
    options.lead?.phone ||
    options.lead?.whatsapp ||
    "";

  const cleanNumber = formatWhatsAppNumber(rawNumber);

  if (!cleanNumber || cleanNumber.length < 10) {
    toast.error(
      `Valid phone number not found for ${
        options.name || options.lead?.studentName || options.lead?.name || "this lead"
      }.`
    );
    return false;
  }

  const name =
    options.name ||
    options.lead?.studentName ||
    options.lead?.name ||
    "Student Lead";

  const course =
    options.course ||
    options.lead?.interestedCourse ||
    options.lead?.course ||
    "General Inquiry";

  const branch =
    options.branch ||
    options.lead?.branch ||
    "Main Branch";

  const leadId =
    options.lead?.id ||
    options.lead?.leadId ||
    `lead-${cleanNumber.slice(-10)}`;

  const leadData = {
    ...(options.lead || {}),
    id: leadId,
    leadId: options.lead?.leadId || leadId,
    studentName: name,
    name: name,
    mobile: rawNumber,
    phone: rawNumber,
    interestedCourse: course,
    course: course,
    branch: branch,
    assignedTo: options.lead?.assignedTo || "Counselor",
    status: options.lead?.status || "Lead",
    leadSource: options.lead?.leadSource || "Direct",
    notes: options.notes || options.lead?.notes || "",
  };

  try {
    if (typeof window !== "undefined") {
      sessionStorage.setItem("crm_active_whatsapp_phone", cleanNumber);
      sessionStorage.setItem("crm_active_whatsapp_lead", JSON.stringify(leadData));
      localStorage.setItem("system_current_view", "whatsapp");
    }
  } catch (e) {}

  toast.success(`Opening CRM WhatsApp chat for ${name}...`);

  if (typeof window !== "undefined") {
    try {
      updateUrlPathForView("whatsapp");
      window.dispatchEvent(new PopStateEvent("popstate"));
      window.dispatchEvent(
        new CustomEvent("crm_view_change", { detail: "whatsapp" })
      );
      window.dispatchEvent(
        new CustomEvent("crm_open_whatsapp_contact", {
          detail: { phone: cleanNumber, lead: leadData },
        })
      );
    } catch (e) {}
  }

  if (options.onViewChange) {
    options.onViewChange("whatsapp");
  }

  return true;
}

export interface MeetingTemplateInviteOptions {
  phone: string;
  studentName: string;
  course?: string;
  date: string;
  time: string;
  counselorName?: string;
  meetingLink: string;
  branchName?: string;
  branchId?: string;
  senderName?: string;
  notifyOnSuccess?: boolean;
}

/**
 * Automatically dispatches the official WhatsApp counseling/meeting invitation template
 * (counseling_meeting_invite) to the recipient in the background upon scheduling confirmation.
 */
export async function sendWhatsAppMeetingTemplateInvite(
  options: MeetingTemplateInviteOptions
): Promise<{ success: boolean; messageId?: string; message?: string }> {
  const {
    phone,
    studentName,
    course = "BBA",
    date,
    time,
    counselorName = "Counselor",
    meetingLink,
    branchName = "V-TECH SOLUTIONS",
    branchId,
    senderName,
    notifyOnSuccess = true,
  } = options;

  const cleanNumber = formatWhatsAppNumber(phone);
  if (!cleanNumber || cleanNumber.length < 10) {
    toast.error(`Cannot send WhatsApp template: invalid phone number for ${studentName || "student"}.`);
    return { success: false, message: "Invalid phone number" };
  }

  const crmStore = typeof window !== "undefined" ? useCRMStore?.getState?.() : null;
  const storedUser = crmStore?.user;
  const storedBranchId = crmStore?.selectedBranchId;

  const effectiveBranchId =
    (branchId && branchId !== "b-main" && branchId !== "branch-all" && branchId !== "all" ? branchId : "") ||
    (storedBranchId && storedBranchId !== "branch-all" && storedBranchId !== "all" && storedBranchId !== "b-main" ? storedBranchId : "") ||
    storedUser?.branchId ||
    "7f258702-b58d-4e7c-b08f-710c359250aa";

  const token = getAuthToken();
  const payload = {
    to: cleanNumber,
    templateName: "counseling_meeting_invite",
    templateId: "counseling_meeting_invite",
    parameters: {
      "1": studentName || "Student",
      "2": course,
      "3": date,
      "4": time,
      "5": counselorName,
      "6": meetingLink,
      "7": branchName,
    },
    senderName: senderName || counselorName,
    allowSimulated: true,
  };

  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1"}/whatsapp/send-template?branchId=${effectiveBranchId}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        "x-branch-id": effectiveBranchId,
      },
      body: JSON.stringify(payload),
    });

    const json = await res.json().catch(() => ({}));

    if (res.ok && json.success !== false && json.deliveryStatus !== "FAILED") {
      trackSystemActivity({
        action: "DISPATCH",
        entity: "WhatsApp",
        description: `Automated WhatsApp invite template 'counseling_meeting_invite' dispatched to ${studentName}`,
        details: `Recipient: +${cleanNumber} • Course: ${course} • Meet Link: ${meetingLink}`,
        branchName,
      });
      if (notifyOnSuccess) {
        toast.success(`WhatsApp meeting invite template sent to ${studentName}!`, {
          description: `Template: counseling_meeting_invite • Link: ${meetingLink}`,
          duration: 4500,
        });
      }
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("whatsapp_message_sent", {
            detail: { phone: cleanNumber, template: "counseling_meeting_invite" },
          })
        );
      }
      return { success: true, messageId: json.messageId };
    } else {
      console.warn("sendWhatsAppMeetingTemplateInvite error response:", json);
      const failReason = json.errorMessage || json.message || "Meta Cloud API delivery issue";
      if (notifyOnSuccess) {
        toast.error(`WhatsApp invite not delivered: ${failReason}`, {
          description: "Click below to send via WhatsApp Web directly.",
          action: {
            label: "Open Web",
            onClick: () => {
              const fallbackText = `Dear *${studentName || "Student"}*,\n\nHere is your Google Meet video counseling link for *${course}*:\n\n📅 Date: ${date}\n⏰ Time: ${time}\n👤 Counselor: ${counselorName}\n\n📹 Join Google Meet:\n${meetingLink}\n\nPlease click to join at the scheduled time!\n\nWarm regards,\n*${branchName}*`;
              openWhatsAppChat({
                phone: cleanNumber,
                name: studentName,
                message: fallbackText,
              });
            },
          },
          duration: 8000,
        });
      }
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("whatsapp_message_sent", {
            detail: { phone: cleanNumber, template: "counseling_meeting_invite", failed: true },
          })
        );
      }
      return { success: false, message: failReason };
    }
  } catch (err: any) {
    console.warn("sendWhatsAppMeetingTemplateInvite network exception:", err);
    if (notifyOnSuccess) {
      toast.error(`WhatsApp invite network error: ${err.message || "Could not reach CRM API"}`);
    }
    return { success: false, message: err.message || "Network error" };
  }
}
