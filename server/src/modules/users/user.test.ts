import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../../app.js';
import { User } from './user.model.js';
import { RefreshTokenSession } from '../auth/refreshToken.model.js';
import { signAccessToken } from '../../utils/tokens.js';

describe('User Module Integration Tests', () => {
  const app = createApp();
  let studentUser: any;
  let studentToken: string;

  beforeEach(async () => {
    await User.deleteMany({});
    await RefreshTokenSession.deleteMany({});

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
});
