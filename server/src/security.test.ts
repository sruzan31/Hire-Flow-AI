import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { createApp } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { User } from './models/User.model.js';

describe('Phase 10: Comprehensive Security & Vulnerability Audit Tests', () => {
  const app = createApp();

  beforeAll(async () => {
    await connectDB();
  });

  afterAll(async () => {
    await disconnectDB();
  });

  // State
  let workspace1Id = '';
  let recruiter1Token = '';
  let recruiter1UserId = '';

  let workspace2Id = '';
  let recruiter2Token = '';
  let recruiter2UserId = '';

  let applicant1Token = '';
  let applicant1UserId = '';

  let applicant2Token = '';
  let applicant2UserId = '';

  let ws1JobId = '';
  let ws1AppId = '';
  let ws1InterviewId = '';

  it('1. Setup Workspaces, Recruiters, Applicants, and Core Data', async () => {
    // 1a. Recruiter 1 & Workspace 1
    const r1 = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Alpha Recruiter',
        email: 'alpha.sec@alpha-systems.io',
        password: 'Password123!',
        role: 'recruiter',
        companyName: 'Alpha Systems',
      });
    expect(r1.status).toBe(201);
    recruiter1Token = r1.body.data.accessToken;
    recruiter1UserId = r1.body.data.user.id;
    workspace1Id = r1.body.data.workspace.id || r1.body.data.workspace._id;

    // 1b. Recruiter 2 & Workspace 2 (Attacker / Competitor)
    const r2 = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Beta Recruiter',
        email: 'beta.sec@beta-corp.io',
        password: 'Password123!',
        role: 'recruiter',
        companyName: 'Beta Corp',
      });
    expect(r2.status).toBe(201);
    recruiter2Token = r2.body.data.accessToken;
    recruiter2UserId = r2.body.data.user.id;
    workspace2Id = r2.body.data.workspace.id || r2.body.data.workspace._id;

    // 1c. Applicant 1 (Legitimate Candidate)
    const a1 = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Candidate One',
        email: 'candidate.one@sec.test',
        password: 'Password123!',
        role: 'applicant',
      });
    expect(a1.status).toBe(201);
    applicant1Token = a1.body.data.accessToken;
    applicant1UserId = a1.body.data.user.id;

    // 1d. Applicant 2 (Unauthorized / Impersonator Candidate)
    const a2 = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Candidate Two',
        email: 'candidate.two@sec.test',
        password: 'Password123!',
        role: 'applicant',
      });
    expect(a2.status).toBe(201);
    applicant2Token = a2.body.data.accessToken;
    applicant2UserId = a2.body.data.user.id;

    // 1e. Create & Publish Job in Workspace 1
    const jobRes = await request(app)
      .post('/api/jobs')
      .set('Authorization', `Bearer ${recruiter1Token}`)
      .set('x-workspace-id', workspace1Id)
      .send({
        title: 'Core Cryptography Engineer',
        department: 'Security',
        description: 'Implement zero-knowledge audit trails.',
        requiredSkills: ['Rust', 'Cryptography'],
        location: 'Remote',
      });
    expect(jobRes.status).toBe(201);
    ws1JobId = jobRes.body.data.job._id;

    await request(app)
      .patch(`/api/jobs/${ws1JobId}/status`)
      .set('Authorization', `Bearer ${recruiter1Token}`)
      .set('x-workspace-id', workspace1Id)
      .send({ status: 'published' });

    // 1f. Applicant 1 applies to Workspace 1 Job
    const appRes = await request(app)
      .post('/api/applications/submit')
      .set('Authorization', `Bearer ${applicant1Token}`)
      .send({
        jobId: ws1JobId,
        candidateName: 'Candidate One',
        candidateEmail: 'candidate.one@sec.test',
        resumeUrl: '/uploads/resumes/c1.pdf',
        resumeFilename: 'c1.pdf',
        skills: ['Rust', 'Cryptography'],
        experienceYears: 5,
      });
    expect(appRes.status).toBe(201);
    ws1AppId = appRes.body.data.applicationId;

    // 1g. Schedule an Interview in Workspace 1
    const schedRes = await request(app)
      .post('/api/interviews/schedule')
      .set('Authorization', `Bearer ${recruiter1Token}`)
      .set('x-workspace-id', workspace1Id)
      .send({
        applicationId: ws1AppId,
        jobId: ws1JobId,
        candidateId: applicant1UserId,
        title: 'Confidential Protocol Review',
        roundType: 'technical',
        scheduledAt: new Date(Date.now() + 86400000).toISOString(),
        durationMinutes: 45,
        interviewers: [
          {
            userId: recruiter1UserId,
            name: 'Alpha Recruiter',
            email: 'alpha.sec@alpha-systems.io',
          },
        ],
      });
    expect(schedRes.status).toBe(201);
    ws1InterviewId = schedRes.body.data._id;
  });

  // -------------------------------------------------------------
  // 1. BROKEN ACCESS CONTROL & PRIVILEGE ESCALATION
  // -------------------------------------------------------------
  describe('Broken Access Control & Role Boundaries', () => {
    it('Unauthenticated requests are rejected with 401', async () => {
      const endpoints = [
        { method: 'get', url: '/api/jobs' },
        { method: 'get', url: '/api/candidates' },
        { method: 'get', url: `/api/pipeline/${ws1JobId}` },
        { method: 'get', url: '/api/analytics/overview' },
        { method: 'post', url: '/api/assistant/query' },
        { method: 'get', url: '/api/candidate/profile' },
      ];

      for (const ep of endpoints) {
        const res = await (request(app) as any)[ep.method](ep.url);
        expect(res.status).toBe(401);
        expect(res.body.success).toBe(false);
      }
    });

    it('Applicants cannot access recruiter endpoints (403 Forbidden)', async () => {
      const recruiterEndpoints = [
        { method: 'get', url: '/api/jobs', body: undefined },
        { method: 'get', url: '/api/candidates', body: undefined },
        { method: 'get', url: `/api/pipeline/${ws1JobId}`, body: undefined },
        { method: 'get', url: '/api/interviews', body: undefined },
        { method: 'get', url: '/api/analytics/overview', body: undefined },
        { method: 'post', url: '/api/assistant/query', body: { query: 'Show candidates' } },
        {
          method: 'post',
          url: '/api/jobs',
          body: { title: 'Hacked Job', department: 'Sec', location: 'Remote' },
        },
      ];

      for (const ep of recruiterEndpoints) {
        const reqBuilder = (request(app) as any)[ep.method](ep.url)
          .set('Authorization', `Bearer ${applicant1Token}`)
          .set('x-workspace-id', workspace1Id);

        if (ep.body) reqBuilder.send(ep.body);

        const res = await reqBuilder;
        expect(res.status).toBe(403);
        expect(res.body.success).toBe(false);
      }
    });

    it('Recruiter cannot hijack or view applicant personal profile endpoints', async () => {
      const res = await request(app)
        .get('/api/candidate/applications')
        .set('Authorization', `Bearer ${recruiter1Token}`);

      // Expect 403 Forbidden because recruiter is not an applicant
      expect(res.status).toBe(403);
    });
  });

  // -------------------------------------------------------------
  // 2. IDOR (INSECURE DIRECT OBJECT REFERENCES)
  // -------------------------------------------------------------
  describe('IDOR (Insecure Direct Object References) Prevention', () => {
    it('Applicant 2 cannot view or access Applicant 1 application details', async () => {
      const res = await request(app)
        .get(`/api/applications/${ws1AppId}`)
        .set('Authorization', `Bearer ${applicant2Token}`);

      // Expect 404 Not Found (or 403) so existence is not even leaked
      expect([403, 404]).toContain(res.status);
    });

    it('Applicant 2 cannot withdraw Applicant 1 application', async () => {
      const res = await request(app)
        .patch(`/api/applications/${ws1AppId}/withdraw`)
        .set('Authorization', `Bearer ${applicant2Token}`);

      expect([403, 404]).toContain(res.status);
    });

    it('Applicant 2 cannot respond to or tamper with Applicant 1 interview invitation', async () => {
      const res = await request(app)
        .patch(`/api/interviews/${ws1InterviewId}/respond`)
        .set('Authorization', `Bearer ${applicant2Token}`)
        .send({ response: 'declined', note: 'Malicious unauthorized decline' });

      expect([403, 404]).toContain(res.status);
    });
  });

  // -------------------------------------------------------------
  // 3. CROSS-WORKSPACE DATA ISOLATION
  // -------------------------------------------------------------
  describe('Cross-Workspace Data Isolation & Multi-Tenancy', () => {
    it('Recruiter 2 cannot read Workspace 1 job list or details', async () => {
      // Trying to list jobs of Workspace 1 with Recruiter 2 token
      const listRes = await request(app)
        .get('/api/jobs')
        .set('Authorization', `Bearer ${recruiter2Token}`)
        .set('x-workspace-id', workspace1Id);

      // Membership verification fails
      expect(listRes.status).toBe(403);

      // Trying to get Workspace 1 job details under Recruiter 2 workspace
      const detailRes = await request(app)
        .get(`/api/jobs/${ws1JobId}`)
        .set('Authorization', `Bearer ${recruiter2Token}`)
        .set('x-workspace-id', workspace2Id);

      expect(detailRes.status).toBe(404);
    });

    it('Recruiter 2 cannot view or manipulate Workspace 1 candidate pipeline', async () => {
      const pipeRes = await request(app)
        .get(`/api/pipeline/${ws1JobId}`)
        .set('Authorization', `Bearer ${recruiter2Token}`)
        .set('x-workspace-id', workspace2Id);

      // Workspace check returns 403 or job not found in workspace returns 404
      expect([403, 404]).toContain(pipeRes.status);

      // Trying to move Workspace 1 candidate stage
      const moveRes = await request(app)
        .patch('/api/pipeline/move-stage')
        .set('Authorization', `Bearer ${recruiter2Token}`)
        .set('x-workspace-id', workspace2Id)
        .send({ applicationId: ws1AppId, toStage: 'rejected' });

      expect([403, 404]).toContain(moveRes.status);
    });

    it('Recruiter 2 cannot view or cancel Workspace 1 interview', async () => {
      const interviewRes = await request(app)
        .get(`/api/interviews/${ws1InterviewId}`)
        .set('Authorization', `Bearer ${recruiter2Token}`)
        .set('x-workspace-id', workspace2Id);

      expect(interviewRes.status).toBe(403);

      const cancelRes = await request(app)
        .patch(`/api/interviews/${ws1InterviewId}/cancel`)
        .set('Authorization', `Bearer ${recruiter2Token}`)
        .set('x-workspace-id', workspace2Id)
        .send({ reason: 'Malicious cancellation attempt' });

      expect(cancelRes.status).toBe(403);
    });

    it('Recruiter 2 AI Copilot cannot leak or query Workspace 1 candidates', async () => {
      const res = await request(app)
        .post('/api/assistant/query')
        .set('Authorization', `Bearer ${recruiter2Token}`)
        .set('x-workspace-id', workspace2Id)
        .send({ query: 'Show candidates for the Core Cryptography Engineer position' });

      expect(res.status).toBe(200);
      expect(res.body.data.message).not.toContain('Candidate One');
      expect(res.body.data.message).not.toContain('candidate.one@sec.test');
    });
  });

  // -------------------------------------------------------------
  // 4. NOSQL INJECTION & PAYLOAD SANITIZATION
  // -------------------------------------------------------------
  describe('NoSQL Injection & Input Validation', () => {
    it('Login endpoint rejects object-based injection attacks (e.g. $gt, $ne)', async () => {
      const maliciousPayloads = [
        { email: { $gt: '' }, password: { $gt: '' } },
        { email: { $ne: null }, password: 'Password123!' },
        { email: 'alpha.sec@alpha-systems.io', password: { $ne: '' } },
      ];

      for (const payload of maliciousPayloads) {
        const res = await request(app)
          .post('/api/auth/login')
          .send(payload);

        // Zod validation should reject non-string types with 400
        expect(res.status).toBe(400);
        expect(res.body.success).toBe(false);
      }
    });

    it('Registration endpoint prevents unauthorized privilege escalation to admin role', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Hacker User',
          email: 'hacker.role@test.io',
          password: 'Password123!',
          role: 'admin', // Attempting to self-register as system admin
          companyName: 'Hacker Org',
        });

      // Role must be validated; admin self-registration is either forbidden (400) or downgraded to recruiter
      if (res.status === 201) {
        expect(res.body.data.user.role).not.toBe('admin');
      } else {
        expect(res.status).toBe(400);
      }
    });
  });

  // -------------------------------------------------------------
  // 5. MALICIOUS FILE UPLOAD ATTACKS
  // -------------------------------------------------------------
  describe('File Upload Security & Magic Byte Validation', () => {
    const tempDir = path.resolve(__dirname, '../../uploads/temp_security_test');

    beforeAll(() => {
      if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir, { recursive: true });
    });

    afterAll(() => {
      if (fs.existsSync(tempDir)) fs.rmSync(tempDir, { recursive: true, force: true });
    });

    it('Rejects disguised executable files with fake .pdf extensions', async () => {
      const fakePdfPath = path.join(tempDir, 'malicious_script.pdf');
      // Create a shell script disguised as PDF
      fs.writeFileSync(fakePdfPath, '#!/bin/bash\necho "Malicious Payload Executed"');

      const res = await request(app)
        .post('/api/resumes/upload-and-parse')
        .set('Authorization', `Bearer ${applicant1Token}`)
        .attach('resume', fakePdfPath);

      // Must be rejected because magic bytes do not match %PDF
      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/signature|magic|invalid|type|format/i);
    });

    it('Rejects unauthorized executable file extensions (.exe, .sh, .js)', async () => {
      const exePath = path.join(tempDir, 'exploit.exe');
      fs.writeFileSync(exePath, 'MZ\x90\x00\x03\x00\x00\x00');

      const res = await request(app)
        .post('/api/resumes/upload-and-parse')
        .set('Authorization', `Bearer ${applicant1Token}`)
        .attach('resume', exePath);

      // Multer filter should reject extension immediately
      expect(res.status).toBe(400);
    });
  });

  // -------------------------------------------------------------
  // 6. PASSWORD RESET & SECRET HANDLING
  // -------------------------------------------------------------
  describe('Password Reset Token Security & Secret Exposure', () => {
    let resetToken = '';

    it('Generates a secure password reset token without exposing raw hash in database', async () => {
      const forgotRes = await request(app)
        .post('/api/auth/forgot-password')
        .send({ email: 'candidate.one@sec.test' });

      expect(forgotRes.status).toBe(200);

      // Retrieve user record directly from database with explicit selection
      const user = await User.findOne({ email: 'candidate.one@sec.test' }).select('+passwordResetToken');
      expect(user).toBeDefined();
      expect(user?.passwordResetToken).toBeDefined();

      // In dev/test mode, resetToken is returned in response
      resetToken = forgotRes.body.devResetToken || '';
    });

    it('Password reset token cannot be reused after successful password reset (Replay Prevention)', async () => {
      if (!resetToken) return;

      // 1st reset attempt: succeeds
      const reset1 = await request(app)
        .post('/api/auth/reset-password')
        .send({ token: resetToken, newPassword: 'NewSecurePassword123!' });

      expect(reset1.status).toBe(200);

      // 2nd reset attempt with the SAME token: must fail with 400
      const reset2 = await request(app)
        .post('/api/auth/reset-password')
        .send({ token: resetToken, newPassword: 'AnotherPassword123!' });

      expect(reset2.status).toBe(400);
      expect(reset2.body.message).toMatch(/invalid|expired/i);
    });

    it('User model never leaks password hashes or refresh tokens in API responses', async () => {
      const profileRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${applicant1Token}`);

      expect(profileRes.status).toBe(200);
      expect(profileRes.body.data.password).toBeUndefined();
      expect(profileRes.body.data.passwordHash).toBeUndefined();
      expect(profileRes.body.data.resetPasswordToken).toBeUndefined();
    });
  });

  // -------------------------------------------------------------
  // 7. PRIVACY & APPLICANT DATA SHIELD
  // -------------------------------------------------------------
  describe('Applicant Privacy & Shielding of Internal Notes', () => {
    it('Applicants can never view internal recruiter notes or private screening scorecards', async () => {
      // 1. Recruiter adds an internal confidential note to Candidate One's application
      await request(app)
        .post(`/api/candidates/${ws1AppId}/notes`)
        .set('Authorization', `Bearer ${recruiter1Token}`)
        .set('x-workspace-id', workspace1Id)
        .send({ note: 'CONFIDENTIAL: Candidate asks for top of compensation band.' });

      // 2. Candidate One retrieves their own application
      const candidateViewRes = await request(app)
        .get(`/api/applications/my/${ws1AppId}`)
        .set('Authorization', `Bearer ${applicant1Token}`);

      expect(candidateViewRes.status).toBe(200);
      const appData = candidateViewRes.body.data.application;

      // Ensure internalNotes field is completely stripped or empty for applicant
      expect(appData.internalNotes).toBeUndefined();
      expect(JSON.stringify(candidateViewRes.body)).not.toContain('CONFIDENTIAL: Candidate asks');
    });
  });
});
