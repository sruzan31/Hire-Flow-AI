import mongoose from 'mongoose';
import { Job } from '../models/Job.model.js';
import { Application } from '../models/Application.model.js';
import { CandidateEvaluation } from '../models/CandidateEvaluation.model.js';
import { CandidateProfile } from '../models/CandidateProfile.model.js';
import { AnalyticsService } from '../services/analytics.service.js';
import { McpAuditLog } from '../models/McpAuditLog.model.js';

export interface McpExecutionContext {
  workspaceId: string;
  userId?: string;
  clientType?: string;
  ipAddress?: string;
  userAgent?: string;
}

export interface McpToolResponse {
  success: boolean;
  tool: string;
  data?: any;
  error?: string;
}

/**
 * McpToolService implements the 8 required recruitment data retrieval tools.
 * Rules enforced:
 * 1. Read-only access.
 * 2. Every single query is strictly scoped to the caller's workspaceId.
 * 3. Confidential notes, internal passwords, tokens, and raw resume texts are shielded.
 * 4. Audit log entry recorded on every tool call.
 */
export class McpToolService {
  /**
   * Helper to log MCP audit events
   */
  private static async logAudit(
    context: McpExecutionContext,
    toolName: string,
    parameters: Record<string, any>,
    status: 'success' | 'denied' | 'error',
    executionTimeMs: number,
    errorMessage?: string
  ): Promise<void> {
    try {
      if (mongoose.Types.ObjectId.isValid(context.workspaceId)) {
        await McpAuditLog.create({
          workspaceId: new mongoose.Types.ObjectId(context.workspaceId),
          userId: context.userId && mongoose.Types.ObjectId.isValid(context.userId)
            ? new mongoose.Types.ObjectId(context.userId)
            : undefined,
          clientType: context.clientType || 'mcp_client',
          toolName,
          parameters,
          ipAddress: context.ipAddress || '',
          userAgent: context.userAgent || '',
          status,
          errorMessage,
          executionTimeMs,
          timestamp: new Date(),
        });
      }
    } catch (err) {
      console.warn(`[McpToolService] Failed to write audit log: ${(err as Error).message}`);
    }
  }

  /**
   * 1. list_jobs: Lists active/published jobs for the authorized workspace
   */
  public static async listJobs(
    context: McpExecutionContext,
    params: { status?: string; department?: string; limit?: number } = {}
  ): Promise<McpToolResponse> {
    const start = Date.now();
    try {
      const query: Record<string, any> = {
        workspaceId: new mongoose.Types.ObjectId(context.workspaceId),
      };

      if (params.status) {
        query.status = params.status;
      }
      if (params.department) {
        query.department = new RegExp(params.department, 'i');
      }

      const limit = Math.min(Math.max(params.limit || 20, 1), 100);

      const jobs = await Job.find(query)
        .select('_id title department location type experienceLevel status applicationsCount createdAt')
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean();

      const result = jobs.map((j: any) => ({
        id: j._id.toString(),
        title: j.title,
        department: j.department,
        location: j.location,
        employmentType: j.employmentType || j.type,
        experienceLevel: j.experienceLevel,
        status: j.status,
        applicationsCount: j.applicationsCount,
        createdAt: j.createdAt,
      }));

      await this.logAudit(context, 'list_jobs', params, 'success', Date.now() - start);

      return {
        success: true,
        tool: 'list_jobs',
        data: {
          total: result.length,
          jobs: result,
        },
      };
    } catch (err) {
      const errorMsg = (err as Error).message;
      await this.logAudit(context, 'list_jobs', params, 'error', Date.now() - start, errorMsg);
      return { success: false, tool: 'list_jobs', error: errorMsg };
    }
  }

