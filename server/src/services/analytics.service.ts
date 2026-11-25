import mongoose from 'mongoose';
import { Application } from '../models/Application.model.js';
import { Job } from '../models/Job.model.js';
import { Interview } from '../models/Interview.model.js';
import { CandidateEvaluation } from '../models/CandidateEvaluation.model.js';

export interface AnalyticsFilterOptions {
  dateFrom?: Date;
  dateTo?: Date;
  jobId?: string;
}

export interface FunnelStageData {
  stage: string;
  label: string;
  count: number;
  conversionFromPrevious: number; // percentage (0 - 100)
  overallConversion: number; // percentage from initial applied (0 - 100)
  dropOffCount: number;
}

export interface JobWiseMetric {
  jobId: string;
  title: string;
  department: string;
  status: string;
  location: string;
  totalApplications: number;
  shortlistedCount: number;
  interviewCount: number;
  selectedCount: number;
  rejectedCount: number;
  conversionRate: number; // percentage (selected / total)
  averageAiScore: number;
}

export interface TimeToHireStats {
  averageTimeToHireDays: number;
  minTimeToHireDays: number;
  maxTimeToHireDays: number;
  totalHiredCount: number;
}

export interface ApplicationTrendPoint {
  date: string;
  count: number;
}

export interface RecruitmentOverview {
  totalJobs: number;
  activeJobs: number;
  draftJobs: number;
  closedJobs: number;
  totalApplications: number;
  shortlistedCandidates: number;
  interviewsScheduled: number;
  selectedCandidates: number;
  rejectedApplications: number;
  applicationConversionRate: number; // % applied to selected
  interviewToOfferRate: number; // % interviewed to selected
  timeToHire: TimeToHireStats;
  funnel: FunnelStageData[];
  jobMetrics: JobWiseMetric[];
  applicationTrends: ApplicationTrendPoint[];
}

export class AnalyticsService {
  /**
   * Builds the MongoDB match condition for application queries based on workspace and filters.
   */
  private static buildApplicationMatch(
    workspaceId: string,
    options?: AnalyticsFilterOptions
  ): Record<string, any> {
    const match: Record<string, any> = {
      workspaceId: new mongoose.Types.ObjectId(workspaceId),
    };

    if (options?.jobId && mongoose.Types.ObjectId.isValid(options.jobId)) {
      match.jobId = new mongoose.Types.ObjectId(options.jobId);
    }

    if (options?.dateFrom || options?.dateTo) {
      match.submittedAt = {};
      if (options.dateFrom) match.submittedAt.$gte = options.dateFrom;
      if (options.dateTo) match.submittedAt.$lte = options.dateTo;
    }

    return match;
  }

  /**
   * Computes the complete recruitment overview metrics using real MongoDB aggregation pipelines.
   */
  public static async getRecruitmentOverview(
    workspaceId: string,
    options?: AnalyticsFilterOptions
  ): Promise<RecruitmentOverview> {
    const wsObjectId = new mongoose.Types.ObjectId(workspaceId);

    // 1. Job Counts Aggregation
    const jobStats = await Job.aggregate([
      { $match: { workspaceId: wsObjectId } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          active: { $sum: { $cond: [{ $eq: ['$status', 'published'] }, 1, 0] } },
          draft: { $sum: { $cond: [{ $eq: ['$status', 'draft'] }, 1, 0] } },
          closed: { $sum: { $cond: [{ $in: ['$status', ['closed', 'paused']] }, 1, 0] } },
        },
      },
    ]);

    const totalJobs = jobStats[0]?.total || 0;
    const activeJobs = jobStats[0]?.active || 0;
    const draftJobs = jobStats[0]?.draft || 0;
    const closedJobs = jobStats[0]?.closed || 0;

    // 2. Application Status Aggregation
    const appMatch = this.buildApplicationMatch(workspaceId, options);
    const appStatusAgg = await Application.aggregate([
      { $match: appMatch },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]);

    const statusMap: Record<string, number> = {};
    let totalApplications = 0;
    for (const item of appStatusAgg) {
      statusMap[item._id] = item.count;
      totalApplications += item.count;
    }

    const appliedCount = statusMap['applied'] || 0;
    const screeningCount = statusMap['screening'] || 0;
    const shortlistedCount = statusMap['shortlisted'] || 0;
    const interviewStageCount = statusMap['interview'] || 0;
    const selectedCount = statusMap['selected'] || 0;
    const rejectedCount = statusMap['rejected'] || 0;

