import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { env } from '../config/env.js';
import { User } from '../models/User.model.js';
import { Workspace } from '../models/Workspace.model.js';
import { Membership } from '../models/Membership.model.js';
import { Job } from '../models/Job.model.js';
import { CandidateProfile } from '../models/CandidateProfile.model.js';
import { Application } from '../models/Application.model.js';
import { CandidateEvaluation } from '../models/CandidateEvaluation.model.js';
import { Interview } from '../models/Interview.model.js';
import { Notification } from '../models/Notification.model.js';

let seedingPromise: Promise<void> | null = null;

/**
 * Idempotently seeds an isolated demo workspace, restricted-role demo recruiter,
 * sample jobs, candidates, applications, AI evaluations, interviews, and notifications.
 * Never touches real customer workspaces.
 */
export async function ensureDemoWorkspaceSeeded(): Promise<void> {
  if (!env.DEMO_MODE_ENABLED) return;
  if (seedingPromise) return seedingPromise;

  seedingPromise = (async () => {
    const demoEmail = env.DEMO_RECRUITER_EMAIL.toLowerCase().trim();
    const existingUser = await User.findOne({ email: demoEmail });
    const existingWorkspace = await Workspace.findOne({ slug: 'hireflow-demo' });

    if (existingUser && existingWorkspace) {
      return;
    }

    // 1. Create or reuse Demo Recruiter User (using real bcrypt hashing)
    const passwordHash = await bcrypt.hash(env.DEMO_RECRUITER_PASSWORD, 12);
    const demoUser =
      existingUser ||
      (await User.create({
        email: demoEmail,
        passwordHash,
        name: 'Jordan Taylor',
        role: 'recruiter',
        isEmailVerified: true,
      }));

    // 2. Create or reuse isolated Demo Workspace
    const demoWorkspace =
      existingWorkspace ||
      (await Workspace.create({
        name: 'Hire Flow Demo Workspace',
        slug: 'hireflow-demo',
        companyName: 'Hire Flow Demo Corp',
        ownerId: demoUser._id,
        industry: 'Enterprise Software',
        companySize: '51-200',
        location: 'San Francisco / Remote',
        plan: 'growth',
        billingCycle: 'monthly',
      }));

    if (!demoUser.activeWorkspaceId) {
      demoUser.activeWorkspaceId = demoWorkspace._id;
      await demoUser.save();
    }

    // 3. Assign restricted 'recruiter' membership (blocks owner/admin-only actions)
    const existingMembership = await Membership.findOne({
      workspaceId: demoWorkspace._id,
      userId: demoUser._id,
    });
    if (!existingMembership) {
      await Membership.create({
        workspaceId: demoWorkspace._id,
        userId: demoUser._id,
        role: 'recruiter',
        status: 'active',
        joinedAt: new Date(),
      });
    }

    // Avoid duplicating sample records if jobs already exist in demo workspace
    const existingJobCount = await Job.countDocuments({ workspaceId: demoWorkspace._id });
    if (existingJobCount > 0) {
      return;
    }

    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;

    // 4. Create 3 sample published Job Requisitions
    const [jobEng, jobDesign, jobData] = await Job.create([
      {
        workspaceId: demoWorkspace._id,
        title: 'Senior Full-Stack Engineer',
        slug: 'demo-senior-full-stack-engineer',
        department: 'Engineering',
        description:
          'Build scalable TypeScript, React, and Node.js services powering our enterprise hiring platform.',
        responsibilities: [
          'Architect end-to-end TypeScript web applications and REST APIs',
          'Collaborate with product and design on high-reliability workflows',
        ],
        requiredSkills: ['TypeScript', 'React', 'Node.js', 'MongoDB', 'REST API'],
        preferredSkills: ['Docker', 'AWS', 'Playwright'],
        location: 'Remote',
        isRemote: true,
        workplaceType: 'remote',
        employmentType: 'full-time',
        experienceLevel: 'senior',
        yearsExperience: { min: 5, max: 10 },
        educationLevel: 'bachelor',
        status: 'published',
        publishedAt: new Date(now - 10 * dayMs),
        createdBy: demoUser._id,
        applicationsCount: 3,
      },
      {
        workspaceId: demoWorkspace._id,
        title: 'Staff Product Designer',
        slug: 'demo-staff-product-designer',
        department: 'Design',
        description:
          'Lead enterprise UX systems and design workflows for recruiters and hiring teams.',
        responsibilities: [
          'Own design system architecture and core recruiter workflows',
          'Partner with engineering on accessible, responsive interfaces',
        ],
        requiredSkills: ['Figma', 'Design Systems', 'UX Research', 'Prototyping'],
        preferredSkills: ['React', 'Tailwind CSS'],
        location: 'Hybrid — Bengaluru',
        isRemote: false,
        workplaceType: 'hybrid',
        employmentType: 'full-time',
        experienceLevel: 'lead',
        yearsExperience: { min: 6 },
        educationLevel: 'bachelor',
        status: 'published',
        publishedAt: new Date(now - 7 * dayMs),
        createdBy: demoUser._id,
        applicationsCount: 1,
      },
      {
        workspaceId: demoWorkspace._id,
        title: 'Data Platform Engineer',
        slug: 'demo-data-platform-engineer',
        department: 'Data',
        description:
          'Design reliable analytics pipelines and document ingestion workflows in Python and Node.js.',
        responsibilities: [
          'Maintain high-throughput resume parsing and analytics aggregations',
          'Ensure data quality and observability across pipelines',
        ],
        requiredSkills: ['Python', 'SQL', 'MongoDB', 'ETL', 'Docker'],
        preferredSkills: ['FastAPI', 'Kubernetes'],
        location: 'Remote',
        isRemote: true,
        workplaceType: 'remote',
        employmentType: 'full-time',
        experienceLevel: 'mid',
        yearsExperience: { min: 3 },
        educationLevel: 'bachelor',
        status: 'published',
        publishedAt: new Date(now - 5 * dayMs),
        createdBy: demoUser._id,
        applicationsCount: 1,
      },
    ]);

    // 5. Create 5 isolated demo candidate users, profiles, applications, and AI evaluations
    const candidatePasswordHash = await bcrypt.hash(crypto.randomBytes(16).toString('hex'), 10);
    const sampleCandidates = [
      {
        name: 'Elena Vance',
        email: 'elena.vance.demo@example.com',
        job: jobEng,
        status: 'interview' as const,
        aiScore: 92,
        daysAgo: 6,
        skills: ['TypeScript', 'React', 'Node.js', 'MongoDB', 'AWS', 'Docker'],
        missing: [],
        rec: 'strong_match' as const,
        summary: '6+ years building distributed TypeScript & React SaaS platforms with MongoDB.',
      },
      {
        name: 'Marcus Chen',
        email: 'marcus.chen.demo@example.com',
        job: jobEng,
        status: 'shortlisted' as const,
        aiScore: 86,
        daysAgo: 4,
        skills: ['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'REST API'],
        missing: ['MongoDB'],
        rec: 'strong_match' as const,
        summary: 'Strong full-stack background in React and Node.js; SQL-heavy experience.',
      },
      {
        name: 'Sophia Lindqvist',
        email: 'sophia.lindqvist.demo@example.com',
        job: jobDesign,
        status: 'selected' as const,
        aiScore: 94,
        daysAgo: 5,
        skills: ['Figma', 'Design Systems', 'UX Research', 'Prototyping', 'Tailwind CSS'],
        missing: [],
        rec: 'strong_match' as const,
        summary: 'Led enterprise B2B design systems for 7 years with measurable usability gains.',
      },
      {
        name: 'Aarav Mehta',
        email: 'aarav.mehta.demo@example.com',
        job: jobData,
        status: 'screening' as const,
        aiScore: 81,
        daysAgo: 2,
        skills: ['Python', 'SQL', 'MongoDB', 'Docker', 'FastAPI'],
        missing: ['ETL'],
        rec: 'potential_match' as const,
        summary: 'Solid Python and MongoDB backend engineer transitioning into data engineering.',
      },
      {
        name: 'Priya Nair',
        email: 'priya.nair.demo@example.com',
        job: jobEng,
        status: 'applied' as const,
        aiScore: 74,
        daysAgo: 1,
        skills: ['React', 'JavaScript', 'Node.js', 'REST API'],
        missing: ['TypeScript', 'MongoDB'],
        rec: 'potential_match' as const,
        summary: '3 years of React and Express experience; strong frontend fundamentals.',
      },
    ];

    const createdApps: Array<{ app: any; cand: (typeof sampleCandidates)[number]; user: any }> = [];

    for (const c of sampleCandidates) {
      let candUser = await User.findOne({ email: c.email });
      if (!candUser) {
        candUser = await User.create({
          email: c.email,
          passwordHash: candidatePasswordHash,
          name: c.name,
          role: 'applicant',
          isEmailVerified: true,
        });
      }

      const existingProfile = await CandidateProfile.findOne({ userId: candUser._id });
      if (!existingProfile) {
        await CandidateProfile.create({
          userId: candUser._id,
          headline: `${c.job.title} Candidate`,
          summary: c.summary,
          location: c.job.location,
          skills: c.skills,
        });
      }

      const submittedAt = new Date(now - c.daysAgo * dayMs);
      const app = await Application.create({
        jobId: c.job._id,
        workspaceId: demoWorkspace._id,
        candidateId: candUser._id,
        candidateName: c.name,
        candidateEmail: c.email,
        resumeUrl: '/uploads/demo-resume.pdf',
        resumeFilename: `${c.name.toLowerCase().replace(/\s+/g, '-')}-resume.pdf`,
        status: c.status,
        aiScore: c.aiScore,
        submittedAt,
        timeline: [
          {
            action: 'application_submitted',
            details: `Applied to ${c.job.title}`,
            timestamp: submittedAt,
          },
        ],
      });

      await CandidateEvaluation.create({
        applicationId: app._id,
        jobId: c.job._id,
        workspaceId: demoWorkspace._id,
        candidateId: candUser._id,
        status: 'completed',
        overallScore: c.aiScore,
        recommendation: c.rec,
        summary: c.summary,
        criteriaScores: {
          skills: {
            score: c.aiScore,
            weight: 35,
            rationale: `Matched ${c.skills.slice(0, 3).join(', ')}`,
            evidence: c.skills,
          },
          experience: {
            score: Math.max(70, c.aiScore - 4),
            weight: 25,
            rationale: c.summary,
            evidence: [c.summary],
          },
          education: {
            score: 88,
            weight: 10,
            rationale: 'Meets degree requirement',
            evidence: ['Relevant academic background'],
          },
          projects: {
            score: Math.max(72, c.aiScore - 2),
            weight: 20,
            rationale: 'Relevant production projects',
            evidence: ['Production system delivery'],
          },
          preferredSkills: {
            score: 80,
            weight: 10,
            rationale: 'Strong complementary tooling',
            evidence: c.skills.slice(0, 2),
          },
        },
        strengths: [c.summary],
        missingRequirements: c.missing,
        evidence: [
          {
            criterion: 'Core Skills',
            quoteOrFact: `Demonstrated experience with ${c.skills.join(', ')}`,
          },
        ],
      });

      createdApps.push({ app, cand: c, user: candUser });
    }

    // 6. Create 2 upcoming demo Interviews
    const elenaEntry = createdApps[0];
    const marcusEntry = createdApps[1];
    await Interview.create([
      {
        applicationId: elenaEntry.app._id,
        jobId: elenaEntry.cand.job._id,
        candidateId: elenaEntry.user._id,
        workspaceId: demoWorkspace._id,
        title: 'Technical Architecture Round — Elena Vance',
        roundType: 'technical',
        status: 'scheduled',
        scheduledAt: new Date(now + 2 * dayMs),
        durationMinutes: 45,
        meetingLink: 'https://meet.google.com/demo-hireflow-01',
        location: 'Google Meet',
        interviewers: [
          {
            userId: demoUser._id,
            name: demoUser.name,
            email: demoUser.email,
          },
        ],
      },
      {
        applicationId: marcusEntry.app._id,
        jobId: marcusEntry.cand.job._id,
        candidateId: marcusEntry.user._id,
        workspaceId: demoWorkspace._id,
        title: 'Hiring Manager Screen — Marcus Chen',
        roundType: 'screening',
        status: 'scheduled',
        scheduledAt: new Date(now + 3 * dayMs),
        durationMinutes: 30,
        meetingLink: 'https://meet.google.com/demo-hireflow-02',
        location: 'Google Meet',
        interviewers: [
          {
            userId: demoUser._id,
            name: demoUser.name,
            email: demoUser.email,
          },
        ],
      },
    ]);

    // 7. Create 3 demo Notifications for Activity Timeline
    await Notification.create([
      {
        userId: demoUser._id,
        workspaceId: demoWorkspace._id,
        type: 'interview_invitation',
        title: 'Interview scheduled with Elena Vance',
        message: 'Technical Architecture Round scheduled for Senior Full-Stack Engineer.',
        link: '/recruiter/interviews',
        read: false,
      },
      {
        userId: demoUser._id,
        workspaceId: demoWorkspace._id,
        type: 'shortlist_notification',
        title: 'Marcus Chen shortlisted (86% AI Fit)',
        message: 'Candidate met core screening criteria for Senior Full-Stack Engineer.',
        link: '/recruiter/candidates',
        read: false,
      },
      {
        userId: demoUser._id,
        workspaceId: demoWorkspace._id,
        type: 'application_confirmation',
        title: 'New application from Priya Nair',
        message: 'Submitted resume for Senior Full-Stack Engineer.',
        link: '/recruiter/applications',
        read: true,
      },
    ]);
  })().finally(() => {
    seedingPromise = null;
  });

  return seedingPromise;
}
