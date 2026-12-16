**UI/UX Specification Document (UXS)**

**Education CRM SaaS Platform**

**Project Name:** Education CRM SaaS Platform

**Version:** 1.0

**Prepared By:** CrafZio

**Status:** Draft

**Date:** July 2026

**1\. Purpose**

This document defines the complete UI/UX structure of the CRM, including navigation, layouts, screen specifications, reusable components, user flows, forms, tables, and responsive behavior.

**2\. Design Principles**

- Clean and modern interface
- Minimal learning curve
- Consistent layouts
- Responsive design
- Fast navigation
- Accessibility support
- Reusable UI components
- Enterprise-grade dashboard

**3\. Target Devices**

**Desktop**

- Primary platform
- Full feature support

**Tablet**

- Responsive dashboard
- Responsive forms

**Mobile**

- Basic CRM operations
- Notifications
- Lead management
- Follow-ups

**4\. Design System**

**Colors**

**Primary**

- Blue

**Success**

- Green

**Warning**

- Orange

**Error**

- Red

**Neutral**

- Gray

**Typography**

Headings

- H1
- H2
- H3

Body

- Regular
- Medium
- Bold

**Border Radius**

- Small
- Medium
- Large

**Spacing**

8px grid system

**5\. Application Layout**

┌──────────────────────────────────────────────────────┐

│ Header │

├──────────────┬───────────────────────────────────────┤

│ Sidebar │ │

│ │ │

│ Navigation │ Main Content │

│ │ │

│ │ │

├──────────────┴───────────────────────────────────────┤

│ Footer │

└──────────────────────────────────────────────────────┘

**6\. Navigation Structure**

Login

↓

Dashboard

↓

Leads

↓

Telecalling

↓

Counselor

↓

Follow-ups

↓

Meetings

↓

Admissions

↓

Students

↓

Payments

↓

Documents

↓

Reports

↓

Settings

**7\. Sidebar Menu**

Dashboard

Lead Management

Telecalling

Counselor

Meetings

Follow-ups

Admissions

Students

Payments

Documents

Communication

Reports

User Management

Permission Management

Settings

Audit Logs

**8\. Header**

Contains

- Logo
- Organization
- Branch Selector
- Search Bar
- Notifications
- User Profile
- Settings
- Logout

**9\. Login Screen**

Components

- Logo
- Email
- Password
- Remember Me
- Login Button
- Forgot Password

Actions

- Login
- Reset Password

**10\. Dashboard Screen**

Widgets

- Total Leads
- Today's Leads
- Admissions
- Pending Follow-ups
- Fee Collection
- Revenue
- Notifications
- Tasks

Charts

- Lead Source
- Admission Trend
- Fee Collection
- Counselor Performance
- Monthly Admissions

Quick Actions

- Add Lead
- Schedule Follow-up
- Create Admission
- Collect Fee

**11\. Lead Module**

**Lead List**

Components

- Search
- Filters
- Status Tabs
- Table
- Pagination

Columns

- Lead ID
- Name
- Mobile
- Course
- Source
- Assigned User
- Status
- Follow-up Date
- Actions

Buttons

- Add
- Import
- Export
- Assign
- Transfer

**Lead Details**

Sections

- Basic Information
- Parent Information
- Academic Details
- CRM Information
- Timeline
- Call History
- Notes
- Documents

Tabs

- Overview
- Calls
- Follow-ups
- Counseling
- Activities

**12\. Telecalling Screen**

Dashboard

- Assigned Leads
- Pending Calls
- Today's Calls
- Missed Follow-ups

Lead Card

- Student Information
- Previous Calls
- Status
- Notes

Buttons

- Call
- WhatsApp
- Save Notes
- Schedule Follow-up
- Assign Counselor

**13\. Counselor Screen**

Sections

- Student Profile
- Counseling History
- Notes
- Meeting Schedule

Buttons

- Schedule Counseling
- Save Notes
- Convert Admission
- Reject Lead

**14\. Follow-up Screen**

Table

Columns

- Student
- Date
- Time
- Type
- Status
- Assigned User

Buttons

- Complete
- Reschedule
- Cancel

**15\. Meeting Screen**

