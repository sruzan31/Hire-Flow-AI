import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';

describe('Phase 8: Interview Management & Notification Systems Integration Tests', () => {
  const app = createApp();

  beforeAll(async () => {
    await connectDB();
  });

  afterAll(async () => {
    await disconnectDB();
  });

  // Test state variables
  let recruiterToken = '';
  let recruiterUserId = '';
  let recruiterEmail = 'alex.hiring@acmecorp.com';
  let workspaceId = '';

  let foreignRecruiterToken = '';
  let foreignWorkspaceId = '';

  let applicantToken = '';
  let applicantUserId = '';
  let applicantEmail = 'candidate.jordan@gmail.com';

  let jobId = '';
  let applicationId = '';
  let interviewId = '';
  let candidateNotificationId = '';

  it('1. Setup recruiter, applicant, published job, and candidate application', async () => {
    // 1a. Register primary recruiter
    const recRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Alex Hiring',
        email: recruiterEmail,
        password: 'Password123!',
        role: 'recruiter',
        companyName: 'Acme Cloud Systems',
      });
    expect(recRes.status).toBe(201);
    recruiterToken = recRes.body.data.accessToken;
    recruiterUserId = recRes.body.data.user.id;
    workspaceId = recRes.body.data.workspace.id || recRes.body.data.workspace._id;

    // 1b. Register foreign recruiter for workspace isolation test
    const foreignRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Foreign Recruiter',
        email: 'foreign@othercorp.io',
        password: 'Password123!',
        role: 'recruiter',
        companyName: 'OtherCorp Ltd',
      });
    expect(foreignRes.status).toBe(201);
    foreignRecruiterToken = foreignRes.body.data.accessToken;
    foreignWorkspaceId = foreignRes.body.data.workspace.id || foreignRes.body.data.workspace._id;

    // 1c. Register applicant
    const appRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Jordan Lee',
        email: applicantEmail,
        password: 'Password123!',
        role: 'applicant',
      });
    expect(appRes.status).toBe(201);
    applicantToken = appRes.body.data.accessToken;
    applicantUserId = appRes.body.data.user.id;

    // 1d. Create and publish a job
    const jobRes = await request(app)
      .post('/api/jobs')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({
        title: 'Senior Distributed Systems Architect',
        department: 'Engineering',
        description: 'Design and operate planet-scale low-latency stream architectures.',
        requiredSkills: ['Rust', 'Distributed Systems', 'Kafka', 'Kubernetes'],
        location: 'Remote',
      });
    expect(jobRes.status).toBe(201);
    jobId = jobRes.body.data.job._id;

    await request(app)
      .patch(`/api/jobs/${jobId}/status`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({ status: 'published' });

    // 1e. Candidate applies for the job
    const applyRes = await request(app)
      .post('/api/applications/submit')
      .set('Authorization', `Bearer ${applicantToken}`)
      .send({
        jobId,
        candidateName: 'Jordan Lee',
        candidateEmail: applicantEmail,
        candidatePhone: '+1 415 555 2671',
        resumeUrl: '/uploads/resumes/jordan-lee.pdf',
        resumeFilename: 'jordan-lee.pdf',
        skills: ['Rust', 'Distributed Systems', 'Kafka', 'Kubernetes'],
        experienceYears: 7,
      });
    expect(applyRes.status).toBe(201);
    applicationId = applyRes.body.data.applicationId;
    expect(applicationId).toBeDefined();
  });

  it('2. Schedule an interview with interviewers, duration, instructions, and verify link generation', async () => {
    const scheduledTime = new Date(Date.now() + 86400000 * 2).toISOString(); // 2 days from now

    const scheduleRes = await request(app)
      .post('/api/interviews/schedule')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({
        applicationId,
        jobId,
        candidateId: applicantUserId,
        title: 'Technical Architecture Deep Dive',
        roundType: 'technical',
        scheduledAt: scheduledTime,
        durationMinutes: 60,
        instructions: 'Please bring a diagramming tool of choice to discuss system trade-offs.',
        interviewers: [
          {
            userId: recruiterUserId,
            name: 'Alex Hiring',
            email: recruiterEmail,
          },
        ],
      });

    expect(scheduleRes.status).toBe(201);
    expect(scheduleRes.body.success).toBe(true);

    const interview = scheduleRes.body.data;
    expect(interview).toBeDefined();
    expect(interview.title).toBe('Technical Architecture Deep Dive');
    expect(interview.roundType).toBe('technical');
    expect(interview.status).toBe('scheduled');
    expect(interview.candidateResponse).toBe('pending');
    expect(interview.meetingLink).toMatch(/^https:\/\/meet\.google\.com\//);
    expect(interview.durationMinutes).toBe(60);
    expect(interview.interviewers).toHaveLength(1);

    interviewId = interview._id;
  });

  it('3. Verify candidate received in-app notification with email delivery state', async () => {
    const notifsRes = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${applicantToken}`);

    expect(notifsRes.status).toBe(200);
    expect(notifsRes.body.success).toBe(true);
    const notifs = notifsRes.body.data.notifications;
    expect(notifs.length).toBeGreaterThanOrEqual(1);

    // Look for interview invitation notification
    const inviteNotif = notifs.find((n: any) => n.type === 'interview_invitation');
    expect(inviteNotif).toBeDefined();
    expect(inviteNotif.title).toContain('Interview Invitation');
    expect(inviteNotif.read).toBe(false);
    expect(inviteNotif.emailDelivery).toBeDefined();
    expect(inviteNotif.emailDelivery.attempted).toBe(true);

    candidateNotificationId = inviteNotif._id;
  });

  it('4. Reschedule interview and verify date/time update & notification', async () => {
    const newScheduledTime = new Date(Date.now() + 86400000 * 3).toISOString(); // 3 days from now

    const reschedRes = await request(app)
      .patch(`/api/interviews/${interviewId}/reschedule`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({
        scheduledAt: newScheduledTime,
        durationMinutes: 90,
        instructions: 'Updated: Extended to 90 minutes to include code review.',
      });

    expect(reschedRes.status).toBe(200);
    expect(reschedRes.body.success).toBe(true);

    const updated = reschedRes.body.data;
    expect(updated.status).toBe('rescheduled');
    expect(updated.durationMinutes).toBe(90);
    expect(updated.candidateResponse).toBe('pending'); // Reset so candidate can re-confirm

    // Verify candidate received rescheduled notification
    const notifsRes = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${applicantToken}`);
    const reschedNotif = notifsRes.body.data.notifications.find(
      (n: any) => n.type === 'interview_rescheduled'
    );
    expect(reschedNotif).toBeDefined();
    expect(reschedNotif.title).toContain('Rescheduled');
  });

  it('5. Candidate views their interviews and responds (Accept Invitation)', async () => {
    // 5a. Candidate lists their personal interviews
    const myInterviewsRes = await request(app)
      .get('/api/interviews/candidate/my')
      .set('Authorization', `Bearer ${applicantToken}`);

    expect(myInterviewsRes.status).toBe(200);
    expect(myInterviewsRes.body.data).toBeInstanceOf(Array);
    expect(myInterviewsRes.body.data.length).toBe(1);
    expect(myInterviewsRes.body.data[0]._id).toBe(interviewId);

    // 5b. Candidate accepts the interview
    const respondRes = await request(app)
      .patch(`/api/interviews/${interviewId}/respond`)
      .set('Authorization', `Bearer ${applicantToken}`)
      .send({
        response: 'accepted',
        note: 'Looking forward to meeting the team!',
      });

    expect(respondRes.status).toBe(200);
    expect(respondRes.body.success).toBe(true);
    expect(respondRes.body.data.candidateResponse).toBe('accepted');
    expect(respondRes.body.data.candidateResponseNote).toBe(
      'Looking forward to meeting the team!'
    );
  });

  it('6. Recruiter queries workspace interviews with filtering', async () => {
    const listRes = await request(app)
      .get('/api/interviews')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .query({ jobId });

    expect(listRes.status).toBe(200);
    expect(listRes.body.data).toBeInstanceOf(Array);
    expect(listRes.body.data.length).toBe(1);
    expect(listRes.body.data[0]._id).toBe(interviewId);
  });

  it('7. Submit interviewer feedback with ratings, strengths, concerns, and recommendation', async () => {
    const feedbackRes = await request(app)
      .post(`/api/interviews/${interviewId}/feedback`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({
        ratings: {
          technicalSkills: 5,
          communication: 4,
          roleSuitability: 5,
        },
        strengths: ['Exceptional distributed systems intuition', 'Deep Kafka partitioning experience'],
        concerns: ['Prefers remote-first over hybrid syncs'],
        writtenFeedback:
          'Jordan articulated clean consensus boundaries and demonstrated solid architectural principles under pressure.',
        recommendation: 'strong_hire',
      });

    expect(feedbackRes.status).toBe(200);
    expect(feedbackRes.body.success).toBe(true);

    const interview = feedbackRes.body.data;
    expect(interview.feedback).toHaveLength(1);
    expect(interview.feedback[0].recommendation).toBe('strong_hire');
    expect(interview.feedback[0].ratings.technicalSkills).toBe(5);
    expect(interview.feedback[0].strengths).toContain('Exceptional distributed systems intuition');
  });

  it('8. Record final interview outcome (Passed) and advance application status', async () => {
    const outcomeRes = await request(app)
      .patch(`/api/interviews/${interviewId}/outcome`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({
        outcome: 'passed',
        note: 'Unanimous hire recommendation from technical panel.',
      });

    expect(outcomeRes.status).toBe(200);
    expect(outcomeRes.body.success).toBe(true);
    expect(outcomeRes.body.data.status).toBe('completed');
    expect(outcomeRes.body.data.finalOutcome).toBe('passed');

    // Verify candidate received selection / advance notification
    const notifsRes = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${applicantToken}`);
    const selectNotif = notifsRes.body.data.notifications.find(
      (n: any) => n.type === 'selection_notification'
    );
    expect(selectNotif).toBeDefined();
    expect(selectNotif.title).toContain('Congratulations');
  });

  it('9. Schedule a second interview and cancel it with reason', async () => {
    // Schedule behavioral round
    const sched2Res = await request(app)
      .post('/api/interviews/schedule')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({
        applicationId,
        jobId,
        candidateId: applicantUserId,
        title: 'Executive Culture Fit',
        roundType: 'executive',
        scheduledAt: new Date(Date.now() + 86400000 * 5).toISOString(),
        durationMinutes: 45,
        interviewers: [
          {
            userId: recruiterUserId,
            name: 'Alex Hiring',
            email: recruiterEmail,
          },
        ],
      });

    expect(sched2Res.status).toBe(201);
    const round2Id = sched2Res.body.data._id;

    // Cancel behavioral round
    const cancelRes = await request(app)
      .patch(`/api/interviews/${round2Id}/cancel`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .set('x-workspace-id', workspaceId)
      .send({
        reason: 'Candidate fast-tracked directly to offer stage after technical excellence.',
      });

    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.status).toBe('cancelled');
    expect(cancelRes.body.data.cancellationReason).toContain('Candidate fast-tracked');

    // Verify candidate received cancellation notification
    const notifsRes = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${applicantToken}`);
    const cancelNotif = notifsRes.body.data.notifications.find(
      (n: any) => n.type === 'interview_cancelled'
    );
    expect(cancelNotif).toBeDefined();
    expect(cancelNotif.message).toContain('Candidate fast-tracked');
  });

  it('10. In-app notification center: mark as read, mark all read, and unread count', async () => {
    // Check initial unread count
    const unreadRes1 = await request(app)
      .get('/api/notifications/unread-count')
      .set('Authorization', `Bearer ${applicantToken}`);
    expect(unreadRes1.status).toBe(200);
    expect(unreadRes1.body.data.unreadCount).toBeGreaterThan(0);

    // Mark single notification as read
    const markOneRes = await request(app)
      .patch(`/api/notifications/${candidateNotificationId}/read`)
      .set('Authorization', `Bearer ${applicantToken}`);
    expect(markOneRes.status).toBe(200);
    expect(markOneRes.body.data.read).toBe(true);

    // Mark all as read
    const markAllRes = await request(app)
      .patch('/api/notifications/read-all')
      .set('Authorization', `Bearer ${applicantToken}`);
    expect(markAllRes.status).toBe(200);
    expect(markAllRes.body.success).toBe(true);

    // Verify unread count is now 0
    const unreadRes2 = await request(app)
      .get('/api/notifications/unread-count')
      .set('Authorization', `Bearer ${applicantToken}`);
    expect(unreadRes2.status).toBe(200);
    expect(unreadRes2.body.data.unreadCount).toBe(0);
  });

  it('11. Security & RBAC: Applicants cannot access recruiter interview endpoints', async () => {
    const unauthScheduleRes = await request(app)
      .post('/api/interviews/schedule')
      .set('Authorization', `Bearer ${applicantToken}`)
      .send({
        applicationId,
        jobId,
        candidateId: applicantUserId,
        title: 'Hacker Round',
        roundType: 'technical',
        scheduledAt: new Date().toISOString(),
        durationMinutes: 30,
        interviewers: [],
      });

    // Expect 403 Forbidden because applicants are not recruiters
    expect(unauthScheduleRes.status).toBe(403);
  });

  it('12. Workspace Isolation: Recruiter from another workspace cannot access interviews', async () => {
    const crossWorkspaceRes = await request(app)
      .get(`/api/interviews/${interviewId}`)
      .set('Authorization', `Bearer ${foreignRecruiterToken}`)
      .set('x-workspace-id', foreignWorkspaceId);

    // Expect 403 Forbidden because the interview belongs to a different workspace
    expect(crossWorkspaceRes.status).toBe(403);
  });

  it('13. Interviewer Availability: Recruiter checks interviewer calendar availability', async () => {
    const availRes = await request(app)
      .post('/api/interviews/check-availability')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({
        interviewerEmails: [recruiterEmail],
        startTime: new Date(Date.now() + 86400000 * 2).toISOString(),
        durationMinutes: 60,
      });

    expect(availRes.status).toBe(200);
    expect(availRes.body.success).toBe(true);
    expect(availRes.body.data.available).toBe(true);
    expect(availRes.body.data.conflicts).toBeInstanceOf(Array);
  });

  it('14. Notification Email Retry: Recruiter triggers email re-dispatch for notification', async () => {
    const retryRes = await request(app)
      .post(`/api/notifications/${candidateNotificationId}/retry-email`)
      .set('Authorization', `Bearer ${recruiterToken}`);

    expect(retryRes.status).toBe(200);
    expect(retryRes.body.success).toBe(true);
    expect(retryRes.body.data.emailDelivery.attempted).toBe(true);
  });
});
