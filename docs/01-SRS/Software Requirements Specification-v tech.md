# **Software Requirements Specification (SRS)** 

### **Education CRM SaaS Platform** 

**Version:** 1.0 

**Project Name:** v-tech CRM SaaS 

**Prepared By:** CrafZio **Document Status:** Draft 

**Date:** July 2026 

## **1. Introduction** 

### **1.1 Purpose** 

This document defines the functional and non-functional requirements of the Education CRM SaaS Platform. It serves as the foundation for analysis, architecture, database design, API development, UI/UX, testing, deployment, and maintenance. 

### **1.2 Project Overview** 

The system is a cloud-based multi-tenant CRM designed for educational institutions to manage the complete student lifecycle, from lead generation to admission, fee collection, document verification, and reporting. 

The platform supports multiple organizations, multiple branches, permission-based access, . workflow automation, and centralized reporting 



<!-- Start of picture text -->
Pathways to Educational Efficiency<br>Inquiry [eal<br>Management THTa<br>Centralized system for<br>handling student<br>inquiries effectively.<br>Strategies to enhance<br>student admission<br>‘conversion rates.<br>Vorkf ; OS Streamlined<br>Streamlined process Educational<br>for managing = Management<br>counseling2 sessions. Elfo!ee fz] Efficient and<br>_<br>Student Records = =! integratedmanagement of<br>.<br>Comprehensive educational<br>management of processes.<br>student academic and<br>personal data.<br>Efficient tracking and<br>management of<br>student fee payments.<br>Organized storage and<br>retrieval of educational<br>documents.<br><!-- End of picture text -->

##### System Scope: Current vs. Future 



<!-- Start of picture text -->
@eeees?e*2<br>@eeeeeoeee7?es? e®<br>@eeeeeeee?ese ©<br>@eeeeeeee?es:s®<br>@eeeeeoeeeese @<br>@eeeeeeee?es? ss?<br>@eeeeeees?ese®<br>@eeeeeoeeee?es ®@<br>18 of 23 functionalities are<br>included.<br><!-- End of picture text -->



<!-- Start of picture text -->
eee<br>@eeeeeees?es®<br>@eeeeeoeees @<br>5 of 23 functionalities are<br>planned.<br><!-- End of picture text -->

The system currently covers a broad range of functionalities, with significant expansion planned for the future. 



<!-- Start of picture text -->
User Types and Responsibilities<br>= aes Bremche<br>< User Types oe —<br><!-- End of picture text -->

- Export Excel 

- Duplicate Detection 

- Assignment 

- Lead Timeline 

#### **Telecalling** 

- Call Management 

- Call Notes 

- Follow-up 

- Status Updates 

- Counselor Assignment 

#### **Counselor** 

- Counseling Records 

- Course Recommendation 

- Scholarship Recommendation 

- Meeting Schedule 

- Admission Conversion 

#### **Follow-up** 

- Create 

- Reschedule 

- Complete 

- Cancel 

- Reminder 

#### **Meetings** 

- Offline 

- Online 

- Meeting Notes 

- Attendance 

#### **Admission** 

- Lead Conversion 

- Student Creation 

- Admission Number Generation 

- Course Allocation 

- Batch Allocation 

- Fee Structure 

#### **Student** 

- Student Profile 

- Academic Information 

- Admission Information 

- Fee Information 

- Documents 

#### **Fee Management** 

- Registration Fee 

- Admission Fee 

- Installments 

- Due Management 

- Receipts 

- Refunds 

#### **Documents** 

- Upload 

- Verification 

- Download 

- History 

#### **Communication** 

- WhatsApp 

- SMS 

- Email 

- Templates 

- Notifications 

#### **Reports** 

- Lead Reports 

- Admission Reports 

- Fee Reports 

- Conversion Reports 

- User Performance 

- Branch Reports 

#### **User Management** 

- Create User 

- Update User 

- Activate 

- Deactivate 

- Reset Password 

#### **Permission Management** 

- Permission Templates 

- Custom Permissions 

- Bulk Assignment 

- Module Permissions 

#### **Settings** 

- Institute Information 

- Branch Configuration 

- Courses 

- Batches 

- Fee Structure 

- Lead Sources 

- Integrations 

#### **5. Non-Functional Requirements** 

#### **Performance** 

- Response Time < 2 seconds 

- Dashboard < 3 seconds 

- 500+ concurrent users per organization 

- Support 1000+ organizations 

#### **Scalability** 

- Horizontal scaling 

- Multi-tenant support 

- Independent branch isolation 

- Modular architecture 

#### **Availability** 

- 99.9% uptime 

- Automatic backup 

- Disaster recovery 

#### **Security** 

- JWT Authentication 

- Role & Permission Management 

- Password Encryption 

- HTTPS 

- Audit Logs 

- Activity Logs 

- File Security 

#### **Reliability** 

- ACID database transactions 

- Rollback support 

- Error logging 

- Retry mechanisms 

#### **Maintainability** 

- Modular codebase 

- API documentation 

- Coding standards 

- Automated testing 

#### **6. System Architecture** 

- Multi-tenant SaaS 

- Modular Monolith 

- REST API 

- PostgreSQL 

- Redis 

- Object Storage 

- React Frontend 

- Flutter Mobile 

- NestJS Backend 

#### **7. Technology Stack** 

#### **Frontend** 

- React 

- Next.js 

- TypeScript 

- Tailwind CSS 

#### **Backend** 

- NestJS 

- TypeScript 

#### **Database** 

- PostgreSQL 

#### **Cache** 

- Redis 

#### **Storage** 

- Amazon S3 

#### **Hosting** 

- AWS 

#### **8. Module List** 

- Authentication 

- Dashboard 

- Branch 

- Users 

- Permissions 

- Leads 

- Telecalling 

- Counselor 

- Follow-up 

- Meetings 

- Admissions 

- Students 

- Payments 

- Documents 

- Communication 

- Reports 

- Settings 

- Audit Logs 

#### **9. Business Rules** 

- Every organization is isolated. 

- Every branch is isolated. 

- Users can access only assigned branches. 

- Permissions override templates where customized. 

- Every action is recorded in audit logs. 

- Lead conversion creates admission and student records. 

- Payments update fee balances automatically. 

- Required documents must be verified before admission completion. 

#### **10. Assumptions** 

- Internet connectivity is available. 

- Users access the system via a web browser. 

- Cloud infrastructure is available. 

- SMS, WhatsApp, and Email providers are configured. 

#### **11. Constraints** 

- Branch data isolation is mandatory. 

- Multi-tenant architecture is mandatory. 

- Permission-based access control is mandatory. 

- PostgreSQL is the primary database. 

- REST APIs are used for client communication. 

#### **12. Risks** 

- Third-party API downtime 

- Cloud service outages 

- Data migration complexity 

- User adoption challenges 

- High concurrent usage during admission season 

#### **13. Acceptance Criteria** 

The system is considered complete when: 

- All functional modules are implemented. 

- Permission-based access works correctly. 

- Branch isolation is verified. 

- Performance meets defined targets. 

- Security testing is passed. 

- User acceptance testing (UAT) is completed. 

- Production deployment is successful. 

