import { Injectable, BadRequestException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../../../database/prisma.service';
import { CreateIntegrationDto } from '../dto/create-integration.dto';
import { StatusEnum } from '@prisma/client';

@Injectable()
export class IntegrationService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Get all integrations for an organization
   */
  async getOrganizationIntegrations(organizationId: string) {
    const integrations = await this.prisma.integration.findMany({
      where: { organizationId },
      include: {
        branch: { select: { id: true, branchName: true, branchCode: true } },
        apiKeys: { select: { id: true, name: true, keyPrefix: true, status: true, lastUsedAt: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return integrations;
  }

  /**
   * Create an integration
   */
  async createIntegration(organizationId: string, userId: string, dto: CreateIntegrationDto) {
    if (dto.branchId) {
      const branch = await this.prisma.branch.findFirst({
        where: { id: dto.branchId, organizationId, deletedAt: null },
      });
      if (!branch) throw new ForbiddenException('Branch does not belong to your organization');
    }

    return this.prisma.integration.create({
      data: {
        organizationId,
        branchId: dto.branchId || null,
        integrationType: dto.integrationType.toUpperCase(),
        provider: dto.provider.toLowerCase(),
        name: dto.name,
        defaultLeadSource: dto.defaultLeadSource || 'Website',
        configuration: dto.configuration || {},
        status: StatusEnum.ACTIVE,
        createdBy: userId,
      },
      include: {
        branch: { select: { id: true, branchName: true, branchCode: true } },
      },
    });
  }

  /**
   * Update integration
   */
  async updateIntegration(organizationId: string, id: string, userId: string, dto: Partial<CreateIntegrationDto>) {
    const integration = await this.prisma.integration.findFirst({
      where: { id, organizationId },
    });
    if (!integration) throw new NotFoundException('Integration not found');

    if (dto.branchId) {
      const branch = await this.prisma.branch.findFirst({
        where: { id: dto.branchId, organizationId, deletedAt: null },
      });
      if (!branch) throw new ForbiddenException('Branch does not belong to your organization');
    }

    return this.prisma.integration.update({
      where: { id },
      data: {
        name: dto.name ?? integration.name,
        branchId: dto.branchId ?? integration.branchId,
        defaultLeadSource: dto.defaultLeadSource ?? integration.defaultLeadSource,
        configuration: dto.configuration ?? integration.configuration,
        updatedBy: userId,
      },
      include: {
        branch: { select: { id: true, branchName: true, branchCode: true } },
      },
    });
  }

  /**
   * Update integration status (ACTIVE/INACTIVE)
   */
  async updateStatus(organizationId: string, id: string, userId: string, status: StatusEnum) {
    const integration = await this.prisma.integration.findFirst({
      where: { id, organizationId },
    });
    if (!integration) throw new NotFoundException('Integration not found');

    return this.prisma.integration.update({
      where: { id },
      data: {
        status,
        updatedBy: userId,
      },
    });
  }

  /**
   * Test integration connection without creating real lead
   */
  async testIntegration(organizationId: string, integrationId?: string) {
    const org = await this.prisma.organization.findFirst({
      where: { id: organizationId, deletedAt: null },
    });
    if (!org) throw new NotFoundException('Organization not found');

    const defaultBranch = await this.prisma.branch.findFirst({
      where: { organizationId, deletedAt: null },
    });

    const activeApiKeys = await this.prisma.apiKey.count({
      where: { organizationId, status: StatusEnum.ACTIVE },
    });

    return {
      success: true,
      message: 'Integration environment health check passed successfully',
      data: {
        organization: org.organizationName,
        organizationCode: org.organizationCode,
        hasDefaultBranch: Boolean(defaultBranch),
        defaultBranchName: defaultBranch ? defaultBranch.branchName : 'None configured',
        activeApiKeysCount: activeApiKeys,
        endpointUrl: '/api/v1/public/leads',
        status: 'READY',
        timestamp: new Date().toISOString(),
      },
    };
  }
}