    // 3. Total Interviews Scheduled in workspace
    const interviewMatch: Record<string, any> = { workspaceId: wsObjectId };
    if (options?.jobId && mongoose.Types.ObjectId.isValid(options.jobId)) {
      interviewMatch.jobId = new mongoose.Types.ObjectId(options.jobId);
    }
    if (options?.dateFrom || options?.dateTo) {
      interviewMatch.scheduledAt = {};
      if (options.dateFrom) interviewMatch.scheduledAt.$gte = options.dateFrom;
      if (options.dateTo) interviewMatch.scheduledAt.$lte = options.dateTo;
    }
    const interviewsScheduled = await Interview.countDocuments(interviewMatch);

    // Shortlisted candidate total (everyone who reached or passed shortlisted)
    const shortlistedCandidates = shortlistedCount + interviewStageCount + selectedCount;

    // Conversion rate calculations
    const applicationConversionRate =
      totalApplications > 0
        ? Math.round((selectedCount / totalApplications) * 1000) / 10
        : 0;

    const totalInterviewed = interviewStageCount + selectedCount;
    const interviewToOfferRate =
      totalInterviewed > 0
        ? Math.round((selectedCount / totalInterviewed) * 1000) / 10
        : 0;

    // 4. Hiring Funnel
    const funnel = await this.getHiringFunnel(workspaceId, options);

    // 5. Time-to-hire statistics
    const timeToHire = await this.getTimeToHireMetrics(workspaceId, options);

    // 6. Job-wise performance metrics
    const jobMetrics = await this.getJobWiseMetrics(workspaceId, options);

    // 7. Timeline application trends
    const applicationTrends = await this.getApplicationTrends(workspaceId, options);

