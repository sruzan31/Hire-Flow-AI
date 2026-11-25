# HireFlow AI — REST & MCP API Specification

Base URL: `http://localhost:5001/api` (Production: `https://your-api.onrender.com/api`)

---

## 1. Authentication & Workspace Management

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` | Public | Register recruiter (auto-provisions workspace) or applicant |
| `POST` | `/auth/login` | Public | Authenticate user and issue JWT Bearer / HTTP-only cookies |
| `POST` | `/auth/logout` | Authenticated | Revoke refresh tokens and clear cookies |
| `GET` | `/auth/me` | Authenticated | Fetch current user profile, active workspace, and memberships |
| `PATCH`| `/auth/profile` | Authenticated | Update user name, phone, bio, avatar |
| `POST` | `/auth/forgot-password` | Public | Generate SHA-256 password reset token and send email |
| `POST` | `/auth/reset-password` | Public | Reset password with token (single-use, anti-replay) |
| `POST` | `/workspaces/:id/switch` | Authenticated | Switch active workspace context |

---

## 2. Jobs Management & Public Discovery

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/public/jobs` | Public | Search and browse published jobs with department/keyword filters |
| `GET` | `/public/jobs/:slug` | Public | Retrieve public job specifications and custom questions |
| `POST` | `/jobs` | Recruiter | Create a new job opening with weighted screening criteria |
| `GET` | `/jobs` | Recruiter | List workspace jobs with applications and views counts |
| `GET` | `/jobs/:id` | Recruiter | Get full job configuration and pipeline stages |
| `PATCH`| `/jobs/:id` | Recruiter | Update job fields, requirements, or status (`published`, `paused`) |
| `DELETE`| `/jobs/:id` | Recruiter | Soft-delete or archive job |

---

## 3. Applicant Portal & Applications

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/applications/upload-resume` | Public/Auth | Upload resume with magic-byte validation and cloud storage |
| `POST` | `/applications/submit` | Public/Auth | Submit candidate application (prevents duplicate submission) |
| `GET` | `/applications/my` | Applicant | List applicant's own submitted applications |
| `GET` | `/applications/my/:id` | Applicant | View status timeline (internal notes shielded) |
| `POST` | `/applications/my/:id/withdraw` | Applicant | Withdraw submitted application |

---

## 4. Resume Parsing & Processing

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/resumes/upload-and-parse` | Auth | Upload PDF/DOCX and execute Python extraction engine |
| `GET` | `/resumes/:id` | Auth | Get structured parsed resume entities and confidence scores |
| `PATCH`| `/resumes/:id/manual-edit` | Auth | Manually correct extracted fields and clear uncertain flags |
| `POST` | `/resumes/:id/sync-profile` | Auth | Synchronize extracted skills with CandidateProfile |

---

## 5. AI Candidate Screening Engine (Gemini 1.5 Flash)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/evaluations/evaluate-single/:applicationId` | Recruiter | Run AI evaluation against job weighted criteria |
| `POST` | `/evaluations/evaluate-batch` | Recruiter | Run asynchronous batch evaluation for all job applicants |
| `GET` | `/evaluations/job/:jobId` | Recruiter | Get leaderboard of candidates ranked by overall score |
| `GET` | `/evaluations/:id` | Recruiter | View criterion scores, verified strengths, and uncertainties |
| `PATCH`| `/evaluations/:id/override` | Recruiter | Human-in-the-loop recruiter score override with audit trail |

---

## 6. Kanban Hiring Pipeline Board

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/pipeline/:jobId` | Recruiter | Retrieve Kanban columns and candidate rosters for job |
| `PATCH`| `/pipeline/move-stage` | Recruiter | Drag-and-drop move candidate between stages with activity logging |
| `POST` | `/pipeline/bulk-move` | Recruiter | Bulk transition candidates to a target stage |
| `PATCH`| `/pipeline/:jobId/stages` | Recruiter | Configure custom pipeline stages and ordering |

---

## 7. Interview Management & Notifications

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/interviews/schedule` | Recruiter | Schedule interview, create calendar event, dispatch email invite |
| `GET` | `/interviews` | Recruiter | List workspace interviews with date and status filters |
| `PATCH`| `/interviews/:id/reschedule`| Recruiter | Reschedule interview and dispatch update notification |
| `PATCH`| `/interviews/:id/cancel` | Recruiter | Cancel interview with mandatory cancellation reason |
| `POST` | `/interviews/:id/feedback` | Recruiter | Submit interviewer scorecard, ratings, and recommendation |
| `GET` | `/notifications` | Authenticated | List in-app notifications with unread counts |
| `PATCH`| `/notifications/:id/read` | Authenticated | Mark notification as read |

---

## 8. Analytics & AI Assistant Copilot

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/analytics/overview` | Recruiter | Aggregated recruitment KPIs, conversion rates, and time-to-hire |
| `GET` | `/analytics/funnel` | Recruiter | Stage drop-off analysis and pipeline velocity |
| `POST` | `/assistant/query` | Recruiter | Natural-language AI Copilot grounded in MongoDB records |

---

## 9. Model Context Protocol (MCP) Endpoints

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/mcp/tools` | MCP Auth | Discover 8 available recruitment tools and JSON schemas |
| `POST` | `/mcp/call` | MCP Auth | JSON-RPC 2.0 tool execution with audit logging & rate limits |
| `GET` | `/mcp/sse` | MCP Auth | Server-Sent Events stream endpoint for persistent AI clients |
