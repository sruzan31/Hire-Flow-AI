import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';

describe('Candidate Management & Recruitment Pipeline Integration Tests', () => {
  const app = createApp();

  beforeAll(async () => {
    await connectDB();
  });

  afterAll(async () => {
    await disconnectDB();
  });

  let recruiterToken = '';
  let recruiterUserId = '';
  let workspaceId = '';
  let jobId1 = '';
  let jobId2 = '';
  let candidate1AppId = '';
  let candidate2AppId = '';
  let candidate1SecondAppId = '';
  let applicantToken = '';

  it('1. Setup recruiter, workspace, and two published jobs', async () => {
    // Register recruiter
    const recRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Marcus Vance',
        email: 'marcus.vance@talenthq.io',
        password: 'Password123!',
        role: 'recruiter',
        companyName: 'TalentHQ Global',
      });

    expect(recRes.status).toBe(201);
    recruiterToken = recRes.body.data.accessToken;
    recruiterUserId = recRes.body.data.user.id;
    workspaceId = recRes.body.data.workspace.id || recRes.body.data.workspace._id;

    // Create Job 1
    const job1Res = await request(app)
      .post('/api/jobs')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({
        title: 'Senior Distributed Systems Architect',
        department: 'Infrastructure',
        description: 'Design planet-scale fault-tolerant event streams.',
        requiredSkills: ['Go', 'Kafka', 'Kubernetes'],
        location: 'Remote',
      });

    expect(job1Res.status).toBe(201);
    jobId1 = job1Res.body.data.job._id;

    await request(app)
      .patch(`/api/jobs/${jobId1}/status`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({ status: 'published' });

    // Create Job 2
    const job2Res = await request(app)
      .post('/api/jobs')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({
        title: 'Lead Site Reliability Engineer',
        department: 'Infrastructure',
        description: 'Automate Kubernetes clusters and reliability metrics.',
        requiredSkills: ['Python', 'Terraform', 'Kubernetes'],
        location: 'Remote',
      });

    expect(job2Res.status).toBe(201);
    jobId2 = job2Res.body.data.job._id;

    await request(app)
      .patch(`/api/jobs/${jobId2}/status`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({ status: 'published' });
  });

  it('2. Submit candidate 1 (Alice) to Job 1, candidate 2 (Bob) to Job 1, and Alice to Job 2 (duplicate applicant)', async () => {
    // Alice applies to Job 1
    const app1 = await request(app)
      .post('/api/applications/submit')
      .send({
        jobId: jobId1,
        candidateName: 'Alice Hamilton',
        candidateEmail: 'alice.hamilton@systems.example',
        candidatePhone: '+1-555-4321',
        resumeUrl: '/uploads/resumes/alice_cv.pdf',
        resumeFilename: 'alice_cv.pdf',
        skills: ['Go', 'Kafka', 'Kubernetes', 'Docker'],
        experienceYears: 7,
      });

    expect(app1.status).toBe(201);
    candidate1AppId = app1.body.data.applicationId;

    // Bob applies to Job 1
    const app2 = await request(app)
      .post('/api/applications/submit')
      .send({
        jobId: jobId1,
        candidateName: 'Bob Henderson',
        candidateEmail: 'bob.henderson@infra.example',
        candidatePhone: '+1-555-8765',
        resumeUrl: '/uploads/resumes/bob_cv.pdf',
        resumeFilename: 'bob_cv.pdf',
        skills: ['Kubernetes', 'Linux', 'Bash'],
        experienceYears: 3,
      });

    expect(app2.status).toBe(201);
    candidate2AppId = app2.body.data.applicationId;

    // Alice also applies to Job 2 (creating duplicate email record in workspace)
    const app3 = await request(app)
      .post('/api/applications/submit')
      .send({
        jobId: jobId2,
        candidateName: 'Alice Hamilton',
        candidateEmail: 'alice.hamilton@systems.example',
        candidatePhone: '+1-555-4321',
        resumeUrl: '/uploads/resumes/alice_cv.pdf',
        resumeFilename: 'alice_cv.pdf',
        skills: ['Go', 'Kubernetes', 'Python'],
        experienceYears: 7,
      });

    expect(app3.status).toBe(201);
    candidate1SecondAppId = app3.body.data.applicationId;
  });

  it('3. Candidate List & Duplicate Detection: verifies candidates and duplicate flag', async () => {
    const res = await request(app)
      .get('/api/candidates')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    const { candidates, stats } = res.body.data;

    expect(candidates.length).toBe(3);
    expect(stats.duplicateCandidates).toBe(1); // Alice is in 2 jobs

    const aliceApp = candidates.find((c: any) => c.candidateEmail === 'alice.hamilton@systems.example');
    expect(aliceApp).toBeDefined();
    expect(aliceApp.isDuplicate).toBe(true);

    const bobApp = candidates.find((c: any) => c.candidateEmail === 'bob.henderson@infra.example');
    expect(bobApp).toBeDefined();
    expect(bobApp.isDuplicate).toBe(false);
  });

  it('4. Candidate Profile & Application History: fetches profile and other jobs applied by candidate', async () => {
    const res = await request(app)
      .get(`/api/candidates/${candidate1AppId}/profile`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    const { candidate, applicationHistory } = res.body.data;

    expect(candidate._id).toBe(candidate1AppId);
    expect(candidate.candidateName).toBe('Alice Hamilton');
    // Application history should contain Alice's other application to Job 2
    expect(applicationHistory.length).toBe(1);
    expect(applicationHistory[0]._id).toBe(candidate1SecondAppId);
    expect(applicationHistory[0].jobId.title).toBe('Lead Site Reliability Engineer');
  });

  it('5. Candidate Tags: updates tags and verifies activity timeline log', async () => {
    const res = await request(app)
      .patch(`/api/candidates/${candidate1AppId}/tags`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({ tags: ['urgent', 'top-tier', 'senior'] });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.tags).toEqual(['urgent', 'top-tier', 'senior']);

    const timeline = res.body.data.activityTimeline;
    expect(timeline.length).toBeGreaterThan(0);
    const tagEvent = timeline.find((e: any) => e.action === 'tag_updated');
    expect(tagEvent).toBeDefined();
    expect(tagEvent.details).toContain('urgent');
  });

  it('6. Candidate Assignment: assigns recruiter and logs activity', async () => {
    const res = await request(app)
      .patch(`/api/candidates/${candidate1AppId}/assign`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({ assignedTo: recruiterUserId });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.assignedTo.toString()).toBe(recruiterUserId);

    const assignEvent = res.body.data.activityTimeline.find((e: any) => e.action === 'assigned');
    expect(assignEvent).toBeDefined();
    expect(assignEvent.details).toContain('Candidate assigned');
  });

  it('7. Bulk Candidate Action: bulk updates tags on multiple candidates', async () => {
    const res = await request(app)
      .post('/api/candidates/bulk-action')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({
        applicationIds: [candidate1AppId, candidate2AppId],
        action: 'tag',
        payload: { tags: ['evaluated-q4'] },
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.updatedCount).toBe(2);

    // Verify Bob received tag
    const bobRes = await request(app)
      .get(`/api/candidates/${candidate2AppId}/profile`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId);

    expect(bobRes.body.data.candidate.tags).toContain('evaluated-q4');
  });

  it('8. Pipeline Board: retrieves default Kanban columns and candidate distribution for Job 1', async () => {
    const res = await request(app)
      .get(`/api/pipeline/${jobId1}`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    const { stages, columns, stats } = res.body.data;

    expect(stages.length).toBe(6);
    expect(stages.map((s: any) => s.id)).toEqual([
      'applied',
      'screening',
      'shortlisted',
      'interview',
      'selected',
      'rejected',
    ]);

    expect(stats.totalCandidates).toBe(2);
    // Both Alice and Bob start in 'applied'
    expect(columns['applied'].length).toBe(2);
    expect(columns['screening'].length).toBe(0);
  });

  it('9. Move Candidate Stage (Drag & Drop backend): moves candidate to shortlisted with note and timeline logging', async () => {
    const res = await request(app)
      .patch('/api/pipeline/move-stage')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({
        applicationId: candidate1AppId,
        toStage: 'shortlisted',
        note: 'Exceptional background in distributed streaming systems.',
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.fromStage).toBe('applied');
    expect(res.body.data.toStage).toBe('shortlisted');
    expect(res.body.data.status).toBe('shortlisted');

    // Verify status timeline contains stage change
    const statusItem = res.body.data.statusTimeline.find((s: any) => s.stage === 'shortlisted');
    expect(statusItem).toBeDefined();
    expect(statusItem.note).toContain('Exceptional background');

    // Verify activity timeline contains stage change
    const actItem = res.body.data.activityTimeline.find((a: any) => a.action === 'stage_change');
    expect(actItem).toBeDefined();
    expect(actItem.details).toContain('from applied to shortlisted');
  });

  it('10. Pipeline Board State reflects updated candidate column position', async () => {
    const res = await request(app)
      .get(`/api/pipeline/${jobId1}`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId);

    expect(res.status).toBe(200);
    const { columns, stats } = res.body.data;

    expect(columns['applied'].length).toBe(1); // Bob remains
    expect(columns['shortlisted'].length).toBe(1); // Alice moved
    expect(stats.stageCounts['shortlisted']).toBe(1);
  });

  it('11. Bulk Move Pipeline Stages: moves multiple candidates in batch', async () => {
    const res = await request(app)
      .post('/api/pipeline/bulk-move')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({
        applicationIds: [candidate1AppId, candidate2AppId],
        toStage: 'interview',
        note: 'Scheduled for team technical interview.',
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.movedCount).toBe(2);

    // Verify pipeline board reflects interview column with 2 candidates
    const boardRes = await request(app)
      .get(`/api/pipeline/${jobId1}`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId);

    expect(boardRes.body.data.columns['interview'].length).toBe(2);
  });

  it('12. Custom Pipeline Stages: adds custom stage to Job 1 and transitions candidate into it', async () => {
    const customStages = [
      { id: 'applied', name: 'Applied', color: '#77717F', order: 0 },
      { id: 'screening', name: 'Screening', color: '#38BDF8', order: 1 },
      { id: 'tech_assessment', name: 'Technical Assessment', color: '#F59E0B', order: 2 },
      { id: 'interview', name: 'Interview', color: '#A855F7', order: 3 },
      { id: 'selected', name: 'Selected', color: '#22C55E', order: 4 },
      { id: 'rejected', name: 'Rejected', color: '#EF4444', order: 5 },
    ];

    const stageRes = await request(app)
      .patch(`/api/pipeline/${jobId1}/stages`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({ stages: customStages });

    expect(stageRes.status).toBe(200);
    expect(stageRes.body.data.stages.length).toBe(6);
    expect(stageRes.body.data.stages.some((s: any) => s.id === 'tech_assessment')).toBe(true);

    // Move Alice into the custom stage
    const moveRes = await request(app)
      .patch('/api/pipeline/move-stage')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({
        applicationId: candidate1AppId,
        toStage: 'tech_assessment',
        note: 'Take-home systems architecture challenge sent.',
      });

    expect(moveRes.status).toBe(200);
    expect(moveRes.body.data.status).toBe('tech_assessment');

    // Verify board has tech_assessment column populated
    const boardRes = await request(app)
      .get(`/api/pipeline/${jobId1}`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId);

    expect(boardRes.body.data.columns['tech_assessment'].length).toBe(1);
    expect(boardRes.body.data.columns['tech_assessment'][0].candidateName).toBe('Alice Hamilton');
  });

  it('13. Security: Applicants cannot access recruiter candidate list or pipeline board', async () => {
    // Register applicant
    const appReg = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Applicant Persona',
        email: 'applicant.pipe@search.example',
        password: 'Password123!',
        role: 'applicant',
      });

    expect(appReg.status).toBe(201);
    applicantToken = appReg.body.data.accessToken;

    const candRes = await request(app)
      .get('/api/candidates')
      .set('Authorization', `Bearer ${applicantToken}`)
      .set('x-workspace-id', workspaceId);

    expect(candRes.status).toBe(403);
    expect(candRes.body.message).toContain('Forbidden');

    const pipeRes = await request(app)
      .get(`/api/pipeline/${jobId1}`)
      .set('Authorization', `Bearer ${applicantToken}`)
      .set('x-workspace-id', workspaceId);

    expect(pipeRes.status).toBe(403);
    expect(pipeRes.body.message).toContain('Forbidden');
  });

  it('14. Workspace Isolation: Recruiter from another company cannot view or move candidates', async () => {
    // Register competing recruiter
    const otherRec = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Other Recruiter',
        email: 'recruiter@other-company.example',
        password: 'Password123!',
        role: 'recruiter',
        companyName: 'Other Company Inc',
      });

    expect(otherRec.status).toBe(201);
    const otherToken = otherRec.body.data.accessToken;
    const otherWorkspace = otherRec.body.data.workspace.id || otherRec.body.data.workspace._id;

    // Attempt to access Job 1 pipeline belonging to TalentHQ Global
    const pipeRes = await request(app)
      .get(`/api/pipeline/${jobId1}`)
      .set('Authorization', `Bearer ${otherToken}`)
      .set('x-workspace-id', otherWorkspace);

    expect(pipeRes.status).toBe(403);
    expect(pipeRes.body.message).toContain('Forbidden');

    // Attempt to move candidate in another company's pipeline
    const moveRes = await request(app)
      .patch('/api/pipeline/move-stage')
      .set('Authorization', `Bearer ${otherToken}`)
      .set('x-workspace-id', otherWorkspace)
      .send({
        applicationId: candidate1AppId,
        toStage: 'rejected',
      });

    expect(moveRes.status).toBe(403);
  });
});
