import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../core/auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../core/auth/guards/permissions.guard';
import { RequireAnyPermission } from '../../../common/decorators/permissions.decorator';
import { assertBranchOrSuperAdmin } from '../../../common/utils/tenant-scope.util';

const COLLEGE_WEBSITE_API_URL =
  'https://v-tech-ascend.onrender.com/api/v1/crm/leads?limit=100&view_token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6InUxIiwiZW1haWwiOiJhZG1pbkB2dGVjaGNvbGxlZ2UuZWR1Iiwicm9sZSI6IkFETUlOIiwibmFtZSI6IkRyLiBTLiBSYWRoYWtyaXNobmFuIiwic2NvcGUiOiJjcm1fdmlldyIsImlhdCI6MTc4NjQzMzM5OSwiZXhwIjoxNzg2NTE5Nzk5fQ.t0NdMYaT03suKUB2oLyBfGfiN8SsSHes32Y09_gtzBA';

@ApiTags('Website Leads')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@RequireAnyPermission('leads.view', 'integrations.view')
@Controller('website-leads')
export class WebsiteLeadsController {
  @Get()
  @ApiOperation({ summary: 'Fetch live form inquiries from College Website' })
  @ApiResponse({ status: 200, description: 'College website leads retrieved successfully.' })
  async getCollegeWebsiteLeads(@Req() req: any) {
    assertBranchOrSuperAdmin(req?.user, 'Only Branch Admin or Super Admin can sync website forms');
    try {
      const res = await fetch(COLLEGE_WEBSITE_API_URL, {
        headers: {
          'ngrok-skip-browser-warning': 'true',
          'User-Agent': 'VTech-CRM/1.0',
        },
      });

      if (!res.ok) {
        throw new Error(`External API responded with status ${res.status}`);
      }

      const data = await res.json();
      return {
        success: true,
        message: 'Live website leads retrieved from college portal',
        count: data.count || (data.leads ? data.leads.length : 0),
        data: data.leads || [],
      };
    } catch (err: any) {
      console.error('Error fetching college website leads:', err.message);
      return {
        success: false,
        message: 'Failed to fetch live college website leads',
        error: err.message,
        data: [],
      };
    }
  }
}