Calendar View

List View

Meeting Details

Attendance

Notes

Buttons

- Schedule
- Edit
- Cancel
- Complete

**16\. Admission Screen**

Sections

Student Information

Course Details

Batch

Scholarship

Fee Details

Documents

Buttons

- Convert
- Save
- Print Admission Form
- Generate Admission Number

**17\. Student Screen**

Tabs

- Profile
- Admission
- Fees
- Documents
- Communication
- Timeline

Buttons

- Edit
- Print ID
- View History

**18\. Payment Screen**

Summary Cards

- Total Paid
- Pending
- Due Today

Payment Table

Columns

- Receipt Number
- Student
- Amount
- Method
- Date
- Status

Buttons

- Collect Fee
- Refund
- Print Receipt

**19\. Document Screen**

Table

- Document Name
- Student
- Upload Date
- Verification Status

Buttons

- Upload
- Preview
- Verify
- Reject
- Download

**20\. Communication Screen**

Tabs

- WhatsApp
- SMS
- Email
- History

Buttons

- Send
- Schedule
- Preview

**21\. Reports Screen**

Filters

- Date
- Branch
- Course
- Counselor
- Source

Charts

- Leads
- Admissions
- Revenue

Buttons

- Generate
- Export Excel
- Export PDF
- Print

**22\. User Management**

Table

- Name
- Email
- Mobile
- Branch
- Status

Buttons

- Add User
- Edit
- Reset Password
- Activate
- Deactivate

**23\. Permission Screen**

Layout

Permission Template

↓

Modules

↓

Permissions

↓

Save

Modules

- Dashboard
- Leads
- Admissions
- Payments
- Reports
- Settings

Permissions

- View
- Create
- Edit
- Delete
- Assign
- Export
- Approve

**24\. Settings Screen**

Tabs

- Organization
- Branch
- Courses
- Batches
- Lead Sources
- Fee Structure
- Notifications
- Integrations

**25\. Common Components**

- Data Table
- Search Box
- Filter Panel
- Pagination
- Date Picker
- Time Picker
- Dropdown
- Modal
- Drawer
- Tabs
- Accordion
- Cards
- Charts
- Badges
- Toast Notifications
- Breadcrumbs
- File Upload
- Avatar
- Status Chips
- Progress Bars

**26\. Form Standards**

Every form includes

- Required field indicator
- Inline validation
- Error messages
- Success message
- Auto Save (where applicable)
- Reset
- Cancel
- Save

**27\. Table Standards**

Every table supports

- Search
- Filter
- Sort
- Pagination
- Column Selection
- Export
- Bulk Selection
- Bulk Actions

**28\. Notification UI**

Types

- Success
- Warning
- Error
- Information

Delivery

- Toast
- Notification Center
- Email
- WhatsApp
- SMS

**29\. Responsive Behavior**

Desktop

- Full sidebar
- Multi-column layouts

Tablet

- Collapsible sidebar
- Responsive tables

Mobile

- Bottom navigation (if applicable)
- Single-column layouts
- Cards instead of wide tables

**30\. UX Guidelines**

- Maximum three clicks to reach any core module.
- Preserve filters and search when returning to a list.
- Use confirmation dialogs for destructive actions.
- Show loading states for API requests.
- Provide clear validation and error messages.
- Keep actions consistent across modules.
- Support keyboard navigation where practical.
- Display permission-based menus and actions only.

**31\. Screen Inventory**

| **Screen**    | **Description**       |
| ------------- | --------------------- |
| Login         | User authentication   |
| Dashboard     | KPI overview          |
| Lead List     | Lead management table |
| Lead Details  | Complete lead profile |
| Telecalling   | Call management       |
| Counselor     | Counseling workflow   |
| Follow-ups    | Follow-up scheduler   |
| Meetings      | Meeting management    |
| Admissions    | Admission processing  |
| Students      | Student records       |
| Payments      | Fee management        |
| Documents     | Document management   |
| Communication | WhatsApp/SMS/Email    |
| Reports       | Analytics and exports |
| Users         | User management       |
| Permissions   | Permission templates  |
| Settings      | System configuration  |
| Audit Logs    | User activity history |