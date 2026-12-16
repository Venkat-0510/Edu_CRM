import { Controller, Get, Post, Delete, Body, Param, Req, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../core/auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../core/auth/guards/permissions.guard';
import { RequirePermissions } from '../../../../common/decorators/permissions.decorator';
import { ApiKeyService } from '../services/api-key.service';
import { CreateApiKeyDto } from '../dto/create-api-key.dto';

@ApiTags('Integrations - API Key Management')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('integrations/api-keys')
export class ApiKeyController {
  constructor(private readonly apiKeyService: ApiKeyService) {}

  @RequirePermissions('integrations.view')
  @Get()
  @ApiOperation({ summary: 'List all organization API keys' })
  async getApiKeys(@Req() req: any) {
    const data = await this.apiKeyService.getOrganizationApiKeys(req.user.organizationId);
    return {
      success: true,
      message: 'API keys retrieved successfully',
      data,
    };
  }

  @RequirePermissions('integrations.manage')
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Generate a new organization API key' })
  async createApiKey(@Req() req: any, @Body() body: CreateApiKeyDto) {
    const userId = req.user.sub || req.user.id;
    const result = await this.apiKeyService.createApiKey(req.user.organizationId, userId, body);
    return {
      success: true,
      message: 'API Key generated successfully. Save this secret securely, it will NOT be shown again.',
      data: {
        id: result.apiKey.id,
        name: result.apiKey.name,
        keyPrefix: result.apiKey.keyPrefix,
        secretKey: result.secretKey, // Returned ONLY ONCE
        scopes: result.apiKey.scopes,
        branch: result.apiKey.branch,
        createdAt: result.apiKey.createdAt,
      },
    };
  }

  @RequirePermissions('integrations.manage')
  @Delete(':id')
  @ApiOperation({ summary: 'Revoke an API key' })
  async revokeApiKey(@Req() req: any, @Param('id') id: string) {
    const userId = req.user.sub || req.user.id;
    const data = await this.apiKeyService.revokeApiKey(req.user.organizationId, id, userId);
    return {
      success: true,
      message: 'API Key revoked successfully',
      data,
    };
  }

  @RequirePermissions('integrations.manage')
  @Post(':id/regenerate')
  @ApiOperation({ summary: 'Regenerate secret for an existing API key' })
  async regenerateApiKey(@Req() req: any, @Param('id') id: string) {
    const userId = req.user.sub || req.user.id;
    const result = await this.apiKeyService.regenerateApiKey(req.user.organizationId, id, userId);
    return {
      success: true,
      message: 'API Key regenerated successfully. Save this new secret securely.',
      data: {
        id: result.apiKey.id,
        name: result.apiKey.name,
        keyPrefix: result.apiKey.keyPrefix,
        secretKey: result.secretKey, // Returned ONLY ONCE
        scopes: result.apiKey.scopes,
        updatedAt: result.apiKey.updatedAt,
      },
    };
  }
}