  /**
   * 2. get_job_details: Get full specification, requirements, and weighted criteria of a job
   */
  public static async getJobDetails(
    context: McpExecutionContext,
    params: { jobId: string }
  ): Promise<McpToolResponse> {
    const start = Date.now();
    try {
      if (!params.jobId || !mongoose.Types.ObjectId.isValid(params.jobId)) {
        throw new Error('Valid jobId parameter is required');
      }

      const job = await Job.findOne({
        _id: new mongoose.Types.ObjectId(params.jobId),
        workspaceId: new mongoose.Types.ObjectId(context.workspaceId),
      }).lean();

      if (!job) {
        await this.logAudit(context, 'get_job_details', params, 'denied', Date.now() - start, 'Job not found in workspace');
        return { success: false, tool: 'get_job_details', error: 'Job opening not found in authorized workspace' };
      }

      await this.logAudit(context, 'get_job_details', params, 'success', Date.now() - start);

      return {
        success: true,
        tool: 'get_job_details',
        data: {
          id: job._id.toString(),
          title: job.title,
          department: job.department,
          location: job.location,
          employmentType: job.employmentType,
          experienceLevel: job.experienceLevel,
          description: job.description,
          responsibilities: job.responsibilities,
          requiredSkills: job.requiredSkills,
          preferredSkills: job.preferredSkills,
          screeningWeights: job.screeningWeights,
          weightedCriteria: (job as any).weightedCriteria || job.screeningWeights,
          pipelineStages: job.pipelineStages,
          applicationsCount: job.applicationsCount,
          status: job.status,
          createdAt: job.createdAt,
        },
      };
    } catch (err) {
      const errorMsg = (err as Error).message;
      await this.logAudit(context, 'get_job_details', params, 'error', Date.now() - start, errorMsg);
      return { success: false, tool: 'get_job_details', error: errorMsg };
    }
  }

  /**
   * 3. search_candidates: Search workspace candidate applications by skills, stage, and job
   */
  public static async searchCandidates(
    context: McpExecutionContext,
    params: {
      jobId?: string;
      skill?: string;
      stage?: string;
      query?: string;
      minExperience?: number;
      limit?: number;
    } = {}
  ): Promise<McpToolResponse> {
    const start = Date.now();
    try {
      const filter: Record<string, any> = {
        workspaceId: new mongoose.Types.ObjectId(context.workspaceId),
      };

      if (params.jobId && mongoose.Types.ObjectId.isValid(params.jobId)) {
        filter.jobId = new mongoose.Types.ObjectId(params.jobId);
      }
      if (params.stage) {
        filter.status = params.stage;
      }
      if (params.skill) {
        filter.skills = new RegExp(params.skill, 'i');
      }
      if (typeof params.minExperience === 'number') {
        filter.experienceYears = { $gte: params.minExperience };
      }
      if (params.query) {
        filter.$or = [
          { candidateName: new RegExp(params.query, 'i') },
          { candidateEmail: new RegExp(params.query, 'i') },
          { skills: new RegExp(params.query, 'i') },
        ];
      }

      const limit = Math.min(Math.max(params.limit || 20, 1), 50);

      // Explicitly project public candidate fields; NEVER select internalNotes or raw text
      const applications = await Application.find(filter)
        .select(
          '_id jobId candidateId candidateName candidateEmail skills experienceYears status submittedAt aiScore aiRecommendation'
        )
        .populate('jobId', 'title department')
        .sort({ submittedAt: -1 })
        .limit(limit)
        .lean();

      const candidates = applications.map((app: any) => ({
        applicationId: app._id.toString(),
        candidateId: app.candidateId?.toString(),
        name: app.candidateName,
        email: app.candidateEmail,
        skills: app.skills || [],
        experienceYears: app.experienceYears,
        stage: app.status,
        jobTitle: app.jobId?.title || 'Unknown',
        jobId: app.jobId?._id?.toString(),
        aiScore: app.aiScore,
        aiRecommendation: app.aiRecommendation,
        submittedAt: app.submittedAt,
      }));

      await this.logAudit(context, 'search_candidates', params, 'success', Date.now() - start);

      return {
        success: true,
        tool: 'search_candidates',
        data: {
          count: candidates.length,
          candidates,
        },
      };
    } catch (err) {
      const errorMsg = (err as Error).message;
      await this.logAudit(context, 'search_candidates', params, 'error', Date.now() - start, errorMsg);
      return { success: false, tool: 'search_candidates', error: errorMsg };
    }
  }

