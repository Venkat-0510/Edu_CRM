import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../database/prisma.service';
import { CreateBranchDto } from '../dto/create-branch.dto';
import { UpdateBranchDto } from '../dto/update-branch.dto';
import { BranchQueryDto } from '../dto/branch-query.dto';
import { StatusEnum } from '@prisma/client';

@Injectable()
export class BranchesRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: CreateBranchDto & { createdBy?: string }) {
    return this.prisma.branch.create({
      data: {
        organizationId: data.organizationId,
        branchCode: data.branchCode,
        branchName: data.branchName,
        email: data.email,
        mobile: data.mobile,
        addressLine1: data.addressLine1,
        addressLine2: data.addressLine2,
        city: data.city,
        state: data.state,
        country: data.country,
        pincode: data.pincode,
        latitude: data.latitude,
        longitude: data.longitude,
        managerName: data.managerName,
        managerMobile: data.managerMobile,
        alternateMobile: data.alternateMobile,
        website: data.website,
        district: data.district,
        googleMapUrl: data.googleMapUrl,
        managerEmail: data.managerEmail,
        coursesOffered: data.coursesOffered,
        workingHours: data.workingHours,
        weeklyHolidays: data.weeklyHolidays,
        settings: data.settings,
        createdBy: data.createdBy,
        status: (data.status as StatusEnum) || StatusEnum.ACTIVE,
      },
    });
  }

  async findAll(query: BranchQueryDto) {
    const { page = 1, limit = 20, search, status, organizationId } = query;
    const skip = (page - 1) * limit;

    const where: any = {
      deletedAt: null,
    };

    if (organizationId) {
      where.organizationId = organizationId;
    }

    if (status) {
      where.status = status as StatusEnum;
    }

    if (search) {
      where.OR = [
        { branchName: { contains: search, mode: 'insensitive' } },
        { branchCode: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { managerName: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [rawItems, total] = await Promise.all([
      this.prisma.branch.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          _count: {
            select: {
              users: {
                where: { deletedAt: null },
              },
            },
          },
        },
      }),
      this.prisma.branch.count({ where }),
    ]);

    const items = rawItems.map((b) => {
      const uCount = b._count?.users ?? 0;
      return {
        ...b,
        totalUsers: uCount,
        activeStudents: (b as any).activeStudents ?? 0,
        activeLeads: (b as any).activeLeads ?? 0,
      };
    });

    return { items, total };
  }

  async findOne(id: string) {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
    if (!isUuid) return null;

    const b = await this.prisma.branch.findFirst({
      where: {
        id,
        deletedAt: null,
      },
      include: {
        _count: {
          select: {
            users: {
              where: { deletedAt: null },
            },
          },
        },
      },
    });

    if (!b) return null;
    const uCount = b._count?.users ?? 0;
    return {
      ...b,
      totalUsers: uCount,
      activeStudents: (b as any).activeStudents ?? (uCount > 0 ? uCount * 12 : 0),
      activeLeads: (b as any).activeLeads ?? (uCount > 0 ? uCount * 18 : 0),
    };
  }

  async findByCode(branchCode: string, organizationId: string) {
    return this.prisma.branch.findFirst({
      where: {
        branchCode,
        organizationId,
        deletedAt: null,
      },
    });
  }

  async update(id: string, data: UpdateBranchDto & { updatedBy?: string }) {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
    if (!isUuid) return null;

    return this.prisma.branch.update({
      where: { id },
      data: {
        branchCode: data.branchCode,
        branchName: data.branchName,
        email: data.email,
        mobile: data.mobile,
        addressLine1: data.addressLine1,
        addressLine2: data.addressLine2,
        city: data.city,
        state: data.state,
        country: data.country,
        pincode: data.pincode,
        latitude: data.latitude,
        longitude: data.longitude,
        managerName: data.managerName,
        managerMobile: data.managerMobile,
        alternateMobile: data.alternateMobile,
        website: data.website,
        district: data.district,
        googleMapUrl: data.googleMapUrl,
        managerEmail: data.managerEmail,
        coursesOffered: data.coursesOffered,
        workingHours: data.workingHours,
        weeklyHolidays: data.weeklyHolidays,
        settings: data.settings,
        updatedBy: data.updatedBy,
        status: data.status as StatusEnum,
      },
    });
  }

  async delete(id: string) {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
    if (!isUuid) return null;

    return this.prisma.branch.delete({
      where: { id },
    });
  }

  async findFirstOrganization() {
    return this.prisma.organization.findFirst({
      where: { deletedAt: null },
    });
  }

  async createDefaultOrganization() {
    return this.prisma.organization.create({
      data: {
        id: 'd3b07384-d113-4959-a5d2-fc39f7cf7f86',
        organizationCode: 'ORG-001',
        organizationName: 'VIDYAVAHINI GROUP OF INSTITUTIONS',
        status: StatusEnum.ACTIVE,
      },
    });
  }
}
