# Backend Folder Structure (NestJS)

```text
backend/
├── src/
│   │
│   ├── main.ts
│   ├── app.module.ts
│   │
│   ├── config/
│   │   ├── app.config.ts
│   │   ├── configuration.ts
│   │   ├── database.config.ts
│   │   ├── redis.config.ts
│   │   ├── jwt.config.ts
│   │   ├── aws.config.ts
│   │   ├── mail.config.ts
│   │   ├── sms.config.ts
│   │   ├── whatsapp.config.ts
│   │   ├── cors.config.ts
│   │   ├── swagger.config.ts
│   │   └── index.ts
│   │
│   ├── common/
│   │   ├── constants/
│   │   ├── decorators/
│   │   ├── dto/
│   │   ├── entities/
│   │   ├── enums/
│   │   ├── exceptions/
│   │   ├── filters/
│   │   ├── guards/
│   │   ├── interceptors/
│   │   ├── interfaces/
│   │   ├── middleware/
│   │   ├── pipes/
│   │   ├── serializers/
│   │   ├── transformers/
│   │   ├── types/
│   │   ├── utils/
│   │   ├── validators/
│   │   ├── helpers/
│   │   ├── responses/
│   │   ├── pagination/
│   │   ├── audit/
│   │   ├── logger/
│   │   └── cache/
│   │
│   ├── database/
│   │   ├── database.module.ts
│   │   ├── prisma.module.ts
│   │   ├── prisma.service.ts
│   │   ├── repositories/
│   │   └── seeders/
│   │
│   ├── storage/
│   │   ├── storage.module.ts
│   │   ├── storage.service.ts
│   │   ├── s3.service.ts
│   │   └── local-storage.service.ts
│   │
│   ├── queues/
│   │   ├── queue.module.ts
│   │   ├── email/
│   │   ├── sms/
│   │   ├── whatsapp/
│   │   ├── notification/
│   │   ├── reports/
│   │   └── exports/
│   │
│   ├── cron/
│   │   ├── cron.module.ts
│   │   ├── followup.scheduler.ts
│   │   ├── payment.scheduler.ts
│   │   ├── reminder.scheduler.ts
│   │   ├── report.scheduler.ts
│   │   ├── cleanup.scheduler.ts
│   │   └── backup.scheduler.ts
│   │
│   ├── websocket/
│   │   ├── websocket.module.ts
│   │   ├── notification.gateway.ts
│   │   ├── dashboard.gateway.ts
│   │   └── chat.gateway.ts
│   │
│   ├── modules/
│   │
│   │   ├── core/
│   │   │   ├── auth/
│   │   │   ├── organizations/
│   │   │   ├── branches/
│   │   │   ├── users/
│   │   │   ├── permissions/
│   │   │   ├── dashboard/
│   │   │   └── profile/
│   │   │
│   │   ├── masters/
│   │   │   ├── courses/
│   │   │   ├── batches/
│   │   │   ├── departments/
│   │   │   ├── fee-structure/
│   │   │   ├── lead-sources/
│   │   │   ├── templates/
│   │   │   ├── holidays/
│   │   │   └── academic-years/
│   │   │
│   │   ├── crm/
│   │   │   ├── lead-management/
│   │   │   ├── telecalling/
│   │   │   ├── counselor/
│   │   │   ├── followups/
│   │   │   ├── meetings/
│   │   │   ├── admissions/
│   │   │   ├── students/
│   │   │   ├── documents/
│   │   │   ├── communication/
│   │   │   └── timeline/
│   │   │
│   │   ├── finance/
│   │   │   ├── payments/
│   │   │   ├── receipts/
│   │   │   ├── refunds/
│   │   │   ├── scholarships/
│   │   │   ├── discounts/
│   │   │   └── accounting/
│   │   │
│   │   ├── reporting/
│   │   │   ├── reports/
│   │   │   ├── analytics/
│   │   │   ├── exports/
│   │   │   └── audit-logs/
│   │   │
│   │   ├── communication/
│   │   │   ├── notifications/
│   │   │   ├── email/
│   │   │   ├── sms/
│   │   │   ├── whatsapp/
│   │   │   └── templates/
│   │   │
│   │   └── system/
│   │       ├── settings/
│   │       ├── activity-logs/
│   │       ├── health/
│   │       ├── backups/
│   │       ├── imports/
│   │       └── exports/
│   │
│   └── shared/
│       ├── mail/
│       ├── sms/
│       ├── whatsapp/
│       ├── pdf/
│       ├── excel/
│       ├── csv/
│       ├── barcode/
│       ├── qr-code/
│       └── encryption/
│
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   ├── seed.ts
│   └── README.md
│
├── test/
│   ├── unit/
│   ├── integration/
│   ├── e2e/
│   ├── fixtures/
│   └── mocks/
│
├── scripts/
│   ├── backup.sh
│   ├── restore.sh
│   ├── deploy.sh
│   ├── migrate.sh
│   └── seed.sh
│
├── uploads/                  # Only for local development
│
├── logs/                     # Local logs only
│
├── .env
├── .env.example
├── .gitignore
├── .prettierrc
├── .eslintrc.js
├── nest-cli.json
├── tsconfig.json
├── tsconfig.build.json
├── package.json
├── package-lock.json
├── Dockerfile
├── docker-compose.yml
├── README.md
└── LICENSE
```

## Module Structure (Every Module)

Every module inside `src/modules/*` follows this standard layout.

Example for `core/auth`:

```text
auth/
├── controllers/
├── services/
├── repositories/
├── dto/
├── entities/
├── interfaces/
├── validators/
├── guards/
├── events/
├── listeners/
├── mappers/
├── constants/
├── auth.module.ts
└── tests/
```
