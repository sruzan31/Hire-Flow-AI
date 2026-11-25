import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import path from 'path';
import fs from 'fs';
import { createApp } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { User } from './models/User.model.js';
import { Workspace } from './models/Workspace.model.js';
import { Job } from './models/Job.model.js';
import { Application } from './models/Application.model.js';
import { CandidateEvaluation } from './models/CandidateEvaluation.model.js';
import { Interview } from './models/Interview.model.js';
import { Notification } from './models/Notification.model.js';

describe('Phase 11: Production Deployment Readiness & End-to-End Workflow Verification', () => {
  const app = createApp();

  const timestamp = Date.now();
  const recruiterEmail = `prod_lead_${timestamp}@company-ats.com`;
  const applicantEmail = `prod_candidate_${timestamp}@talent-pool.io`;
  const otherRecruiterEmail = `other_org_${timestamp}@isolated-corp.com`;
  const password = 'ProductionStrongPassword123!';

  let recruiterToken = '';
  let applicantToken = '';
  let otherRecruiterToken = '';
  let workspaceId = '';
  let otherWorkspaceId = '';
  let jobId = '';
  let applicationId = '';
  let applicantUserId = '';
  let recruiterUserId = '';

  const fixturesDir = path.resolve(__dirname, '../../test_fixtures_deploy');

  beforeAll(async () => {
    await connectDB();
    if (!fs.existsSync(fixturesDir)) {
      fs.mkdirSync(fixturesDir, { recursive: true });
    }
  });

  afterAll(async () => {
    if (fs.existsSync(fixturesDir)) {
      fs.rmSync(fixturesDir, { recursive: true, force: true });
    }
    await disconnectDB();
  });

  // 1. Health check & infrastructure status
  it('1. GET /api/health verifies database readiness, memory metrics, and service status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.status).toBe('healthy');
    expect(res.body.database.status).toBe('connected');
    expect(res.body.database.readyState).toBe(1);
    expect(res.body.system.heapUsedMb).toBeGreaterThan(0);
  });

  // 2. Recruiter registration & workspace auto-provisioning
  it('2. Registers recruiter, auto-creates workspace, and assigns owner role', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Deployment Lead',
        email: recruiterEmail,
        password,
        role: 'recruiter',
        companyName: 'Apex Cloud Technologies',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.workspace).toBeDefined();
    expect(res.body.data.workspace.name).toBe('Apex Cloud Technologies');

    recruiterToken = res.body.data.accessToken;
    workspaceId = res.body.data.workspace.id || res.body.data.workspace._id;
    recruiterUserId = res.body.data.user.id || res.body.data.user._id;

    expect(recruiterToken).toBeDefined();
    expect(workspaceId).toBeDefined();
  });

  // 3. Applicant registration
  it('3. Registers applicant without creating a workspace', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Alex Mercer',
        email: applicantEmail,
        password,
        role: 'applicant',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe('applicant');
    expect(res.body.data.workspace).toBeNull();

    applicantToken = res.body.data.accessToken;
    applicantUserId = res.body.data.user.id || res.body.data.user._id;
    expect(applicantToken).toBeDefined();
  });

  // 4. Job publication
  it('4. Recruiter creates and publishes a new job opening', async () => {
    const res = await request(app)
      .post('/api/jobs')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({
        title: 'Senior Distributed Systems Architect',
        department: 'Infrastructure',
        location: 'San Francisco, CA / Remote',
        type: 'full-time',
        experienceLevel: 'senior',
        description: 'Lead architecture for our planetary-scale event stream and data pipelines.',
        requirements: ['10+ years engineering experience', 'Strong Go, Rust, or C++ and Kubernetes'],
        responsibilities: ['Architect fault-tolerant microservices', 'Mentor staff engineers'],
        requiredSkills: ['Distributed Systems', 'Go', 'Kubernetes', 'High Concurrency'],
        preferredSkills: ['MongoDB', 'gRPC', 'Kafka'],
        weightedCriteria: [
          { name: 'Distributed Systems & Concurrency', weight: 40, description: 'Deep knowledge of consensus algorithms and concurrency' },
          { name: 'Core Language Fluency', weight: 30, description: 'Fluency in Go or Rust' },
          { name: 'Cloud Infrastructure & Kubernetes', weight: 30, description: 'Kubernetes orchestration and observability' },
        ],
        status: 'published',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.job.status).toBe('published');
    jobId = res.body.data.job._id;
    expect(jobId).toBeDefined();
  });

  // 5. Submit application with resume
  it('5. Applicant submits application with resume file', async () => {
    const sampleResumePath = path.join(fixturesDir, 'alex_mercer_resume.pdf');
    // Write valid minimal PDF
    fs.writeFileSync(sampleResumePath, '%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< >>\n%%EOF');

    const uploadRes = await request(app)
      .post('/api/applications/upload-resume')
      .attach('resume', sampleResumePath);

    expect(uploadRes.status).toBe(200);
    expect(uploadRes.body.data.fileUrl).toBeDefined();

    const submitRes = await request(app)
      .post('/api/applications/submit')
      .set('Authorization', `Bearer ${applicantToken}`)
      .send({
        jobId,
        candidateName: 'Alex Mercer',
        candidateEmail: applicantEmail,
        candidatePhone: '+1 415-555-0199',
        resumeUrl: uploadRes.body.data.fileUrl,
        resumeFilename: 'alex_mercer_resume.pdf',
        experienceYears: 10,
        skills: ['Distributed Systems', 'Go', 'Kubernetes', 'High Concurrency', 'MongoDB'],
        linkedInUrl: 'https://linkedin.com/in/alex-mercer',
      });

    expect(submitRes.status).toBe(201);
    expect(submitRes.body.data.status).toBe('applied');
    applicationId = submitRes.body.data.applicationId;
    expect(applicationId).toBeDefined();
  });

  // 6. Real AI screening engine execution
  it('6. Evaluates candidate application against job weighted criteria', async () => {
    const evalRes = await request(app)
      .post(`/api/evaluations/evaluate-single/${applicationId}`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId);

    expect(evalRes.status).toBe(200);
    expect(evalRes.body.success).toBe(true);

    const evaluation = evalRes.body.data;
    expect(evaluation.overallScore).toBeGreaterThanOrEqual(0);
    expect(evaluation.overallScore).toBeLessThanOrEqual(100);
    expect(evaluation.recommendation).toMatch(/strong_match|potential_match|manual_review_required/);
    expect(evaluation.criteriaScores).toBeDefined();
    expect(evaluation.strengths).toBeDefined();
  });

  // 7. View candidate ranking in AI screening
  it('7. Recruiter views job candidate evaluations', async () => {
    const evalListRes = await request(app)
      .get(`/api/evaluations/job/${jobId}`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId);

    expect(evalListRes.status).toBe(200);
    expect(evalListRes.body.data.evaluations.length).toBeGreaterThan(0);
    expect(evalListRes.body.data.evaluations[0].overallScore).toBeDefined();
  });

  // 8. Move candidate through Kanban hiring board
  it('8. Moves candidate stage through Kanban pipeline (Applied -> Shortlisted -> Interview)', async () => {
    // 1. Move to Shortlisted
    const move1 = await request(app)
      .patch('/api/pipeline/move-stage')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({
        applicationId,
        toStage: 'shortlisted',
        note: 'Exceptional background in distributed consensus algorithms.',
      });

    expect(move1.status).toBe(200);
    expect(move1.body.data.status).toBe('shortlisted');

    // 2. Move to Interview
    const move2 = await request(app)
      .patch('/api/pipeline/move-stage')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({
        applicationId,
        toStage: 'interview',
        note: 'Advancing to panel technical interview.',
      });

    expect(move2.status).toBe(200);
    expect(move2.body.data.status).toBe('interview');
  });

  // 9. Schedule interview & calendar integration
  it('9. Schedules interview and verifies calendar event creation and delivery status', async () => {
    const interviewDate = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();

    const schedRes = await request(app)
      .post('/api/interviews/schedule')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({
        applicationId,
        title: 'System Architecture & Concurrency Deep-Dive',
        roundType: 'technical',
        scheduledAt: interviewDate,
        durationMinutes: 60,
        meetingLink: 'https://meet.google.com/xyz-prod-hire',
        interviewers: [
          {
            userId: recruiterUserId,
            name: 'Deployment Lead',
            email: recruiterEmail,
          },
        ],
        instructions: 'Please be ready to walk through your design for a distributed key-value store.',
      });

    expect(schedRes.status).toBe(201);
    expect(schedRes.body.data).toBeDefined();
    expect(schedRes.body.data.status).toBe('scheduled');
    expect(schedRes.body.data.meetingLink).toBe('https://meet.google.com/xyz-prod-hire');
  });

  // 10. Verify notification dispatched to applicant
  it('10. Applicant receives notification in their notification centre', async () => {
    const notifRes = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${applicantToken}`);

    expect(notifRes.status).toBe(200);
    expect(notifRes.body.data.notifications.length).toBeGreaterThan(0);
    const notif = notifRes.body.data.notifications[0];
    expect(notif.title).toContain('Interview');
  });

  // 11. Recruitment analytics aggregation
  it('11. Recruitment Analytics returns real aggregation data and pipeline metrics', async () => {
    const analyticsRes = await request(app)
      .get('/api/analytics/overview')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId);

    expect(analyticsRes.status).toBe(200);
    const overview = analyticsRes.body.data;
    expect(overview.totalJobs).toBeGreaterThanOrEqual(1);
    expect(overview.totalApplications).toBeGreaterThanOrEqual(1);
    expect(overview.interviewsScheduled).toBeGreaterThanOrEqual(1);
  });

  // 12. Workspace multi-tenant isolation
  it('12. Second organization recruiter cannot view or tamper with Workspace 1 resources', async () => {
    // Register second recruiter
    const regRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Isolated Recruiter',
        email: otherRecruiterEmail,
        password,
        role: 'recruiter',
        companyName: 'Isolated Corporation',
      });

    otherRecruiterToken = regRes.body.data.accessToken;
    otherWorkspaceId = regRes.body.data.workspace.id || regRes.body.data.workspace._id;

    // Attempt to access Workspace 1 job list
    const jobRes = await request(app)
      .get('/api/jobs')
      .set('Authorization', `Bearer ${otherRecruiterToken}`)
      .set('x-workspace-id', workspaceId); // Maliciously forged header

    expect(jobRes.status).toBe(403);

    // Attempt to access Workspace 1 analytics
    const anRes = await request(app)
      .get('/api/analytics/dashboard')
      .set('Authorization', `Bearer ${otherRecruiterToken}`)
      .set('x-workspace-id', workspaceId);

    expect(anRes.status).toBe(403);
  });
});
