# PF-SECR — Predictive Framework for Student Employability and Career Readiness

**PF-SECR (Predictive Framework for Student Employability and Career Readiness)** is a full-stack student employability evaluation, academic governance, and AI-assisted career preparation platform built with React, TypeScript, Tailwind CSS, Express, a custom TypeScript ML pipeline, and server-side Google Gemini integration.

---

## Key Capabilities

### 1. Academic Verification & Governance Workflow
- **Student Submission & Resubmission**: Students submit academic records (`10th %`, `12th %`, `CGPA`, `Attendance %`, and `Active Backlogs`) at registration or via **My Profile**.
- **Protected Official Academic Record**: Pending or rejected marks **never** overwrite official approved marks and are **never** accepted directly from student prediction requests.
- **Administrator Verification Queue**: Placement officers review requests in **Academic Verification** (`/admin/academic-verification`) with **Approve** (optional remarks) and **Reject** (mandatory rejection reason) actions. Full audit history, reviewer details, timestamps, and student notifications are recorded.

### 2. Role-Based Employability Prediction & Target Career Roles
- Supports **15 specialized career roles**:
  - Software Developer, Full Stack Developer, Frontend Developer, Backend Developer
  - Data Analyst, Data Scientist, Machine Learning Engineer, AI Engineer
  - Python Developer, Java Developer, Application Developer
  - Cloud Engineer, Cybersecurity Analyst, Database Administrator, Business Analyst
- **Server-Verified Evaluation (`POST /api/predict`)**: Combines only **admin-approved academic marks** with student skills, projects, internships, certifications, and the selected target career role.
- Outputs base ML probability, role competency alignment score, combined employability probability, readiness level (`High Readiness`, `Moderate Readiness`, `Developing`, `Needs Preparation`), role-specific skill gap analysis, strengths, weak skills, actionable suggestions, and a transparent dataset/rubric notice.

### 3. AI Career Preparation Hub (`/student/ai-hub`)
Powered by server-side Google Gemini (`@google/genai`, model `gemini-4-hydrogen`) behind an abstract `AiCareerProvider` interface (`server/aiProvider.ts`):
- **Hub Progress Dashboard**: Overall readiness progress, completed vs. remaining target skills, interview & aptitude score tracking.
- **A. Personalized Learning Roadmap**: Week-by-week plan, ordered skills, practical exercises, project ideas, and interactive skill completion tracking.
- **B. AI Interview Preparation**: Role-specific Technical & HR questions across Basic, Intermediate, and Advanced difficulty with AI answer evaluation.
- **C. Interactive AI Mock Interview**: Turn-by-turn adaptive questioning, live scoring, constructive feedback, and suggested better answers.
- **D. Coding & Technical Practice**: Role-targeted exercises with solution/code evaluation.
- **E. Resume Improvement Assistant**: Paste or upload `.txt`/`.md` resumes for truthful gap analysis and missing keyword guidance (never invents qualifications or experience).
- **F. Aptitude Preparation**: Quantitative, Logical Reasoning, and Verbal Ability quizzes with instant grading and step-by-step explanations.

### 4. Placement Officer Admin Portal
- **Admin Dashboard**: Cohort KPIs, Academic Verification summary (`Approved`, `Pending`, `Rejected`), Role-wise Student Distribution, Role-wise Employability averages, and AI Preparation usage metrics.
- **Student & Prediction Management**: Filterable cohort tables showing verification status, primary target career role, and readiness levels.
- **Placement Analytics & ML Model Performance**: Cohort skill radar, role distribution, common skill gaps, and side-by-side comparison of Logistic Regression, Decision Tree, and Random Forest models on the 450-record synthetic baseline dataset.

---

## Architecture & Environment Setup

### Tech Stack
- **Frontend**: React 19, TypeScript, React Router v7, Tailwind CSS v4, Chart.js, Lucide Icons
- **Backend**: Node.js + Express (`server.ts`, port `3000`), Vite dev middleware, local JSON persistence (`data/store.json`)
- **Security**: `HttpOnly` signed session cookies + in-memory Bearer token, `scrypt` password hashing, strict role guards (`student` / `admin`), server-verified academic records
- **AI Service**: `@google/genai` server-side only (never exposed to browser)

### Environment Variables
Configure in runtime Secrets / `.env`:
- `GEMINI_API_KEY`: Required for **AI Career Preparation Hub** features (roadmaps, interviews, mock interviews, coding evaluation, resume assistant, aptitude generation).
- `APP_URL`: Hosted application URL.
- `AUTH_SECRET` *(optional)*: HMAC signing secret for session tokens (auto-generated securely in memory if omitted).

### Running Locally
```bash
npm install
npm run dev       # Starts Express + Vite dev server on port 3000
npm run lint      # TypeScript check (tsc --noEmit)
npm run build     # Production Vite build
```

---

## Core API Endpoints

- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`
- **Academic Verification**: `POST /api/academic/verification-request`, `GET /api/academic/verification-status`, `GET /api/admin/academic-requests`, `POST /api/admin/academic-requests/:id/approve`, `POST /api/admin/academic-requests/:id/reject`
- **Student & Predictions**: `GET /api/career-roles`, `GET/PUT /api/student/profile`, `GET /api/student/notifications`, `POST /api/student/notifications/read`, `POST /api/predict`, `GET /api/predictions/history`, `GET /api/recommendations`, `GET /api/career-readiness`
- **AI Career Prep Hub**: `GET /api/ai/preparation-summary`, `POST /api/ai/skills-progress`, `POST /api/ai/learning-roadmap`, `POST /api/ai/interview-questions`, `POST /api/ai/evaluate-answer`, `POST /api/ai/mock-interview`, `POST /api/ai/coding-practice`, `POST /api/ai/resume-review`, `POST /api/ai/aptitude-practice`, `POST /api/ai/aptitude-submit`
- **Admin Analytics**: `GET /api/admin/students`, `GET /api/admin/predictions`, `GET /api/admin/statistics`, `GET /api/admin/model-performance`, `POST /api/admin/retrain`
