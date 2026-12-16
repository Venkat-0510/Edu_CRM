import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function clearAllLeads() {
  console.log('--- Clearing all leads and lead-related communications from database ---');

  const msgRes = await prisma.whatsAppMessage.deleteMany({});
  console.log(`Deleted ${msgRes.count} WhatsApp messages.`);

  const logRes = await prisma.webhookLog.deleteMany({});
  console.log(`Deleted ${logRes.count} webhook logs.`);

  const occRes = await prisma.leadOccurrence.deleteMany({});
  console.log(`Deleted ${occRes.count} lead occurrences.`);

  const auditRes = await prisma.leadAuditLog.deleteMany({});
  console.log(`Deleted ${auditRes.count} lead audit logs.`);

  const leadRes = await prisma.lead.deleteMany({});
  console.log(`Deleted ${leadRes.count} primary leads.`);

  await prisma.$disconnect();
  console.log('--- All leads and lead-related data successfully removed from database ---');
}

clearAllLeads().catch((e) => {
  console.error('Error clearing leads:', e);
  process.exit(1);
});

