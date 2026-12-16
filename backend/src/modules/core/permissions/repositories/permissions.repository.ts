import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../database/prisma.service';
import { CreatePermissionDto } from '../dto/create-permission.dto';
import { UpdatePermissionDto } from '../dto/update-permission.dto';
import { StatusEnum } from '@prisma/client';

@Injectable()
export class PermissionsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: CreatePermissionDto) {
    return this.prisma.permission.create({
      data: {
        moduleId: data.moduleId,
        name: data.name,
        actionKey: data.actionKey,
        description: data.description,
        isDefault: data.isDefault ?? false,
        status: data.status || StatusEnum.ACTIVE,
      },
    });
  }

  async findByModuleId(moduleId: string) {
    return this.prisma.permission.findMany({
      where: { moduleId, deletedAt: null },
      orderBy: { createdAt: 'asc' },
    });
  }

  async findById(id: string) {
    return this.prisma.permission.findFirst({
      where: { id, deletedAt: null },
      include: { module: true },
    });
  }

  async findByActionKey(actionKey: string) {
    return this.prisma.permission.findFirst({
      where: { actionKey, deletedAt: null },
    });
  }

  async update(id: string, data: UpdatePermissionDto) {
    return this.prisma.permission.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.actionKey !== undefined && { actionKey: data.actionKey }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.isDefault !== undefined && { isDefault: data.isDefault }),
        ...(data.status !== undefined && { status: data.status }),
      },
    });
  }

  async remove(id: string) {
    return this.prisma.permission.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        status: StatusEnum.DELETED,
      },
    });
  }
}
