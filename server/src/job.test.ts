import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';

describe('Job Management & Public Job Discovery API Tests', () => {
  const app = createApp();

  beforeAll(async () => {
    await connectDB();
  });

  afterAll(async () => {
    await disconnectDB();
  });

  let recruiterToken = '';
  let workspaceId = '';
  let createdJobId = '';
  let createdJobSlug = '';

  it('1. Setup recruiter and company workspace', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Jordan Belfort',
        email: 'jordan.jobs@acme.corp',
        password: 'Password123!',
        role: 'recruiter',
        companyName: 'Acme Corp',
      });

    expect(res.status).toBe(201);
    recruiterToken = res.body.data.accessToken;
    workspaceId = res.body.data.workspace.id;
  });

  it('2. Rejects job creation when screening weights do not sum to 100%', async () => {
    const res = await request(app)
      .post('/api/jobs')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({
        title: 'Senior Frontend Engineer',
        department: 'Engineering',
        description: 'Building world-class AI interfaces with React and Tailwind.',
        requiredSkills: ['React', 'TypeScript', 'Tailwind CSS'],
        location: 'Remote',
        screeningWeights: {
          skills: 50,
          experience: 25,
          projects: 20,
          education: 10,
          preferredSkills: 10, // Total = 115% !
        },
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.errors?.screeningWeights?.[0]).toContain('must total exactly 100%');
  });

  it('3. Successfully creates a job opening with valid 100% weights and application questions', async () => {
    const res = await request(app)
      .post('/api/jobs')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({
        title: 'Senior Frontend Engineer',
        department: 'Engineering',
        description: 'Building world-class AI interfaces with React, TypeScript and Tailwind.',
        responsibilities: [
          'Develop reusable UI component library',
          'Optimize browser rendering performance',
        ],
        requiredSkills: ['React', 'TypeScript', 'Tailwind CSS'],
        preferredSkills: ['Framer Motion', 'Next.js'],
        location: 'San Francisco, CA',
        isRemote: true,
        employmentType: 'full-time',
        experienceLevel: 'senior',
        yearsExperience: { min: 5, max: 8 },
        educationLevel: 'bachelor',
        salary: {
          min: 160000,
          max: 210000,
          currency: 'USD',
          period: 'yearly',
          isNegotiable: true,
        },
        screeningWeights: {
          skills: 35,
          experience: 25,
          projects: 20,
          education: 10,
          preferredSkills: 10, // Total = 100%
        },
        applicationQuestions: [
          {
            id: 'q1',
            question: 'How many years of experience do you have with TypeScript?',
            type: 'number',
            required: true,
          },
          {
            id: 'q2',
            question: 'Are you legally authorized to work in the United States?',
            type: 'boolean',
            required: true,
          },
        ],
        status: 'draft',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.job.title).toBe('Senior Frontend Engineer');
    expect(res.body.data.job.status).toBe('draft');
    expect(res.body.data.job.slug).toBeDefined();

    createdJobId = res.body.data.job._id;
    createdJobSlug = res.body.data.job.slug;
  });

  it('4. Updates job opening details', async () => {
    const res = await request(app)
      .patch(`/api/jobs/${createdJobId}`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({
        salary: {
          min: 170000,
          max: 220000,
          currency: 'USD',
          period: 'yearly',
          isNegotiable: true,
        },
      });

    expect(res.status).toBe(200);
    expect(res.body.data.job.salary.min).toBe(170000);
  });

  it('5. Publishes job opening and sets publishedAt timestamp', async () => {
    const res = await request(app)
      .patch(`/api/jobs/${createdJobId}/status`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({ status: 'published' });

    expect(res.status).toBe(200);
    expect(res.body.data.job.status).toBe('published');
    expect(res.body.data.job.publishedAt).toBeDefined();
  });

  it('6. Public API: Candidates can view published jobs and details with company profile', async () => {
    // List published jobs
    const listRes = await request(app).get('/api/public/jobs');
    expect(listRes.status).toBe(200);
    expect(listRes.body.success).toBe(true);
    expect(listRes.body.data.jobs.length).toBeGreaterThanOrEqual(1);

    const target = listRes.body.data.jobs.find((j: any) => j._id === createdJobId);
    expect(target).toBeDefined();
    expect(target.workspaceId.companyName).toBe('Acme Corp');

    // Get single public job
    const detailRes = await request(app).get(`/api/public/jobs/${createdJobSlug}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.data.job.title).toBe('Senior Frontend Engineer');
    expect(detailRes.body.data.job.viewsCount).toBeGreaterThanOrEqual(1);
  });

  it('7. Pausing or closing a job removes it from public discovery', async () => {
    // Pause job
    await request(app)
      .patch(`/api/jobs/${createdJobId}/status`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({ status: 'paused' });

    // Public detail request should now return 404
    const detailRes = await request(app).get(`/api/public/jobs/${createdJobSlug}`);
    expect(detailRes.status).toBe(404);
  });

  it('8. Duplicates an existing job as a fresh draft', async () => {
    const res = await request(app)
      .post(`/api/jobs/${createdJobId}/duplicate`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId);

    expect(res.status).toBe(201);
    expect(res.body.data.job.title).toBe('Senior Frontend Engineer (Copy)');
    expect(res.body.data.job.status).toBe('draft');
    expect(res.body.data.job.applicationsCount).toBe(0);
    expect(res.body.data.job._id).not.toBe(createdJobId);
  });

  it('9. Filters workspace jobs by department and search keyword', async () => {
    const res = await request(app)
      .get('/api/jobs')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .query({ department: 'Engineering', search: 'React' });

    expect(res.status).toBe(200);
    expect(res.body.data.jobs.length).toBeGreaterThanOrEqual(1);
    expect(res.body.data.counts.all).toBeGreaterThanOrEqual(2);
  });

  it('10. Deletes a job without applications safely', async () => {
    const res = await request(app)
      .delete(`/api/jobs/${createdJobId}`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    // Verify deletion
    const verify = await request(app)
      .get(`/api/jobs/${createdJobId}`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId);

    expect(verify.status).toBe(404);
  });
});
