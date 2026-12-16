# **Security & Permission Design Document (SPDD)** 

## **Education CRM SaaS Platform** 

**Project Name:** Education CRM SaaS Platform 

**Version:** 1.0 

**Prepared By:** CrafZio **Status:** Draft 

**Date:** July 2026 

### **1. Purpose** 

This document defines the security architecture, authentication, authorization, permission system, data isolation, audit logging, session management, and access control rules for the Education CRM SaaS Platform. 

### **2. Security Objectives** 

- Secure authentication 

- Branch data isolation 

- Organization data isolation 

- Fine-grained permission control 

- Complete audit logging 

- Secure API access 

- Secure file access 

- Secure password management 

- Protection against common web vulnerabilities 

### **3. Security Principles** 

- Least Privilege 

- Zero Trust 

- Permission-based Access 

- Secure by Default 

- Defense in Depth 

- Audit Everything 

### **4. Authentication Architecture** 

### **Authentication Method** 

- JWT Access Token 

- Refresh Token 

Flow 

User Login 

│ 

▼ 

Validate Credentials 

│ 

▼ 

Generate JWT 

│ 

▼ 

Generate Refresh Token 

│ 

▼ 

Store Refresh Token 

│ 

▼ 

Return Tokens 

### **5. Session Management** 

Each login session stores: 

- Session ID 

- User ID 

- Organization ID 

- Branch ID 

- Device 

- Browser 

- IP Address 

- Login Time 

- Last Activity 

- Expiry Time 

- Session Status 

### Features 

- Logout Current Device 

- Logout All Devices 

- Session Timeout 

- Force Logout by Admin 

### **6. Password Policy** 

Minimum 

- 8 characters 

### Required 

- Uppercase 

- Lowercase 

- Number 

- Special Character 

### Password Storage 

- Argon2 (preferred) or bcrypt 

- Never store plain text passwords 

### **7. User Hierarchy** 

Platform Owner (Future) 

│ 

Super Admin 

│ 

Branch 

│ 

Admin 

│ 

Users 

Users 

- Telecaller 

- Counselor 

- Admission Executive 

- Accountant 

- Receptionist 

- Marketing 

- Custom User 

### **8. Permission Architecture** 

Permission Template 

↓ 

Modules 

↓ 

Permissions 

↓ 

Assigned User 

↓ 

Feature Access 

### **9. Permission Templates** 

Default Templates 

- Administrator 

- Branch Manager 

- Telecaller 

- Counselor 

- Admission Executive 

- Accountant 

- Receptionist 

- Marketing Executive 

Admin can 

- Create Template 

- Clone Template 

- Edit Template 

- Delete Template 

- Assign Template 

### **10. Permission Categories** 

Every module supports the following actions where applicable: 

- View 

- Create 

- Edit 

- Delete 

- Approve 

- Reject 

- Assign 

- Transfer 

- Import 

- Export 

- Print 

- Download 

- Upload 

- Verify 

### **11. Module Permission Matrix** 

### **Dashboard** 

- View Dashboard 

- Export Dashboard 

**Leads** 

- View 

- Create 

- Edit 

- Delete 

- Assign 

- Transfer 

- Import 

- Export 

- Merge Duplicates 

- View Timeline 

### **Telecalling** 

- View Assigned Leads 

- Make Calls 

- Add Call Notes 

- Update Call Status 

- Schedule Follow-up 

- Assign Counselor 

### **Counselor** 

- View Assigned Students 

- Add Counseling Notes 

- Schedule Meeting 

- Recommend Course 

- Convert to Admission 

- Reject Lead 

### **Follow-ups** 

- View 

- Create 

- Edit 

- Delete 

- Complete 

- Reschedule 

### **Meetings** 

- View 

- Create 

- Edit 

- Cancel 

- Record Attendance 

### **Admissions** 

- View 

- Create 

- Edit 

- Approve 

- Cancel 

- Print Admission Form 

- Generate Admission Number 

### **Students** 

- View 

- Edit 

- Print ID Card 

- View History 

### **Payments** 

- View 

- Collect Fee 

- Edit Payment 

- Refund 

- Print Receipt 

- Export Reports 

### **Documents** 

- Upload 

- View 

- Download 

- Verify 

- Reject 

- Delete 

### **Communication** 

- Send WhatsApp 

- Send SMS 

- Send Email 

- View Communication History 

### **Reports** 

- View Reports 

- Export Excel 

- Export PDF 

- Print Reports 

### **Users** 

- View Users 

- Create Users 

- Edit Users 

- Activate Users 

- Deactivate Users 

- Reset Password 

### **Permission Management** 

- View Templates 

- Create Template 

- Edit Template 

- Delete Template 

- Assign Permissions 

### **Settings** 

- View Settings 

- Edit Settings 

- Manage Courses 

- Manage Batches 

- Manage Fee Structure 

- Manage Lead Sources 

