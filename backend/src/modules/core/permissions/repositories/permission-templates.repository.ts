import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../database/prisma.service';
import { CreatePermissionTemplateDto } from '../dto/create-permission-template.dto';
import { UpdatePermissionTemplateDto } from '../dto/update-permission-template.dto';
import { PermissionTemplateQueryDto } from '../dto/permission-template-query.dto';
import { StatusEnum } from '@prisma/client';

@Injectable()
export class PermissionTemplatesRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: CreatePermissionTemplateDto) {
    const totalModules = Array.isArray(data.modules)
      ? data.modules.filter((m: any) => {
          if (!m || !m.permissions) return false;
          return Object.values(m.permissions).some((val) => val === true);
        }).length
      : 0;

    return this.prisma.permissionTemplate.create({
      data: {
        name: data.name,
        description: data.description,
        color: data.color || '#635BFF',
        status: data.status || StatusEnum.ACTIVE,
        totalModules,
        usersAssigned: data.usersAssigned || 0,
        createdBy: data.createdBy || 'Super Admin',
        modules: data.modules,
      },
    });
  }

  private async computeUsersAssignedCountMap(): Promise<{
    users: Array<{ id: string; designation: string | null; permissionTemplateId: string | null }>;
  }> {
    const users = await this.prisma.user.findMany({
      where: {
        deletedAt: null,
        status: StatusEnum.ACTIVE,
      },
      select: {
        id: true,
        designation: true,
        permissionTemplateId: true,
      },
    });

    const nonSuperAdminUsers = users.filter((u) => {
      const d = (u.designation || '').toLowerCase();
      return !d.includes('super admin') && !d.includes('superadmin') && !d.includes('organization admin') && !d.includes('org admin');
    });

    return { users: nonSuperAdminUsers };
  }

  private countUsersForTemplate(
    tpl: { id: string; name: string },
    users: Array<{ id: string; designation: string | null; permissionTemplateId: string | null }>,
  ): number {
    const tplNameLower = tpl.name.trim().toLowerCase();
    return users.filter((u) => {
      if (u.permissionTemplateId) {
        return u.permissionTemplateId === tpl.id;
      }
      return Boolean(u.designation && u.designation.trim().toLowerCase() === tplNameLower);
    }).length;
  }

  async findAll(query: PermissionTemplateQueryDto) {
    const { page = 1, limit = 50, search, status } = query;
    const skip = (page - 1) * limit;

    const where: any = {
      deletedAt: null,
    };

    if (status) {
      where.status = status;
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [items, total, userScope] = await Promise.all([
      this.prisma.permissionTemplate.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.permissionTemplate.count({ where }),
      this.computeUsersAssignedCountMap(),
    ]);

    const enrichedItems = items.map((tpl) => ({
      ...tpl,
      usersAssigned: this.countUsersForTemplate(tpl, userScope.users),
    }));

    return { items: enrichedItems, total };
  }

  async findById(id: string) {
    const tpl = await this.prisma.permissionTemplate.findFirst({
      where: { id, deletedAt: null },
    });
    if (!tpl) return null;
    const { users } = await this.computeUsersAssignedCountMap();
    return {
      ...tpl,
      usersAssigned: this.countUsersForTemplate(tpl, users),
    };
  }

  async findByName(name: string) {
    return this.prisma.permissionTemplate.findFirst({
      where: { name, deletedAt: null },
    });
  }

  async update(id: string, data: UpdatePermissionTemplateDto) {
    let totalModules: number | undefined = undefined;
    if (data.modules && Array.isArray(data.modules)) {
      totalModules = data.modules.filter((m: any) => {
        if (!m || !m.permissions) return false;
        return Object.values(m.permissions).some((val) => val === true);
      }).length;
    }

    return this.prisma.permissionTemplate.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.color !== undefined && { color: data.color }),
        ...(data.status !== undefined && { status: data.status }),
        ...(data.usersAssigned !== undefined && { usersAssigned: data.usersAssigned }),
        ...(data.createdBy !== undefined && { createdBy: data.createdBy }),
        ...(data.modules !== undefined && { modules: data.modules }),
        ...(totalModules !== undefined && { totalModules }),
      },
    });
  }

  async remove(id: string) {
    return this.prisma.permissionTemplate.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        status: StatusEnum.DELETED,
      },
    });
  }
}
