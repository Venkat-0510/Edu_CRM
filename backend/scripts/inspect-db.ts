import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function inspect() {
  console.log('--- Inspecting PostgreSQL database ---');

  const orgs = await prisma.organization.findMany();
  console.log('Organizations in DB:', JSON.stringify(orgs, null, 2));

  const branches = await prisma.branch.findMany();
  console.log('Branches in DB:', JSON.stringify(branches, null, 2));

  const users = await prisma.user.findMany({ select: { id: true, email: true, firstName: true, lastName: true, organizationId: true, designation: true } });
  console.log('Users in DB:', JSON.stringify(users, null, 2));

  const leads = await prisma.lead.findMany();
  console.log('Leads count in DB:', leads.length);

  await prisma.$disconnect();
}

inspect();
