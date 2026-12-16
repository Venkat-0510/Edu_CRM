import { PrismaClient } from '../generated/prisma-client';
import * as fs from 'fs';
import * as path from 'path';

async function main() {
  const isDryRun = process.argv.includes('--dry-run');
  const databaseUrl = process.env.DATABASE_URL || '';
  console.log(`[Templates Backfill] Target DB: ${databaseUrl.replace(/:[^:@]+@/, ':****@')}`);
  console.log(`[Templates Backfill] Mode: ${isDryRun ? 'DRY-RUN' : 'LIVE EXECUTION'}`);

  const prisma = new PrismaClient({
    datasources: { db: { url: databaseUrl } },
  });

  try {
    // 1. Locate templates.json
    const candidatePaths = [
      path.resolve(process.cwd(), 'uploads', 'whatsapp', 'templates.json'),
      path.resolve(__dirname, '..', '..', 'uploads', 'whatsapp', 'templates.json'),
      path.resolve(process.cwd(), '..', 'uploads', 'whatsapp', 'templates.json'),
    ];

    let filePath = '';
    for (const p of candidatePaths) {
      if (fs.existsSync(p)) {
        filePath = p;
        break;
      }
    }

    if (!filePath) {
      throw new Error(`templates.json file not found in candidates: ${candidatePaths.join(', ')}`);
    }

    console.log(`[Templates Backfill] Reading templates from: ${filePath}`);
    const rawData = fs.readFileSync(filePath, 'utf-8');
    const templates: any[] = JSON.parse(rawData);

    console.log(`[Templates Backfill] Found ${templates.length} template(s) in JSON file.`);

    // 2. Resolve default organization
    const org = await prisma.organization.findFirst({
      where: { deletedAt: null },
      select: { id: true, organizationName: true },
    });

    if (!org) {
      throw new Error('No active organization found in database to associate templates with.');
    }
    console.log(`[Templates Backfill] Associating with Organization: ${org.organizationName} (${org.id})`);

    let createdCount = 0;
    let updatedCount = 0;

    for (const t of templates) {
      const name = (t.name || '').trim().toLowerCase();
      if (!name) continue;

      const language = (t.language || 'en').trim();
      const isNumericMetaId = Boolean(t.id && /^\d+$/.test(String(t.id)));
      const metaTemplateId = isNumericMetaId ? String(t.id) : null;
      const metaSynced = isNumericMetaId || Boolean(t.metaSynced);
      const status = (t.status || 'PENDING').toUpperCase();

      // Check if branch exists
      let branchId: string | null = null;
      if (t.branchId) {
        const branchExists = await prisma.branch.findFirst({
          where: { id: t.branchId, organizationId: org.id },
          select: { id: true },
        });
        if (branchExists) branchId = branchExists.id;
      }

      const templateData = {
        organizationId: org.id,
        branchId,
        name,
        metaTemplateId,
        category: (t.category || 'UTILITY').toUpperCase(),
        language,
        status: status === 'APPROVED' ? 'APPROVED' : status === 'REJECTED' ? 'REJECTED' : 'PENDING',
        rejectedReason: t.rejectedReason || null,
        bodyText: t.bodyText || t.description || name,
        headerType: t.mediaHeader?.type || (t.templateType === 'Media Header' ? 'IMAGE' : 'NONE'),
        headerContent: t.mediaHeader?.url || null,
        footerText: t.footerText || null,
        buttons: t.buttons ? (Array.isArray(t.buttons) ? t.buttons : [t.buttons]) : [],
        variables: t.variables || [],
        metaComponents: t.metaComponents || null,
        metaSynced,
        lastSyncedAt: metaSynced ? new Date() : null,
      };

      const existing = await prisma.whatsAppTemplate.findFirst({
        where: {
          organizationId: org.id,
          name,
          language,
        },
      });

      if (isDryRun) {
        console.log(`  [DRY-RUN] Would ${existing ? 'UPDATE' : 'CREATE'} template "${name}" (${language}) - Status: ${templateData.status}`);
      } else {
        if (existing) {
          await prisma.whatsAppTemplate.update({
            where: { id: existing.id },
            data: templateData,
          });
          updatedCount++;
        } else {
          await prisma.whatsAppTemplate.create({
            data: templateData,
          });
          createdCount++;
        }
      }
    }

    console.log(`\n========================================`);
    console.log(`[Templates Backfill Complete]`);
    console.log(`- Total In JSON: ${templates.length}`);
    console.log(`- Created: ${createdCount}`);
    console.log(`- Updated: ${updatedCount}`);
    console.log(`========================================\n`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('[Templates Backfill Error]', err);
  process.exit(1);
});
