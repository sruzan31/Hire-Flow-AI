import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';

describe('Applicant Portal & Application Submission Journey API Tests', () => {
  const app = createApp();

  beforeAll(async () => {
    await connectDB();
  });

  afterAll(async () => {
    await disconnectDB();
  });

  let recruiterToken = '';
  let workspaceId = '';
  let publishedJobId = '';

  let applicantToken = '';
  let applicantId = '';
  let applicant2Token = '';
  let createdApplicationId = '';

  it('1. Setup recruiter, company workspace, and published job opening', async () => {
    // Recruiter
    const recRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Hiring Lead',
        email: 'lead@deepmind.recruiting',
        password: 'Password123!',
        role: 'recruiter',
        companyName: 'DeepMind Talent',
      });

    recruiterToken = recRes.body.data.accessToken;
    workspaceId = recRes.body.data.workspace.id;

    // Published Job
    const jobRes = await request(app)
      .post('/api/jobs')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({
        title: 'Senior AI Research Engineer',
        department: 'Research',
        description: 'Conducting frontier research on multimodal reasoning.',
        requiredSkills: ['Python', 'PyTorch', 'Transformer Architectures'],
        location: 'London, UK / Remote',
        isRemote: true,
        screeningWeights: {
          skills: 40,
          experience: 25,
          projects: 20,
          education: 10,
          preferredSkills: 5,
        },
        applicationQuestions: [
          {
            id: 'q_pubs',
            question: 'Have you published first-author papers at NeurIPS, ICML or ICLR?',
            type: 'boolean',
            required: true,
          },
        ],
        status: 'published',
      });

    expect(jobRes.status).toBe(201);
    publishedJobId = jobRes.body.data.job._id;
  });

  it('2. Setup applicant accounts', async () => {
    const appRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Alan Turing',
        email: 'alan.turing@cambridge.ac.uk',
        password: 'Password123!',
        role: 'applicant',
      });

    expect(appRes.status).toBe(201);
    applicantToken = appRes.body.data.accessToken;
    applicantId = appRes.body.data.user.id;

    // Second applicant for unauthorized tests
    const app2Res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Ada Lovelace',
        email: 'ada.lovelace@computing.org',
        password: 'Password123!',
        role: 'applicant',
      });

    applicant2Token = app2Res.body.data.accessToken;
  });

  it('3. Applicant submits application with custom question answers & resume', async () => {
    const res = await request(app)
      .post('/api/applications/submit')
      .set('Authorization', `Bearer ${applicantToken}`)
      .send({
        jobId: publishedJobId,
        candidateName: 'Alan Turing',
        candidateEmail: 'alan.turing@cambridge.ac.uk',
        candidatePhone: '+44 7700 900123',
        resumeUrl: '/uploads/resumes/resume-sample.pdf',
        resumeFilename: 'Alan_Turing_CV.pdf',
        skills: ['Python', 'PyTorch', 'Cryptanalysis', 'Automata Theory'],
        experienceYears: 6,
        portfolioUrl: 'https://alanturing.net',
        linkedInUrl: 'https://linkedin.com/in/alanturing',
        gitHubUrl: 'https://github.com/alanturing',
        education: {
          institution: 'University of Cambridge',
          degree: 'PhD in Mathematical Logic',
          graduationYear: 1938,
        },
        customAnswers: [
          {
            questionId: 'q_pubs',
            question: 'Have you published first-author papers at NeurIPS, ICML or ICLR?',
            answer: true,
          },
        ],
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('applied');

    createdApplicationId = res.body.data.applicationId;
  });

  it('4. Rejects duplicate application for the same job with 409 Conflict', async () => {
    const res = await request(app)
      .post('/api/applications/submit')
      .set('Authorization', `Bearer ${applicantToken}`)
      .send({
        jobId: publishedJobId,
        candidateName: 'Alan Turing',
        candidateEmail: 'alan.turing@cambridge.ac.uk',
        resumeUrl: '/uploads/resumes/resume-sample.pdf',
        resumeFilename: 'Alan_Turing_CV.pdf',
      });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain('already submitted an application');
  });

  it('5. Applicant views application history and verifies internal notes are hidden', async () => {
    const res = await request(app)
      .get('/api/applications/my')
      .set('Authorization', `Bearer ${applicantToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.applications.length).toBe(1);

    const appItem = res.body.data.applications[0];
    expect(appItem.candidateName).toBe('Alan Turing');
    expect(appItem.internalNotes).toBeUndefined(); // Strictly hidden from candidate!
    expect(appItem.jobId.title).toBe('Senior AI Research Engineer');
  });

  it('6. Recruiter views incoming applications inbox and reviews custom answers', async () => {
    const res = await request(app)
      .get('/api/applications/recruiter')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .query({ jobId: publishedJobId });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.applications.length).toBe(1);

    const recApp = res.body.data.applications[0];
    expect(recApp.candidateEmail).toBe('alan.turing@cambridge.ac.uk');
    expect(recApp.customAnswers[0].answer).toBe(true);
  });

  it('7. Recruiter adds internal notes to candidate application', async () => {
    const res = await request(app)
      .post(`/api/applications/recruiter/${createdApplicationId}/notes`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({
        note: 'Exceptional background in foundational theory. Prioritize for screening.',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.note.note).toContain('Exceptional background');
  });

  it('8. Candidate querying application cannot see the newly added recruiter note', async () => {
    const res = await request(app)
      .get(`/api/applications/my/${createdApplicationId}`)
      .set('Authorization', `Bearer ${applicantToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.application.internalNotes).toBeUndefined(); // Confidentiality maintained!
  });

  it('9. Recruiter updates candidate stage to "screening"', async () => {
    const res = await request(app)
      .patch(`/api/applications/recruiter/${createdApplicationId}/stage`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({
        stage: 'screening',
        note: 'Moved to AI resume screening queue',
      });

    expect(res.status).toBe(200);
    expect(res.body.data.application.status).toBe('screening');
    expect(res.body.data.application.statusTimeline.length).toBeGreaterThanOrEqual(2);
  });

  it('10. Unauthorized Access: Applicant 2 cannot view Applicant 1 application', async () => {
    const res = await request(app)
      .get(`/api/applications/my/${createdApplicationId}`)
      .set('Authorization', `Bearer ${applicant2Token}`);

    expect(res.status).toBe(404);
  });

  it('11. Candidate withdraws application', async () => {
    const res = await request(app)
      .post(`/api/applications/my/${createdApplicationId}/withdraw`)
      .set('Authorization', `Bearer ${applicantToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.application.status).toBe('withdrawn');
  });

  it('12. Candidate edits and retrieves their professional profile', async () => {
    const updateRes = await request(app)
      .patch('/api/candidate/profile')
      .set('Authorization', `Bearer ${applicantToken}`)
      .send({
        headline: 'Mathematical Logician & Computer Scientist',
        summary: 'Pioneered computational algorithms and theoretical computing.',
        skills: ['Python', 'Logic', 'AI'],
        phone: '+44 7700 900123',
      });

    expect(updateRes.status).toBe(200);

    const getRes = await request(app)
      .get('/api/candidate/profile')
      .set('Authorization', `Bearer ${applicantToken}`);

    expect(getRes.status).toBe(200);
    expect(getRes.body.data.profile.headline).toBe('Mathematical Logician & Computer Scientist');
  });
});
