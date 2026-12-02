<!--
  LMS-AI Platform
  Maintainer: SK MD ABDUL BARI
  Documentation entry point — links point to files currently present in this repository.
-->

<div align="center">

# 🎓 LMS-AI Platform

### AI-Powered Learning Management System

**A full-stack learning platform with course-aware AI assistance, learning workflows, assessments, and role-based workspaces.**

<p>
  <a href="https://lms-ai-platform-eight.vercel.app/"><img src="https://img.shields.io/badge/Live%20Frontend-Vercel-black?style=for-the-badge&logo=vercel" alt="Live frontend"/></a>
  <a href="https://lms-ai-backend-6amo.onrender.com"><img src="https://img.shields.io/badge/Backend-Render-46E3B7?style=for-the-badge&logo=render" alt="Backend API"/></a>
  <a href="https://github.com/bari199/lms-ai-platform/actions"><img src="https://img.shields.io/badge/CI-GitHub%20Actions-2088FF?style=for-the-badge&logo=githubactions" alt="GitHub Actions"/></a>
  <a href="https://github.com/bari199/lms-ai-platform"><img src="https://img.shields.io/badge/Repository-GitHub-181717?style=for-the-badge&logo=github" alt="GitHub repository"/></a>
</p>

<p>
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat&logo=react&logoColor=20232A" alt="React"/>
  <img src="https://img.shields.io/badge/TypeScript-6-3178C6?style=flat&logo=typescript&logoColor=white" alt="TypeScript"/>
  <img src="https://img.shields.io/badge/Vite-8-646CFF?style=flat&logo=vite&logoColor=white" alt="Vite"/>
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat&logo=tailwindcss&logoColor=white" alt="Tailwind CSS"/>
  <img src="https://img.shields.io/badge/Redux_Toolkit-764ABC?style=flat&logo=redux&logoColor=white" alt="Redux Toolkit"/>
  <img src="https://img.shields.io/badge/Node.js-22-339933?style=flat&logo=nodedotjs&logoColor=white" alt="Node.js"/>
  <img src="https://img.shields.io/badge/Express-5-000000?style=flat&logo=express&logoColor=white" alt="Express"/>
  <img src="https://img.shields.io/badge/Python-3.11-3776AB?style=flat&logo=python&logoColor=white" alt="Python"/>
  <img src="https://img.shields.io/badge/FastAPI-009688?style=flat&logo=fastapi&logoColor=white" alt="FastAPI"/>
  <img src="https://img.shields.io/badge/PostgreSQL-16-4169E1?style=flat&logo=postgresql&logoColor=white" alt="PostgreSQL"/>
  <img src="https://img.shields.io/badge/pgvector-Vector_Search-336791?style=flat" alt="pgvector"/>
  <img src="https://img.shields.io/badge/Redis-7-DC382D?style=flat&logo=redis&logoColor=white" alt="Redis"/>
  <img src="https://img.shields.io/badge/BullMQ-Background_Jobs-E34F26?style=flat" alt="BullMQ"/>
  <img src="https://img.shields.io/badge/Docker-2496ED?style=flat&logo=docker&logoColor=white" alt="Docker"/>
  <img src="https://img.shields.io/badge/Socket.IO-010101?style=flat&logo=socketdotio&logoColor=white" alt="Socket.IO"/>
</p>

