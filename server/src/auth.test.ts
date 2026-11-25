import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';

describe('Authentication & Workspace API Integration Tests', () => {
  const app = createApp();

  beforeAll(async () => {
    await connectDB();
  });

  afterAll(async () => {
    await disconnectDB();
  });

  let recruiterAccessToken = '';
  let recruiterRefreshToken = '';
  let applicantAccessToken = '';
  let workspaceId = '';

  it('1. Registers a recruiter and automatically creates a company workspace', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Sarah Connor',
        email: 'sarah.recruiter@cyberdyne.io',
        password: 'Password123!',
        role: 'recruiter',
        companyName: 'Cyberdyne Systems',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.role).toBe('recruiter');
    expect(res.body.data.user.passwordHash).toBeUndefined(); // Never exposed!
    expect(res.body.data.workspace).toBeDefined();
    expect(res.body.data.workspace.companyName).toBe('Cyberdyne Systems');
    expect(res.body.data.workspace.slug).toMatch(/^cyberdyne-systems/);

    // Save tokens and workspace
    recruiterAccessToken = res.body.data.accessToken;
    workspaceId = res.body.data.workspace.id;

    // Check HTTP-only cookies
    const cookies = res.headers['set-cookie'];
    expect(cookies).toBeDefined();
    const refreshCookie = cookies?.find((c: string) => c.includes('refreshToken='));
    expect(refreshCookie).toBeDefined();
    expect(refreshCookie).toContain('HttpOnly');
  });

  it('2. Registers an applicant without workspace creation', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Alex Mercer',
        email: 'alex.applicant@domain.com',
        password: 'Password123!',
        role: 'applicant',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.role).toBe('applicant');
    expect(res.body.data.workspace).toBeNull();
    applicantAccessToken = res.body.data.accessToken;
  });

  it('3. Rejects duplicate email registration with 409 Conflict', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Sarah Duplicate',
        email: 'sarah.recruiter@cyberdyne.io',
        password: 'Password123!',
        role: 'recruiter',
      });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('4. Logs in with valid credentials and sets secure cookies', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'sarah.recruiter@cyberdyne.io',
        password: 'Password123!',
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toBeDefined();
    expect(res.body.data.user.email).toBe('sarah.recruiter@cyberdyne.io');
    expect(res.body.data.user.passwordHash).toBeUndefined();

    recruiterAccessToken = res.body.data.accessToken;

    const cookies = res.headers['set-cookie'] as unknown as string[];
    const match = cookies?.find((c) => c.includes('refreshToken='))?.match(/refreshToken=([^;]+)/);
    if (match) {
      recruiterRefreshToken = match[1];
    }
  });

  it('5. Rejects login with invalid password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'sarah.recruiter@cyberdyne.io',
        password: 'WrongPassword!',
      });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('6. Fetches authenticated recruiter session and workspace memberships', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${recruiterAccessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe('sarah.recruiter@cyberdyne.io');
    expect(res.body.data.workspace.id || res.body.data.workspace._id).toBe(workspaceId);
    expect(res.body.data.memberships.length).toBeGreaterThanOrEqual(1);
    expect(res.body.data.memberships[0].role).toBe('owner');
  });

  it('7. Enforces workspace isolation: Applicant cannot access recruiter workspace routes', async () => {
    const res = await request(app)
      .get('/api/workspaces')
      .set('Authorization', `Bearer ${applicantAccessToken}`);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('8. Workspace owner can update company details and AI screening weights', async () => {
    const res = await request(app)
      .patch(`/api/workspaces/${workspaceId}`)
      .set('Authorization', `Bearer ${recruiterAccessToken}`)
      .send({
        location: 'San Francisco, CA',
        defaultScreeningWeights: {
          skills: 40,
          experience: 30,
          projects: 15,
          education: 10,
          preferredSkills: 5,
        },
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.workspace.location).toBe('San Francisco, CA');
    expect(res.body.data.workspace.defaultScreeningWeights.skills).toBe(40);
  });

  it('9. Workspace owner can invite a team member', async () => {
    const res = await request(app)
      .post(`/api/workspaces/${workspaceId}/invites`)
      .set('Authorization', `Bearer ${recruiterAccessToken}`)
      .send({
        email: 'john.engineer@cyberdyne.io',
        role: 'recruiter',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.membershipId).toBeDefined();
  });

  it('10. Rotates refresh token successfully', async () => {
    const res = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', [`refreshToken=${recruiterRefreshToken}`]);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toBeDefined();

    // Verify a new rotated refresh token cookie was issued
    const cookies = res.headers['set-cookie'] as unknown as string[];
    const newRefresh = cookies?.find((c) => c.includes('refreshToken='));
    expect(newRefresh).toBeDefined();
  });

  it('11. Password reset request generates a secure token and updates password', async () => {
    // Request reset
    const forgotRes = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'alex.applicant@domain.com' });

    expect(forgotRes.status).toBe(200);
    const resetToken = forgotRes.body.devResetToken;
    expect(resetToken).toBeDefined();

    // Execute reset
    const resetRes = await request(app)
      .post('/api/auth/reset-password')
      .send({
        token: resetToken,
        newPassword: 'BrandNewSecurePassword123!',
      });

    expect(resetRes.status).toBe(200);
    expect(resetRes.body.success).toBe(true);

    // Verify login with new password
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'alex.applicant@domain.com',
        password: 'BrandNewSecurePassword123!',
      });

    expect(loginRes.status).toBe(200);
    expect(loginRes.body.success).toBe(true);
  });

  it('12. Logs out and revokes active session', async () => {
    const res = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', [`refreshToken=${recruiterRefreshToken}`]);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    // Verify cookies are cleared
    const cookies = res.headers['set-cookie'] as unknown as string[];
    expect(cookies?.some((c) => c.includes('accessToken=;'))).toBe(true);
  });
});
