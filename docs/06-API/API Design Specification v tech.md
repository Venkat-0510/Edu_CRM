**API Design Specification (ADS) Education CRM SaaS Platform** 

**Version:** 1.0 

**API Version:** v1 

**Protocol:** HTTPS 

**Architecture:** REST API 

**Authentication:** JWT + Refresh Token 

**Content Type:** application/json 

**Prepared By:** CrafZio 

# **1. API Standards** 

# **Base URL** 

Development 

https://dev-api.crm.com/api/v1 

Staging 

https://staging-api.crm.com/api/v1 

Production 

https://api.crm.com/api/v1 

# **Request Format** 

{ 

"field": "value" 

} 

# **Success Response** 

{ 

"success": true, 

"message": "Success", 

"data": {} 

} 

# **Error Response** 

{ 

"success": false, 

"message": "Validation Failed", 

"errors": [ 

{ 

"field": "email", 

"message": "Email already exists" 

} 

] 

} 

# **2. Authentication APIs** 

# **Login** 

POST /auth/login 

Request 

{ 

"email": "", 

"password": "" 

} 

Response 

{ 

"accessToken": "", 

"refreshToken": "", 

"user": {} 

} 

# **Refresh Token** 

POST /auth/refresh-token 

# **Logout** 

POST /auth/logout 

# **Change Password** 

POST /auth/change-password 

# **Forgot Password** 

POST /auth/forgot-password 

# **Reset Password** 

POST /auth/reset-password 

# **3. Organization APIs** 

GET    /organizations 

GET    /organizations/{id} 

POST   /organizations 

PUT    /organizations/{id} 

DELETE /organizations/{id} 

# **4. Branch APIs** 

GET    /branches 

GET    /branches/{id} 

POST   /branches 

PUT    /branches/{id} 

DELETE /branches/{id} 

# **5. User APIs** 

GET    /users 

- GET    /users/{id} 

POST   /users 

PUT    /users/{id} 

DELETE /users/{id} 

Additional APIs POST /users/{id}/activate 

POST /users/{id}/deactivate 

POST /users/{id}/reset-password 

POST /users/{id}/permissions 

# **6. Permission APIs** 

GET    /permissions 

GET    /permission-templates 

POST   /permission-templates 

PUT    /permission-templates/{id} 

DELETE /permission-templates/{id} 

POST   /users/{id}/permissions 

GET    /users/{id}/permissions 

# **7. Dashboard APIs** 

GET /dashboard 

GET /dashboard/kpi 

GET /dashboard/charts 

GET /dashboard/notifications 

# **8. Lead APIs** 

GET    /leads 

GET    /leads/{id} 

POST   /leads 

PUT    /leads/{id} 

DELETE /leads/{id} Additional APIs POST /leads/import 

GET /leads/export 

POST /leads/{id}/assign 

POST /leads/{id}/transfer 

POST /leads/{id}/duplicate-check 

GET /leads/{id}/timeline 

# **9. Telecalling APIs** 

GET /telecalling/leads 

POST /telecalling/call 

POST /telecalling/status 

POST /telecalling/followup 

POST /telecalling/assign-counselor 

GET /telecalling/history 

# **10. Counselor APIs** 

GET /counselor/leads 

GET /counselor/{id} 

POST /counselor/session 

PUT /counselor/session/{id} 

POST /counselor/convert 

POST /counselor/reject 

# **11. Follow-up APIs** 

GET /followups 

POST /followups 

PUT /followups/{id} 

DELETE /followups/{id} 

# POST /followups/{id}/complete 

# **12. Meeting APIs** 

GET /meetings 

POST /meetings 

PUT /meetings/{id} 

DELETE /meetings/{id} 

POST /meetings/{id}/attendance 

# **13. Admission APIs** 

GET /admissions 

GET /admissions/{id} 

POST /admissions 

PUT /admissions/{id} 

DELETE /admissions/{id} Additional APIs POST /admissions/convert 

POST /admissions/generate-number 

POST /admissions/approve 

POST /admissions/cancel 

# **14. Student APIs** 

GET /students 

GET /students/{id} 

PUT /students/{id} 

GET /students/{id}/profile 

GET /students/{id}/history 

# **15. Payment APIs** 

GET /payments 

POST /payments 

PUT /payments/{id} 

GET /payments/{id} Additional APIs 

POST /payments/refund 

POST /payments/installment 

POST /payments/receipt 

GET /payments/outstanding 

# **16. Document APIs** 

GET /documents 

POST /documents/upload 

GET /documents/{id} 

DELETE /documents/{id} 

Additional APIs 

POST /documents/verify 

POST /documents/reject 

# **17. Communication APIs** 

POST /communication/whatsapp 

POST /communication/sms 

POST /communication/email 

GET /communication/history 

# **18. Notification APIs** 

GET /notifications 

POST /notifications/read 

POST /notifications/read-all 

# **19. Report APIs** 

GET /reports/leads 

GET /reports/admissions 

GET /reports/payments 

GET /reports/counselor 

GET /reports/users 

GET /reports/dashboard 

Export 

GET /reports/export/excel 

GET /reports/export/pdf 

# **20. Settings APIs** 

GET /settings 

PUT /settings 

GET /courses 

POST /courses 

PUT /courses/{id} 

DELETE /courses/{id} 

GET /batches 

POST /batches 

PUT /batches/{id} 

DELETE /batches/{id} 

# **21. Audit APIs** 

GET /audit-logs 

GET /audit-logs/{id} 

# **22. Common Query Parameters** 

Pagination 

?page=1 

&limit=20 Sorting ?sort=created_at 

&order=desc Searching ?search=darshan Filtering ?status=active 

&branch_id=10 

&course_id=5 

&from_date=2026-01-01 

&to_date=2026-01-31 

# **23. HTTP Status Codes** 

# **Code Meaning** 

- 200 Success 

- 201 Created 

- 204 No Content 

- 400 Bad Request 

- 401 Unauthorized 

- 403 Forbidden 

- 404 Not Found 

- 409 Conflict 

- 422 Validation Error 

- 429 Too Many Requests 

- 500 Internal Server Error 

# **24. Validation Rules** 

Examples: 

- Email must be unique. 

- Mobile number must be unique within an organization. 

- Admission number is auto-generated. 

- Student code is unique. 

- Required fields cannot be empty. 

- File upload size and type must be validated. 

- Organization and branch access must be checked on every request. 

# **25. Security** 

- JWT authentication 

- Refresh tokens 

- Password hashing (bcrypt/Argon2) 

- HTTPS only 

- Role/permission middleware 

- Rate limiting 

- Input validation 

- SQL injection protection 

- XSS protection 

- CSRF protection (if applicable) 

# **26. API Versioning** 

Current version: 

/api/v1/ 

Future versions: 

/api/v2/ 

/api/v3/ 

Versioning strategy ensures backward compatibility. 

# **27. API Documentation** 

The API should be self-documented using **OpenAPI (Swagger)** . 

Recommended endpoints: 

/api/docs 

/api/openapi.json 

Developers should be able to: 

- View endpoints 

- Test requests 

- Review request/response schemas 

- Understand authentication requirements 

- See validation rules and error codes 

# **28. API Design Principles** 

- RESTful resource naming 

- Stateless requests 

- Consistent JSON responses 

- Standard HTTP methods 

- Idempotent PUT and DELETE 

- Pagination for list endpoints 

- Filtering and sorting support 

- Centralized error handling 

- Permission checks on every endpoint 

- Audit logging for create, update, delete, approve, and permission changes 

