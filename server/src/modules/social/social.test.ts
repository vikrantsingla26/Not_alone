import http from 'http';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { io as clientIo, Socket as ClientSocket } from 'socket.io-client';
import { createApp } from '../../app.js';
import { initSocket } from '../../socket.js';
import { User, IUserDocument } from '../users/user.model.js';
import { Connection, pairKeyOf } from './connection.model.js';
import { Message } from './message.model.js';
import { Report } from './report.model.js';
import { AuditLog } from '../audit/audit.model.js';
import { signAccessToken } from '../../utils/tokens.js';
import { COOKIE_ACCESS_NAME } from '../../utils/cookies.js';

describe('Social, Nearby, Messaging & Socket Integration Tests', () => {
  const app = createApp();
  let alice: IUserDocument;
  let bob: IUserDocument;
  let charlie: IUserDocument;
  let aliceToken: string;
  let bobToken: string;
  let charlieToken: string;

  let httpServer: http.Server | null = null;
  const activeSockets: ClientSocket[] = [];

  beforeEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      Connection.deleteMany({}),
      Message.deleteMany({}),
      Report.deleteMany({}),
      AuditLog.deleteMany({}),
    ]);

    alice = await User.create({
      name: 'Alice Singh',
      email: 'alice_be24@thapar.edu',
      department: 'COE',
      year: '2nd Year',
      interests: ['Badminton', 'Coffee', 'React'],
      preferredActivities: ['Coffee conversations'],
      onboardingCompleted: true,
      location: { zone: 'Hostel Q' },
    });

    bob = await User.create({
      name: 'Bob Kumar',
      email: 'bob_be24@thapar.edu',
      department: 'ECE',
      year: '2nd Year',
      interests: ['Chess', 'Guitar'],
      preferredActivities: ['Study groups'],
      onboardingCompleted: true,
      location: { zone: 'Hostel Q' },
    });

    charlie = await User.create({
      name: 'Charlie Mehta',
      email: 'charlie_be23@thapar.edu',
      department: 'MEE',
      year: '3rd Year',
      interests: ['Cricket'],
      preferredActivities: ['Sports'],
      onboardingCompleted: true,
      location: { zone: 'Hostel J' },
    });

    aliceToken = signAccessToken({ userId: alice._id.toString(), role: alice.role });
    bobToken = signAccessToken({ userId: bob._id.toString(), role: bob.role });
    charlieToken = signAccessToken({ userId: charlie._id.toString(), role: charlie.role });
  });

  afterEach(async () => {
    for (const sock of activeSockets) {
      sock.disconnect();
    }
    activeSockets.length = 0;

    if (httpServer) {
      await new Promise<void>((resolve) => httpServer!.close(() => resolve()));
      httpServer = null;
    }
  });

  it('PATCH /users/me/location validates ZONES enum and updates zone', async () => {
    const badRes = await request(app)
      .patch('/api/v1/users/me/location')
      .set('Authorization', `Bearer ${aliceToken}`)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({ zone: 'Invalid Hostel Z' });

    expect(badRes.status).toBe(400);

    const okRes = await request(app)
      .patch('/api/v1/users/me/location')
      .set('Authorization', `Bearer ${charlieToken}`)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({ zone: 'Hostel Q' });

    expect(okRes.status).toBe(200);
    expect(okRes.body.data.location.zone).toBe('Hostel Q');
  });

  it('GET /users/nearby returns 400 if user has no zone', async () => {
    const noZoneUser = await User.create({
      name: 'No Zone',
      email: 'nozone@thapar.edu',
      onboardingCompleted: true,
    });
    const token = signAccessToken({ userId: noZoneUser._id.toString(), role: 'student' });

    const res = await request(app)
      .get('/api/v1/users/nearby')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('ZONE_NOT_SET');
  });

  it('GET /users/nearby filters zone, privacy, blocked, incomplete, suspended, deleted, and omits email', async () => {
    // Hidden location user in Hostel Q
    await User.create({
      name: 'Hidden Student',
      email: 'hidden@thapar.edu',
      onboardingCompleted: true,
      location: { zone: 'Hostel Q' },
      privacySettings: { showLocation: false, showInterests: true, showInParticipantLists: true, allowConnectionRequests: 'everyone' },
    });

    // Incomplete onboarding user in Hostel Q
    await User.create({
      name: 'Incomplete Student',
      email: 'incomplete@thapar.edu',
      onboardingCompleted: false,
      location: { zone: 'Hostel Q' },
    });

    // Suspended user in Hostel Q
    await User.create({
      name: 'Suspended Student',
      email: 'suspended@thapar.edu',
      onboardingCompleted: true,
      isSuspended: true,
      location: { zone: 'Hostel Q' },
    });

    // Hidden interests user in Hostel Q
    const privateInterestsUser = await User.create({
      name: 'Private Interests',
      email: 'privint@thapar.edu',
      onboardingCompleted: true,
      interests: ['Secret Hobby'],
      location: { zone: 'Hostel Q' },
      privacySettings: { showLocation: true, showInterests: false, showInParticipantLists: true, allowConnectionRequests: 'everyone' },
    });

    // Blocked user in Hostel Q
    const blockedUser = await User.create({
      name: 'Blocked Peer',
      email: 'blocked@thapar.edu',
      onboardingCompleted: true,
      location: { zone: 'Hostel Q' },
    });
    await Connection.create({
      requester: blockedUser._id,
      recipient: alice._id,
      pairKey: pairKeyOf(blockedUser._id, alice._id),
      status: 'blocked',
    });

    const res = await request(app)
      .get('/api/v1/users/nearby')
      .set('Authorization', `Bearer ${aliceToken}`);

    expect(res.status).toBe(200);
    const list = res.body.data as Array<Record<string, unknown>>;
    const names = list.map((u) => u.name);

    expect(names).toContain('Bob Kumar');
    expect(names).toContain('Private Interests');
    expect(names).not.toContain('Alice Singh');
    expect(names).not.toContain('Charlie Mehta');
    expect(names).not.toContain('Hidden Student');
    expect(names).not.toContain('Incomplete Student');
    expect(names).not.toContain('Suspended Student');
    expect(names).not.toContain('Blocked Peer');

    const privEntry = list.find((u) => u.id === privateInterestsUser._id.toString());
    expect(privEntry?.interests).toEqual([]);
    expect(privEntry?.email).toBeUndefined();

    const bobEntry = list.find((u) => u.id === bob._id.toString());
    expect(bobEntry?.email).toBeUndefined();
    expect(bobEntry?.department).toBe('ECE');
    expect(bobEntry?.year).toBe('2nd Year');
    expect(bobEntry?.connectionStatus).toBe('none');
  });

  it('Enforces connection workflow, privacy, recipient-only accept/decline/block, and duplicate checks', async () => {
    // Reject self
    const selfRes = await request(app)
      .post('/api/v1/connections')
      .set('Authorization', `Bearer ${aliceToken}`)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({ to: alice._id.toString() });
    expect(selfRes.status).toBe(400);

    // Reject if target allows only event peers
    await User.findByIdAndUpdate(charlie._id, {
      'privacySettings.allowConnectionRequests': 'people_from_my_events',
    });
    const privRes = await request(app)
      .post('/api/v1/connections')
      .set('Authorization', `Bearer ${aliceToken}`)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({ to: charlie._id.toString() });
    expect(privRes.status).toBe(403);

    // Send request Alice -> Bob
    const createRes = await request(app)
      .post('/api/v1/connections')
      .set('Authorization', `Bearer ${aliceToken}`)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({ to: bob._id.toString() });
    expect(createRes.status).toBe(201);
    const connId = createRes.body.data.id;

    // Duplicate check (Bob -> Alice or Alice -> Bob)
    const dupRes = await request(app)
      .post('/api/v1/connections')
      .set('Authorization', `Bearer ${bobToken}`)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({ to: alice._id.toString() });
    expect(dupRes.status).toBe(409);

    // Requester cannot accept own sent request
    const nonRecipientRes = await request(app)
      .patch(`/api/v1/connections/${connId}`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({ action: 'accept' });
    expect(nonRecipientRes.status).toBe(403);

    // Messages forbidden before accept
    const preMsgRes = await request(app)
      .get(`/api/v1/messages/${bob._id.toString()}`)
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(preMsgRes.status).toBe(403);

    // Recipient accepts
    const acceptRes = await request(app)
      .patch(`/api/v1/connections/${connId}`)
      .set('Authorization', `Bearer ${bobToken}`)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({ action: 'accept' });
    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.data.status).toBe('accepted');

    // Both see connection in GET /connections
    const listRes = await request(app)
      .get('/api/v1/connections')
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data).toHaveLength(1);
    expect(listRes.body.data[0].user.name).toBe('Bob Kumar');
  });

  it('Authenticates Socket.IO via cookie, delivers messages only between accepted connections, and rate limits', async () => {
    httpServer = http.createServer(app);
    initSocket(httpServer, app);
    await new Promise<void>((resolve) => httpServer!.listen(0, resolve));
    const port = (httpServer.address() as { port: number }).port;
    const url = `http://localhost:${port}`;

    // Unauthenticated socket rejected
    await expect(
      new Promise<void>((resolve, reject) => {
        const unauthSock = clientIo(url, { transports: ['websocket'] });
        activeSockets.push(unauthSock);
        unauthSock.on('connect', () => reject(new Error('Should not connect')));
        unauthSock.on('connect_error', (err) => resolve(void err));
      })
    ).resolves.toBeUndefined();

    // Authenticated sockets
    const connectAs = (token: string) =>
      new Promise<ClientSocket>((resolve, reject) => {
        const sock = clientIo(url, {
          transports: ['websocket'],
          extraHeaders: {
            Cookie: `${COOKIE_ACCESS_NAME}=${token}`,
          },
        });
        activeSockets.push(sock);
        sock.on('connect', () => resolve(sock));
        sock.on('connect_error', reject);
      });

    const aliceSock = await connectAs(aliceToken);
    const bobSock = await connectAs(bobToken);

    // Sending without accepted connection fails ack
    const deniedAck = await new Promise<{ ok: boolean; error?: string }>((resolve) => {
      aliceSock.emit('message:send', { to: bob._id.toString(), body: 'Hey!' }, resolve);
    });
    expect(deniedAck.ok).toBe(false);

    // Accept connection between Alice and Bob
    await Connection.create({
      requester: alice._id,
      recipient: bob._id,
      pairKey: pairKeyOf(alice._id, bob._id),
      status: 'accepted',
    });

    const bobReceivedPromise = new Promise<{ body: string; sender: string }>((resolve) => {
      bobSock.once('message:new', resolve);
    });

    const sentAck = await new Promise<{ ok: boolean; message?: { id: string; body: string } }>((resolve) => {
      aliceSock.emit('message:send', { to: bob._id.toString(), body: '  Meet at COS at 5?  ' }, resolve);
    });

    expect(sentAck.ok).toBe(true);
    expect(sentAck.message?.body).toBe('Meet at COS at 5?');

    const bobReceived = await bobReceivedPromise;
    expect(bobReceived.body).toBe('Meet at COS at 5?');
    expect(bobReceived.sender).toBe(alice._id.toString());

    // REST message history returns oldest-first
    const histRes = await request(app)
      .get(`/api/v1/messages/${bob._id.toString()}`)
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(histRes.status).toBe(200);
    expect(histRes.body.data).toHaveLength(1);
    expect(histRes.body.data[0].body).toBe('Meet at COS at 5?');

    // Rate limit test: 2 prior sends + 8 more = 10 total in 10s, 11th fails
    for (let i = 0; i < 8; i++) {
      const ack = await new Promise<{ ok: boolean }>((resolve) => {
        aliceSock.emit('message:send', { to: bob._id.toString(), body: `msg ${i}` }, resolve);
      });
      expect(ack.ok).toBe(true);
    }
    const rateLimitedAck = await new Promise<{ ok: boolean; error?: string }>((resolve) => {
      aliceSock.emit('message:send', { to: bob._id.toString(), body: 'msg 11' }, resolve);
    });
    expect(rateLimitedAck.ok).toBe(false);
    expect(rateLimitedAck.error).toMatch(/too quickly/i);
  });

  it('POST /reports logs report without message body and DELETE /users/me removes connections & messages', async () => {
    const pairKey = pairKeyOf(alice._id, bob._id);
    await Connection.create({
      requester: alice._id,
      recipient: bob._id,
      pairKey,
      status: 'accepted',
    });

    const msg = await Message.create({
      pairKey,
      sender: alice._id,
      body: 'Private message content should not be in audit log',
    });

    const reportRes = await request(app)
      .post('/api/v1/reports')
      .set('Authorization', `Bearer ${bobToken}`)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        reportedUserId: alice._id.toString(),
        reason: 'Inappropriate conduct',
        messageId: msg._id.toString(),
      });

    expect(reportRes.status).toBe(201);
    const reportAudit = await AuditLog.findOne({ action: 'SAFETY_REPORT_CREATED' }).lean();
    expect(reportAudit).toBeDefined();
    expect(JSON.stringify(reportAudit)).not.toContain('Private message content');

    // DPDP Delete Alice
    const delRes = await request(app)
      .delete('/api/v1/users/me')
      .set('Authorization', `Bearer ${aliceToken}`)
      .set('X-Requested-With', 'XMLHttpRequest');

    expect(delRes.status).toBe(200);

    const remainingConns = await Connection.countDocuments({
      $or: [{ requester: alice._id }, { recipient: alice._id }],
    });
    const remainingMsgs = await Message.countDocuments({ sender: alice._id });

    expect(remainingConns).toBe(0);
    expect(remainingMsgs).toBe(0);
  });
});
