-# Hire Flow AI — Development Progress & Roadmap

> Real-time tracker for the 12-phase development of **Hire Flow AI** — the enterprise AI-powered Applicant Tracking System & Recruitment Platform inspired by binary.so.

---

## Phase Status Summary

| Phase | Description | Status | Completed At |
| :--- | :--- | :---: | :---: |
| **Phase 0** | **Project setup and architecture** | **COMPLETED** | 2026-11-25 |
| **Phase 1** | **UI foundation and design system** | **COMPLETED** | 2026-11-25 |
| **Phase 2** | **Authentication and workspace management** | **COMPLETED** | 2026-11-25 |
| **Phase 3** | **Job creation and management** | **COMPLETED** | 2026-11-25 |
| **Phase 4** | **Applicant portal and application submission** | **COMPLETED** | 2026-11-25 |
| **Phase 5** | **Resume upload and parsing** | **COMPLETED** | 2026-11-25 |
| **Phase 6** | **AI screening and candidate scoring (Gemini)** | **COMPLETED** | 2026-11-25 |
| **Phase 7** | **Candidate management and hiring pipeline** | **COMPLETED** | 2026-11-25 |
| **Phase 8** | **Interview scheduling and notifications** | **COMPLETED** | 2026-11-25 |
| **Phase 9** | **Analytics and AI assistant** | **COMPLETED** | 2026-11-25 |
| **Phase 10** | **Security, integration and automated testing** | **COMPLETED** | 2026-11-25 |
| **Phase 11** | **Deployment preparation and production verification** | **COMPLETED** | 2026-11-25 |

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

### Phase 4: Applicant Portal and Application Submission (COMPLETED)
- [x] Database Models & Mongoose Schemas:
  - `Application`: Scoped to `workspaceId`, `jobId`, and `candidateId` with unique compound index `{ jobId: 1, candidateId: 1 }` preventing duplicate submissions. Includes `candidateName`, `candidateEmail`, `candidatePhone`, `resumeUrl`, `resumeFilename`, `skills`, `experienceYears`, professional links, `education`, `customAnswers`, status timeline with transition history, and `internalNotes` (strictly hidden from candidate queries via `.select('-internalNotes')`).
  - `CandidateProfile`: Candidate profile database record containing `userId`, headline, summary, contact details, parsed skills, structured work experience array, education history, portfolio links, and master resume URL.
- [x] File Upload Pipeline:
  - Multer disk storage handler in `server/src/utils/upload.ts` with strict PDF/DOCX MIME type and 10MB file size limits, saving to `uploads/resumes/` with sanitized timestamped filenames.
  - Express static endpoint mounted at `/uploads` serving uploaded candidate resumes securely.
- [x] Application Lifecycle & Privacy-Preserving REST APIs:
  - `POST /api/applications/upload-resume`: Standalone resume upload endpoint returning accessible file URL and metadata.
  - `POST /api/applications/submit`: Validates that the job exists and is published, checks required custom application questions, enforces single submission per job, updates candidate profile, increments `applicationsCount` on the job, and logs timeline event. Supports both authenticated applicants and new applicants with automatic account resolution.
  - `GET /api/applications/my`: Candidate's personal application history showing real-time stage tracking and timeline, with internal recruiter notes strictly excluded.
  - `GET /api/applications/my/:applicationId`: Detailed view of a single applicant application.
  - `POST /api/applications/my/:applicationId/withdraw`: Candidate self-service withdrawal with status update to `withdrawn`.
  - `GET /api/applications/recruiter`: Recruiter workspace inbox with filtering by job ID, stage status, full-text candidate search, pagination, and aggregate stage statistics (`all`, `applied`, `screening`, `shortlisted`, `interview`, `selected`, `rejected`).
  - `GET /api/applications/recruiter/:applicationId`: Full application details including internal notes and recruiter timeline.
  - `PATCH /api/applications/recruiter/:applicationId/stage`: Recruiter stage transition updater (`applied` -> `screening` -> `shortlisted` -> `interview` -> `selected` / `rejected`) with stage audit history.
  - `POST /api/applications/recruiter/:applicationId/notes`: Internal confidential recruiter notes with author identity and timestamps.
  - `GET /api/candidate/profile` & `PATCH /api/candidate/profile`: Candidate self-service profile management for headline, summary, links, skills, work experience, and education.
- [x] Frontend Implementation & UI Components:
  - `ApplyJobModal.tsx`: Comprehensive application modal featuring real-time resume file upload, contact information, skills, education, professional links, and dynamic custom questions defined by the recruiter.
  - `PublicJobPage.tsx`: Connected "Apply for this Position" and "Apply Now" buttons to open `ApplyJobModal` directly on the public job posting.
  - `MyApplicationsPage.tsx`: Candidate application tracker featuring real-time status badges, 5-stage visual progression roadmap (`Applied` -> `Screening` -> `Shortlisted` -> `Interview` -> `Selected`), withdrawal dialog, and answer viewer.
  - `ApplicantProfilePage.tsx`: Candidate profile editor with resume upload and preview, personal details, skills tags, and dynamic work experience and education list builders.
  - `RecruiterApplicationsPage.tsx`: Workspace recruiter application inbox featuring status tabs with live counts, job filters, candidate search, candidate detail modal, stage progression updater, resume viewer, and confidential internal team notes feed.
- [x] Automated Testing:
  - 12 comprehensive integration tests in `server/src/application.test.ts` verifying resume upload, application submission, duplicate prevention, dynamic question validation, privacy boundaries (internal notes exclusion), candidate withdrawal, recruiter stage transitions, and internal note addition.
  - 35/35 tests passing across 4 test suites. Zero TypeScript or Vite compilation errors.

---

