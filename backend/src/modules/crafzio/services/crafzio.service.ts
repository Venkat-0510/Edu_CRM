import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';
import { StatusEnum } from '@prisma/client';
import * as argon2 from 'argon2';
import {
  CANONICAL_MODULE_IDS,
  parseExplicitCanonicalEntitlements,
} from '../../core/permissions/constants/canonical-modules';

@Injectable()
export class CrafzioService {
  constructor(private readonly prisma: PrismaService) {}

  // Helper to hash password
  async hashPassword(password: string): Promise<string> {
    return argon2.hash(password);
  }

  // Ensure default plans exist in DB
  private async ensureDefaultPlansExist() {
    try {
      const existingPlans = await (this.prisma as any).subscriptionPlan.findMany();
      if (existingPlans.length === 0) {
        await (this.prisma as any).subscriptionPlan.createMany({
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
              status: StatusEnum.ACTIVE,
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
              status: StatusEnum.ACTIVE,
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
              status: StatusEnum.ACTIVE,
            },
          ],
        });
      }
    } catch (e) {
      console.warn('Default plans check warning:', e.message);
    }
  }

  // Ensure default settings exist in DB
  private async ensureDefaultSettingsExist() {
    try {
      const existing = await (this.prisma as any).crafzioSetting.findFirst();
      if (!existing) {
        await (this.prisma as any).crafzioSetting.create({
          data: {
            platformName: 'Crafzio SaaS Platform',
            companyName: 'Crafzio Edutech',
            supportEmail: 'support@crafzio.com',
            supportPhone: '+91 98765 43210',
            defaultCurrency: 'INR',
            defaultTimezone: 'Asia/Kolkata',
            defaultTrialDays: 14,
            autoNotifyExpiryDays: 30,
            loginSentence: 'Empowering educational institutions with unified student admissions, counselor telecalling, and multi-campus intelligence.',
            loginBrandName: 'TheCubeFactory',
            loginSvgType: 'counselor_ok',
            loginSvgCustom: '',
            loginThemeColor: '#6b46c1',
          },
        });
      }

      // Ensure default Platform Owner admin@crafzio.com exists
      const crafzioAdmin = await this.prisma.user.findFirst({
        where: { email: 'admin@crafzio.com', deletedAt: null },
      });
      if (!crafzioAdmin) {
        const org = await this.prisma.organization.findFirst({ where: { deletedAt: null } });
        if (org) {
          const hashedPassword = await this.hashPassword('admin123');
          await this.prisma.user.create({
            data: {
              organizationId: org.id,
              employeeCode: 'CRAFZIO-001',
              firstName: 'Crafzio',
              lastName: 'Owner',
              mobile: '+919999999999',
              email: 'admin@crafzio.com',
              passwordHash: hashedPassword,
              designation: 'crafzio_admin',
              institutionName: 'Crafzio SaaS Platform',
              status: StatusEnum.ACTIVE,
            },
          });
        }
      }
    } catch (e) {
      console.warn('Default settings check warning:', e.message);
    }
  }

  // Ensure default subscriptions exist for existing organizations (like Vidyavahini Group)
  private async ensureDefaultSubscriptionsExist() {
    await this.ensureDefaultPlansExist();
    try {
      const orgs = await this.prisma.organization.findMany({ where: { deletedAt: null } });
      const plans = await (this.prisma as any).subscriptionPlan.findMany();
      const profPlan = plans.find((p: any) => p.name === 'Professional') || plans[0];

      for (const org of orgs) {
        const subCount = await (this.prisma as any).subscription.count({
          where: { organizationId: org.id },
        });

        if (subCount === 0 && profPlan) {
          const startDate = new Date();
          const endDate = new Date();
          endDate.setFullYear(endDate.getFullYear() + 1);

          await (this.prisma as any).subscription.create({
            data: {
              organizationId: org.id,
              planId: profPlan.id,
              startDate,
              endDate,
              amount: profPlan.price,
              billingCycle: 'Annual',
              status: 'ACTIVE',
            },
          });
        }
      }
    } catch (e) {
      console.warn('Default subscriptions check warning:', e.message);
    }
  }

  // Platform Dashboard Metrics
  async getDashboardData() {
    await this.ensureDefaultSubscriptionsExist();

    const [allOrgs, allBranchesCount, allUsersCount] = await Promise.all([
      this.prisma.organization.findMany({
        where: { deletedAt: null },
        include: {
          branches: { where: { deletedAt: null } },
          users: { where: { deletedAt: null } },
        },
      }),
      this.prisma.branch.count({ where: { deletedAt: null } }),
      this.prisma.user.count({ where: { deletedAt: null } }),
    ]);

    const subscriptions = await (this.prisma as any).subscription.findMany({
      where: { deletedAt: null },
      include: { plan: true, organization: true },
      orderBy: { createdAt: 'desc' },
    });

    const totalOrganizations = allOrgs.length;
    const activeOrganizations = allOrgs.filter((o) => o.status === StatusEnum.ACTIVE).length;
    const trialOrganizations = subscriptions.filter((s: any) => s.status === 'TRIAL').length;
    const expiredOrganizations = subscriptions.filter((s: any) => s.status === 'EXPIRED').length;

    const activeSubscriptions = subscriptions.filter((s: any) => s.status === 'ACTIVE' || s.status === 'TRIAL').length;

    const now = new Date();
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(now.getDate() + 30);

    const expiringSoon = subscriptions.filter((s: any) => {
      const end = new Date(s.endDate);
      return end > now && end <= thirtyDaysFromNow && s.status === 'ACTIVE';
    }).length;

    // Build recent organizations list
    const recentOrganizations = allOrgs.slice(0, 10).map((org) => {
      const sub = subscriptions.find((s: any) => s.organizationId === org.id);
      return {
        id: org.id,
        name: org.organizationName,
        code: org.organizationCode,
        plan: sub?.plan?.name || 'Professional',
        branches: org.branches.length,
        users: org.users.length,
        status: org.status === StatusEnum.ACTIVE ? 'Active' : org.status === StatusEnum.INACTIVE ? 'Inactive' : 'Suspended',
        subscriptionExpiry: sub?.endDate ? new Date(sub.endDate).toISOString().split('T')[0] : 'N/A',
      };
    });

    return {
      totalOrganizations,
      activeOrganizations,
      trialOrganizations,
      expiredOrganizations,
      totalBranches: allBranchesCount,
      totalUsers: allUsersCount,
      activeSubscriptions,
      expiringSoon,
      recentOrganizations,
    };
  }

  // Get All Organizations with Subscription and Branch Details
  async getOrganizations() {
    await this.ensureDefaultSubscriptionsExist();

    const orgs = await this.prisma.organization.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: 'desc' },
      include: {
        branches: { where: { deletedAt: null } },
        users: { where: { deletedAt: null } },
      },
    });

    const subscriptions = await (this.prisma as any).subscription.findMany({
      where: { deletedAt: null },
      include: { plan: true },
    });

    return orgs.map((org) => {
      const sub = subscriptions.find((s: any) => s.organizationId === org.id);
      const tenantUsers = org.users.filter((u) => u.email !== 'admin@crafzio.com');
      const adminUser = tenantUsers.find((u) => (u.designation || '').toLowerCase().includes('admin') || (u.designation || '').toLowerCase().includes('super')) || tenantUsers[0];
      return {
        id: org.id,
        name: org.organizationName,
        code: org.organizationCode,
        email: org.email || '-',
        phone: org.phone || '-',
        logo: org.logo || '',
        address: org.address || '',
        city: org.city || '-',
        state: org.state || '-',
        pincode: org.pincode || '',
        adminUserId: adminUser?.id || null,
        adminName: adminUser ? `${adminUser.firstName} ${adminUser.lastName}`.trim() : '-',
        adminEmail: adminUser?.email || org.email || '-',
        adminMobile: adminUser?.mobile || org.phone || '-',
        plan: sub?.plan?.name || 'Professional',
        branchesCount: org.branches.length,
        usersCount: tenantUsers.length,
        status: org.status === StatusEnum.ACTIVE ? 'Active' : org.status === StatusEnum.INACTIVE ? 'Inactive' : 'Suspended',
        subscription: sub?.billingCycle || 'Annual',
        subscriptionStatus: sub?.status || 'ACTIVE',
        expiryDate: sub?.endDate ? new Date(sub.endDate).toISOString().split('T')[0] : '-',
        createdDate: new Date(org.createdAt).toISOString().split('T')[0],
      };
    });
  }

  // Get Single Organization Details
  async getOrganizationById(id: string) {
    const org = await this.prisma.organization.findFirst({
      where: { id, deletedAt: null },
      include: {
        branches: { where: { deletedAt: null }, orderBy: { createdAt: 'desc' } },
        users: { where: { deletedAt: null }, orderBy: { createdAt: 'desc' } },
        apiKeys: { where: { status: StatusEnum.ACTIVE }, orderBy: { createdAt: 'desc' } },
        integrations: { where: { status: StatusEnum.ACTIVE }, orderBy: { createdAt: 'desc' } },
      },
    });

    if (!org) throw new NotFoundException('Organization not found');

    const sub = await (this.prisma as any).subscription.findFirst({
      where: { organizationId: org.id, deletedAt: null },
      include: { plan: true },
      orderBy: { createdAt: 'desc' },
    });

    const [leadsCount, admissionsCount, auditLogs] = await Promise.all([
      this.prisma.lead.count({ where: { organizationId: org.id, deletedAt: null } }),
      this.prisma.leadOccurrence.count({ where: { organizationId: org.id } }),
      (this.prisma as any).crafzioAuditLog.findMany({
        where: { organizationId: org.id },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
    ]);

    const studentsCount = Math.floor(leadsCount * 0.3);
    const paymentsCount = 0;
    const documentsCount = 0;

    return {
      ...org,
      subscription: sub || null,
      stats: {
        branchesCount: org.branches.length,
        usersCount: org.users.length,
        leadsCount,
        studentsCount,
        admissionsCount,
        paymentsCount,
        documentsCount,
        apiKeysCount: org.apiKeys.length,
        integrationsCount: org.integrations.length,
      },
      auditLogs,
    };
  }

  // Create Organization (Transactional Clean Creation)
  async createOrganization(dto: any, performedBy = 'Crafzio Admin') {
    const cleanCode = (dto.organizationCode || '').trim().toUpperCase();
    const cleanName = (dto.organizationName || '').trim();
    const cleanEmail = (dto.email || '').trim().toLowerCase();

    if (cleanCode) {
      const existingCode = await this.prisma.organization.findFirst({
        where: { organizationCode: { equals: cleanCode, mode: 'insensitive' }, deletedAt: null },
      });
      if (existingCode) {
        throw new BadRequestException(`Organization Code '${cleanCode}' already exists. Please choose a unique organization code.`);
      }
    }

    if (cleanName) {
      const existingName = await this.prisma.organization.findFirst({
        where: { organizationName: { equals: cleanName, mode: 'insensitive' }, deletedAt: null },
      });
      if (existingName) {
        throw new BadRequestException(`Organization Name '${cleanName}' already exists. Please choose a unique organization name.`);
      }
    }

    if (cleanEmail) {
      const existingEmail = await this.prisma.organization.findFirst({
        where: { email: { equals: cleanEmail, mode: 'insensitive' }, deletedAt: null },
      });
      if (existingEmail) {
        throw new BadRequestException(`Organization Email '${cleanEmail}' is already registered with another organization.`);
      }
    }

    await this.ensureDefaultPlansExist();

    return this.prisma.$transaction(async (tx) => {
      const org = await tx.organization.create({
        data: {
          organizationName: dto.organizationName,
          organizationCode: cleanCode,
          email: dto.email || null,
          phone: dto.phone || dto.mobile || null,
          website: dto.website || null,
          address: dto.address || null,
          city: dto.city || null,
          state: dto.state || null,
          country: dto.country || 'India',
          pincode: dto.pincode || null,
          status: dto.status === 'Inactive' ? StatusEnum.INACTIVE : StatusEnum.ACTIVE,
        },
      });

      // Find selected or default subscription plan
      let plan = dto.planId
        ? await (tx as any).subscriptionPlan.findFirst({ where: { id: dto.planId, deletedAt: null } })
        : null;
      if (!plan) {
        plan = await (tx as any).subscriptionPlan.findFirst({ where: { deletedAt: null } });
      }

      const startDate = dto.startDate ? new Date(dto.startDate) : new Date();
      const endDate = dto.endDate ? new Date(dto.endDate) : new Date(new Date().setFullYear(new Date().getFullYear() + 1));

      let subscription = null;
      if (plan) {
        subscription = await (tx as any).subscription.create({
          data: {
            organizationId: org.id,
            planId: plan.id,
            startDate,
            endDate,
            amount: plan.price,
            billingCycle: dto.billingCycle || 'Annual',
            status: 'ACTIVE',
          },
        });
      }

      await (tx as any).crafzioAuditLog.create({
        data: {
          action: 'Organization Created',
          performedBy,
          organizationId: org.id,
          organizationName: org.organizationName,
          details: { code: org.organizationCode, email: org.email },
          ipAddress: '182.72.194.10',
          status: 'Success',
        },
      });

      return {
        ...org,
        subscription,
        branchesCount: 0,
        usersCount: 0,
        leadsCount: 0,
        studentsCount: 0,
        admissionsCount: 0,
        paymentsCount: 0,
      };
    });
  }

  // Update Organization
  async updateOrganization(id: string, dto: any, performedBy = 'Crafzio Admin') {
    const org = await this.prisma.organization.findFirst({ where: { id, deletedAt: null } });
    if (!org) throw new NotFoundException('Organization not found');

    const updated = await this.prisma.organization.update({
      where: { id },
      data: {
        organizationName: dto.organizationName ?? org.organizationName,
        organizationCode: dto.organizationCode ? dto.organizationCode.toUpperCase().trim() : org.organizationCode,
        email: dto.email ?? org.email,
        phone: dto.phone ?? org.phone,
        logo: dto.logo ?? org.logo,
        address: dto.address ?? org.address,
        city: dto.city ?? org.city,
        state: dto.state ?? org.state,
        pincode: dto.pincode ?? org.pincode,
        status: dto.status === 'Inactive' ? StatusEnum.INACTIVE : dto.status === 'Suspended' ? StatusEnum.INACTIVE : StatusEnum.ACTIVE,
      },
    });

    let adminUpdated = false;
    const pwd = dto.adminPassword || dto.password;
    if (dto.adminEmail || dto.adminName || pwd || dto.adminMobile) {
      let adminUser = await this.prisma.user.findFirst({
        where: { organizationId: id, deletedAt: null },
        orderBy: { createdAt: 'asc' },
      });

      if (adminUser) {
        const updateUserData: any = {};
        if (dto.adminEmail && dto.adminEmail.trim()) {
          updateUserData.email = dto.adminEmail.trim().toLowerCase();
        }
        if (dto.adminName && dto.adminName.trim()) {
          const parts = dto.adminName.trim().split(' ');
          updateUserData.firstName = parts[0];
          updateUserData.lastName = parts.slice(1).join(' ') || 'Admin';
        }
        if (dto.adminMobile && dto.adminMobile.trim()) {
          updateUserData.mobile = dto.adminMobile.trim();
        }
        if (pwd && pwd.trim()) {
          updateUserData.passwordHash = await this.hashPassword(pwd.trim());
        }

        if (Object.keys(updateUserData).length > 0) {
          await this.prisma.user.update({
            where: { id: adminUser.id },
            data: updateUserData,
          });
          adminUpdated = true;
        }
      } else if (dto.adminEmail || pwd) {
        const nameParts = (dto.adminName || 'Organization Admin').trim().split(' ');
        const pwdHash = await this.hashPassword(pwd || 'VtechAdmin@2026');
        let permTemplate = await this.prisma.permissionTemplate.findFirst({
          where: { name: { contains: 'Super Admin', mode: 'insensitive' }, deletedAt: null },
        });
        if (!permTemplate) {
          permTemplate = await this.prisma.permissionTemplate.findFirst({ where: { deletedAt: null } });
        }
        await this.prisma.user.create({
          data: {
            organizationId: id,
            permissionTemplateId: permTemplate?.id || null,
            employeeCode: `EMP-${updated.organizationCode}-001`,
            firstName: nameParts[0],
            lastName: nameParts.slice(1).join(' ') || 'Admin',
            email: (dto.adminEmail || updated.email || `admin@${updated.organizationCode.toLowerCase()}.com`).toLowerCase(),
            mobile: dto.adminMobile || updated.phone || '9999999999',
            passwordHash: pwdHash,
            designation: 'Super Admin',
            institutionName: updated.organizationName,
            status: StatusEnum.ACTIVE,
          },
        });
        adminUpdated = true;
      }
    }

    await this.logAudit({
      action: 'Organization Updated',
      performedBy,
      organizationId: org.id,
      organizationName: org.organizationName,
      details: { ...dto, adminUpdated },
    });

    return updated;
  }

  // Update Organization Admin Credentials Directly
  async updateOrganizationCredentials(
    id: string,
    dto: { adminName?: string; adminEmail?: string; adminMobile?: string; password?: string; adminPassword?: string },
    performedBy = 'Crafzio Admin',
  ) {
    const org = await this.prisma.organization.findFirst({ where: { id, deletedAt: null } });
    if (!org) throw new NotFoundException('Organization not found');

    const newPwd = dto.password || dto.adminPassword;

    let adminUser = await this.prisma.user.findFirst({
      where: { organizationId: id, deletedAt: null },
      orderBy: { createdAt: 'asc' },
    });

    if (adminUser) {
      const updateData: any = {};
      if (dto.adminEmail && dto.adminEmail.trim()) {
        updateData.email = dto.adminEmail.trim().toLowerCase();
      }
      if (dto.adminName && dto.adminName.trim()) {
        const parts = dto.adminName.trim().split(' ');
        updateData.firstName = parts[0];
        updateData.lastName = parts.slice(1).join(' ') || 'Admin';
      }
      if (dto.adminMobile && dto.adminMobile.trim()) {
        updateData.mobile = dto.adminMobile.trim();
      }
      if (newPwd && newPwd.trim()) {
        updateData.passwordHash = await this.hashPassword(newPwd.trim());
      }

      await this.prisma.user.update({
        where: { id: adminUser.id },
        data: updateData,
      });
    } else {
      const nameParts = (dto.adminName || 'Organization Admin').trim().split(' ');
      const pwdHash = await this.hashPassword(newPwd || 'VtechAdmin@2026');
      let permTemplate = await this.prisma.permissionTemplate.findFirst({
        where: { name: { contains: 'Super Admin', mode: 'insensitive' }, deletedAt: null },
      });
      if (!permTemplate) {
        permTemplate = await this.prisma.permissionTemplate.findFirst({ where: { deletedAt: null } });
      }
      adminUser = await this.prisma.user.create({
        data: {
          organizationId: id,
          permissionTemplateId: permTemplate?.id || null,
          employeeCode: `EMP-${org.organizationCode}-001`,
          firstName: nameParts[0],
          lastName: nameParts.slice(1).join(' ') || 'Admin',
          email: (dto.adminEmail || org.email || `admin@${org.organizationCode.toLowerCase()}.com`).toLowerCase(),
          mobile: dto.adminMobile || org.phone || '9999999999',
          passwordHash: pwdHash,
          designation: 'Super Admin',
          institutionName: org.organizationName,
          status: StatusEnum.ACTIVE,
        },
      });
    }

    await this.logAudit({
      action: 'Organization Admin Credentials Updated',
      performedBy,
      organizationId: org.id,
      organizationName: org.organizationName,
      details: { adminEmail: dto.adminEmail || adminUser.email, passwordReset: Boolean(newPwd) },
    });

    return {
      success: true,
      message: `Credentials for '${org.organizationName}' updated successfully!`,
      adminUser: {
        id: adminUser.id,
        email: dto.adminEmail || adminUser.email,
        name: dto.adminName || `${adminUser.firstName} ${adminUser.lastName}`,
      },
    };
  }

  // Change Organization Status (Activate / Suspend)
  async updateOrganizationStatus(id: string, status: string, performedBy = 'Crafzio Admin') {
    const org = await this.prisma.organization.findFirst({ where: { id, deletedAt: null } });
    if (!org) throw new NotFoundException('Organization not found');

    const newStatus = status === 'Active' ? StatusEnum.ACTIVE : StatusEnum.INACTIVE;

    const updated = await this.prisma.organization.update({
      where: { id },
      data: { status: newStatus },
    });

    await this.logAudit({
      action: status === 'Active' ? 'Organization Activated' : 'Organization Suspended',
      performedBy,
      organizationId: org.id,
      organizationName: org.organizationName,
      details: { status },
    });

    return updated;
  }

  // Delete Organization (Soft Delete)
  async deleteOrganization(id: string, performedBy = 'Crafzio Admin') {
    const org = await this.prisma.organization.findFirst({ where: { id, deletedAt: null } });
    if (!org) throw new NotFoundException('Organization not found');

    const deleted = await this.prisma.organization.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    await this.logAudit({
      action: 'Organization Deleted',
      performedBy,
      organizationId: org.id,
      organizationName: org.organizationName,
      details: { deletedAt: new Date() },
    });

    return deleted;
  }

  // Full Guided Onboarding Workflow
  async onboardOrganization(dto: {
    organizationName: string;
    organizationCode: string;
    organizationType?: string;
    contactPerson: string;
    email: string;
    mobile: string;
    logo?: string;
    address?: string;
    city?: string;
    state?: string;
    pincode?: string;
    planId: string;
    billingCycle?: string;
    startDate?: string;
    endDate?: string;
    adminName: string;
    adminEmail: string;
    adminMobile?: string;
    adminUsername: string;
    adminTemporaryPassword?: string;
    createBranch?: boolean;
    initialBranchName?: string;
    initialBranchCode?: string;
  }, performedBy = 'Crafzio Admin') {
    try {
      await this.ensureDefaultPlansExist();

      // 1. Comprehensive Field Duplicate Validation
      const cleanCode = (dto.organizationCode || '').trim().toUpperCase();
      const cleanOrgName = (dto.organizationName || '').trim();
      const cleanOrgEmail = (dto.email || '').trim().toLowerCase();
      const cleanAdminEmail = (dto.adminEmail || '').trim().toLowerCase();

      // Check Organization Code
      if (cleanCode) {
        const existingCode = await this.prisma.organization.findFirst({
          where: { organizationCode: { equals: cleanCode, mode: 'insensitive' } },
        });
        if (existingCode) {
          throw new BadRequestException(`Organization Code '${cleanCode}' already exists. Please enter a unique organization code.`);
        }
      }

      // Check Organization Name
      if (cleanOrgName) {
        const existingName = await this.prisma.organization.findFirst({
          where: { organizationName: { equals: cleanOrgName, mode: 'insensitive' } },
        });
        if (existingName) {
          throw new BadRequestException(`Organization Name '${cleanOrgName}' already exists. Please enter a unique organization name.`);
        }
      }

      // Check Organization Contact Email
      if (cleanOrgEmail) {
        const existingOrgEmail = await this.prisma.organization.findFirst({
          where: { email: { equals: cleanOrgEmail, mode: 'insensitive' } },
        });
        if (existingOrgEmail) {
          throw new BadRequestException(`Organization Contact Email '${cleanOrgEmail}' is already registered with another organization.`);
        }
      }

      // Check Admin User Email
      if (cleanAdminEmail) {
        const existingAdminUser = await this.prisma.user.findFirst({
          where: { email: { equals: cleanAdminEmail, mode: 'insensitive' } },
        });
        if (existingAdminUser) {
          throw new BadRequestException(`Admin User Email '${cleanAdminEmail}' already exists in the CRM system. Please use a unique admin email address.`);
        }
      }

      return await this.prisma.$transaction(async (tx) => {
        const org = await tx.organization.create({
          data: {
            organizationName: dto.organizationName,
            organizationCode: cleanCode,
            email: dto.email,
            phone: dto.mobile,
            logo: dto.logo || null,
            address: dto.address || null,
            city: dto.city || null,
            state: dto.state || null,
            pincode: dto.pincode || null,
            status: StatusEnum.ACTIVE,
          },
        });

        // 2. Resolve Plan & Create Subscription
        const isUuid = Boolean(dto.planId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(dto.planId));
        let plan = isUuid
          ? await (tx as any).subscriptionPlan.findFirst({ where: { id: dto.planId, deletedAt: null } })
          : null;

        if (!plan) {
          plan = await (tx as any).subscriptionPlan.findFirst({ where: { deletedAt: null } });
        }

        if (!plan) {
          plan = await (tx as any).subscriptionPlan.create({
            data: {
              name: 'Professional',
              description: 'Designed for growing multi-campus institutions with advanced telecalling & admissions.',
              billingType: 'Recurring',
              price: 45000,
              billingCycle: 'Annual',
              maxBranches: 5,
              maxUsers: 50,
              maxLeadEntryUsers: 15,
              maxLeads: 25000,
              features: ['Up to 5 Branches', '50 System Users', 'Telecalling & Follow-ups'],
              status: StatusEnum.ACTIVE,
            },
          });
        }

        const startDate = dto.startDate ? new Date(dto.startDate) : new Date();
        const endDate = dto.endDate ? new Date(dto.endDate) : new Date(new Date().setFullYear(new Date().getFullYear() + 1));

        const subscription = await (tx as any).subscription.create({
          data: {
            organizationId: org.id,
            planId: plan.id,
            startDate,
            endDate,
            amount: plan.price,
            billingCycle: dto.billingCycle || 'Annual',
            status: 'ACTIVE',
          },
        });

        // 3. Create Initial Branch (Optional - only if explicitly requested)
        let branch: any = null;
        if (dto.createBranch === true && (dto.initialBranchName?.trim() || dto.initialBranchCode?.trim())) {
          branch = await tx.branch.create({
            data: {
              organizationId: org.id,
              branchCode: dto.initialBranchCode ? dto.initialBranchCode.toUpperCase().trim() : `${cleanCode}-MAIN`,
              branchName: dto.initialBranchName || `${dto.organizationName} Main Campus`,
              email: dto.email,
              mobile: dto.mobile,
              managerName: dto.contactPerson,
              settings: { isDefaultIntegrationBranch: (dto as any).isDefaultIntegrationBranch ?? true },
              status: StatusEnum.ACTIVE,
            },
          });
        }

        // 4. Create Organization Admin User (Optional - only if admin details provided)
        let adminUser: any = null;
        let tempPassword = dto.adminTemporaryPassword || 'VtechAdmin@2026';
        if (cleanAdminEmail) {
          const passwordHash = await this.hashPassword(tempPassword);
          let empCode = `EMP-${cleanCode}-001`;
          const existingEmp = await tx.user.findFirst({ where: { employeeCode: empCode } });
          if (existingEmp) {
            empCode = `EMP-${cleanCode}-${Math.floor(100 + Math.random() * 900)}`;
          }

          const nameParts = (dto.adminName || 'Organization Admin').split(' ');
          const firstName = nameParts[0];
          const lastName = nameParts.slice(1).join(' ') || 'Admin';

          let permTemplate = await tx.permissionTemplate.findFirst({
            where: { name: { contains: 'Super Admin', mode: 'insensitive' }, deletedAt: null },
          });
          if (!permTemplate) {
            permTemplate = await tx.permissionTemplate.findFirst({ where: { deletedAt: null } });
          }

          adminUser = await tx.user.create({
            data: {
              organizationId: org.id,
              branchId: branch ? branch.id : null,
              permissionTemplateId: permTemplate?.id || null,
              employeeCode: empCode,
              firstName,
              lastName,
              email: cleanAdminEmail,
              mobile: dto.adminMobile || dto.mobile,
              passwordHash,
              designation: 'Super Admin',
              institutionName: dto.organizationName,
              status: StatusEnum.ACTIVE,
            },
          });
        }

        // 5. Audit Log (safely executed)
        try {
          await (tx as any).crafzioAuditLog.create({
            data: {
              action: 'Organization Onboarded',
              performedBy,
              organizationId: org.id,
              organizationName: org.organizationName,
              details: {
                plan: plan.name,
                adminUser: adminUser ? adminUser.email : 'Skipped (Optional)',
                branch: branch ? branch.branchName : 'Skipped (Optional)',
              },
              ipAddress: '182.72.194.10',
              status: 'Success',
            },
          });
        } catch (auditErr: any) {
          console.warn('Audit log write warning during onboarding:', auditErr?.message);
        }

        return {
          success: true,
          message: `Organization '${org.organizationName}' successfully onboarded & activated!`,
          organization: org,
          subscription,
          branch: branch || null,
          adminCredentials: adminUser ? {
            organization: org.organizationName,
            name: `${adminUser.firstName} ${adminUser.lastName}`,
            email: adminUser.email,
            username: dto.adminUsername || adminUser.email.split('@')[0],
            temporaryPassword: tempPassword,
          } : null,
          stats: {
            branchesCount: branch ? 1 : 0,
            usersCount: adminUser ? 1 : 0,
            leadsCount: 0,
            studentsCount: 0,
            admissionsCount: 0,
            paymentsCount: 0,
          },
        };
      });
    } catch (e: any) {
      if (e instanceof BadRequestException) {
        throw e;
      }
      console.error('Organization onboarding error:', e);
      if (e?.code === 'P2002') {
        const target = Array.isArray(e?.meta?.target) ? e.meta.target.join(', ') : (e?.meta?.target || 'field');
        throw new BadRequestException(`Duplicate entry error: A record with this ${target} already exists.`);
      }
      throw new BadRequestException(e?.message || 'Failed to onboard organization due to database validation error.');
    }
  }

  // Get Subscription Plans
  async getPlans() {
    await this.ensureDefaultPlansExist();
    return (this.prisma as any).subscriptionPlan.findMany({
      where: { deletedAt: null },
      orderBy: { price: 'asc' },
    });
  }

  private resolvePlanModuleEntitlementsInput(dto: any, isCreate: boolean): string[] | null | undefined {
    const raw =
      dto?.moduleEntitlements !== undefined
        ? dto.moduleEntitlements
        : dto?.allowedModules !== undefined
          ? dto.allowedModules
          : undefined;

    if (raw === undefined) {
      // Newly created plans explicitly persist canonical module entitlements;
      // updates that omit the field leave existing plan entitlements unchanged.
      return isCreate ? [...CANONICAL_MODULE_IDS] : undefined;
    }

    if (raw === null) {
      return null;
    }

    const parsed = parseExplicitCanonicalEntitlements(raw);
    if (parsed.invalidEntries.length > 0) {
      throw new BadRequestException(
        `Invalid canonical module entitlements: ${parsed.invalidEntries.join(', ')}`,
      );
    }

    return parsed.validModules;
  }

  // Create Subscription Plan
  async createPlan(dto: any) {
    const moduleEntitlements = this.resolvePlanModuleEntitlementsInput(dto, true);

    const plan = await (this.prisma as any).subscriptionPlan.create({
      data: {
        name: dto.name,
        description: dto.description || '',
        billingType: dto.billingType || 'Recurring',
        price: dto.price || 0.00,
        billingCycle: dto.billingCycle || 'Annual',
        maxBranches: dto.maxBranches || 5,
        maxUsers: dto.maxUsers || 50,
        maxLeadEntryUsers: dto.maxLeadEntryUsers || 10,
        maxLeads: dto.maxLeads || 10000,
        features: dto.features || [],
        moduleEntitlements,
        status: StatusEnum.ACTIVE,
      },
    });

    await this.logAudit({
      action: 'Plan Created',
      performedBy: 'Crafzio Admin',
      details: { planName: plan.name, price: plan.price, moduleEntitlements },
    });

    return plan;
  }

  // Update Plan
  async updatePlan(id: string, dto: any) {
    const moduleEntitlements = this.resolvePlanModuleEntitlementsInput(dto, false);

    const plan = await (this.prisma as any).subscriptionPlan.update({
      where: { id },
      data: {
        name: dto.name,
        description: dto.description,
        price: dto.price,
        billingCycle: dto.billingCycle,
        maxBranches: dto.maxBranches,
        maxUsers: dto.maxUsers,
        maxLeadEntryUsers: dto.maxLeadEntryUsers,
        maxLeads: dto.maxLeads,
        features: dto.features,
        ...(moduleEntitlements !== undefined ? { moduleEntitlements } : {}),
      },
    });

    await this.logAudit({
      action: 'Plan Updated',
      performedBy: 'Crafzio Admin',
      details: { planId: id, name: plan.name, ...(moduleEntitlements !== undefined ? { moduleEntitlements } : {}) },
    });

    return plan;
  }

  // Delete Plan
  async deletePlan(id: string, performedBy = 'Crafzio Admin') {
    const plan = await (this.prisma as any).subscriptionPlan.findFirst({
      where: { id, deletedAt: null },
    });
    if (!plan) {
      throw new NotFoundException('Subscription plan not found');
    }

    const deleted = await (this.prisma as any).subscriptionPlan.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    await this.logAudit({
      action: 'Plan Deleted',
      performedBy,
      details: { planId: id, name: plan.name },
    });

    return deleted;
  }


  // Get Subscriptions
  async getSubscriptions() {
    await this.ensureDefaultSubscriptionsExist();

    const subs = await (this.prisma as any).subscription.findMany({
      where: { deletedAt: null },
      include: {
        organization: true,
        plan: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    const now = new Date();

    return subs.map((s: any) => {
      const endDate = new Date(s.endDate);
      const diffTime = endDate.getTime() - now.getTime();
      const daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      return {
        id: s.id,
        organizationId: s.organizationId,
        organizationName: s.organization?.organizationName || 'Organization',
        planId: s.planId,
        planName: s.plan?.name || 'Professional',
        startDate: new Date(s.startDate).toISOString().split('T')[0],
        endDate: endDate.toISOString().split('T')[0],
        amount: s.amount,
        billingCycle: s.billingCycle,
        status: s.status,
        daysRemaining: daysRemaining > 0 ? daysRemaining : 0,
        isExpiringSoon: daysRemaining <= 30 && daysRemaining > 0,
      };
    });
  }

  // Assign or Update Subscription
  async createOrUpdateSubscription(dto: any) {
    const startDate = dto.startDate ? new Date(dto.startDate) : new Date();
    const endDate = dto.endDate ? new Date(dto.endDate) : new Date(new Date().setFullYear(new Date().getFullYear() + 1));

    const sub = await (this.prisma as any).subscription.create({
      data: {
        organizationId: dto.organizationId,
        planId: dto.planId,
        startDate,
        endDate,
        amount: dto.amount || 0.00,
        billingCycle: dto.billingCycle || 'Annual',
        status: dto.status || 'ACTIVE',
      },
    });

    await this.logAudit({
      action: 'Subscription Created',
      performedBy: 'Crafzio Admin',
      organizationId: dto.organizationId,
      details: { planId: dto.planId, amount: dto.amount },
    });

    return sub;
  }

  // Update Subscription Status / Renew / Cancel / Suspend
  async updateSubscription(id: string, dto: any) {
    const sub = await (this.prisma as any).subscription.update({
      where: { id },
      data: {
        planId: dto.planId,
        endDate: dto.endDate ? new Date(dto.endDate) : undefined,
        amount: dto.amount,
        status: dto.status,
      },
    });

    await this.logAudit({
      action: `Subscription ${dto.status || 'Updated'}`,
      performedBy: 'Crafzio Admin',
      organizationId: sub.organizationId,
      details: dto,
    });

    return sub;
  }

  // Get Organization Administrators
  async getAdmins() {
    const users = await this.prisma.user.findMany({
      where: {
        deletedAt: null,
        OR: [
          { designation: { contains: 'Admin', mode: 'insensitive' } },
          { designation: { contains: 'Super', mode: 'insensitive' } },
          { email: 'admin@vtech.com' },
        ],
      },
      include: {
        organization: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return users.map((u) => ({
      id: u.id,
      name: `${u.firstName} ${u.lastName}`.trim(),
      email: u.email,
      mobile: u.mobile,
      organization: u.organization?.organizationName || 'Vidyavahini Group',
      role: u.designation || 'Organization Admin',
      status: u.status === StatusEnum.ACTIVE ? 'Active' : 'Inactive',
      lastLogin: u.lastLogin ? new Date(u.lastLogin).toLocaleString() : 'Never',
      createdDate: new Date(u.createdAt).toISOString().split('T')[0],
    }));
  }

  // Platform Usage Overview
  async getUsageOverview() {
    await this.ensureDefaultSubscriptionsExist();

    const orgs = await this.prisma.organization.findMany({
      where: { deletedAt: null },
      include: {
        branches: { where: { deletedAt: null } },
        users: { where: { deletedAt: null } },
        leads: { where: { deletedAt: null } },
      },
    });

    const subs = await (this.prisma as any).subscription.findMany({
      where: { deletedAt: null },
      include: { plan: true },
    });

    return orgs.map((org) => {
      const sub = subs.find((s: any) => s.organizationId === org.id);
      const plan = sub?.plan || { maxBranches: 5, maxUsers: 50, maxLeadEntryUsers: 10, maxLeads: 10000 };

      const leadEntryUsersCount = org.users.filter((u) => (u.designation || '').toLowerCase().includes('lead')).length;

      return {
        organizationId: org.id,
        organizationName: org.organizationName,
        planName: plan.name || 'Professional',
        branchesUsed: org.branches.length,
        maxBranches: plan.maxBranches,
        usersUsed: org.users.length,
        maxUsers: plan.maxUsers,
        leadEntryUsersUsed: leadEntryUsersCount,
        maxLeadEntryUsers: plan.maxLeadEntryUsers,
        leadsCount: org.leads.length,
        maxLeads: plan.maxLeads,
        studentsCount: Math.floor(org.leads.length * 0.45),
        admissionsCount: Math.floor(org.leads.length * 0.25),
        storageUsed: `${(org.users.length * 12.4 + org.leads.length * 0.05).toFixed(1)} MB`,
      };
    });
  }

  // Audit Logs
  async getAuditLogs() {
    await this.ensureDefaultSettingsExist();
    let logs = await (this.prisma as any).crafzioAuditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    if (logs.length === 0) {
      await this.logAudit({
        action: 'Platform Initialized',
        performedBy: 'Crafzio Admin',
        organizationName: 'Crafzio SaaS Platform',
        details: { message: 'Crafzio platform audit log initialized' },
      });
      logs = await (this.prisma as any).crafzioAuditLog.findMany({ orderBy: { createdAt: 'desc' } });
    }

    return logs.map((l: any) => ({
      id: l.id,
      action: l.action,
      performedBy: l.performedBy,
      organization: l.organizationName || 'Platform',
      date: new Date(l.createdAt).toLocaleDateString(),
      time: new Date(l.createdAt).toLocaleTimeString(),
      ipAddress: l.ipAddress || '182.72.194.10',
      status: l.status || 'Success',
    }));
  }

  // Write Audit Log Helper
  async logAudit(entry: {
    action: string;
    performedBy: string;
    organizationId?: string;
    organizationName?: string;
    details?: any;
    ipAddress?: string;
  }) {
    try {
      await (this.prisma as any).crafzioAuditLog.create({
        data: {
          action: entry.action,
          performedBy: entry.performedBy,
          organizationId: entry.organizationId || null,
          organizationName: entry.organizationName || null,
          details: entry.details ? entry.details : null,
          ipAddress: entry.ipAddress || '182.72.194.10',
          status: 'Success',
        },
      });
    } catch (e) {
      console.warn('Log audit warning:', e.message);
    }
  }

  // Platform Settings
  async getSettings() {
    await this.ensureDefaultSettingsExist();
    const settings = await (this.prisma as any).crafzioSetting.findFirst();
    return settings || {
      platformName: 'Crafzio SaaS Platform',
      companyName: 'Crafzio Edutech',
      supportEmail: 'support@crafzio.com',
      supportPhone: '+91 98765 43210',
      defaultCurrency: 'INR',
      defaultTimezone: 'Asia/Kolkata',
      defaultTrialDays: 14,
      autoNotifyExpiryDays: 30,
      loginSentence: 'Empowering educational institutions with unified student admissions, counselor telecalling, and multi-campus intelligence.',
      loginBrandName: 'TheCubeFactory',
      loginSvgType: 'counselor_ok',
      loginSvgCustom: '',
      loginThemeColor: '#6b46c1',
    };
  }

  // Update Settings
  async updateSettings(dto: any) {
    await this.ensureDefaultSettingsExist();
    const existing = await (this.prisma as any).crafzioSetting.findFirst();
    let updated;
    const { id, updatedAt, createdAt, ...updateData } = dto;
    if (existing) {
      updated = await (this.prisma as any).crafzioSetting.update({
        where: { id: existing.id },
        data: updateData,
      });
    } else {
      updated = await (this.prisma as any).crafzioSetting.create({
        data: updateData,
      });
    }

    await this.logAudit({
      action: 'Platform Settings Updated',
      performedBy: 'Crafzio Admin',
      details: dto,
    });

    return updated;
  }

  // ==========================================
  // External API Pull / Sync Connector Methods
  // ==========================================

  async getExternalConnectors(organizationId?: string) {
    const where: any = {
      integrationType: 'EXTERNAL_API_PULL',
    };
    if (organizationId && organizationId !== 'ALL') {
      where.organizationId = organizationId;
    }
    const items = await this.prisma.integration.findMany({
      where,
      include: {
        organization: { select: { id: true, organizationName: true, organizationCode: true } },
        branch: { select: { id: true, branchName: true, branchCode: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return items.map((i: any) => ({
      ...i,
      organization: i.organization
        ? {
            id: i.organization.id,
            name: i.organization.organizationName,
            code: i.organization.organizationCode,
          }
        : null,
    }));
  }

  async saveExternalConnector(dto: any) {
    const { id, organizationId, branchId, name, endpointUrl, method, authHeader, customHeaders, syncInterval, fieldMapping, status, defaultLeadSource } = dto;
    if (!organizationId) {
      throw new BadRequestException('Organization is required for External API connector');
    }
    if (!endpointUrl) {
      throw new BadRequestException('College API Endpoint URL is required');
    }

    const org = await this.prisma.organization.findUnique({
      where: { id: organizationId },
      select: { organizationName: true },
    });

    const config = {
      endpointUrl: endpointUrl.trim(),
      method: (method || 'GET').toUpperCase(),
      authHeader: authHeader ? authHeader.trim() : '',
      customHeaders: customHeaders || {},
      syncInterval: syncInterval || '15m',
      fieldMapping: fieldMapping || {
        firstName: 'student_name',
        lastName: 'last_name',
        mobile: 'mobile',
        email: 'email',
        course: 'course',
        branchCode: 'branch',
        remarks: 'message',
      },
      lastSyncAt: dto.lastSyncAt || null,
      lastSyncStatus: dto.lastSyncStatus || 'PENDING',
      lastSyncSummary: dto.lastSyncSummary || null,
      lastSyncError: dto.lastSyncError || null,
    };

    let connector;
    if (id) {
      connector = await this.prisma.integration.update({
        where: { id },
        data: {
          organizationId,
          branchId: branchId || null,
          name: name ? name.trim() : `${org?.organizationName || 'College'} API Sync`,
          integrationType: 'EXTERNAL_API_PULL',
          provider: 'college_api',
          defaultLeadSource: defaultLeadSource || 'College API',
          status: status || StatusEnum.ACTIVE,
          configuration: config,
        },
      });
    } else {
      connector = await this.prisma.integration.create({
        data: {
          organizationId,
          branchId: branchId || null,
          name: name ? name.trim() : `${org?.organizationName || 'College'} API Sync`,
          integrationType: 'EXTERNAL_API_PULL',
          provider: 'college_api',
          defaultLeadSource: defaultLeadSource || 'College API',
          status: status || StatusEnum.ACTIVE,
          configuration: config,
        },
      });
    }

    await this.logAudit({
      action: id ? 'External API Connector Updated' : 'External API Connector Created',
      performedBy: 'Crafzio Admin',
      details: { connectorId: connector.id, organizationId, endpointUrl: config.endpointUrl },
    });

    return connector;
  }

  async testExternalConnector(dto: any) {
    const { endpointUrl, method = 'GET', authHeader, customHeaders } = dto;
    if (!endpointUrl) {
      throw new BadRequestException('Endpoint URL is required for testing');
    }

    const headers: Record<string, string> = {
      'User-Agent': 'Crafzio-API-Connector/1.0',
      'Accept': 'application/json',
    };

    if (authHeader) {
      if (authHeader.toLowerCase().startsWith('bearer ') || authHeader.toLowerCase().startsWith('token ')) {
        headers['Authorization'] = authHeader.trim();
      } else if (authHeader.includes(':')) {
        const [k, ...v] = authHeader.split(':');
        headers[k.trim()] = v.join(':').trim();
      } else {
        headers['Authorization'] = `Bearer ${authHeader.trim()}`;
      }
    }

    if (customHeaders && typeof customHeaders === 'object') {
      Object.assign(headers, customHeaders);
    }

    const startTime = Date.now();
    try {
      const response = await fetch(endpointUrl.trim(), {
        method: method.toUpperCase(),
        headers,
      });

      const responseTimeMs = Date.now() - startTime;
      const contentType = response.headers.get('content-type') || '';
      let body: any = null;
      if (contentType.includes('application/json')) {
        body = await response.json();
      } else {
        const text = await response.text();
        try {
          body = JSON.parse(text);
        } catch {
          body = text.slice(0, 1000);
        }
      }

      let sampleItems: any[] = [];
      if (Array.isArray(body)) {
        sampleItems = body.slice(0, 5);
      } else if (body && typeof body === 'object') {
        const arrayKey = Object.keys(body).find((k) => Array.isArray(body[k]));
        if (arrayKey) {
          sampleItems = body[arrayKey].slice(0, 5);
        } else {
          sampleItems = [body];
        }
      }

      return {
        success: response.ok,
        status: response.status,
        statusText: response.statusText,
        responseTimeMs,
        detectedItemsCount: Array.isArray(body) ? body.length : sampleItems.length,
        sampleItem: sampleItems[0] || null,
        rawPreview: body,
      };
    } catch (err: any) {
      return {
        success: false,
        status: 0,
        statusText: 'CONNECTION_ERROR',
        responseTimeMs: Date.now() - startTime,
        error: err.message || 'Failed to connect to external endpoint',
      };
    }
  }

  async syncExternalConnector(connectorId: string) {
    const connector = await this.prisma.integration.findUnique({
      where: { id: connectorId },
      include: {
        organization: { select: { id: true, organizationName: true } },
      },
    });

    if (!connector) {
      throw new NotFoundException(`External Connector with ID '${connectorId}' not found`);
    }

    const config: any = connector.configuration || {};
    const { endpointUrl, method = 'GET', authHeader, customHeaders, fieldMapping = {} } = config;

    if (!endpointUrl) {
      throw new BadRequestException('Connector has no valid Endpoint URL configured');
    }

    const headers: Record<string, string> = {
      'User-Agent': 'Crafzio-API-Connector/1.0',
      'Accept': 'application/json',
    };

    if (authHeader) {
      if (authHeader.toLowerCase().startsWith('bearer ') || authHeader.toLowerCase().startsWith('token ')) {
        headers['Authorization'] = authHeader.trim();
      } else if (authHeader.includes(':')) {
        const [k, ...v] = authHeader.split(':');
        headers[k.trim()] = v.join(':').trim();
      } else {
        headers['Authorization'] = `Bearer ${authHeader.trim()}`;
      }
    }

    if (customHeaders && typeof customHeaders === 'object') {
      Object.assign(headers, customHeaders);
    }

    // 1. Fetch data from external API
    let rawItems: any[] = [];
    try {
      const response = await fetch(endpointUrl.trim(), {
        method: method.toUpperCase(),
        headers,
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status} ${response.statusText}`);
      }

      const body: any = await response.json();
      if (Array.isArray(body)) {
        rawItems = body;
      } else if (body && typeof body === 'object') {
        const arrayKey = Object.keys(body).find((k) => Array.isArray(body[k]));
        if (arrayKey) {
          rawItems = body[arrayKey];
        } else if (body.data && Array.isArray(body.data)) {
          rawItems = body.data;
        } else if (body.items && Array.isArray(body.items)) {
          rawItems = body.items;
        } else if (body.leads && Array.isArray(body.leads)) {
          rawItems = body.leads;
        } else {
          rawItems = [body];
        }
      }
    } catch (fetchErr: any) {
      const updatedConfig = {
        ...config,
        lastSyncAt: new Date().toISOString(),
        lastSyncStatus: 'FAILED',
        lastSyncError: fetchErr.message || 'Fetch failed',
      };
      await this.prisma.integration.update({
        where: { id: connectorId },
        data: { configuration: updatedConfig },
      });
      throw new BadRequestException(`Failed to fetch from college API: ${fetchErr.message}`);
    }

    // 2. Resolve default branch & system user for organization
    const orgId = connector.organizationId;
    let targetBranchId = connector.branchId;
    if (!targetBranchId) {
      const defaultBranch = await this.prisma.branch.findFirst({
        where: { organizationId: orgId, deletedAt: null },
        orderBy: { createdAt: 'asc' },
      });
      if (defaultBranch) targetBranchId = defaultBranch.id;
    }

    const adminUser = await this.prisma.user.findFirst({
      where: { organizationId: orgId, status: 'ACTIVE', deletedAt: null },
      orderBy: { createdAt: 'asc' },
    });
    const systemUserId = adminUser?.id || connector.createdBy || (await this.prisma.user.findFirst({ select: { id: true } }))?.id;

    // 3. Process records, map fields, deduplicate & insert
    let totalFetched = rawItems.length;
    let totalCreated = 0;
    let totalDuplicates = 0;
    let totalErrors = 0;
    const errors: string[] = [];

    const existingLeads = await this.prisma.lead.findMany({
      where: { organizationId: orgId, deletedAt: null },
      select: { mobile: true },
    });
    const existingMobileSet = new Set(existingLeads.map((l) => l.mobile.slice(-10)));

    const mapping = {
      firstName: fieldMapping.firstName || 'firstName',
      lastName: fieldMapping.lastName || 'lastName',
      mobile: fieldMapping.mobile || 'mobile',
      email: fieldMapping.email || 'email',
      course: fieldMapping.course || 'course',
      branchCode: fieldMapping.branchCode || 'branchCode',
      remarks: fieldMapping.remarks || 'remarks',
    };

    let currentTotalCount = await this.prisma.lead.count({ where: { organizationId: orgId } });

    for (const raw of rawItems) {
      try {
        if (!raw || typeof raw !== 'object') continue;

        const rawPhone = String(raw[mapping.mobile] || raw.mobile || raw.phone || raw.contact || raw.contact_no || raw.phone_number || '').trim();
        const cleanMobile = rawPhone.replace(/\D/g, '');
        if (!cleanMobile || cleanMobile.length < 10) {
          totalErrors++;
          continue;
        }

        const last10 = cleanMobile.slice(-10);
        if (existingMobileSet.has(last10)) {
          totalDuplicates++;
          continue;
        }

        const rawFirstName = String(raw[mapping.firstName] || raw.firstName || raw.first_name || raw.student_name || raw.name || 'Student').trim();
        const rawLastName = raw[mapping.lastName] || raw.lastName || raw.last_name || null;
        const rawEmail = raw[mapping.email] || raw.email || null;
        const rawCourse = String(raw[mapping.course] || raw.course || raw.interested_course || raw.program || 'General').trim();
        const rawRemarks = raw[mapping.remarks] || raw.remarks || raw.message || raw.notes || null;

        currentTotalCount++;
        const leadNumber = `LEAD-${1000 + currentTotalCount}`;

        await this.prisma.lead.create({
          data: {
            organizationId: orgId,
            branchId: targetBranchId!,
            leadNumber,
            firstName: rawFirstName,
            lastName: rawLastName ? String(rawLastName).trim() : null,
            mobile: cleanMobile,
            email: rawEmail ? String(rawEmail).trim().toLowerCase() : null,
            interestedCourse: rawCourse || 'General',
            remarks: rawRemarks ? String(rawRemarks).trim() : 'Imported via External College API Connector',
            leadSource: connector.defaultLeadSource || 'College API',
            status: 'Open',
            createdBy: systemUserId!,
          },
        });

        existingMobileSet.add(last10);
        totalCreated++;
      } catch (itemErr: any) {
        totalErrors++;
        if (errors.length < 5) errors.push(itemErr.message);
      }
    }

    const summary = {
      totalFetched,
      totalCreated,
      totalDuplicates,
      totalErrors,
      sampleErrors: errors,
      syncedAt: new Date().toISOString(),
    };

    const updatedConfig = {
      ...config,
      lastSyncAt: summary.syncedAt,
      lastSyncStatus: 'SUCCESS',
      lastSyncSummary: summary,
      lastSyncError: null,
    };

    await this.prisma.integration.update({
      where: { id: connectorId },
      data: {
        configuration: updatedConfig,
        updatedAt: new Date(),
      },
    });

    await this.prisma.webhookLog.create({
      data: {
        organizationId: orgId,
        integrationId: connector.id,
        provider: 'college_api_pull',
        eventType: 'connector.sync',
        requestId: `sync-${Date.now()}`,
        payload: { summary },
        status: totalErrors > 0 && totalCreated === 0 ? 'FAILED' : 'SUCCESS',
        processedAt: new Date(),
      },
    }).catch(() => null);

    await this.logAudit({
      action: 'External API Sync Completed',
      performedBy: 'Crafzio Admin',
      details: { connectorId, ...summary },
    });

    return summary;
  }

  async deleteExternalConnector(id: string) {
    const existing = await this.prisma.integration.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Connector with ID '${id}' not found`);
    }

    await this.prisma.integration.delete({ where: { id } });

    await this.logAudit({
      action: 'External API Connector Deleted',
      performedBy: 'Crafzio Admin',
      details: { connectorId: id, name: existing.name },
    });

    return { success: true, message: 'External API Connector deleted successfully' };
  }
}
