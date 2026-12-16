# **Database Design Document (DDD)** 

# **Education CRM SaaS Platform** 

**Project Name:** Education CRM SaaS Platform 

**Version:** 1.0 

**Prepared By:** CrafZio 

**Status:** Draft 

**Date:** July 2026 

# **1. Purpose** 

This document defines the complete database architecture for the Education CRM SaaS Platform, including entities, relationships, naming standards, constraints, indexes, audit fields, and data isolation strategy. 

# **2. Database Technology** 

**Database:** PostgreSQL 

# **Why PostgreSQL** 

- ACID transactions 

- High reliability 

- Excellent relational modeling 

- JSONB support 

- Indexing and partitioning 

- Strong support for reporting 

- Enterprise scalability 

# **3. Database Architecture** 

Education CRM Database 

│ 

- ├── Master Tables 

├── User Management 

├── CRM Modules 

├── Finance Modules 

├── Reports 

├── Audit Logs 

└── Settings 

One PostgreSQL database. 

Every record belongs to: 

- Organization 

- Branch 

# **4. Multi-Tenant Strategy** 

Every business table contains: 

organization_id 

branch_id 

Every API request automatically filters records using these fields. Benefits: 

- Complete branch isolation 

- Secure multi-tenant architecture 

- Easy reporting within an organization 

# **5. Common Columns** 

Every table includes: 

id (UUID) 

organization_id 

branch_id 

created_by 

updated_by 

created_at 

updated_at 

deleted_at 

status 

is_active 

# **6. Master Tables** 

# **Organizations** 

Purpose 

Stores institute/company information. 

# Fields 

- id 

- organization_name 

- organization_code 

- email 

- phone 

- website 

- address 

- city 

- state 

- country 

- pincode 

- gst_number 

- logo 

- timezone 

- status 

# **Branches** 

# Purpose 

Stores branch information. 

# Fields 

- id 

- organization_id 

- branch_name 

- branch_code 

- address 

- city 

- state 

- pincode 

- phone 

- email 

- manager_name 

- status 

# **Courses** 

Fields 

- id 

- organization_id 

- course_name 

- course_code 

- duration 

- fee 

- description 

- status 

# **Batches** 

# Fields 

- id 

- course_id 

- batch_name 

- batch_code 

- start_date 

- end_date 

- batch_capacity 

- status 

# **Lead Sources** 

# Fields 

- id 

- source_name 

- description 

- status 

# **7. User Management Tables** 

# **Users** 

# Fields 

- id 

- organization_id 

- branch_id 

- employee_code 

- first_name 

- last_name 

- mobile 

- email 

- password_hash 

- designation 

- joining_date 

- profile_photo 

- last_login 

- status 

# **Permission Templates** 

# Fields 

- id 

- template_name 

- description 

- status 

# **Permissions** 

# Fields 

- id 

- module 

- action 

- description 

# **User Permissions** 

# Fields 

- id 

- user_id 

- permission_id 

- allowed 

# **8. CRM Tables** 

# **Leads** 

# Fields 

- id 

- lead_number 

- first_name 

- last_name 

- gender 

- dob 

- mobile 

- whatsapp 

- email 

- father_name 

- mother_name 

- guardian_mobile 

- address 

- city 

- state 

- pincode 

- qualification 

- passing_year 

- percentage 

- interested_course_id 

- preferred_branch_id 

- preferred_batch_id 

- lead_source_id 

- campaign_name 

- assigned_user_id 

- counselor_id 

- lead_status 

- priority 

- remarks 

# **Lead Activities** 

# Fields 

- id 

- lead_id 

- activity_type 

- activity_date 

- activity_time 

- notes 

- created_by 

# **Calls** 

# Fields 

- id 

- lead_id 

- telecaller_id 

- call_date 

- call_time 

- duration 

- call_status 

- discussion_summary 

- next_followup_date 

# **Follow-ups** 

# Fields 

- id 

- lead_id 

- user_id 

- followup_date 

- followup_time 

- followup_type 

- status 

- remarks 

# **Counseling** 

# Fields 

- id 

- lead_id 

- counselor_id 

- counseling_date 

- counseling_type 

- recommended_course 

- scholarship 

- notes 

- status 

# **Meetings** 

# Fields 

- id 

- lead_id 

- counselor_id 

- meeting_type 

- meeting_date 

- meeting_time 

- meeting_link 

- location 

- attendance 

- notes 

# **9. Admission Tables** 

# **Admissions** 

# Fields 

- id 

- admission_number 

- student_id 

- lead_id 

- course_id 

- batch_id 

- admission_date 

- admission_status 

- scholarship 

- discount 

- total_fee 

- paid_amount 

- due_amount 

- approved_by 

# **Students** 

# Fields 

- id 

- admission_id 

- student_code 

- roll_number 

- first_name 

- last_name 

- gender 

- dob 

- mobile 

- email 

- address 

- father_name 

- mother_name 

