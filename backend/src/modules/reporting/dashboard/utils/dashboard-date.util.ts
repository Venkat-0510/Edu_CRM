import { BadRequestException } from '@nestjs/common';
import {
  DASHBOARD_DATE_PRESETS,
  DashboardDatePreset,
} from '../dashboard-widget-registry';

export const DEFAULT_CRM_TIMEZONE = 'Asia/Kolkata';

const MONTHS_BY_ABBR: Record<string, number> = {
  jan: 0, january: 0,
  feb: 1, february: 1,
  mar: 2, march: 2,
  apr: 3, april: 3,
  may: 4,
  jun: 5, june: 5,
  jul: 6, july: 6,
  aug: 7, august: 7,
  sep: 8, sept: 8, september: 8,
  oct: 9, october: 9,
  nov: 10, november: 10,
  dec: 11, december: 11,
};

export interface LocalCalendarParts {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
  hour: number;
  minute: number;
  second: number;
  dayOfWeek: number; // 0 = Sunday .. 6 = Saturday
}

export interface ResolvedDateWindow {
  preset: DashboardDatePreset;
  timezone: string;
  start: Date;
  end: Date;
  todayStart: Date;
  todayEnd: Date;
  startDateKey: string;
  endDateKey: string;
  todayDateKey: string;
}

export function normalizeTimeZone(raw?: string | null): string {
  const candidate = (raw || '').trim() || DEFAULT_CRM_TIMEZONE;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: candidate }).format(new Date());
    return candidate;
  } catch {
    return DEFAULT_CRM_TIMEZONE;
  }
}

export function getLocalCalendarParts(date: Date, timeZone: string): LocalCalendarParts {
  const tz = normalizeTimeZone(timeZone);
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    weekday: 'short',
    hour12: false,
  });

  const parts = dtf.formatToParts(date);
  const pick = (type: string) => parts.find((p) => p.type === type)?.value || '';

  const year = Number(pick('year'));
  const month = Number(pick('month'));
  const day = Number(pick('day'));
  let hour = Number(pick('hour'));
  if (hour === 24) hour = 0;
  const minute = Number(pick('minute'));
  const second = Number(pick('second'));

  const wk = pick('weekday').toLowerCase();
  const weekMap: Record<string, number> = {
    sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6,
  };
  const dayOfWeek = weekMap[wk.slice(0, 3)] ?? new Date(Date.UTC(year, month - 1, day)).getUTCDay();

  return { year, month, day, hour, minute, second, dayOfWeek };
}

export function getTimeZoneOffsetMs(timeZone: string, refDate: Date): number {
  const parts = getLocalCalendarParts(refDate, timeZone);
  const asUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
    0,
  );
  const refSecMs = Math.floor(refDate.getTime() / 1000) * 1000;
  return asUtc - refSecMs;
}

export function zonedDateTimeToUtc(
  year: number,
  month1Based: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
  ms: number,
  timeZone: string,
): Date {
  const naiveUtc = new Date(Date.UTC(year, month1Based - 1, day, hour, minute, second, ms));
  const offset1 = getTimeZoneOffsetMs(timeZone, naiveUtc);
  const candidate = new Date(naiveUtc.getTime() - offset1);
  const offset2 = getTimeZoneOffsetMs(timeZone, candidate);
  if (offset2 !== offset1) {
    return new Date(naiveUtc.getTime() - offset2);
  }
  return candidate;
}

