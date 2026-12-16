import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../database/prisma.service';
import { CreateSystemModuleDto } from '../dto/create-system-module.dto';
import { UpdateSystemModuleDto } from '../dto/update-system-module.dto';
import { SystemModuleQueryDto } from '../dto/system-module-query.dto';
import { StatusEnum } from '@prisma/client';

@Injectable()
export class SystemModulesRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: CreateSystemModuleDto) {
    return this.prisma.systemModule.create({
      data: {
        name: data.name,
        subText: data.subText,
        icon: data.icon,
        isSystem: data.isSystem ?? false,
        status: data.status || StatusEnum.ACTIVE,
      },
      include: {
        permissions: {
          where: { deletedAt: null },
        },
      },
    });
  }

  async findAll(query: SystemModuleQueryDto) {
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
        { subText: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.systemModule.findMany({
        where,
        skip,
        take: limit,
        orderBy: { name: 'asc' },
        include: {
          permissions: {
            where: { deletedAt: null },
            orderBy: { createdAt: 'asc' },
          },
        },
      }),
      this.prisma.systemModule.count({ where }),
    ]);

    return { items, total };
  }

  async findById(id: string) {
    return this.prisma.systemModule.findFirst({
      where: { id, deletedAt: null },
      include: {
        permissions: {
          where: { deletedAt: null },
          orderBy: { createdAt: 'asc' },
        },
      },
    });
  }

  async findByName(name: string) {
    return this.prisma.systemModule.findFirst({
      where: { name, deletedAt: null },
      include: {
        permissions: {
          where: { deletedAt: null },
        },
      },
    });
  }

  async update(id: string, data: UpdateSystemModuleDto) {
    return this.prisma.systemModule.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.subText !== undefined && { subText: data.subText }),
        ...(data.icon !== undefined && { icon: data.icon }),
        ...(data.isSystem !== undefined && { isSystem: data.isSystem }),
        ...(data.status !== undefined && { status: data.status }),
      },
      include: {
        permissions: {
          where: { deletedAt: null },
        },
      },
    });
  }

  async remove(id: string) {
    return this.prisma.systemModule.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        status: StatusEnum.DELETED,
      },
    });
  }
}
