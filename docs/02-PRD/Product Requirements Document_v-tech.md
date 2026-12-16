# **Product Requirements Document (PRD)** 

## **Education CRM SaaS Platform** 

**Project Name:** Education CRM SaaS Platform 

**Version:** 1.0 

**Prepared By:** CrafZio **Status:** Draft **Date:** July 2026 

### **1. Product Vision** 

Develop a cloud-based, multi-tenant Education CRM that enables educational institutions to manage the complete student admission lifecycle, from lead generation to admission, fee collection, document verification, and reporting, through a secure permission-based platform. 

### **2. Product Goals** 

### **Primary Goals** 

- Centralize all student enquiries. 

- Improve admission conversion rates. 

- Digitize counseling and admission workflows. 

- Reduce manual data entry. 

- Improve communication with students. 

- Provide real-time reports. 

- Support multiple branches. 

- Support SaaS deployment. 

### **Success Metrics (KPIs)** 

- Lead-to-admission conversion rate. 

- Follow-up completion rate. 

- Counselor conversion rate. 

- Daily admission count. 

- Fee collection rate. 

- Average response time. 

- User productivity. 

### **3. Target Users** 

### **Super Admin** 

Responsibilities: 

- Create branches. 

- Create branch admins. 

- Manage branch configurations. 

- View all branch analytics. 

### **Branch Admin** 

Responsibilities: 

- Manage users. 

- Assign permissions. 

- Configure branch settings. 

- Monitor reports. 

- Manage courses and batches. 

### **CRM Users (Permission-Based)** 

Examples: 

- Telecaller 

- Counselor 

- Admission Executive 

- Accountant 

- Receptionist 

- Marketing Executive 

Users are defined by permissions, not fixed roles. 

### **4. Product Scope** 

### **Included in Version 1** 

- Authentication 

- Dashboard 

- Branch Management 

- User Management 

- Permission Management 

- Lead Management 

- Telecalling 

- Counseling 

- Follow-up 

- Meetings 

- Admissions 

- Student Management 

- Fee Management 

- Document Management 

- Communication 

- Reports 

- Settings 

- Audit Logs 

### **Future Scope** 

- Platform Owner Portal 

- Subscription Billing 

- AI Lead Scoring 

- AI Chatbot 

- Mobile CRM 

- Parent Portal 

- Student Portal 

- LMS Integration 

- ERP Integration 

- Marketing Automation 

### **5. User Journey** 

**Journey 1 – Lead Management** 

Student Enquiry 

### ↓ 

Lead Created 

↓ 

Lead Verification 

### ↓ 

Assigned to Telecaller 

### ↓ 

Call Student 

### ↓ 

Update Lead Status 

↓ 

Interested? 

↓ 

Yes 

↓ 

Assign Counselor 

### **Journey 2 – Counseling** 

Counselor Receives Lead 

### ↓ 

Contact Student 

### ↓ 

Schedule Meeting 

### ↓ 

Conduct Counseling 

### ↓ 

Recommend Course 

### ↓ 

Scholarship Discussion 

↓ 

### Admission Decision 

### **Journey 3 – Admission** 

Lead Conversion 

↓ 

Admission Form 

↓ 

Course Selection 

↓ 

Batch Selection 

↓ 

Fee Structure 

### ↓ 

Registration Fee 

↓ 

Student Created 

### **Journey 4 – Fee Collection** 

Admission 

↓ 

Fee Plan 

↓ 

Installments 

↓ 

Payment 

### ↓ 

Receipt 

↓ 

Outstanding Balance 

### **Journey 5 – Document Verification** 

Upload Documents 

↓ 

Verify Documents 

↓ 

Approved 

↓ 

Admission Completed 

### **6. Module Requirements** 

### **Dashboard** 

### **Objective** 

Display business KPIs. 

### **User Stories** 

- As an Admin, I want to see today's admissions. 

- As a Counselor, I want today's follow-ups. 

- As an Accountant, I want pending fees. 

### **Acceptance Criteria** 

- Dashboard loads in under 3 seconds. 

- Data reflects user permissions. 

- Widgets update automatically. 

### **Lead Management** 

### **Objective** 

Manage all enquiries. 

### **User Stories** 

- Create a lead. 

- Edit lead information. 

- Assign leads. 

- Import Excel. 

- Export data. 

### **Acceptance Criteria** 

- Duplicate mobile detection. 

- Auto-generated Lead ID. 

- Complete lead timeline. 

### **Telecalling** 

### **Objective** 

Qualify leads. 

