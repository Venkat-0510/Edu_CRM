import { Injectable, BadRequestException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../../../database/prisma.service';
import { CreateApiKeyDto } from '../dto/create-api-key.dto';
import { StatusEnum } from '@prisma/client';
import * as crypto from 'crypto';

@Injectable()
export class ApiKeyService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Securely hash secret using SHA-256
   */
  private hashSecret(secret: string): string {
    return crypto.createHash('sha256').update(secret).digest('hex');
  }

  /**
   * Generate secure API Key
   * Returns { apiKeyRecord, rawSecret }
   */
  async createApiKey(organizationId: string, userId: string, dto: CreateApiKeyDto) {
    if (!organizationId) throw new BadRequestException('Organization context is required');

    // Generate 32 bytes random hex secret
    const randomSecretHex = crypto.randomBytes(24).toString('hex');
    const rawSecret = `crm_live_${randomSecretHex}`;
    const keyPrefix = rawSecret.substring(0, 16); // e.g. "crm_live_a1b2c3d4"
    const keyHash = this.hashSecret(rawSecret);

    if (dto.branchId) {
      const branch = await this.prisma.branch.findFirst({
        where: { id: dto.branchId, organizationId, deletedAt: null },
      });
      if (!branch) {
        throw new ForbiddenException('Branch does not belong to your organization');
      }
    }

    const expiresAt = dto.expiresAt ? new Date(dto.expiresAt) : null;

    const apiKeyRecord = await this.prisma.apiKey.create({
      data: {
        organizationId,
        branchId: dto.branchId || null,
        integrationId: dto.integrationId || null,
        name: dto.name,
        keyPrefix,
        keyHash,
        scopes: dto.scopes && dto.scopes.length > 0 ? dto.scopes : ['lead:create'],
        expiresAt,
        status: StatusEnum.ACTIVE,
        createdBy: userId,
      },
      include: {
        branch: { select: { id: true, branchName: true, branchCode: true } },
        integration: { select: { id: true, name: true, provider: true } },
      },
    });

    return {
      apiKey: apiKeyRecord,
      secretKey: rawSecret, // Displayed ONLY ONCE to client
    };
  }

  /**
   * Validate incoming API key header
   */
  async validateApiKey(rawKey: string) {
    if (!rawKey || !rawKey.startsWith('crm_live_')) return null;

    const keyHash = this.hashSecret(rawKey);

    const record = await this.prisma.apiKey.findFirst({
      where: {
        keyHash,
        status: StatusEnum.ACTIVE,
      },
      include: {
        organization: true,
        branch: true,
      },
    });

    if (!record) return null;

    // Check expiration if set
    if (record.expiresAt && record.expiresAt.getTime() < Date.now()) {
      return null;
    }

    // Check revocation
    if (record.revokedAt) {
      return null;
    }

    // Update lastUsedAt asynchronously
    this.prisma.apiKey.update({
      where: { id: record.id },
      data: { lastUsedAt: new Date() },
    }).catch(() => null);

    return record;
  }

  /**
   * Get all API keys for an organization
   */
  async getOrganizationApiKeys(organizationId: string) {
    const keys = await this.prisma.apiKey.findMany({
      where: { organizationId },
      include: {
        branch: { select: { id: true, branchName: true, branchCode: true } },
        integration: { select: { id: true, name: true, provider: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Strip out keyHash from list output
    return keys.map(({ keyHash, ...rest }) => rest);
  }

  /**
   * Revoke an API Key
   */
  async revokeApiKey(organizationId: string, apiKeyId: string, userId: string) {
    const key = await this.prisma.apiKey.findFirst({
      where: { id: apiKeyId, organizationId },
    });

    if (!key) throw new NotFoundException('API key not found or access denied');

    return this.prisma.apiKey.update({
      where: { id: apiKeyId },
      data: {
        status: StatusEnum.INACTIVE,
        revokedAt: new Date(),
        revokedBy: userId,
      },
    });
  }

  /**
   * Regenerate an API key (Revokes old and generates new secret)
   */
  async regenerateApiKey(organizationId: string, apiKeyId: string, userId: string) {
    const existingKey = await this.prisma.apiKey.findFirst({
      where: { id: apiKeyId, organizationId },
    });

    if (!existingKey) throw new NotFoundException('API Key not found or access denied');

    // Generate new secret
    const randomSecretHex = crypto.randomBytes(24).toString('hex');
    const rawSecret = `crm_live_${randomSecretHex}`;
    const keyPrefix = rawSecret.substring(0, 16);
    const keyHash = this.hashSecret(rawSecret);

    const updated = await this.prisma.apiKey.update({
      where: { id: apiKeyId },
      data: {
        keyPrefix,
        keyHash,
        status: StatusEnum.ACTIVE,
        revokedAt: null,
        revokedBy: null,
        updatedAt: new Date(),
      },
      include: {
        branch: { select: { id: true, branchName: true, branchCode: true } },
        integration: { select: { id: true, name: true, provider: true } },
      },
    });

    return {
      apiKey: updated,
      secretKey: rawSecret,
    };
  }
}
