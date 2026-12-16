import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function wipeDatabase() {
  console.log('Starting full database cleanup/wipe...');
  
  try {
    const tableNames = [
      'webhook_logs',
      'lead_sources',
      'integrations',
      'api_keys',
      'crafzio_audit_logs',
      'crafzio_settings',
      'subscriptions',
      'subscription_plans',
      'lead_audit_logs',
      'lead_occurrences',
      'leads',
      'master_records',
      'whatsapp_messages',
      'branch_integrations',
      'permission_templates',
      'permissions',
      'system_modules',
      'user_documents',
      'user_activity_logs',
      'user_sessions',
      'users',
      'branches',
      'organizations',
    ];

    for (const table of tableNames) {
      await prisma.$executeRawUnsafe(`TRUNCATE TABLE "${table}" CASCADE;`);
      console.log(`Truncated table: ${table}`);
    }

    console.log('All database tables successfully wiped!');
  } catch (error) {
    console.error('Error wiping database:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

wipeDatabase();