export function formatDateKey(date: Date, timeZone: string): string {
  const p = getLocalCalendarParts(date, timeZone);
  return `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
}

function addCalendarDays(
  year: number,
  month1Based: number,
  day: number,
  deltaDays: number,
): { year: number; month: number; day: number } {
  const d = new Date(Date.UTC(year, month1Based - 1, day + deltaDays));
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
  };
}

function parseYmdString(raw: string): { year: number; month: number; day: number } | null {
  const m = raw.trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

/**
 * Resolves supported date presets (`today`..`custom`) into exact timezone-aware UTC bounds.
 */
export function resolveDashboardDateWindow(params: {
  dateRange?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  timezone?: string | null;
  now?: Date;
}): ResolvedDateWindow {
  const tz = normalizeTimeZone(params.timezone);
  const now = params.now || new Date();
  const presetRaw = (params.dateRange || 'this_month').toLowerCase().trim();
  const preset: DashboardDatePreset = (DASHBOARD_DATE_PRESETS as readonly string[]).includes(
    presetRaw,
  )
    ? (presetRaw as DashboardDatePreset)
    : 'this_month';

  const today = getLocalCalendarParts(now, tz);
  const todayStart = zonedDateTimeToUtc(today.year, today.month, today.day, 0, 0, 0, 0, tz);
  const todayEnd = zonedDateTimeToUtc(today.year, today.month, today.day, 23, 59, 59, 999, tz);
  const todayDateKey = `${today.year}-${String(today.month).padStart(2, '0')}-${String(today.day).padStart(2, '0')}`;

  let startCal = { year: today.year, month: today.month, day: today.day };
  let endCal = { year: today.year, month: today.month, day: today.day };

  switch (preset) {
    case 'today':
      break;
    case 'yesterday': {
      const y = addCalendarDays(today.year, today.month, today.day, -1);
      startCal = y;
      endCal = y;
      break;
    }
    case 'this_week': {
      // Monday-start business week in organization timezone
      const daysSinceMonday = (today.dayOfWeek + 6) % 7;
      startCal = addCalendarDays(today.year, today.month, today.day, -daysSinceMonday);
      endCal = { year: today.year, month: today.month, day: today.day };
      break;
    }
    case 'last_7_days': {
      startCal = addCalendarDays(today.year, today.month, today.day, -6);
      endCal = { year: today.year, month: today.month, day: today.day };
      break;
    }
    case 'this_month': {
      startCal = { year: today.year, month: today.month, day: 1 };
      endCal = { year: today.year, month: today.month, day: today.day };
      break;
    }
    case 'last_month': {
      const firstOfCurrentMonth = new Date(Date.UTC(today.year, today.month - 1, 1));
      const lastDayPrevMonth = new Date(firstOfCurrentMonth.getTime() - 86400000);
      startCal = {
        year: lastDayPrevMonth.getUTCFullYear(),
        month: lastDayPrevMonth.getUTCMonth() + 1,
        day: 1,
      };
      endCal = {
        year: lastDayPrevMonth.getUTCFullYear(),
        month: lastDayPrevMonth.getUTCMonth() + 1,
        day: lastDayPrevMonth.getUTCDate(),
      };
      break;
    }
    case 'this_year': {
      startCal = { year: today.year, month: 1, day: 1 };
      endCal = { year: today.year, month: today.month, day: today.day };
      break;
    }
    case 'custom': {
      if (!params.startDate || !params.endDate) {
        throw new BadRequestException(
          'Custom date range requires both startDate and endDate (YYYY-MM-DD).',
        );
      }
      const parsedStart =
        parseYmdString(params.startDate) ||
        (() => {
          const d = new Date(params.startDate!);
          return Number.isNaN(d.getTime()) ? null : getLocalCalendarParts(d, tz);
        })();
      const parsedEnd =
        parseYmdString(params.endDate) ||
        (() => {
          const d = new Date(params.endDate!);
          return Number.isNaN(d.getTime()) ? null : getLocalCalendarParts(d, tz);
        })();
      if (!parsedStart || !parsedEnd) {
        throw new BadRequestException('Invalid startDate or endDate format.');
      }
      startCal = { year: parsedStart.year, month: parsedStart.month, day: parsedStart.day };
      endCal = { year: parsedEnd.year, month: parsedEnd.month, day: parsedEnd.day };
      break;
    }
  }

  const start = zonedDateTimeToUtc(startCal.year, startCal.month, startCal.day, 0, 0, 0, 0, tz);
  const end = zonedDateTimeToUtc(endCal.year, endCal.month, endCal.day, 23, 59, 59, 999, tz);

  if (start.getTime() > end.getTime()) {
    throw new BadRequestException('startDate must be on or before endDate.');
  }

  return {
    preset,
    timezone: tz,
    start,
    end,
    todayStart,
    todayEnd,
    startDateKey: `${startCal.year}-${String(startCal.month).padStart(2, '0')}-${String(startCal.day).padStart(2, '0')}`,
    endDateKey: `${endCal.year}-${String(endCal.month).padStart(2, '0')}-${String(endCal.day).padStart(2, '0')}`,
    todayDateKey,
  };
}

/**
 * Parses timestamps and date-only strings across ISO, YYYY-MM-DD, DD/MM/YYYY (`en-GB`),
 * and `DD MMM YYYY` formats used across Prisma and existing JSON stores.
 */
export function parseFlexibleRecordDate(raw: unknown, timeZone: string = DEFAULT_CRM_TIMEZONE): Date | null {
  if (!raw) return null;
  if (raw instanceof Date) {
    return Number.isNaN(raw.getTime()) ? null : raw;
  }
  if (typeof raw !== 'string') return null;

  const trimmed = raw.trim();
  if (!trimmed || trimmed === '-' || trimmed === 'N/A') return null;

  // YYYY-MM-DD date-only
  const ymd = parseYmdString(trimmed);
  if (ymd) {
    return zonedDateTimeToUtc(ymd.year, ymd.month, ymd.day, 12, 0, 0, 0, timeZone);
  }

  // DD/MM/YYYY (en-GB standard used across admissions.json, students.json, leads_cache.json)
  const dmySlash = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (dmySlash) {
    const day = Number(dmySlash[1]);
    const month = Number(dmySlash[2]);
    const year = Number(dmySlash[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return zonedDateTimeToUtc(year, month, day, 12, 0, 0, 0, timeZone);
    }
  }

  // DD MMM YYYY (e.g. "05 Nov 2026")
  const dMonY = trimmed.match(/^(\d{1,2})\s+([A-Za-z]{3,})\s+(\d{4})$/);
  if (dMonY) {
    const day = Number(dMonY[1]);
    const monthIdx = MONTHS_BY_ABBR[dMonY[2].toLowerCase()];
    const year = Number(dMonY[3]);
    if (monthIdx !== undefined && day >= 1 && day <= 31) {
      return zonedDateTimeToUtc(year, monthIdx + 1, day, 12, 0, 0, 0, timeZone);
    }
  }

  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function isDateWithinWindow(
  date: Date | null | undefined,
  start: Date,
  end: Date,
): boolean {
  if (!date) return false;
  const ts = date.getTime();
  return ts >= start.getTime() && ts <= end.getTime();
}

export function enumerateDateBuckets(
  window: ResolvedDateWindow,
): Array<{ key: string; label: string; granularity: 'day' | 'month' }> {
  const startParts = parseYmdString(window.startDateKey)!;
  const endParts = parseYmdString(window.endDateKey)!;
  const startMs = Date.UTC(startParts.year, startParts.month - 1, startParts.day);
  const endMs = Date.UTC(endParts.year, endParts.month - 1, endParts.day);
  const totalDays = Math.max(1, Math.round((endMs - startMs) / 86400000) + 1);

  if (totalDays > 62) {
    const months: Array<{ key: string; label: string; granularity: 'month' }> = [];
    let y = startParts.year;
    let m = startParts.month;
    while (y < endParts.year || (y === endParts.year && m <= endParts.month)) {
      const dt = new Date(Date.UTC(y, m - 1, 15));
      const label = dt.toLocaleString('en-US', { month: 'short', year: '2-digit', timeZone: 'UTC' });
      months.push({
        key: `${y}-${String(m).padStart(2, '0')}`,
        label,
        granularity: 'month',
      });
      m += 1;
      if (m > 12) {
        m = 1;
        y += 1;
      }
    }
    return months;
  }

  const days: Array<{ key: string; label: string; granularity: 'day' }> = [];
  for (let i = 0; i < totalDays; i++) {
    const dt = new Date(startMs + i * 86400000);
    const key = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
    const label = dt.toLocaleString('en-US', { day: '2-digit', month: 'short', timeZone: 'UTC' });
    days.push({ key, label, granularity: 'day' });
  }
  return days;
}

