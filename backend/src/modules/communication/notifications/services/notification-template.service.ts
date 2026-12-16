import { Injectable } from '@nestjs/common';
import { NotificationPriority, NotificationType } from '@prisma/client';

export type CRMRoleTarget =
  | 'SUPER_ADMIN'
  | 'BRANCH_ADMIN'
  | 'TELECALLER'
  | 'COUNSELOR'
  | 'ADMISSION_EXECUTIVE'
  | 'ACCOUNTANT'
  | 'DOCUMENT_VERIFICATION';

export interface ChannelMatrixRules {
  inApp: boolean;
  whatsapp: 'REQUIRED' | 'OPTIONAL' | 'NO';
  sms: 'REQUIRED' | 'OPTIONAL' | 'NO';
  email: 'REQUIRED' | 'OPTIONAL' | 'NO' | 'RECEIPT';
}

export interface RoleNotificationRule {
  id: string;
  code: string;
  targetRole: CRMRoleTarget;
  title: string;
  defaultTemplate: string;
  category: string;
  priority: NotificationPriority;
  notificationType: NotificationType;
  relatedEntity: string;
  channels: ChannelMatrixRules;
  variables: string[];
}

/**
 * Section 2: Standard Channel Matrix Table
 * Notification / In-app / WhatsApp / SMS / Email
 */
export const STANDARD_CHANNEL_MATRIX: Record<
  string,
  { name: string; inApp: boolean; whatsapp: string; sms: string; email: string }
> = {
  NEW_LEAD_ASSIGNED: {
    name: 'New lead assigned',
    inApp: true,
    whatsapp: 'OPTIONAL',
    sms: 'NO',
    email: 'OPTIONAL',
  },
  FOLLOWUP_REMINDER: {
    name: 'Follow-up reminder',
    inApp: true,
    whatsapp: 'OPTIONAL',
    sms: 'OPTIONAL',
    email: 'OPTIONAL',
  },
  MEETING_REMINDER: {
    name: 'Meeting reminder',
    inApp: true,
    whatsapp: 'REQUIRED',
    sms: 'REQUIRED',
    email: 'REQUIRED',
  },
  ADMISSION_CONFIRMATION: {
    name: 'Admission confirmation',
    inApp: true,
    whatsapp: 'REQUIRED',
    sms: 'REQUIRED',
    email: 'REQUIRED',
  },
  PAYMENT_RECEIVED: {
    name: 'Payment received',
    inApp: true,
    whatsapp: 'OPTIONAL',
    sms: 'OPTIONAL',
    email: 'RECEIPT',
  },
  FEE_DUE_REMINDER: {
    name: 'Fee due reminder',
    inApp: true,
    whatsapp: 'REQUIRED',
    sms: 'REQUIRED',
    email: 'REQUIRED',
  },
  DOCUMENT_PENDING: {
    name: 'Document pending',
    inApp: true,
    whatsapp: 'REQUIRED',
    sms: 'OPTIONAL',
    email: 'REQUIRED',
  },
  PASSWORD_RESET: {
    name: 'Password reset',
    inApp: true,
    whatsapp: 'NO',
    sms: 'OPTIONAL',
    email: 'REQUIRED',
  },
  USER_INVITATION: {
    name: 'User invitation',
    inApp: true,
    whatsapp: 'OPTIONAL',
    sms: 'NO',
    email: 'REQUIRED',
  },
  REPORTS_SUMMARY: {
    name: 'Daily/weekly reports',
    inApp: true,
    whatsapp: 'NO',
    sms: 'NO',
    email: 'REQUIRED',
  },
};

/**
 * Mask sensitive financial / security information from previews (Rule 6 & Security Guide)
 */
