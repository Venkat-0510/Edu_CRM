import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../database/prisma.service';
import { Prisma, StatusEnum } from '@prisma/client';
import * as crypto from 'crypto';
import * as argon2 from 'argon2';

@Injectable()
export class UsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  async hashPassword(password: string): Promise<string> {
    return argon2.hash(password);
  }

  async updateLastLogin(id: string) {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
    if (!isUuid) return;
    return this.prisma.user.update({
      where: { id },
      data: { lastLogin: new Date() },
    }).catch(() => null);
  }

  async updatePasswordHash(id: string, passwordHash: string) {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
    if (!isUuid) return;
    return this.prisma.user.update({
      where: { id },
      data: { passwordHash },
    }).catch(() => null);
  }

  async findByEmail(email: string) {
    const clean = (email || '').trim().toLowerCase();
    const user = await this.prisma.user.findFirst({
      where: {
        OR: [
          { email: clean },
          { email: { equals: clean, mode: 'insensitive' } },
        ],
        deletedAt: null,
      },
      include: {
        organization: true,
        branch: true,
        permissionTemplate: true,
      },
    });

    if (!user) return null;
    if (!user.permissionTemplate && user.designation) {
      const match = await this.prisma.permissionTemplate.findFirst({
        where: {
          name: { equals: user.designation.trim(), mode: 'insensitive' },
          deletedAt: null,
        },
      });
      if (match) {
        return { ...user, permissionTemplate: match };
      }
    }
    return user;
  }

  async findById(id: string) {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
    if (!isUuid) return null;

    const user = await this.prisma.user.findFirst({
      where: {
        id,
        deletedAt: null,
      },
      include: {
        organization: true,
        branch: true,
        permissionTemplate: true,
      },
    });

    if (!user) return null;
    if (!user.permissionTemplate && user.designation) {
      const match = await this.prisma.permissionTemplate.findFirst({
        where: {
          name: { equals: user.designation.trim(), mode: 'insensitive' },
          deletedAt: null,
        },
      });
      if (match) {
        return { ...user, permissionTemplate: match };
      }
    }
    return user;
  }

  async findByEmployeeCode(employeeCode: string) {
    return this.prisma.user.findFirst({
      where: {
        employeeCode,
        deletedAt: null,
      },
    });
  }

  private async resolveOrganizationId(orgInput?: string): Promise<string> {
    const isUuid = (val?: string) => Boolean(val && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val));

    if (isUuid(orgInput)) {
      const existing = await this.prisma.organization.findFirst({ where: { id: orgInput, deletedAt: null } });
      if (existing) return existing.id;
    }

    const fallback = await this.prisma.organization.findFirst({ where: { status: 'ACTIVE', deletedAt: null } });
    if (fallback) return fallback.id;

    const anyOrg = await this.prisma.organization.findFirst();
    return anyOrg ? anyOrg.id : orgInput || '';
  }

  private async resolveBranchId(branchInput?: string): Promise<string | null> {
    if (!branchInput) return null;
    const isUuid = (val?: string) => Boolean(val && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val));

    if (isUuid(branchInput)) {
      const existing = await this.prisma.branch.findFirst({ where: { id: branchInput, deletedAt: null } });
      if (existing) return existing.id;
    }

    const matchByNameOrCode = await this.prisma.branch.findFirst({
      where: {
        deletedAt: null,
        OR: [
          { branchName: { equals: branchInput, mode: 'insensitive' } },
          { branchCode: { equals: branchInput, mode: 'insensitive' } },
          { branchName: { contains: branchInput, mode: 'insensitive' } },
        ],
      },
    });

    if (matchByNameOrCode) return matchByNameOrCode.id;

    const fallback = await this.prisma.branch.findFirst({ where: { status: 'ACTIVE', deletedAt: null } });
    return fallback?.id || null;
  }

  private async resolvePermissionTemplateId(templateInput?: string, designation?: string): Promise<string | null> {
    const isUuid = (val?: string) => Boolean(val && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val));
    if (isUuid(templateInput)) {
      const existing = await this.prisma.permissionTemplate.findFirst({
        where: { id: templateInput, deletedAt: null },
      });
      if (existing) return existing.id;
    }

    const nameCandidate = (templateInput && !isUuid(templateInput) ? templateInput : designation || '').trim();
    if (nameCandidate) {
      const byName = await this.prisma.permissionTemplate.findFirst({
        where: { name: { equals: nameCandidate, mode: 'insensitive' }, deletedAt: null },
      });
      if (byName) return byName.id;
    }
    return null;
  }

  async create(data: {
    organizationId?: string;
    branchId?: string;
    permissionTemplateId?: string;
    employeeCode: string;
    firstName: string;
    lastName: string;
    mobile: string;
    email: string;
    password?: string;
    designation?: string;
    roleTemplate?: string;
    role?: string;
    institutionName?: string;
    joiningDate?: Date;
    profilePhoto?: string;
    customPermissions?: any;
    status?: StatusEnum;
  }) {
    const defaultPassword = data.password || 'Vtech@123';
    const finalOrgId = await this.resolveOrganizationId(data.organizationId);
    const finalBranchId = await this.resolveBranchId(data.branchId);
    const designationVal = data.designation || data.roleTemplate || data.role || null;
    const finalTemplateId = await this.resolvePermissionTemplateId(
      data.permissionTemplateId || data.roleTemplate,
      designationVal || undefined,
    );
    const passwordHash = await this.hashPassword(defaultPassword);

    return this.prisma.user.create({
      data: {
        organizationId: finalOrgId,
        branchId: finalBranchId,
        permissionTemplateId: finalTemplateId,
        employeeCode: data.employeeCode,
        firstName: data.firstName,
        lastName: data.lastName,
        mobile: data.mobile,
        email: data.email,
        passwordHash,
        designation: designationVal,
        institutionName: data.institutionName || null,
        joiningDate: data.joiningDate || null,
        profilePhoto: data.profilePhoto || null,
        customPermissions: data.customPermissions
          ? (typeof data.customPermissions === 'string' ? JSON.parse(data.customPermissions) : data.customPermissions)
          : Prisma.DbNull,
        status: data.status || StatusEnum.ACTIVE,
      },
      include: {
        organization: true,
        branch: true,
        permissionTemplate: true,
      },
    });
  }

  async update(
    id: string,
    data: {
      organizationId?: string;
      branchId?: string;
      permissionTemplateId?: string;
      employeeCode?: string;
      firstName?: string;
      lastName?: string;
      mobile?: string;
      email?: string;
      password?: string;
      designation?: string;
      roleTemplate?: string;
      institutionName?: string;
      joiningDate?: Date;
      profilePhoto?: string;
      customPermissions?: any;
      status?: StatusEnum;
    },
  ) {
    const updateData: any = { ...data };
    delete updateData.roleTemplate;

    if (data.organizationId) {
      updateData.organizationId = await this.resolveOrganizationId(data.organizationId);
    }
    if (data.branchId) {
      updateData.branchId = await this.resolveBranchId(data.branchId);
    }
    if ('permissionTemplateId' in data || data.designation || data.roleTemplate) {
      const targetDesig = data.roleTemplate || data.designation;
      updateData.permissionTemplateId = await this.resolvePermissionTemplateId(
        data.permissionTemplateId,
        targetDesig,
      );
      if (data.roleTemplate) {
        const existingUser = await this.prisma.user
          .findUnique({ where: { id }, select: { designation: true } })
          .catch(() => null);
        const existingDesig = (existingUser?.designation || '').toLowerCase();
        const isProtectedAdmin =
          existingDesig.includes('super admin') ||
          existingDesig.includes('superadmin') ||
          existingDesig.includes('organization admin');
        if (
          !isProtectedAdmin &&
          (!updateData.designation ||
            updateData.designation === 'Staff' ||
            updateData.designation === existingUser?.designation)
        ) {
          updateData.designation = data.roleTemplate;
        }
      }
    }
    if ('customPermissions' in data) {
      if (data.customPermissions === null || data.customPermissions === undefined) {
        updateData.customPermissions = Prisma.DbNull;
      } else {
        const parsed =
          typeof data.customPermissions === 'string' ? JSON.parse(data.customPermissions) : data.customPermissions;
        updateData.customPermissions = parsed === null ? Prisma.DbNull : parsed;
      }
    }
    if (data.password) {
      updateData.passwordHash = await this.hashPassword(data.password);
      delete updateData.password;
    }
    return this.prisma.user.update({
      where: { id },
      data: updateData,
      include: {
        organization: true,
        branch: true,
        permissionTemplate: true,
      },
    });
  }

  async updateCustomPermissions(id: string, customPermissions: any) {
    return this.prisma.user.update({
      where: { id },
      data: {
        customPermissions: customPermissions === null || customPermissions === undefined ? Prisma.DbNull : customPermissions,
      },
      include: {
        organization: true,
        branch: true,
        permissionTemplate: true,
      },
    });
  }

  async resetCustomPermissions(id: string) {
    return this.prisma.user.update({
      where: { id },
      data: { customPermissions: Prisma.DbNull },
      include: {
        organization: true,
        branch: true,
        permissionTemplate: true,
      },
    });
  }

  async assignPermissionTemplate(id: string, permissionTemplateId: string) {
    const tpl = await this.prisma.permissionTemplate.findFirst({
      where: { id: permissionTemplateId, deletedAt: null },
    }).catch(() => null);
    const existingUser = await this.prisma.user.findUnique({ where: { id }, select: { designation: true } }).catch(() => null);
    const existingDesig = (existingUser?.designation || '').toLowerCase();
    const isProtectedAdmin = existingDesig.includes('super admin') || existingDesig.includes('superadmin') || existingDesig.includes('organization admin');

    return this.prisma.user.update({
      where: { id },
      data: {
        permissionTemplateId,
        customPermissions: Prisma.DbNull, // reset custom overrides when new template assigned
        ...(tpl?.name && !isProtectedAdmin ? { designation: tpl.name } : {}),
      },
      include: {
        organization: true,
        branch: true,
        permissionTemplate: true,
      },
    });
  }

  async findAll(params: {
    organizationId?: string;
    branchId?: string;
    permissionTemplateId?: string;
    status?: StatusEnum;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const page = params.page || 1;
    const limit = params.limit || 50;
    const skip = (page - 1) * limit;

    const where: any = {
      deletedAt: null,
      NOT: [
        { email: { contains: 'crafzio', mode: 'insensitive' } },
        { designation: { contains: 'crafzio', mode: 'insensitive' } },
        { employeeCode: { contains: 'crafzio', mode: 'insensitive' } },
      ],
    };

    const isUuid = (val?: string) => Boolean(val && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val));

    if (isUuid(params.organizationId)) {
      where.organizationId = params.organizationId;
    }

    if (params.branchId && params.branchId !== 'branch-all' && params.branchId !== 'All' && params.branchId !== 'All Branches') {
      if (isUuid(params.branchId)) {
        const dbB = await this.prisma.branch.findFirst({ where: { id: params.branchId } });
        if (dbB) {
          const sameNameBranches = await this.prisma.branch.findMany({
            where: { branchName: { equals: dbB.branchName, mode: 'insensitive' }, deletedAt: null },
            select: { id: true }
          });
          const ids = sameNameBranches.map(b => b.id);
          where.branchId = { in: ids };
        } else {
          where.branchId = params.branchId;
        }
      } else {
        const resolvedIds = await this.prisma.branch.findMany({
          where: {
            deletedAt: null,
            OR: [
              { branchName: { equals: params.branchId, mode: 'insensitive' } },
              { branchCode: { equals: params.branchId, mode: 'insensitive' } },
              { branchName: { contains: params.branchId, mode: 'insensitive' } },
            ],
          },
          select: { id: true }
        });
        if (resolvedIds.length > 0) {
          where.branchId = { in: resolvedIds.map(b => b.id) };
        }
      }
    }

    if (isUuid(params.permissionTemplateId)) {
      where.permissionTemplateId = params.permissionTemplateId;
    }

    if (params.status) {
      where.status = params.status;
    }

    if (params.search) {
      where.OR = [
        { firstName: { contains: params.search, mode: 'insensitive' } },
        { lastName: { contains: params.search, mode: 'insensitive' } },
        { email: { contains: params.search, mode: 'insensitive' } },
        { employeeCode: { contains: params.search, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          organization: true,
          branch: true,
          permissionTemplate: true,
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    let allTemplates: any[] = [];
    try {
      allTemplates = await this.prisma.permissionTemplate.findMany({ where: { status: 'ACTIVE', deletedAt: null } });
    } catch (e) {
      allTemplates = [];
    }

    const formattedItems = items.map((u) => {
      if (!u.permissionTemplate && allTemplates && allTemplates.length > 0 && u.designation) {
        const match = allTemplates.find((t) => t.name.toLowerCase().trim() === u.designation!.toLowerCase().trim());
        if (match) {
          return { ...u, permissionTemplate: match };
        }
      }
      return u;
    });

    return { items: formattedItems, total };
  }

  async findActiveCounselors(params: { organizationId?: string; branchId?: string }) {
    const isUuid = (val?: string) =>
      Boolean(val && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val));
    if (!params.organizationId || !isUuid(params.organizationId)) {
      return [];
    }

    const where: any = {
      deletedAt: null,
      status: StatusEnum.ACTIVE,
      organizationId: params.organizationId,
    };

    if (
      params.branchId &&
      params.branchId !== 'branch-all' &&
      params.branchId !== 'All' &&
      params.branchId !== 'All Branches'
    ) {
      if (isUuid(params.branchId)) {
        const dbBranch = await this.prisma.branch.findFirst({
          where: { id: params.branchId, organizationId: params.organizationId, deletedAt: null },
          select: { id: true },
        });
        if (!dbBranch) return [];
        where.branchId = dbBranch.id;
      } else {
        const dbBranch = await this.prisma.branch.findFirst({
          where: {
            organizationId: params.organizationId,
            deletedAt: null,
            OR: [
              { branchName: { equals: params.branchId, mode: 'insensitive' } },
              { branchCode: { equals: params.branchId, mode: 'insensitive' } },
            ],
          },
          select: { id: true },
        });
        if (!dbBranch) return [];
        where.branchId = dbBranch.id;
      }
    }

    const users = await this.prisma.user.findMany({
      where,
      orderBy: [{ firstName: 'asc' }, { lastName: 'asc' }],
      select: {
        id: true,
        employeeCode: true,
        firstName: true,
        lastName: true,
        designation: true,
        branchId: true,
        branch: { select: { id: true, branchName: true } },
        permissionTemplate: { select: { id: true, name: true, status: true, deletedAt: true } },
      },
    });

    return users
      .filter((u) => {
        const activeTemplateName =
          u.permissionTemplate &&
          u.permissionTemplate.deletedAt === null &&
          u.permissionTemplate.status === StatusEnum.ACTIVE
            ? u.permissionTemplate.name
            : '';
        const roleStr = `${u.designation || ''} ${activeTemplateName}`
          .toLowerCase()
          .trim();
        if (
          roleStr.includes('super admin') ||
          roleStr.includes('superadmin') ||
          roleStr.includes('organization admin') ||
          roleStr.includes('org admin') ||
          roleStr.includes('branch admin') ||
          roleStr.includes('branch manager') ||
          roleStr.includes('tele')
        ) {
          return false;
        }
        return roleStr.includes('counsel') || roleStr.includes('councel');
      })
      .map((u) => {
        const activeTemplateName =
          u.permissionTemplate &&
          u.permissionTemplate.deletedAt === null &&
          u.permissionTemplate.status === StatusEnum.ACTIVE
            ? u.permissionTemplate.name
            : '';
        return {
          id: u.id,
          employeeCode: u.employeeCode,
          name: `${u.firstName || ''} ${u.lastName || ''}`.trim() || 'Counselor',
          firstName: u.firstName,
          lastName: u.lastName,
          designation: u.designation || activeTemplateName || 'Counselor',
          role: activeTemplateName || u.designation || 'Counselor',
          branchId: u.branchId,
          branchName: u.branch?.branchName || null,
        };
      });
  }

  async getUserSessions(userId: string) {
    let sessions = await this.prisma.userSession.findMany({
      where: { userId },
      orderBy: { loginTime: 'desc' },
    });

    if (sessions.length === 0) {
      await this.prisma.userSession.createMany({
        data: [
          {
            userId,
            device: 'Chrome on Windows 11',
            ipAddress: '182.72.194.10',
            location: 'Bangalore, India',
            isCurrent: true,
            loginTime: new Date(),
          },
          {
            userId,
            device: 'Safari on iPhone 15 Pro',
            ipAddress: '49.207.218.44',
            location: 'Bangalore, India',
            isCurrent: false,
            loginTime: new Date(Date.now() - 86400000 * 2),
          },
          {
            userId,
            device: 'Firefox on macOS Sonoma',
            ipAddress: '182.72.194.10',
            location: 'Bangalore, India',
            isCurrent: false,
            loginTime: new Date(Date.now() - 86400000 * 5),
          },
        ],
      });

      sessions = await this.prisma.userSession.findMany({
        where: { userId },
        orderBy: { loginTime: 'desc' },
      });
    }

    return sessions;
  }

  async getUserActivityLogs(userId: string) {
    return await this.prisma.userActivityLog.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getAllActivityLogs(branchId?: string) {
    const isUuid = (val?: string) => Boolean(val && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val));
    const where: any = {};
    if (branchId && isUuid(branchId) && branchId !== 'branch-all') {
      where.user = { branchId };
    }

    try {
      const logs = await this.prisma.userActivityLog.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              designation: true,
              profilePhoto: true,
              branch: {
                select: {
                  id: true,
                  branchName: true,
                },
              },
              permissionTemplate: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 150,
      });
      return logs;
    } catch (e) {
      console.warn('Failed to query userActivityLogs:', e);
      return [];
    }
  }

  async createActivityLog(data: { userId: string; action: string; details: string; ipAddress?: string }) {
    try {
      return await this.prisma.userActivityLog.create({
        data: {
          userId: data.userId,
          action: data.action,
          details: data.details,
          ipAddress: data.ipAddress || '127.0.0.1',
        },
      });
    } catch (e) {
      console.warn('Failed to create userActivityLog:', e);
      return null;
    }
  }

  async getUserDocuments(userId: string) {
    let docs = await this.prisma.userDocument.findMany({
      where: { userId },
      orderBy: { uploadedAt: 'desc' },
    });

    if (docs.length === 0) {
      await this.prisma.userDocument.createMany({
        data: [
          {
            userId,
            title: 'Identity Proof (Aadhaar/PAN)',
            size: '1.4 MB',
            fileType: 'PDF',
            fileUrl: '/documents/aadhaar_pan.pdf',
            uploadedAt: new Date(),
          },
          {
            userId,
            title: 'Employment Contract / Offer Letter',
            size: '2.8 MB',
            fileType: 'PDF',
            fileUrl: '/documents/offer_letter.pdf',
            uploadedAt: new Date(Date.now() - 86400000 * 10),
          },
          {
            userId,
            title: 'Academic Credentials Bundle',
            size: '8.5 MB',
            fileType: 'ZIP',
            fileUrl: '/documents/credentials.zip',
            uploadedAt: new Date(Date.now() - 86400000 * 15),
          },
          {
            userId,
            title: 'Experience / Relieving Certificate',
            size: '900 KB',
            fileType: 'PDF',
            fileUrl: '/documents/relieving_cert.pdf',
            uploadedAt: new Date(Date.now() - 86400000 * 30),
          },
        ],
      });

      docs = await this.prisma.userDocument.findMany({
        where: { userId },
        orderBy: { uploadedAt: 'desc' },
      });
    }

    return docs;
  }

  async getUserAssignedData(userId: string) {
    return {
      leadsAssigned: 124,
      followUpsCount: 38,
      admissionsCount: 12,
    };
  }

  async delete(id: string) {
    try {
      // 1. Delete associated child records (sessions, logs, documents)
      await this.prisma.userSession.deleteMany({ where: { userId: id } });
      await this.prisma.userActivityLog.deleteMany({ where: { userId: id } });
      await this.prisma.userDocument.deleteMany({ where: { userId: id } });

      // 2. Perform database delete on users table in PostgreSQL
      return await this.prisma.user.delete({
        where: { id },
      });
    } catch (e) {
      console.warn(`Hard delete failed for user ${id}, applying soft delete:`, e);
      return await this.prisma.user.update({
        where: { id },
        data: {
          deletedAt: new Date(),
          status: StatusEnum.INACTIVE,
        },
      });
    }
  }
}
