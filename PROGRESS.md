# Hire Flow AI — Development Progress & Roadmap

> Real-time tracker for the 12-phase development of **Hire Flow AI** — the enterprise AI-powered Applicant Tracking System & Recruitment Platform inspired by binary.so.

---

## Phase Status Summary

| Phase | Description | Status | Completed At |
| :--- | :--- | :---: | :---: |
| **Phase 0** | **Project setup and architecture** | **COMPLETED** | 2026-11-25 |
| **Phase 1** | **UI foundation and design system** | **COMPLETED** | 2026-11-25 |
| **Phase 2** | **Authentication and workspace management** | **COMPLETED** | 2026-11-25 |
| **Phase 3** | **Job creation and management** | **COMPLETED** | 2026-11-25 |
| **Phase 4** | Applicant portal and application submission | *PENDING APPROVAL* | — |
| **Phase 5** | Resume upload and parsing | *PENDING* | — |
| **Phase 6** | AI screening and candidate scoring (Gemini) | *PENDING* | — |
| **Phase 7** | Candidate management and hiring pipeline | *PENDING* | — |
| **Phase 8** | Interview scheduling and notifications | *PENDING* | — |
| **Phase 9** | Analytics and AI assistant | *PENDING* | — |
| **Phase 10** | Security, integration and automated testing | *PENDING* | — |
| **Phase 11** | Deployment preparation and production verification | *PENDING* | — |

---

## Detailed Milestone Log

### Phase 0: Project Setup and Architecture (COMPLETED)
- [x] Initialized Git repository with comprehensive `.gitignore` rules.
- [x] Established root workspace configuration with npm workspaces (`server`, `client`).
- [x] Backend architecture:
  - Express.js + TypeScript + tsx watch setup.
  - Zod-based environment variable configuration and validation (`src/config/env.ts`).
  - Mongoose MongoDB connection manager with resilient reconnects (`src/config/db.ts`).
  - Helmet, CORS with credentials, cookie-parser, morgan, and structured error handler.
  - Health check endpoint `/api/health` and `/api/ping`.
  - Vitest test runner integrated and passing.
- [x] Frontend architecture:
  - React 18 + Vite + TypeScript.
  - Tailwind CSS configured with dark/light mode CSS variables and typography.
  - Class merge utility (`cn`) with `clsx` and `tailwind-merge`.
  - Axios API client with credentials and standard error interceptors.
  - Lucide React icon set and Framer Motion animation framework.
  - Recharts library configured for analytics.
  - Production build verified with zero errors.
- [x] Python Resume Parser:
  - Dedicated virtual environment in `resume-parser/venv`.
  - PyMuPDF (`fitz`) and `python-docx` installed and verified.
  - Standardized JSON extraction CLI tool (`resume-parser/parser.py`).
- [x] Created `.env.example` with full configuration reference.
- [x] Milestone verified and recorded.

---

### Phase 1: UI Foundation and Design System (COMPLETED)
- [x] Theme system: Dark navy/charcoal (`#090D16`, `#0F172A`) and crisp light theme with persistent `localStorage` and system sync.
- [x] Reusable component library (`components/ui/`):
  - `Button`: Multiple variants, sizes, and loading state with spinner.
  - `Input`: Integrated label, error state, and icon slots.
  - `Badge`: Semantic statuses (`default`, `cyan`, `purple`, `success`, `warning`, `destructive`, `outline`).
  - `Card`: Composable header, title, description, content, and footer.
  - `Dialog`: Accessible modal dialog with Framer Motion animations and Escape key dismiss.
  - `Table`: Clean SaaS table structure with headers, hover rows, and actions.
  - `Tabs`: Fluid spring animated tab pill selector.
  - `Skeleton`: Shimmer pulse loading placeholders.
  - `EmptyState`: Empty state illustration with configurable call-to-action button.
  - `ThemeToggle`: Animated sun/moon mode switcher.
- [x] Navigation & Interactive Controls:
  - `Breadcrumbs`: Dynamic hierarchical route indicators with icon links.
  - `NotificationsPopover`: Animated dropdown with unread badge, category icons, filter tabs (All / Unread), and mark-all-as-read.
  - `ProfileMenu`: User identity avatar, role badge, instant perspective switcher (Recruiter <-> Applicant), and session links.
- [x] Application Shells & Layouts:
  - `RecruiterLayout`: Collapsible desktop sidebar (10 navigation items), mobile slide-out drawer, workspace switcher, global search command palette mockup, and breadcrumb header.
  - `ApplicantLayout`: Responsive applicant header with live application counters, mobile drawer, and breadcrumbs ribbon.
- [x] Complete Page Shells:
  - `LandingPage`: Modern recruitment SaaS landing view inspired by binary.so.
  - `LoginPage` & `RegisterPage`: Clean auth interfaces with perspective selector (Recruiter vs Applicant).
  - `RecruiterOverviewPage`: Stat cards, candidate stream table with AI match badges, create job modal dialog, and skeleton/empty state preview toggles.
  - `RecruiterModuleShell`: Specialized presentation shells for all 9 recruiter modules (Jobs, Candidates, Applications, AI Screening, Pipeline Kanban, Interviews, Analytics, Team, Settings).
  - `ApplicantDashboardPage`: Profile strength progress bar, active applications list, verified resume widget, and recommended jobs list.
  - `ApplicantModuleShell`: Specialized applicant views for Jobs, Applications, Profile, Notifications, and Settings.
- [x] Verified zero TypeScript errors, clean Vite production build, and committed to Git.

---

