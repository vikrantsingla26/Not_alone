import http from 'http';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { io as clientIo, Socket as ClientSocket } from 'socket.io-client';
import { createApp } from '../../app.js';
import { initSocket } from '../../socket.js';
import { User, IUserDocument } from '../users/user.model.js';
import { Connection, pairKeyOf } from '../social/connection.model.js';
import { Message } from '../social/message.model.js';
import { Notification } from './notification.model.js';
import { signAccessToken } from '../../utils/tokens.js';
import { COOKIE_ACCESS_NAME } from '../../utils/cookies.js';

describe('Security Hardening, Unread Messages & Live Notifications Tests', () => {
  const app = createApp();
  let alice: IUserDocument;
  let bob: IUserDocument;
  let adminUser: IUserDocument;
  let aliceToken: string;
  let bobToken: string;
  let adminToken: string;

  let httpServer: http.Server | null = null;
  const activeSockets: ClientSocket[] = [];

  beforeEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      Connection.deleteMany({}),
      Message.deleteMany({}),
      Notification.deleteMany({}),
    ]);

    alice = await User.create({
      name: 'Alice Singh',
      email: 'alice_be24@thapar.edu',
      department: 'COE',
      year: '2nd Year',
      role: 'student',
      onboardingCompleted: true,
      location: { zone: 'Hostel Q' },
    });

    bob = await User.create({
      name: 'Bob Kumar',
      email: 'bob_be24@thapar.edu',
      department: 'ECE',
      year: '2nd Year',
      role: 'student',
      onboardingCompleted: true,
      location: { zone: 'Hostel J' },
    });

    adminUser = await User.create({
      name: 'Admin User',
      email: 'vsingla3_be24@thapar.edu',
      role: 'admin',
      onboardingCompleted: true,
      location: { zone: 'Hostel Q' },
    });

    aliceToken = signAccessToken({ userId: alice._id.toString(), role: 'student' });
    bobToken = signAccessToken({ userId: bob._id.toString(), role: 'student' });
    adminToken = signAccessToken({ userId: adminUser._id.toString(), role: 'admin' });
  });

  afterEach(async () => {
    for (const s of activeSockets) {
      s.disconnect();
    }
    activeSockets.length = 0;

    if (httpServer) {
      await new Promise<void>((resolve) => httpServer!.close(() => resolve()));
      httpServer = null;
    }
  });

  it('Enforces CSRF value allowlist, profile authentication, block isolation, safe event URLs, and security headers', async () => {
    // 1. Security headers present
    const healthRes = await request(app).get('/health');
    expect(healthRes.headers['x-frame-options']).toBe('DENY');
    expect(healthRes.headers['x-content-type-options']).toBe('nosniff');
    expect(healthRes.headers['referrer-policy']).toBe('strict-origin-when-cross-origin');

    // 2. Arbitrary X-Requested-With header string rejected
    const badCsrf = await request(app)
      .patch('/api/v1/users/me')
      .set('Authorization', `Bearer ${aliceToken}`)
      .set('X-Requested-With', 'evil-header')
      .send({ bio: 'Should fail' });
    expect(badCsrf.status).toBe(403);
    expect(badCsrf.body.error.code).toBe('CSRF_VALIDATION_FAILED');

    // 3. Unauthenticated user cannot scrape GET /users/:id
    const unauthProfile = await request(app).get(`/api/v1/users/${alice._id.toString()}`);
    expect(unauthProfile.status).toBe(401);

    // 4. Blocked connection cannot inspect blocker's profile
    await Connection.create({
      requester: alice._id,
      recipient: bob._id,
      pairKey: pairKeyOf(alice._id, bob._id),
      status: 'blocked',
    });
    const blockedProfile = await request(app)
      .get(`/api/v1/users/${alice._id.toString()}`)
      .set('Authorization', `Bearer ${bobToken}`);
    expect(blockedProfile.status).toBe(403);

    // 5. Event image rejects javascript: scheme
    const badEvent = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        title: 'XSS Scheme Test Gathering',
        description: 'Testing strict https image protocol validation on event create.',
        category: 'Coffee & Conversations',
        venue: 'COS Complex',
        startsAt: new Date(Date.now() + 86400000).toISOString(),
        capacity: 6,
        image: 'javascript:alert(1)',
      });
    expect(badEvent.status).toBe(400);

    // 6. Avatar upload rejects disallowed extension even with PNG mimetype/bytes
    const validPngBuffer = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
    ]);
    const badExtUpload = await request(app)
      .post('/api/v1/users/me/avatar')
      .set('Authorization', `Bearer ${aliceToken}`)
      .set('X-Requested-With', 'XMLHttpRequest')
      .attach('avatar', validPngBuffer, {
        filename: 'evil.svg',
        contentType: 'image/png',
      });
    expect(badExtUpload.status).toBe(400);
  });

  it('Tracks unread message counts, pushes live notification:new popups, and enforces ownership (no IDOR)', async () => {
    httpServer = http.createServer(app);
    initSocket(httpServer, app);
    await new Promise<void>((resolve) => httpServer!.listen(0, resolve));
    const port = (httpServer.address() as { port: number }).port;

    const aliceSock = clientIo(`http://localhost:${port}`, {
      transports: ['websocket'],
      extraHeaders: { Cookie: `${COOKIE_ACCESS_NAME}=${aliceToken}` },
    });
    const bobSock = clientIo(`http://localhost:${port}`, {
      transports: ['websocket'],
      extraHeaders: { Cookie: `${COOKIE_ACCESS_NAME}=${bobToken}` },
    });
    activeSockets.push(aliceSock, bobSock);

    await Promise.all([
      new Promise<void>((resolve, reject) => {
        aliceSock.on('connect', () => resolve());
        aliceSock.on('connect_error', reject);
      }),
      new Promise<void>((resolve, reject) => {
        bobSock.on('connect', () => resolve());
        bobSock.on('connect_error', reject);
      }),
    ]);

    await Connection.create({
      requester: alice._id,
      recipient: bob._id,
      pairKey: pairKeyOf(alice._id, bob._id),
      status: 'accepted',
    });

    const bobNotifPromise = new Promise<{
      id: string;
      type: string;
      title: string;
      body: string;
      link: string;
    }>((resolve) => {
      bobSock.once('notification:new', resolve);
    });

    await new Promise<{ ok: boolean }>((resolve) => {
      aliceSock.emit(
        'message:send',
        { to: bob._id.toString(), body: 'Hey Bob, coffee after 4 PM?' },
        resolve
      );
    });

    const liveNotif = await bobNotifPromise;
    expect(liveNotif.type).toBe('new_message');
    expect(liveNotif.title).toContain('Alice Singh');
    expect(liveNotif.link).toBe(`/messages?user=${alice._id.toString()}`);

    // Unread message summary shows 1 unread from Alice
    const unreadRes = await request(app)
      .get('/api/v1/messages/unread-count')
      .set('Authorization', `Bearer ${bobToken}`);
    expect(unreadRes.status).toBe(200);
    expect(unreadRes.body.data.unreadCount).toBe(1);
    expect(unreadRes.body.data.byPeer[alice._id.toString()]).toBe(1);

    // IDOR guard: Alice cannot mark Bob's notification as read
    const idorRead = await request(app)
      .patch(`/api/v1/notifications/${liveNotif.id}/read`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .set('X-Requested-With', 'XMLHttpRequest');
    expect(idorRead.status).toBe(404);

    // Marking conversation read clears unread messages AND message notification
    const markChatRead = await request(app)
      .patch(`/api/v1/messages/${alice._id.toString()}/read`)
      .set('Authorization', `Bearer ${bobToken}`)
      .set('X-Requested-With', 'XMLHttpRequest');
    expect(markChatRead.status).toBe(200);

    const unreadAfter = await request(app)
      .get('/api/v1/messages/unread-count')
      .set('Authorization', `Bearer ${bobToken}`);
    expect(unreadAfter.body.data.unreadCount).toBe(0);

    const bobNotifsAfter = await request(app)
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${bobToken}`);
    expect(bobNotifsAfter.status).toBe(200);
    expect(bobNotifsAfter.body.data.unreadCount).toBe(0);

    // Preference opt-out: chatMessages = false suppresses new_message notifications
    await User.findByIdAndUpdate(bob._id, {
      'notificationPrefs.chatMessages': false,
    });
    await new Promise<{ ok: boolean }>((resolve) => {
      aliceSock.emit(
        'message:send',
        { to: bob._id.toString(), body: 'Silent message test' },
        resolve
      );
    });
    const bobNotifsOptOut = await request(app)
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${bobToken}`);
    expect(bobNotifsOptOut.body.data.unreadCount).toBe(0);
  });
});