    return {
      totalJobs,
      activeJobs,
      draftJobs,
      closedJobs,
      totalApplications,
      shortlistedCandidates,
      interviewsScheduled,
      selectedCandidates: selectedCount,
      rejectedApplications: rejectedCount,
      applicationConversionRate,
      interviewToOfferRate,
      timeToHire,
      funnel,
      jobMetrics,
      applicationTrends,
    };
  }

  /**
   * Computes stage conversion rates across the candidate hiring funnel.
   */
  public static async getHiringFunnel(
    workspaceId: string,
    options?: AnalyticsFilterOptions
  ): Promise<FunnelStageData[]> {
    const match = this.buildApplicationMatch(workspaceId, options);

    const agg = await Application.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          reachedScreening: {
            $sum: {
              $cond: [
                { $in: ['$status', ['screening', 'shortlisted', 'interview', 'selected']] },
                1,
                0,
              ],
            },
          },
          reachedShortlist: {
            $sum: {
              $cond: [{ $in: ['$status', ['shortlisted', 'interview', 'selected']] }, 1, 0],
            },
          },
          reachedInterview: {
            $sum: {
              $cond: [{ $in: ['$status', ['interview', 'selected']] }, 1, 0],
            },
          },
          selected: {
            $sum: {
              $cond: [{ $eq: ['$status', 'selected'] }, 1, 0],
            },
          },
        },
      },
    ]);

    const res = agg[0] || {
      total: 0,
      reachedScreening: 0,
      reachedShortlist: 0,
      reachedInterview: 0,
      selected: 0,
    };

    const total = res.total;
    const cScreening = res.reachedScreening;
    const cShortlist = res.reachedShortlist;
    const cInterview = res.reachedInterview;
    const cSelected = res.selected;

    const stages: FunnelStageData[] = [
      {
        stage: 'applied',
        label: 'Applied',
        count: total,
        conversionFromPrevious: 100,
        overallConversion: 100,
        dropOffCount: Math.max(0, total - cScreening),
      },
      {
        stage: 'screening',
        label: 'AI Screening',
        count: cScreening,
        conversionFromPrevious: total > 0 ? Math.round((cScreening / total) * 1000) / 10 : 0,
        overallConversion: total > 0 ? Math.round((cScreening / total) * 1000) / 10 : 0,
        dropOffCount: Math.max(0, cScreening - cShortlist),
      },
      {
        stage: 'shortlisted',
        label: 'Shortlisted',
        count: cShortlist,
        conversionFromPrevious:
          cScreening > 0 ? Math.round((cShortlist / cScreening) * 1000) / 10 : 0,
        overallConversion: total > 0 ? Math.round((cShortlist / total) * 1000) / 10 : 0,
        dropOffCount: Math.max(0, cShortlist - cInterview),
      },
      {
        stage: 'interview',
        label: 'Interview',
        count: cInterview,
        conversionFromPrevious:
          cShortlist > 0 ? Math.round((cInterview / cShortlist) * 1000) / 10 : 0,
        overallConversion: total > 0 ? Math.round((cInterview / total) * 1000) / 10 : 0,
        dropOffCount: Math.max(0, cInterview - cSelected),
      },
      {
        stage: 'selected',
        label: 'Selected / Hired',
        count: cSelected,
        conversionFromPrevious:
          cInterview > 0 ? Math.round((cSelected / cInterview) * 1000) / 10 : 0,
        overallConversion: total > 0 ? Math.round((cSelected / total) * 1000) / 10 : 0,
        dropOffCount: 0,
      },
    ];

    return stages;
  }

  /**
   * Computes job-wise application metrics with conversion rates and average AI match scores.
   */
  public static async getJobWiseMetrics(
    workspaceId: string,
    options?: AnalyticsFilterOptions
  ): Promise<JobWiseMetric[]> {
    const wsObjectId = new mongoose.Types.ObjectId(workspaceId);
    const match = this.buildApplicationMatch(workspaceId, options);

    // 1. Aggregate applications grouped by jobId
    const appAgg = await Application.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$jobId',
          totalApplications: { $sum: 1 },
          shortlistedCount: {
            $sum: {
              $cond: [{ $in: ['$status', ['shortlisted', 'interview', 'selected']] }, 1, 0],
            },
          },
          interviewCount: {
            $sum: {
              $cond: [{ $in: ['$status', ['interview', 'selected']] }, 1, 0],
            },
          },
          selectedCount: {
            $sum: {
              $cond: [{ $eq: ['$status', 'selected'] }, 1, 0],
            },
          },
          rejectedCount: {
            $sum: {
              $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0],
            },
          },
        },
      },
    ]);

    // 2. Aggregate average AI scores per job
    const aiScores = await CandidateEvaluation.aggregate([
      { $match: { workspaceId: wsObjectId, status: 'completed' } },
      {
        $group: {
          _id: '$jobId',
          avgScore: { $avg: '$overallScore' },
        },
      },
    ]);

    const aiScoreMap = new Map<string, number>();
    for (const item of aiScores) {
      if (item._id) {
        aiScoreMap.set(item._id.toString(), Math.round(item.avgScore || 0));
      }
    }

    // 3. Fetch all jobs in this workspace to ensure complete listing
    const jobs = await Job.find({ workspaceId: wsObjectId })
      .select('title department status location')
      .lean();

    const appAggMap = new Map<string, any>();
    for (const item of appAgg) {
      if (item._id) {
        appAggMap.set(item._id.toString(), item);
      }
    }

    const metrics: JobWiseMetric[] = jobs.map((job) => {
      const jId = job._id.toString();
      const stats = appAggMap.get(jId) || {
        totalApplications: 0,
        shortlistedCount: 0,
        interviewCount: 0,
        selectedCount: 0,
        rejectedCount: 0,
      };

      const total = stats.totalApplications;
      const selected = stats.selectedCount;
      const conversionRate = total > 0 ? Math.round((selected / total) * 1000) / 10 : 0;

      return {
        jobId: jId,
        title: job.title,
        department: job.department,
        status: job.status,
        location: job.location,
        totalApplications: total,
        shortlistedCount: stats.shortlistedCount,
        interviewCount: stats.interviewCount,
        selectedCount: selected,
        rejectedCount: stats.rejectedCount,
        conversionRate,
        averageAiScore: aiScoreMap.get(jId) || 0,
      };
    });

    // Sort by total applications descending
    metrics.sort((a, b) => b.totalApplications - a.totalApplications);

    return metrics;
  }

  /**
   * Computes daily/weekly application submission trends.
   */
  public static async getApplicationTrends(
    workspaceId: string,
    options?: AnalyticsFilterOptions
  ): Promise<ApplicationTrendPoint[]> {
    const match = this.buildApplicationMatch(workspaceId, options);

    const trendsAgg = await Application.aggregate([
      { $match: match },
      {
        $group: {
          _id: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: '$submittedAt',
            },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    return trendsAgg.map((item) => ({
      date: item._id,
      count: item.count,
    }));
  }

  /**
   * Computes Time-to-Hire metrics (duration in days from application submission to selection).
   */
  public static async getTimeToHireMetrics(
    workspaceId: string,
    options?: AnalyticsFilterOptions
  ): Promise<TimeToHireStats> {
    const match = this.buildApplicationMatch(workspaceId, options);
    match.status = 'selected';

    const selectedApps = await Application.find(match)
      .select('submittedAt statusTimeline updatedAt')
      .lean();

    if (selectedApps.length === 0) {
      return {
        averageTimeToHireDays: 0,
        minTimeToHireDays: 0,
        maxTimeToHireDays: 0,
        totalHiredCount: 0,
      };
    }

    const durationsInDays: number[] = [];

    for (const app of selectedApps) {
      const submitTime = new Date(app.submittedAt).getTime();
      let selectTime = new Date(app.updatedAt).getTime();

      // Look for explicit 'selected' stage in timeline if available
      if (app.statusTimeline && app.statusTimeline.length > 0) {
        const selectedTimelineItem = app.statusTimeline.find(
          (item: any) => item.stage === 'selected'
        );
        if (selectedTimelineItem && selectedTimelineItem.timestamp) {
          selectTime = new Date(selectedTimelineItem.timestamp).getTime();
        }
      }

      const diffMs = Math.max(0, selectTime - submitTime);
      const diffDays = Math.round((diffMs / (1000 * 60 * 60 * 24)) * 10) / 10;
      durationsInDays.push(diffDays);
    }

    const totalDays = durationsInDays.reduce((acc, curr) => acc + curr, 0);
    const avgDays = Math.round((totalDays / durationsInDays.length) * 10) / 10;
    const minDays = Math.min(...durationsInDays);
    const maxDays = Math.max(...durationsInDays);

    return {
      averageTimeToHireDays: avgDays,
      minTimeToHireDays: minDays,
      maxTimeToHireDays: maxDays,
      totalHiredCount: selectedApps.length,
    };
  }

  /**
   * Exports an analytics summary report as CSV text.
   */
  public static async generateCsvReport(
    workspaceId: string,
    options?: AnalyticsFilterOptions
  ): Promise<string> {
    const overview = await this.getRecruitmentOverview(workspaceId, options);

    const lines: string[] = [];
    lines.push('--- RECRUITMENT OVERVIEW KPIS ---');
    lines.push('Metric,Value');
    lines.push(`Total Jobs,${overview.totalJobs}`);
    lines.push(`Active Jobs,${overview.activeJobs}`);
    lines.push(`Total Applications,${overview.totalApplications}`);
    lines.push(`Shortlisted Candidates,${overview.shortlistedCandidates}`);
    lines.push(`Interviews Scheduled,${overview.interviewsScheduled}`);
    lines.push(`Selected Candidates,${overview.selectedCandidates}`);
    lines.push(`Rejected Applications,${overview.rejectedApplications}`);
    lines.push(`Application Conversion Rate,${overview.applicationConversionRate}%`);
    lines.push(`Interview To Offer Rate,${overview.interviewToOfferRate}%`);
    lines.push(`Average Time to Hire,${overview.timeToHire.averageTimeToHireDays} days`);
    lines.push('');

    lines.push('--- HIRING FUNNEL ---');
    lines.push('Stage,Candidates,Stage Conversion %,Overall Conversion %,Drop-off Count');
    for (const f of overview.funnel) {
      lines.push(
        `"${f.label}",${f.count},${f.conversionFromPrevious}%,${f.overallConversion}%,${f.dropOffCount}`
      );
    }
    lines.push('');

    lines.push('--- JOB-WISE APPLICATION METRICS ---');
    lines.push(
      'Job Title,Department,Status,Location,Applications,Shortlisted,Interviewed,Hired,Rejected,Hire Rate %,Avg AI Match'
    );
    for (const j of overview.jobMetrics) {
      lines.push(
        `"${j.title}","${j.department}","${j.status}","${j.location}",${j.totalApplications},${j.shortlistedCount},${j.interviewCount},${j.selectedCount},${j.rejectedCount},${j.conversionRate}%,${j.averageAiScore}%`
      );
    }

    return lines.join('\n');
  }
}