### Phase 5: Production Resume Processing Pipeline (COMPLETED)
- [x] Python Document Parsing Engine (`resume-parser/parser.py`):
  - PyMuPDF (`fitz`) for PDF documents with layout-aware text block sorting (handles multi-column and two-column layouts without interleaving).
  - `python-docx` for Word documents (extracts paragraphs, headings, and nested data tables).
  - Extraction heuristics: Candidate Name, Email, Phone, Location, Portfolio/LinkedIn/GitHub links, 200+ technology skills taxonomy, Work Experience (dates, roles, companies, bullets), Education (degrees, institutions, graduation years, GPA), Projects, and Certifications.
  - Safe error handling: Encrypted PDFs, 0-byte documents, and sparse/scanned documents (< 15 words) automatically flag `manual_review_required` with explicit reasons.
- [x] Security, Validation & Duplicate Prevention:
  - Magic byte binary signature validation (`server/src/utils/fileSignature.ts`): Rejects spoofed extensions (e.g. text/executable files renamed to `.pdf` or `.docx`).
  - Configurable file-size limit via `MAX_RESUME_SIZE_MB` (default 10MB).
  - SHA-256 file hashing (`computeFileHash`) preventing duplicate parsing runs for the same candidate document.
  - Secure storage in `uploads/resumes/` with sanitized timestamped filenames.
- [x] Database Model & Schema (`ParsedResume.model.ts`):
  - Tracks lifecycle states: `uploaded`, `processing`, `completed`, `failed`, `manual_review_required`.
  - Stores structured parsed entities with per-field confidence scores (`name`, `email`, `phone`, `location`, `skills`, `experience`, `education`, `projects`, `certifications`, `links`).
  - Stores raw extracted text, word count, char count, page count, and processing duration in milliseconds.
  - Records `uncertainFields` array to guide recruiter/candidate verification.
  - Records manual edits (`manuallyEdited: true`, `editedAt`, `editedBy`).
- [x] Node.js Service & API Endpoints:
  - `ResumeParserService`: Manages isolated Python child process execution, parses JSON protocol, manages state transitions, and synchronizes extracted data into `CandidateProfile`.
  - `POST /api/resumes/upload-and-parse`: Uploads and parses PDF/DOCX with optional authentication.
  - `GET /api/resumes/:resumeId`: Fetches parsed resume details and extraction confidence.
  - `PATCH /api/resumes/:resumeId/manual-edit`: Supports recruiter and candidate manual corrections, clearing uncertainty flags.
  - `POST /api/resumes/:resumeId/sync-profile`: Synchronizes parsed entities to candidate profile.
  - Integrated into application submission pipeline for background resume parsing on application submit.
- [x] Comprehensive Automated Integration Tests (`server/src/resumeParser.test.ts`):
  - 10 automated test cases verifying magic byte validation, 0-byte file rejection, standard PDF parsing, two-column PDF layout parsing, DOCX table parsing, scanned image flagging (`manual_review_required`), corrupted file handling (`failed`), SHA-256 duplicate prevention, manual correction endpoint, and `CandidateProfile` synchronization.
  - **45/45 tests passing across all 5 backend test suites**.

---

### Phase 6: AI-Powered Candidate Evaluation Engine (Gemini) (COMPLETED)
- [x] Evaluation Data Model (`server/src/models/CandidateEvaluation.model.ts`):
  - Stores overall match score (0-100), recommendation (`strong_match`, `potential_match`, `manual_review_required`), and evaluation status (`pending`, `evaluating`, `completed`, `failed`, `overridden`).
  - Criteria breakdown scores: Skills, Experience, Education, Projects, and Preferred Skills with individual scores, weights, rationales, and exact resume citations.
  - Lists of demonstrated strengths, missing requirements/gaps, ambiguities/uncertainties, and factual resume evidence.
  - Recruiter manual override schema with previous score, justification reason, timestamp, and recruiter user ID.
  - Audit metadata: AI model name, prompt version, evaluation time in milliseconds, and raw responses.
- [x] AI Screening Service & Guardrails (`server/src/services/aiEvaluation.service.ts`):
  - Integrated `@google/generative-ai` SDK with Gemini 1.5 Flash.
  - Strict anti-hallucination guardrails: Only verified resume facts cited; unmentioned competencies treated as missing/uncertain with score deduction.
  - Protected characteristics boundary: Excludes demographic variables (gender, age, race, nationality, religion, disability) and avoids inferring personality traits.
  - Mathematical recalculation of overall match score from criteria scores and recruiter weights to guarantee exact arithmetic precision: `Math.round((skills * w_skills + experience * w_exp + education * w_edu + projects * w_proj + preferred * w_pref) / 100)`.
  - Deterministic offline factual evaluation fallback for offline/testing scenarios.
  - Automated retry backoff and Zod schema validation.
- [x] RESTful Evaluation APIs & Workspace Isolation (`server/src/controllers/evaluation.controller.ts` & `routes/evaluation.routes.ts`):
  - `POST /api/evaluations/evaluate-single/:applicationId`: Screens a single candidate application.
  - `POST /api/evaluations/evaluate-batch`: Screens all applications for an open job opening in batch.
  - `GET /api/evaluations/job/:jobId`: Returns ranked candidates, filtering by recommendation/score/search, pagination, and job screening metrics.
  - `GET /api/evaluations/:evaluationId`: Detailed candidate scorecard with citations.
  - `GET /api/evaluations/compare`: Side-by-side comparison for 2 to 5 selected candidates.
  - `PATCH /api/evaluations/:evaluationId/override`: Recruiter manual override of score and recommendation with mandatory justification rationale.
  - `POST /api/evaluations/:evaluationId/re-evaluate`: Force re-evaluation triggering fresh AI screening.
- [x] Recruiter AI Screening Dashboard (`client/src/pages/recruiter/RecruiterAiScreeningPage.tsx`):
  - Active job selector dropdown with total applicant counts.
  - 5 metric cards: Screened / Total applied, Average Match Score, Strong Matches, Potential Matches, and Manual Review Required.
  - Batch screen trigger button with live loading spinner.
  - Ranked Candidates Table: Rank #, candidate details, overall score badge (`#FF6B02`), criteria breakdown mini progress bars, recommendation status badges, and recruiter edited indicator.
  - Candidate Scorecard Modal: Complete weighted breakdown, strengths, missing requirements, resume evidence citations, and interactive Recruiter Manual Override drawer.
  - Side-by-Side Comparison Modal: Dynamic multi-column comparison across 2-5 candidate scorecards.
  - Full official brand styling: `#020108` background, `#0D0B14` cards, `#FF6B02` orange accents and buttons.
