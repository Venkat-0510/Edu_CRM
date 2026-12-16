# **Software Architecture Document (SAD)** 

# **Education CRM SaaS Platform** 

**Project Name:** Education CRM SaaS Platform 

**Version:** 1.0 

**Prepared By:** CrafZio 

**Document Status:** Draft 

**Date:** July 2026 

# **1. Purpose** 

This document defines the technical architecture of the Education CRM SaaS Platform, including system components, deployment architecture, technology stack, security architecture, module organization, and communication between components. 

# **2. Architecture Goals** 

- High scalability 

- High availability 

- Multi-tenant architecture 

- Branch-level data isolation 

- Secure permission-based access 

- Modular development 

- Easy maintenance 

- Cloud-native deployment 

- Future migration to microservices 

# **3. Architecture Style** 

# **Selected Architecture** 

# **Modular Monolith** 

Reason: 

- Easier development 

- Easier deployment 

- Lower infrastructure cost 

- Faster feature delivery 

- Easier debugging 

- Future-ready for microservice extraction 

# **4. High-Level System Architecture** 

Users (Browser / Mobile) 

│ ▼ Nginx Load Balancer │ ▼ 

NestJS Backend API 

│ ┌─────────────────────────────┐ │ Authentication Module        │ │ Branch Module                │ │ User Module                  │ │ Permission Module            │ │ Dashboard Module             │ │ Lead Module                  │ │ Telecalling Module           │ │ Counselor Module             │ │ Follow-up Module             │ │ Meeting Module               │ │ Admission Module             │ │ Student Module               │ │ Payment Module               │ │ Document Module              │ │ Communication Module         │ │ Report Module                │ │ Settings Module              │ │ Audit Log Module             │ └─────────────────────────────┘ 

┴ ┌───── ─────┐ 

▼ ▼ 

PostgreSQL     Redis 

│ 

▼ 

Object Storage (S3 Compatible) 

# **5. Client Architecture** 

# **Web Application** 

Framework 

- React 

- Next.js 

- TypeScript 

- Tailwind CSS 

Architecture 

Pages 

↓ 

Layouts 

↓ 

Components 

↓ 

Hooks 

↓ 

Services 

↓ 

REST API 

# **Mobile Application** 

Framework 

Flutter 

Architecture 

Presentation 

↓ 

Provider / Bloc 

↓ 

Repository 

↓ 

REST API 

# **6. Backend Architecture** 

Framework 

NestJS 

Architecture 

Controller 

↓ 

Service ↓ 

Repository ↓ 

Database 

Each module contains: 

module/ 

controller service 

repository dto entity 

interface validator 

middleware guard 

tests 

# **7. Module Organization** 

Core Modules 

- Authentication 

- Users 

- Branches 

- Permissions 

Business Modules 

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

Support Modules 

- Reports 

- Dashboard 

- Settings 

- Notifications 

- Audit Logs 

# **8. Multi-Tenant Architecture** 

Hierarchy 

Platform 

↓ 

Organization 

↓ 

Branch 

↓ 

Users 

Each database record includes: 

- organization_id 

- branch_id 

Every request is filtered by these values to ensure data isolation. 

# **9. Authentication Architecture** 

Authentication Method 

- JWT Access Token 

- Refresh Token 

Flow 

Login 

↓ 

JWT Issued 

↓ 

Authenticated Request 

↓ 

Permission Validation 

↓ 

Response 

# **10. Authorization Architecture** 

Permission-Based Access Control 

Permission Template 

# ↓ 

User 

↓ 

Module 

↓ 

Action 

↓ 

# Allowed / Denied 

Actions 

- View 

- Create 

- Edit 

- Delete 

- Assign 

- Approve 

- Export 

# **11. Database Architecture** 

Primary Database 

PostgreSQL 

Database Pattern 

Application 

↓ 

Repository 

↓ 

PostgreSQL 

Every table includes common audit fields: 

- id 

- organization_id 

- branch_id 

- created_by 

- updated_by 

