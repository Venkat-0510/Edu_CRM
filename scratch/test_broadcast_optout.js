const { PrismaClient } = require('../backend/node_modules/@prisma/client');
const prisma = new PrismaClient();

// Mimic the exact resolution logic from BroadcastAudienceService
function normalizePhoneNumber(phone) {
  if (!phone) return null;
  const digits = String(phone).replace(/\D/g, '');
  if (digits.length >= 10 && digits.length <= 15) {
    return digits;
  }
  return null;
}

async function run() {
  try {
    const organizationId = '5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3';
    const branchId = '7f258702-b58d-4e7c-b08f-710c359250aa';

    // 1. Fetch leads
    const leads = await prisma.lead.findMany({
      where: { organizationId, branchId, deletedAt: null },
      select: { id: true, leadNumber: true, firstName: true, lastName: true, mobile: true, whatsapp: true }
    });
    console.log(`Total active leads in branch: ${leads.length}`);

    // 2. Fetch opt-outs
    const optOutRecords = await prisma.whatsAppOptOut.findMany({
      where: { organizationId },
      select: { phoneNumber: true }
    });
    console.log('Opt-out records in organization:', optOutRecords);

    const optOutSet = new Set();
    for (const o of optOutRecords) {
      const norm = normalizePhoneNumber(o.phoneNumber);
      if (norm) optOutSet.add(norm);
      optOutSet.add(o.phoneNumber.replace(/\D/g, '').slice(-10));
    }
    console.log('Normalized Opt-Out Set:', Array.from(optOutSet));

    // 3. Classify
    const eligible = [];
    const excluded = [];

    for (const lead of leads) {
      const rawPhone = lead.whatsapp || lead.mobile || '';
      const normalizedPhone = normalizePhoneNumber(rawPhone);
      if (!normalizedPhone) {
        excluded.push({ leadNumber: lead.leadNumber, phone: rawPhone, reason: 'INVALID_PHONE' });
        continue;
      }
      const clean10 = normalizedPhone.slice(-10);
      if (optOutSet.has(normalizedPhone) || optOutSet.has(clean10)) {
        excluded.push({ leadNumber: lead.leadNumber, phone: normalizedPhone, reason: 'OPTED_OUT' });
        continue;
      }
      eligible.push({ leadNumber: lead.leadNumber, phone: normalizedPhone });
    }

    console.log('Eligible Recipients Count:', eligible.length);
    console.log('Excluded Recipients Count:', excluded.length);
    console.log('Excluded Details:', excluded);

    const targetInExcluded = excluded.find(e => e.phone.includes('8217286727'));
    const targetInEligible = eligible.find(e => e.phone.includes('8217286727'));

    console.log('\nVerification of Test Lead LEAD-WA-1016 (918217286727):');
    console.log('Excluded (OPTED_OUT):', targetInExcluded);
    console.log('In Eligible List:', targetInEligible ? 'FAILED (Present)' : 'PASSED (Excluded)');

  } catch (err) {
    console.error('Error:', err);
  } finally {
    await prisma.$disconnect();
  }
}

run();

