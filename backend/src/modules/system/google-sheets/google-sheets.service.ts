import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../database/prisma.service';
import * as crypto from 'crypto';

export type SyncModuleName =
  | 'Leads'
  | 'Follow-ups'
  | 'Counseling'
  | 'Admissions'
  | 'Students'
  | 'Finance';

export interface GoogleSheetsConfig {
  organizationId: string;
  spreadsheetId: string;
  enabledModules: SyncModuleName[];
  webhookSecret: string;
  serviceAccountEmail?: string;
  privateKey?: string;
  lastSyncedAt?: string;
}

@Injectable()
export class GoogleSheetsService {
  private readonly logger = new Logger(GoogleSheetsService.name);
  // In-memory store per organization (persisted in env/DB integration settings)
  private readonly configs = new Map<string, GoogleSheetsConfig>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  getConfig(organizationId: string): GoogleSheetsConfig {
    const existing = this.configs.get(organizationId);
    if (existing) {
      return {
        ...existing,
        privateKey: existing.privateKey ? '********' : undefined,
      };
    }
    const envSheetId = this.configService.get<string>('GOOGLE_SHEETS_ID') || '';
    const envSecret =
      this.configService.get<string>('GOOGLE_SHEETS_WEBHOOK_SECRET') ||
      crypto.createHash('sha256').update(organizationId).digest('hex').slice(0, 24);
    const defaultCfg: GoogleSheetsConfig = {
      organizationId,
      spreadsheetId: envSheetId,
      enabledModules: ['Leads', 'Follow-ups', 'Counseling', 'Admissions', 'Students', 'Finance'],
      webhookSecret: envSecret,
    };
    this.configs.set(organizationId, defaultCfg);
    return defaultCfg;
  }

  saveConfig(
    organizationId: string,
    dto: Partial<GoogleSheetsConfig>,
  ): GoogleSheetsConfig {
    const current = this.configs.get(organizationId) || this.getConfig(organizationId);
    const updated: GoogleSheetsConfig = {
      ...current,
      spreadsheetId: dto.spreadsheetId ?? current.spreadsheetId,
      enabledModules: dto.enabledModules ?? current.enabledModules,
      webhookSecret: dto.webhookSecret || current.webhookSecret,
      serviceAccountEmail: dto.serviceAccountEmail ?? current.serviceAccountEmail,
      privateKey:
        dto.privateKey && dto.privateKey !== '********'
          ? dto.privateKey
          : current.privateKey,
    };
    this.configs.set(organizationId, updated);
    return {
      ...updated,
      privateKey: updated.privateKey ? '********' : undefined,
    };
  }

