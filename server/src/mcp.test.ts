import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { createApp } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { Job } from './models/Job.model.js';
import { Application } from './models/Application.model.js';
import { CandidateEvaluation } from './models/CandidateEvaluation.model.js';
import { McpAuditLog } from './models/McpAuditLog.model.js';

describe('Phase 12: Secure Model Context Protocol (MCP) Server Integration Tests', () => {
  const app = createApp();

  const timestamp = Date.now();
  const recruiter1Email = `mcp_recruiter1_${timestamp}@primary.ai`;
  const recruiter2Email = `mcp_recruiter2_${timestamp}@rival.ai`;
  const applicantEmail = `mcp_candidate_${timestamp}@talent.io`;
  const password = 'McpStrongPassword123!';

  let recruiter1Token = '';
  let recruiter2Token = '';
  let applicantToken = '';
  let workspace1Id = '';
  let workspace2Id = '';
  let job1Id = '';
  let job2Id = '';
  let application1Id = '';
  let applicantUserId = '';

  beforeAll(async () => {
    await connectDB();

    // 1. Setup Recruiter 1 & Workspace 1
    const reg1 = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'MCP Lead Recruiter',
        email: recruiter1Email,
        password,
        role: 'recruiter',
        companyName: 'Primary Tech Org',
      });

    recruiter1Token = reg1.body.data.accessToken;
    workspace1Id = reg1.body.data.workspace.id || reg1.body.data.workspace._id;

    // 2. Setup Recruiter 2 & Workspace 2 (Isolation Check)
    const reg2 = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Rival Recruiter',
        email: recruiter2Email,
        password,
        role: 'recruiter',
        companyName: 'Rival Systems Inc',
      });

    recruiter2Token = reg2.body.data.accessToken;
    workspace2Id = reg2.body.data.workspace.id || reg2.body.data.workspace._id;

    // 3. Setup Applicant
    const regApp = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Elena Rostova',
        email: applicantEmail,
        password,
        role: 'applicant',
      });

    applicantToken = regApp.body.data.accessToken;
    applicantUserId = regApp.body.data.user.id || regApp.body.data.user._id;

    // 4. Create Job 1 in Workspace 1
    const j1 = await Job.create({
      workspaceId: new mongoose.Types.ObjectId(workspace1Id),
      createdBy: new mongoose.Types.ObjectId(reg1.body.data.user.id || reg1.body.data.user._id),
      title: 'Principal AI Infrastructure Engineer',
      slug: `principal-ai-infra-${timestamp}`,
      department: 'AI Systems',
      location: 'San Francisco, CA / Remote',
      type: 'full-time',
      experienceLevel: 'lead',
      description: 'Lead next-generation distributed inference clusters and vector indexing pipelines.',
      requirements: ['8+ years experience', 'Proficiency in Python and CUDA'],
      responsibilities: ['Architect low-latency GPU serving pipelines'],
      requiredSkills: ['Python', 'CUDA', 'Distributed Inference', 'PyTorch'],
      preferredSkills: ['Triton', 'vLLM', 'Ray'],
      weightedCriteria: [
        { name: 'GPU Inference & CUDA', weight: 50, description: 'Deep CUDA kernel knowledge' },
        { name: 'Distributed Systems', weight: 50, description: 'Cluster orchestration' },
      ],
      status: 'published',
    });
    job1Id = j1._id.toString();

    // 5. Create Job 2 in Workspace 2
    const j2 = await Job.create({
      workspaceId: new mongoose.Types.ObjectId(workspace2Id),
      createdBy: new mongoose.Types.ObjectId(reg2.body.data.user.id || reg2.body.data.user._id),
      title: 'Confidential Quantum Researcher',
      slug: `confidential-quantum-${timestamp}`,
      department: 'R&D',
      location: 'New York, NY',
      type: 'full-time',
      experienceLevel: 'senior',
      description: 'Proprietary quantum annealing and superconducting qubit architecture research.',
      requirements: ['PhD in Physics'],
      responsibilities: ['Quantum circuit simulation'],
      requiredSkills: ['Qiskit', 'Quantum Physics'],
      preferredSkills: ['Superconductors'],
      status: 'published',
    });
    job2Id = j2._id.toString();

    // 6. Submit Application for Job 1
    const app1 = await Application.create({
      jobId: j1._id,
      workspaceId: new mongoose.Types.ObjectId(workspace1Id),
      candidateId: new mongoose.Types.ObjectId(applicantUserId),
      candidateName: 'Elena Rostova',
      candidateEmail: applicantEmail,
      candidatePhone: '+1 555-0199',
      resumeUrl: '/uploads/resumes/elena_resume.pdf',
      resumeFilename: 'elena_resume.pdf',
      skills: ['Python', 'CUDA', 'PyTorch', 'Distributed Inference', 'Triton'],
      experienceYears: 9,
      status: 'interview',
      statusTimeline: [
        { stage: 'applied', timestamp: new Date(Date.now() - 86400000), note: 'Submitted application' },
        { stage: 'interview', timestamp: new Date(), note: 'Advanced to technical round' },
      ],
      internalNotes: [
        {
          authorId: new mongoose.Types.ObjectId(reg1.body.data.user.id || reg1.body.data.user._id),
          authorName: 'MCP Lead Recruiter',
          note: 'CONFIDENTIAL: Candidate compensation expectation is $280,000 base.',
          createdAt: new Date(),
        },
      ],
      submittedAt: new Date(),
    });
    application1Id = app1._id.toString();

    // 7. Seed AI Candidate Evaluation
    await CandidateEvaluation.create({
      applicationId: app1._id,
      jobId: j1._id,
      candidateId: new mongoose.Types.ObjectId(applicantUserId),
      workspaceId: new mongoose.Types.ObjectId(workspace1Id),
      status: 'completed',
      overallScore: 92,
      recommendation: 'strong_match',
      executiveSummary: 'Elena exhibits exceptional CUDA and distributed GPU scaling fluency.',
      strengths: ['9 years extensive Python and CUDA background', 'Proven experience with Triton and PyTorch'],
      uncertainties: [],
      criteriaScores: {
        skills: { score: 95, weight: 50, explanation: 'All core skills matched' },
        experience: { score: 90, weight: 30, explanation: 'Over 8 years experience' },
        education: { score: 85, weight: 20, explanation: 'Strong academic foundation' },
        projects: { score: 90, weight: 0, explanation: 'Open source LLM inference engines' },
        preferredSkills: { score: 100, weight: 0, explanation: 'Matched Triton and vLLM' },
      },
    });
  });

  afterAll(async () => {
    await disconnectDB();
  });

  // -----------------------------------------------------------------
  // 1. MCP SECURITY & AUTHENTICATION
  // -----------------------------------------------------------------
  it('1. Rejects unauthenticated tool calls with HTTP 401', async () => {
    const res = await request(app)
      .post('/api/mcp/call')
      .send({ name: 'list_jobs' });

    expect(res.status).toBe(401);
    expect(res.body.error).toBeDefined();
    expect(res.body.error.code).toBe(-32001);
  });

  it('2. Rejects applicant access to recruiter MCP tools with HTTP 403', async () => {
    const res = await request(app)
      .post('/api/mcp/call')
      .set('Authorization', `Bearer ${applicantToken}`)
      .set('x-workspace-id', workspace1Id)
      .send({ name: 'list_jobs' });

    expect(res.status).toBe(403);
    expect(res.body.error.message).toContain('restricted to recruiters');
  });

  it('3. Rejects cross-workspace access when recruiter lacks target workspace membership (403)', async () => {
    const res = await request(app)
      .post('/api/mcp/call')
      .set('Authorization', `Bearer ${recruiter2Token}`)
      .set('x-workspace-id', workspace1Id) // Recruiter 2 attempting to query Workspace 1
      .send({ name: 'list_jobs' });

    expect(res.status).toBe(403);
    expect(res.body.error.message).toContain('not a member');
  });

  // -----------------------------------------------------------------
  // 2. DISCOVERY ENDPOINT
  // -----------------------------------------------------------------
  it('4. GET /api/mcp/tools returns list of 8 available tools with schemas', async () => {
    const res = await request(app)
      .get('/api/mcp/tools')
      .set('Authorization', `Bearer ${recruiter1Token}`)
      .set('x-workspace-id', workspace1Id);

    expect(res.status).toBe(200);
    expect(res.body.result).toBeDefined();
    expect(res.body.result.tools.length).toBe(8);

    const toolNames = res.body.result.tools.map((t: any) => t.name);
    expect(toolNames).toContain('list_jobs');
    expect(toolNames).toContain('get_job_details');
    expect(toolNames).toContain('search_candidates');
    expect(toolNames).toContain('get_candidate_profile');
    expect(toolNames).toContain('get_screening_results');
    expect(toolNames).toContain('get_application_status');
    expect(toolNames).toContain('get_hiring_pipeline');
    expect(toolNames).toContain('get_recruitment_analytics');
  });

  // -----------------------------------------------------------------
  // 3. TOOL 1: list_jobs
  // -----------------------------------------------------------------
  it('5. list_jobs returns only jobs from authorized workspace', async () => {
    const res = await request(app)
      .post('/api/mcp/call')
      .set('Authorization', `Bearer ${recruiter1Token}`)
      .set('x-workspace-id', workspace1Id)
      .send({
        name: 'list_jobs',
        arguments: { status: 'published' },
      });

    expect(res.status).toBe(200);
    const jobs = res.body.result.data.jobs;
    expect(jobs.length).toBe(1);
    expect(jobs[0].title).toBe('Principal AI Infrastructure Engineer');

    // Confirm Job 2 from rival workspace is NOT listed
    expect(jobs.some((j: any) => j.id === job2Id)).toBe(false);
  });

  // -----------------------------------------------------------------
  // 4. TOOL 2: get_job_details
  // -----------------------------------------------------------------
  it('6. get_job_details returns full criteria and blocks access to cross-workspace job', async () => {
    // 1. Valid request in Workspace 1
    const res1 = await request(app)
      .post('/api/mcp/call')
      .set('Authorization', `Bearer ${recruiter1Token}`)
      .set('x-workspace-id', workspace1Id)
      .send({
        name: 'get_job_details',
        arguments: { jobId: job1Id },
      });

    expect(res1.status).toBe(200);
    expect(res1.body.result.data.title).toBe('Principal AI Infrastructure Engineer');
    expect(res1.body.result.data.requiredSkills.length).toBeGreaterThan(0);
    expect(res1.body.result.data.screeningWeights).toBeDefined();

    // 2. Denied request: attempting to inspect Job 2 using Workspace 1 token
    const res2 = await request(app)
      .post('/api/mcp/call')
      .set('Authorization', `Bearer ${recruiter1Token}`)
      .set('x-workspace-id', workspace1Id)
      .send({
        name: 'get_job_details',
        arguments: { jobId: job2Id },
      });

    expect(res2.status).toBe(400);
    expect(res2.body.error.message).toContain('not found in authorized workspace');
  });

  // -----------------------------------------------------------------
  // 5. TOOL 3: search_candidates
  // -----------------------------------------------------------------
  it('7. search_candidates searches by skill and enforces workspace boundary', async () => {
    const res = await request(app)
      .post('/api/mcp/call')
      .set('Authorization', `Bearer ${recruiter1Token}`)
      .set('x-workspace-id', workspace1Id)
      .send({
        name: 'search_candidates',
        arguments: { skill: 'CUDA' },
      });

    expect(res.status).toBe(200);
    const candidates = res.body.result.data.candidates;
    expect(candidates.length).toBe(1);
    expect(candidates[0].name).toBe('Elena Rostova');
    expect(candidates[0].skills).toContain('CUDA');

    // Recruiter 2 searching in Workspace 2 must NOT find Elena
    const res2 = await request(app)
      .post('/api/mcp/call')
      .set('Authorization', `Bearer ${recruiter2Token}`)
      .set('x-workspace-id', workspace2Id)
      .send({
        name: 'search_candidates',
        arguments: { skill: 'CUDA' },
      });

    expect(res2.status).toBe(200);
    expect(res2.body.result.data.candidates.length).toBe(0);
  });

  // -----------------------------------------------------------------
  // 6. TOOL 4: get_candidate_profile
  // -----------------------------------------------------------------
  it('8. get_candidate_profile retrieves sanitized profile and bars cross-workspace access', async () => {
    const res = await request(app)
      .post('/api/mcp/call')
      .set('Authorization', `Bearer ${recruiter1Token}`)
      .set('x-workspace-id', workspace1Id)
      .send({
        name: 'get_candidate_profile',
        arguments: { candidateId: applicantUserId },
      });

    expect(res.status).toBe(200);
    expect(res.body.result.data.name).toBe('Elena Rostova');
    expect(res.body.result.data.skills).toContain('CUDA');

    // Recruiter 2 cannot view Elena's profile because she has no applications in Workspace 2
    const res2 = await request(app)
      .post('/api/mcp/call')
      .set('Authorization', `Bearer ${recruiter2Token}`)
      .set('x-workspace-id', workspace2Id)
      .send({
        name: 'get_candidate_profile',
        arguments: { candidateId: applicantUserId },
      });

    expect(res2.status).toBe(400);
    expect(res2.body.error.message).toContain('not associated with authorized workspace');
  });

  // -----------------------------------------------------------------
  // 7. TOOL 5: get_screening_results
  // -----------------------------------------------------------------
  it('9. get_screening_results returns score and strengths, shields internal notes', async () => {
    const res = await request(app)
      .post('/api/mcp/call')
      .set('Authorization', `Bearer ${recruiter1Token}`)
      .set('x-workspace-id', workspace1Id)
      .send({
        name: 'get_screening_results',
        arguments: { applicationId: application1Id },
      });

    expect(res.status).toBe(200);
    const data = res.body.result.data;
    expect(data.overallScore).toBe(92);
    expect(data.recommendation).toBe('strong_match');
    expect(data.strengths.length).toBeGreaterThan(0);

    // Verify confidential recruiter note is NOT leaked in output text
    expect(res.body.result.content[0].text).not.toContain('$280,000');
  });

  // -----------------------------------------------------------------
  // 8. TOOL 6: get_application_status
  // -----------------------------------------------------------------
  it('10. get_application_status returns current pipeline stage and timeline history', async () => {
    const res = await request(app)
      .post('/api/mcp/call')
      .set('Authorization', `Bearer ${recruiter1Token}`)
      .set('x-workspace-id', workspace1Id)
      .send({
        name: 'get_application_status',
        arguments: { applicationId: application1Id },
      });

    expect(res.status).toBe(200);
    const data = res.body.result.data;
    expect(data.currentStage).toBe('interview');
    expect(data.timeline.length).toBe(2);

    // Confidential internal notes must be completely absent from response
    expect(data.internalNotes).toBeUndefined();
    expect(JSON.stringify(data)).not.toContain('$280,000');
  });

  // -----------------------------------------------------------------
  // 9. TOOL 7: get_hiring_pipeline
  // -----------------------------------------------------------------
  it('11. get_hiring_pipeline returns stage aggregations and candidate breakdown', async () => {
    const res = await request(app)
      .post('/api/mcp/call')
      .set('Authorization', `Bearer ${recruiter1Token}`)
      .set('x-workspace-id', workspace1Id)
      .send({
        name: 'get_hiring_pipeline',
        arguments: { jobId: job1Id },
      });

    expect(res.status).toBe(200);
    const data = res.body.result.data;
    expect(data.totalApplications).toBe(1);
    expect(data.stageCounts.interview).toBe(1);
    expect(data.stages.interview[0].candidateName).toBe('Elena Rostova');
  });

  // -----------------------------------------------------------------
  // 10. TOOL 8: get_recruitment_analytics
  // -----------------------------------------------------------------
  it('12. get_recruitment_analytics returns workspace metrics and funnel', async () => {
    const res = await request(app)
      .post('/api/mcp/call')
      .set('Authorization', `Bearer ${recruiter1Token}`)
      .set('x-workspace-id', workspace1Id)
      .send({
        name: 'get_recruitment_analytics',
        arguments: {},
      });

    expect(res.status).toBe(200);
    const data = res.body.result.data;
    expect(data.totalJobs).toBeGreaterThanOrEqual(1);
    expect(data.totalApplications).toBeGreaterThanOrEqual(1);
    expect(data.funnel).toBeDefined();
  });

  // -----------------------------------------------------------------
  // 11. AUDIT LOGGING VERIFICATION
  // -----------------------------------------------------------------
  it('13. Verifies that every MCP tool execution generated an immutable audit log', async () => {
    const logs = await McpAuditLog.find({
      workspaceId: new mongoose.Types.ObjectId(workspace1Id),
    }).sort({ timestamp: -1 });

    expect(logs.length).toBeGreaterThanOrEqual(6);
    const loggedTools = logs.map((l) => l.toolName);

    expect(loggedTools).toContain('list_jobs');
    expect(loggedTools).toContain('get_job_details');
    expect(loggedTools).toContain('search_candidates');
    expect(loggedTools).toContain('get_screening_results');

    // Confirm audit logs capture execution time and parameters
    expect(logs[0].executionTimeMs).toBeGreaterThanOrEqual(0);
    expect(logs[0].parameters).toBeDefined();
  });
});
