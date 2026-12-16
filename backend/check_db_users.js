const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.findMany({
    where: { deletedAt: null },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      designation: true,
      status: true,
      branchId: true,
      branch: { select: { branchName: true } },
      permissionTemplate: { select: { name: true } }
    }
  });
  console.log('ACTIVE USERS IN DB:', users.length);
  console.log(JSON.stringify(users, null, 2));
  await prisma.$disconnect();
}

main().catch(e => { console.error(e); process.exit(1); });
