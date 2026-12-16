# Frontend Folder Structure (Next.js)

```text
frontend/
│
├── public/
│   ├── images/
│   ├── icons/
│   ├── logos/
│   ├── fonts/
│   └── favicon.ico
│
├── src/
│   │
│   ├── app/
│   │   ├── (auth)/
│   │   ├── (dashboard)/
│   │   ├── api/
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   ├── loading.tsx
│   │   ├── not-found.tsx
│   │   ├── error.tsx
│   │   └── page.tsx
│   │
│   ├── layouts/
│   │   ├── dashboard-layout/
│   │   ├── auth-layout/
│   │   └── blank-layout/
│   │
│   ├── modules/
│   │
│   │   ├── core/
│   │   │   ├── auth/
│   │   │   ├── dashboard/
│   │   │   ├── users/
│   │   │   ├── permissions/
│   │   │   ├── branches/
│   │   │   └── profile/
│   │   │
│   │   ├── masters/
│   │   │   ├── courses/
│   │   │   ├── batches/
│   │   │   ├── fee-structure/
│   │   │   ├── lead-sources/
│   │   │   └── templates/
│   │   │
│   │   ├── crm/
│   │   │   ├── leads/
│   │   │   ├── telecalling/
│   │   │   ├── counselor/
│   │   │   ├── followups/
│   │   │   ├── meetings/
│   │   │   ├── admissions/
│   │   │   ├── students/
│   │   │   ├── documents/
│   │   │   └── communication/
│   │   │
│   │   ├── finance/
│   │   │   ├── payments/
│   │   │   ├── receipts/
│   │   │   ├── refunds/
│   │   │   └── scholarships/
│   │   │
│   │   ├── reporting/
│   │   │   ├── reports/
│   │   │   ├── analytics/
│   │   │   └── audit/
│   │   │
│   │   └── system/
│   │       ├── settings/
│   │       ├── notifications/
│   │       └── health/
│   │
│   ├── components/
│   │   ├── ui/
│   │   ├── common/
│   │   ├── forms/
│   │   ├── tables/
│   │   ├── charts/
│   │   ├── cards/
│   │   ├── dialogs/
│   │   ├── navigation/
│   │   ├── layout/
│   │   ├── upload/
│   │   └── loaders/
│   │
│   ├── hooks/
│   ├── services/
│   ├── store/
│   ├── contexts/
│   ├── providers/
│   ├── lib/
│   ├── utils/
│   ├── constants/
│   ├── types/
│   ├── styles/
│   └── assets/
│
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
│
├── middleware.ts
├── next.config.ts
├── tsconfig.json
├── package.json
├── Dockerfile
├── .env.local
├── .env.example
└── README.md
```

## Module Structure (Every Module)

Each module inside `src/modules/*` follows a consistent internal structure.

Example for `crm/leads`:

```text
leads/
├── components/
├── hooks/
├── services/
├── api/
├── schemas/
├── types/
├── constants/
├── utils/
├── store/
├── pages/
└── index.ts
```
