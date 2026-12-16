import { Controller, Post, Body, Req, Headers, Param, HttpCode, HttpStatus, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader } from '@nestjs/swagger';
import { ApiKeyGuard } from '../guards/api-key.guard';
import { PublicLeadService } from '../services/public-lead.service';
import { PublicCreateLeadDto } from '../dto/public-create-lead.dto';
import { Public } from '../../../../common/decorators/permissions.decorator';

@ApiTags('Public External Lead Ingestion API')
@Controller('public')
export class PublicLeadController {
  constructor(private readonly publicLeadService: PublicLeadService) {}

  @Public()
  @Post('leads')
  @UseGuards(ApiKeyGuard)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Submit a new student lead into CRM from external website, landing page, or custom form' })
  @ApiHeader({ name: 'X-API-Key', description: 'Organization API secret key (e.g. crm_live_...)', required: true })
  @ApiResponse({ status: 201, description: 'Lead successfully created & ingested into CRM' })
  @ApiResponse({ status: 400, description: 'Validation failed or missing required fields' })
  @ApiResponse({ status: 401, description: 'Invalid, expired, or revoked API key' })
  @ApiResponse({ status: 403, description: 'Branch code or organization mismatch' })
  async createPublicLead(@Req() req: any, @Body() body: PublicCreateLeadDto) {
    const apiKeyRecord = req.apiKeyData;
    const result = await this.publicLeadService.submitPublicLead(apiKeyRecord, body);
    return result;
  }

  @Public()
  @Post('webhooks/:provider')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Generic public webhook ingestion endpoint for Facebook, Google, WhatsApp, Website' })
  async handleWebhook(
    @Param('provider') provider: string,
    @Body() body: any,
    @Headers() headers: any,
    @Req() req: any,
  ) {
    const requestId = req.headers['x-request-id'] || `req-${Date.now()}`;
    const result = await this.publicLeadService.processWebhook(provider, body, headers, requestId);
    return result;
  }
}
