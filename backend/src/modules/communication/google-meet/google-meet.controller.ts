import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../modules/core/auth/guards/jwt-auth.guard';
import { GoogleMeetService } from './google-meet.service';

@ApiTags('Google Meet')
@Controller('communication/google-meet')
export class GoogleMeetController {
  constructor(private readonly googleMeetService: GoogleMeetService) {}

  @Get('status')
  @ApiOperation({ summary: 'Check Google Meet integration connectivity status' })
  getStatus() {
    const hasCreds = Boolean(
      process.env.GOOGLE_CLIENT_ID &&
      process.env.GOOGLE_CLIENT_SECRET &&
      process.env.GOOGLE_REFRESH_TOKEN
    );
    return {
      success: true,
      configured: hasCreds,
      clientIdPrefix: process.env.GOOGLE_CLIENT_ID
        ? `${process.env.GOOGLE_CLIENT_ID.slice(0, 15)}...`
        : null,
    };
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Get('credentials')
  @ApiOperation({ summary: 'Get current Google Meet integration configuration for organization/branch' })
  async getCredentials(@Request() req: any) {
    const orgId = req.user?.organizationId;
    return this.googleMeetService.getIntegrationDetails(orgId);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Post('credentials')
  @ApiOperation({ summary: 'Save or update custom Google Meet credentials for organization/branch' })
  async saveCredentials(@Body() body: any, @Request() req: any) {
    const orgId = body.organizationId || req.user?.organizationId;
    return this.googleMeetService.saveIntegrationDetails(orgId, body);
  }

  @Post('generate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Generate Google Meet link via Google Calendar API with conferenceDataVersion=1' })
  async generateMeeting(@Body() body: any, @Request() req: any) {
    const orgId = body.organizationId || req.user?.organizationId;
    const branchId = body.branchId || req.user?.branchId;

    const result = await this.googleMeetService.createMeeting({
      ...body,
      organizationId: orgId,
      branchId,
    });

    return {
      success: true,
      data: result,
    };
  }
}

