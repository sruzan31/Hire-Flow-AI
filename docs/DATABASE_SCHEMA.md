# HireFlow AI — Database Schema Specification

This document details the MongoDB collections, schema definitions, indexes, and relationship constraints across HireFlow AI.

---

## 1. Entity-Relationship Overview

```mermaid
erDiagram
    User ||--o{ Membership : "has"
    Workspace ||--o{ Membership : "includes"
    Workspace ||--o{ Job : "owns"
    Job ||--o{ Application : "receives"
    User ||--o{ Application : "submits"
    Application ||--o| ParsedResume : "associates"
    Application ||--o| CandidateEvaluation : "evaluated by"
    Application ||--o{ Interview : "schedules"
    User ||--o{ Notification : "receives"
    Workspace ||--o{ McpAuditLog : "audits"
```

---

## 2. Collections & Schema Details

### A. `users` Collection (`User.model.ts`)
| Field | Type | Attributes | Description |
| :--- | :--- | :--- | :--- |
| `_id` | ObjectId | Primary Key | Unique user identifier |
| `email` | String | Unique, Indexed, Lowercase | User email address |
| `passwordHash` | String | `select: false` | Bcrypt hashed password (salt 12) |
| `name` | String | Required | User full name |
| `role` | String | Enum: `recruiter`, `applicant`, `admin` | User role boundary |
| `activeWorkspaceId` | ObjectId | Ref: `Workspace` | Default active workspace |
| `isEmailVerified`| Boolean | Default: `false` | Email verification flag |
| `passwordResetToken`| String | `select: false` | SHA-256 hashed reset token |
| `passwordResetExpires`| Date | — | Expiration timestamp (1 hr) |

### B. `workspaces` Collection (`Workspace.model.ts`)
| Field | Type | Attributes | Description |
| :--- | :--- | :--- | :--- |
| `_id` | ObjectId | Primary Key | Unique workspace ID |
| `name` | String | Required | Workspace organizational name |
| `slug` | String | Unique, Indexed | URL-friendly unique slug |
| `ownerId` | ObjectId | Ref: `User` | Creator / Owner of organization |
| `plan` | String | Enum: `starter`, `growth`, `enterprise` | Subscription tier |

### C. `memberships` Collection (`Membership.model.ts`)
- **Compound Index:** `{ workspaceId: 1, userId: 1 }` (Unique).
- **Roles:** `owner`, `admin`, `recruiter`, `viewer`.
- **Status:** `active`, `invited`, `suspended`.

### D. `jobs` Collection (`Job.model.ts`)
| Field | Type | Attributes | Description |
| :--- | :--- | :--- | :--- |
| `workspaceId` | ObjectId | Ref: `Workspace`, Indexed | Multi-tenant tenant boundary |
| `title` | String | Required, Text Indexed | Job position title |
| `slug` | String | Unique | Public URL slug |
| `department` | String | Indexed | Department name |
| `status` | String | Enum: `draft`, `published`, `paused`, `closed` | Publication state |
| `screeningWeights` | Object | `{ skills, experience, projects, education, preferredSkills }` | Criteria evaluation weights |
| `pipelineStages` | Array | `[{ id, name, color, order }]` | Configurable Kanban stages |
- **Compound Indexes:** `{ workspaceId: 1, status: 1, createdAt: -1 }`, `{ title: "text", department: "text", description: "text" }`.

### E. `applications` Collection (`Application.model.ts`)
- **Compound Index:** `{ jobId: 1, candidateId: 1 }` (Unique: prevents duplicate submissions).
- **Compound Index:** `{ workspaceId: 1, status: 1, submittedAt: -1 }`.
- **Attributes:**
  - `status`: Current hiring stage (`applied`, `screening`, `shortlisted`, `interview`, `selected`, `rejected`).
  - `statusTimeline`: Historical transition timestamps and stage notes.
  - `internalNotes`: Confidential recruiter notes (`select: false` on applicant views).
  - `resumeUrl` & `resumeFilename`: Stored resume reference.

### F. `parsed_resumes` Collection (`ParsedResume.model.ts`)
- **Compound Index:** `{ fileHash: 1, candidateId: 1 }` (Deduplication).
- **Attributes:** `mimeType`, `fileHash`, `status` (`uploaded`, `processing`, `completed`, `failed`, `manual_review_required`), `parsedData`, `uncertainFields`, `processingTimeMs`.

### G. `candidate_evaluations` Collection (`CandidateEvaluation.model.ts`)
- **Compound Index:** `{ applicationId: 1, jobId: 1 }` (Unique).
- **Attributes:** `overallScore` (0–100), `recommendation` (`strong_match`, `potential_match`, `manual_review_required`), `criteriaScores`, `strengths`, `uncertainties`, `aiModel`, `promptVersion`.

### H. `interviews` Collection (`Interview.model.ts`)
- **Compound Indexes:** `{ workspaceId: 1, scheduledAt: 1 }`, `{ candidateId: 1, scheduledAt: 1 }`.
- **Attributes:** `title`, `roundType`, `status`, `scheduledAt`, `durationMinutes`, `meetingLink`, `interviewers`, `feedback`, `calendarEventId`.

### I. `mcp_audit_logs` Collection (`McpAuditLog.model.ts`)
- **Compound Indexes:** `{ workspaceId: 1, toolName: 1, timestamp: -1 }`, `{ workspaceId: 1, timestamp: -1 }`.
- **Attributes:** `workspaceId`, `userId`, `clientType`, `toolName`, `parameters`, `ipAddress`, `status`, `executionTimeMs`, `timestamp`.
