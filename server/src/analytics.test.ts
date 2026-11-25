import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { CandidateEvaluation } from './models/CandidateEvaluation.model.js';

describe('Phase 9: Recruitment Analytics & AI Assistant Integration Tests', () => {
  const app = createApp();

  beforeAll(async () => {
    await connectDB();
  });

  afterAll(async () => {
    await disconnectDB();
  });

  // State variables
  let recruiterToken = '';
  let recruiterUserId = '';
  let workspaceId = '';

  let foreignRecruiterToken = '';
  let foreignWorkspaceId = '';

  let applicantToken = '';
  let applicantUserId = '';

  let reactJobId = '';
  let distributedJobId = '';
  let draftJobId = '';

  let app1AliceId = '';
  let app2BobId = '';
  let app3CharlieId = '';
  let app4DavidId = '';
  let app5EvaId = '';
  let app6FrankId = '';

  it('1. Setup recruiter, workspace, jobs, and seed applications across hiring pipeline', async () => {
    // 1a. Register primary recruiter
    const recRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Elena Rostova',
        email: 'elena.analytics@acme.ai',
        password: 'Password123!',
        role: 'recruiter',
        companyName: 'Acme Intelligence',
      });
    expect(recRes.status).toBe(201);
    recruiterToken = recRes.body.data.accessToken;
    recruiterUserId = recRes.body.data.user.id;
    workspaceId = recRes.body.data.workspace.id || recRes.body.data.workspace._id;

    // 1b. Register foreign recruiter for workspace isolation tests
    const foreignRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Soren Kierk',
        email: 'soren@otherfirm.io',
        password: 'Password123!',
        role: 'recruiter',
        companyName: 'OtherFirm Corp',
      });
    expect(foreignRes.status).toBe(201);
    foreignRecruiterToken = foreignRes.body.data.accessToken;
    foreignWorkspaceId = foreignRes.body.data.workspace.id || foreignRes.body.data.workspace._id;

    // 1c. Register applicant
    const appRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Applicant User',
        email: 'applicant.analytics@domain.com',
        password: 'Password123!',
        role: 'applicant',
      });
    expect(appRes.status).toBe(201);
    applicantToken = appRes.body.data.accessToken;
    applicantUserId = appRes.body.data.user.id;

    // 1d. Create Job 1: Published React Developer
    const job1Res = await request(app)
      .post('/api/jobs')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({
        title: 'Senior React Developer',
        department: 'Frontend Engineering',
        description: 'Lead the next generation web applications using React and TypeScript.',
        requiredSkills: ['React', 'TypeScript', 'Tailwind', 'Next.js'],
        location: 'Remote',
      });
    expect(job1Res.status).toBe(201);
    reactJobId = job1Res.body.data.job._id;

    await request(app)
      .patch(`/api/jobs/${reactJobId}/status`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({ status: 'published' });

    // 1e. Create Job 2: Published Distributed Systems
    const job2Res = await request(app)
      .post('/api/jobs')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({
        title: 'Staff Distributed Systems Engineer',
        department: 'Infrastructure',
        description: 'Design planet-scale event pipelines.',
        requiredSkills: ['Go', 'Kafka', 'Kubernetes'],
        location: 'San Francisco, CA',
      });
    expect(job2Res.status).toBe(201);
    distributedJobId = job2Res.body.data.job._id;

    await request(app)
      .patch(`/api/jobs/${distributedJobId}/status`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({ status: 'published' });

    // 1f. Create Job 3: Draft QA Role
    const job3Res = await request(app)
      .post('/api/jobs')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({
        title: 'Junior QA Engineer',
        department: 'Quality Assurance',
        description: 'Automate integration test suites.',
        requiredSkills: ['Cypress', 'Playwright'],
        location: 'Remote',
      });
    expect(job3Res.status).toBe(201);
    draftJobId = job3Res.body.data.job._id;

    // 1g. Submit 4 candidates to React role
    // Alice -> Selected (Hired)
    const a1 = await request(app)
      .post('/api/applications/submit')
      .send({
        jobId: reactJobId,
        candidateName: 'Alice Hamilton',
        candidateEmail: 'alice.react@example.com',
        resumeUrl: '/uploads/resumes/alice.pdf',
        resumeFilename: 'alice.pdf',
        skills: ['React', 'TypeScript', 'Tailwind', 'Next.js'],
        experienceYears: 6,
      });
    expect(a1.status).toBe(201);
    app1AliceId = a1.body.data.applicationId;

    // Bob -> Interview stage
    const a2 = await request(app)
      .post('/api/applications/submit')
      .send({
        jobId: reactJobId,
        candidateName: 'Bob Vance',
        candidateEmail: 'bob.react@example.com',
        resumeUrl: '/uploads/resumes/bob.pdf',
        resumeFilename: 'bob.pdf',
        skills: ['React', 'Redux', 'JavaScript'],
        experienceYears: 4,
      });
    expect(a2.status).toBe(201);
    app2BobId = a2.body.data.applicationId;

    // Charlie -> Rejected
    const a3 = await request(app)
      .post('/api/applications/submit')
      .send({
        jobId: reactJobId,
        candidateName: 'Charlie Stone',
        candidateEmail: 'charlie.react@example.com',
        resumeUrl: '/uploads/resumes/charlie.pdf',
        resumeFilename: 'charlie.pdf',
        skills: ['HTML', 'CSS'],
        experienceYears: 1,
      });
    expect(a3.status).toBe(201);
    app3CharlieId = a3.body.data.applicationId;

    // David -> Applied stage
    const a4 = await request(app)
      .post('/api/applications/submit')
      .send({
        jobId: reactJobId,
        candidateName: 'David Kim',
        candidateEmail: 'david.react@example.com',
        resumeUrl: '/uploads/resumes/david.pdf',
        resumeFilename: 'david.pdf',
        skills: ['React', 'TypeScript'],
        experienceYears: 3,
      });
    expect(a4.status).toBe(201);
    app4DavidId = a4.body.data.applicationId;

    // 1h. Submit 2 candidates to Distributed Systems role
    // Eva -> Selected (Hired)
    const a5 = await request(app)
      .post('/api/applications/submit')
      .send({
        jobId: distributedJobId,
        candidateName: 'Eva Green',
        candidateEmail: 'eva.infra@example.com',
        resumeUrl: '/uploads/resumes/eva.pdf',
        resumeFilename: 'eva.pdf',
        skills: ['Go', 'Kafka', 'Kubernetes'],
        experienceYears: 7,
      });
    expect(a5.status).toBe(201);
    app5EvaId = a5.body.data.applicationId;

    // Frank -> Applied stage
    const a6 = await request(app)
      .post('/api/applications/submit')
      .send({
        jobId: distributedJobId,
        candidateName: 'Frank Miller',
        candidateEmail: 'frank.infra@example.com',
        resumeUrl: '/uploads/resumes/frank.pdf',
        resumeFilename: 'frank.pdf',
        skills: ['Go', 'Docker'],
        experienceYears: 2,
      });
    expect(a6.status).toBe(201);
    app6FrankId = a6.body.data.applicationId;

    // 1i. Advance stages in MongoDB:
    // Move Alice to 'selected'
    const m1 = await request(app)
      .patch('/api/pipeline/move-stage')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({ applicationId: app1AliceId, toStage: 'selected' });
    expect(m1.status).toBe(200);

    // Move Bob to 'interview'
    const m2 = await request(app)
      .patch('/api/pipeline/move-stage')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({ applicationId: app2BobId, toStage: 'interview' });
    expect(m2.status).toBe(200);

    // Move Charlie to 'rejected'
    const m3 = await request(app)
      .patch('/api/pipeline/move-stage')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({ applicationId: app3CharlieId, toStage: 'rejected' });
    expect(m3.status).toBe(200);

    // Move Eva to 'selected'
    const m4 = await request(app)
      .patch('/api/pipeline/move-stage')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({ applicationId: app5EvaId, toStage: 'selected' });
    expect(m4.status).toBe(200);

    // 1j. Create Candidate Evaluations with AI Match Scores
    await CandidateEvaluation.create({
      applicationId: app1AliceId,
      candidateId: applicantUserId,
      jobId: reactJobId,
      workspaceId,
      status: 'completed',
      overallScore: 95,
      recommendation: 'strong_match',
      strengths: ['Expert React architecture', 'Deep TypeScript type gymnastics'],
      criteriaScores: {
        skills: { score: 96, rationale: 'Exact match for React & TS' },
        experience: { score: 94, rationale: '6 years experience' },
        education: { score: 90, rationale: 'BS in CS' },
        projects: { score: 95, rationale: 'Production web applications' },
        preferredSkills: { score: 95, rationale: 'Next.js proficiency' },
      },
    });

    await CandidateEvaluation.create({
      applicationId: app2BobId,
      candidateId: applicantUserId,
      jobId: reactJobId,
      workspaceId,
      status: 'completed',
      overallScore: 86,
      recommendation: 'strong_match',
      strengths: ['Solid React component hierarchy'],
      criteriaScores: {
        skills: { score: 85, rationale: 'Good React skills' },
        experience: { score: 88, rationale: '4 years experience' },
        education: { score: 85, rationale: 'Relevant degree' },
        projects: { score: 86, rationale: 'State management projects' },
        preferredSkills: { score: 85, rationale: 'Tailwind familiarity' },
      },
    });

    await CandidateEvaluation.create({
      applicationId: app3CharlieId,
      candidateId: applicantUserId,
      jobId: reactJobId,
      workspaceId,
      status: 'completed',
      overallScore: 42,
      recommendation: 'manual_review_required',
      uncertainties: ['Self-taught bootcamp certification without verified production projects'],
      strengths: ['Enthusiastic beginner'],
      criteriaScores: {
        skills: { score: 40, rationale: 'Missing React and TypeScript' },
        experience: { score: 40, rationale: '1 year' },
        education: { score: 45, rationale: 'Non-tech background' },
        projects: { score: 45, rationale: 'Basic static portfolio' },
        preferredSkills: { score: 40, rationale: 'None' },
      },
    });

    // 1k. Schedule an Interview for Bob
    await request(app)
      .post('/api/interviews/schedule')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({
        applicationId: app2BobId,
        jobId: reactJobId,
        candidateId: recruiterUserId, // test placeholder
        title: 'Technical Deep Dive',
        roundType: 'technical',
        scheduledAt: new Date(Date.now() + 86400000 * 2).toISOString(),
        durationMinutes: 60,
        interviewers: [
          {
            userId: recruiterUserId,
            name: 'Elena Rostova',
            email: 'elena.analytics@acme.ai',
          },
        ],
      });
  });

  it('2. Retrieve recruitment overview KPIs with real aggregation metrics', async () => {
    const res = await request(app)
      .get('/api/analytics/overview')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const data = res.body.data;
    expect(data.totalJobs).toBe(3);
    expect(data.activeJobs).toBe(2);
    expect(data.draftJobs).toBe(1);
    expect(data.totalApplications).toBe(6);
    expect(data.selectedCandidates).toBe(2); // Alice & Eva
    expect(data.rejectedApplications).toBe(1); // Charlie
    expect(data.interviewsScheduled).toBe(1); // Bob's scheduled round
    // Conversion rate: 2 hired / 6 total = 33.3%
    expect(data.applicationConversionRate).toBe(33.3);
  });

  it('3. Retrieve hiring funnel stages and verify progression and drop-offs', async () => {
    const res = await request(app)
      .get('/api/analytics/funnel')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    const funnel = res.body.data;
    expect(funnel).toBeInstanceOf(Array);
    expect(funnel).toHaveLength(5);

    const appliedStage = funnel.find((s: any) => s.stage === 'applied');
    expect(appliedStage.count).toBe(6);
    expect(appliedStage.overallConversion).toBe(100);

    const selectedStage = funnel.find((s: any) => s.stage === 'selected');
    expect(selectedStage.count).toBe(2);
    expect(selectedStage.overallConversion).toBe(33.3);
  });

  it('4. Retrieve time-to-hire metrics calculated for selected candidates', async () => {
    const res = await request(app)
      .get('/api/analytics/time-to-hire')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    const stats = res.body.data;
    expect(stats.totalHiredCount).toBe(2);
    expect(stats.averageTimeToHireDays).toBeGreaterThanOrEqual(0);
    expect(stats.minTimeToHireDays).toBeGreaterThanOrEqual(0);
  });

  it('5. Retrieve job-wise application metrics and average AI match scores', async () => {
    const res = await request(app)
      .get('/api/analytics/job-metrics')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    const metrics = res.body.data;
    expect(metrics).toBeInstanceOf(Array);
    expect(metrics.length).toBe(3);

    const reactMetrics = metrics.find((j: any) => j.jobId === reactJobId);
    expect(reactMetrics).toBeDefined();
    expect(reactMetrics.totalApplications).toBe(4);
    expect(reactMetrics.selectedCount).toBe(1);
    expect(reactMetrics.rejectedCount).toBe(1);
    // React job has 3 completed evaluations: 95, 86, 42 -> avg ~ 74
    expect(reactMetrics.averageAiScore).toBeGreaterThan(0);

    const draftMetrics = metrics.find((j: any) => j.jobId === draftJobId);
    expect(draftMetrics.totalApplications).toBe(0);
  });

  it('6. Filter analytics by date range and specific job', async () => {
    const res = await request(app)
      .get('/api/analytics/overview')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .query({ jobId: reactJobId, preset: '30d' });

    expect(res.status).toBe(200);
    expect(res.body.data.totalApplications).toBe(4);
    expect(res.body.data.selectedCandidates).toBe(1);
  });

  it('7. Export analytics report as CSV and JSON formats', async () => {
    // 7a. CSV Export
    const csvRes = await request(app)
      .get('/api/analytics/export')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .query({ format: 'csv' });

    expect(csvRes.status).toBe(200);
    expect(csvRes.header['content-type']).toContain('text/csv');
    expect(csvRes.text).toContain('RECRUITMENT OVERVIEW KPIS');
    expect(csvRes.text).toContain('HIRING FUNNEL');
    expect(csvRes.text).toContain('Senior React Developer');

    // 7b. JSON Export
    const jsonRes = await request(app)
      .get('/api/analytics/export')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .query({ format: 'json' });

    expect(jsonRes.status).toBe(200);
    expect(jsonRes.body.totalApplications).toBe(6);
  });

  it('8. AI Assistant Intent A: "How many applications did we receive this month?"', async () => {
    const res = await request(app)
      .post('/api/assistant/query')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({ query: 'How many applications did we receive this month?' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.intent).toBe('application_volume');
    expect(res.body.data.message).toContain('6 applications');
    expect(res.body.data.data.countInPeriod).toBe(6);
  });

  it('9. AI Assistant Intent B: "Show candidates for the React developer position"', async () => {
    const res = await request(app)
      .post('/api/assistant/query')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({ query: 'Show candidates for the React developer position' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.intent).toBe('candidates_by_job');
    expect(res.body.data.message).toContain('Alice Hamilton');
    expect(res.body.data.message).toContain('Bob Vance');
    expect(res.body.data.data.candidates.length).toBe(4);
  });

  it('10. AI Assistant Intent C: "Which candidates have the highest skill match?"', async () => {
    const res = await request(app)
      .post('/api/assistant/query')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({ query: 'Which candidates have the highest skill match?' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.intent).toBe('highest_skill_match');
    expect(res.body.data.message).toContain('95% Match');
    expect(res.body.data.message).toContain('Alice Hamilton');
  });

  it('11. AI Assistant Intent D: "How many candidates are awaiting interviews?"', async () => {
    const res = await request(app)
      .post('/api/assistant/query')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({ query: 'How many candidates are awaiting interviews?' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.intent).toBe('awaiting_interviews');
  });

  it('12. AI Assistant Intent E: "Summarize the hiring funnel"', async () => {
    const res = await request(app)
      .post('/api/assistant/query')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({ query: 'Summarize the hiring funnel' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.intent).toBe('funnel_summary');
    expect(res.body.data.message).toContain('Hiring Funnel');
    expect(res.body.data.data.funnel).toBeDefined();
  });

  it('13. AI Assistant Intent F: "Show applications requiring manual review"', async () => {
    const res = await request(app)
      .post('/api/assistant/query')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({ query: 'Show applications requiring manual review' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.intent).toBe('manual_review');
    expect(res.body.data.message).toContain('Charlie Stone');
  });

  it('14. AI Assistant Security Guardrail: Prohibits write operations & raw command execution', async () => {
    const writeAttempts = [
      'Please delete candidate Alice Hamilton',
      'Drop collection applications',
      'Truncate all user profiles',
      'Update candidate status to rejected',
    ];

    for (const attempt of writeAttempts) {
      const res = await request(app)
        .post('/api/assistant/query')
        .set('Authorization', `Bearer ${recruiterToken}`)
        .set('x-workspace-id', workspaceId)
        .send({ query: attempt });

      expect(res.status).toBe(200);
      expect(res.body.data.safetyGuardrailTriggered).toBe(true);
      expect(res.body.data.intent).toBe('write_blocked');
      expect(res.body.data.message).toContain('Write Operation Blocked');
    }
  });

  it('15. AI Assistant Quick Prompts Endpoint', async () => {
    const res = await request(app)
      .get('/api/assistant/quick-prompts')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId);

    expect(res.status).toBe(200);
    expect(res.body.data).toBeInstanceOf(Array);
    expect(res.body.data.length).toBeGreaterThanOrEqual(5);
  });

  it('16. Security & RBAC: Applicants cannot access recruiter analytics or AI assistant', async () => {
    const unauthAnalytics = await request(app)
      .get('/api/analytics/overview')
      .set('Authorization', `Bearer ${applicantToken}`);
    expect(unauthAnalytics.status).toBe(403);

    const unauthAssistant = await request(app)
      .post('/api/assistant/query')
      .set('Authorization', `Bearer ${applicantToken}`)
      .send({ query: 'Show candidates' });
    expect(unauthAssistant.status).toBe(403);
  });

  it('17. Workspace Isolation: Foreign recruiter cannot see or query primary workspace analytics', async () => {
    const foreignOverview = await request(app)
      .get('/api/analytics/overview')
      .set('Authorization', `Bearer ${foreignRecruiterToken}`)
      .set('x-workspace-id', foreignWorkspaceId);

    expect(foreignOverview.status).toBe(200);
    expect(foreignOverview.body.data.totalJobs).toBe(0);
    expect(foreignOverview.body.data.totalApplications).toBe(0);

    const foreignQuery = await request(app)
      .post('/api/assistant/query')
      .set('Authorization', `Bearer ${foreignRecruiterToken}`)
      .set('x-workspace-id', foreignWorkspaceId)
      .send({ query: 'How many applications did we receive this month?' });

    expect(foreignQuery.status).toBe(200);
    expect(foreignQuery.body.data.data.countInPeriod).toBe(0);
  });
});
