# **TESTING STRATEGY DOCUMENT** 

# **(TSD)** 

## **Education CRM SaaS Platform** 

**Project Name:** Education CRM SaaS Platform 

**Version:** 1.0 

**Prepared By:** CrafZio **Status:** Draft **Date:** July 2026 

### **1. Purpose** 

This document defines the testing approach, testing levels, testing environments, responsibilities, test cases, acceptance criteria, and release process for the Education CRM SaaS Platform. 

### **2. Testing Objectives** 

- Verify all business requirements 

- Validate module functionality 

- Detect defects early 

- Ensure data integrity 

- Verify permission-based access 

- Validate branch isolation 

- Ensure API correctness 

- Measure system performance 

- Verify security controls 

### **3. Testing Scope** 

Modules covered: 

- Authentication 

- Dashboard 

- Branch Management 

- User Management 

- Permission Management 

- Lead Management 

- Telecalling 

- Counselor 

- Follow-ups 

- Meetings 

- Admissions 

- Students 

- Payments 

- Documents 

- Communication 

- Reports 

- Settings 

- Audit Logs 

### **4. Testing Levels** 

### **Unit Testing** 

### Purpose 

Verify individual classes, services, controllers, and utility functions. 

### Scope 

- Service methods 

- Utility functions 

- Validation logic 

- Business rules 

- Repository methods 

### Recommended Tools 

- Jest 

- Supertest (API unit testing) 

### Target Coverage 

- Minimum 80% 

 Critical modules: 90%+ 

### **Integration Testing** 

### Purpose 

Verify communication between modules. 

### Examples 

- Lead → Telecalling 

- Telecalling → Counselor 

- Counselor → Admission 

- Admission → Student 

- Student → Payments 

- Payments → Reports 

- Documents → Admission 

- Users → Permissions 

### Verify 

- Database transactions 

- API integration 

- Business workflows 

- Queue processing 

### **System Testing** 

### Purpose 

Test the entire CRM as a complete system. 

### Scenarios 

- Complete admission lifecycle 

- Complete payment lifecycle 

- User creation and permission assignment 

- Branch isolation 

- Report generation 

- Notification delivery 

### **User Acceptance Testing (UAT)** 

### Purpose 

Validate that the CRM satisfies business requirements. 

Participants 

- Client representatives 

- Branch Admin 

- Telecaller 

- Counselor 

- Admission Executive 

- Accountant 

### Acceptance 

- Business workflows complete successfully 

- No critical defects 

- Client approval obtained 

### **5. Functional Testing** 

### Verify 

- All forms 

- Buttons 

- Search 

- Filters 

- Reports 

- Imports 

- Exports 

- Notifications 

- CRUD operations 

### **6. Non-Functional Testing** 

### **Performance Testing** 

### Verify 

- Dashboard load time 

- API response time 

- Search performance 

- Report generation 

- Bulk imports 

### Targets 

- API < 2 seconds 

- Dashboard < 3 seconds 

- Report generation within agreed limits for expected data volume 

### **Load Testing** 

### Simulate 

- 100 users 

- 250 users 

- 500 users 

- 1000 users 

### Verify 

- Response time 

- CPU 

- Memory 

- Database load 

### Recommended Tool 

- k6 

- JMeter 

### **Stress Testing** 

### Purpose 

Find breaking point. 

### Test 

- Maximum users 

- Large imports 

- Large reports 

- Concurrent admissions 

### **Scalability Testing** 

### Verify 

- Multiple branches 

- Multiple organizations 

- Database growth 

- Horizontal scaling readiness 

### **Reliability Testing** 

### Verify 

- Long-running sessions 

- Queue recovery 

- Background jobs 

- Database recovery 

- Retry mechanisms 

### **7. Security Testing** 

### Verify 

- JWT authentication 

- Token expiration 

- Permission checks 

- Branch isolation 

- Organization isolation 

- SQL injection protection 

- XSS protection 

- File upload validation 

- Password encryption 

- Session management 

### Recommended Tools 

- OWASP ZAP 

- Burp Suite (manual validation) 

- Dependency vulnerability scanning 

### **8. Database Testing** 

### Verify 

- Primary keys 

- Foreign keys 

- Constraints 

- Cascading behavior 

- Transactions 

- Rollback 

- Soft delete 

- Index performance 

### **9. API Testing** 

### Verify 

- Request validation 

- Response format 

- HTTP status codes 

- Authentication 

- Authorization 

- Pagination 

- Filtering 

- Sorting 

- Error handling 

### Recommended Tools 

- Postman 

- Newman (automation) 

### **10. UI Testing** 

Verify 

- Responsive design 

- Forms 

- Tables 

