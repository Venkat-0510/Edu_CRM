const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const tables = await prisma.$queryRaw`
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = 'public';
  `;
  for (const t of tables) {
    const tableName = t.table_name;
    try {
      const res = await prisma.$queryRawUnsafe(`
        SELECT * FROM "${tableName}" 
        WHERE CAST(row_to_json("${tableName}".*) AS TEXT) ILIKE '%rajuu%' 
           OR CAST(row_to_json("${tableName}".*) AS TEXT) ILIKE '%8777596422%';
      `);
      if (res && res.length > 0) {
        console.log('FOUND IN TABLE:', tableName, res);
      }
    } catch (e) {}
  }
  console.log('Search finished.');
}

main().catch(console.error).finally(() => prisma.$disconnect());