- [x] Automated Integration Tests (`server/src/aiEvaluation.test.ts`):
  - 14 automated integration tests covering job setup with weighted criteria, candidate applications, mathematical score verification, missing requirements identification, batch screening, job-level ranking, scorecard retrieval, recruiter manual override, force re-evaluation, multi-candidate comparison, RBAC restrictions, and workspace isolation.
  - **59/59 tests passing across all 6 backend test suites. 0 build errors across client and server.**

---

### Phase 7: Candidate Management & Recruitment Pipeline (COMPLETED)
- [x] Data Model & Pipeline Extensions (`Application.model.ts` & `Job.model.ts`):
  - Added candidate tagging: `tags: string[]`.
  - Added recruiter ownership: `assignedTo: ObjectId (ref User)`.
  - Added comprehensive audit log: `activityTimeline: IActivityTimelineItem[]` recording action (`stage_change`, `tag_updated`, `assigned`, etc.), performer identity, timestamp, details, and metadata.
  - Added custom stage architecture to `Job.model.ts`: `pipelineStages: IPipelineStage[]` supporting dynamic stage creation, custom color accents, and stage ordering.
  - Relaxed strict enum constraint on `Application.status` to support custom pipeline stages seamlessly.
- [x] Candidate Management & Pipeline Controllers (`candidate.controller.ts` & `pipeline.controller.ts`):
  - `GET /api/candidates`: Workspace candidate pool with multi-faceted search (name, email, skills), filtering by job, stage, tag, assigned recruiter, and minimum AI score.
  - Automatic duplicate applicant detection: Calculates workspace-wide email occurrences across different jobs and attaches `isDuplicate: true`.
  - `GET /api/candidates/:applicationId/profile`: Consolidated candidate drawer data including personal profile, resume URL, complete cross-job application history, AI evaluation scorecard, internal notes, and activity timeline.
  - `PATCH /api/candidates/:applicationId/tags`: Add/remove candidate tags with automatic activity logging.
  - `PATCH /api/candidates/:applicationId/assign`: Assign/unassign recruiter with activity logging.
  - `POST /api/candidates/bulk-action`: Bulk stage updates, bulk tagging, bulk recruiter assignment, and bulk rejection.
  - `GET /api/pipeline/:jobId`: Kanban hiring board state with candidates grouped by stage column, stage statistics, and counts.
  - `PATCH /api/pipeline/move-stage`: Stage progression updater with status timeline and activity timeline synchronization.
  - `POST /api/pipeline/bulk-move`: Bulk pipeline stage transition.
  - `PATCH /api/pipeline/:jobId/stages`: Add custom stages and reorder hiring pipelines per job opening.
- [x] Frontend Recruiter Interfaces:
  - `RecruiterCandidatesPage.tsx`:
    - Search and multi-filter ribbon (Job, Stage, Tag, Recruiter, AI Score).
    - Duplicate detection badge alerting recruiters when a candidate has applied to multiple openings.
    - Bulk action toolbar with selection checkboxes (Bulk Move Stage, Bulk Add Tag, Bulk Assign Recruiter, Bulk Reject).
    - Detailed candidate profile drawer with tabbed views: Overview & Skills, Cross-Job Application History, Recruiter Notes with inline note writer, and Activity Timeline.
  - `RecruiterPipelinePage.tsx`:
    - Full Kanban hiring board with default stages: Applied, Screening, Shortlisted, Interview, Selected, Rejected.
    - Smooth native HTML5 Drag and Drop stage movement with optimistic UI updates and backend synchronization.
    - Custom stage creator dialog with custom color picker.
    - Quick candidate card view with inline note addition, AI score badge, tags, and assigned recruiter avatar.
- [x] Automated Integration Tests (`server/src/pipeline.test.ts`):
  - 14 automated integration tests covering workspace setup, duplicate applicant detection, candidate search and filtering, tags update, recruiter assignment, bulk actions, Kanban board column distribution, drag & drop stage transition, bulk stage movement, custom pipeline stage creation, applicant security rejection (403), and workspace isolation.
  - **73/73 tests passing across all 7 backend test suites. 0 build errors across client and server.**

---

### Phase 8: Interview Management & Notification Systems (COMPLETED)
- [x] Data Models & Mongoose Schemas (`Interview.model.ts` & `Notification.model.ts`):
  - `Interview`:
    - Links `applicationId`, `jobId`, `candidateId`, and `workspaceId`.
    - Round types: `screening`, `technical`, `behavioral`, `system_design`, `culture_fit`, `executive`.
    - Status lifecycle: `scheduled`, `rescheduled`, `completed`, `cancelled`.
    - Candidate response tracking: `pending`, `accepted`, `declined`, `reschedule_requested` with candidate notes.
    - Google Calendar sync status (`synced`, `failed`, `not_connected`) and event ID.
    - Interviewer feedback array: 1-5 rating scales for Technical Skills, Communication, and Role Suitability; strengths, concerns, written feedback, and recommendation (`strong_hire`, `hire`, `no_hire`, `strong_no_hire`).
    - Final outcome tracking: `passed`, `failed`, `on_hold` with outcome notes and automatic application stage progression.
    - Cancellation tracking: reason and cancellation timestamp.
  - `Notification`:
    - Target `userId`, workspace scoping, notification types (`application_confirmation`, `shortlist_notification`, `interview_invitation`, `interview_rescheduled`, `interview_cancelled`, `rejection_notification`, `selection_notification`).
    - Title, message, deep links, read status, and read timestamp.
    - Complete email delivery audit record (`attempted`, `status`: `delivered` | `failed` | `skipped`, `provider`, `messageId`, `error`, `sentAt`). *Strict adherence: Real failure states recorded without faking.*