### **Audit Logs** 

- View Logs 

- Export Logs 

### **12. Permission Resolution Logic** 

When a user accesses a feature: 

User 

### ↓ 

Is Authenticated? 

### ↓ 

Yes 

### ↓ 

Load Permission Template 

### ↓ 

Load Custom Permissions 

↓ 

Merge Permissions 

↓ 

Permission Exists? 

↓ 

Yes → Allow 

No → Deny 

### **13. Data Isolation Rules** 

### **Organization Level** 

Users can access only data belonging to their organization. 

### **Branch Level** 

Users can access only data belonging to their assigned branch unless explicitly granted multi-branch access. 

### **User Level** 

Some modules (such as Telecalling and Counselor) can be configured to show: 

- Only assigned records 

- Team records 

- Entire branch records 

This should be configurable through permissions. 

### **14. API Security** 

Every API validates: 

- JWT Token 

- Token Expiry 

- User Status 

- Organization ID 

- Branch ID 

- Required Permission 

- Record Ownership (if applicable) 

### **15. Database Security** 

- UUID primary keys 

- Foreign key constraints 

- Parameterized queries 

- Soft deletes 

- Audit columns 

- Encryption for sensitive fields if required 

### **16. File Security** 

Allowed file types 

- PDF 

- JPG 

- PNG 

- DOCX 

- XLSX 

Rules 

- Virus scanning (future enhancement) 

- Maximum upload size 

- Unique file names 

- Secure object storage 

- Signed URLs for downloads 

- Permission check before download 

### **17. Audit Logging** 

Log the following events: 

Authentication 

- Login 

- Logout 

- Failed Login 

- Password Change 

- Password Reset 

Data 

- Create 

- Update 

- Delete 

- Approve 

- Reject 

- Import 

- Export 

### Administration 

- User Creation 

- Permission Changes 

- Branch Creation 

- Settings Changes 

Each log stores: 

- User ID 

- Module 

- Action 

- Record ID 

- Previous Value 

- New Value 

- IP Address 

- Device 

- Browser 

- Timestamp 

### **18. Security Headers** 

Configure: 

- HTTPS Only 

- HSTS 

- X-Frame-Options 

- X-Content-Type-Options 

- Referrer-Policy 

- Content-Security-Policy 

### **19. Input Validation** 

Validate: 

- Required fields 

- Email format 

- Mobile format 

- Numeric values 

- File types 

- File size 

- SQL injection attempts 

- XSS attempts 

### **20. Rate Limiting** 

### Examples: 

- Login: 5 attempts per minute 

- Password Reset: 3 requests per hour 

- OTP: 5 requests per hour 

- File Upload: configurable per branch 

- API: configurable requests per minute 

### **21. Notification Security** 

Sensitive notifications should not expose confidential information. 

Examples: 

- "Payment received" ✔ 

- Full payment details in push notification ✘ 

### **22. Backup Security** 

- Encrypted backups 

- Daily automated backups 

- Point-in-time recovery 

- Backup retention policy 

- Restore testing 

### **23. Compliance Readiness** 

The platform should support: 

- Audit trails 

- User activity history 

- Data retention policies 

- Data export 

- Account deactivation 

- Secure deletion (where legally applicable) 

### **24. Security Checklist** 

Before deployment, verify: 

- JWT authentication enabled 

- HTTPS enforced 

- Password hashing enabled 

- RBAC/permission checks complete 

- Branch isolation tested 

- Organization isolation tested 

- Input validation complete 

- Rate limiting enabled 

- Audit logs working 

- Secure file access configured 

- Database backups verified 

- Security headers configured 

### **25. Permission Assignment Workflow** 

Admin 

↓ 

Create User 

### ↓ 

Select Permission Template 

↓ 

Assign Branch 

↓ 

Customize Permissions (Optional) 

↓ 

Save 

↓ 

User Login 

↓ 

Permissions Loaded 

### ↓ 

Access Granted Based on Permissions 

### **26. Security Architecture Overview** 

Browser / Mobile 

│ 

HTTPS 

│ 

JWT Authentication 

│ 

Authentication Guard 

│ 

Permission Guard 

│ Organization Filter 

│ Branch Filter 

│ 

Business Logic 

│ 

Repository 

│ 

PostgreSQL 

### **27. Recommended NestJS Implementation** 

For your selected stack (NestJS + PostgreSQL + React + Flutter): 

- **AuthGuard** – Validates JWT access token. 

- **PermissionGuard** – Checks module/action permissions. 

- **OrganizationGuard** – Ensures requests belong to the correct organization. 

- **BranchGuard** – Restricts access to the assigned branch or permitted branches. 

- **OwnershipGuard** – Ensures users can only access records they own when required (e.g., assigned leads). 

- **AuditInterceptor** – Automatically records create, update, delete, approve, and permissionchange events. 

- **ValidationPipe** – Validates all request DTOs before business logic. 

