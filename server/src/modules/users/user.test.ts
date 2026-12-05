import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../../app.js';
import { User } from './user.model.js';
import { RefreshTokenSession } from '../auth/refreshToken.model.js';
import { Community } from '../communities/community.model.js';
import { Connection, pairKeyOf } from '../social/connection.model.js';
import { signAccessToken } from '../../utils/tokens.js';

describe('User Module Integration Tests', () => {
  const app = createApp();
  let studentUser: any;
  let studentToken: string;

  beforeEach(async () => {
    await User.deleteMany({});
    await RefreshTokenSession.deleteMany({});
    await Community.deleteMany({});
    await Connection.deleteMany({});

    studentUser = await User.create({
      name: 'Rohan Sharma',
      email: 'rohan_be24@thapar.edu',
      role: 'student',
      interests: ['Coding', 'Badminton'],
      preferredActivities: ['Coffee conversations'],
      onboardingCompleted: false,
    });

    studentToken = signAccessToken({
      userId: studentUser._id.toString(),
      role: studentUser.role,
    });
  });

  it('GET /api/v1/users/me returns authenticated user profile', async () => {
    const res = await request(app)
      .get('/api/v1/users/me')
      .set('Authorization', `Bearer ${studentToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.email).toBe('rohan_be24@thapar.edu');
    expect(res.body.data.name).toBe('Rohan Sharma');
  });

  it('PATCH /api/v1/users/me updates profile information', async () => {
    const res = await request(app)
      .patch('/api/v1/users/me')
      .set('Authorization', `Bearer ${studentToken}`)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        bio: '3rd year computer engineering student passionate about open source.',
        interests: ['Tech', 'Open Source', 'Chess'],
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.bio).toContain('passionate about open source');
    expect(res.body.data.interests).toContain('Chess');
  });

  it('POST /api/v1/users/me/onboarding completes onboarding and accepts guidelines', async () => {
    const res = await request(app)
      .post('/api/v1/users/me/onboarding')
      .set('Authorization', `Bearer ${studentToken}`)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        name: 'Rohan S.',
        bio: 'Excited to meet fellow students!',
        interests: ['Photography', 'Music', 'Cycling'],
        preferredActivities: ['Coffee conversations', 'Walking groups'],
        acceptGuidelines: true,
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.onboardingCompleted).toBe(true);
    expect(res.body.data.acceptedGuidelinesAt).toBeDefined();

    const dbUser = await User.findById(studentUser._id);
    expect(dbUser?.onboardingCompleted).toBe(true);
    expect(dbUser?.acceptedGuidelinesAt).toBeDefined();
  });

  it('POST /api/v1/users/me/avatar rejects non-image magic bytes and accepts valid PNG', async () => {
    // 1. Send fake text file disguised as PNG
    const fakeBuffer = Buffer.from('This is plaintext disguised as png');
    const failRes = await request(app)
      .post('/api/v1/users/me/avatar')
      .set('Authorization', `Bearer ${studentToken}`)
      .set('X-Requested-With', 'XMLHttpRequest')
      .attach('avatar', fakeBuffer, { filename: 'fake.png', contentType: 'image/png' });

    expect(failRes.status).toBe(400);
    expect(failRes.body.error.code).toBe('INVALID_IMAGE_FORMAT');

    // 2. Send genuine PNG buffer (starts with 89 50 4E 47 0D 0A 1A 0A)
    const validPngBuffer = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
    ]);
    const successRes = await request(app)
      .post('/api/v1/users/me/avatar')
      .set('Authorization', `Bearer ${studentToken}`)
      .set('X-Requested-With', 'XMLHttpRequest')
      .attach('avatar', validPngBuffer, { filename: 'real.png', contentType: 'image/png' });

    expect(successRes.status).toBe(200);
    expect(successRes.body.success).toBe(true);
    expect(successRes.body.data.profileImage.url).toBeDefined();
  });

  it('PATCH /api/v1/users/privacy updates privacy preferences', async () => {
    const res = await request(app)
      .patch('/api/v1/users/privacy')
      .set('Authorization', `Bearer ${studentToken}`)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        showInParticipantLists: false,
        allowConnectionRequests: 'people_from_my_events',
        showInterests: false,
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.privacySettings.showInParticipantLists).toBe(false);
    expect(res.body.data.privacySettings.allowConnectionRequests).toBe('people_from_my_events');
  });

  it('DELETE /api/v1/users/me anonymizes data and marks deletedAt', async () => {
    const res = await request(app)
      .delete('/api/v1/users/me')
      .set('Authorization', `Bearer ${studentToken}`)
      .set('X-Requested-With', 'XMLHttpRequest');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const dbUser = await User.findById(studentUser._id);
    expect(dbUser?.name).toBe('Former Student');
    expect(dbUser?.email).toContain('@deleted.notalone.local');
    expect(dbUser?.deletedAt).toBeDefined();
    expect(dbUser?.bio).toBe('');
    expect(dbUser?.interests.length).toBe(0);
  });

  it('Enforces CSRF protection by rejecting state-changing requests without X-Requested-With', async () => {
    const res = await request(app)
      .patch('/api/v1/users/me')
      .set('Authorization', `Bearer ${studentToken}`)
      // No X-Requested-With header
      .send({ bio: 'Testing CSRF vulnerability' });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('CSRF_VALIDATION_FAILED');
  });

  it('PATCH /api/v1/users/me/notifications updates notification preferences & GET /users/:id returns connection status', async () => {
    const notifRes = await request(app)
      .patch('/api/v1/users/me/notifications')
      .set('Authorization', `Bearer ${studentToken}`)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({ chatMessages: false, eventUpdates: true });

    expect(notifRes.status).toBe(200);
    expect(notifRes.body.data.notificationPrefs.chatMessages).toBe(false);
    expect(notifRes.body.data.notificationPrefs.eventUpdates).toBe(true);

    const peer = await User.create({
      name: 'Meera Patel',
      email: 'meera_be24@thapar.edu',
      department: 'ECE',
      year: '3rd Year',
      interests: ['Guitar'],
      location: { zone: 'Hostel Q' },
      privacySettings: {
        showInParticipantLists: true,
        allowConnectionRequests: 'everyone',
        showInterests: false,
        showLocation: true,
      },
    });

    await Connection.create({
      requester: studentUser._id,
      recipient: peer._id,
      pairKey: pairKeyOf(studentUser._id, peer._id),
      status: 'pending',
    });

    const profileRes = await request(app)
      .get(`/api/v1/users/${peer._id.toString()}`)
      .set('Authorization', `Bearer ${studentToken}`);

    expect(profileRes.status).toBe(200);
    expect(profileRes.body.data.name).toBe('Meera Patel');
    expect(profileRes.body.data.zone).toBe('Hostel Q');
    expect(profileRes.body.data.interests).toEqual([]);
    expect(profileRes.body.data.connectionStatus).toBe('pending_sent');

    // Community detail omits member identities to unauthenticated callers & shows to logged-in users
    const community = await Community.create({
      name: 'Patiala Sketching Circle',
      domain: 'Music & Arts',
      badgeVariant: 'terracotta',
      regularSpot: 'OAT Steps',
      description: 'Weekly sunset sketching and watercolor sessions at OAT.',
      members: [studentUser._id, peer._id],
    });

    const anonDetail = await request(app).get(`/api/v1/communities/${community._id.toString()}`);
    expect(anonDetail.status).toBe(200);
    expect(anonDetail.body.data.members).toEqual([]);

    const authDetail = await request(app)
      .get(`/api/v1/communities/${community._id.toString()}`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(authDetail.status).toBe(200);
    expect(authDetail.body.data.members).toHaveLength(2);
  });
});