### Phase 2: Authentication and Multi-Tenant Workspace Management (COMPLETED)
- [x] Database Models & Mongoose Schemas:
  - `User`: Roles (`recruiter`, `applicant`, `admin`), bcrypt password hashing (salt 12), secure fields projection (`select: false`), password verification method, password reset tokens.
  - `Workspace`: Multi-tenant company workspace with unique slug generation, custom screening weights, company profile, and settings.
  - `Membership`: User-to-Workspace binding with roles (`owner`, `admin`, `recruiter`, `viewer`), compound unique index on `[workspaceId, userId]`, invitation tokens with expiration.
  - `RefreshToken`: Stored session tokens with TTL index expiry, IP/UserAgent tracing, revoke flag, and token rotation chain tracking.
- [x] Token Management & Security Protocol:
  - Short-lived JWT Access Tokens (15m) + Long-lived Refresh Tokens (7d).
  - Refresh Token Rotation with automatic Token Reuse Detection (revokes all descendant tokens if a compromised token is replayed).
  - HTTP-only, SameSite secure cookie issuance and clearance.
  - Password reset with SHA-256 hashed one-time tokens and 1-hour expiration.
  - Express rate limiters on auth and password reset endpoints.
- [x] Multi-Tenant Workspace Engine:
  - Automatic workspace creation for newly registered recruiters.
  - Workspace switching for users with multiple organization memberships.
  - Role-based access control and privilege escalation prevention (owners, admins, recruiters, viewers).
  - Member invitation, role updates, and removal.
- [x] Frontend Integration:
  - `AuthContext`: Real session state, login, register, logout, and workspace switching.
  - Automatic `401` Axios response interceptor triggering token refresh queue.
  - Protected Route guards: `ProtectedRoute`, `RecruiterRoute`, `ApplicantRoute`.
  - Real backend connection on `LoginPage` and `RegisterPage` with live error handling and forgot password dialog.
  - Live workspace switcher in Recruiter header.
- [x] Automated Testing:
  - 13 comprehensive end-to-end integration tests (`server/src/auth.test.ts`) covering recruiter/applicant registration, login, token refresh rotation, workspace updates, invitations, RBAC isolation, password reset, and logout.
  - 100% test pass rate and clean build.

---

### Phase 3: Job Creation and Management (COMPLETED)
- [x] Database Model & Mongoose Schema:
  - `Job`: Scoped to `workspaceId` with unique SEO-friendly slug, department, description, responsibilities, required skills, preferred skills, location, remote flag, employment type (`full-time`, `part-time`, `contract`, `internship`, `temporary`), seniority level, min/max experience, education level, and negotiable salary range.
  - Compound indexes on `{ workspaceId: 1, status: 1, createdAt: -1 }`, `{ status: 1, createdAt: -1 }`, and full-text search index on title, department, skills, and location.
- [x] Strict Screening Criteria & Weight Validation:
  - Zod validation strictly enforcing that Gemini screening weights (`skills`, `experience`, `projects`, `education`, `preferredSkills`) must sum to exactly 100%. Rejects any invalid weight combinations with descriptive error messages.
- [x] Dynamic Application Questions:
  - Configurable custom screening questions (`text`, `number`, `boolean`, `select`) with required flags and options.
- [x] Comprehensive Job Lifecycle & CRUD APIs:
  - `POST /api/jobs`: Create jobs as `draft` or `published`.
  - `GET /api/jobs`: Filter by status, department, employment type, seniority, remote flag, keyword search, and pagination. Aggregates status counters.
  - `GET /api/jobs/:jobId`: Detailed job configuration.
  - `PATCH /api/jobs/:jobId`: Edit role specifications and criteria.
  - `PATCH /api/jobs/:jobId/status`: Quick status transitions (`draft`, `published`, `paused`, `closed`) with automated `publishedAt` and `closedAt` timestamp management.
  - `POST /api/jobs/:jobId/duplicate`: Clones existing job to draft with unique slug and resets counters.
  - `DELETE /api/jobs/:jobId`: Safeguards against accidental deletion of jobs with active applicants.
- [x] Public Candidate Discovery & Public Job Detail Page:
  - `GET /api/public/jobs`: Public listing of published jobs with company profile information.
  - `GET /api/public/jobs/:slugOrId`: Public detail page incrementing `viewsCount` atomically.
  - `PublicJobPage.tsx` accessible at `/jobs/:jobSlug` with company branding, eligibility criteria, transparent AI screening weight breakdown, and direct application CTA.
  - `ApplicantModuleShell.tsx`: Live job board connected to real backend database.
- [x] Recruiter Jobs Management UI (`RecruiterJobsPage.tsx`):
  - Status tabs (`All`, `Published`, `Draft`, `Paused`, `Closed`) with real database counts.
  - Multi-tab job creator/editor dialog: Basic Info, Details & Skills, AI Weight Sliders with live 100% total validator, and Application Question builder.
- [x] Automated Testing:
  - 10 integration tests in `server/src/job.test.ts` verifying weight validation, job creation, editing, publishing, pausing, duplication, search/filtering, public discovery, and deletion safeguards.
  - 23/23 tests passing across the entire test suite.

---

### Key Architectural Decisions
1. **Monorepo / Workspace Layout**: Client and server are organized as distinct npm workspaces sharing unified root scripts (`npm run dev`, `npm run build`, `npm test`).
2. **Resume Parsing Strategy**: Hybrid approach using Python's high-fidelity libraries (`PyMuPDF` for vector/layout text in PDFs and `python-docx` for Word documents) via a clean subprocess/IPC boundary, feeding structured text directly into the Node.js Gemini AI screening engine.
3. **Dual Role Separation**: Strict role boundaries between `recruiter` (workspace-scoped access) and `applicant` (isolated private candidate profile & applications).
4. **Resilient AI Pipeline**: Structured JSON schemas enforced on Google Gemini responses, with fallback verification to eliminate hallucinations or fabricated resume evidence.
