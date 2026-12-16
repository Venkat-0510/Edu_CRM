import { ForbiddenException } from '@nestjs/common';
import { FollowupsService } from '../followups.service';
import { CounselingService } from '../../counselor/counseling.service';

describe('Phase 5 Group A — Followups & Counseling Persistence + Scope Isolation', () => {
  const org1 = '11111111-1111-4111-a111-111111111111';
  const org2 = '22222222-2222-4222-a222-222222222222';
  const br1 = '33333333-3333-4333-a333-333333333333';
  const br2 = '44444444-4444-4444-a444-444444444444';
  const teleA = '55555555-5555-4555-a555-555555555555';
  const teleB = '66666666-6666-4666-a666-666666666666';
  const coun1 = '77777777-7777-4777-a777-777777777777';
  const lead1 = '88888888-8888-4888-a888-888888888888';

  function buildPrismaMock() {
    const flpRows: any[] = [];
    const cnsRows: any[] = [];
    const tlRows: any[] = [];

    const leads: Record<string, any> = {
      [lead1]: {
        id: lead1,
        leadNumber: 'LEAD-9001',
        organizationId: org1,
        branchId: br1,
        firstName: 'Test',
        lastName: 'Student',
        mobile: '9876500001',
        interestedCourse: 'BCA',
        leadSource: 'Website',
        status: 'Open',
        createdBy: teleA,
        assignedUserId: teleA,
        assignedTelecallerId: teleA,
        assignedCounselorId: null,
        branch: { id: br1, branchName: 'V-TECH SOLUTIONS', branchCode: 'VG3' },
        assignedUser: { id: teleA, firstName: 'Tele', lastName: 'A', email: 'telea@vtech.local' },
        assignedTelecaller: { id: teleA, firstName: 'Tele', lastName: 'A', email: 'telea@vtech.local' },
        assignedCounselor: null,
      },
    };

    const users = [
      { id: teleA, organizationId: org1, branchId: br1, firstName: 'Tele', lastName: 'A', email: 'telea@vtech.local', deletedAt: null },
      { id: teleB, organizationId: org1, branchId: br1, firstName: 'Tele', lastName: 'B', email: 'teleb@vtech.local', deletedAt: null },
      { id: coun1, organizationId: org1, branchId: br1, firstName: 'Coun', lastName: 'One', email: 'coun@vtech.local', deletedAt: null },
      { id: '99999999-9999-4999-a999-999999999999', organizationId: org2, branchId: br2, firstName: 'Other', lastName: 'OrgUser', email: 'org2@other.local', deletedAt: null },
    ];

    const prisma: any = {
      organization: { findFirst: jest.fn().mockResolvedValue({ timezone: 'Asia/Kolkata' }) },
      branch: { findMany: jest.fn().mockResolvedValue([{ id: br1, branchName: 'V-TECH SOLUTIONS', branchCode: 'VG3', organizationId: org1 }]), findFirst: jest.fn().mockResolvedValue({ id: br1, branchName: 'V-TECH SOLUTIONS', organizationId: org1 }) },
      user: { findMany: jest.fn().mockResolvedValue(users) },
      lead: {
        findFirst: jest.fn().mockImplementation(async ({ where }: any) => {
          const targetId = where?.id || where?.OR?.[0]?.id || where?.leadNumber;
          return leads[targetId] || null;
        }),
        update: jest.fn().mockImplementation(async ({ where, data }: any) => {
          leads[where.id] = { ...leads[where.id], ...data };
          return leads[where.id];
        }),
      },
      leadFollowup: {
        findFirst: jest.fn().mockImplementation(async ({ where }: any) => {
          return (
            flpRows.find((r) => {
              if (r.deletedAt !== null) return false;
              if (where.id && r.id !== where.id) return false;
              if (where.leadId && r.leadId !== where.leadId) return false;
              if (where.scheduledDate && r.scheduledDate !== where.scheduledDate) return false;
              if (where.scheduledTime && r.scheduledTime !== where.scheduledTime) return false;
              if (where.status?.in && !where.status.in.includes(r.status)) return false;
              return true;
            }) || null
          );
        }),
        findMany: jest.fn().mockImplementation(async () => flpRows),
        create: jest.fn().mockImplementation(async ({ data }: any) => {
          const row = {
            id: `aaaaaaaa-aaaa-4aaa-aaaa-${String(flpRows.length + 1).padStart(12, '0')}`,
            ...data,
            createdAt: new Date(),
            updatedAt: new Date(),
            deletedAt: null,
            branch: { id: br1, branchName: 'V-TECH SOLUTIONS' },
            assignedUser: users.find((u) => u.id === data.assignedUserId) || null,
            lead: leads[data.leadId],
          };
          flpRows.push(row);
          return row;
        }),
        update: jest.fn().mockImplementation(async ({ where, data }: any) => {
          const idx = flpRows.findIndex((r) => r.id === where.id);
          flpRows[idx] = { ...flpRows[idx], ...data, updatedAt: new Date() };
          return flpRows[idx];
        }),
      },
      counselingSession: {
        findFirst: jest.fn().mockImplementation(async ({ where }: any) => {
          return cnsRows.find((r) => (!where?.id || r.id === where.id) && (!where?.leadId || r.leadId === where.leadId)) || null;
        }),
        findUnique: jest.fn().mockImplementation(async ({ where }: any) => cnsRows.find((r) => r.id === where.id) || null),
        findMany: jest.fn().mockImplementation(async () => cnsRows),
        create: jest.fn().mockImplementation(async ({ data }: any) => {
          const row = {
            id: `bbbbbbbb-bbbb-4bbb-bbbb-${String(cnsRows.length + 1).padStart(12, '0')}`,
            ...data,
            createdAt: new Date(),
            updatedAt: new Date(),
            deletedAt: null,
            branch: { id: br1, branchName: 'V-TECH SOLUTIONS' },
            counselor: users.find((u) => u.id === data.counselorId) || null,
            lead: leads[data.leadId],
          };
          cnsRows.push(row);
          return row;
        }),
        update: jest.fn().mockImplementation(async ({ where, data }: any) => {
          const idx = cnsRows.findIndex((r) => r.id === where.id);
          cnsRows[idx] = { ...cnsRows[idx], ...data, updatedAt: new Date() };
          return cnsRows[idx];
        }),
      },
      leadTimelineEvent: {
        create: jest.fn().mockImplementation(async ({ data }: any) => {
          const ev = { id: `tl-${tlRows.length + 1}`, ...data, createdAt: new Date() };
          tlRows.push(ev);
          return ev;
        }),
      },
    };
    prisma.$transaction = jest.fn().mockImplementation(async (cb: any) => cb(prisma));
    return { prisma, flpRows, cnsRows, tlRows, leads };
  }

  it('creates, reschedules, adds notes, and completes follow-up -> schedules counseling & emits invalidations', async () => {
    const { prisma, flpRows, cnsRows, tlRows } = buildPrismaMock();
    const eventsMock: any = { emitInvalidation: jest.fn() };
    const counselingSvc = new CounselingService(prisma, undefined, eventsMock);
    const followupsSvc = new FollowupsService(prisma, counselingSvc, undefined, eventsMock);

    const teleAUser = { id: teleA, organizationId: org1, branchId: br1, designation: 'Telecaller' };
    const scopeA: any = { organizationId: org1, userBranchId: br1, effectiveBranchId: br1, isPlatformOwner: false, isSuperAdmin: false, isBranchAdmin: false };

    const created = await followupsSvc.create(
      { leadId: lead1, scheduledDate: '2026-11-11', scheduledTime: '11:00 AM', notes: 'Initial call note' },
      scopeA,
      teleAUser,
    );
    expect(flpRows.length).toBe(1);
    expect(created.assignedUserId).toBe(teleA);

    const rescheduled = await followupsSvc.reschedule(
      created.id,
      { newDate: '2026-11-12', newTime: '02:00 PM', reason: 'Callback requested' },
      scopeA,
      teleAUser,
    );
    expect(rescheduled.rescheduleCount).toBe(1);
    expect(rescheduled.dbStatus).toBe('RESCHEDULED');

    const withNote = await followupsSvc.addNote(created.id, { content: 'Verified documents readiness' }, scopeA, teleAUser);
    expect(withNote.notes.length).toBeGreaterThanOrEqual(2);

    const completed = await followupsSvc.complete(
      created.id,
      { outcome: 'Interested', nextAction: 'counseling', nextDate: '2026-11-13', counselorId: coun1, notes: 'Ready for counseling' },
      scopeA,
      teleAUser,
    );
    expect(completed.completedFollowup.dbStatus).toBe('COMPLETED');
    expect(cnsRows.length).toBe(1);
    expect(cnsRows[0].counselorId).toBe(coun1);
    expect(tlRows.some((e) => e.eventType === 'COUNSELING_SCHEDULED')).toBe(true);
    expect(eventsMock.emitInvalidation).toHaveBeenCalledWith(expect.objectContaining({ event: 'followup.completed', organizationId: org1 }));
  });

  it('blocks another Telecaller (assigned-user isolation) and cross-org assignment (tenant isolation)', async () => {
    const { prisma } = buildPrismaMock();
    const eventsMock: any = { emitInvalidation: jest.fn() };
    const followupsSvc = new FollowupsService(prisma, undefined, undefined, eventsMock);

    const teleBUser = { id: teleB, organizationId: org1, branchId: br1, designation: 'Telecaller' };
    const scopeB: any = { organizationId: org1, userBranchId: br1, effectiveBranchId: br1, isPlatformOwner: false, isSuperAdmin: false, isBranchAdmin: false };

    // Telecaller B must be denied from creating a follow-up on Lead 1 assigned to Telecaller A
    await expect(
      followupsSvc.create({ leadId: lead1, scheduledDate: '2026-11-12' }, scopeB, teleBUser),
    ).rejects.toThrow(ForbiddenException);

    // Branch Admin attempting to assign follow-up to a user from org2 must be denied
    const adminUser = { id: 'admin-1', organizationId: org1, branchId: br1, designation: 'Branch Admin' };
    const adminScope: any = { organizationId: org1, userBranchId: br1, effectiveBranchId: br1, isPlatformOwner: false, isSuperAdmin: false, isBranchAdmin: true };
    await expect(
      followupsSvc.create(
        { leadId: lead1, scheduledDate: '2026-11-12', assignedUserId: '99999999-9999-4999-a999-999999999999' },
        adminScope,
        adminUser,
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('prevents duplicate pending follow-ups on identical slot and supports counseling reschedule/cancel while protecting completed sessions', async () => {
    const { prisma, flpRows, cnsRows, tlRows } = buildPrismaMock();
    const eventsMock: any = { emitInvalidation: jest.fn() };
    const counselingSvc = new CounselingService(prisma, undefined, eventsMock);
    const followupsSvc = new FollowupsService(prisma, counselingSvc, undefined, eventsMock);

    const teleAUser = { id: teleA, organizationId: org1, branchId: br1, designation: 'Telecaller' };
    const counUser = { id: coun1, organizationId: org1, branchId: br1, designation: 'Counselor' };
    const scopeA: any = {
      organizationId: org1,
      userBranchId: br1,
      effectiveBranchId: br1,
      isPlatformOwner: false,
      isSuperAdmin: false,
      isBranchAdmin: false,
    };

    const first = await followupsSvc.create(
      { leadId: lead1, scheduledDate: '2026-11-15', scheduledTime: '10:30 AM', notes: 'First create' },
      scopeA,
      teleAUser,
    );
    const dupRetry = await followupsSvc.create(
      { leadId: lead1, scheduledDate: '2026-11-15', scheduledTime: '10:30 AM', notes: 'Duplicate call' },
      scopeA,
      teleAUser,
    );
    expect(flpRows.length).toBe(1);
    expect(dupRetry.id).toBe(first.id);

    const scheduled = await counselingSvc.scheduleSession(
      { leadId: lead1, counselorId: coun1, date: '2026-11-16', time: '11:00 AM', mode: 'Campus Visit' },
      scopeA,
      teleAUser,
    );
    const rescheduled = await counselingSvc.rescheduleSession(
      scheduled.id,
      { newDate: '2026-11-18', newTime: '03:00 PM', mode: 'Online (Google Meet)', reason: 'Requested evening slot' },
      scopeA,
      counUser,
    );
    expect(rescheduled.dbStatus).toBe('RESCHEDULED');
    expect(rescheduled.status).toBe('Rescheduled');
    expect(tlRows.some((e) => e.eventType === 'COUNSELING_RESCHEDULED')).toBe(true);

    const cancelled = await counselingSvc.cancelSession(
      scheduled.id,
      { reason: 'Student postponed enrollment' },
      scopeA,
      counUser,
    );
    expect(cancelled.dbStatus).toBe('CANCELLED');
    expect(cancelled.status).toBe('Cancelled');
    expect(tlRows.some((e) => e.eventType === 'COUNSELING_CANCELLED')).toBe(true);

    // Completed session cannot be rescheduled or cancelled
    cnsRows[0].status = 'COMPLETED';
    await expect(
      counselingSvc.rescheduleSession(scheduled.id, { newDate: '2026-11-20' }, scopeA, counUser),
    ).rejects.toThrow();
    await expect(
      counselingSvc.cancelSession(scheduled.id, { reason: 'Should fail' }, scopeA, counUser),
    ).rejects.toThrow();
  });
});