- aadhaar_number 

- pan_number 

- abc_id 

- category 

- caste 

- blood_group 

- status 

# **10. Finance Tables** 

# **Fee Structure** 

# Fields 

- id 

- course_id 

- fee_type 

- amount 

- due_days 

- installment_order 

# **Payments** 

# Fields 

- id 

- student_id 

- admission_id 

- receipt_number 

- payment_date 

- payment_method 

- transaction_id 

- amount 

- discount 

- scholarship 

- balance 

- payment_status 

- collected_by 

# **Refunds** 

# Fields 

- id 

- payment_id 

- refund_date 

- refund_amount 

- refund_reason 

- approved_by 

# **11. Document Tables** 

# **Student Documents** 

# Fields 

- id 

- student_id 

- admission_id 

- document_type 

- file_name 

- file_path 

- file_size 

- mime_type 

- verification_status 

- verified_by 

- verified_at 

- remarks 

# **12. Communication Tables** 

# **Notifications** 

Fields 

- id 

- user_id 

- notification_type 

- title 

- message 

- status 

- sent_at 

- read_at 

# **Communication History** 

Fields 

- id 

- student_id 

- communication_type 

- template_name 

- subject 

- message 

- sent_by 

- sent_at 

- delivery_status 

# **13. Reporting Tables** 

No dedicated reporting tables initially. 

Reports are generated from: 

- Leads 

- Admissions 

- Students 

- Payments 

- Users 

- Follow-ups 

If performance requires it later, materialized views or reporting tables can be introduced. 

# **14. Audit Tables** 

# **Audit Logs** 

Fields 

- id 

- user_id 

- module 

- record_id 

- action 

- previous_data 

- new_data 

- ip_address 

- user_agent 

- created_at 

# **15. Settings Tables** 

# **Settings** 

Fields 

- id 

- category 

- key 

- value 

- description 

# **16. Entity Relationships** 

Organization 

│ 

├── Branch 

│      │ 

│      ├── Users 

│      ├── Leads 

│      ├── Courses │      ├── Batches │ ├── Lead │      │ │      ├── Calls │      ├── Follow-ups │      ├── Counseling │      ├── Meetings │      └── Admission │ 

├── Admission 

│      │ │      ├── Student 

│      ├── Payments 

│      ├── Documents 

│      └── Communication 

# **17. Indexing Strategy** 

Create indexes for: 

- organization_id 

- branch_id 

- lead_number 

- admission_number 

- student_code 

- mobile 

- email 

- receipt_number 

- created_at 

- followup_date 

- payment_date 

Use composite indexes such as: 

- (organization_id, branch_id) 

- (organization_id, lead_status) 

- (branch_id, admission_status) 

# **18. Constraints** 

- UUID primary keys 

- Foreign key constraints 

- Unique lead numbers 

- Unique admission numbers 

- Unique student codes 

- Unique receipt numbers 

- Required foreign keys for related entities 

# **19. Naming Standards** 

- Table names: plural (users, leads, payments) 

- Columns: snake_case 

- Primary key: id 

- Foreign keys: <table>_id 

- Timestamps: created_at, updated_at 

# **20. Database Versioning** 

- Schema changes managed through migrations. 

- Every migration is version-controlled. 

- No manual production schema changes. 

# **Final Database Plan** 

# **Core (12 Tables)** 

1. organizations 

2. branches 

3. users 

4. user_profiles 

5. permission_templates 

6. permissions 

7. template_permissions 

8. user_permissions 

9. user_sessions 

10. notifications 

11. settings 

12. audit_logs 

# **Masters (10 Tables)** 

13. courses 

14. course_specializations 

15. departments 

16. academic_years 

17. batches 

18. fee_structures 

19. fee_structure_items 

20. lead_sources 

21. communication_templates 

22. holidays 

# **CRM (12 Tables)** 

23. leads 

24. lead_guardians 

25. lead_addresses 

26. lead_assignments 

27. lead_notes 

28. lead_timeline 

29. lead_tags 

30. telecalling_logs 

31. followups 

32. counselor_sessions 

33. meetings 

34. meeting_attendees 

# **Admission (8 Tables)** 

35. admissions 

36. admission_history 

37. students 

38. student_guardians 

39. student_addresses 

40. student_academic_history 

41. student_documents 

42. document_verifications 

# **Finance (8 Tables)** 

43. student_fees 

44. payment_plans 

45. fee_installments 

46. payments 

47. payment_receipts 

48. refunds 

49. scholarships 

50. discounts 

# **Communication (5 Tables)** 

51. emails 

52. sms_logs 

53. whatsapp_logs 

54. communication_logs 

55. notification_logs 

# **Reports (3 Tables)** 

56. report_exports 

57. dashboard_widgets 

58. saved_filters 

# **System (7 Tables)** 

59. file_uploads 

60. imports 

61. exports 

62. api_logs 

63. cron_jobs 

64. backup_logs 

65. activity_logs 