- [x] Services & Integrations:
  - `calendar.service.ts`: Google Calendar OAuth client, interviewer availability freeBusy check, event creation/patching/cancellation, and deterministic Google Meet URL generation (`https://meet.google.com/xxx-yyyy-zzz`).
  - `email.service.ts`: Configurable Resend client with test/dev realistic fallback, strict error logging on network/API failure, and branded HTML templates for all 7 lifecycle events with official colors (`#020108`, `#FF6B02`).
  - `notification.service.ts`: Unified notification dispatcher creating in-app alerts and coordinating email delivery status persistence.
- [x] RESTful API Endpoints:
  - `POST /api/interviews/schedule`: Schedules an interview, creates calendar event, logs activity timeline, and dispatches invitation email.
  - `GET /api/interviews`: Recruiter workspace interviews with filtering by job, candidate, status, round type, date range, and search.
  - `GET /api/interviews/:interviewId`: Interview detail view with feedback scores and candidate metadata.
  - `PATCH /api/interviews/:interviewId/reschedule`: Reschedules interview, updates calendar event, resets candidate response to pending, and notifies candidate.
  - `PATCH /api/interviews/:interviewId/cancel`: Cancels interview with mandatory reason, cancels calendar event, and notifies candidate.
  - `POST /api/interviews/:interviewId/feedback`: Collects interviewer ratings (1-5), strengths, concerns, and hiring recommendation.
  - `PATCH /api/interviews/:interviewId/final-outcome`: Records final outcome (`passed`/`failed`/`on_hold`), updates application status to selected or rejected, and dispatches status email.
  - `GET /api/interviews/candidate/my`: Candidate's personal interview list.
  - `PATCH /api/interviews/:interviewId/respond`: Candidate accepts, declines, or requests reschedule with proposer note.
  - `GET /api/notifications`: Retrieves user notifications with pagination and unread filtering.
  - `GET /api/notifications/unread-count`: Live count of unread notifications.
  - `PATCH /api/notifications/:notificationId/read`: Marks individual notification as read.
  - `PATCH /api/notifications/read-all`: Marks all notifications as read for current user.
- [x] UI & Frontend Experiences:
  - `RecruiterInterviewsPage.tsx`:
    - Filter bar (Job, Status, Round Type, Search) and "+ Schedule Interview" action.
    - Interview cards with Google Meet launcher, calendar sync status pill, candidate response badge, and date/time meta.
    - Schedule Interview modal with candidate picker, round selector, date/time picker, interviewer multi-select, and instructions.
    - Submit Feedback drawer with interactive 1-5 star competency rating inputs (Technical, Communication, Role Suitability), recommendation pills, strengths/concerns tags, and written notes.
    - Reschedule modal and Cancellation with reason dialog.
    - Final Outcome dialog advancing candidate status in the hiring pipeline.
  - `ApplicantNotificationsPage.tsx`:
    - Candidate Hub with tabbed views: "Notifications & Alerts" and "My Scheduled Interviews".
    - Notification feed with email delivery status pills (`Sent via Resend` / `Dev Logged` / `Delivery Failed`), unread badges, and Mark all read button.
    - Scheduled Interviews list with Google Meet launch button, date/time meta, and Candidate Response dialog (Accept / Decline / Request Reschedule with note).
  - `NotificationsPopover.tsx`:
    - Live integration with `/api/notifications` API endpoint, 30s auto-refresh, unread counter pill, mark-all-as-read, and delivery status metadata.
- [x] Automated Integration Tests (`server/src/interview.test.ts`):
  - 12 comprehensive integration tests covering recruiter setup, candidate application, scheduling with Meet link generation, notification delivery audit record, rescheduling, candidate response (accept invitation), workspace interview filtering, interviewer feedback submission with 1-5 ratings, final outcome recording with stage progression, interview cancellation with reason, in-app notification center mark as read and unread counter, applicant security rejection (403), and workspace isolation.
  - **85/85 tests passing across all 8 backend test suites. 0 build errors across client and server.**

---

### Phase 9: Recruitment Analytics & AI Assistant (COMPLETED)
- [x] Recruitment Analytics Engine (`server/src/services/analytics.service.ts`):
  - Real MongoDB aggregation pipelines computing:
    - Overview KPIs: Total jobs, active/draft/closed openings, total applications, shortlisted candidates, scheduled interviews, selected/hired candidates, rejected applications.
    - Application conversion rate (`Math.round((selected / total) * 1000) / 10`) and interview-to-offer rate.
    - Stage-by-stage hiring funnel: Applied -> AI Screening -> Shortlisted -> Interview -> Selected, calculating stage drop-offs, stage conversion %, and cumulative overall conversion %.
    - Job-wise metrics: Application counts, shortlisted/interview/hired/rejected counts, conversion rates, and average AI match scores per position via `$lookup` with `CandidateEvaluation`.
    - Daily/weekly application submission velocity trends via `$dateToString`.
    - Time-to-hire statistics: Minimum, maximum, and average days between candidate submission and offer acceptance.
    - Export generator supporting structured JSON and CSV report downloads.
- [x] Natural Language AI Recruitment Copilot (`server/src/services/aiAssistant.service.ts`):
  - Strictly grounded in authorized workspace database records with enforced tenant boundaries.
  - Read-only execution safety guardrail: Prohibits write operations (`delete`, `drop`, `truncate`, `update`, `modify`, `insert`, `$where`, `eval`) and informs the user that writes require standard UI controls.
  - Natural language intent handlers:
    - `application_volume`: Handles questions like *"How many applications did we receive this month?"* with time-bucket breakdowns.
    - `candidates_by_job`: Handles questions like *"Show candidates for the React developer position"* by resolving matching jobs and extracting applicants with AI match scores.
    - `highest_skill_match`: Handles questions like *"Which candidates have the highest skill match?"* by querying top evaluations and summarizing demonstrated competencies.
    - `awaiting_interviews`: Handles questions like *"How many candidates are awaiting interviews?"* by isolating shortlisted/interview candidates lacking scheduled sessions.
    - `funnel_summary`: Handles questions like *"Summarize the hiring funnel"* with conversion drop-off analysis.
    - `manual_review`: Handles questions like *"Show applications requiring manual review"* by identifying unreadable resumes or evaluations flagged as `manual_review_required`.
    - `general_query`: Grounded synthesis using Gemini 1.5 Flash (with factual deterministic fallback).
