# HireFlow AI — Production Deployment Guide

This guide details how to deploy **HireFlow AI** to a production-grade infrastructure:
- **Frontend SPA:** [Vercel](https://vercel.com/)
- **Backend API:** [Render](https://render.com/)
- **Database:** [MongoDB Atlas](https://www.mongodb.com/atlas)
- **File Storage:** [Cloudinary](https://cloudinary.com/) or [AWS S3](https://aws.amazon.com/s3/)
- **AI Screening Engine:** [Google Gemini API](https://aistudio.google.com/)
- **Email Delivery:** [Resend](https://resend.com/)

---

## Architecture Overview

```mermaid
flowchart TD
    subgraph Client ["Frontend (Vercel)"]
        SPA["React 18 + Vite SPA<br/>(Tailwind CSS + Lucide)"]
    end

    subgraph Hosting ["Backend (Render)"]
        API["Node.js + Express API Server<br/>(TypeScript)"]
        Parser["PyMuPDF Python Document Parser"]
    end

    subgraph CloudServices ["External Managed Services"]
        Atlas[("MongoDB Atlas Cluster<br/>(Indexes + Multi-Tenancy)")]
        Gemini["Google Gemini 1.5 Flash API"]
        Resend["Resend Transactional Email"]
        Storage["Cloudinary / AWS S3 Bucket"]
    end

    SPA -->|HTTPS / REST API / Cookies| API
    API -->|Read / Write| Atlas
    API -->|Evaluate Candidates| Gemini
    API -->|Send Notifications| Resend
    API -->|Persist Resumes| Storage
    API -->|Spawn Worker Child Process| Parser
```

---

## 1. Database: MongoDB Atlas Setup

1. Create a free or dedicated cluster on [MongoDB Atlas](https://cloud.mongodb.com).
2. Under **Network Access**, add the IP addresses of your Render server (or `0.0.0.0/0` with strong password authentication).
3. Under **Database Access**, create a user with `readWriteAnyDatabase` privileges.
4. Click **Connect** → **Drivers** (Node.js) and copy the connection string:
   ```text
   mongodb+srv://<username>:<password>@cluster0.abcde.mongodb.net/hireflow_prod?retryWrites=true&w=majority
   ```
5. All indexes (unique emails, multi-tenant workspace indexes, full-text job search, candidate scores) are created automatically on boot.

---

## 2. Backend: Deploy to Render

### Option A: Standard Render Web Service
1. Create a new **Web Service** on [Render](https://dashboard.render.com).
2. Connect your Git repository.
3. Configure the runtime settings:
   - **Environment:** `Node`
   - **Root Directory:** (leave blank or specify `/`)
   - **Build Command:**
     ```bash
     npm install && npm run build --workspace=server
     ```
   - **Start Command:**
     ```bash
     node server/dist/server.js
     ```
   - **Health Check Path:** `/api/health`

4. Add the following **Environment Variables** in Render:
   | Variable | Value / Description |
   | :--- | :--- |
   | `NODE_ENV` | `production` |
   | `PORT` | `10000` (or leave default assigned by Render) |
   | `CLIENT_URL` | `https://your-frontend-app.vercel.app` |
   | `CORS_ORIGINS` | `https://your-frontend-app.vercel.app` |
   | `MONGODB_URI` | `mongodb+srv://...` |
   | `JWT_SECRET` | Generate with `openssl rand -base64 64` |
   | `COOKIE_SECRET` | Generate random secret string |
   | `GEMINI_API_KEY` | Your Google AI Studio API Key |
   | `GEMINI_MODEL` | `gemini-1.5-flash` |
   | `RESEND_API_KEY` | `re_...` |
   | `EMAIL_FROM` | `HireFlow AI <notifications@yourverifieddomain.com>` |
   | `STORAGE_PROVIDER` | `cloudinary` (or `s3` / `local`) |
   | `CLOUDINARY_CLOUD_NAME`| Your Cloudinary Cloud Name |
   | `CLOUDINARY_API_KEY` | Your Cloudinary API Key |
   | `CLOUDINARY_API_SECRET`| Your Cloudinary API Secret |

---

## 3. Frontend: Deploy to Vercel

1. Import your Git repository into [Vercel](https://vercel.com/new).
2. In the project configuration:
   - **Framework Preset:** `Vite`
   - **Root Directory:** `client`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Under **Environment Variables**, add:
   ```text
   VITE_API_URL=https://your-hireflow-api.onrender.com/api
   ```
4. Click **Deploy**. Vercel will build the React application and deploy it to a global CDN.

---

## 4. Resume Parser Execution in Production

The resume parsing pipeline is written in Python (`PyMuPDF` + `python-docx`).
- In environments where Python 3 is installed in the system PATH (such as Render or standard Ubuntu instances), Node.js executes `resume-parser/parser.py` directly through child processes.
- The pipeline gracefully handles layout-aware PDF multi-column blocks, tables, and extracts candidates' skills, experience, and education.

---

## 5. Post-Deployment Verification Checklist

Before opening the platform to end users, execute the following smoke tests:

- [ ] **Health Endpoint:** Verify `GET /api/health` returns HTTP 200 with `status: "healthy"` and `database: "connected"`.
- [ ] **Recruiter Registration:** Register a new recruiter account; confirm workspace creation and redirection to `/recruiter/overview`.
- [ ] **Job Creation:** Publish a new role with required skills, experience level, and weighted criteria.
- [ ] **Candidate Application:** In a separate incognito window, register an applicant and submit an application with a PDF resume.
- [ ] **AI Candidate Evaluation:** Trigger screening on the application; confirm match score, criterion breakdown, and citations are calculated.
- [ ] **Kanban Pipeline:** Move applicant from *Applied* to *Interview*; verify persistence across page refreshes.
- [ ] **Interviews & Calendar:** Schedule an interview; verify in-app notification is dispatched and Google Calendar event structure is prepared.
- [ ] **Recruitment Analytics & Copilot:** Open Analytics; query the AI Recruiting Assistant (e.g., *"Show candidates with highest skill match"*).