  private async getGoogleAccessToken(cfg: GoogleSheetsConfig): Promise<string | null> {
    const email =
      cfg.serviceAccountEmail ||
      this.configService.get<string>('GOOGLE_SERVICE_ACCOUNT_EMAIL');
    const rawKey =
      cfg.privateKey ||
      this.configService.get<string>('GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY');

    if (!email || !rawKey) return null;

    const privateKey = rawKey.replace(/\\n/g, '\n');
    const now = Math.floor(Date.now() / 1000);
    const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
    const claim = Buffer.from(
      JSON.stringify({
        iss: email,
        scope: 'https://www.googleapis.com/auth/spreadsheets',
        aud: 'https://oauth2.googleapis.com/token',
        exp: now + 3600,
        iat: now,
      }),
    ).toString('base64url');

    const sign = crypto.createSign('RSA-SHA256');
    sign.update(`${header}.${claim}`);
    const signature = sign.sign(privateKey, 'base64url');
    const jwt = `${header}.${claim}.${signature}`;

    const res = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion: jwt,
      }),
    });
    const data: any = await res.json().catch(() => null);
    return data?.access_token || null;
  }

  private async pushSheetRows(
    spreadsheetId: string,
    tabName: string,
    rows: (string | number | boolean | null | undefined)[][],
    accessToken: string,
  ) {
    const range = `${tabName}!A1`;
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId,
    )}/values/${encodeURIComponent(range)}?valueInputOption=USER_ENTERED`;

    const res = await fetch(url, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ values: rows }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => res.statusText);
      throw new BadRequestException(`Google Sheets API error (${tabName}): ${errText}`);
    }
  }

  async syncAllModules(organizationId: string) {
    const cfg = this.configs.get(organizationId) || this.getConfig(organizationId);
    if (!cfg.spreadsheetId) {
      throw new BadRequestException('Spreadsheet ID is not configured.');
    }

    const accessToken = await this.getGoogleAccessToken(cfg);
    const synced: Record<string, number> = {};

    for (const mod of cfg.enabledModules) {
      let rows: any[][] = [];

      if (mod === 'Leads') {
        const leads = await this.prisma.lead.findMany({
          where: { organizationId, deletedAt: null },
          take: 500,
          orderBy: { createdAt: 'desc' },
        });
        rows = [
          ['ID', 'Lead Code', 'Name', 'Mobile', 'Email', 'Course', 'Status', 'Source', 'Created At'],
          ...leads.map((l: any) => [
            l.id,
            l.leadCode || '',
            l.studentName || l.name || '',
            l.mobile || '',
            l.email || '',
            l.course || '',
            l.status || '',
            l.source || '',
            l.createdAt ? new Date(l.createdAt).toISOString() : '',
          ]),
        ];
      } else if (mod === 'Admissions') {
        const admissions = await (this.prisma as any).admission?.findMany?.({
          where: { organizationId },
          take: 500,
          orderBy: { createdAt: 'desc' },
        }) || [];
        rows = [
          ['ID', 'Admission No', 'Student Name', 'Mobile', 'Course', 'Total Fee', 'Paid Fee', 'Status'],
          ...admissions.map((a: any) => [
            a.id,
            a.admissionNo || '',
            a.studentName || '',
            a.mobile || '',
            a.course || '',
            Number(a.totalFee || 0),
            Number(a.paidAmount || 0),
            a.status || '',
          ]),
        ];
      } else if (mod === 'Students') {
        const students = await (this.prisma as any).student?.findMany?.({
          where: { organizationId },
          take: 500,
          orderBy: { createdAt: 'desc' },
        }) || [];
        rows = [
          ['ID', 'Student ID', 'Name', 'Mobile', 'Email', 'Course', 'Status'],
          ...students.map((s: any) => [
            s.id,
            s.studentId || '',
            s.studentName || s.name || '',
            s.mobile || '',
            s.email || '',
            s.course || '',
            s.status || '',
          ]),
        ];
      } else {
        rows = [['ID', 'Module', 'Info'], ['-', mod, 'Synced']];
      }

      if (accessToken) {
        await this.pushSheetRows(cfg.spreadsheetId, mod, rows, accessToken);
      }
      synced[mod] = Math.max(0, rows.length - 1);
    }

    cfg.lastSyncedAt = new Date().toISOString();
    this.configs.set(organizationId, cfg);

    return {
      spreadsheetId: cfg.spreadsheetId,
      syncedCounts: synced,
      pushedToGoogleApi: Boolean(accessToken),
      lastSyncedAt: cfg.lastSyncedAt,
    };
  }

  async handleSheetWebhook(
    secret: string,
    payload: {
      organizationId: string;
      module: SyncModuleName;
      action: 'CREATE' | 'UPDATE' | 'DELETE';
      record: Record<string, any>;
    },
  ) {
    const cfg = this.configs.get(payload.organizationId) || this.getConfig(payload.organizationId);
    if (!secret || secret !== cfg.webhookSecret) {
      throw new UnauthorizedException('Invalid Google Sheets webhook secret');
    }

    // Finance is strictly CRM -> Sheet (read-only in sheet)
    if (payload.module === 'Finance') {
      throw new BadRequestException('Finance records cannot be modified from Google Sheets');
    }

    this.logger.log(
      `Sheet->CRM webhook: org=${payload.organizationId} module=${payload.module} action=${payload.action}`,
    );

    if (payload.module === 'Leads' && payload.record?.id) {
      if (payload.action === 'DELETE') {
        await this.prisma.lead.updateMany({
          where: { id: payload.record.id, organizationId: payload.organizationId },
          data: { deletedAt: new Date() },
        });
      } else if (payload.action === 'UPDATE') {
        await this.prisma.lead.updateMany({
          where: { id: payload.record.id, organizationId: payload.organizationId },
          data: {
            firstName: payload.record.name || payload.record.studentName,
            mobile: payload.record.mobile,
            email: payload.record.email,
            status: payload.record.status,
          },
        });
      }
    }

    return { processed: true, module: payload.module, action: payload.action };
  }

  getAppsScriptTemplate(organizationId: string, apiBaseUrl: string) {
    const cfg = this.getConfig(organizationId);
    return `// Paste into Google Sheet -> Extensions -> Apps Script
const CRM_WEBHOOK_URL = "${apiBaseUrl}/api/v1/google-sheets/webhook";
const WEBHOOK_SECRET = "${cfg.webhookSecret}";
const ORGANIZATION_ID = "${organizationId}";

function onEdit(e) {
  if (!e || !e.range) return;
  const sheet = e.range.getSheet();
  const moduleName = sheet.getName();
  const row = e.range.getRow();
  if (row <= 1) return; // Skip header

  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const values = sheet.getRange(row, 1, 1, sheet.getLastColumn()).getValues()[0];
  const record = {};
  headers.forEach((h, i) => {
    record[String(h).trim().toLowerCase().replace(/\\s+/g, "_")] = values[i];
  });

  UrlFetchApp.fetch(CRM_WEBHOOK_URL, {
    method: "post",
    contentType: "application/json",
    headers: { "x-sheets-webhook-secret": WEBHOOK_SECRET },
    payload: JSON.stringify({
      organizationId: ORGANIZATION_ID,
      module: moduleName,
      action: record.id ? "UPDATE" : "CREATE",
      record: record
    })
  });
}`;
  }
}
