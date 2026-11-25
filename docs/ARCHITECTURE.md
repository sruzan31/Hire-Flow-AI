# HireFlow AI — System Architecture Specification

## 1. Executive Architecture Overview

HireFlow AI is an enterprise-grade AI-powered Applicant Tracking System (ATS) and talent intelligence platform. It features a decoupled, multi-tenant cloud architecture that provides end-to-end recruitment management: from public job discovery and high-throughput application ingestion, to PyMuPDF document extraction, Gemini 1.5 Flash evaluation, drag-and-drop Kanban pipelining, and automated calendar/notification systems.

```mermaid
flowchart TD
    subgraph ClientLayer ["Client Layer (React 18 + Vite SPA)"]
        Landing["Landing & Discovery Portal"]
        RecruiterUI["Recruiter Dashboard & Kanban Board"]
        ApplicantPortal["Candidate Application Portal"]
        AICopilot["Recruiting AI Assistant Drawer"]
    end

    subgraph APILayer ["API & Business Logic Layer (Node.js + Express)"]
        Gateway["Express HTTP Gateway / Security Guards"]
        AuthModule["JWT & HTTP-Only Cookie Auth"]
        TenantScoper["Multi-Tenant Workspace Context Scoper"]
        JobService["Job Management & Weighted Criteria"]
        AppService["Application Pipeline & Stage State Machine"]
        MCPService["Model Context Protocol (MCP) Server"]
    end

    subgraph AIAndParsing ["AI & Processing Engines"]
        GeminiAPI["Google Gemini 1.5 Flash API"]
        PyParser["PyMuPDF & python-docx Parser Engine"]
    end

    subgraph DataAndStorage ["Persistence & Integration"]
        MongoAtlas[("MongoDB Atlas<br/>Multi-Tenant Sharded Models")]
        CloudStore["Cloudinary / AWS S3 Resume Storage"]
        EmailService["Resend Transactional Email"]
        CalService["Google Calendar OAuth API"]
    end

    ClientLayer -->|HTTPS REST & Cookies| Gateway
    Gateway --> AuthModule
    Gateway --> TenantScoper
    TenantScoper --> JobService
    TenantScoper --> AppService
    Gateway --> MCPService

    AppService -->|Child Process / CLI| PyParser
    AppService -->|Prompt Evaluation| GeminiAPI
    AppService -->|Persist Resumes| CloudStore
    AppService -->|Mutate Records| MongoAtlas
    AppService -->|Dispatch Notifications| EmailService
    AppService -->|Sync Invites| CalService
```

---

## 2. Component Architecture

### A. Frontend Application (`client/` or `frontend/`)
- **Technology Stack:** React 18, Vite, TypeScript, Tailwind CSS, Framer Motion, Lucide Icons, Recharts.
- **Official Brand Design System:**
  - Background: `#020108`
  - Accent Highlight: `#FF6B02`
  - Elevated Surfaces: `#0D0B14`, `#17141F`
  - Borders: `#292532`
- **Routing & State:**
  - Dynamic client-side routing via React Router v6.
  - Role-based route shields: `RecruiterRoute` and `ApplicantRoute`.
  - Context Providers: `AuthContext` (persisting memberships, active workspace, and session tokens) and `ThemeContext` (persisting user appearance modes).

### B. Backend Application (`server/` or `backend/`)
- **Technology Stack:** Node.js, Express, TypeScript, Mongoose ODM, Zod.
- **Security & Multi-Tenancy:**
  - Automatic workspace provisioning on recruiter sign-up.
  - Strict multi-tenant data isolation: all database lookups incorporate `workspaceId: req.workspace._id`.
  - IDOR & Broken Access Control protection on all candidate applications and evaluations.
  - Strict Zod schema typing prevents NoSQL object injection (`$gt`, `$ne`).
  - Magic-byte file validation (`%PDF`, `PK\x03\x04`) blocks malicious file uploads.
- **Model Context Protocol (MCP):**
  - Read-only tools exposing recruitment metrics, candidates, jobs, and evaluations to external AI assistants with rate limiting and audit logging.

### C. Resume Parsing Engine (`resume-parser/`)
- **Technology Stack:** Python 3, PyMuPDF (`fitz`), `python-docx`.
- **Extraction Capabilities:**
  - Two-column block-aware layout analysis.
  - Entity recognition for candidate contact information, skills, work experience, education, projects, and certifications.
  - Automatic detection of sparse/scanned documents triggering `manual_review_required`.
  - Duplicate upload prevention via SHA-256 content hashing.

---

## 3. Communication Protocols & Security Boundaries

1. **Authentication:** Dual-token JWT architecture (15-minute access token + 7-day rotatable refresh token stored in HTTP-only `SameSite=none` cookies).
2. **CORS:** Configured with dynamic origin whitelist (`CLIENT_URL` + `CORS_ORIGINS`).
3. **Database Security:** MongoDB Atlas with SSL/TLS, IP access lists, and connection pooling (`maxPoolSize: 20`).
