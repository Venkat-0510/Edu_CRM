const { PrismaClient } = require('../backend/node_modules/@prisma/client');
const prisma = new PrismaClient();

async function run() {
  try {
    const lead = await prisma.lead.findFirst({
      where: {
        OR: [
          { mobile: { contains: '8217286727' } },
          { whatsapp: { contains: '8217286727' } }
        ]
      },
      include: { branch: true }
    });
    console.log('Lead found:', lead ? { id: lead.id, name: `${lead.firstName} ${lead.lastName || ''}`, leadNumber: lead.leadNumber, mobile: lead.mobile, branchName: lead.branch?.name, branchId: lead.branchId } : 'None');

    const totalCount = await prisma.whatsAppMessage.count();
    console.log('Total whatsapp_messages count:', totalCount);

    const messages = await prisma.whatsAppMessage.findMany({
      where: { leadPhone: '918217286727' },
      orderBy: { timestamp: 'asc' }
    });
    console.log('Total messages for 918217286727:', messages.length);
    messages.slice(-5).forEach(m => {
      console.log(JSON.stringify({
        id: m.id,
        sender: m.sender,
        text: m.messageText.length > 50 ? m.messageText.substring(0, 50) + '...' : m.messageText,
        messageId: m.messageId,
        status: m.deliveryStatus,
        timestamp: m.timestamp,
        createdAt: m.createdAt
      }, null, 2));
    });

    // Check LIVE-01 message read status
    const live01 = await prisma.whatsAppMessage.findUnique({
      where: { id: 'd0a9a213-cda2-4938-85c4-36e8ccd2cf2a' }
    });
    console.log('LIVE-01 message status:', {
      id: live01.id,
      deliveryStatus: live01.deliveryStatus,
      deliveredAt: live01.deliveredAt,
      readAt: live01.readAt
    });

  } catch (err) {
    console.error('Error:', err);
  } finally {
    await prisma.$disconnect();
  }
}

run();
