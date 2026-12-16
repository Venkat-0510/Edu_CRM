import { BadRequestException } from '@nestjs/common';
import {
  enumerateDateBuckets,
  isDateWithinWindow,
  parseFlexibleRecordDate,
  resolveDashboardDateWindow,
} from '../utils/dashboard-date.util';

describe('dashboard-date.util', () => {
  const fixedNow = new Date('2026-11-11T08:00:00.000Z'); // 2026-11-11 13:30 IST

  it('resolves all supported presets in organization timezone (Asia/Kolkata)', () => {
    const today = resolveDashboardDateWindow({
      dateRange: 'today',
      timezone: 'Asia/Kolkata',
      now: fixedNow,
    });
    expect(today.todayDateKey).toBe('2026-11-11');
    expect(today.startDateKey).toBe('2026-11-11');
    expect(today.endDateKey).toBe('2026-11-11');
    expect(today.start.toISOString()).toBe('2026-11-10T18:30:00.000Z');
    expect(today.end.toISOString()).toBe('2026-11-11T18:29:59.999Z');

    const yesterday = resolveDashboardDateWindow({
      dateRange: 'yesterday',
      timezone: 'Asia/Kolkata',
      now: fixedNow,
    });
    expect(yesterday.startDateKey).toBe('2026-11-10');
    expect(yesterday.endDateKey).toBe('2026-11-10');

    // 2026-11-11 is Wednesday -> Monday of this_week is 2026-11-09
    const thisWeek = resolveDashboardDateWindow({
      dateRange: 'this_week',
      timezone: 'Asia/Kolkata',
      now: fixedNow,
    });
    expect(thisWeek.startDateKey).toBe('2026-11-09');
    expect(thisWeek.endDateKey).toBe('2026-11-11');

    const last7 = resolveDashboardDateWindow({
      dateRange: 'last_7_days',
      timezone: 'Asia/Kolkata',
      now: fixedNow,
    });
    expect(last7.startDateKey).toBe('2026-11-05');
    expect(last7.endDateKey).toBe('2026-11-11');

    const thisMonth = resolveDashboardDateWindow({
      dateRange: 'this_month',
      timezone: 'Asia/Kolkata',
      now: fixedNow,
    });
    expect(thisMonth.startDateKey).toBe('2026-11-01');
    expect(thisMonth.endDateKey).toBe('2026-11-11');

    const lastMonth = resolveDashboardDateWindow({
      dateRange: 'last_month',
      timezone: 'Asia/Kolkata',
      now: fixedNow,
    });
    expect(lastMonth.startDateKey).toBe('2026-10-01');
    expect(lastMonth.endDateKey).toBe('2026-10-31');

    const thisYear = resolveDashboardDateWindow({
      dateRange: 'this_year',
      timezone: 'Asia/Kolkata',
      now: fixedNow,
    });
    expect(thisYear.startDateKey).toBe('2026-01-01');
    expect(thisYear.endDateKey).toBe('2026-11-11');
  });

  it('validates custom ranges and rejects reversed bounds', () => {
    const custom = resolveDashboardDateWindow({
      dateRange: 'custom',
      startDate: '2026-10-15',
      endDate: '2026-10-20',
      timezone: 'Asia/Kolkata',
      now: fixedNow,
    });
    expect(custom.startDateKey).toBe('2026-10-15');
    expect(custom.endDateKey).toBe('2026-10-20');
    expect(enumerateDateBuckets(custom).length).toBe(6);

    expect(() =>
      resolveDashboardDateWindow({
        dateRange: 'custom',
        startDate: '2026-11-20',
        endDate: '2026-11-01',
        timezone: 'Asia/Kolkata',
      }),
    ).toThrow(BadRequestException);

    expect(() =>
      resolveDashboardDateWindow({
        dateRange: 'custom',
        startDate: '2026-11-01',
        timezone: 'Asia/Kolkata',
      }),
    ).toThrow(BadRequestException);
  });

  it('parses ISO, YYYY-MM-DD, DD/MM/YYYY, and DD MMM YYYY dates accurately', () => {
    const window = resolveDashboardDateWindow({
      dateRange: 'this_month',
      timezone: 'Asia/Kolkata',
      now: fixedNow,
    });

    const dmy = parseFlexibleRecordDate('10/11/2026', 'Asia/Kolkata');
    const mon = parseFlexibleRecordDate('05 Nov 2026', 'Asia/Kolkata');
    const ymd = parseFlexibleRecordDate('2026-11-06', 'Asia/Kolkata');
    const oct = parseFlexibleRecordDate('28/10/2026', 'Asia/Kolkata');

    expect(isDateWithinWindow(dmy, window.start, window.end)).toBe(true);
    expect(isDateWithinWindow(mon, window.start, window.end)).toBe(true);
    expect(isDateWithinWindow(ymd, window.start, window.end)).toBe(true);
    expect(isDateWithinWindow(oct, window.start, window.end)).toBe(false);
  });
});