**Frontend:** [lms-ai-platform-eight.vercel.app](https://lms-ai-platform-eight.vercel.app/)  
**Backend API:** [lms-ai-backend-6amo.onrender.com](https://lms-ai-backend-6amo.onrender.com)  
**Source:** [github.com/bari199/lms-ai-platform](https://github.com/bari199/lms-ai-platform)

</div>

---

## 📚 Table of Contents

- [✨ Overview](#-overview)
- [🖥️ Live Application & Screenshots](#️-live-application--screenshots)
- [🚀 Features](#-features)
- [🧰 Technology Stack](#-technology-stack)
- [🏛️ Architecture](#️-architecture)
- [🔄 AI Tutor & RAG Workflow](#-ai-tutor--rag-workflow)
- [🗂️ Repository Structure](#️-repository-structure)
- [⚙️ Prerequisites](#️-prerequisites)
- [🛠️ Local Development Setup](#️-local-development-setup)
- [📜 Available Scripts](#-available-scripts)
- [🐳 Local Infrastructure](#-local-infrastructure)
- [☁️ Production Deployment](#️-production-deployment)
- [🔐 Environment Variables & Security](#-environment-variables--security)
- [✅ CI & Testing](#-ci--testing)
- [📖 Documentation](#-documentation)
- [🧭 Roadmap / Future Scope](#-roadmap--future-scope)
- [🤝 Contributing](#-contributing)
- [📄 License](#-license)

---

## ✨ Overview

LMS-AI is a Learning Management System designed to support structured digital learning through separate student, instructor, and administrator workspaces. The platform brings course discovery, learning materials, lecture progress, assessments, discussions, notifications, gamification, and AI-assisted learning into one application.

The AI Tutor is designed around course-aware retrieval. Rather than treating every question as a generic prompt, the service can index lecture transcript content and retrieve relevant course context for an enrolled student's question. The repository separates the browser application, core API, AI service, relational/vector data, background processing, and object storage.

> **Implementation note:** This README describes the current repository and the deployment details supplied for this project. The Product Requirements Document expresses intended scope; a feature is not considered complete merely because it appears in the PRD.

## 🖥️ Live Application & Screenshots

### 🌐 Open the live platform

| Service | Hosting | Link |
|---|---|---|
| Web application | Vercel | [Launch LMS-AI Platform](https://lms-ai-platform-eight.vercel.app/) |
| Backend API | Render | [Open Backend Service](https://lms-ai-backend-6amo.onrender.com) |
| Backend health route | Render | [Health endpoint](
https://lms-ai-backend-6amo.onrender.com/health) |

### 🖼️ Application previews

The repository currently contains two supplied Cloudinary screenshot assets. The landing/course/player preview entries below intentionally share the supplied LMS-0 image because separate original assets were not identified in the current README. The admin dashboard uses its own LMS-3 image.

<table>
  <tr>
    <td width="50%">
      <a href="https://res.cloudinary.com/dktslqq9e/image/upload/v1796228872/LMS-0_rehiud.png">
        <img src="https://res.cloudinary.com/dktslqq9e/image/upload/v1796228872/LMS-0_rehiud.png" alt="LMS-AI landing and learning interface" width="100%"/>
      </a>
      <p align="center"><strong>01 · Home / Landing Page</strong><br/>The public entry screen introduces the learning platform and guides visitors toward course discovery and learning journeys.</p>
    </td>
    <td width="50%">
      <a href="https://res.cloudinary.com/dktslqq9e/image/upload/v1796228872/LMS-0_rehiud.png">
        <img src="https://res.cloudinary.com/dktslqq9e/image/upload/v1796228872/LMS-0_rehiud.png" alt="LMS-AI student course screen preview" width="100%"/>
      </a>
      <p align="center"><strong>02 · Student Course Page</strong><br/>A student-facing course view for discovering course content and accessing the learning experience. This preview currently uses the same supplied image as the landing entry.</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <a href="https://res.cloudinary.com/dktslqq9e/image/upload/v1796228872/LMS-0_rehiud.png">
        <img src="https://res.cloudinary.com/dktslqq9e/image/upload/v1796228872/LMS-0_rehiud.png" alt="LMS-AI lecture player preview" width="100%"/>
      </a>
      <p align="center"><strong>03 · Student Lecture / Video Player</strong><br/>The learning workflow includes lecture playback and progress tracking. A dedicated player screenshot should replace this repeated preview when available.</p>
    </td>
    <td width="50%">
      <a href="https://res.cloudinary.com/dktslqq9e/image/upload/v1796228958/LMS-3_fs6ula.png">
        <img src="https://res.cloudinary.com/dktslqq9e/image/upload/v1796228958/LMS-3_fs6ula.png" alt="LMS-AI admin dashboard" width="100%"/>
      </a>
      <p align="center"><strong>04 · Admin Dashboard</strong><br/>The administration workspace supports platform oversight, user and role management, course review, and moderation-oriented workflows.</p>
    </td>
  </tr>
</table>

## 🚀 Features

### 🎓 Student workspace

- Browse the course catalog and view course information.
- Enroll in courses and access learning materials.
- Watch lectures and track learning progress.
- Take quizzes and view assessment results.
- Use supported learning tools such as notes and bookmarks.
- Track learning streaks and earned badges.
- Access certificates when eligible.
- Use course-scoped AI Tutor features when course material has been indexed and the student is enrolled.

### 👨‍🏫 Instructor workspace

- Create and manage courses and learning content.
- Organize course content into modules and lectures.
- Manage learning resources and assessments.
- Review student progress and course activity.
- Index eligible course lecture transcripts for AI Tutor retrieval.

### 🛡️ Administrator workspace

- Access administrative dashboard views and analytics.
- Search and manage platform users.
- Assign/revoke supported roles with authorization safeguards.
- Review pending course administration workflows.
- Suspend accounts and retrieve flagged discussion items through protected admin operations.

### 🤖 AI learning service

- Course-scoped AI Tutor question answering using transcript retrieval.
- Retrieval-Augmented Generation (RAG) components: chunking, embeddings, indexing, and retrieval.
- AI endpoints for supported summarization, quiz generation, flashcards, study plans, and transcription workflows as registered in the service.
- Structured generation and server-side service authentication.

AI responses depend on AI service availability, provider configuration, database connectivity, enrollment permissions, and indexed course material. The availability of an endpoint does not guarantee that its full user workflow is enabled in every environment.

### ⚡ Platform services

- JWT-based API authentication and role-based access checks.
- PostgreSQL relational data with pgvector extension support.
- Redis-backed queues and BullMQ workers for asynchronous tasks.
- Socket.IO for supported real-time course discussion events.
- S3-compatible object storage configured through Backblaze B2 in the backend.
- Docker Compose infrastructure for local PostgreSQL/pgvector, Redis, and MinIO AIStor.
- GitHub Actions CI validation for frontend build, backend typecheck/build, and AI Python compilation.

## 🧰 Technology Stack

The versions below are based on the package manifests and infrastructure files currently present in the repository. Node.js 22 and Python 3.11 are the runtimes used by the CI workflow.

| Category | Technology | Purpose |
|---|---|---|
| 🎨 Frontend framework | ![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=20232A) React 19 | Component-driven interface |
| 🧩 Language | ![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white) TypeScript | Typed frontend and backend code |
| ⚡ Frontend tooling | ![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white) Vite | Development server and frontend build |
| 🎛️ Styling | ![Tailwind](https://img.shields.io/badge/Tailwind_CSS-06B6D4?logo=tailwindcss&logoColor=white) Tailwind CSS 4 | Utility-first styling |
| 🧱 UI primitives | shadcn + Base UI React | Reusable UI component foundations |
| 🗃️ State management | Redux Toolkit + React Redux | Shared client application state |
| 🌐 HTTP client | Axios | API requests, credentials and token refresh handling |
| 🧭 Routing | React Router | Client-side route navigation |
| 🟢 Backend runtime | ![Node](https://img.shields.io/badge/Node.js-339933?logo=nodedotjs&logoColor=white) Node.js | Backend JavaScript runtime |
| 🚂 API framework | ![Express](https://img.shields.io/badge/Express-000000?logo=express&logoColor=white) Express 5 | REST API and HTTP middleware |
| 🐍 AI language | ![Python](https://img.shields.io/badge/Python-3776AB?logo=python&logoColor=white) Python 3.11 | AI service implementation |
| 🚀 AI API | ![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white) FastAPI | Internal AI service endpoints |
| 🐘 Database | ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white) PostgreSQL | Relational persistence |
| 🧠 Vector search | pgvector | Vector column support and similarity retrieval |
| 🔴 Queue/cache | ![Redis](https://img.shields.io/badge/Redis-DC382D?logo=redis&logoColor=white) Redis | Shared cache/queue connection infrastructure |
| ⚙️ Background jobs | BullMQ | Notification, transcription and recommendation job processing |
| 🔌 Real-time | ![Socket.IO](https://img.shields.io/badge/Socket.IO-010101?logo=socketdotio&logoColor=white) Socket.IO | Real-time discussion events |
| ☁️ Object storage | Backblaze B2 (S3-compatible API) | Uploaded learning/video assets |
| 🧪 Local object storage | MinIO AIStor | Object-storage service in local Compose setup |
| 🐳 Containers | ![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white) Docker Compose | Local infrastructure |
| 🔁 CI | ![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-2088FF?logo=githubactions&logoColor=white) GitHub Actions | Build and compile validation |
| 🚀 Frontend hosting | Vercel | Production frontend hosting |
| ☁️ Backend / AI / Redis | Render | Backend API, AI service and managed Redis |
| 🗄️ Managed database | Neon | Hosted PostgreSQL database |

> Exact dependency versions are defined in `frontend/package.json`, `backend/package.json`, and `ai-service/requirements.txt`. Database extension and schema details are defined by migrations under `backend/src/db/migrations/`.

## 🏛️ Architecture

### High-level system architecture

```mermaid
flowchart TB
    U["👥 Users<br/>Student · Instructor · Admin"]
    FE["🌐 React 19 + TypeScript + Vite<br/>Tailwind CSS · shadcn · Redux"]
    API["🟢 Node.js + Express 5 Backend<br/>REST API · JWT · RBAC"]
    AI["🤖 Python + FastAPI AI Service<br/>Internal AI endpoints · RAG"]
    DB[("🐘 Neon PostgreSQL<br/>Relational data + pgvector")]
    REDIS[("🔴 Render Redis<br/>BullMQ queues + Socket adapter")]
    OBJ[("☁️ Backblaze B2<br/>S3-compatible object storage")]
    WORK["⚙️ BullMQ Workers<br/>Notifications · Transcription · Recommendations"]
    RT["🔌 Socket.IO<br/>Course discussion events"]
    LLM["🧠 Configured AI Provider"]

    U --> FE
    FE -->|"HTTPS / Axios"| API
    FE <-->|"Socket.IO"| RT
    API --> DB
    API --> REDIS
    API --> OBJ
    API -->|"Internal authenticated request"| AI
    API --> RT
    REDIS --> WORK
    WORK --> DB
    AI --> DB
    AI --> LLM
```

### Production deployment topology

```mermaid
flowchart LR
    Browser["User Browser"]
    Vercel["Vercel<br/>React Frontend"]
    RenderAPI["Render<br/>Express Backend"]
    RenderAI["Render<br/>FastAPI AI Service"]
    RenderRedis[("Render Redis")]
    Neon[("Neon PostgreSQL<br/>+ pgvector")]
    B2[("Backblaze B2")]

    Browser --> Vercel
    Vercel -->|"HTTPS API + Socket.IO"| RenderAPI
    RenderAPI -->|"Internal URL + service token"| RenderAI
    RenderAPI --> RenderRedis
    RenderAPI --> Neon
    RenderAPI --> B2
    RenderAI --> Neon
```

### Main request flow

1. A user opens the React application hosted on Vercel.
2. The frontend sends HTTP requests to the Express backend using its configured API base URL.
3. The backend validates authentication, role, ownership and request data.
4. The backend reads/writes PostgreSQL records and may enqueue a BullMQ job using Redis.
5. For AI operations, the backend calls the separately hosted FastAPI service with internal service authentication.
6. The AI service accesses course/learning data and performs its registered AI/RAG workflow.
7. The backend returns the result to the frontend. Socket.IO broadcasts supported course discussion changes.

For deeper implementation details see [System Architecture](architecture.md).

## 🔄 AI Tutor & RAG Workflow

The repository contains dedicated RAG modules under `ai-service/app/rag/`:

| Step | Component | Responsibility |
|---|---|---|
| 1. Content source | Lecture transcripts | Course lecture text used for indexing |
| 2. Chunking | `chunking.py` | Split source text into retrievable chunks |
| 3. Embeddings | `embeddings.py` | Convert chunks and queries into vectors using configured embedding integration |
| 4. Indexing | `indexer.py` | Persist course-scoped retrieval records |
| 5. Retrieval | `retriever.py` | Find relevant context for a course question |
| 6. Generation | AI Tutor route/service | Generate an answer from the retrieved context |
| 7. Response | Backend → Frontend | Return the answer and available source references |

```mermaid
flowchart TD
    A["Instructor course lecture transcripts"]
    B["Chunking"]
    C["Embedding generation"]
    D[("PostgreSQL + pgvector")]
    E["Student question"]
    F["Query embedding"]
    G["Course-scoped similarity retrieval"]
    H["Retrieved context + question"]
    I["Configured LLM"]
    J["Answer + source references"]
    A --> B --> C --> D
    E --> F --> G
    D --> G
    G --> H --> I --> J
```

**Important:** the current AI Tutor documentation identifies transcript indexing as the source workflow. Do not assume PDF or slide ingestion is available in the deployed tutor unless that workflow is separately implemented and verified. See [AI Tutor Guide](docs/ai-tutor.md).

## 🗂️ Repository Structure

The following tree is based on the current Git repository. It shows the principal source directories and key files, not every UI component or migration file.

```text
lms-ai-platform/
├── .github/
│   └── workflows/
│       └── ci.yml                  # Frontend/backend/AI CI checks
├── ai-service/
│   ├── app/
│   │   ├── core/
│   │   │   ├── database.py         # Async PostgreSQL pool
│   │   │   ├── openai.py           # Provider/embedding integration
│   │   │   └── security.py         # Internal service authentication
│   │   ├── models/
│   │   ├── rag/
│   │   │   ├── chunking.py
│   │   │   ├── embeddings.py
│   │   │   ├── indexer.py
│   │   │   └── retriever.py
│   │   ├── recommendation/
│   │   ├── routers/
│   │   │   ├── internal.py
│   │   │   ├── summarize.py
│   │   │   ├── quiz_gen.py
│   │   │   ├── flashcards.py
│   │   │   ├── study_plan.py
│   │   │   └── transcribe.py
│   │   └── main.py
│   └── requirements.txt
├── backend/
│   └── src/
│       ├── config/
│       │   ├── db.ts
│       │   ├── redis.ts
│       │   ├── socket.ts
│       │   └── storage.ts
│       ├── db/
│       │   ├── migrations/         # SQL migrations 001–021
│       │   └── migrate.ts
│       ├── jobs/                   # BullMQ queues and workers
│       ├── middleware/             # Auth, roles and uploads
│       ├── modules/
│       │   ├── admin/
│       │   ├── ai/
│       │   ├── announcements/
│       │   ├── auth/
│       │   ├── courses/
│       │   ├── discussions/
│       │   ├── gamification/
│       │   ├── notifications/
│       │   └── payments/
│       └── server.ts
├── frontend/
│   ├── public/
│   └── src/
│       ├── assets/
│       ├── components/
│       │   ├── ai/
│       │   ├── common/
│       │   ├── course-catalog/
│       │   ├── dashboard/
│       │   ├── home/
│       │   ├── my-courses/
│       │   └── ui/
│       ├── layouts/
│       ├── lib/
│       ├── pages/
│       │   ├── admin-panel/
│       │   ├── auth/
│       │   ├── course-catalog/
│       │   ├── course-learning/
│       │   ├── dashboard/
│       │   ├── instructor/
│       │   ├── payments/
│       │   └── quizzes/
│       ├── routes/
│       ├── services/
│       ├── store/
│       ├── App.tsx
│       └── main.tsx
├── docs/
│   ├── ai-tutor.md
│   └── LMS_AI_Platform_API_Endpoint_Test_Guide.pdf
├── infra/
│   └── docker-compose.yml          # PostgreSQL/pgvector, Redis, MinIO
├── scripts/
├── api-reference.md
├── architecture.md
├── database.schema.md
├── deployment.guides.md
├── known-limitations-and-retrospective.md
├── lms-ai-database-erd.md
├── setup-guide.md
├── socket-events.md
├── testing-and-performance.md
├── .env.example
└── README.md
```

### Folder responsibilities

| Directory | Responsibility |
|---|---|
| `frontend/src/components` | Reusable UI and feature components, including AI, dashboard and course UI |
| `frontend/src/pages` | Route-level screens for students, instructors, admins, payments and quizzes |
| `frontend/src/services` | Axios API, AI, notification, session, token and Socket.IO client helpers |
| `frontend/src/store` | Redux Toolkit store and authentication state |
| `backend/src/modules` | Feature modules organized by domain |
| `backend/src/middleware` | Authentication, role authorization and upload middleware |
| `backend/src/jobs` | BullMQ queue definitions and worker processors |
| `backend/src/db/migrations` | Versioned SQL schema changes |
| `ai-service/app/routers` | FastAPI endpoints for internal operations and AI tools |
| `ai-service/app/rag` | Chunking, embedding, indexing and retrieval modules |
| `infra` | Local Docker Compose infrastructure |

## ⚙️ Prerequisites

| Tool | Version / requirement | Used for |
|---|---|---|
| Git | Recent stable release | Clone and version control |
| Node.js | 22 (CI runtime) | Frontend and backend |
| npm | Bundled with Node.js | JavaScript dependencies |
| Python | 3.11 (CI runtime) | FastAPI AI service |
| Docker Desktop | Docker Compose enabled | Local PostgreSQL, Redis and MinIO |
| PostgreSQL | pgvector-compatible | Local or managed database |
| Redis | Redis 7 compatible | BullMQ and Redis adapter |

## 🛠️ Local Development Setup

> Commands below use PowerShell on Windows. Open separate terminals for the frontend, backend, and AI service.

### 1. Clone the repository

```powershell
git clone https://github.com/bari199/lms-ai-platform.git
cd lms-ai-platform
```

### 2. Configure environment variables

```powershell
Copy-Item .env.example .env
```

Review `.env.example` and the detailed [Setup Guide](setup-guide.md). Configure only the services that you intend to run locally. Do not commit the populated `.env`.

### 3. Start local infrastructure

Inspect the Compose file first:

```powershell
Get-Content infra/docker-compose.yml
```

Then start and verify the defined containers:

```powershell
docker compose -f infra/docker-compose.yml up -d
docker compose -f infra/docker-compose.yml ps
```

The current Compose file defines PostgreSQL with pgvector, Redis 7, and MinIO AIStor. It includes a Windows-specific MinIO license mount; adjust that path only in your local environment if needed.

### 4. Run the backend

Open a new terminal:

```powershell
cd backend
npm ci
npm run dev
```

The backend defaults to port `5000` and exposes its routes under `/api/v1`. It checks PostgreSQL and Redis during startup and initializes Socket.IO and workers.

### 5. Run the AI service

Open another terminal:

```powershell
cd ai-service
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
```

The FastAPI application entry point is `app/main.py`. Start it from the `ai-service` directory using:

```powershell
uvicorn app.main:app --host 0.0.0.0 --port 8001 --reload
```

Use the internal service token and database/provider configuration expected by the current AI service settings.

### 6. Run the frontend

Open a further terminal:

```powershell
cd frontend
npm ci
npm run dev
```

The Vite dev server prints its local address. The frontend API client reads `VITE_API_URL`; configure it to point to the local backend.

## 📜 Available Scripts

### Frontend (`frontend/`)

| Command | Purpose |
|---|---|
| `npm run dev` | Start Vite development server |
| `npm run build` | TypeScript project build and Vite production build |
| `npm run lint` | Run ESLint |
| `npm run preview` | Preview the production build locally |

### Backend (`backend/`)

| Command | Purpose |
|---|---|
| `npm run dev` | Start backend with `tsx watch` |
| `npm run typecheck` | Run TypeScript type checking |
| `npm run build` | Compile backend TypeScript |
| `npm run db:baseline` | Run configured baseline migration command |
| `npm run db:migrate` | Apply pending database migrations |
| `npm run stripe:listen` | Forward the configured Stripe webhook event locally |

> The backend `test` script is currently a placeholder that exits with an error. Do not interpret `npm test` as a passing test suite.

### AI service (`ai-service/`)

Dependencies are defined in `requirements.txt`. The CI workflow installs these dependencies and runs Python compilation. No standard pytest command is defined in the current requirements file.

## 🐳 Local Infrastructure

The Compose file at [infra/docker-compose.yml](infra/docker-compose.yml) defines:

| Container | Image | Local port | Purpose |
|---|---|---:|---|
| PostgreSQL | `pgvector/pgvector:pg16` | 5433 → 5432 | Relational and vector database |
| Redis | `redis:7-alpine` | 6379 | Queues and adapter infrastructure |
| MinIO | `quay.io/minio/aistor/minio` | 9000 / 9001 | S3-compatible object storage for local development |

Stop services without deleting volumes:

```powershell
docker compose -f infra/docker-compose.yml down
```

Do not use `down -v` unless you intentionally want to delete the associated persistent Docker volumes.

**Storage distinction:** local Compose includes MinIO, while the reviewed backend storage configuration uses Backblaze B2 credentials and endpoint settings. These are separate configurations; MinIO should not be described as the current production object-storage provider.

## ☁️ Production Deployment

### Live services

| Component | Provider | Production endpoint / role |
|---|---|---|
| Frontend | Vercel | [https://lms-ai-platform-eight.vercel.app/](https://lms-ai-platform-eight.vercel.app/) |
| Backend API | Render | [https://lms-ai-backend-6amo.onrender.com](https://lms-ai-backend-6amo.onrender.com) |
| Backend health | Render | [/health](https://lms-ai-backend-6amo.onrender.com/health) |
| AI service | Render | Separate FastAPI service; private service URL is configured server-side |
| Redis | Render Redis | Private connection for BullMQ and backend adapter infrastructure |
| Database | Neon | Managed PostgreSQL with pgvector |
| Object storage | Backblaze B2 | S3-compatible object storage configured by backend |

### Service-to-service configuration

- Vercel serves the React frontend.
- The frontend's `VITE_API_URL` must point to the Render backend origin.
- Render backend CORS configuration must allow the exact Vercel frontend origin.
- The backend connects to Render Redis using the server-side Redis URL.
- The backend calls the AI service using its configured service URL and internal shared key/token.
- The AI service has its own database/provider configuration in the AI Render service settings.
- Neon PostgreSQL is the managed database; pgvector is required for vector-backed retrieval.
- Backblaze B2 is configured in the backend through S3-compatible environment values.

**Security:** never add Redis URLs, database URLs, JWT secrets, internal AI service tokens or provider API keys to frontend variables, README content, screenshots or Git commits. Keep them in the appropriate Render/Neon secret settings. The exact AI service URL is not published here because it was not supplied as a public endpoint.

See [Deployment Guide](deployment.guides.md) for deployment configuration and operational notes.

## 🔐 Environment Variables & Security

- Root `.env.example` is the starting reference for local environment configuration.
- Backend and AI service processes load server-side configuration; inspect their configuration modules for required names.
- The frontend uses public build-time configuration such as `VITE_API_URL`. Values exposed through `VITE_` are public.
- Never put a secret key in a frontend environment variable.
- Keep production secrets in provider-managed environment settings.
- Keep `.env`, `ai-service/.env`, credential files and database dumps out of public version control.
- Rotate credentials if a real key is ever committed or exposed.
- Run migrations only against the intended database and preserve backups before destructive schema operations.

## ✅ CI & Testing

The workflow lives at [`.github/workflows/ci.yml`](.github/workflows/ci.yml) and runs on pushes to `main` and pull requests targeting `main`.

| Job | Current configured checks |
|---|---|
| Frontend | `npm ci`, `npm run build` |
| Backend | `npm ci`, `npm run typecheck`, `npm run build` |
| AI service | Install Python dependencies and run Python compile validation |

These CI tasks validate dependency installation, builds, types and Python syntax compilation. They do not constitute a comprehensive unit, integration, end-to-end or load-testing suite.

Useful references:
- [Testing & Performance Guide](testing-and-performance.md)
- [API Endpoint Test Guide (PDF)](docs/LMS_AI_Platform_API_Endpoint_Test_Guide.pdf)
- [API Reference](api-reference.md)

## 📖 Documentation

All links below point to files currently present in the repository.

| Document | What it covers |
|---|---|
| [Setup Guide](setup-guide.md) | Local Windows development setup, services, environment and first-run checks. |
| [System Architecture](architecture.md) | Application layers, service boundaries, request/data flows, RAG and infrastructure. |
| [Database Schema](database.schema.md) | Migration-derived PostgreSQL tables, keys, indexes and pgvector details. |
| [API Reference](api-reference.md) | REST endpoints and implementation-based API inventory. |
| [Deployment Guide](deployment.guides.md) | Vercel, Render, Render Redis, Neon, storage, environment separation and rollout. |
| [Socket.IO Events](socket-events.md) | Socket authentication, discussion rooms and supported real-time events. |
| [Testing & Performance](testing-and-performance.md) | Configured scripts, CI checks, manual verification and testing gaps. |
| [Known Limitations & Retrospective](known-limitations-and-retrospective.md) | Verified limitations, operational risks and recommended improvements. |
| [Database ER Diagram](lms-ai-database-erd.md) | Mermaid ER diagram based on database migrations. |
| [AI Tutor Guide](docs/ai-tutor.md) | Course-material indexing, RAG chat flow and AI-service configuration. |
| [API Endpoint Test Guide (PDF)](docs/LMS_AI_Platform_API_Endpoint_Test_Guide.pdf) | Manual endpoint test reference. |

### Documentation directory

- [docs/ai-tutor.md](docs/ai-tutor.md) — AI Tutor indexing and chat setup.
- [docs/LMS_AI_Platform_API_Endpoint_Test_Guide.pdf](docs/LMS_AI_Platform_API_Endpoint_Test_Guide.pdf) — API endpoint test guide.

## 🧭 Roadmap / Future Scope

The following are potential future improvements, not claims of currently completed functionality:

- **Deployment flexibility:** optional Linux VPS/Hostinger deployment with Docker, Nginx, HTTPS, firewall and operational monitoring.
- **AI provider flexibility:** add and evaluate additional provider adapters alongside the existing configured provider integration.
- **CI/CD:** introduce protected deployment workflows, environment approvals, release verification and rollback after current CI checks are stable.
- **Testing:** add backend unit/integration tests, FastAPI tests, frontend tests and complete end-to-end user journeys.
- **Observability:** central logs, error reporting, queue-failure alerts, AI latency and usage monitoring, database metrics and uptime checks.
- **RAG quality:** evaluation datasets, retrieval relevance metrics, source-grounding verification, prompt-injection testing and instructor feedback.
- **Learning experience:** adaptive learning pathways, multilingual UI, accessibility improvements and PWA/mobile usability.
- **Resilience:** scheduled database/object-storage backups and tested recovery procedures.

## 🤝 Contributing

1. Check the existing documentation before changing architecture or deployment behavior.
2. Keep implementation and documentation synchronized.
3. Do not commit secrets, generated database backups, build outputs or large media files.
4. Run the relevant configured checks before opening a pull request.
5. Clearly label planned functionality separately from implemented functionality.

## 📄 License

No license file was identified at the repository root at the time this README was reviewed. Unless a license is added, do not assume the repository grants permission to reuse, redistribute or modify the project.

---

<div align="center">

### Built with care for better digital learning.

**LMS-AI Platform** · [Live App](https://lms-ai-platform-eight.vercel.app/) · [GitHub Repository](https://github.com/bari199/lms-ai-platform)

</div>
