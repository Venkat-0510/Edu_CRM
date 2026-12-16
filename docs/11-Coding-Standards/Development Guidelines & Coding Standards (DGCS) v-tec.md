# **Development Guidelines & Coding Standards (DGCS)** 

## **Education CRM SaaS Platform** 

**Project Name:** Education CRM SaaS Platform 

**Version:** 1.0 

**Prepared By:** CrafZio **Status:** Draft 

**Date:** July 2026 

### **1. Purpose** 

This document defines the coding standards, project structure, Git workflow, naming conventions, code review process, and development practices for the Education CRM SaaS Platform. 

### **2. Technology Stack** 

### **Frontend** 

- React 

- Next.js 

- TypeScript 

- Tailwind CSS 

- shadcn/ui 

- React Query 

- React Hook Form 

- Zod 

### **Backend** 

- NestJS 

- TypeScript 

- Prisma ORM 

- PostgreSQL 

- Redis 

- BullMQ 

 JWT 

### **Mobile** 

- Flutter 

- Dart 

### **DevOps** 

- Docker 

- GitHub Actions 

- Nginx 

- AWS 

### **3. Architecture Principles** 

- Modular Monolith 

- SOLID Principles 

- DRY (Don't Repeat Yourself) 

- KISS (Keep It Simple) 

- Clean Architecture 

- Repository Pattern 

- Dependency Injection 

- API First Design 

### **4. Project Structure** 

### **Backend** 

src/ 

├── common/ 

- ├── config/ 

├── database/ 

├── auth/ 

├── organizations/ 

├── branches/ 

├── users/ 

├── permissions/ 

├── dashboard/ 

├── leads/ 

├── telecalling/ 

├── counselor/ 

├── followups/ 

├── meetings/ 

├── admissions/ 

├── students/ 

├── payments/ 

├── documents/ 

├── communication/ 

├── reports/ 

├── settings/ 

├── notifications/ 

├── audit/ 

└── main.ts 

### **Frontend** 

src/ 

├── app/ 

├── components/ 

├── modules/ 

├── hooks/ 

├── services/ 

├── store/ 

├── lib/ 

├── types/ 

├── utils/ 

├── styles/ 

└── assets/ 

### **5. Backend Module Structure** 

Every module should contain: 

module/ 

controller.ts 

service.ts 

repository.ts 

dto/ 

entities/ 

interfaces/ 

validators/ 

guards/ 

tests/ 

### **6. Naming Conventions** 

### **Files** 

lead.service.ts 

lead.controller.ts 

lead.repository.ts 

lead.module.ts 

### **Variables** 

studentName 

leadStatus 

paymentAmount 

camelCase 

### **Classes** 

LeadService 

AdmissionController 

PaymentRepository PascalCase 

### **Constants** 

MAX_FILE_SIZE 

DEFAULT_PAGE_SIZE 

JWT_SECRET 

### UPPER_SNAKE_CASE 

### **Database** 

Tables students admissions payments Columns student_name created_at branch_id snake_case 

### **7. API Standards** 

Use REST APIs Example GET    /leads 

POST   /leads PUT    /leads/{id} DELETE /leads/{id} Response Format { "success": true, "message": "Lead created successfully", 

"data": {} 

} 

### **8. Error Handling** 

Standard Error Format 

{ 

"success": false, 

"message": "Validation Failed", 

"errors": [ 

{ 

"field": "mobile", 

"message": "Already exists" 

} 

] 

} 

Never expose: 

- Stack traces 

- Database queries 

- Internal errors 

- Server paths 

### **9. Validation Standards** 

Use DTO validation. 

Validate: 

- Required fields 

- Email 

- Phone 

- UUID 

- Dates 

- Numbers 

- File uploads 

Reject invalid requests before business logic executes. 

### **10. Logging Standards** 

Log 

- Login 

- Logout 

- CRUD 

- Permission Changes 

- Errors 

- API Failures 

Do not log: 

- Passwords 

- JWT Tokens 

- OTPs 

- Sensitive personal data 

### **11. Database Standards** 

Every table includes: 

id 

organization_id 

branch_id 

created_by 

updated_by 

created_at 

updated_at 

### deleted_at 

status 

Use: 

- UUID primary keys 

- Foreign keys 

- Indexes 

- Soft deletes 

### **12. Security Standards** 

- JWT Authentication 

- HTTPS 

- Argon2 password hashing 

- Input validation 

- Rate limiting 

- SQL injection protection 

- XSS protection 

- Permission checks on every protected endpoint 

### **13. Git Branch Strategy** 

main 

develop 

feature/* 

bugfix/* 

release/* 

hotfix/* 

Examples 

feature/lead-management 

feature/admission-module 

bugfix/payment-receipt 

hotfix/login-error 

### **14. Git Commit Convention** 

Format 

type(scope): message 

Examples 

feat(leads): add lead assignment 

fix(payments): correct receipt generation 

refactor(auth): simplify JWT validation 

docs(api): update payment endpoints 

test(admission): add unit tests 

Types 

- feat 

- fix 

- docs 

- refactor 

- style 

- test 

- chore 

### **15. Pull Request Guidelines** 

Every PR must include: 

- Description 

- Related task 

- Screenshots (UI changes) 

- Test results 

- Checklist 

### Requirements 

- At least one reviewer approval 

- CI passes 

- No merge conflicts 

- Documentation updated if applicable 

### **16. Code Review Checklist** 

### Review 

- Naming 

- Readability 

- Performance 

- Security 

- Validation 

- Error handling 

- Logging 

- Tests 

- Business logic 

- Duplicate code 

### **17. Frontend Standards** 

Use: 

- Functional Components 

- Custom Hooks 

- Reusable Components 

- React Query for server state 

- React Hook Form for forms 

- Zod for validation 

### Avoid: 

- Large components 

- Inline business logic 

- Duplicate UI 

### **18. State Management** 

Local 

- React State 

### Server 

- React Query 

### Global 

- Zustand (preferred) or Redux Toolkit if future complexity requires it 

### **19. UI Standards** 

Every page should include: 

- Breadcrumb 

- Search 

- Filter 

- Pagination 

- Loading State 

- Empty State 

- Error State 

- Success Feedback 

### **20. Backend Standards** 

Controllers 

- Accept requests 

- Validate input 

- Return responses 

Services 

- Business logic only 

### Repositories 

- Database operations only 

Never access the database directly from controllers. 

### **21. Testing Standards** 

Every module should have: 

- Unit Tests 

- Integration Tests 

- API Tests 

Critical modules: 

- Authentication 

- Payments 

- Permissions 

- Admissions 

Target Coverage 

- 80% minimum 

- 90% for critical modules 

### **22. Performance Standards** 

API 

- <2 seconds for standard requests 

### Dashboard 

- <3 seconds 

### Database 

- Proper indexes 

- Pagination 

- Optimized queries 

### **23. Documentation Standards** 

Every module must include: 

- README 

- API documentation 

- Database changes 

- Business rules 

- Test cases 

### **24. Environment Configuration** 

Separate environments 

Development 

Testing 

Staging 

Production 

Use environment variables for: 

- Database URLs 

- JWT secrets 

- Redis 

- SMTP 

- AWS credentials 

- API keys 

Never commit secrets to Git. 

### **25. CI/CD Standards** 

PipelineGit Push 

↓ 

GitHub Actions 

↓ 

Install Dependencies 

↓ 

Lint 

↓ 

Unit Tests 

↓ Build 

↓ 

Docker Image 

↓ 

Deploy to Staging 

↓ 

Approval 

↓ 

Deploy to Production 

### **26. Definition of Done (DoD)** 

A feature is complete only when: 

- Requirements implemented 

- Code reviewed 

- Unit tests passed 

- Integration tests passed 

- API documented 

- UI verified 

- Security checks passed 

- Audit logs implemented 

- No critical defects 

- Documentation updated 

### **27. Developer Checklist** 

Before merging: 

- Code formatted 

- No lint errors 

- Tests pass 

- API documented 

- Permissions checked 

- Audit logs added 

- Database migrations reviewed 

- No hardcoded values 

- Environment variables used 

- Pull request approved 

### **28. Recommended Development Workflow** 

Requirement 

↓ 

UI Design 

↓ 

Database Design 

↓ 

API Design 

↓ 

Backend Development 

↓ 

Frontend Development 

↓ 

Integration 

↓ 

Testing 

↓ 

Code Review 

↓ 

Staging 

↓ 

UAT 

↓ 

Production 

### **29. Coding Principles** 

- Write readable code before clever code. 

- Keep functions focused on one responsibility. 

- Avoid duplicated logic. 

- Prefer composition over inheritance where appropriate. 

- Use dependency injection. 

- Handle errors consistently. 

- Write self-documenting code with meaningful names. 

- Document complex business rules. 

### **30. Project Completion Checklist** 

Before Version 1.0 release: 

- All modules implemented 

- APIs completed 

- UI completed 

- Permissions verified 

- Branch isolation verified 

- Notifications working 

- Reports validated 

- Security testing passed 

- Performance testing passed 

- UAT approved 

- Production deployment completed 

- Technical documentation finalized 

