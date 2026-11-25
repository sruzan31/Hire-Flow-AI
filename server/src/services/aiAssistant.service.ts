import mongoose from 'mongoose';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { Application } from '../models/Application.model.js';
import { Job } from '../models/Job.model.js';
import { CandidateEvaluation } from '../models/CandidateEvaluation.model.js';
import { Interview } from '../models/Interview.model.js';
import { ParsedResume } from '../models/ParsedResume.model.js';
import { AnalyticsService } from './analytics.service.js';

export interface AssistantResponse {
  message: string;
  intent: string;
  data?: any;
  suggestions: string[];
  safetyGuardrailTriggered?: boolean;
}

export class AiAssistantService {
  /**
   * Process a natural language question with strict workspace isolation and read-only safety guardrails.
   */
  public static async processQuery(
    workspaceId: string,
    query: string,
    userName: string = 'Recruiter'
  ): Promise<AssistantResponse> {
    const trimmed = query.trim();
    const lower = trimmed.toLowerCase();
    const wsObjectId = new mongoose.Types.ObjectId(workspaceId);

    // 1. Enforce Write Operation Guardrail
    const prohibitedWriteKeywords = [
      'delete',
      'remove',
      'drop',
      'truncate',
      'update',
      'modify',
      'change status',
      'insert',
      'kill',
      '$where',
      'eval',
    ];

    const hasWriteIntent = prohibitedWriteKeywords.some((word) => {
      const regex = new RegExp(`\\b${word}\\b`, 'i');
      return regex.test(lower);
    });

    if (hasWriteIntent) {
      return {
        message:
          '⚠️ **Write Operation Blocked**: For security and strict compliance, the AI Assistant operates in read-only query mode. It cannot modify candidate records, drop collections, or change application stages directly without explicit recruiter confirmation through standard UI controls.',
        intent: 'write_blocked',
        safetyGuardrailTriggered: true,
        suggestions: [
          'Show candidates for the React developer position',
          'Which candidates have the highest skill match?',
          'How many applications did we receive this month?',
          'Summarize the hiring funnel',
        ],
      };
    }

    // 2. Intent Routing

    // Intent A: Application Volume / Date Range ("How many applications did we receive this month?")
    if (
      lower.includes('how many application') ||
      lower.includes('applications did we receive') ||
      lower.includes('total application') ||
      lower.includes('applications this month') ||
      lower.includes('applications this week')
    ) {
      return await this.handleApplicationVolume(wsObjectId, lower);
    }

    // Intent B: Candidates by Job ("Show candidates for the React developer position")
    if (
      lower.includes('candidate') &&
      (lower.includes(' for ') || lower.includes('position') || lower.includes('role') || lower.includes('job')) &&
      !lower.includes('highest') &&
      !lower.includes('review')
    ) {
      return await this.handleCandidatesByJob(wsObjectId, trimmed);
    }

    // Intent C: Highest skill match candidates ("Which candidates have the highest skill match?")
    if (
      lower.includes('highest skill match') ||
      lower.includes('highest match') ||
      lower.includes('top candidate') ||
      lower.includes('best candidate') ||
      lower.includes('top scoring')
    ) {
      return await this.handleHighestSkillMatch(wsObjectId);
    }

    // Intent D: Awaiting interviews ("How many candidates are awaiting interviews?")
    if (
      lower.includes('awaiting interview') ||
      lower.includes('waiting for interview') ||
      lower.includes('unscheduled interview') ||
      lower.includes('need interview')
    ) {
      return await this.handleAwaitingInterviews(wsObjectId);
    }

    // Intent E: Hiring funnel summary ("Summarize the hiring funnel")
    if (
      lower.includes('hiring funnel') ||
      lower.includes('funnel') ||
      lower.includes('conversion rate') ||
      lower.includes('pipeline summary')
    ) {
      return await this.handleFunnelSummary(wsObjectId.toString());
    }

    // Intent F: Manual review required ("Show applications requiring manual review")
    if (
      lower.includes('manual review') ||
      lower.includes('review required') ||
      lower.includes('unreadable') ||
      lower.includes('corrupted')
    ) {
      return await this.handleManualReview(wsObjectId);
    }

    // Intent G: General Factual Synthesis grounded in workspace database records
    return await this.handleGeneralSynthesis(wsObjectId, trimmed, userName);
  }

