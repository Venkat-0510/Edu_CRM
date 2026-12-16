import { PrismaClient } from '../generated/prisma-client';

const prisma = new PrismaClient();

async function main() {
  const allLogs = await prisma.userActivityLog.findMany();
  console.log('Total activity logs in DB before cleanup:', allLogs.length);

  // Identify dummy logs containing dummy text
  const dummyLogs = allLogs.filter(
    (l) =>
      l.details.includes('#LD-2026-904') ||
      l.details.includes('Bangalore Branch operations team') ||
      l.details.includes('module access permissions matrix') ||
      (l.action === 'User Authentication' && l.details === 'Successfully logged into the CRM portal')
  );

  console.log('Found dummy logs to delete:', dummyLogs.length);

  if (dummyLogs.length > 0) {
    const ids = dummyLogs.map((d) => d.id);
    const result = await prisma.userActivityLog.deleteMany({
      where: { id: { in: ids } },
    });
    console.log('Deleted dummy logs count:', result.count);
  }

  const remaining = await prisma.userActivityLog.findMany();
  console.log('Remaining real activity logs in DB:', remaining.length);
}

main()
  .catch((e) => {
    console.error('Error during cleanup:', e);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
