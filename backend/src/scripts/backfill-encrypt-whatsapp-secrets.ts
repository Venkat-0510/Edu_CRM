import { PrismaClient } from '@prisma/client';
import { encryptSecret, decryptSecret, isEncryptedSecret, maskSecret } from '../common/utils/crypto.util';

async function main() {
  const isDryRun = process.argv.includes('--dry-run');
  const databaseUrl = process.env.DATABASE_URL || '';
  console.log(`[Backfill] Database target: ${databaseUrl.replace(/:[^:@]+@/, ':****@')}`);
  console.log(`[Backfill] Mode: ${isDryRun ? 'DRY-RUN (No changes applied)' : 'LIVE EXECUTION'}`);

  const prisma = new PrismaClient({
    datasources: {
      db: { url: databaseUrl },
    },
  });

  try {
    const integrations = await prisma.branchIntegration.findMany({
      where: { provider: 'whatsapp' },
      include: { branch: { select: { branchName: true, branchCode: true } } },
    });

    console.log(`[Backfill] Found ${integrations.length} WhatsApp branch integration(s) to inspect.`);

    let updatedCount = 0;
    let alreadyEncryptedCount = 0;

    for (const item of integrations) {
      console.log(`\n--- Inspecting Integration ID: ${item.id} (${item.branch?.branchName || item.branchId}) ---`);

      const needsAccessTokenEnc = Boolean(item.accessToken && !isEncryptedSecret(item.accessToken));
      const needsVerifyTokenEnc = Boolean(item.verifyToken && !isEncryptedSecret(item.verifyToken));
      const needsAppSecretEnc = Boolean(item.appSecret && !isEncryptedSecret(item.appSecret));
      const needsWebhookSecretEnc = Boolean(item.webhookSecret && !isEncryptedSecret(item.webhookSecret));

      if (!needsAccessTokenEnc && !needsVerifyTokenEnc && !needsAppSecretEnc && !needsWebhookSecretEnc) {
        console.log(`  ✓ All secrets are already AES-256-GCM encrypted. Skipping.`);
        alreadyEncryptedCount++;
        continue;
      }

      console.log(`  - accessToken: ${needsAccessTokenEnc ? 'Plaintext -> Needs Encryption' : 'Already Encrypted/Empty'}`);
      console.log(`  - verifyToken: ${needsVerifyTokenEnc ? 'Plaintext -> Needs Encryption' : 'Already Encrypted/Empty'}`);
      console.log(`  - appSecret: ${needsAppSecretEnc ? 'Plaintext -> Needs Encryption' : 'Already Encrypted/Empty'}`);
      console.log(`  - webhookSecret: ${needsWebhookSecretEnc ? 'Plaintext -> Needs Encryption' : 'Already Encrypted/Empty'}`);

      const encAccessToken = needsAccessTokenEnc && item.accessToken ? encryptSecret(item.accessToken) : item.accessToken;
      const encVerifyToken = needsVerifyTokenEnc && item.verifyToken ? encryptSecret(item.verifyToken) : item.verifyToken;
      const encAppSecret = needsAppSecretEnc && item.appSecret ? encryptSecret(item.appSecret) : item.appSecret;
      const encWebhookSecret = needsWebhookSecretEnc && item.webhookSecret ? encryptSecret(item.webhookSecret) : item.webhookSecret;

      // Self-verification check before saving
      if (needsAccessTokenEnc && item.accessToken) {
        const testDec = decryptSecret(encAccessToken!);
        if (testDec !== item.accessToken) throw new Error(`Integrity check failed for accessToken on ${item.id}`);
      }
      if (needsVerifyTokenEnc && item.verifyToken) {
        const testDec = decryptSecret(encVerifyToken!);
        if (testDec !== item.verifyToken) throw new Error(`Integrity check failed for verifyToken on ${item.id}`);
      }

      if (isDryRun) {
        console.log(`  [DRY-RUN] Would update secrets with verified AES-256-GCM payloads.`);
      } else {
        await prisma.branchIntegration.update({
          where: { id: item.id },
          data: {
            accessToken: encAccessToken,
            verifyToken: encVerifyToken,
            appSecret: encAppSecret,
            webhookSecret: encWebhookSecret,
          },
        });
        console.log(`  ✓ Successfully updated and verified AES-256-GCM encryption in DB.`);
        updatedCount++;
      }
    }

    console.log(`\n========================================`);
    console.log(`[Backfill Complete]`);
    console.log(`- Total Integrations Inspected: ${integrations.length}`);
    console.log(`- Already Encrypted: ${alreadyEncryptedCount}`);
    console.log(`- Updated to AES-256-GCM: ${updatedCount}`);
    console.log(`========================================\n`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error('[Backfill Error]', e);
  process.exit(1);
});

