import http from 'http';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { io as clientIo, Socket as ClientSocket } from 'socket.io-client';
import { createApp } from '../../app.js';
import { initSocket } from '../../socket.js';
import { User, IUserDocument } from '../users/user.model.js';
import { RefreshTokenSession } from '../auth/refreshToken.model.js';
import { authService } from '../auth/auth.service.js';
import { Connection, pairKeyOf } from '../social/connection.model.js';
import { Message } from '../social/message.model.js';
import { Report } from '../social/report.model.js';
import { Event } from '../events/event.model.js';
import { Community } from '../communities/community.model.js';
import { Announcement } from '../announcements/announcement.model.js';
import { AuditLog } from '../audit/audit.model.js';
import { signAccessToken } from '../../utils/tokens.js';
import { COOKIE_ACCESS_NAME } from '../../utils/cookies.js';

describe('Admin Portal, Events CRUD, Reports, Announcements & RBAC Tests', () => {
  const app = createApp();
  let adminUser: IUserDocument;
  let ambassadorUser: IUserDocument;
  let studentUser: IUserDocument;
  let otherStudent: IUserDocument;
  let adminToken: string;
  let ambassadorToken: string;
  let studentToken: string;
  let otherStudentToken: string;

  let httpServer: http.Server | null = null;
  const activeSockets: ClientSocket[] = [];

  beforeEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      RefreshTokenSession.deleteMany({}),
      Connection.deleteMany({}),
      Message.deleteMany({}),
      Report.deleteMany({}),
      Event.deleteMany({}),
      Community.deleteMany({}),
      Announcement.deleteMany({}),
      AuditLog.deleteMany({}),
    ]);

    adminUser = await User.create({
      name: 'Vikrant Admin',
      email: 'vsingla3_be24@thapar.edu',
      role: 'admin',
      onboardingCompleted: true,
      location: { zone: 'Hostel Q' },
    });

    ambassadorUser = await User.create({
      name: 'Aarav Ambassador',
      email: 'ambassador_be23@thapar.edu',
      role: 'ambassador',
      onboardingCompleted: true,
      location: { zone: 'Hostel H' },
    });

    studentUser = await User.create({
      name: 'Kabir Student',
      email: 'kabir_be25@thapar.edu',
      role: 'student',
      onboardingCompleted: true,
      location: { zone: 'Hostel Q' },
    });

    otherStudent = await User.create({
      name: 'Meera Student',
      email: 'meera_be24@thapar.edu',
      role: 'student',
      onboardingCompleted: true,
      location: { zone: 'Hostel J' },
    });

    adminToken = signAccessToken({ userId: adminUser._id.toString(), role: 'admin' });
    ambassadorToken = signAccessToken({ userId: ambassadorUser._id.toString(), role: 'ambassador' });
    studentToken = signAccessToken({ userId: studentUser._id.toString(), role: 'student' });
    otherStudentToken = signAccessToken({ userId: otherStudent._id.toString(), role: 'student' });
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

  it('Assigns admin role only via ADMIN_EMAILS during Google login and demotes stale DB admins', async () => {
    await User.deleteMany({ email: 'vsingla3_be24@thapar.edu' });

    await authService.handleGoogleCallback({
      state: 's1',
      storedStateCookie: { state: 's1', nonce: 'n1' },
      mockPayload: {
        sub: 'google_admin_sub',
        email: 'vsingla3_be24@thapar.edu',
        email_verified: true,
        name: 'Vikrant Singla',
      },
    });

    const promoted = await User.findOne({ email: 'vsingla3_be24@thapar.edu' });
    expect(promoted?.role).toBe('admin');

    // Second allowlisted admin email also receives admin role on Google login
    await User.deleteMany({ email: 'tbansal1_be24@thapar.edu' });
    await authService.handleGoogleCallback({
      state: 's1b',
      storedStateCookie: { state: 's1b', nonce: 'n1b' },
      mockPayload: {
        sub: 'google_admin2_sub',
        email: 'tbansal1_be24@thapar.edu',
        email_verified: true,
        name: 'Tanish Bansal',
      },
    });
    const promotedSecond = await User.findOne({ email: 'tbansal1_be24@thapar.edu' });
    expect(promotedSecond?.role).toBe('admin');

    // Existing DB user with role='admin' whose email is NOT in ADMIN_EMAILS gets demoted on login
    await User.create({
      name: 'Former Admin',
      email: 'formeradmin@thapar.edu',
      googleId: 'google_former_admin',
      role: 'admin',
      onboardingCompleted: true,
    });

    await authService.handleGoogleCallback({
      state: 's2',
      storedStateCookie: { state: 's2', nonce: 'n2' },
      mockPayload: {
        sub: 'google_former_admin',
        email: 'formeradmin@thapar.edu',
        email_verified: true,
      },
    });

    const demoted = await User.findOne({ email: 'formeradmin@thapar.edu' });
    expect(demoted?.role).toBe('student');
  });

  it('Denies non-admins on /admin routes (even with forged JWT role) and audit-logs attempt', async () => {
    const forgedStudentAdminToken = signAccessToken({
      userId: studentUser._id.toString(),
      role: 'admin',
    });

    const res = await request(app)
      .get('/api/v1/admin/stats')
      .set('Authorization', `Bearer ${forgedStudentAdminToken}`);

    expect(res.status).toBe(403);

    const deniedLog = await AuditLog.findOne({
      action: 'ADMIN_ACCESS_DENIED',
      actor: studentUser._id,
    }).lean();
    expect(deniedLog).toBeDefined();
  });

  it('Admin stats, users search, role updates, and suspend revokes sessions & disconnects sockets', async () => {
    httpServer = http.createServer(app);
    initSocket(httpServer, app);
    await new Promise<void>((resolve) => httpServer!.listen(0, resolve));
    const port = (httpServer.address() as { port: number }).port;

    const studentSock = clientIo(`http://localhost:${port}`, {
      transports: ['websocket'],
      extraHeaders: { Cookie: `${COOKIE_ACCESS_NAME}=${studentToken}` },
    });
    activeSockets.push(studentSock);
    await new Promise<void>((resolve, reject) => {
      studentSock.on('connect', () => resolve());
      studentSock.on('connect_error', reject);
    });

    await RefreshTokenSession.create({
      user: studentUser._id,
      familyId: 'fam_1',
      hashedToken: 'hashed_secret_tok',
      expiresAt: new Date(Date.now() + 60_000),
    });

    // Stats endpoint
    const statsRes = await request(app)
      .get('/api/v1/admin/stats')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(statsRes.status).toBe(200);
    expect(statsRes.body.data.totalUsers).toBe(4);

    // Promote student to ambassador
    const roleRes = await request(app)
      .patch(`/api/v1/admin/users/${studentUser._id.toString()}/role`)
      .set('Authorization', `Bearer ${adminToken}`)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({ role: 'ambassador' });
    expect(roleRes.status).toBe(200);
    expect(roleRes.body.data.role).toBe('ambassador');

    // Admin cannot suspend themselves
    const selfSuspendRes = await request(app)
      .patch(`/api/v1/admin/users/${adminUser._id.toString()}/suspend`)
      .set('Authorization', `Bearer ${adminToken}`)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({ reason: 'Testing self suspend' });
    expect(selfSuspendRes.status).toBe(400);

    // Suspend studentUser -> revokes tokens & disconnects socket
    const disconnectPromise = new Promise<void>((resolve) => {
      studentSock.once('disconnect', () => resolve());
    });

    const suspendRes = await request(app)
      .patch(`/api/v1/admin/users/${studentUser._id.toString()}/suspend`)
      .set('Authorization', `Bearer ${adminToken}`)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({ reason: 'Repeated policy violations' });
    expect(suspendRes.status).toBe(200);

    await disconnectPromise;

    const activeSessions = await RefreshTokenSession.countDocuments({
      user: studentUser._id,
      revokedAt: null,
    });
    expect(activeSessions).toBe(0);

    // Suspended user blocked from protected endpoints
    const blockedReq = await request(app)
      .get('/api/v1/users/me')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(blockedReq.status).toBe(403);
  });

  it('Handles reports with bounded message context and suspend_reported_user action', async () => {
    const pairKey = pairKeyOf(studentUser._id, otherStudent._id);
    await Connection.create({
      requester: studentUser._id,
      recipient: otherStudent._id,
      pairKey,
      status: 'accepted',
    });

    const msgs = [];
    for (let i = 0; i < 6; i++) {
      msgs.push(
        await Message.create({
          pairKey,
          sender: i % 2 === 0 ? studentUser._id : otherStudent._id,
          body: `Message #${i}`,
          createdAt: new Date(Date.now() + i * 1000),
        })
      );
    }

    const report = await Report.create({
      reporter: otherStudent._id,
      reportedUser: studentUser._id,
      messageId: msgs[3]._id,
      reason: 'Abusive language in chat',
    });

    const listRes = await request(app)
      .get('/api/v1/admin/reports?status=open')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data).toHaveLength(1);
    expect(listRes.body.data[0].messageContext.length).toBeGreaterThanOrEqual(4);
    expect(listRes.body.data[0].messageContext.some((m: any) => m.isReported)).toBe(true);

    const resolveRes = await request(app)
      .patch(`/api/v1/admin/reports/${report._id.toString()}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        status: 'resolved',
        resolutionNote: 'Confirmed harassment; user suspended',
        action: 'suspend_reported_user',
      });
    expect(resolveRes.status).toBe(200);

    const reloaded = await User.findById(studentUser._id);
    expect(reloaded?.isSuspended).toBe(true);
  });

  it('Manages Events CRUD, verified venues, ambassador ownership, RSVP capacity, and attendee privacy', async () => {
    // Student cannot create event
    const studentCreateRes = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${studentToken}`)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        title: 'Unauthorized meetup',
        description: 'Testing student rejection on event creation',
        category: 'Coffee & Conversations',
        venue: 'Central Open Space (COS) Benches',
        startsAt: new Date(Date.now() + 86_400_000).toISOString(),
        capacity: 6,
      });
    expect(studentCreateRes.status).toBe(403);

    // Ambassador creates valid event
    const createRes = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${ambassadorToken}`)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        title: 'COS Evening Chai',
        description: 'Casual discussion on campus projects and books at COS.',
        category: 'Coffee & Conversations',
        venue: 'Central Open Space (COS) Benches',
        startsAt: new Date(Date.now() + 86_400_000).toISOString(),
        capacity: 6,
      });
    expect(createRes.status).toBe(201);
    const eventId = createRes.body.data.id;

    // Public unauthenticated listing works (returns 200)
    const publicListRes = await request(app).get('/api/v1/events');
    expect(publicListRes.status).toBe(200);
    expect(publicListRes.body.data).toHaveLength(1);

    // Student joins RSVP
    const rsvpRes = await request(app)
      .post(`/api/v1/events/${eventId}/rsvp`)
      .set('Authorization', `Bearer ${studentToken}`)
      .set('X-Requested-With', 'XMLHttpRequest');
    expect(rsvpRes.status).toBe(200);
    expect(rsvpRes.body.data.registeredCount).toBe(2);

    // Other student cannot view attendees
    const forbiddenAttendees = await request(app)
      .get(`/api/v1/events/${eventId}/attendees`)
      .set('Authorization', `Bearer ${otherStudentToken}`);
    expect(forbiddenAttendees.status).toBe(403);

    // Owner and Admin can view attendees
    const adminAttendees = await request(app)
      .get(`/api/v1/events/${eventId}/attendees`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminAttendees.status).toBe(200);
    expect(adminAttendees.body.data).toHaveLength(2);

    // Admin can edit ambassador's event
    const adminEdit = await request(app)
      .patch(`/api/v1/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({ status: 'cancelled' });
    expect(adminEdit.status).toBe(200);
    expect(adminEdit.body.data.status).toBe('cancelled');
  });

  it('Broadcasts announcements over Socket.IO and exposes filtered audit logs', async () => {
    httpServer = http.createServer(app);
    initSocket(httpServer, app);
    await new Promise<void>((resolve) => httpServer!.listen(0, resolve));
    const port = (httpServer.address() as { port: number }).port;

    // studentUser is in Hostel Q
    const qSock = clientIo(`http://localhost:${port}`, {
      transports: ['websocket'],
      extraHeaders: { Cookie: `${COOKIE_ACCESS_NAME}=${studentToken}` },
    });
    activeSockets.push(qSock);
    await new Promise<void>((resolve, reject) => {
      qSock.on('connect', () => resolve());
      qSock.on('connect_error', reject);
    });

    const receivedPromise = new Promise<{ title: string; target: string }>((resolve) => {
      qSock.once('announcement:new', resolve);
    });

    const annRes = await request(app)
      .post('/api/v1/admin/announcements')
      .set('Authorization', `Bearer ${adminToken}`)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        title: 'Hostel Q Lawn Meetup',
        body: 'Join us at 6 PM near the benches for introductions.',
        target: 'Hostel Q',
      });
    expect(annRes.status).toBe(201);

    const pushed = await receivedPromise;
    expect(pushed.title).toBe('Hostel Q Lawn Meetup');
    expect(pushed.target).toBe('Hostel Q');

    // Student in Hostel Q sees it; student in Hostel J does not
    const qFeed = await request(app)
      .get('/api/v1/announcements')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(qFeed.status).toBe(200);
    expect(qFeed.body.data).toHaveLength(1);

    const jFeed = await request(app)
      .get('/api/v1/announcements')
      .set('Authorization', `Bearer ${otherStudentToken}`);
    expect(jFeed.status).toBe(200);
    expect(jFeed.body.data).toHaveLength(0);

    // Audit viewer returns sanitized entries
    const auditRes = await request(app)
      .get('/api/v1/admin/audit?action=ADMIN_ANNOUNCEMENT')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(auditRes.status).toBe(200);
    expect(auditRes.body.data.length).toBeGreaterThanOrEqual(1);
  });

  it('Enforces community creation permission and lets admins grant role & remove communities', async () => {
    // 1. Plain student cannot create a community (403)
    const deniedRes = await request(app)
      .post('/api/v1/communities')
      .set('Authorization', `Bearer ${studentToken}`)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        name: 'TIET Robotics Circle',
        domain: 'Tech & Code',
        regularSpot: 'CSED Makerspace',
        description: 'Weekly robotics builds, ROS2 practice, and rover prep.',
      });
    expect(deniedRes.status).toBe(403);

    // 2. Non-admin cannot grant community role (403)
    const nonAdminGrant = await request(app)
      .patch(`/api/v1/admin/users/${studentUser._id}/community-role`)
      .set('Authorization', `Bearer ${otherStudentToken}`)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({ canCreateCommunity: true });
    expect(nonAdminGrant.status).toBe(403);

    // 3. Admin grants community creation permission to studentUser
    const grantRes = await request(app)
      .patch(`/api/v1/admin/users/${studentUser._id}/community-role`)
      .set('Authorization', `Bearer ${adminToken}`)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({ canCreateCommunity: true });
    expect(grantRes.status).toBe(200);
    expect(grantRes.body.data.canCreateCommunity).toBe(true);

    // 4. Now authorized student creates a community
    const createRes = await request(app)
      .post('/api/v1/communities')
      .set('Authorization', `Bearer ${studentToken}`)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        name: 'TIET Robotics Circle',
        domain: 'Tech & Code',
        regularSpot: 'CSED Makerspace',
        description: 'Weekly robotics builds, ROS2 practice, and rover prep.',
      });
    expect(createRes.status).toBe(201);
    const communityId = createRes.body.data.id;
    expect(createRes.body.data.membersCount).toBe(1);
    expect(createRes.body.data.isMember).toBe(true);

    // 5. Another student can join and leave the community
    const joinRes = await request(app)
      .post(`/api/v1/communities/${communityId}/join`)
      .set('Authorization', `Bearer ${otherStudentToken}`)
      .set('X-Requested-With', 'XMLHttpRequest');
    expect(joinRes.status).toBe(200);
    expect(joinRes.body.data.membersCount).toBe(2);
    expect(joinRes.body.data.isMember).toBe(true);

    const leaveRes = await request(app)
      .delete(`/api/v1/communities/${communityId}/join`)
      .set('Authorization', `Bearer ${otherStudentToken}`)
      .set('X-Requested-With', 'XMLHttpRequest');
    expect(leaveRes.status).toBe(200);
    expect(leaveRes.body.data.membersCount).toBe(1);

    // 6. Non-admin student cannot delete a community (even the one they created)
    const studentDelete = await request(app)
      .delete(`/api/v1/communities/${communityId}`)
      .set('Authorization', `Bearer ${studentToken}`)
      .set('X-Requested-With', 'XMLHttpRequest');
    expect(studentDelete.status).toBe(403);

    // 7. Admin removes the community
    const adminDelete = await request(app)
      .delete(`/api/v1/communities/${communityId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .set('X-Requested-With', 'XMLHttpRequest');
    expect(adminDelete.status).toBe(200);

    // 8. Admin revokes the creator role -> student is immediately blocked again
    const revokeRes = await request(app)
      .patch(`/api/v1/admin/users/${studentUser._id}/community-role`)
      .set('Authorization', `Bearer ${adminToken}`)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({ canCreateCommunity: false });
    expect(revokeRes.status).toBe(200);
    expect(revokeRes.body.data.canCreateCommunity).toBe(false);

    const deniedAfterRevoke = await request(app)
      .post('/api/v1/communities')
      .set('Authorization', `Bearer ${studentToken}`)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        name: 'Another Circle',
        domain: 'Wellness',
        regularSpot: 'OAT Lawn',
        description: 'Quiet evening sunset walks around campus.',
      });
    expect(deniedAfterRevoke.status).toBe(403);
  });
});