export function maskSensitiveData(content: string): string {
  if (!content) return content;
  // Mask payment card numbers (e.g. 1234-5678-9012-3456 -> ****-****-****-3456)
  let masked = content.replace(/\b(?:\d{4}[ -]?){3}(\d{4})\b/g, '****-****-****-$1');
  // Mask 16 digit continuous card numbers
  masked = masked.replace(/\b\d{12}(\d{4})\b/g, '************$1');
  // Mask bank account numbers
  masked = masked.replace(/(account\s*(?:no|number|#)?\s*[:=]?\s*)\d{4,18}(\d{4})/gi, '$1****$2');
  // Mask passwords and secret tokens
  masked = masked.replace(/(password\s*[:=]?\s*)\S+/gi, '$1[PROTECTED]');
  // Mask OTPs
  masked = masked.replace(/(otp\s*[:=]?\s*)\d{4,8}/gi, '$1******');
  return masked;
}

@Injectable()
export class NotificationTemplateService {
  /**
   * Complete definitions for all 7 CRM Roles matching Section 1 & Section 2
   */
  private readonly roleRules: RoleNotificationRule[] = [
    // ---------------------------------------------------------
    // 1. Super Admin (Platform-level administration)
    // ---------------------------------------------------------
    {
      id: 'rule_sa_alert',
      code: 'SUPER_ADMIN_SYSTEM_ALERT',
      targetRole: 'SUPER_ADMIN',
      title: 'Platform System Alert',
      defaultTemplate: 'System alert: {{alert_title}} has been detected on {{branch_name}}.',
      category: 'System',
      priority: NotificationPriority.HIGH,
      notificationType: NotificationType.ALERT,
      relatedEntity: 'system',
      channels: { inApp: true, whatsapp: 'OPTIONAL', sms: 'OPTIONAL', email: 'REQUIRED' },
      variables: ['alert_title', 'branch_name', 'time'],
    },
    {
      id: 'rule_sa_delivery_fail',
      code: 'SUPER_ADMIN_DELIVERY_FAILURE',
      targetRole: 'SUPER_ADMIN',
      title: 'Notification Delivery Failure',
      defaultTemplate: 'Delivery failure on channel {{channel_name}} to recipient {{recipient_name}}. Error: {{error_reason}}.',
      category: 'System',
      priority: NotificationPriority.HIGH,
      notificationType: NotificationType.ERROR,
      relatedEntity: 'communication',
      channels: { inApp: true, whatsapp: 'NO', sms: 'NO', email: 'REQUIRED' },
      variables: ['channel_name', 'recipient_name', 'error_reason'],
    },
    {
      id: 'rule_sa_branch_event',
      code: 'SUPER_ADMIN_BRANCH_EVENT',
      targetRole: 'SUPER_ADMIN',
      title: 'Branch Administration Event',
      defaultTemplate: 'Branch {{branch_name}} administration state updated by {{user_name}}.',
      category: 'Branch',
      priority: NotificationPriority.MEDIUM,
      notificationType: NotificationType.INFO,
      relatedEntity: 'branches',
      channels: { inApp: true, whatsapp: 'NO', sms: 'NO', email: 'OPTIONAL' },
      variables: ['branch_name', 'user_name'],
    },
    {
      id: 'rule_sa_security_alert',
      code: 'SUPER_ADMIN_SECURITY_ALERT',
      targetRole: 'SUPER_ADMIN',
      title: 'Security & Permission Alert',
      defaultTemplate: 'Privilege change or critical security event recorded for user {{user_name}}.',
      category: 'Security',
      priority: NotificationPriority.HIGH,
      notificationType: NotificationType.ALERT,
      relatedEntity: 'users',
      channels: { inApp: true, whatsapp: 'OPTIONAL', sms: 'OPTIONAL', email: 'REQUIRED' },
      variables: ['user_name', 'action'],
    },
    {
      id: 'rule_sa_platform_summary',
      code: 'SUPER_ADMIN_PLATFORM_SUMMARY',
      targetRole: 'SUPER_ADMIN',
      title: 'Platform Operational Summary',
      defaultTemplate: 'Operational summary ready: {{total_leads}} leads, {{total_admissions}} admissions across all branches.',
      category: 'Reports',
      priority: NotificationPriority.LOW,
      notificationType: NotificationType.INFO,
      relatedEntity: 'reports',
      channels: { inApp: true, whatsapp: 'NO', sms: 'NO', email: 'REQUIRED' },
      variables: ['total_leads', 'total_admissions'],
    },

    // ---------------------------------------------------------
    // 2. Branch Admin (Branch operations & supervision)
    // ---------------------------------------------------------
    {
      id: 'rule_ba_missed_followup',
      code: 'BRANCH_ADMIN_MISSED_FOLLOWUP',
      targetRole: 'BRANCH_ADMIN',
      title: 'Escalated: Missed Follow-up',
      defaultTemplate: 'Follow-up for Lead #{{lead_number}} ({{student_name}}) is overdue by {{delay_time}} (Staff: {{telecaller_name}}).',
      category: 'Followup',
      priority: NotificationPriority.HIGH,
      notificationType: NotificationType.WARNING,
      relatedEntity: 'followups',
      channels: { inApp: true, whatsapp: 'OPTIONAL', sms: 'OPTIONAL', email: 'OPTIONAL' },
      variables: ['lead_number', 'student_name', 'delay_time', 'telecaller_name'],
    },
    {
      id: 'rule_ba_user_deactivated',
      code: 'BRANCH_ADMIN_USER_DEACTIVATED',
      targetRole: 'BRANCH_ADMIN',
      title: 'User Deactivation Notice',
      defaultTemplate: 'Staff member {{user_name}} ({{designation}}) was deactivated. Active tasks require reassignment.',
      category: 'Users',
      priority: NotificationPriority.MEDIUM,
      notificationType: NotificationType.WARNING,
      relatedEntity: 'users',
      channels: { inApp: true, whatsapp: 'NO', sms: 'NO', email: 'REQUIRED' },
      variables: ['user_name', 'designation'],
    },
    {
      id: 'rule_ba_permission_change',
      code: 'BRANCH_ADMIN_PERMISSION_CHANGE',
      targetRole: 'BRANCH_ADMIN',
      title: 'Branch Permission Changed',
      defaultTemplate: 'Role or permission settings updated for staff member {{user_name}}.',
      category: 'Permissions',
      priority: NotificationPriority.MEDIUM,
      notificationType: NotificationType.INFO,
      relatedEntity: 'users',
      channels: { inApp: true, whatsapp: 'NO', sms: 'NO', email: 'OPTIONAL' },
      variables: ['user_name'],
    },
    {
      id: 'rule_ba_daily_summary',
      code: 'BRANCH_ADMIN_DAILY_SUMMARY',
      targetRole: 'BRANCH_ADMIN',
      title: 'Daily Branch Operational Summary',
      defaultTemplate: "Today's Branch Summary: {{leads_count}} new leads, {{admissions_count}} admissions, ₹{{fees_collected}} collected.",
      category: 'Reports',
      priority: NotificationPriority.LOW,
      notificationType: NotificationType.INFO,
      relatedEntity: 'reports',
      channels: { inApp: true, whatsapp: 'NO', sms: 'NO', email: 'REQUIRED' },
      variables: ['leads_count', 'admissions_count', 'fees_collected'],
    },
    {
      id: 'rule_ba_operational_alert',
      code: 'BRANCH_ADMIN_OPERATIONAL_ALERT',
      targetRole: 'BRANCH_ADMIN',
      title: 'Branch Operational Alert',
      defaultTemplate: 'Notice: {{pending_docs_count}} pending documents and {{pending_followups}} overdue follow-ups require branch review.',
      category: 'Branch',
      priority: NotificationPriority.MEDIUM,
      notificationType: NotificationType.ALERT,
      relatedEntity: 'branches',
      channels: { inApp: true, whatsapp: 'OPTIONAL', sms: 'NO', email: 'OPTIONAL' },
      variables: ['pending_docs_count', 'pending_followups'],
    },
    {
      id: 'rule_ba_performance_report',
      code: 'BRANCH_ADMIN_PERFORMANCE_REPORT',
      targetRole: 'BRANCH_ADMIN',
      title: 'Branch Performance Report',
      defaultTemplate: 'Branch performance metrics for {{period}} have been compiled and are available.',
      category: 'Reports',
      priority: NotificationPriority.LOW,
      notificationType: NotificationType.INFO,
      relatedEntity: 'reports',
      channels: { inApp: true, whatsapp: 'NO', sms: 'NO', email: 'REQUIRED' },
      variables: ['period'],
    },

    // ---------------------------------------------------------
    // 3. Telecaller (Lead contact & follow-up)
    // ---------------------------------------------------------
    {
      id: 'rule_tc_lead_assigned',
      code: 'TELECALLER_LEAD_ASSIGNED',
      targetRole: 'TELECALLER',
      title: 'New Lead Assigned',
      defaultTemplate: 'New lead #{{lead_number}} ({{student_name}}) for {{course_name}} has been assigned to you.',
      category: 'Leads',
      priority: NotificationPriority.HIGH,
      notificationType: NotificationType.INFO,
      relatedEntity: 'leads',
      channels: { inApp: true, whatsapp: 'OPTIONAL', sms: 'NO', email: 'OPTIONAL' },
      variables: ['lead_number', 'student_name', 'course_name'],
    },
    {
      id: 'rule_tc_lead_reassigned',
      code: 'TELECALLER_LEAD_REASSIGNED',
      targetRole: 'TELECALLER',
      title: 'Lead Reassigned',
      defaultTemplate: 'Lead #{{lead_number}} ({{student_name}}) has been transferred to you.',
      category: 'Leads',
      priority: NotificationPriority.MEDIUM,
      notificationType: NotificationType.INFO,
      relatedEntity: 'leads',
      channels: { inApp: true, whatsapp: 'OPTIONAL', sms: 'NO', email: 'OPTIONAL' },
      variables: ['lead_number', 'student_name'],
    },
    {
      id: 'rule_tc_followup_due',
      code: 'TELECALLER_FOLLOWUP_DUE',
      targetRole: 'TELECALLER',
      title: 'Follow-up Due or Overdue',
      defaultTemplate: 'Scheduled follow-up with {{student_name}} for {{course_name}} is due at {{due_time}}.',
      category: 'Followup',
      priority: NotificationPriority.MEDIUM,
      notificationType: NotificationType.REMINDER,
      relatedEntity: 'followups',
      channels: { inApp: true, whatsapp: 'OPTIONAL', sms: 'OPTIONAL', email: 'OPTIONAL' },
      variables: ['student_name', 'course_name', 'due_time'],
    },
    {
      id: 'rule_tc_followup_updated',
      code: 'TELECALLER_FOLLOWUP_UPDATED',
      targetRole: 'TELECALLER',
      title: 'Follow-up Rescheduled or Updated',
      defaultTemplate: 'Follow-up for {{student_name}} has been rescheduled to {{new_time}}.',
      category: 'Followup',
      priority: NotificationPriority.MEDIUM,
      notificationType: NotificationType.INFO,
      relatedEntity: 'followups',
      channels: { inApp: true, whatsapp: 'OPTIONAL', sms: 'NO', email: 'OPTIONAL' },
      variables: ['student_name', 'new_time'],
    },
    {
      id: 'rule_tc_duplicate_lead',
      code: 'TELECALLER_DUPLICATE_LEAD',
      targetRole: 'TELECALLER',
      title: 'Potential Duplicate Lead Detected',
      defaultTemplate: 'A duplicate lead was detected for contact ending in {{mobile_last4}} (Existing: #{{lead_number}}).',
      category: 'Leads',
      priority: NotificationPriority.MEDIUM,
      notificationType: NotificationType.WARNING,
      relatedEntity: 'leads',
      channels: { inApp: true, whatsapp: 'NO', sms: 'NO', email: 'NO' },
      variables: ['mobile_last4', 'lead_number'],
    },
    {
      id: 'rule_tc_pending_reminder',
      code: 'TELECALLER_PENDING_REMINDER',
      targetRole: 'TELECALLER',
      title: 'Reminder: Complete Pending Follow-up',
      defaultTemplate: 'Reminder to log call outcome for pending follow-up with {{student_name}}.',
      category: 'Followup',
      priority: NotificationPriority.MEDIUM,
      notificationType: NotificationType.REMINDER,
      relatedEntity: 'followups',
      channels: { inApp: true, whatsapp: 'OPTIONAL', sms: 'OPTIONAL', email: 'OPTIONAL' },
      variables: ['student_name'],
    },

    // ---------------------------------------------------------
    // 4. Counselor (Counseling & admission progression)
    // ---------------------------------------------------------
    {
      id: 'rule_cn_lead_referred',
      code: 'COUNSELOR_LEAD_REFERRED',
      targetRole: 'COUNSELOR',
      title: 'Qualified Lead Referred',
      defaultTemplate: 'Telecaller {{telecaller_name}} referred qualified student {{student_name}} for {{course_name}}.',
      category: 'Counseling',
      priority: NotificationPriority.HIGH,
      notificationType: NotificationType.INFO,
      relatedEntity: 'counseling',
      channels: { inApp: true, whatsapp: 'OPTIONAL', sms: 'NO', email: 'OPTIONAL' },
      variables: ['telecaller_name', 'student_name', 'course_name'],
    },
    {
      id: 'rule_cn_session_assigned',
      code: 'COUNSELOR_SESSION_ASSIGNED',
      targetRole: 'COUNSELOR',
      title: 'Counseling Session Scheduled',
      defaultTemplate: 'Counseling session for {{student_name}} is assigned for {{session_time}} (Mode: {{mode}}).',
      category: 'Counseling',
      priority: NotificationPriority.HIGH,
      notificationType: NotificationType.INFO,
      relatedEntity: 'counseling',
      channels: { inApp: true, whatsapp: 'OPTIONAL', sms: 'NO', email: 'OPTIONAL' },
      variables: ['student_name', 'session_time', 'mode'],
    },
    {
      id: 'rule_cn_meeting_reminder',
      code: 'COUNSELOR_MEETING_REMINDER',
      targetRole: 'COUNSELOR',
      title: 'Upcoming Meeting Reminder',
      defaultTemplate: 'Counseling meeting scheduled with {{student_name}} at {{meeting_time}} (Mode: {{meeting_mode}}).',
      category: 'Meetings',
      priority: NotificationPriority.HIGH,
      notificationType: NotificationType.REMINDER,
      relatedEntity: 'counseling',
      channels: { inApp: true, whatsapp: 'REQUIRED', sms: 'REQUIRED', email: 'REQUIRED' },
      variables: ['student_name', 'meeting_time', 'meeting_mode'],
    },
    {
      id: 'rule_cn_task_created',
      code: 'COUNSELOR_TASK_CREATED',
      targetRole: 'COUNSELOR',
      title: 'Counseling Completed: Admission Task Created',
      defaultTemplate: 'Counseling completed for {{student_name}}. Admission process task initiated.',
      category: 'Counseling',
      priority: NotificationPriority.MEDIUM,
      notificationType: NotificationType.SUCCESS,
      relatedEntity: 'admissions',
      channels: { inApp: true, whatsapp: 'OPTIONAL', sms: 'NO', email: 'OPTIONAL' },
      variables: ['student_name'],
    },
    {
      id: 'rule_cn_scholarship_action',
      code: 'COUNSELOR_SCHOLARSHIP_ACTION',
      targetRole: 'COUNSELOR',
      title: 'Scholarship Decision Required',
      defaultTemplate: 'Scholarship recommendation for {{student_name}} requires action or approval.',
      category: 'Counseling',
      priority: NotificationPriority.MEDIUM,
      notificationType: NotificationType.WARNING,
      relatedEntity: 'counseling',
      channels: { inApp: true, whatsapp: 'NO', sms: 'NO', email: 'OPTIONAL' },
      variables: ['student_name'],
    },
    {
      id: 'rule_cn_missing_docs',
      code: 'COUNSELOR_MISSING_DOCS',
      targetRole: 'COUNSELOR',
      title: 'Missing Student Documents',
      defaultTemplate: 'Student {{student_name}} has missing documents: {{missing_docs}}.',
      category: 'Documents',
      priority: NotificationPriority.MEDIUM,
      notificationType: NotificationType.WARNING,
      relatedEntity: 'students',
      channels: { inApp: true, whatsapp: 'REQUIRED', sms: 'OPTIONAL', email: 'REQUIRED' },
      variables: ['student_name', 'missing_docs'],
    },
    {
      id: 'rule_cn_meeting_updated',
      code: 'COUNSELOR_MEETING_UPDATED',
      targetRole: 'COUNSELOR',
      title: 'Meeting or Follow-up Updated',
      defaultTemplate: 'Meeting with {{student_name}} has been updated or rescheduled.',
      category: 'Meetings',
      priority: NotificationPriority.MEDIUM,
      notificationType: NotificationType.INFO,
      relatedEntity: 'counseling',
      channels: { inApp: true, whatsapp: 'OPTIONAL', sms: 'OPTIONAL', email: 'OPTIONAL' },
      variables: ['student_name'],
    },

    // ---------------------------------------------------------
    // 5. Admission Executive (Admission processing)
    // ---------------------------------------------------------
    {
      id: 'rule_ae_task_received',
      code: 'ADMISSION_TASK_RECEIVED',
      targetRole: 'ADMISSION_EXECUTIVE',
      title: 'New Admission Task',
      defaultTemplate: 'Counseling completed for {{student_name}}. Admission process task created for {{course_name}}.',
      category: 'Admissions',
      priority: NotificationPriority.HIGH,
      notificationType: NotificationType.INFO,
      relatedEntity: 'admissions',
      channels: { inApp: true, whatsapp: 'OPTIONAL', sms: 'NO', email: 'OPTIONAL' },
      variables: ['student_name', 'course_name'],
    },
    {
      id: 'rule_ae_admission_created',
      code: 'ADMISSION_CREATED',
      targetRole: 'ADMISSION_EXECUTIVE',
      title: 'Admission Created',
      defaultTemplate: 'Admission #{{admission_number}} created for {{student_name}} (Course: {{course_name}}).',
      category: 'Admissions',
      priority: NotificationPriority.HIGH,
      notificationType: NotificationType.SUCCESS,
      relatedEntity: 'admissions',
      channels: { inApp: true, whatsapp: 'REQUIRED', sms: 'REQUIRED', email: 'REQUIRED' },
      variables: ['admission_number', 'student_name', 'course_name'],
    },
    {
      id: 'rule_ae_docs_pending',
      code: 'ADMISSION_DOCS_PENDING',
      targetRole: 'ADMISSION_EXECUTIVE',
      title: 'Admission Documents Pending Verification',
      defaultTemplate: 'Required documents pending verification for Admission #{{admission_number}} ({{student_name}}).',
      category: 'Documents',
      priority: NotificationPriority.MEDIUM,
      notificationType: NotificationType.WARNING,
      relatedEntity: 'admissions',
      channels: { inApp: true, whatsapp: 'REQUIRED', sms: 'OPTIONAL', email: 'REQUIRED' },
      variables: ['admission_number', 'student_name'],
    },
    {
      id: 'rule_ae_decision',
      code: 'ADMISSION_DECISION_UPDATED',
      targetRole: 'ADMISSION_EXECUTIVE',
      title: 'Admission Approved or Rejected',
      defaultTemplate: 'Admission #{{admission_number}} for {{student_name}} has been {{decision}}.',
      category: 'Admissions',
      priority: NotificationPriority.HIGH,
      notificationType: NotificationType.INFO,
      relatedEntity: 'admissions',
      channels: { inApp: true, whatsapp: 'REQUIRED', sms: 'REQUIRED', email: 'REQUIRED' },
      variables: ['admission_number', 'student_name', 'decision'],
    },
    {
      id: 'rule_ae_checklist_updated',
      code: 'ADMISSION_CHECKLIST_UPDATED',
      targetRole: 'ADMISSION_EXECUTIVE',
      title: 'Student Document Checklist Updated',
      defaultTemplate: 'Document checklist for {{student_name}} updated: {{updated_item}}.',
      category: 'Documents',
      priority: NotificationPriority.LOW,
      notificationType: NotificationType.INFO,
      relatedEntity: 'admissions',
      channels: { inApp: true, whatsapp: 'OPTIONAL', sms: 'NO', email: 'OPTIONAL' },
      variables: ['student_name', 'updated_item'],
    },
    {
      id: 'rule_ae_progress_attention',
      code: 'ADMISSION_PROGRESS_ALERT',
      targetRole: 'ADMISSION_EXECUTIVE',
      title: 'Admission Progress Requires Attention',
      defaultTemplate: 'Admission #{{admission_number}} ({{student_name}}) is stalled or requires review.',
      category: 'Admissions',
      priority: NotificationPriority.MEDIUM,
      notificationType: NotificationType.WARNING,
      relatedEntity: 'admissions',
      channels: { inApp: true, whatsapp: 'OPTIONAL', sms: 'NO', email: 'OPTIONAL' },
      variables: ['admission_number', 'student_name'],
    },

    // ---------------------------------------------------------
    // 6. Accountant (Fees, payments, and refunds)
    // ---------------------------------------------------------
    {
      id: 'rule_ac_fee_setup',
      code: 'ACCOUNTANT_FEE_SETUP_REQUIRED',
      targetRole: 'ACCOUNTANT',
      title: 'New Admission: Fee Setup Required',
      defaultTemplate: 'New Admission #{{admission_number}} ({{student_name}}) enrolled in {{course_name}}. Fee setup required.',
      category: 'Finance',
      priority: NotificationPriority.HIGH,
      notificationType: NotificationType.INFO,
      relatedEntity: 'finance',
      channels: { inApp: true, whatsapp: 'NO', sms: 'NO', email: 'OPTIONAL' },
      variables: ['admission_number', 'student_name', 'course_name'],
    },
    {
      id: 'rule_ac_payment_received',
      code: 'ACCOUNTANT_PAYMENT_RECEIVED',
      targetRole: 'ACCOUNTANT',
      title: 'Fee Payment Received',
      defaultTemplate: 'Payment of ₹{{amount}} received for {{student_name}} (Receipt #{{receipt_number}}).',
      category: 'Finance',
      priority: NotificationPriority.HIGH,
      notificationType: NotificationType.SUCCESS,
      relatedEntity: 'finance',
      channels: { inApp: true, whatsapp: 'OPTIONAL', sms: 'OPTIONAL', email: 'RECEIPT' },
      variables: ['amount', 'student_name', 'receipt_number'],
    },
    {
      id: 'rule_ac_receipt_generated',
      code: 'ACCOUNTANT_RECEIPT_GENERATED',
      targetRole: 'ACCOUNTANT',
      title: 'Official Receipt Generated',
      defaultTemplate: 'Official receipt #{{receipt_number}} issued for {{student_name}} (₹{{amount}}).',
      category: 'Finance',
      priority: NotificationPriority.MEDIUM,
      notificationType: NotificationType.SUCCESS,
      relatedEntity: 'finance',
      channels: { inApp: true, whatsapp: 'OPTIONAL', sms: 'OPTIONAL', email: 'RECEIPT' },
      variables: ['receipt_number', 'student_name', 'amount'],
    },
    {
      id: 'rule_ac_refund_approved',
      code: 'ACCOUNTANT_REFUND_APPROVED',
      targetRole: 'ACCOUNTANT',
      title: 'Refund Approved',
      defaultTemplate: 'Refund request of ₹{{amount}} approved for {{student_name}} (Ref: #{{refund_id}}).',
      category: 'Finance',
      priority: NotificationPriority.HIGH,
      notificationType: NotificationType.WARNING,
      relatedEntity: 'finance',
      channels: { inApp: true, whatsapp: 'OPTIONAL', sms: 'NO', email: 'REQUIRED' },
      variables: ['amount', 'student_name', 'refund_id'],
    },
    {
      id: 'rule_ac_fee_discrepancy',
      code: 'ACCOUNTANT_PAYMENT_DISCREPANCY',
      targetRole: 'ACCOUNTANT',
      title: 'Outstanding Fee or Payment Discrepancy',
      defaultTemplate: 'Outstanding fee or payment discrepancy detected for {{student_name}} (Amount: ₹{{amount}}).',
      category: 'Finance',
      priority: NotificationPriority.HIGH,
      notificationType: NotificationType.WARNING,
      relatedEntity: 'finance',
      channels: { inApp: true, whatsapp: 'OPTIONAL', sms: 'OPTIONAL', email: 'REQUIRED' },
      variables: ['student_name', 'amount'],
    },
    {
      id: 'rule_ac_daily_payment_summary',
      code: 'ACCOUNTANT_DAILY_SUMMARY',
      targetRole: 'ACCOUNTANT',
      title: 'Daily Payment & Revenue Summary',
      defaultTemplate: 'Daily collection: ₹{{total_amount}} across {{transactions_count}} transactions.',
      category: 'Finance',
      priority: NotificationPriority.LOW,
      notificationType: NotificationType.INFO,
      relatedEntity: 'finance',
      channels: { inApp: true, whatsapp: 'NO', sms: 'NO', email: 'REQUIRED' },
      variables: ['total_amount', 'transactions_count'],
    },
    {
      id: 'rule_ac_fee_due',
      code: 'ACCOUNTANT_FEE_DUE_REMINDER',
      targetRole: 'ACCOUNTANT',
      title: 'Installment Fee Due',
      defaultTemplate: 'Installment fee of ₹{{amount}} due on {{due_date}} for {{student_name}}.',
      category: 'Finance',
      priority: NotificationPriority.MEDIUM,
      notificationType: NotificationType.REMINDER,
      relatedEntity: 'finance',
      channels: { inApp: true, whatsapp: 'REQUIRED', sms: 'REQUIRED', email: 'REQUIRED' },
      variables: ['amount', 'due_date', 'student_name'],
    },

    // ---------------------------------------------------------
    // 7. Document Verification Team (Document review & verification)
    // ---------------------------------------------------------
    {
      id: 'rule_dv_uploaded',
      code: 'DOC_VERIFIER_UPLOADED',
      targetRole: 'DOCUMENT_VERIFICATION',
      title: 'New Document Uploaded',
      defaultTemplate: 'New document ({{document_type}}) uploaded for Student {{student_name}} awaiting review.',
      category: 'Documents',
      priority: NotificationPriority.MEDIUM,
      notificationType: NotificationType.INFO,
      relatedEntity: 'students',
      channels: { inApp: true, whatsapp: 'NO', sms: 'NO', email: 'OPTIONAL' },
      variables: ['document_type', 'student_name'],
    },
    {
      id: 'rule_dv_resubmitted',
      code: 'DOC_VERIFIER_RESUBMITTED',
      targetRole: 'DOCUMENT_VERIFICATION',
      title: 'Document Resubmitted for Review',
      defaultTemplate: 'Corrected document ({{document_type}}) resubmitted by {{student_name}}.',
      category: 'Documents',
      priority: NotificationPriority.HIGH,
      notificationType: NotificationType.WARNING,
      relatedEntity: 'students',
      channels: { inApp: true, whatsapp: 'NO', sms: 'NO', email: 'OPTIONAL' },
      variables: ['document_type', 'student_name'],
    },
    {
      id: 'rule_dv_task_pending',
      code: 'DOC_VERIFIER_TASK_PENDING',
      targetRole: 'DOCUMENT_VERIFICATION',
      title: 'Verification Task Pending',
      defaultTemplate: 'Verification task pending for {{student_name}} ({{count}} documents awaiting approval).',
      category: 'Documents',
      priority: NotificationPriority.MEDIUM,
      notificationType: NotificationType.INFO,
      relatedEntity: 'students',
      channels: { inApp: true, whatsapp: 'OPTIONAL', sms: 'NO', email: 'OPTIONAL' },
      variables: ['student_name', 'count'],
    },
    {
      id: 'rule_dv_decision',
      code: 'DOC_VERIFIER_DECISION',
      targetRole: 'DOCUMENT_VERIFICATION',
      title: 'Document Verification Completed or Rejected',
      defaultTemplate: 'Document ({{document_type}}) for {{student_name}} marked as {{verification_status}}.',
      category: 'Documents',
      priority: NotificationPriority.MEDIUM,
      notificationType: NotificationType.INFO,
      relatedEntity: 'students',
      channels: { inApp: true, whatsapp: 'OPTIONAL', sms: 'NO', email: 'REQUIRED' },
      variables: ['document_type', 'student_name', 'verification_status'],
    },
  ];

  getRules(): RoleNotificationRule[] {
    return this.roleRules;
  }

  // Alias for backward compatibility
  getTemplates(): RoleNotificationRule[] {
    return this.roleRules;
  }

  getChannelMatrix() {
    return STANDARD_CHANNEL_MATRIX;
  }

  getRulesForRole(role: string): RoleNotificationRule[] {
    const rLower = (role || '').toLowerCase();
    if (rLower.includes('super admin')) {
      return this.roleRules.filter((r) => r.targetRole === 'SUPER_ADMIN');
    }
    if (rLower.includes('branch admin') || rLower.includes('manager')) {
      return this.roleRules.filter((r) => r.targetRole === 'BRANCH_ADMIN');
    }
    if (rLower.includes('telecaller')) {
      return this.roleRules.filter((r) => r.targetRole === 'TELECALLER');
    }
    if (rLower.includes('counselor')) {
      return this.roleRules.filter((r) => r.targetRole === 'COUNSELOR');
    }
    if (rLower.includes('admission')) {
      return this.roleRules.filter((r) => r.targetRole === 'ADMISSION_EXECUTIVE');
    }
    if (rLower.includes('accountant') || rLower.includes('finance')) {
      return this.roleRules.filter((r) => r.targetRole === 'ACCOUNTANT');
    }
    if (rLower.includes('document') || rLower.includes('verifier')) {
      return this.roleRules.filter((r) => r.targetRole === 'DOCUMENT_VERIFICATION');
    }
    return this.roleRules;
  }

  getRuleByCode(code: string): RoleNotificationRule | undefined {
    return this.roleRules.find((r) => r.code === code || r.id === code);
  }

  render(templateText: string, variables: Record<string, any> = {}): string {
    if (!templateText) return '';
    let rendered = templateText;
    for (const [key, value] of Object.entries(variables)) {
      const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'g');
      rendered = rendered.replace(regex, String(value ?? ''));
    }
    // Apply confidential masking to preview
    return maskSensitiveData(rendered);
  }
}