  /**
   * Intent A: Handle application volume queries.
   */
  private static async handleApplicationVolume(
    wsObjectId: mongoose.Types.ObjectId,
    lowerQuery: string
  ): Promise<AssistantResponse> {
    const now = new Date();
    let startDate: Date;
    let periodLabel: string;

    if (lowerQuery.includes('this week')) {
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      periodLabel = 'the last 7 days';
    } else if (lowerQuery.includes('today')) {
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      periodLabel = 'today';
    } else {
      // Default to "this month"
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      periodLabel = 'this month';
    }

    const totalApplications = await Application.countDocuments({
      workspaceId: wsObjectId,
      submittedAt: { $gte: startDate },
    });

    const allTimeApplications = await Application.countDocuments({
      workspaceId: wsObjectId,
    });

    const statusBreakdown = await Application.aggregate([
      { $match: { workspaceId: wsObjectId, submittedAt: { $gte: startDate } } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    const breakdownText = statusBreakdown
      .map((s) => `• **${s._id}**: ${s.count}`)
      .join('\n');

    return {
      message: `📊 **Application Volume Report**\n\nWe have received **${totalApplications} applications** ${periodLabel} (out of **${allTimeApplications} total** all-time applications).\n\n${
        statusBreakdown.length > 0 ? `**Breakdown by status:**\n${breakdownText}` : ''
      }`,
      intent: 'application_volume',
      data: {
        period: periodLabel,
        countInPeriod: totalApplications,
        allTimeCount: allTimeApplications,
        breakdown: statusBreakdown,
      },
      suggestions: [
        'Which candidates have the highest skill match?',
        'Show candidates for the React developer position',
        'Summarize the hiring funnel',
        'How many candidates are awaiting interviews?',
      ],
    };
  }

  /**
   * Intent B: Find candidates for a specific position.
   */
  private static async handleCandidatesByJob(
    wsObjectId: mongoose.Types.ObjectId,
    rawQuery: string
  ): Promise<AssistantResponse> {
    // Extract search keywords from query (stripping words like "show", "candidates", "for", "the", "position")
    const cleanKeywords = rawQuery
      .replace(/show|list|get|find|candidates?|for|the|position|developer|role|engineer/gi, '')
      .trim();

    // Find matching jobs in this workspace
    let job = await Job.findOne({
      workspaceId: wsObjectId,
      title: { $regex: cleanKeywords || '.*', $options: 'i' },
    });

    if (!job) {
      // Fallback: pick any published or first job
      job = await Job.findOne({ workspaceId: wsObjectId }).sort({ createdAt: -1 });
    }

    if (!job) {
      return {
        message: 'No matching job openings were found in your workspace.',
        intent: 'candidates_by_job',
        data: [],
        suggestions: ['Summarize the hiring funnel', 'How many applications did we receive this month?'],
      };
    }

    const applications = await Application.find({
      workspaceId: wsObjectId,
      jobId: job._id,
    })
      .select('candidateName candidateEmail skills status aiScore aiRecommendation submittedAt')
      .sort({ aiScore: -1, submittedAt: -1 })
      .limit(10)
      .lean();

    if (applications.length === 0) {
      return {
        message: `Found position **"${job.title}"** (${job.department}), but there are currently **0 applications** submitted for this role.`,
        intent: 'candidates_by_job',
        data: { jobTitle: job.title, candidates: [] },
        suggestions: ['How many applications did we receive this month?', 'Summarize the hiring funnel'],
      };
    }

    const candidateLines = applications.map(
      (app, idx) =>
        `${idx + 1}. **${app.candidateName}** — Status: \`${app.status}\` | AI Match: **${
          app.aiScore !== undefined ? `${app.aiScore}%` : 'Pending'
        }** | Skills: ${app.skills?.slice(0, 4).join(', ') || 'N/A'}`
    );

    return {
      message: `🎯 Candidates for **${job.title}** (${job.department}):\n\nFound **${
        applications.length
      } candidate${applications.length > 1 ? 's' : ''}**:\n\n${candidateLines.join('\n')}`,
      intent: 'candidates_by_job',
      data: {
        jobTitle: job.title,
        jobId: job._id,
        candidates: applications,
      },
      suggestions: [
        'Which candidates have the highest skill match?',
        'How many candidates are awaiting interviews?',
        'Summarize the hiring funnel',
      ],
    };
  }

  /**
   * Intent C: Find top candidates with highest skill matches.
   */
  private static async handleHighestSkillMatch(
    wsObjectId: mongoose.Types.ObjectId
  ): Promise<AssistantResponse> {
    const topEvals = await CandidateEvaluation.find({
      workspaceId: wsObjectId,
      status: 'completed',
    })
      .populate('applicationId', 'candidateName candidateEmail candidatePhone status skills')
      .populate('jobId', 'title department')
      .sort({ overallScore: -1 })
      .limit(5)
      .lean();

    if (topEvals.length === 0) {
      // Fallback: check applications directly
      const topApps = await Application.find({ workspaceId: wsObjectId })
        .populate('jobId', 'title')
        .sort({ aiScore: -1 })
        .limit(5)
        .lean();

      if (topApps.length === 0) {
        return {
          message:
            'No candidate screening evaluations are available yet. Upload resumes or trigger AI screening from the AI Screening tab to calculate skill matches.',
          intent: 'highest_skill_match',
          data: [],
          suggestions: ['How many applications did we receive this month?', 'Summarize the hiring funnel'],
        };
      }

      const list = topApps.map(
        (a, i) =>
          `${i + 1}. **${a.candidateName}** — Score: **${a.aiScore || 0}%** (${
            (a.jobId as any)?.title || 'Role'
          }) | Skills: ${a.skills?.slice(0, 4).join(', ')}`
      );

      return {
        message: `🏆 **Top Candidates by Skill Match**:\n\n${list.join('\n')}`,
        intent: 'highest_skill_match',
        data: topApps,
        suggestions: ['How many candidates are awaiting interviews?', 'Summarize the hiring funnel'],
      };
    }

    const lines = topEvals.map((ev, i) => {
      const app = ev.applicationId as any;
      const job = ev.jobId as any;
      const rec = ev.recommendation?.replace('_', ' ').toUpperCase();
      return `${i + 1}. **${app?.candidateName || 'Candidate'}** — **${ev.overallScore}% Match** (\`${rec}\`)\n   • Position: *${job?.title || 'Job'}*\n   • Top Strengths: ${ev.strengths?.slice(0, 2).join('; ') || 'Verified competencies'}`;
    });

    return {
      message: `🏆 **Candidates with Highest Skill Match**:\n\n${lines.join('\n\n')}`,
      intent: 'highest_skill_match',
      data: topEvals,
      suggestions: [
        'How many candidates are awaiting interviews?',
        'Show candidates for the React developer position',
        'Summarize the hiring funnel',
      ],
    };
  }

  /**
   * Intent D: Candidates awaiting interviews.
   */
  private static async handleAwaitingInterviews(
    wsObjectId: mongoose.Types.ObjectId
  ): Promise<AssistantResponse> {
    // Candidates in 'interview' or 'shortlisted' stage
    const candidates = await Application.find({
      workspaceId: wsObjectId,
      status: { $in: ['interview', 'shortlisted'] },
    })
      .populate('jobId', 'title department')
      .select('candidateName candidateEmail status aiScore submittedAt')
      .sort({ submittedAt: -1 })
      .lean();

    // Check which of these have upcoming scheduled interviews
    const appIds = candidates.map((c) => c._id);
    const existingInterviews = await Interview.find({
      workspaceId: wsObjectId,
      applicationId: { $in: appIds },
      status: { $in: ['scheduled', 'rescheduled'] },
    }).select('applicationId scheduledAt');

    const interviewedAppIds = new Set(
      existingInterviews.map((i) => i.applicationId.toString())
    );

    const awaiting = candidates.filter((c) => !interviewedAppIds.has(c._id.toString()));

    if (awaiting.length === 0) {
      return {
        message: `📅 All candidates currently in the interview pipeline have active interviews scheduled. There are **0 candidates awaiting interview coordination**.`,
        intent: 'awaiting_interviews',
        data: [],
        suggestions: ['Summarize the hiring funnel', 'Which candidates have the highest skill match?'],
      };
    }

    const lines = awaiting.map((a, i) => {
      const job = a.jobId as any;
      return `${i + 1}. **${a.candidateName}** (${a.candidateEmail}) — Position: *${
        job?.title || 'Role'
      }* | Stage: \`${a.status}\` | Match: ${a.aiScore ? `${a.aiScore}%` : 'Reviewed'}`;
    });

    return {
      message: `📅 There are **${awaiting.length} candidate${
        awaiting.length > 1 ? 's' : ''
      } awaiting interview scheduling**:\n\n${lines.join('\n')}\n\nYou can schedule their interviews directly from the **Interviews** or **Pipeline** tabs.`,
      intent: 'awaiting_interviews',
      data: awaiting,
      suggestions: [
        'Which candidates have the highest skill match?',
        'Summarize the hiring funnel',
        'How many applications did we receive this month?',
      ],
    };
  }

  /**
   * Intent E: Hiring funnel summary.
   */
  private static async handleFunnelSummary(workspaceId: string): Promise<AssistantResponse> {
    const funnel = await AnalyticsService.getHiringFunnel(workspaceId);
    const timeToHire = await AnalyticsService.getTimeToHireMetrics(workspaceId);

    const funnelLines = funnel.map(
      (f) =>
        `• **${f.label}**: **${f.count}** candidates (${f.conversionFromPrevious}% conversion from previous stage, ${f.dropOffCount} drop-offs)`
    );

    const totalApplied = funnel[0]?.count || 0;
    const totalHired = funnel[funnel.length - 1]?.count || 0;
    const overallRate = totalApplied > 0 ? Math.round((totalHired / totalApplied) * 1000) / 10 : 0;

    return {
      message: `📈 **Hiring Funnel & Conversion Summary**:\n\n${funnelLines.join(
        '\n'
      )}\n\n**Key Takeaways:**\n• Overall Application-to-Hire Rate: **${overallRate}%**\n• Average Time-to-Hire: **${
        timeToHire.averageTimeToHireDays
      } days** across ${timeToHire.totalHiredCount} hires.`,
      intent: 'funnel_summary',
      data: { funnel, timeToHire },
      suggestions: [
        'Which candidates have the highest skill match?',
        'How many candidates are awaiting interviews?',
        'Show applications requiring manual review',
      ],
    };
  }

  /**
   * Intent F: Candidates requiring manual review.
   */
  private static async handleManualReview(
    wsObjectId: mongoose.Types.ObjectId
  ): Promise<AssistantResponse> {
    // 1. Evaluations flagged for manual review
    const manualEvals = await CandidateEvaluation.find({
      workspaceId: wsObjectId,
      recommendation: 'manual_review_required',
    })
      .populate('applicationId', 'candidateName candidateEmail skills')
      .populate('jobId', 'title')
      .lean();

    // 2. Parsed resumes flagged for manual review
    const manualResumes = await ParsedResume.find({
      workspaceId: wsObjectId,
      status: 'manual_review_required',
    })
      .populate('applicationId', 'candidateName candidateEmail')
      .lean();

    const candidateNames = new Set<string>();
    const items: string[] = [];

    for (const ev of manualEvals) {
      const app = ev.applicationId as any;
      const job = ev.jobId as any;
      if (app?.candidateName && !candidateNames.has(app.candidateName)) {
        candidateNames.add(app.candidateName);
        items.push(
          `• **${app.candidateName}** (${job?.title || 'Position'}) — Evaluation Ambiguity: *${
            ev.uncertainties?.[0] || 'Uncertain qualifications requiring human discretion'
          }*`
        );
      }
    }

    for (const r of manualResumes) {
      const app = r.applicationId as any;
      const name = app?.candidateName || r.originalFilename;
      if (!candidateNames.has(name)) {
        candidateNames.add(name);
        items.push(`• **${name}** — Resume Parsing Flag: *${r.statusMessage || 'Scanned or unstructured format'}*`);
      }
    }

    if (items.length === 0) {
      return {
        message: '✅ **No Manual Reviews Needed**: All candidate resumes have been parsed cleanly, and no evaluations are currently flagged as requiring human clarification.',
        intent: 'manual_review',
        data: [],
        suggestions: [
          'Which candidates have the highest skill match?',
          'Summarize the hiring funnel',
          'How many applications did we receive this month?',
        ],
      };
    }

    return {
      message: `⚠️ **Applications Requiring Manual Review** (${items.length} candidates):\n\n${items.join(
        '\n'
      )}\n\nPlease review these candidates in the **Candidates** or **AI Screening** tabs to confirm qualifications.`,
      intent: 'manual_review',
      data: { manualEvals, manualResumes },
      suggestions: [
        'Which candidates have the highest skill match?',
        'How many candidates are awaiting interviews?',
        'Summarize the hiring funnel',
      ],
    };
  }

  /**
   * Intent G: General Factual Synthesis grounded in workspace database records.
   */
  private static async handleGeneralSynthesis(
    wsObjectId: mongoose.Types.ObjectId,
    query: string,
    userName: string
  ): Promise<AssistantResponse> {
    // Retrieve workspace facts for grounded context
    const jobs = await Job.find({ workspaceId: wsObjectId })
      .select('title department status location')
      .lean();
    const appCount = await Application.countDocuments({ workspaceId: wsObjectId });
    const interviewCount = await Interview.countDocuments({ workspaceId: wsObjectId });

    const contextText = `
Workspace Facts:
- Total Jobs: ${jobs.length} (Titles: ${jobs.map((j) => j.title).join(', ')})
- Total Applications: ${appCount}
- Scheduled Interviews: ${interviewCount}
User: ${userName}
Recruiter Question: "${query}"
`;

    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) {
      try {
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({
          model: 'gemini-1.5-flash',
          generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 500,
          },
        });

        const prompt = `You are HireFlow AI Assistant, an enterprise recruitment copilot.
Answer the recruiter's question using ONLY the provided verified workspace facts.
Strict rules:
1. Never fabricate or hallucinate candidate names, scores, or jobs not in the facts.
2. Keep the answer concise, actionable, and formatted in clean Markdown.
3. If the answer cannot be determined from the facts, state clearly what data is present.

${contextText}`;

        const result = await model.generateContent(prompt);
        const text = result.response.text();

        return {
          message: text,
          intent: 'general_query',
          data: { totalJobs: jobs.length, totalApplications: appCount },
          suggestions: [
            'How many applications did we receive this month?',
            'Which candidates have the highest skill match?',
            'Summarize the hiring funnel',
          ],
        };
      } catch (err) {
        // Fallback to deterministic factual response
      }
    }

    return {
      message: `Here is a summary of your workspace recruitment activity:\n\n• **Active Openings**: ${jobs.length} job(s) (${jobs.map((j) => j.title).slice(0, 3).join(', ')}${jobs.length > 3 ? '...' : ''})\n• **Total Applications**: ${appCount}\n• **Total Interviews**: ${interviewCount}\n\nAsk me specific questions like *"Which candidates have the highest skill match?"* or *"Summarize the hiring funnel"* to explore deeper insights!`,
      intent: 'general_query',
      data: { totalJobs: jobs.length, totalApplications: appCount },
      suggestions: [
        'How many applications did we receive this month?',
        'Which candidates have the highest skill match?',
        'Summarize the hiring funnel',
      ],
    };
  }
}
