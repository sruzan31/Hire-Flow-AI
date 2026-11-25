import { Router, Response } from 'express';
import { McpAuthRequest, authenticateMcp, mcpRateLimiter } from '../middleware/mcpAuth.middleware.js';
import { McpToolService } from '../services/mcpTool.service.js';

export const mcpRouter = Router();

// Apply rate limiting and security authentication to all MCP endpoints
mcpRouter.use(mcpRateLimiter);
mcpRouter.use(authenticateMcp);

// Specification for the 8 available MCP Tools
const AVAILABLE_MCP_TOOLS = [
  {
    name: 'list_jobs',
    description: 'List published or active job openings for the authorized workspace.',
    inputSchema: {
      type: 'object',
      properties: {
        status: { type: 'string', description: 'Filter by job status (published, draft, closed)' },
        department: { type: 'string', description: 'Filter by department name' },
        limit: { type: 'number', description: 'Maximum items to return (default 20)' },
      },
    },
  },
  {
    name: 'get_job_details',
    description: 'Get full details, responsibilities, requirements, and weighted criteria for a specific job.',
    inputSchema: {
      type: 'object',
      properties: {
        jobId: { type: 'string', description: 'The unique MongoDB ID of the job opening' },
      },
      required: ['jobId'],
    },
  },
  {
    name: 'search_candidates',
    description: 'Search candidates by skill, stage, experience, or keyword within the workspace.',
    inputSchema: {
      type: 'object',
      properties: {
        jobId: { type: 'string', description: 'Filter candidates who applied to a specific job' },
        skill: { type: 'string', description: 'Filter by required skill (e.g. React, Go, Kubernetes)' },
        stage: { type: 'string', description: 'Filter by current hiring stage (applied, screening, shortlisted, interview, selected)' },
        query: { type: 'string', description: 'Text search matching candidate name, email, or skill keywords' },
        minExperience: { type: 'number', description: 'Minimum years of experience' },
        limit: { type: 'number', description: 'Maximum results to return (default 20)' },
      },
    },
  },
  {
    name: 'get_candidate_profile',
    description: 'Retrieve sanitized candidate profile (skills, experience, education, projects, professional links).',
    inputSchema: {
      type: 'object',
      properties: {
        candidateId: { type: 'string', description: 'The user ID of the candidate' },
      },
      required: ['candidateId'],
    },
  },
  {
    name: 'get_screening_results',
    description: 'Retrieve Gemini AI screening match scores, criterion-wise ratings, strengths, and uncertainties.',
    inputSchema: {
      type: 'object',
      properties: {
        applicationId: { type: 'string', description: 'The unique application ID' },
      },
      required: ['applicationId'],
    },
  },
  {
    name: 'get_application_status',
    description: 'Get candidate current pipeline stage, status timeline, and progress updates.',
    inputSchema: {
      type: 'object',
      properties: {
        applicationId: { type: 'string', description: 'The unique application ID' },
      },
      required: ['applicationId'],
    },
  },
  {
    name: 'get_hiring_pipeline',
    description: 'Get candidate counts and roster across all Kanban hiring stages for a job.',
    inputSchema: {
      type: 'object',
      properties: {
        jobId: { type: 'string', description: 'The unique job opening ID' },
      },
      required: ['jobId'],
    },
  },
  {
    name: 'get_recruitment_analytics',
    description: 'Retrieve workspace recruitment metrics, funnel drop-off rates, conversion rates, and KPIs.',
    inputSchema: {
      type: 'object',
      properties: {
        jobId: { type: 'string', description: 'Optional job filter' },
        dateFrom: { type: 'string', description: 'Optional ISO date string start' },
        dateTo: { type: 'string', description: 'Optional ISO date string end' },
      },
    },
  },
];

/**
 * GET /api/mcp/tools
 * Discovery endpoint: lists available tools and schemas
 */
mcpRouter.get('/tools', (req: McpAuthRequest, res: Response) => {
  res.status(200).json({
    jsonrpc: '2.0',
    result: {
      tools: AVAILABLE_MCP_TOOLS,
      workspace: {
        id: req.mcpContext?.workspaceId,
        name: req.mcpContext?.workspaceName,
      },
    },
  });
});

/**
 * POST /api/mcp/call
 * JSON-RPC / REST tool execution endpoint
 */
mcpRouter.post('/call', async (req: McpAuthRequest, res: Response) => {
  const { name, arguments: toolArgs, id } = req.body;
  const context = {
    workspaceId: req.mcpContext!.workspaceId,
    userId: req.mcpContext?.userId,
    clientType: req.mcpContext?.clientType,
    ipAddress: req.ip,
    userAgent: req.headers['user-agent'],
  };

  if (!name) {
    res.status(400).json({
      jsonrpc: '2.0',
      id: id || null,
      error: { code: -32600, message: 'Invalid Request: Missing tool name' },
    });
    return;
  }

  let toolResult: any;

  switch (name) {
    case 'list_jobs':
      toolResult = await McpToolService.listJobs(context, toolArgs || {});
      break;

    case 'get_job_details':
      toolResult = await McpToolService.getJobDetails(context, toolArgs || {});
      break;

    case 'search_candidates':
      toolResult = await McpToolService.searchCandidates(context, toolArgs || {});
      break;

    case 'get_candidate_profile':
      toolResult = await McpToolService.getCandidateProfile(context, toolArgs || {});
      break;

    case 'get_screening_results':
      toolResult = await McpToolService.getScreeningResults(context, toolArgs || {});
      break;

    case 'get_application_status':
      toolResult = await McpToolService.getApplicationStatus(context, toolArgs || {});
      break;

    case 'get_hiring_pipeline':
      toolResult = await McpToolService.getHiringPipeline(context, toolArgs || {});
      break;

    case 'get_recruitment_analytics':
      toolResult = await McpToolService.getRecruitmentAnalytics(context, toolArgs || {});
      break;

    default:
      res.status(404).json({
        jsonrpc: '2.0',
        id: id || null,
        error: { code: -32601, message: `Method/Tool not found: ${name}` },
      });
      return;
  }

  if (!toolResult.success) {
    res.status(400).json({
      jsonrpc: '2.0',
      id: id || null,
      error: { code: -32000, message: toolResult.error || 'Execution failed' },
    });
    return;
  }

  res.status(200).json({
    jsonrpc: '2.0',
    id: id || 1,
    result: {
      content: [
        {
          type: 'text',
          text: JSON.stringify(toolResult.data, null, 2),
        },
      ],
      data: toolResult.data,
      isError: false,
    },
  });
});

/**
 * Standard MCP SSE Stream Endpoint for clients supporting Server-Sent Events
 */
mcpRouter.get('/sse', (req: McpAuthRequest, res: Response) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  });

  res.write(
    `data: ${JSON.stringify({
      event: 'endpoint',
      uri: '/api/mcp/call',
      workspaceId: req.mcpContext?.workspaceId,
    })}\n\n`
  );

  req.on('close', () => {
    res.end();
  });
});