- [x] RESTful API Endpoints (`analytics.routes.ts` & `aiAssistant.routes.ts`):
  - `GET /api/analytics/overview`: High-level recruitment KPIs, funnel, trends, and job metrics with date presets (`7d`, `30d`, `90d`, `1y`, `all`) and job filtering.
  - `GET /api/analytics/funnel`: Detailed hiring funnel stage conversion and drop-off counts.
  - `GET /api/analytics/job-metrics`: Sourcing and conversion metrics by job opening.
  - `GET /api/analytics/time-to-hire`: Time-to-hire statistics.
  - `GET /api/analytics/export`: Formats CSV or JSON summary reports for external auditing.
  - `POST /api/assistant/query`: Processes natural language recruiting queries with safety guardrails.
  - `GET /api/assistant/quick-prompts`: Provides recommended prompt chips.
- [x] UI & Frontend Experiences (`RecruiterAnalyticsPage.tsx`):
  - Top header with time-range preset selector (`7d`, `30d`, `90d`, `1y`, `all`), job opening filter dropdown, and CSV export button.
  - 8 core KPI cards: Total Applications, Active Jobs, Shortlisted Candidates, Interviews Scheduled, Hired, Rejected, Conversion Rate, and Average Time-to-Hire.
  - Visual Recharts:
    - Hiring Funnel Bar Chart with brand styling (`#FF6B02`) and stage conversion percentages.
    - Application Velocity Trends Area Chart with gradient fill and date tooltips.
  - Job-Wise Performance Table: Sortable and searchable table with status pills, application volumes, conversion rates, and AI match badges.
  - Interactive AI Copilot Modal / Drawer:
    - Real-time chat dialogue with assistant welcome message, suggested prompt chips, and message history.
    - Quick prompt chips for instant pipeline lookups.
    - Read-only security badge affirming zero hallucination and strict tenant grounding.
- [x] Automated Integration Tests (`server/src/analytics.test.ts`):
  - 17 comprehensive tests verifying recruiter workspace setup, multi-job application seeding, pipeline stage progression, overview KPI calculations, hiring funnel drop-off analysis, time-to-hire computation, job-wise metrics, date range filtering, CSV/JSON report exports, AI Assistant intents A through F, safety guardrails preventing write operations, quick prompts endpoint, applicant RBAC rejection (403), and foreign workspace isolation.
  - **102/102 tests passing across all 9 backend test suites. 0 build errors across client and server.**

---

### Phase 8: Interview Management & Notification Systems (COMPLETED)
- [x] Data Models & Mongoose Schemas (`Interview.model.ts` & `Notification.model.ts`):
  - `Interview`:
    - Links `applicationId`, `jobId`, `candidateId`, and `workspaceId`.
    - Round types: `screening`, `technical`, `behavioral`, `system_design`, `culture_fit`, `executive`.
    - Status lifecycle: `scheduled`, `rescheduled`, `completed`, `cancelled`.
    - Candidate response tracking: `pending`, `accepted`, `declined`, `reschedule_requested` with candidate notes.
    - Google Calendar sync status (`synced`, `failed`, `not_connected`) and event ID.
    - Interviewer feedback array: 1-5 rating scales for Technical Skills, Communication, and Role Suitability; strengths, concerns, written feedback, and recommendation (`strong_hire`, `hire`, `no_hire`, `strong_no_hire`).
    - Final outcome tracking: `passed`, `failed`, `on_hold` with outcome notes and automatic application stage progression.
    - Cancellation tracking: reason and cancellation timestamp.
  - `Notification`:
    - Target `userId`, workspace scoping, notification types (`application_confirmation`, `shortlist_notification`, `interview_invitation`, `interview_rescheduled`, `interview_cancelled`, `rejection_notification`, `selection_notification`).
    - Title, message, deep links, read status, and read timestamp.
    - Complete email delivery audit record (`attempted`, `status`: `delivered` | `failed` | `skipped`, `provider`, `messageId`, `error`, `sentAt`). *Strict adherence: Real failure states recorded without faking.*
- [x] Services & Integrations:
  - `calendar.service.ts`: Google Calendar OAuth client, interviewer availability freeBusy check, event creation/patching/cancellation, and deterministic Google Meet URL generation (`https://meet.google.com/xxx-yyyy-zzz`).
  - `email.service.ts`: Configurable Resend client with test/dev realistic fallback, strict error logging on network/API failure, and branded HTML templates for all 7 lifecycle events with official colors (`#020108`, `#FF6B02`).
  - `notification.service.ts`: Unified notification dispatcher creating in-app alerts and coordinating email delivery status persistence.
- [x] RESTful API Endpoints:
  - `POST /api/interviews/schedule`: Schedules an interview, creates calendar event, logs activity timeline, and dispatches invitation email.
  - `GET /api/interviews`: Recruiter workspace interviews with filtering by job, candidate, status, round type, date range, and search.
  - `GET /api/interviews/:interviewId`: Interview detail view with feedback scores and candidate metadata.
  - `PATCH /api/interviews/:interviewId/reschedule`: Reschedules interview, updates calendar event, resets candidate response to pending, and notifies candidate.
  - `PATCH /api/interviews/:interviewId/cancel`: Cancels interview with mandatory reason, cancels calendar event, and notifies candidate.
  - `POST /api/interviews/:interviewId/feedback`: Collects interviewer ratings (1-5), strengths, concerns, and hiring recommendation.
  - `PATCH /api/interviews/:interviewId/final-outcome`: Records final outcome (`passed`/`failed`/`on_hold`), updates application status to selected or rejected, and dispatches status email.
  - `GET /api/interviews/candidate/my`: Candidate's personal interview list.
  - `PATCH /api/interviews/:interviewId/respond`: Candidate accepts, declines, or requests reschedule with proposer note.
  - `GET /api/notifications`: Retrieves user notifications with pagination and unread filtering.
  - `GET /api/notifications/unread-count`: Live count of unread notifications.
  - `PATCH /api/notifications/:notificationId/read`: Marks individual notification as read.
  - `PATCH /api/notifications/read-all`: Marks all notifications as read for current user.
