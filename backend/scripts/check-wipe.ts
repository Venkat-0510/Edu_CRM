import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function check() {
  const users = await prisma.user.count();
  const orgs = await prisma.organization.count();
  const branches = await prisma.branch.count();
  const leads = await prisma.lead.count();

  console.log(`[Verification] Database table counts:`);
  console.log(`- Organizations: ${orgs}`);
  console.log(`- Branches: ${branches}`);
  console.log(`- Users: ${users}`);
  console.log(`- Leads: ${leads}`);

  await prisma.$disconnect();
}

check();