- created_at 

- updated_at 

- deleted_at (soft delete) 

- status 

# **12. Caching Architecture** 

Technology 

Redis 

Used For 

- Login sessions 

- Permission cache 

- Dashboard cache 

- OTP 

- API rate limiting 

# **13. File Storage Architecture** 

Technology 

Amazon S3 (or compatible) 

Stores 

- Student documents 

- Images 

- Receipts 

- PDFs 

- Excel imports/exports 

The database stores only file metadata and object URLs. 

# **14. API Architecture** 

Communication Style 

REST API 

Examples 

POST   /api/auth/login 

GET    /api/leads 

POST   /api/leads 

PUT    /api/leads/{id} 

DELETE /api/leads/{id} 

Response Format 

{ 

"success": true, 

"message": "Operation completed", 

"data": {}, 

"errors": null 

} 

# **15. Notification Architecture** 

Channels 

- In-App Notifications 

- WhatsApp 

- SMS 

- Email 

# Triggered By 

- New lead assignment 

- Follow-up reminder 

- Meeting reminder 

- Admission confirmation 

- Fee due reminder 

- Document verification 

# **16. Logging Architecture** 

# Application Logs 

- Request logs 

- Error logs 

- Security logs 

- Authentication logs 

# Audit Logs 

- User login 

- User logout 

- Record creation 

- Record update 

- Record deletion 

- Permission changes 

# **17. Security Architecture** 

Authentication 

- JWT 

- Refresh Tokens 

Encryption 

- HTTPS 

- Password hashing (bcrypt/Argon2) 

- Encrypted secrets 

Security Controls 

- Role & Permission validation 

- CSRF protection (where applicable) 

- XSS protection 

- SQL injection prevention 

- Rate limiting 

- Input validation 

# **18. Deployment Architecture** 

GitHub 

# ↓ 

GitHub Actions 

# ↓ 

Docker Image 

# ↓ 

AWS EC2 

↓ 

Nginx 

↓ 

NestJS 

↓ 

PostgreSQL 

↓ 

Redis 

↓ 

S3 

# **19. Scalability Strategy** 

Phase 1 

- Single application server 

- Single PostgreSQL instance 

- Redis cache 

Phase 2 

- Multiple application servers 

- Load balancer 

- Read replicas 

- Auto scaling 

Phase 3 

- Extract Communication Service 

- Extract Reporting Service 

- Extract Notification Service 

- API Gateway 

# **20. Disaster Recovery** 

- Automated database backups 

- Daily object storage backup 

- Point-in-time database recovery 

- Infrastructure-as-Code for deployment 

- Monitoring and alerting 

# **21. Development Standards** 

Backend 

- TypeScript 

- NestJS 

- SOLID principles 

- Repository pattern 

- Dependency Injection 

# Frontend 

- React 

- Component-based architecture 

- Reusable UI components 

- Centralized API layer 

# Database 

- Normalized schema 

- Foreign keys 

- Indexing 

- Soft deletes 

- Audit columns 

# **22. Folder Structure** 

# **Backend** 

src/ 

├── auth/ ├── users/ 

├── branches/ 

├── permissions/ 

├── dashboard/ 

├── leads/ 

├── telecalling/ 

├── counselors/ 

├── followups/ 

├── meetings/ 

├── admissions/ 

├── students/ 

├── payments/ 

├── documents/ 

├── communication/ 

├── reports/ 

├── settings/ 

├── audit/ 

├── common/ 

├── config/ └── database/ 

# **Frontend** 

src/ 

├── app/ 

├── components/ 

├── layouts/ 

├── modules/ 

├── hooks/ 

├── services/ 

├── store/ 

├── utils/ 

├── types/ 

└── styles/ 

# **23. Architecture Principles** 

- Modular design 

- Separation of concerns 

- Multi-tenant isolation 

- Permission-first security 

- API-first development 

- Stateless backend services 

- Reusable frontend components 

- Centralized configuration 

- Auditability 

- Future-ready scalability 