- [x] UI & Frontend Experiences:
  - `RecruiterInterviewsPage.tsx`:
    - Filter bar (Job, Status, Round Type, Search) and "+ Schedule Interview" action.
    - Interview cards with Google Meet launcher, calendar sync status pill, candidate response badge, and date/time meta.
    - Schedule Interview modal with candidate picker, round selector, date/time picker, interviewer multi-select, and instructions.
    - Submit Feedback drawer with interactive 1-5 star competency rating inputs (Technical, Communication, Role Suitability), recommendation pills, strengths/concerns tags, and written notes.
    - Reschedule modal and Cancellation with reason dialog.
    - Final Outcome dialog advancing candidate status in the hiring pipeline.
  - `ApplicantNotificationsPage.tsx`:
    - Candidate Hub with tabbed views: "Notifications & Alerts" and "My Scheduled Interviews".
    - Notification feed with email delivery status pills (`Sent via Resend` / `Dev Logged` / `Delivery Failed`), unread badges, and Mark all read button.
    - Scheduled Interviews list with Google Meet launch button, date/time meta, and Candidate Response dialog (Accept / Decline / Request Reschedule with note).
  - `NotificationsPopover.tsx`:
    - Live integration with `/api/notifications` API endpoint, 30s auto-refresh, unread counter pill, mark-all-as-read, and delivery status metadata.
- [x] Automated Integration Tests (`server/src/interview.test.ts`):
  - 12 comprehensive integration tests covering recruiter setup, candidate application, scheduling with Meet link generation, notification delivery audit record, rescheduling, candidate response (accept invitation), workspace interview filtering, interviewer feedback submission with 1-5 ratings, final outcome recording with stage progression, interview cancellation with reason, in-app notification center mark as read and unread counter, applicant security rejection (403), and workspace isolation.
  - **85/85 tests passing across all 8 backend test suites. 0 build errors across client and server.**

---

### Phase 7: Candidate Management & Recruitment Pipeline (COMPLETED)
- [x] Data Model & Pipeline Extensions (`Application.model.ts` & `Job.model.ts`):
  - Added candidate tagging: `tags: string[]`.
  - Added recruiter ownership: `assignedTo: ObjectId (ref User)`.
  - Added comprehensive audit log: `activityTimeline: IActivityTimelineItem[]` recording action (`stage_change`, `tag_updated`, `assigned`, etc.), performer identity, timestamp, details, and metadata.
  - Added custom stage architecture to `Job.model.ts`: `pipelineStages: IPipelineStage[]` supporting dynamic stage creation, custom color accents, and stage ordering.
  - Relaxed strict enum constraint on `Application.status` to support custom pipeline stages seamlessly.
- [x] Candidate Management & Pipeline Controllers (`candidate.controller.ts` & `pipeline.controller.ts`):
  - `GET /api/candidates`: Workspace candidate pool with multi-faceted search (name, email, skills), filtering by job, stage, tag, assigned recruiter, and minimum AI score.
  - Automatic duplicate applicant detection: Calculates workspace-wide email occurrences across different jobs and attaches `isDuplicate: true`.
  - `GET /api/candidates/:applicationId/profile`: Consolidated candidate drawer data including personal profile, resume URL, complete cross-job application history, AI evaluation scorecard, internal notes, and activity timeline.
  - `PATCH /api/candidates/:applicationId/tags`: Add/remove candidate tags with automatic activity logging.
  - `PATCH /api/candidates/:applicationId/assign`: Assign/unassign recruiter with activity logging.
  - `POST /api/candidates/bulk-action`: Bulk stage updates, bulk tagging, bulk recruiter assignment, and bulk rejection.
  - `GET /api/pipeline/:jobId`: Kanban hiring board state with candidates grouped by stage column, stage statistics, and counts.
  - `PATCH /api/pipeline/move-stage`: Stage progression updater with status timeline and activity timeline synchronization.
  - `POST /api/pipeline/bulk-move`: Bulk pipeline stage transition.
  - `PATCH /api/pipeline/:jobId/stages`: Add custom stages and reorder hiring pipelines per job opening.
- [x] Frontend Recruiter Interfaces:
  - `RecruiterCandidatesPage.tsx`:
    - Search and multi-filter ribbon (Job, Stage, Tag, Recruiter, AI Score).
    - Duplicate detection badge alerting recruiters when a candidate has applied to multiple openings.
    - Bulk action toolbar with selection checkboxes (Bulk Move Stage, Bulk Add Tag, Bulk Assign Recruiter, Bulk Reject).
    - Detailed candidate profile drawer with tabbed views: Overview & Skills, Cross-Job Application History, Recruiter Notes with inline note writer, and Activity Timeline.
  - `RecruiterPipelinePage.tsx`:
    - Full Kanban hiring board with default stages: Applied, Screening, Shortlisted, Interview, Selected, Rejected.
    - Smooth native HTML5 Drag and Drop stage movement with optimistic UI updates and backend synchronization.
    - Custom stage creator dialog with custom color picker.
    - Quick candidate card view with inline note addition, AI score badge, tags, and assigned recruiter avatar.
- [x] Automated Integration Tests (`server/src/pipeline.test.ts`):
  - 14 automated integration tests covering workspace setup, duplicate applicant detection, candidate search and filtering, tags update, recruiter assignment, bulk actions, Kanban board column distribution, drag & drop stage transition, bulk stage movement, custom pipeline stage creation, applicant security rejection (403), and workspace isolation.
  - **73/73 tests passing across all 7 backend test suites. 0 build errors across client and server.**

