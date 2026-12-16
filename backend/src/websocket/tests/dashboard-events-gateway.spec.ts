import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { StatusEnum } from '@prisma/client';
import { NotificationGateway } from '../notification.gateway';
import { DashboardEventsService } from '../dashboard-events.service';

const SECRET = 'test_ws_gateway_secret';

describe('NotificationGateway Room Authorization & DashboardEventsService', () => {
  let gateway: NotificationGateway;
  let jwtService: JwtService;
  let dbUsers: Map<string, any>;

  beforeEach(() => {
    jwtService = new JwtService({ secret: SECRET });
    dbUsers = new Map([
      [
        'u-super',
        {
          id: 'u-super',
          organizationId: 'org-1',
          branchId: null,
          designation: 'Super Admin',
          email: 'super@vg.com',
          status: StatusEnum.ACTIVE,
          permissionTemplate: { name: 'Super Admin' },
        },
      ],
      [
        'u-branch-staff',
        {
          id: 'u-branch-staff',
          organizationId: 'org-1',
          branchId: 'branch-1',
          designation: 'Telecaller',
          email: 'tele@vg.com',
          status: StatusEnum.ACTIVE,
          permissionTemplate: { name: 'Telecaller' },
        },
      ],
      [
        'u-inactive',
        {
          id: 'u-inactive',
          organizationId: 'org-1',
          branchId: 'branch-1',
          designation: 'Telecaller',
          email: 'inactive@vg.com',
          status: StatusEnum.INACTIVE,
          permissionTemplate: { name: 'Telecaller' },
        },
      ],
    ]);

    const prismaMock: any = {
      user: {
        findFirst: jest.fn().mockImplementation(async ({ where }: any) => {
          return dbUsers.get(where?.id) || null;
        }),
      },
    };
    const configMock: any = {
      get: jest.fn().mockReturnValue(SECRET),
    };

    gateway = new NotificationGateway(jwtService, configMock as ConfigService, prismaMock);
    const roomEmits: Array<{ room: string; event: string; payload: any }> = [];
    (gateway as any).server = {
      to: (room: string) => ({
        emit: (event: string, payload: any) => roomEmits.push({ room, event, payload }),
      }),
      emit: jest.fn(),
      __roomEmits: roomEmits,
    };
  });

  function createMockSocket(token?: string) {
    const joined: string[] = [];
    const emitted: Array<{ event: string; payload: any }> = [];
    let disconnected = false;
    return {
      id: 'sock-1',
      handshake: {
        auth: token ? { token } : {},
        headers: {},
        query: {},
      },
      data: {} as any,
      join: jest.fn((room: string) => joined.push(room)),
      emit: jest.fn((event: string, payload: any) => emitted.push({ event, payload })),
      disconnect: jest.fn(() => {
        disconnected = true;
      }),
      getJoined: () => joined,
      getEmitted: () => emitted,
      isDisconnected: () => disconnected,
    } as any;
  }

  it('disconnects unauthenticated and inactive socket connections immediately', async () => {
    const anonSock = createMockSocket();
    await gateway.handleConnection(anonSock);
    expect(anonSock.isDisconnected()).toBe(true);
    expect(anonSock.getJoined()).toEqual([]);

    const inactiveToken = jwtService.sign({ sub: 'u-inactive' });
    const inactiveSock = createMockSocket(inactiveToken);
    await gateway.handleConnection(inactiveSock);
    expect(inactiveSock.isDisconnected()).toBe(true);
    expect(inactiveSock.getJoined()).toEqual([]);
  });

  it('assigns server-verified rooms and blocks join:user room spoofing', async () => {
    const staffToken = jwtService.sign({ sub: 'u-branch-staff' });
    const staffSock = createMockSocket(staffToken);
    await gateway.handleConnection(staffSock);

    expect(staffSock.isDisconnected()).toBe(false);
    expect(staffSock.getJoined()).toContain('user:u-branch-staff');
    expect(staffSock.getJoined()).toContain('org:org-1');
    expect(staffSock.getJoined()).toContain('branch:branch-1');
    // Non-super-admin staff MUST NOT join org-admins room
    expect(staffSock.getJoined()).not.toContain('org-admins:org-1');

    // Attempt to join another user's room via join:user payload must be rejected
    const spoofRes = gateway.handleJoinUserRoom(staffSock, { userId: 'u-super' });
    expect(spoofRes).toBeUndefined();
    expect(staffSock.getJoined()).not.toContain('user:u-super');

    // Super Admin joins org-admins room
    const superToken = jwtService.sign({ sub: 'u-super' });
    const superSock = createMockSocket(superToken);
    await gateway.handleConnection(superSock);
    expect(superSock.getJoined()).toContain('org-admins:org-1');
  });

  it('emits targeted zero-PII dashboard:invalidate events only to authorized branch and org-admin rooms', () => {
    const eventsService = new DashboardEventsService(gateway);
    const payload = eventsService.emitInvalidation({
      event: 'payment.collected',
      organizationId: 'org-1',
      branchId: 'branch-1',
    });

    const emitted: Array<{ room: string; event: string; payload: any }> =
      (gateway as any).server.__roomEmits;
    expect(emitted.map((e) => e.room)).toEqual(['branch:branch-1', 'org-admins:org-1']);
    expect((gateway as any).server.emit).not.toHaveBeenCalled();
    expect(payload.widgetKeys).toContain('finance.total_collection');
    expect(payload.widgetKeys).not.toContain('leads.total');
  });
});

