import { Request, Response } from 'express';
import { AnalyticsService, AnalyticsFilterOptions } from '../services/analytics.service.js';

function parseDateFilters(req: Request): AnalyticsFilterOptions {
  const { dateFrom, dateTo, jobId, preset } = req.query;

  let from: Date | undefined;
  let to: Date | undefined;

  if (preset && typeof preset === 'string') {
    const now = new Date();
    switch (preset) {
      case '7d':
        from = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        from = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case '90d':
        from = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      case '1y':
        from = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
        break;
    }
  }

  if (dateFrom && typeof dateFrom === 'string') {
    const parsed = new Date(dateFrom);
    if (!isNaN(parsed.getTime())) from = parsed;
  }

  if (dateTo && typeof dateTo === 'string') {
    const parsed = new Date(dateTo);
    if (!isNaN(parsed.getTime())) to = parsed;
  }

  return {
    dateFrom: from,
    dateTo: to,
    jobId: typeof jobId === 'string' && jobId.trim() ? jobId.trim() : undefined,
  };
}

/**
 * Get complete recruitment analytics overview (KPIs, Funnel, Job metrics, Trends).
 */
export async function getAnalyticsOverview(req: Request, res: Response): Promise<void> {
  try {
    const currentWorkspaceId = req.workspace?._id?.toString() || req.user?.workspaceId?.toString();
    if (!currentWorkspaceId) {
      res.status(400).json({ success: false, message: 'Workspace context required' });
      return;
    }

    const filters = parseDateFilters(req);
    const overview = await AnalyticsService.getRecruitmentOverview(currentWorkspaceId, filters);

    res.status(200).json({
      success: true,
      data: overview,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve recruitment analytics',
      error: (error as Error).message,
    });
  }
}

/**
 * Get recruitment hiring funnel and drop-off analysis.
 */
export async function getHiringFunnel(req: Request, res: Response): Promise<void> {
  try {
    const currentWorkspaceId = req.workspace?._id?.toString() || req.user?.workspaceId?.toString();
    if (!currentWorkspaceId) {
      res.status(400).json({ success: false, message: 'Workspace context required' });
      return;
    }

    const filters = parseDateFilters(req);
    const funnel = await AnalyticsService.getHiringFunnel(currentWorkspaceId, filters);

    res.status(200).json({
      success: true,
      data: funnel,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve hiring funnel',
      error: (error as Error).message,
    });
  }
}

/**
 * Get job-wise application metrics.
 */
export async function getJobWiseMetrics(req: Request, res: Response): Promise<void> {
  try {
    const currentWorkspaceId = req.workspace?._id?.toString() || req.user?.workspaceId?.toString();
    if (!currentWorkspaceId) {
      res.status(400).json({ success: false, message: 'Workspace context required' });
      return;
    }

    const filters = parseDateFilters(req);
    const metrics = await AnalyticsService.getJobWiseMetrics(currentWorkspaceId, filters);

    res.status(200).json({
      success: true,
      data: metrics,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve job metrics',
      error: (error as Error).message,
    });
  }
}

/**
 * Get time-to-hire statistics.
 */
export async function getTimeToHireMetrics(req: Request, res: Response): Promise<void> {
  try {
    const currentWorkspaceId = req.workspace?._id?.toString() || req.user?.workspaceId?.toString();
    if (!currentWorkspaceId) {
      res.status(400).json({ success: false, message: 'Workspace context required' });
      return;
    }

    const filters = parseDateFilters(req);
    const timeToHire = await AnalyticsService.getTimeToHireMetrics(currentWorkspaceId, filters);

    res.status(200).json({
      success: true,
      data: timeToHire,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve time-to-hire metrics',
      error: (error as Error).message,
    });
  }
}

/**
 * Export analytics summary report as CSV or JSON download.
 */
export async function exportAnalyticsReport(req: Request, res: Response): Promise<void> {
  try {
    const currentWorkspaceId = req.workspace?._id?.toString() || req.user?.workspaceId?.toString();
    if (!currentWorkspaceId) {
      res.status(400).json({ success: false, message: 'Workspace context required' });
      return;
    }

    const filters = parseDateFilters(req);
    const format = req.query.format === 'json' ? 'json' : 'csv';

    if (format === 'csv') {
      const csv = await AnalyticsService.generateCsvReport(currentWorkspaceId, filters);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="recruitment-analytics-${Date.now()}.csv"`
      );
      res.status(200).send(csv);
    } else {
      const overview = await AnalyticsService.getRecruitmentOverview(currentWorkspaceId, filters);
      res.setHeader('Content-Type', 'application/json');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="recruitment-analytics-${Date.now()}.json"`
      );
      res.status(200).json(overview);
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to export analytics report',
      error: (error as Error).message,
    });
  }
}
