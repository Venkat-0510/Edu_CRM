For your CRM, I recommend creating it in **three levels** . 

- **Level 1:** High-Level Business ER Diagram (easy to understand) 

- **Level 2:** Module-wise ER Diagrams 

- **Level 3:** Detailed Database ER Diagram (all tables, PKs, FKs, cardinality) 

This sequence helps validate the design before implementation. 

# **Level 1 – High-Level ER Diagram** 

PLATFORM │ │ 1:N ▼ ORGANIZATIONS │ │ 1:N ▼ BRANCHES │ ┌──────────────┼──────────────┐ │              │              │ │              │              │ 1:N            1:N            1:N ▼ ▼ ▼ USERS         COURSES        LEAD SOURCES │              │ │              │ │              ▼ │          BATCHES │ │ ▼ LEADS 



<!-- Start of picture text -->
                │<br>      ┌─────────┼──────────┬──────────┬──────────┐<br>      │         │          │          │          │<br>▼ ▼ ▼ ▼ ▼<br><!-- End of picture text -->

CALLS   FOLLOWUPS  COUNSELING  MEETINGS  LEAD ACTIVITIES 



<!-- Start of picture text -->
                                        │<br>▼<br>                                   ADMISSIONS<br>                                        │<br>                       ┌────────────────┼──────────────┐<br>                       │                │              │<br>▼ ▼ ▼<br>                    STUDENTS       PAYMENTS      DOCUMENTS<br>                       │                │              │<br>                       └──────────┬─────┘<br>▼<br>                         COMMUNICATIONS<br><!-- End of picture text -->

USERS 

│ ├── AUDIT LOGS 

├── NOTIFICATIONS 

└── SETTINGS 

# **Business Workflow Relationship** 

Lead 

↓ 

Telecalling 

↓ 

Follow-up 

↓ 

Counseling 

↓ 

Meeting 

↓ 

Admission 

↓ 

Student 

↓ 

Payments 

↓ 

Documents 

↓ 

Completed 

# **Organization Hierarchy** 

Platform 

│ └───────────────┐ │ Organization │ ┴ ┌───────── ──────────┐ │ │ Branch A                              Branch B │                                              │ │ │ Users Users │ │ │                                             │ CRM Data                        CRM Data 

Each branch has completely isolated CRM data. 

# **User Relationship** 

Branch │ ├──────── Users │ ├──────── Permission Template │ └──────── User Permissions 

**Lead Relationship** 

Lead 

│ 

├── Call History 

├── Follow-ups 

├── Counseling 

├── Meetings 

├── Notes 

├── Activities 

└── Admission 

# **Admission Relationship** 

Admission 

│ 

├── Student 

├── Fee Structure 

- ├── Payments 

- ├── Documents 

└── Communication History 

# **Finance Relationship** 

Student 

│ 

└── Admission 

│ 

- ├── Payment 

├── Installments 

├── Refunds 

└── Receipts 

# **Document Relationship** 

Student 

│ 

└── Documents 

├── Aadhaar 

├── SSLC 

├── PUC 

├── Degree 

├── TC 

├── Photo 

└── Signature 

# **Communication Relationship** 

Student 

│ 

- ├── WhatsApp 

├── SMS 

- ├── Email 

└── Notification History 

# **Permission Relationship** 

Permission Template 

│ 

- ├── Dashboard 

├── Leads 

├── Telecalling 

├── Counselor 

├── Admission 

├── Student 

├── Payment 

├── Documents 

├── Reports 

└── Settings 

│ 

▼ 

User Permission 

│ 

▼ 

Users 

# **Master Data Relationship** 

Organization 

│ 

├── Branches 

├── Courses 

├── Batches 

├── Lead Sources 

├── Fee Structures 

├── Settings 

# └── Users 

# **Core Database Relationships (Cardinality)** 

|**Parent Table**|**Child Table**|**Relatonship**|
|---|---|---|
|Organizaton|Branch|1 : N|
|Organizaton|Users|1 : N|
|Branch|Users|1 : N|
|Branch|Leads|1 : N|
|Course|Batch|1 : N|
|Lead|Calls|1 : N|
|Lead|Follow-ups|1 : N|
|Lead|Counseling|1 : N|
|Lead|Meetngs|1 : N|
|Lead|Actvites|1 : N|
|Lead|Admission|1 : 1|
|Admission|Student|1 : 1|
|Student|Payments|1 : N|
|Student|Documents|1 : N|
|Student|Communicatons|1 : N|
|User|Audit Logs|1 : N|
|User|Notfcatons|1 : N|
|Permission Template|User Permissions|1 : N|
|User|User Permissions|1 : N|



