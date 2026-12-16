# **DevOps & Deployment Guide (DDG)** 

# **Education CRM SaaS Platform** 

**Project Name:** Education CRM SaaS Platform 

**Version:** 1.0 

**Prepared By:** CrafZio 

**Status:** Draft 

**Date:** July 2026 

# **1. Purpose** 

This document defines the infrastructure, environments, CI/CD pipeline, deployment process, monitoring, backup, disaster recovery, logging, and operational practices for the Education CRM SaaS Platform. 

# **2. Deployment Objectives** 

- Reliable deployments 

- Zero or minimal downtime 

- Automated deployments 

- Rollback capability 

- Secure infrastructure 

- High availability 

- Easy scalability 

- Continuous monitoring 

# **3. Infrastructure Overview** 

Users 

│ 

▼ 

CloudFront (Optional CDN) 

│ 

▼ 

Application Load Balancer (ALB) 

│ 

▼ 

Nginx Reverse Proxy 

│ 

▼ 

NestJS Application 

│ 

┴ ┌─ ──────────────┐ 

▼ ▼ 

Redis        PostgreSQL (RDS) 

│ 

▼ 

BullMQ Queue 

│ 

▼ 

Amazon S3 

# **4. AWS Services** 

# **Compute** 

- EC2 

- Auto Scaling Group (Future) 

# **Database** 

- Amazon RDS PostgreSQL 

# **Cache** 

- Amazon ElastiCache Redis 

# **Storage** 

- Amazon S3 

# **Networking** 

- VPC 

- Public Subnet 

- Private Subnet 

- Security Groups 

- Internet Gateway 

- NAT Gateway (Production) 

# **Load Balancer** 

- Application Load Balancer 

# **DNS** 

- Route 53 

# **SSL** 

- AWS Certificate Manager (ACM) 

# **Email** 

- Amazon SES 

# **SMS** 

- Amazon SNS (or other SMS provider) 

# **Monitoring** 

- Amazon CloudWatch 

# **Secrets** 

- AWS Secrets Manager 

# **5. Environment Strategy** 

# **Local** 

Developer environment 

# **Development** 

Internal development server 

# **Testing** 

QA testing 

# **Staging** 

Production-like environment 

# **Production** 

Live users 

# **6. Environment Variables** 

Store in secure secrets management. 

Examples 

DATABASE_URL 

REDIS_URL 

JWT_SECRET 

JWT_REFRESH_SECRET 

AWS_ACCESS_KEY 

AWS_SECRET_KEY 

AWS_REGION 

S3_BUCKET 

SMTP_HOST 

SMTP_PORT 

SMTP_USER 

SMTP_PASSWORD 

WHATSAPP_API_KEY 

Never commit .env files to Git. 

# **7. CI/CD Pipeline** 

Developer 

↓ 

Git Push 

↓ 

GitHub 

↓ 

GitHub Actions ↓ Install Dependencies 

↓ 

Lint 

↓ 

Run Unit Tests 

↓ 

Run Integration Tests 

↓ 

Build Application 

↓ 

Build Docker Image 

↓ 

Push Docker Image 

↓ 

Deploy to Staging 

↓ 

Manual Approval 

↓ 

Deploy to Production 

# **8. Git Workflow** 

Branches 

main 

develop 