---

### Phase 13: TechLight Complete Premium UI/UX Redesign (Editorial Monochrome Aesthetic)
- [x] **TechLight Design System & Tokens**:
  - Main background: `#FFFFFF`
  - Primary text: `#111111`
  - Top navigation bar: `#202124`
  - Secondary background: `#F5F6F7`
  - Secondary text: `#777777`
  - Border colour: `#E5E5E5`
  - Primary button: `#111111`, Button text: `#FFFFFF`
  - Hover background: `#EEEEEE`
  - Eliminated purple/blue AI gradients, neon colors, rainbow colors, excessive glassmorphism, and heavy shadows.
- [x] **Public Website (`LandingPage.tsx`)**:
  - Thin charcoal-black top information bar (`#202124`) with legal, contact, and social links.
  - Minimal white navigation bar with logo and clear CTAs.
  - Large bold editorial hero headline: *"Smarter Hiring. Better Talent. Faster Decisions."*
  - Interactive platform preview composition with drag-and-drop resume upload and live AI extraction test.
  - Split-layout platform introduction: *"Everything You Need to Hire Better."*
  - Structured 8-feature grid for verified platform capabilities.
  - 4-step workflow: *01 Create a Job*, *02 Discover Candidates*, *03 Evaluate Applications*, *04 Manage Hiring*.
  - Multi-tab interactive product showcase (Screening Matrix, Pipeline Kanban, Analytics Funnel).
  - Clean benefits grid and final CTA card: *"Build Your Next Great Team."*
  - Dark TechLight footer with copyright, links, and compliance badges.
- [x] **Authentication (`LoginPage.tsx` & `RegisterPage.tsx`)**:
  - Clean white background, thin borders, centered panels.
  - Dual-role support (Hiring Manager / Job Seeker) with instant toggle.
  - Show/hide password visibility toggle, remember me, forgot password modal.
  - Complete backend integration with zero simulated or fake logins.
- [x] **Recruiter Dashboard Shell & Workspace Modules**:
  - Responsive sidebar with clean `#F5F6F7` background, `#E5E5E5` borders, and `#111111` active states.
  - Complete TechLight styling across Overview, Jobs, Candidates, AI Screening, Pipeline, Interviews, Analytics, and Settings.
  - Working `/dashboard` redirect route to `/recruiter/overview`.
- [x] **Verification & Quality Checks**:
  - TypeScript & Vite build: 0 errors (`tsc -b && vite build` passed in 1.72s).
  - Backend Vitest Suite: 148/148 tests passing across 12 test files.
  - Playwright End-to-End Suite: 5/5 tests passing in 3.0s.

---

### Phase 14: Apple iOS-Inspired Refinement (Curves, Smooth Motion & Tactile Feedback)
- [x] **Curved Geometry Language**:
  - Main cards: 18–24px border radius (`rounded-2xl` / `rounded-[20px]`).
  - Large sections & containers: 24–32px border radius (`rounded-3xl` / `rounded-[28px]` / `rounded-[32px]`).
  - Buttons: 12–16px (`rounded-xl`) and pill-shaped badges (`rounded-full`).
  - Input fields: 12–16px (`rounded-xl`).
  - Modals & popups: 20–28px (`rounded-3xl` / `rounded-[24px]`).
- [x] **Smooth Transitions & Easing**:
  - Configured native iOS cubic-bezier easing curve (`cubic-bezier(0.16, 1, 0.3, 1)`).
  - Smooth page and section scrolling (`scroll-behavior: smooth`).
  - Card elevation hover animations (`hover:-translate-y-0.5 hover:shadow-ios-sm transition-all duration-200 ease-ios`).
  - Tactile button press feedback (`active:scale-[0.98]`).
  - Clean focus states on inputs (`focus:ring-2 focus:ring-[#111111]/10 focus:border-[#111111]`).
- [x] **Color Palette Fidelity Preserved**:
  - Kept strict TechLight monochrome palette (`#FFFFFF` background, `#111111` text & buttons, `#202124` topbar/footer, `#F5F6F7` secondary surfaces, `#E5E5E5` thin borders, `#777777` secondary text).
- [x] **Full-Stack Verification**:
  - Client production build: 0 TypeScript / bundling errors.
  - Vitest server tests: 148/148 passing across 12 test files.
  - Playwright E2E tests: 5/5 passing in 3.4s.

---

### Phase 15: Header Streamlining & Premium Pricing Section
- [x] **Top Announcement Strip Removal**:
  - Completely removed the charcoal top announcement bar (`#202124`), its status badges, sublinks, and social icons.
  - Zero reserved empty space left at top; the sticky white navigation bar sits directly at top: 0.
- [x] **Main Navigation Streamlined**:
  - Links: *Home*, *Platform*, *Features*, *Pricing*, *About*, *Login*, *Get Started*.
  - Smooth scroll to `#pricing`.
  - Brand heading `HIRE FLOW AI` & `INTELLIGENT ATS` preserved for E2E compliance.
- [x] **Apple iOS-Inspired Pricing Section (`#pricing`)**:
  - Monthly vs. Yearly billing toggle with a dynamic 20% discount badge.
  - **Starter Plan**: ₹0 forever free, up to 3 active jobs, basic applicant directory, layout-aware resume parsing.
  - **Professional Plan**: ₹999/mo (₹799/mo on annual billing). Prominent styling, "Most Popular" pill badge, unlimited jobs, verifiable AI screening, candidate matching, Kanban pipeline, analytics.
  - **Enterprise Plan**: Custom scale, multi-tenant workspace isolation, RBAC controls, MCP server, API integrations, and dedicated SLA.
- [x] **Interactive Enterprise Inquiry Modal**:
  - Built-in `Dialog` inquiry modal with contact fields and interactive submission feedback.
