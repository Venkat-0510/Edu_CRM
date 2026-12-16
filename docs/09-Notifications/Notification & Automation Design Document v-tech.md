# **Notification & Automation Design Document (NADD)** 

# **Education CRM SaaS Platform** 

**Project Name:** Education CRM SaaS Platform 

**Version:** 1.0 

**Prepared By:** CrafZio 

**Status:** Draft 

**Date:** July 2026 

# **1. Purpose** 

This document defines all notification channels, automation workflows, scheduled jobs, event triggers, background processing, and reminder mechanisms used throughout the Education CRM SaaS Platform. 

# **2. Objectives** 

- Reduce manual work 

- Never miss follow-ups 

- Improve admission conversion 

- Keep users informed 

- Automate repetitive tasks 

- Maintain activity history 

- Increase operational efficiency 

# **3. Notification Channels** 

# **In-App Notifications** 

Examples 

- New Lead Assigned 

- Follow-up Reminder 

- Meeting Reminder 

- Admission Approved 

- Fee Payment Received 

- Document Verified 

- User Created 

 Permission Updated 

# **WhatsApp** 

# Examples 

- Welcome Message 

- Follow-up Reminder 

- Counseling Reminder 

- Meeting Reminder 

- Admission Confirmation 

- Fee Due Reminder 

- Receipt Confirmation 

- Document Pending Reminder 

# **SMS** 

# Examples 

- OTP 

- Admission Confirmation 

- Fee Reminder 

- Meeting Reminder 

- Follow-up Reminder 

# **Email** 

# Examples 

- Welcome Email 

- Admission Letter 

- Fee Receipt 

- Document Checklist 

- Password Reset 

- User Invitation 

**4. Notification Types** 

- Information 

- Success 

- Warning 

- Error 

- Reminder 

- Alert 

# **5. Notification Priority** 

# High 

- Login Security 

- Password Reset 

- Fee Payment 

- Admission Confirmation 

# Medium 

- Follow-up Reminder 

- Meeting Reminder 

- New Lead Assignment 

# Low 

- Daily Reports 

- Weekly Reports 

- General Announcements 

# **6. Notification Lifecycle** 

Trigger Event 

- │ 

▼ 

Create Notification 

│ 

▼ 

Store in Database 

│ 

▼ 

Deliver Through Selected Channels 

│ 

▼ 

Track Delivery Status 

│ 

▼ 

Read / Expired 

# **7. Lead Management Automations** 

# **New Lead Created** 

Trigger 

- New lead saved 

Automation 

- Generate Lead Number 

- Assign Organization 

- Assign Branch 

- Record Activity Log 

- Notify Assigned User 

# **Duplicate Lead Detection** 

# Trigger 

- Lead Creation 

# Automation 

- Check Mobile 

- Check Email 

- Alert User 

- Prevent Duplicate (configurable) 

# **Lead Assignment** 

Trigger 

- Lead assigned 

Automation 

- Notify assigned telecaller 

- Add timeline entry 

- Schedule first follow-up (optional) 

# **8. Telecalling Automations** 

# **Call Completed** 

# Automation 

- Save call history 

- Update timeline 

- Schedule next follow-up 

- Notify counselor if qualified 

# **Missed Follow-up** 

# Automation 

- Mark overdue 

- Notify assigned user 

- Escalate to admin after configurable delay 

# **9. Counselor Automations** 

# **Counseling Completed** 

# Automation 

- Save counseling notes 

- Update lead status 

- Create admission task if approved 

- Notify admission executive 

# **Scholarship Recommended** 

Automation 

- Notify admission team 

- Store recommendation 

# **10. Meeting Automations** 

# **Meeting Scheduled** 

# Automation 

- Create calendar event 

- Send WhatsApp reminder 

- Send Email reminder 

- Notify assigned counselor 

# **Meeting Completed** 

# Automation 

- Save notes 

- Update timeline 

- Generate next task 

# **11. Admission Automations** 

# **Admission Created** 

# Automation 

- Generate Admission Number 

- Generate Student ID 

- Create Student Record 

- Link Fee Structure 

- Create Document Checklist 

- Notify Accountant 

- Notify Student 

# **Admission Approved** 

# Automation 

- Send Admission Confirmation 

- Generate Admission Letter 

- Update Dashboard KPIs 

# **12. Student Automations** 

# **Student Profile Created** 

# Automation 

- Generate Roll Number (if applicable) 

- Generate Student Code 

- Create Communication History 

# **Student Status Updated** 

# Automation 

- Update reports 

- Record audit log 

# **13. Payment Automations** 

# **Payment Received** 

# Automation 

- Generate Receipt Number 

- Update Outstanding Balance 

- Update Dashboard 

- Notify Student 

- Notify Accountant 

# **Fee Due Reminder** 

# Schedule 

- 7 Days Before Due 

- 3 Days Before Due 

- Due Date 

- 7 Days After Due 

# Channels 

- WhatsApp 

- SMS 

- Email 

- In-App 

# **Refund Approved** 

# Automation 

- Update Payment Status 

- Notify Student 

- Notify Accountant 