  /**
   * 4. get_candidate_profile: Get candidate profile sanitized for AI client consumption
   */
  public static async getCandidateProfile(
    context: McpExecutionContext,
    params: { candidateId: string }
  ): Promise<McpToolResponse> {
    const start = Date.now();
    try {
      if (!params.candidateId || !mongoose.Types.ObjectId.isValid(params.candidateId)) {
        throw new Error('Valid candidateId parameter is required');
      }

      // Verify that candidate has at least one application in this workspace
      const authorizedApp = await Application.findOne({
        candidateId: new mongoose.Types.ObjectId(params.candidateId),
        workspaceId: new mongoose.Types.ObjectId(context.workspaceId),
      }).lean();

      if (!authorizedApp) {
        await this.logAudit(context, 'get_candidate_profile', params, 'denied', Date.now() - start, 'Candidate not in workspace');
        return {
          success: false,
          tool: 'get_candidate_profile',
          error: 'Candidate profile not found or not associated with authorized workspace',
        };
      }

      const profile = await CandidateProfile.findOne({
        userId: new mongoose.Types.ObjectId(params.candidateId),
      }).lean();

      await this.logAudit(context, 'get_candidate_profile', params, 'success', Date.now() - start);

      return {
        success: true,
        tool: 'get_candidate_profile',
        data: {
          candidateId: params.candidateId,
          name: authorizedApp.candidateName,
          headline: profile?.headline,
          summary: profile?.summary,
          location: profile?.location,
          skills: profile?.skills?.length ? profile.skills : authorizedApp.skills,
          experience: profile?.experience || [],
          education: profile?.education || (authorizedApp.education ? [authorizedApp.education] : []),
          portfolioUrl: profile?.portfolioUrl || authorizedApp.portfolioUrl,
          linkedInUrl: profile?.linkedInUrl || authorizedApp.linkedInUrl,
          gitHubUrl: profile?.gitHubUrl || authorizedApp.gitHubUrl,
        },
      };
    } catch (err) {
      const errorMsg = (err as Error).message;
      await this.logAudit(context, 'get_candidate_profile', params, 'error', Date.now() - start, errorMsg);
      return { success: false, tool: 'get_candidate_profile', error: errorMsg };
    }
  }

  /**
   * 5. get_screening_results: Get structured AI candidate screening scores and strengths
   */
  public static async getScreeningResults(
    context: McpExecutionContext,
    params: { applicationId: string }
  ): Promise<McpToolResponse> {
    const start = Date.now();
    try {
      if (!params.applicationId || !mongoose.Types.ObjectId.isValid(params.applicationId)) {
        throw new Error('Valid applicationId parameter is required');
      }

      const evaluation = await CandidateEvaluation.findOne({
        applicationId: new mongoose.Types.ObjectId(params.applicationId),
        workspaceId: new mongoose.Types.ObjectId(context.workspaceId),
      }).lean();

      if (!evaluation) {
        await this.logAudit(context, 'get_screening_results', params, 'denied', Date.now() - start, 'Evaluation not found');
        return {
          success: false,
          tool: 'get_screening_results',
          error: 'No AI screening evaluation found for this application in authorized workspace',
        };
      }

      await this.logAudit(context, 'get_screening_results', params, 'success', Date.now() - start);

      return {
        success: true,
        tool: 'get_screening_results',
        data: {
          applicationId: params.applicationId,
          jobId: evaluation.jobId.toString(),
          candidateId: evaluation.candidateId.toString(),
          status: evaluation.status,
          overallScore: evaluation.overallScore,
          recommendation: evaluation.recommendation,
          strengths: evaluation.strengths,
          uncertainties: evaluation.uncertainties,
          criteriaScores: evaluation.criteriaScores,
          evaluatedAt: evaluation.createdAt,
        },
      };
    } catch (err) {
      const errorMsg = (err as Error).message;
      await this.logAudit(context, 'get_screening_results', params, 'error', Date.now() - start, errorMsg);
      return { success: false, tool: 'get_screening_results', error: errorMsg };
    }
  }

  /**
   * 6. get_application_status: Get pipeline stage and timeline history for an application
   */
  public static async getApplicationStatus(
    context: McpExecutionContext,
    params: { applicationId: string }
  ): Promise<McpToolResponse> {
    const start = Date.now();
    try {
      if (!params.applicationId || !mongoose.Types.ObjectId.isValid(params.applicationId)) {
        throw new Error('Valid applicationId parameter is required');
      }

      // Security: Strip internalNotes and confidential logs
      const application = await Application.findOne({
        _id: new mongoose.Types.ObjectId(params.applicationId),
        workspaceId: new mongoose.Types.ObjectId(context.workspaceId),
      })
        .select('_id jobId candidateId candidateName candidateEmail status statusTimeline submittedAt updatedAt')
        .populate('jobId', 'title department')
        .lean();

      if (!application) {
        await this.logAudit(context, 'get_application_status', params, 'denied', Date.now() - start, 'Application not found');
        return {
          success: false,
          tool: 'get_application_status',
          error: 'Application not found in authorized workspace',
        };
      }

      await this.logAudit(context, 'get_application_status', params, 'success', Date.now() - start);

      return {
        success: true,
        tool: 'get_application_status',
        data: {
          applicationId: application._id.toString(),
          candidateName: application.candidateName,
          candidateEmail: application.candidateEmail,
          job: {
            id: (application.jobId as any)?._id?.toString(),
            title: (application.jobId as any)?.title,
            department: (application.jobId as any)?.department,
          },
          currentStage: application.status,
          timeline: application.statusTimeline || [],
          submittedAt: application.submittedAt,
          lastUpdated: application.updatedAt,
        },
      };
    } catch (err) {
      const errorMsg = (err as Error).message;
      await this.logAudit(context, 'get_application_status', params, 'error', Date.now() - start, errorMsg);
      return { success: false, tool: 'get_application_status', error: errorMsg };
    }
  }

