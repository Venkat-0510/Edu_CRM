# Database Documentation & Migration Guide

This directory contains all the database schemas, seed data, migration history, and full PostgreSQL database backups for the **V-TECH Education CRM** platform.

---

## 📁 Directory Structure

```
database/
├── backup/
│   └── vtech_crm_full_backup.sql     # Complete PostgreSQL SQL dump (Schema + Data + Sequences)
├── schema/
│   ├── schema.prisma                  # Prisma ORM Schema file
│   └── schema.sql                     # Pure PostgreSQL DDL Schema file (Tables, Indexes, Foreign Keys)
├── migrations/                        # Historical Prisma SQL migrations
│   ├── 20260717045309_init/
│   ├── 20260717055341_add_user/
│   ├── 20260717070711_add_missing_branch_fields/
│   └── 20260717074443_add_branch_settings_json/
└── seed/
    ├── seed.ts                        # TypeScript Prisma seed script
    └── seed_data.sql                  # PostgreSQL INSERT statements for pre-populated data
```

---

## 🚀 How to Restore the Database on a New Machine

Choose one of the following methods to setup or migrate the database:

### Option 1: Quick Restore from Full SQL Backup (Recommended)

1. Open PostgreSQL (via psql or pgAdmin 4).
2. Create a new empty database named `vtech_crm`:
   ```sql
   CREATE DATABASE vtech_crm;
   ```
3. Run the restore command using `psql`:
   ```bash
   psql -U postgres -d vtech_crm -f ./backup/vtech_crm_full_backup.sql
   ```
   *(Or import `./backup/vtech_crm_full_backup.sql` directly using pgAdmin 4 Query Tool / Restore).*

---

### Option 2: Migrate using Prisma CLI (For Developers)

1. Navigate to the `backend/` folder:
   ```bash
   cd backend
   ```
2. Configure your `.env` file with your PostgreSQL connection string:
   ```env
   DATABASE_URL="postgresql://postgres:your_password@localhost:5432/vtech_crm?schema=public"
   ```
3. Run Prisma migrations to construct the database schema:
   ```bash
   npx prisma migrate dev --name init
   ```
4. Seed default initial data:
   ```bash
   npx prisma db seed
   ```

---

## 🔑 Default Super Admin Login Credentials

Once restored, you can log into the CRM using:
- **URL**: `http://localhost:3000`
- **Email**: `admin@vtech.com`
- **Password**: `adminpassword`
