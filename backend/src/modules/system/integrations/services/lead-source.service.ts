import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../../database/prisma.service';
import { CreateLeadSourceDto } from '../dto/create-lead-source.dto';
import { StatusEnum } from '@prisma/client';

const DEFAULT_SOURCES = [
  { name: 'Website', type: 'SYSTEM', description: 'Leads submitted via online website enquiry form' },
  { name: 'Facebook', type: 'SYSTEM', description: 'Leads from Facebook Lead Generation Ads' },
  { name: 'Google Ads', type: 'SYSTEM', description: 'Leads from Google Search & Display Ads' },
  { name: 'WhatsApp', type: 'SYSTEM', description: 'Inbound chat enquiries from WhatsApp' },
  { name: 'Walk-in', type: 'SYSTEM', description: 'Physical campus walk-in student visits' },
  { name: 'Referral', type: 'SYSTEM', description: 'Student or alumni referral' },
  { name: 'Phone', type: 'SYSTEM', description: 'Inbound phone calls' },
  { name: 'Excel Import', type: 'SYSTEM', description: 'Bulk Excel/CSV data import' },
  { name: 'Manual Entry', type: 'SYSTEM', description: 'Direct CRM manual lead entry' },
];

@Injectable()
export class LeadSourceService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Seed default lead sources for organization if missing
   */
  async ensureDefaultLeadSources(organizationId: string) {
    if (!organizationId) return;

    for (const src of DEFAULT_SOURCES) {
      await this.prisma.leadSource.upsert({
        where: {
          organizationId_name: {
            organizationId,
            name: src.name,
          },
        },
        create: {
          organizationId,
          name: src.name,
          code: src.name.toUpperCase().replace(/\s+/g, '_'),
          type: src.type,
          description: src.description,
          status: StatusEnum.ACTIVE,
        },
        update: {},
      }).catch(() => null);
    }
  }

  /**
   * List all lead sources for an organization
   */
  async getOrganizationLeadSources(organizationId: string) {
    await this.ensureDefaultLeadSources(organizationId);

    const sources = await this.prisma.leadSource.findMany({
      where: { organizationId },
      orderBy: [
        { type: 'asc' },
        { name: 'asc' },
      ],
    });

    return sources;
  }

  /**
   * Create custom lead source
   */
  async createLeadSource(organizationId: string, userId: string, dto: CreateLeadSourceDto) {
    const cleanName = (dto.name || '').trim();
    if (!cleanName) throw new BadRequestException('Lead source name is required');

    const existing = await this.prisma.leadSource.findFirst({
      where: { organizationId, name: { equals: cleanName, mode: 'insensitive' } },
    });
    if (existing) {
      throw new BadRequestException(`Lead source '${cleanName}' already exists`);
    }

    return this.prisma.leadSource.create({
      data: {
        organizationId,
        name: cleanName,
        code: dto.code || cleanName.toUpperCase().replace(/\s+/g, '_'),
        type: dto.type || 'CUSTOM',
        description: dto.description || null,
        status: dto.status || StatusEnum.ACTIVE,
        createdBy: userId,
      },
    });
  }

  /**
   * Update lead source
   */
  async updateLeadSource(organizationId: string, id: string, userId: string, dto: Partial<CreateLeadSourceDto>) {
    const source = await this.prisma.leadSource.findFirst({
      where: { id, organizationId },
    });
    if (!source) throw new NotFoundException('Lead source not found');

    if (dto.name && dto.name.trim() !== source.name) {
      const duplicate = await this.prisma.leadSource.findFirst({
        where: { organizationId, name: { equals: dto.name.trim(), mode: 'insensitive' }, id: { not: id } },
      });
      if (duplicate) throw new BadRequestException(`Lead source '${dto.name.trim()}' already exists`);
    }

    return this.prisma.leadSource.update({
      where: { id },
      data: {
        name: dto.name ? dto.name.trim() : source.name,
        description: dto.description ?? source.description,
        status: dto.status ?? source.status,
        updatedBy: userId,
      },
    });
  }

  /**
   * Toggle lead source status (ACTIVE/INACTIVE)
   */
  async updateStatus(organizationId: string, id: string, userId: string, status: StatusEnum) {
    const source = await this.prisma.leadSource.findFirst({
      where: { id, organizationId },
    });
    if (!source) throw new NotFoundException('Lead source not found');

    return this.prisma.leadSource.update({
      where: { id },
      data: {
        status,
        updatedBy: userId,
      },
    });
  }
}