### **User Stories** 

- Call students. 

- Record call outcomes. 

- Schedule follow-ups. 

- Assign counselors. 

### **Acceptance Criteria** 

- Every call is logged. 

- Status updates immediately. 

- Follow-up reminders are generated. 

### **Counselor** 

### **Objective** 

Convert interested students. 

### **User Stories** 

- View assigned students. 

- Schedule counseling. 

- Recommend courses. 

- Convert to admission. 

### **Acceptance Criteria** 

- Counseling history maintained. 

- Admission conversion creates admission record. 

### **Follow-up** 

### **Objective** 

Track pending interactions. 

### **Acceptance Criteria** 

- Reminder notifications. 

- Overdue detection. 

- Complete history. 

### **Meeting** 

### **Objective** 

Manage online/offline counseling. 

### **Acceptance Criteria** 

- Calendar integration. 

- Attendance tracking. 

- Meeting notes. 

### **Admission** 

### **Objective** 

Create student admissions. 

### **User Stories** 

- Convert lead. 

- Generate admission number. 

- Assign course. 

- Upload documents. 

### **Acceptance Criteria** 

- Student profile created. 

- Admission number unique. 

- Fee linked automatically. 

### **Student** 

### **Objective** 

Maintain enrolled student records. 

### **Acceptance Criteria** 

- Student profile linked to admission. 

- Documents accessible. 

- Fee history visible. 

### **Fee Management** 

### **Objective** 

Track all financial transactions. 

### **Acceptance Criteria** 

- Receipt generation. 

- Due calculation. 

- Installment tracking. 

### **Document Management** 

### **Objective** 

Maintain student documents. 

### **Acceptance Criteria** 

- Secure upload. 

- Verification status. 

- Download support. 

### **Communication** 

### **Objective** 

Communicate with students. 

### **Acceptance Criteria** 

- WhatsApp integration. 

- SMS integration. 

- Email templates. 

- Communication history. 

### **Reports** 

### **Objective** 

Provide operational insights. 

### **Acceptance Criteria** 

- Dynamic filters. 

- Export to Excel/PDF. 

- Permission-based visibility. 

### **User Management** 

### **Objective** 

Manage branch users. 

### **Acceptance Criteria** 

- User creation. 

- Password reset. 

- Branch assignment. 

- Status management. 

### **Permission Management** 

### **Objective** 

Control feature access. 

### **Acceptance Criteria** 

- Permission templates. 

- Custom permissions. 

- Bulk assignment. 

- Permission inheritance with manual overrides. 

### **Settings** 

### **Objective** 

Configure branch-level settings. 

### **Acceptance Criteria** 

- Course management. 

- Batch management. 

- Fee configuration. 

- Notification settings. 

### **7. Business Workflow** 

Lead 

↓ 

Telecalling 

↓ 

Follow-up ↓ 

Counseling ↓ 

Meeting 

↓ 

Admission ↓ 

Student 

↓ 

Fee Collection 

↓ 

Document Verification 

↓ 

Completed 

### **8. Permission Model** 

Super Admin 

↓ 

Branch Admin 

↓ 

Permission Templates 

↓ 

Custom Permissions 

↓ 

Feature Access 

Templates include: 

- Telecaller 

- Counselor 

- Admission Executive 

- Accountant 

- Receptionist 

- Marketing 

- Custom 

### **9. Integrations** 

- WhatsApp API 

- SMS Gateway 

- Email (SMTP) 

- Razorpay 

- Excel Import/Export 

- Cloud Storage (S3 Compatible) 

### **10. Product Milestones** 

### **Phase 1 – Foundation** 

- Authentication 

- Branch Management 

- User Management 

- Permissions 

- Dashboard 

### **Phase 2 – CRM Core** 

- Lead Management 

- Telecalling 

- Follow-up 

- Counseling 

- Meetings 

### **Phase 3 – Admissions** 

- Admission 

- Student 

- Documents 

- Fee Management 

### **Phase 4 – Communication & Reports** 

- WhatsApp 

- SMS 

- Email 

- Reports 

- Audit Logs 

### **Phase 5 – Platform Enhancements** 

- Platform Owner Portal 

- Subscription Management 

- Analytics 

- AI Features 

### **11. Release Criteria** 

The product is ready for production when: 

- All core modules are complete. 

- Multi-tenant branch isolation is verified. 

- Permission-based access is fully tested. 

- Functional, integration, and security testing are passed. 

- Performance targets are met. 

- UAT is approved. 

- Production deployment is completed. 

