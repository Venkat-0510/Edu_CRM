import { PrismaClient } from '../generated/prisma-client';

async function seed() {
  const prisma = new PrismaClient();
  try {
    const org = await prisma.organization.findFirst({ where: { deletedAt: null } });
    if (!org) {
      console.error('No organization found');
      return;
    }
    const branch = await prisma.branch.findFirst({ where: { organizationId: org.id } });

    const templateName = 'counseling_meeting_invite';
    const existing = await prisma.whatsAppTemplate.findFirst({
      where: { organizationId: org.id, name: templateName }
    });

    const templateData = {
      organizationId: org.id,
      branchId: branch ? branch.id : null,
      name: templateName,
      metaTemplateId: '38926183543668595',
      category: 'UTILITY',
      language: 'en',
      status: 'APPROVED',
      bodyText: 'Dear *{{1}}*,\n\nHere is your Google Meet video counseling link for *{{2}}*:\n\n📅 *Date:* {{3}}\n⏰ *Time:* {{4}}\n👤 *Counselor:* {{5}}\n\n📹 *Join Google Meet:*\n{{6}}\n\nPlease click to join at the scheduled time!\n\nWarm regards,\n*{{7}}*',
      footerText: 'V-TECH Educational Advisory',
      buttons: [
        { id: 'btn-meet', type: 'URL', text: 'Join Google Meet', url: 'https://meet.google.com' }
      ],
      variables: [
        'Student Name',
        'Course Name',
        'Meeting Date',
        'Meeting Time',
        'Counselor Name',
        'Google Meet Link',
        'Institution Name'
      ],
      metaComponents: [
        {
          type: 'BODY',
          text: 'Dear *{{1}}*,\n\nHere is your Google Meet video counseling link for *{{2}}*:\n\n📅 *Date:* {{3}}\n⏰ *Time:* {{4}}\n👤 *Counselor:* {{5}}\n\n📹 *Join Google Meet:*\n{{6}}\n\nPlease click to join at the scheduled time!\n\nWarm regards,\n*{{7}}*'
        }
      ],
      metaSynced: true,
      lastSyncedAt: new Date()
    };

    if (existing) {
      await prisma.whatsAppTemplate.update({
        where: { id: existing.id },
        data: templateData
      });
      console.log('Updated existing template:', templateName);
    } else {
      await prisma.whatsAppTemplate.create({
        data: templateData
      });
      console.log('Created template:', templateName);
    }
  } finally {
    await prisma.$disconnect();
  }
}

seed().catch((e) => {
  console.error(e);
  process.exit(1);
});
