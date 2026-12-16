import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ApiKeyService } from '../services/api-key.service';

@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(private readonly apiKeyService: ApiKeyService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const apiKeyHeader = request.headers['x-api-key'] || request.headers['x-api-token'];

    if (!apiKeyHeader || typeof apiKeyHeader !== 'string') {
      throw new UnauthorizedException('Missing X-API-Key header in request');
    }

    const apiKeyRecord = await this.apiKeyService.validateApiKey(apiKeyHeader.trim());

    if (!apiKeyRecord) {
      throw new UnauthorizedException('Invalid, revoked, or expired API Key');
    }

    // Attach verified tenant context to request
    request.apiKeyData = apiKeyRecord;
    request.organizationId = apiKeyRecord.organizationId;
    request.branchId = apiKeyRecord.branchId;

    return true;
  }
}
