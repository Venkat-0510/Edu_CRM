import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding technical system configuration (No demo/CRM records)...');

  // Ensure default SaaS subscription plans exist
  const planCount = await prisma.subscriptionPlan.count();
  if (planCount === 0) {
    await prisma.subscriptionPlan.createMany({
      data: [
        {
          name: 'Starter',
          description: 'Ideal for single branch educational institutes starting digital CRM workflow.',
          billingType: 'Recurring',
          price: 18000.00,
          billingCycle: 'Annual',
          maxBranches: 1,
          maxUsers: 10,
          maxLeadEntryUsers: 3,
          maxLeads: 2500,
          features: ['1 Branch', '10 System Users', 'Lead Management', 'Basic Reports', 'Email Support'],
          status: 'ACTIVE',
        },
        {
          name: 'Professional',
          description: 'Designed for growing multi-campus institutions with advanced telecalling & admissions.',
          billingType: 'Recurring',
          price: 45000.00,
          billingCycle: 'Annual',
          maxBranches: 5,
          maxUsers: 50,
          maxLeadEntryUsers: 15,
          maxLeads: 25000,
          features: ['Up to 5 Branches', '50 System Users', 'Telecalling & Follow-ups', 'Admission Wizard', 'WhatsApp Integration', 'Advanced Analytics'],
          status: 'ACTIVE',
        },
        {
          name: 'Enterprise',
          description: 'Complete multi-organization custom CRM package with unlimited scale & dedicated SLA.',
          billingType: 'Recurring',
          price: 95000.00,
          billingCycle: 'Annual',
          maxBranches: 20,
          maxUsers: 250,
          maxLeadEntryUsers: 50,
          maxLeads: 100000,
          features: ['Up to 20 Branches', '250 System Users', 'Multi-tenant Isolation', 'Custom API & Webhooks', 'Dedicated Account Manager', '24/7 SLA Support'],
          status: 'ACTIVE',
        },
      ],
    });
    console.log('Seeded subscription plans.');
  }

  // Ensure default Crafzio SaaS settings exist
  const settingsCount = await prisma.crafzioSetting.count();
  if (settingsCount === 0) {
    await prisma.crafzioSetting.create({
      data: {
        platformName: 'Crafzio SaaS Platform',
        companyName: 'Crafzio Edutech',
        supportEmail: 'support@crafzio.com',
        supportPhone: '+91 98765 43210',
        defaultCurrency: 'INR',
        defaultTimezone: 'Asia/Kolkata',
        defaultTrialDays: 14,
        autoNotifyExpiryDays: 30,
      },
    });
    console.log('Seeded Crafzio settings.');
  }

  console.log('Seeding completed! Database is clean of all demo organizations, branches, users, and CRM records.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });