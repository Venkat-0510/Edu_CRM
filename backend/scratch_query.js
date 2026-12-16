const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function main() {
  const leads = await prisma.lead.findMany({
    where: {
      OR: [
        { mobile: { contains: '9845012345' } },
        { firstName: { contains: 'Ananya' } },
        { id: 'b8ea55bd-8c27-4db1-9a67-cb657f1e5baa' }
      ]
    }
  });
  console.log(JSON.stringify(leads, null, 2));
}
main().finally(() => prisma.$disconnect());

