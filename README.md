# Hire Flow AI — Full-Stack AI Recruitment Platform

Hire Flow AI is an enterprise-grade Applicant Tracking System (ATS) and recruitment platform inspired by modern hiring platforms like binary.so. Built with React, TypeScript, Express, MongoDB, Google Gemini AI, and a dedicated Python resume parsing engine.

---

## System Architecture

```
hire-flow-ai/
├── client/                 # React 18 + TypeScript + Vite + Tailwind CSS + Framer Motion
│   ├── src/
│   │   ├── components/     # Reusable UI component library (shadcn/ui style)
│   │   ├── layouts/        # Recruiter & Applicant layouts
│   │   ├── pages/          # Recruiter dashboard & Applicant portal views
│   │   ├── services/       # Axios API clients
│   │   ├── types/          # Shared TypeScript interfaces
│   │   └── App.tsx         # Routing & application root
│   └── vite.config.ts
│
├── server/                 # Node.js + Express + TypeScript + Mongoose
│   ├── src/
│   │   ├── config/         # Environment & MongoDB connection
│   │   ├── controllers/    # Request handlers
│   │   ├── middleware/     # Auth, roles, validation, error handling
│   │   ├── models/         # Mongoose schema definitions
│   │   ├── routes/         # Express API routes
│   │   ├── services/       # Gemini AI, Email, Storage, Calendar
│   │   ├── utils/          # Helper functions
│   │   ├── app.ts          # Express application factory
│   │   └── server.ts       # Server bootstrap & graceful shutdown
│   └── tsconfig.json
│
├── resume-parser/          # Python 3 Resume Extraction Engine
│   ├── parser.py           # PyMuPDF & python-docx extraction CLI
│   ├── requirements.txt    # PyMuPDF, python-docx
│   └── venv/               # Isolated virtual environment
│
├── .env.example            # Documented environment variables template
├── package.json            # Root workspace orchestrator
└── PROGRESS.md             # Development milestone tracker
```

---

## Core Technologies

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Framer Motion, Recharts, Lucide React
- **Backend**: Node.js, Express, TypeScript, Mongoose (MongoDB), JWT, HTTP-only Cookies
- **AI Engine**: Google Gemini API (`@google/generative-ai`)
- **Document Processing**: Python 3, PyMuPDF (`fitz`), `python-docx`
- **Testing**: Vitest, TypeScript typecheckers

---

## Getting Started

### 1. Prerequisites
- Node.js >= 18 (Tested on v24)
- Python >= 3.9
- MongoDB (Local instance or MongoDB Atlas URI)

### 2. Environment Configuration
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Update the required variables, particularly `GEMINI_API_KEY` and `MONGODB_URI`.

### 3. Install Dependencies
```bash
# Install root and workspace dependencies
npm install

# Setup Python resume parser
cd resume-parser
python3 -m venv venv
./venv/bin/pip install -r requirements.txt
cd ..
```

### 4. Running the Application
```bash
# Start both server and client concurrently
npm run dev

# Or run separately:
npm run dev:server   # Starts backend on http://localhost:5000
npm run dev:client   # Starts frontend on http://localhost:5173
```

---

## Model Context Protocol (MCP) Server

HireFlow AI includes a secure, enterprise-ready **Model Context Protocol (MCP)** server providing structured tools for authorized AI clients (Claude Desktop, Cursor, Antigravity, and autonomous recruitment agents):
- `list_jobs`: List active jobs scoped to workspace.
- `get_job_details`: Full specifications and screening criteria.
- `search_candidates`: Multi-parameter skill, stage, and experience candidate search.
- `get_candidate_profile`: Sanitized candidate career and background details.
- `get_screening_results`: Gemini AI match scores and verified strengths.
- `get_application_status`: Real-time application stage and timeline history.
- `get_hiring_pipeline`: Stage rosters and pipeline distribution.
- `get_recruitment_analytics`: Recruitment funnel and time-to-hire metrics.

All tools enforce strict multi-tenant workspace isolation, read-only guarantees, rate limiting (60 req/min), confidential note shielding, and immutable audit logging.
- **MCP Documentation:** [MCP.md](file:///Users/ksruzanroy/Desktop/Hire%20Flow%20AI/docs/MCP.md)

---

## Production Deployment

HireFlow AI is designed for seamless deployment across modern cloud platforms:
- **Frontend SPA:** Vercel (Configured with Vite output directory `dist`)
- **Backend API:** Render (Node.js runtime with automatic health checks on `/api/health`)
- **Database:** MongoDB Atlas (Mongoose connection pool, automatic compound indexing)
- **File Storage:** Cloudinary or AWS S3 (Configured via `STORAGE_PROVIDER`)
- **AI Engine:** Google Gemini 1.5 Flash (`GEMINI_API_KEY`)

For full step-by-step deployment instructions and environment templates, consult:
- **Deployment Guide:** [DEPLOYMENT.md](file:///Users/ksruzanroy/Desktop/Hire Flow AI/docs/DEPLOYMENT.md)
- **Production Env Template:** [.env.production.example](file:///Users/ksruzanroy/Desktop/Hire Flow AI/.env.production.example)

---

## Development Milestones
Track the progress of all implementation phases in [PROGRESS.md](file:///Users/ksruzanroy/Desktop/Hire Flow AI/PROGRESS.md).