feature/* 

release/* 

hotfix/* 

Deployment 

- feature/* → Development 

- develop → Testing 

- release/* → Staging 

- main → Production 

# **9. Docker Strategy** 

# **Backend Container** 

Includes: 

- NestJS 

- Node.js Runtime 

- Prisma Client 

# **Frontend Container** 

Includes: 

- Next.js 

# **Worker Container** 

Includes: 

- BullMQ Worker 

- Notification Processing 

- Background Jobs 

# **10. Reverse Proxy** 

Use Nginx for: 

- SSL termination 

- Reverse proxy 

- Compression 

- Static file caching 

- Rate limiting 

# **11. Database Deployment** 

Use Prisma Migrations. 

Deployment Flow 

Build 

↓ 

Backup Database 

↓ 

Run Migrations 

↓ 

# Validate 

↓ 

Deploy 

Never modify production tables manually. 

# **12. File Storage** 

Store files in Amazon S3. 

Examples 

- Student Documents 

- Images 

- Receipts 

- Excel Files 

- PDF Reports 

Database stores only: 

- File URL 

- File Name 

- Metadata 

# **13. Background Jobs** 

Use BullMQ + Redis. 

Jobs 

- Notifications 

- WhatsApp 

- Email 

- SMS 

- Daily Reports 

- Monthly Reports 

- Cleanup Jobs 

# **14. Monitoring** 

Monitor 

- CPU 

- Memory 

- Disk 

- Database Connections 

- API Response Time 

- Queue Status 

- Failed Jobs 

- HTTP Errors 

Recommended Tools 

- CloudWatch 

- Grafana 

- Prometheus 

# **15. Logging** 

Application Logs 

- API Requests 

- API Errors 

- Authentication 

- Queue Jobs 

Audit Logs 

- Login 

- CRUD 

- Permission Changes 

- Settings Changes 

# Error Logs 

- Exceptions 

- Database Errors 

- Queue Failures 

# **16. Health Checks** 

Endpoints 

GET /health 

GET /health/database 

GET /health/redis 

GET /health/storage 

These endpoints should not expose sensitive information. 

# **17. Backup Strategy** 

Database 

- Daily automated backup 

- Point-in-time recovery 

Files 

- Versioned S3 bucket 

- Lifecycle rules 

Retention 

- Daily: 30 days 

- Weekly: 12 weeks 

- Monthly: 12 months 

# **18. Disaster Recovery** 

Recovery Plan 

1. Restore database 

2. Restore object storage if required 

3. Deploy application 

4. Validate health checks 

5. Resume traffic 

Target Objectives 

- Recovery Time Objective (RTO): Define based on business needs (e.g., under 4 hours). 

- Recovery Point Objective (RPO): Define based on backup frequency (e.g., under 15 minutes if point-in-time recovery is enabled). 

# **19. Security During Deployment** 

- HTTPS only 

- SSL certificates 

- Secrets Manager 

- IAM roles with least privilege 

- Security Groups 

- Private databases 

- No public database access 

# **20. Deployment Process** 

Developer 

↓ 

Pull Request 

↓ 

Code Review 

↓ 

Merge 

↓ 

CI Pipeline 

↓ 

Testing 

↓ 

Approval 

↓ 

Deploy 

↓ 

Smoke Test 

↓ 

Production 

# **21. Smoke Testing** 

Verify 

- Login 

- Dashboard 

- Lead Creation 

- Admission 

- Payment 

- Reports 

- Notifications 

# **22. Rollback Strategy** 

If deployment fails: 

1. Stop deployment 

2. Restore previous application version 

3. Restore database only if schema changes require it 

4. Validate health 

5. Resume traffic 

# **23. Scaling Strategy** 

# **Phase 1** 

- 1 EC2 

- 1 PostgreSQL 

- 1 Redis 

# Suitable for: 

- Up to approximately 10 organizations 

- Moderate daily users 

# **Phase 2** 

- Multiple EC2 instances 

- Load Balancer 

- Redis 

- Read Replica 

- Auto Scaling 

# Suitable for: 

- Growing SaaS deployments 

# **Phase 3** 

- Communication Service 

- Reporting Service 

- Notification Service 

- API Gateway 

Transition toward microservices if operational needs justify the added complexity. 

# **24. Production Checklist** 

Before Go Live 

- SSL configured 

- DNS configured 

- Database migrated 

- Redis connected 

- S3 configured 

- Secrets configured 

- Monitoring enabled 

- Backups enabled 

- Logging enabled 

- Health checks passing 

- Smoke tests completed 

- Rollback plan verified 

# **25. Maintenance Schedule** 

# Daily 

- Backup verification 

- Queue monitoring 

- Error log review 

# Weekly 

- Security updates 

- Performance review 

- Database health check 

# Monthly 

- Dependency updates 

- Backup restore test 

- Capacity planning 

- Cost optimization review 

# **26. Operational Responsibilities** 

# **Development Team** 

- New features 

- Bug fixes 

- Code reviews 

# **DevOps Team** 

- Infrastructure 

- CI/CD 

- Monitoring 

- Deployments 

# **QA Team** 

- Testing 

- Release verification 

# **Support Team** 

- Incident handling 

- User support 

- Issue tracking 

# **27. DevOps Toolchain** 

# **Category Tool** 

Source Control GitHub CI/CD GitHub Actions Containerization Docker Reverse Proxy Nginx Database PostgreSQL (RDS) Cache Redis Queue BullMQ Storage Amazon S3 Monitoring CloudWatch, Grafana, Prometheus 

# **Category** 

# **Tool** 

Logging CloudWatch Logs, Loki Error Tracking Sentry Secrets AWS Secrets Manager 

# **28. Infrastructure Evolution** 

# **Phase 1 – MVP** 

- Single EC2 

- PostgreSQL 

- Redis 

- S3 

- Docker 

# **Phase 2 – Production SaaS** 

- Application Load Balancer 

- Multiple EC2 instances 

- Auto Scaling 

- RDS Multi-AZ 

- ElastiCache 

- CloudFront 

# **Phase 3 – Enterprise Scale** 

- Kubernetes (EKS) if operational scale requires it 

- Microservices for selected domains 

- Event-driven architecture 

- Multi-region disaster recovery 

# **29. Final Deployment Architecture** 

Users 

│ 

▼ 

Route 53 

│ 

▼ 

CloudFront 

│ 

▼ 

Application Load Balancer 

│ 

▼ 

Nginx 

│ 

▼ 

NestJS API 

│ 

┴ ┌─ ─────────────┐ ▼ ▼ 

Redis                      PostgreSQL 

│ 

▼ 

BullMQ 

│ 

▼ 

Amazon S3 

