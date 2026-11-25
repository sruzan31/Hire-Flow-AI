import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';

describe('AI Evaluation Engine & Recruiter Screening Integration Tests', () => {
  const app = createApp();

  beforeAll(async () => {
    await connectDB();
  });

  afterAll(async () => {
    await disconnectDB();
  });

  let recruiterToken = '';
  let workspaceId = '';
  let jobId = '';
  let candidate1AppId = '';
  let candidate2AppId = '';
  let evaluation1Id = '';
  let evaluation2Id = '';
  let applicantToken = '';

  it('1. Setup recruiter, workspace, and a job with custom weighted criteria', async () => {
    // Register recruiter
    const recRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Elena Rostova',
        email: 'elena.eval@nexus.ai',
        password: 'Password123!',
        role: 'recruiter',
        companyName: 'Nexus AI Labs',
      });

    expect(recRes.status).toBe(201);
    recruiterToken = recRes.body.data.accessToken;
    workspaceId = recRes.body.data.workspace.id || recRes.body.data.workspace._id;

    // Create job with 40% skills, 25% experience, 10% education, 15% projects, 10% preferredSkills = 100%
    const jobRes = await request(app)
      .post('/api/jobs')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({
        title: 'Principal AI Engineer',
        department: 'Core Machine Learning',
        description: 'Lead next-generation foundation models and agentic workflows.',
        requiredSkills: ['Python', 'PyTorch', 'TypeScript', 'Transformers'],
        preferredSkills: ['Kubernetes', 'FastAPI'],
        location: 'Remote',
        employmentType: 'full-time',
        experienceLevel: 'senior',
        yearsExperience: { min: 5, max: 10 },
        educationLevel: 'master',
        screeningWeights: {
          skills: 40,
          experience: 25,
          education: 10,
          projects: 15,
          preferredSkills: 10,
        },
      });

    expect(jobRes.status).toBe(201);
    jobId = jobRes.body.data.job._id;

    // Publish the job using status endpoint
    const pubRes = await request(app)
      .patch(`/api/jobs/${jobId}/status`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({ status: 'published' });

    expect(pubRes.status).toBe(200);
    expect(pubRes.body.data.job.status).toBe('published');
  });

  it('2. Submit candidate 1 (strong qualifications matching job stack)', async () => {
    const res = await request(app)
      .post('/api/applications/submit')
      .send({
        jobId,
        candidateName: 'Dr. Alan Turing',
        candidateEmail: 'alan.turing@deepmind.example',
        candidatePhone: '+1-555-0199',
        resumeUrl: '/uploads/resumes/alan_turing_cv.pdf',
        resumeFilename: 'alan_turing_cv.pdf',
        skills: ['Python', 'PyTorch', 'TypeScript', 'Transformers', 'Kubernetes'],
        experienceYears: 6,
        education: {
          degree: 'Master of Science in Computer Science',
          institution: 'Cambridge University',
          graduationYear: 2018,
        },
        portfolioUrl: 'https://alanturing.ai',
        gitHubUrl: 'https://github.com/alanturing',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    candidate1AppId = res.body.data.applicationId;
  });

  it('3. Submit candidate 2 (sparse / entry-level candidate with missing skills)', async () => {
    const res = await request(app)
      .post('/api/applications/submit')
      .send({
        jobId,
        candidateName: 'Novice Coder',
        candidateEmail: 'novice@beginner.example',
        candidatePhone: '+1-555-0101',
        resumeUrl: '/uploads/resumes/novice_cv.pdf',
        resumeFilename: 'novice_cv.pdf',
        skills: ['HTML', 'CSS', 'JavaScript'], // Missing Python, PyTorch, Transformers!
        experienceYears: 0,
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    candidate2AppId = res.body.data.applicationId;
  });

  it('4. Evaluate single candidate application (Candidate 1) and verify mathematical accuracy', async () => {
    const res = await request(app)
      .post(`/api/evaluations/evaluate-single/${candidate1AppId}`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send();

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    const evalData = res.body.data;
    evaluation1Id = evalData._id;

    expect(evalData.status).toBe('completed');
    expect(evalData.recommendation).toBe('strong_match');
    expect(evalData.overallScore).toBeGreaterThanOrEqual(80);

    // Verify mathematical accuracy of overallScore against criteriaScores and weights
    const c = evalData.criteriaScores;
    const w = evalData.weightsUsed;
    const calculatedExpected = Math.round(
      (c.skills.score * w.skills +
        c.experience.score * w.experience +
        c.education.score * w.education +
        c.projects.score * w.projects +
        c.preferredSkills.score * w.preferredSkills) /
        100
    );
    expect(evalData.overallScore).toBe(calculatedExpected);

    // Evidence and strengths citations must exist
    expect(evalData.strengths.length).toBeGreaterThan(0);
    expect(c.skills.evidence.length).toBeGreaterThan(0);
  });

  it('5. Batch screen all remaining candidates for the job', async () => {
    const res = await request(app)
      .post('/api/evaluations/evaluate-batch')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({ jobId });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.evaluated).toBe(2); // Candidate 1 and Candidate 2
  });

  it('6. Retrieve job evaluations and verify ranking, stats, and gap identification for Candidate 2', async () => {
    const res = await request(app)
      .get(`/api/evaluations/job/${jobId}`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    const { evaluations, stats } = res.body.data;

    expect(evaluations.length).toBe(2);
    // Verifying rank order: Candidate 1 (strong) must rank #1 before Candidate 2
    expect(evaluations[0].overallScore).toBeGreaterThan(evaluations[1].overallScore);
    expect(evaluations[0].applicationId.candidateEmail).toBe('alan.turing@deepmind.example');

    evaluation2Id = evaluations[1]._id;

    // Verify Candidate 2 missing requirements
    const eval2 = evaluations[1];
    expect(eval2.recommendation).toBe('manual_review_required');
    expect(eval2.missingRequirements.length).toBeGreaterThan(0);
    expect(eval2.missingRequirements[0]).toContain('Missing explicit resume evidence');

    // Verify job stats
    expect(stats.totalApplications).toBe(2);
    expect(stats.totalScreened).toBe(2);
    expect(stats.strongMatchesCount).toBe(1);
    expect(stats.manualReviewCount).toBe(1);
    expect(stats.averageScore).toBeGreaterThan(0);
  });

  it('7. Retrieve full candidate scorecard by evaluation ID', async () => {
    const res = await request(app)
      .get(`/api/evaluations/${evaluation1Id}`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data._id).toBe(evaluation1Id);
    expect(res.body.data.jobId.title).toBe('Principal AI Engineer');
  });

  it('8. Recruiter manual override of evaluation score and recommendation with justification', async () => {
    const res = await request(app)
      .patch(`/api/evaluations/${evaluation2Id}/override`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({
        score: 72,
        recommendation: 'potential_match',
        reason: 'Candidate demonstrated exceptional open source contributions during technical phone screen.',
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    const updated = res.body.data;

    expect(updated.overridden).toBe(true);
    expect(updated.status).toBe('overridden');
    expect(updated.overallScore).toBe(72);
    expect(updated.recommendation).toBe('potential_match');
    expect(updated.overrideDetails.reason).toContain('exceptional open source');

    // Verify Application record synced with override
    const appRes = await request(app)
      .get(`/api/applications/recruiter/${candidate2AppId}`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId);

    expect(appRes.status).toBe(200);
    const appDoc = appRes.body.data.application || appRes.body.data;
    expect(appDoc.aiScore).toBe(72);
    expect(appDoc.aiRecommendation).toBe('potential_match');
  });

  it('9. Reject override when justification reason is empty', async () => {
    const res = await request(app)
      .patch(`/api/evaluations/${evaluation2Id}/override`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({
        score: 85,
        reason: '',
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('10. Force re-evaluate candidate resets evaluation', async () => {
    const res = await request(app)
      .post(`/api/evaluations/${evaluation2Id}/re-evaluate`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('completed');
  });

  it('11. Compare 2 candidates side-by-side', async () => {
    const res = await request(app)
      .get('/api/evaluations/compare')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .query({ ids: `${evaluation1Id},${evaluation2Id}` });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.length).toBe(2);
    expect(res.body.data[0].criteriaScores).toBeDefined();
    expect(res.body.data[1].criteriaScores).toBeDefined();
  });

  it('12. Compare fails if fewer than 2 evaluation IDs are provided', async () => {
    const res = await request(app)
      .get('/api/evaluations/compare')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .query({ ids: `${evaluation1Id}` });

    expect(res.status).toBe(400);
    expect(res.body.message).toContain('between 2 and 5');
  });

  it('13. Security: Applicant cannot access recruiter AI evaluations', async () => {
    // Register applicant
    const appReg = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Applicant User',
        email: 'applicant.eval@jobseeker.example',
        password: 'Password123!',
        role: 'applicant',
      });

    expect(appReg.status).toBe(201);
    applicantToken = appReg.body.data.accessToken;

    const res = await request(app)
      .get(`/api/evaluations/job/${jobId}`)
      .set('Authorization', `Bearer ${applicantToken}`)
      .set('x-workspace-id', workspaceId);

    expect(res.status).toBe(403);
    expect(res.body.message).toContain('Forbidden');
  });

  it('14. Workspace Isolation: Recruiter from different workspace cannot evaluate or view evaluations', async () => {
    // Register another recruiter with different workspace
    const rec2Res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Competitor Recruiter',
        email: 'recruiter@competitor.corp',
        password: 'Password123!',
        role: 'recruiter',
        companyName: 'Competitor Corp',
      });

    expect(rec2Res.status).toBe(201);
    const competitorToken = rec2Res.body.data.accessToken;
    const competitorWorkspace = rec2Res.body.data.workspace.id || rec2Res.body.data.workspace._id;

    // Attempt to access evaluations from Nexus AI Labs job
    const res = await request(app)
      .get(`/api/evaluations/job/${jobId}`)
      .set('Authorization', `Bearer ${competitorToken}`)
      .set('x-workspace-id', competitorWorkspace);

    expect(res.status).toBe(403);
    expect(res.body.message).toContain('Forbidden');
  });
});