  /**
   * 7. get_hiring_pipeline: Get aggregate count and candidates per stage for a job
   */
  public static async getHiringPipeline(
    context: McpExecutionContext,
    params: { jobId: string }
  ): Promise<McpToolResponse> {
    const start = Date.now();
    try {
      if (!params.jobId || !mongoose.Types.ObjectId.isValid(params.jobId)) {
        throw new Error('Valid jobId parameter is required');
      }

      const job = await Job.findOne({
        _id: new mongoose.Types.ObjectId(params.jobId),
        workspaceId: new mongoose.Types.ObjectId(context.workspaceId),
      }).lean();

      if (!job) {
        await this.logAudit(context, 'get_hiring_pipeline', params, 'denied', Date.now() - start, 'Job not found');
        return { success: false, tool: 'get_hiring_pipeline', error: 'Job opening not found in authorized workspace' };
      }

      const applications = await Application.find({
        jobId: job._id,
        workspaceId: new mongoose.Types.ObjectId(context.workspaceId),
      })
        .select('_id candidateName candidateEmail status aiScore submittedAt')
        .sort({ submittedAt: -1 })
        .lean();

      const stageCounts: Record<string, number> = {};
      const stagesData: Record<string, any[]> = {};

      for (const app of applications) {
        const stage = app.status;
        stageCounts[stage] = (stageCounts[stage] || 0) + 1;
        if (!stagesData[stage]) stagesData[stage] = [];
        stagesData[stage].push({
          applicationId: app._id.toString(),
          candidateName: app.candidateName,
          candidateEmail: app.candidateEmail,
          aiScore: app.aiScore,
          submittedAt: app.submittedAt,
        });
      }

      await this.logAudit(context, 'get_hiring_pipeline', params, 'success', Date.now() - start);

      return {
        success: true,
        tool: 'get_hiring_pipeline',
        data: {
          jobId: job._id.toString(),
          jobTitle: job.title,
          totalApplications: applications.length,
          stageCounts,
          stages: stagesData,
        },
      };
    } catch (err) {
      const errorMsg = (err as Error).message;
      await this.logAudit(context, 'get_hiring_pipeline', params, 'error', Date.now() - start, errorMsg);
      return { success: false, tool: 'get_hiring_pipeline', error: errorMsg };
    }
  }

  /**
   * 8. get_recruitment_analytics: Workspace recruitment KPIs, funnel conversion, and metrics
   */
  public static async getRecruitmentAnalytics(
    context: McpExecutionContext,
    params: { dateFrom?: string; dateTo?: string; jobId?: string } = {}
  ): Promise<McpToolResponse> {
    const start = Date.now();
    try {
      const filters = {
        dateFrom: params.dateFrom ? new Date(params.dateFrom) : undefined,
        dateTo: params.dateTo ? new Date(params.dateTo) : undefined,
        jobId: params.jobId,
      };

      const overview = await AnalyticsService.getRecruitmentOverview(context.workspaceId, filters);

      await this.logAudit(context, 'get_recruitment_analytics', params, 'success', Date.now() - start);

      return {
        success: true,
        tool: 'get_recruitment_analytics',
        data: {
          totalJobs: overview.totalJobs,
          activeJobs: overview.activeJobs,
          totalApplications: overview.totalApplications,
          shortlistedCandidates: overview.shortlistedCandidates,
          interviewsScheduled: overview.interviewsScheduled,
          selectedCandidates: overview.selectedCandidates,
          rejectedApplications: overview.rejectedApplications,
          applicationConversionRate: overview.applicationConversionRate,
          funnel: overview.funnel,
          jobMetrics: overview.jobMetrics,
        },
      };
    } catch (err) {
      const errorMsg = (err as Error).message;
      await this.logAudit(context, 'get_recruitment_analytics', params, 'error', Date.now() - start, errorMsg);
      return { success: false, tool: 'get_recruitment_analytics', error: errorMsg };
    }
  }
}