- Navigation 

- Dialogs 

- Notifications 

- Accessibility basics 

- Cross-browser compatibility 

### Browsers 

- Chrome 

- Edge 

- Firefox 

- Safari (where supported) 

### **11. Module Test Checklist** 

### **Authentication** 

- Login 

- Logout 

- Forgot Password 

- Change Password 

- Session Timeout 

### **Dashboard** 

- KPI Accuracy 

- Charts 

- Widgets 

- Permissions 

### **Lead Management** 

- Create 

- Edit 

- Delete 

- Import 

- Export 

- Assignment 

- Duplicate Detection 

### **Telecalling** 

- Call History 

- Status Update 

- Follow-up 

- Assignment 

### **Counselor** 

- Counseling Notes 

- Course Recommendation 

- Admission Conversion 

### **Admission** 

- Admission Number Generation 

- Student Creation 

- Fee Linking 

- Document Checklist 

### **Student** 

- Profile 

- History 

- Documents 

### **Payments** 

- Fee Collection 

- Receipt 

- Refund 

- Outstanding Balance 

### **Documents** 

- Upload 

- Download 

- Verification 

- Rejection 

### **Reports** 

- Filters 

- Export 

- Data Accuracy 

### **Users** 

- CRUD 

- Permission Assignment 

- Status Changes 

### **12. Permission Testing Matrix** 

Verify for every module: 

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

 Print 

Example 

### **Module User Expected Result** 

Leads Telecaller View assigned leads only 

Admissions Counselor No access unless granted 

Payments Accountant Full access 

Reports Receptionist Access based on assigned permissions 

### **13. Branch Isolation Testing** 

### Verify 

- Branch A cannot view Branch B data. 

- Reports are branch-specific unless broader access is granted. 

- API responses include only authorized records. 

- Imports and exports are restricted to permitted data. 

### **14. Notification Testing** 

Verify 

- WhatsApp delivery 

- SMS delivery 

- Email delivery 

- In-App notifications 

- Queue retry 

- Reminder schedules 

### **15. Automation Testing** 

### Verify 

- Lead assignment 

- Admission workflow 

- Payment automation 

- Reminder jobs 

- Daily reports 

- Monthly reports 

### **16. Regression Testing** 

Execute before every release. 

Verify 

- Existing features 

- APIs 

- Database migrations 

- UI 

- Reports 

- Permissions 

### **17. Test Environments** 

### **Development** 

Developer testing 

### **QA** 

Internal QA testing 

### **UAT** 

Client testing 

### **Production** 

Live environment 

### **18. Defect Lifecycle** 

Bug Found 

↓ 

Report Bug 

↓ 

Developer Analysis 

↓ 

Fix 

↓ 

Code Review 

↓ 

QA Verification 

↓ 

Regression Test 

↓ 

Closed 

### **19. Bug Severity** 

### Critical 

- Login failure 

- Data loss 

- Branch isolation failure 

- Payment errors 

- Security vulnerabilities 

### High 

- Admission workflow failure 

- API failures 

- Report errors 

### Medium 

- UI defects 

- Validation issues 

- Notification failures 

### Low 

- Layout issues 

- Minor text corrections 

**20. Exit Criteria** 

Testing is complete when: 

- All critical defects are resolved. 

- No unresolved high-severity defects remain. 

- Unit test coverage meets targets. 

- Integration tests pass. 

- System tests pass. 

- UAT is approved. 

- Security testing is completed. 

- Performance targets are achieved. 

### **21. Recommended Testing Tools** 

### **Backend** 

- Jest 

- Supertest 

### **API** 

- Postman 

- Newman 

### **Frontend** 

- Playwright (preferred) 

- Cypress (alternative) 

### **Performance** 

- k6 

- Apache JMeter 

### **Security** 

- OWASP ZAP 

- Burp Suite 

### **CI/CD** 

- GitHub Actions 

- Automated test execution on pull requests 

### **22. Testing Timeline** 

### **Phase** 

### **Testing** 

Module Development Unit Testing 

Feature Complete Integration Testing Sprint Complete System Testing Pre-Release Regression Testing Client Review UAT Production Smoke Testing & Monitoring 

### **23. Deliverables** 

- Test Plan 

- Test Cases 

- Test Data 

- Automated Test Scripts 

- Defect Reports 

- Test Execution Reports 

- UAT Sign-off 

- Release Readiness Report 

### **24. Release Checklist** 

Before production deployment: 

- All APIs tested 

- Database migrations verified 

- Permission matrix validated 

- Branch isolation verified 

- Security scan completed 

- Performance tests passed 

- Backup and rollback plan verified 

- UAT approved 

- Production smoke test completed 