- [x] **Regression & E2E Validation**:
  - Production build: `vite build` 0 errors in 1.76s.
  - Vitest server tests: 148/148 passing.
  - Playwright E2E tests: 5/5 passing.

---

### Phase 16: Complete 4-Tier Subscription & Pricing System (COMPLETED)
- [x] **4 Subscription Tiers Configured**:
  - **FREE**: ₹0/mo (1 active job, 25 candidate profiles, basic tracking, basic dashboard, email support).
  - **STARTER**: ₹999/mo (Yearly: ₹799/mo, ₹9,588/yr, Save ₹2,400; 5 active jobs, 250 candidate profiles, AI resume screening, candidate filtering, pipeline, basic analytics, email support).
  - **PROFESSIONAL (MOST POPULAR)**: ₹2,499/mo (Yearly: ₹1,999/mo, ₹23,988/yr, Save ₹6,000; 25 active jobs, 2,500 candidate profiles, advanced AI resume analysis, AI candidate matching, ranking, interview scheduling, advanced analytics, priority support).
  - **ENTERPRISE**: Custom quote (unlimited jobs, custom candidate limits, advanced AI workflows, multi-team RBAC, dedicated account manager, SLA).
- [x] **Monthly/Yearly Billing Toggle**:
  - Dynamic 20% annual discount calculations with clear savings tags and total annual billing amounts.
- [x] **Full Feature Comparison Matrix**:
  - Multi-category breakdown across *Capacity & Candidate Volume*, *AI Screening & Intelligence*, *Pipeline & Workflow Automation*, and *Security, Isolation & Integrations*.
- [x] **Backend Plan Limit Enforcement**:
  - Enforced in `server/src/controllers/job.controller.ts` (`createJob`, `updateJob`, `updateJobStatus`) blocking publishing when `activeJobsCount >= plan.limits.activeJobs` with HTTP 403.
  - Draft creation remains available so recruiters never lose requisition drafts.
- [x] **Recruiter Dashboard Plan & Quota Usage Integration**:
  - Real-time Quota Usage Bar in `RecruiterOverviewPage.tsx` displaying live active jobs and candidate profile utilization gauges with limit warnings.
  - "Manage Plan" modal allowing recruiters to upgrade tiers or submit enterprise inquiries directly inside their workspace.
- [x] **Full-Stack Test & Visual Verification**:
  - 148/148 Vitest server tests passing.
  - Client production build: 0 TypeScript / bundling errors.
  - Playwright E2E tests (`e2e/pricing.spec.ts` & `e2e/e2e-quality.spec.ts`): 10/10 passing in 7.8s total.
  - Visual artifacts saved to artifact directory.

---

### Phase 17: Continuous Horizontal Card-Scrolling Marquee Stream (COMPLETED)
- [x] **Seamless Multi-Row Infinite Marquee Architecture**:
  - Built reusable `ContinuousCardMarquee` and `MarqueeCard` components in `client/src/components/showcase/ContinuousCardMarquee.tsx`.
  - Configured 3 horizontal rows moving continuously from right to left using GPU-accelerated CSS keyframe transforms (`translate3d`).
  - Seamless zero-jump loop achieved by duplicating card arrays (`[...cards, ...cards]`) with `-50%` translation.
  - Staggered speeds across rows: Row 1 (`42s`), Row 2 (`32s` - faster staggered throughput), Row 3 (`48s` - slower parallax depth).
- [x] **Realistic SaaS UI Recruitment Cards**:
  - **Candidate Cards**: Sophia Vance (Staff Systems Architect), Marcus Chen (Lead ML Engineer), Elena Rostova (Product Designer), Aria Montgomery (Eng Manager).
  - **AI Citations**: PyMuPDF-extracted resume quotes, criteria fit scores, and page/paragraph verification.
  - **Interview Management**: Technical deep dive calendar schedules with Google Meet integration and live time slots.
  - **Pipeline Transitions**: Dynamic stage shifts (Screening → Panel) with recruiter notes and fit scores.
  - **Semantic Radar**: Multi-criteria weighted rubrics (Architecture, TypeScript, Leadership) with progress bars.
  - **Active Requisitions**: Department, location, applicant counts, and quota status.
  - **Offer Finalization**: Extended compensation packages, equity, and audit-verified SLAs.
  - **MCP Client Protocol**: Claude Desktop queries and authorized workspace tokens.
- [x] **Interactive & Visual Polish**:
  - Smooth edge fading on both left and right sides via `-webkit-mask-image` and soft gradient overlays.
  - Apple liquid glass aesthetic: `bg-white/88 backdrop-blur-md`, subtle specular highlights, `rounded-[20px]`, and soft layered shadows.
  - Interactive hover pause: freezes animation smoothly when hovering over any card.
  - Responsive layout for desktop, tablet, and mobile devices.
  - Respects `prefers-reduced-motion`.
- [x] **Full-Stack Verification**:
  - 148/148 Vitest server tests passing.
  - Client production build: 0 TypeScript / bundling errors.
  - Playwright E2E tests (`e2e/marquee.spec.ts`): 2/2 tests passed in 1.2s.
  - Complete Playwright suite: 12/12 tests passing across quality, pricing, and marquee in 7.2s.
  - Screenshot captured at `screenshots/continuous_card_marquee.png`.

---

### Key Architectural Decisions
1. **Monorepo / Workspace Layout**: Client and server are organized as distinct npm workspaces sharing unified root scripts (`npm run dev`, `npm run build`, `npm test`).
2. **Resume Parsing Strategy**: Hybrid approach using Python's high-fidelity libraries (`PyMuPDF` for vector/layout text in PDFs and `python-docx` for Word documents) via a clean subprocess/IPC boundary, feeding structured text directly into the Node.js Gemini AI screening engine.
3. **Dual Role Separation**: Strict role boundaries between `recruiter` (workspace-scoped access) and `applicant` (isolated private candidate profile & applications).
4. **Resilient AI Pipeline**: Structured JSON schemas enforced on Google Gemini responses, with fallback verification to eliminate hallucinations or fabricated resume evidence.