# **14. Document Automations** 

# **Document Uploaded** 

# Automation 

- Notify Verification Team 

- Update Student Profile 

# **Document Verified** 

# Automation 

- Update Status 

- Notify Student 

- Update Admission Progress 

# **Missing Documents** 

Daily Scheduler 

# Automation 

- Find pending documents 

- Notify student 

- Notify counselor 

# **15. User Management Automations** 

# **User Created** 

Automation 

- Send welcome email 

- Generate temporary password 

- Log activity 

# **Password Reset** 

# Automation 

- Generate reset token 

- Send email 

- Expire token after configured time 

# **User Deactivated** 

# Automation 

- Logout active sessions 

- Reassign pending tasks (optional) 

- Notify admin 

# **16. Permission Automations** 

# **Permission Changed** 

# Automation 

- Record audit log 

- Refresh permission cache 

- Notify affected user (optional) 

# **17. Report Automations** 

# Daily 

- Lead Summary 

- Admission Summary 

- Payment Summary 

# Weekly 

- Counselor Performance 

- Branch Performance 

Monthly 

- Revenue Report 

- Conversion Report 

- Outstanding Fees 

# Delivery 

- Email 

- In-App 

# **18. Dashboard Automations** 

# Refresh 

- Lead Count 

- Admission Count 

- Revenue 

- Pending Follow-ups 

- Pending Documents 

- Outstanding Fees 

# Refresh Method 

- Real-time after critical transactions 

- Scheduled cache refresh where appropriate 

# **19. Scheduled Jobs (Cron)** 

# **Schedule Job** 

Every 5 Minutes Process notification queue Every 15 Minutes Send reminder notifications 

Hourly Refresh dashboard cache Daily 08:00 Generate daily reports Daily 09:00 Check pending follow-ups Daily 10:00 Check fee dues Daily 11:00 Check pending documents 

# **Schedule** 

# **Job** 

Daily Midnight Backup cleanup and archive Weekly Generate weekly reports Monthly Generate monthly reports 

# **20. Notification Templates** 

Templates 

- Welcome 

- Lead Assigned 

- Follow-up Reminder 

- Meeting Reminder 

- Admission Confirmation 

- Fee Reminder 

- Receipt 

- Document Pending 

- Password Reset 

- User Invitation 

Variables 

{{student_name}} 

{{course_name}} 

{{admission_number}} 

{{receipt_number}} 

{{amount}} 

{{due_date}} 

{{branch_name}} 

{{counselor_name}} 

# **21. Notification Database** 

# Table 

# **notifications** 

# Fields 

- id 

- organization_id 

- branch_id 

- user_id 

- title 

- message 

- notification_type 

- priority 

- channel 

- status 

- sent_at 

- read_at 

- created_at 

# **22. Queue Architecture** 

Business Event 

│ 

▼ 

Queue 

│ 

▼ 

Worker 

│ 

├── WhatsApp 

├── Email 

├── SMS 

└── In-App Notification 

Recommended Queue 

- BullMQ 

- Redis 

# **23. Automation Rules Engine** 

Each automation consists of: 

- Trigger 

- Conditions 

- Actions 

Example 

Trigger: 

Payment Received 

Condition: 

Amount > 0 

Actions: 

Generate Receipt 

Update Balance 

Notify Student 

Update Dashboard 

Write Audit Log 

# **24. Failure Handling** 

If notification delivery fails: 

- Retry automatically 

- Log failure 

- Update status 

- Alert administrator after retry limit 

# **25. User Notification Preferences** 

Users can configure: 

- Enable/Disable Email 

- Enable/Disable SMS 

- Enable/Disable WhatsApp 

- Enable/Disable In-App 

- Quiet Hours (optional) 

- Daily Summary vs Instant Alerts 

# **26. Audit & Monitoring** 

Every automation records: 

- Event Name 

- Trigger Time 

- Processing Time 

- Status 

- Error Message (if any) 

- Retry Count 

- Executed By (System/User) 

# **27. Future Enhancements** 

- AI Follow-up Recommendations 

- AI Lead Scoring Notifications 

- WhatsApp Chatbot 

- Parent Notifications 

- Student Mobile Push Notifications 

- Workflow Builder (No-Code Automation) 

# **28. Recommended Technology Stack** 

**Queue Processing** 

- BullMQ 

- Redis 

# **Scheduling** 

- NestJS Scheduler (@nestjs/schedule) 

- Cron Jobs 

# **Communication** 

- WhatsApp Business API 

- SMS Gateway 

- SMTP Email 

# **Monitoring** 

- Queue Dashboard 

- Application Logs 

- Audit Logs 

# **29. Automation Workflow Overview** 

Lead Created 

- │ 

- 

Assign Telecaller 

│ 

- 

Notify Telecaller 

│ 

- 

Call Completed 

│ 

- 

Schedule Follow-up 

│ 

▼ 

Counseling 

│ 

▼ Meeting │ ▼ Admission │ ▼ Student Created │ ▼ Fee Collection │ 

▼ Receipt Generated │ ▼ Document Verification │ ▼ Admission Completed 

