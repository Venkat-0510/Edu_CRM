const { PrismaClient } = require('../backend/node_modules/@prisma/client');
const prisma = new PrismaClient();

async function run() {
  try {
    console.log('=== STEP 1: PREPARATION & CURRENT OPT-OUT STATE ===');
    
    // Check opt-out table records
    const allOptOuts = await prisma.whatsAppOptOut.findMany({
      include: { organization: { select: { id: true, organizationName: true } } }
    });
    console.log('Total opt-out records:', allOptOuts.length);
    console.log('Opt-out records:', allOptOuts);

    // Specifically for 8217286727 / 918217286727
    const targetOptOut = await prisma.whatsAppOptOut.findFirst({
      where: { phoneNumber: { contains: '8217286727' } }
    });
    console.log('Target phone 8217286727 opted-out status:', targetOptOut ? 'ALREADY OPTED OUT' : 'NOT OPTED OUT (ACTIVE)');

    // Check organization and branch association
    const lead = await prisma.lead.findFirst({
      where: { OR: [{ mobile: { contains: '8217286727' } }, { whatsapp: { contains: '8217286727' } }] },
      include: { branch: true, organization: true }
    });
    console.log('Lead Details:', {
      id: lead?.id,
      leadNumber: lead?.leadNumber,
      name: `${lead?.firstName} ${lead?.lastName || ''}`.trim(),
      mobile: lead?.mobile,
      organizationId: lead?.organizationId,
      orgName: lead?.organization?.name,
      branchId: lead?.branchId,
      branchName: lead?.branch?.name
    });

    const integration = await prisma.branchIntegration.findFirst({
      where: { branchId: lead?.branchId, provider: 'WHATSAPP' }
    });
    console.log('Branch WhatsApp Integration:', {
      id: integration?.id,
      status: integration?.status,
      phoneNumberId: integration?.phoneNumberId,
      organizationId: integration?.organizationId,
      branchId: integration?.branchId
    });

  } catch (err) {
    console.error('Error:', err);
  } finally {
    await prisma.$disconnect();
  }
}

run();
