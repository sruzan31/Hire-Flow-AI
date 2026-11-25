# HireFlow AI — Model Context Protocol (MCP) Server Guide

HireFlow AI provides a secure, enterprise-ready **Model Context Protocol (MCP)** server. This allows authorized AI clients (Claude Desktop, Cursor, Antigravity, custom agents, or backend LLM workflows) to query recruitment intelligence while strictly upholding **multi-tenant workspace isolation**, **role-based access control**, **audit logging**, and **candidate privacy**.

---

## 1. Security Architecture & Privacy Principles

```mermaid
flowchart LR
    subgraph AI_Clients ["Authorized AI Clients"]
        Claude["Claude Desktop"]
        Cursor["Cursor / Antigravity IDE"]
        CustomAgent["Autonomous Recruitment Agent"]
    end

    subgraph Security_Perimeter ["HireFlow MCP Security Layer"]
        RateLimit["Rate Limiter (60 req/min)"]
        AuthValidator["Bearer JWT or x-mcp-key Validator"]
        TenantGuard["Workspace Membership Enforcer"]
        AuditLogger["Immutable McpAuditLog Collector"]
    end

    subgraph Data_Shield ["Sanitized Recruitment Models"]
        Jobs["Jobs Collection"]
        Candidates["Candidates (Shielded Profiles)"]
        Evaluations["Gemini Match Evaluations"]
        Analytics["Recruitment Analytics Aggregator"]
    end

    AI_Clients -->|HTTPS POST /api/mcp/call| RateLimit
    RateLimit --> AuthValidator
    AuthValidator --> TenantGuard
    TenantGuard --> AuditLogger
    TenantGuard --> Data_Shield
```

### Core Security Rules
1. **Read-Only Operations:** All 8 tools are strictly read-only. AI clients cannot delete, mutate, or inject database records.
2. **Workspace Scoping:** Every query incorporates the caller's authorized `workspaceId`. Attempting to access data from other companies yields `HTTP 403 / 400` errors.
3. **No Unrestricted Database Access:** Tool requests are executed through typed Mongoose accessors with field projections. Direct raw query access is forbidden.
4. **Confidential Information Shield:**
   - Candidate `internalNotes` (private salary negotiations, recruiter impressions) are automatically excluded (`select: false` or omitted from projections).
   - Candidate passwords, password reset tokens, and raw resume texts are stripped.
5. **Audit Logging:** Every single tool execution records an immutable document in MongoDB `McpAuditLog` logging the calling IP, user ID, workspace ID, tool name, parameters, execution time, and outcome status.
6. **Rate Limiting:** Guarded by `express-rate-limit` allowing a maximum of 60 tool calls per minute per IP.

---

## 2. Supported MCP Tools Catalog

| Tool Name | Parameters | Description |
| :--- | :--- | :--- |
| **`list_jobs`** | `status?`, `department?`, `limit?` | Lists published, draft, or closed job openings in the authorized workspace. |
| **`get_job_details`** | `jobId` *(required)* | Retrieves full job details, responsibilities, required skills, and screening criteria. |
| **`search_candidates`** | `jobId?`, `skill?`, `stage?`, `query?`, `minExperience?`, `limit?` | Searches workspace candidate applications by skill keyword, stage, or experience. |
| **`get_candidate_profile`** | `candidateId` *(required)* | Retrieves sanitized profile (skills, education, employment history, links). |
| **`get_screening_results`** | `applicationId` *(required)* | Retrieves Gemini AI screening score (0-100), criterion scores, and verified strengths. |
| **`get_application_status`** | `applicationId` *(required)* | Retrieves candidate current hiring stage, submission timestamp, and timeline history. |
| **`get_hiring_pipeline`** | `jobId` *(required)* | Returns candidate roster and aggregate candidate counts per hiring stage for a job. |
| **`get_recruitment_analytics`**| `jobId?`, `dateFrom?`, `dateTo?` | Retrieves workspace recruitment KPIs, hiring funnel drop-off rates, and conversion metrics. |

---

## 3. Client Integration Examples

### A. Claude Desktop Configuration
Add the following snippet to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "hireflow": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-sse", "https://your-hireflow-api.onrender.com/api/mcp/sse"],
      "env": {
        "x-mcp-key": "YOUR_MCP_API_KEY",
        "x-workspace-id": "YOUR_WORKSPACE_MONGO_ID"
      }
    }
  }
}
```

### B. Standard HTTP JSON-RPC Client / Custom Agent
Send JSON-RPC 2.0 requests to the `/api/mcp/call` endpoint:

#### Request Headers:
```http
POST /api/mcp/call HTTP/1.1
Host: localhost:5001
Content-Type: application/json
Authorization: Bearer <RECRUITER_JWT_TOKEN>
x-workspace-id: 6744bd7a8120c950a3ef7112
```

#### Request Payload:
```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "name": "search_candidates",
  "arguments": {
    "skill": "Python",
    "stage": "interview"
  }
}
```

#### Response Payload:
```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "[\n  {\n    \"name\": \"Elena Rostova\",\n    \"skills\": [\"Python\", \"CUDA\", \"PyTorch\"],\n    \"stage\": \"interview\",\n    \"aiScore\": 92\n  }\n]"
      }
    ],
    "data": {
      "count": 1,
      "candidates": [
        {
          "applicationId": "6744bd7b8120c950a3ef7115",
          "name": "Elena Rostova",
          "skills": ["Python", "CUDA", "PyTorch"],
          "stage": "interview",
          "aiScore": 92
        }
      ]
    },
    "isError": false
  }
}
```

---

## 4. Discovery & Testing

- **Tools Listing:** `GET /api/mcp/tools` (Returns tool schemas with JSON-Schema argument validation).
- **SSE Stream:** `GET /api/mcp/sse` (Server-Sent Events endpoint for persistent connections).
- **Automated Tests:** Execute `npx vitest run src/mcp.test.ts` to run the 13 automated security, authorization, and tool execution tests.
