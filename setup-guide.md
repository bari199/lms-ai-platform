# LMS-AI Platform — Setup Guide

> **Document purpose:** Local development setup and first-run
> verification  
> **Project:** LMS-AI Platform  
> **Repository:**
> [bari199/lms-ai-platform](https://github.com/bari199/lms-ai-platform)  
> **Documentation baseline:** Repository `main` branch and LMS-AI PRD
> v1.0  
> **Audience:** Developers setting up the project on a local Windows
> development machine

---

## 1. Overview

This guide explains how to prepare the development environment,
configure local services, initialize the database, install dependencies,
and run the LMS-AI Platform components.

The repository currently contains three separately run application
components:

| Component  | Technology                   | Local development role                                                        |
| ---------- | ---------------------------- | ----------------------------------------------------------------------------- |
| Frontend   | React, TypeScript, Vite      | Browser application                                                           |
| Backend    | Node.js, Express, TypeScript | REST API, authentication, business logic, Socket.IO and BullMQ workers        |
| AI service | Python, FastAPI              | Course-material indexing, RAG chat, AI generation and transcription endpoints |

The local infrastructure Compose file is used to start PostgreSQL with pgvector and Redis. The backend uses Backblaze B2 for object storage through the S3-compatible API.

> **Implementation note:** This guide documents the current repository
> configuration. The PRD describes the intended product scope; it is not
> proof that every PRD feature or deployment topology is already
> implemented.

## 2. Repository layout

Relevant paths used by this guide:

```text
lms-ai-platform/
├── .env.example
├── .github/
│   └── workflows/
│       └── ci.yml
├── ai-service/
│   ├── .env.example
│   ├── app/
│   │   ├── core/
│   │   ├── rag/
│   │   ├── routers/
│   │   └── main.py
│   └── requirements.txt
├── backend/
│   ├── package.json
│   └── src/
│       ├── config/
│       ├── db/
│       │   ├── migrations/
│       │   └── migrate.ts
│       ├── jobs/
│       ├── middleware/
│       ├── modules/
│       └── server.ts
├── frontend/
│   ├── package.json
│   └── src/
├── infra/
│   └── docker-compose.yml
└── scripts/
```

## 3. Prerequisites

Install the following tools before proceeding.

| Tool              | Version / requirement                                | Used for                             |
| ----------------- | ---------------------------------------------------- | ------------------------------------ |
| Git               | Current stable                                       | Clone and update the repository      |
| Node.js           | 22.x                                                 | Frontend and backend                 |
| npm               | Bundled with Node.js                                 | JavaScript dependencies              |
| Python            | 3.11                                                 | FastAPI AI service                   |
| PostgreSQL client | Optional                                             | Direct database inspection           |
| FFmpeg            | Required for video transcription; otherwise optional | Extracting audio from lecture videos |
| VS Code           | Recommended                                          | Editing and running the project      |

Verify the core installations in PowerShell:

```powershell
git --version
node --version
npm --version
python --version
docker --version
docker compose version
```

The AI service Dockerfile uses Python 3.11. The GitHub Actions workflow
uses Node.js 22 for the frontend and backend.

### 3.1 Windows notes

- Run the commands in this guide from **PowerShell** unless stated
  otherwise.
- Keep the repository in a stable local folder, for example
  `E:\lms-ai-platform`.
- Start Docker Desktop before starting the infrastructure containers.
- Do not commit `.env` files, API keys, database passwords, or cloud
  credentials.
- If a command fails, fix that step before moving to the next one.

## 4. Clone the repository

If the repository is not already present locally:

```powershell
cd E:\
git clone https://github.com/bari199/lms-ai-platform.git
cd .\lms-ai-platform
```

If the project already exists:

```powershell
cd E:\lms-ai-platform
git status
git pull origin main
```

Before pulling, preserve any local changes you do not want to lose. Do
not overwrite uncommitted work.

## 5. Configure environment files

The project uses separate environment files for the root/backend
infrastructure settings and the AI service settings.

### 5.1 Create the root `.env`

From the repository root:

```powershell
Copy-Item .env.example .env
```

Open `.env` and configure the values below. The variable names are based
on the current root `.env.example` and backend configuration.

```dotenv
# PostgreSQL
DATABASE_URL=postgresql://postgres:YOUR_DB_PASSWORD@localhost:5433/lms_ai_db
POSTGRES_PORT=5433
POSTGRES_HOST=localhost
POSTGRES_USER=postgres
POSTGRES_PASSWORD=YOUR_DB_PASSWORD
POSTGRES_DB=lms_ai_db

# Redis
REDIS_URL=redis://localhost:6379
REDIS_HOST=localhost
REDIS_PORT=6379

# JWT — use two different strong random secrets
JWT_ACCESS_SECRET=REPLACE_WITH_A_LONG_RANDOM_ACCESS_SECRET
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_SECRET=REPLACE_WITH_A_DIFFERENT_LONG_RANDOM_REFRESH_SECRET
JWT_REFRESH_EXPIRES_IN=7d


# Stripe — required only when testing payment flows
STRIPE_SECRET_KEY=
STRIPE_PUBLISHABLE_KEY=
STRIPE_WEBHOOK_SECRET=

# Frontend CORS origin
FRONTEND_URL=http://localhost:5173

# AI service connection
AI_SERVICE_URL=http://127.0.0.1:8001
AI_SERVICE_INTERNAL_TOKEN=USE_THE_SAME_RANDOM_INTERNAL_TOKEN_AS_AI_SERVICE

# OpenAI variables present in the current root example
OPENAI_API_KEY=
OPENAI_EMBEDDING_MODEL=text-embedding-3-small
OPENAI_EMBEDDING_DIMENSIONS=768

# Backblaze B2 — current backend storage.ts requires these values at startup
B2_ENDPOINT=https://s3.YOUR_REGION.backblazeb2.com
B2_REGION=YOUR_B2_REGION
B2_BUCKET_NAME=YOUR_B2_BUCKET_NAME
B2_APPLICATION_KEY_ID=YOUR_B2_APPLICATION_KEY_ID
B2_APPLICATION_KEY=YOUR_B2_APPLICATION_KEY
```

**Important configuration details:**

1.  The backend loads the root `.env` from `../.env` when started from
    the `backend` directory.
2.  The backend database connection uses `DATABASE_URL` when it is set.
    Otherwise it uses the individual `POSTGRES_*` variables.
3.  The PostgreSQL Compose service maps host port `5433` to container
    port `5432`. Use port `5433` in local host connection strings.
4.  `AI_SERVICE_INTERNAL_TOKEN` must match between the root `.env` and
    `ai-service/.env`. The backend sends it in the `X-Internal-Token`
    header.
5.  The current `backend/src/config/storage.ts` reads the `B2_*`
    variables and throws a configuration error if any are missing.
    Configure all five Backblaze B2 values before starting the backend.
6.  If your database password contains URL-reserved characters,
    URL-encode the password in `DATABASE_URL`, or omit `DATABASE_URL`
    and use the individual `POSTGRES_*` variables consistently.
7.  Use real credentials for the provider you have configured. Do not
    paste production secrets into documentation, source code,
    screenshots, or Git commits.

### 5.2 Create the AI service `.env`

From the repository root:

```powershell
Copy-Item .\ai-service\.env.example .\ai-service\.env
```

Configure it:

```dotenv
# OpenAI configuration used by the current AI service implementation
OPENAI_API_KEY=YOUR_OPENAI_API_KEY
OPENAI_CHAT_MODEL=gpt-4o-mini
OPENAI_EMBEDDING_MODEL=text-embedding-3-small
OPENAI_EMBEDDING_DIMENSIONS=768
OPENAI_TRANSCRIPTION_MODEL=gpt-4o-mini-transcribe

# Must exactly match AI_SERVICE_INTERNAL_TOKEN in the root .env
AI_SERVICE_INTERNAL_TOKEN=USE_THE_SAME_RANDOM_INTERNAL_TOKEN_AS_ROOT_ENV
```

**Why are there two environment files?**

- `ai-service/app/core/database.py` loads the root `.env` for PostgreSQL
  connection settings.
- `ai-service/app/core/security.py` loads `ai-service/.env` for the
  internal service token.
- `ai-service/app/core/openai.py` initializes the OpenAI client from the
  AI service process environment. Start Uvicorn from the `ai-service`
  directory so its local `.env` is discoverable by `load_dotenv()`.

The current `ai-service/requirements.txt` and AI provider implementation
use the OpenAI Python SDK. The presence of a Cloudflare-related
migration filename or PRD/provider discussion does not by itself mean
the current AI service is configured to call Cloudflare. Verify the
active provider implementation before changing provider credentials or
model names.

### 5.3 Frontend environment

The current frontend API client reads `VITE_API_URL`.

Create `frontend/.env`:

```powershell
@"
VITE_API_URL=http://localhost:5000/api/v1
"@ | Set-Content .\frontend\.env
```

Vite exposes `VITE_*` values to browser code. Never put private API
keys, database credentials, JWT secrets, or cloud storage secrets in
frontend environment variables.

After changing a Vite environment file, restart the frontend development
server.

## 6. Start local infrastructure

The Compose file is located at `infra/docker-compose.yml`. Run commands
from the repository root.

### 6.1 Start PostgreSQL and Redis

```powershell
docker compose --env-file .env -f .\infra\docker-compose.yml up -d db redis
```

Check container status:

```powershell
docker compose --env-file .env -f .\infra\docker-compose.yml ps
```

Check PostgreSQL:

```powershell
docker exec lms-ai-db pg_isready -U postgres -d lms_ai_db
```

Check Redis:

```powershell
docker exec lms-ai-redis redis-cli ping
```

Expected Redis response:

```text
PONG
```

The PostgreSQL service uses the `pgvector/pgvector:pg16` image, so the
local database container is PostgreSQL 16 with pgvector support.

### 6.2 Backblaze B2 storage

The application uses Backblaze B2 as its object-storage provider. Backblaze B2 is an external service, so it is not started by Docker Compose.

Configure the Backblaze B2 credentials in the root `.env` file using the variables documented in `.env.example`:

```env
B2_ENDPOINT=https://s3.<your-region>.backblazeb2.com
B2_REGION=<your-b2-region>
B2_BUCKET_NAME=<your-bucket-name>
B2_APPLICATION_KEY_ID=<your-application-key-id>
B2_APPLICATION_KEY=<your-application-key>
```

Use the endpoint, region, bucket name, and application-key credentials from your Backblaze account. Do not commit real credentials to Git.

## 7. Install backend dependencies

Open a new PowerShell terminal:

```powershell
cd E:\lms-ai-platform\backend
npm ci
```

`npm ci` installs the dependency versions recorded in
`backend/package-lock.json`.

### 7.1 Database migration

The migration runner is `backend/src/db/migrate.ts`.

For a **new, empty local database**, run:

```powershell
npm run db:migrate
```

This runs the numbered SQL migrations in `backend/src/db/migrations` in
filename order and records applied migration checksums in
`schema_migrations`.

Current migration files run from `001_create_core_tables.sql` through
`021_add_discussion_moderation.sql` on the inspected repository version.

#### Existing database: baseline vs. migrate

The project also exposes:

```powershell
npm run db:baseline
```

This is **not** the command for a new empty database. The baseline
operation verifies that a defined set of core tables already exists,
records the first eleven migration checksums, and explicitly does
**not** execute those migration SQL files. It is intended for an
existing database whose baseline schema is already present.

Use `db:baseline` only after verifying the existing schema and
understanding the migration history. Do not run it to initialize an
empty database.

Do not manually edit a migration that has already been applied. The
migration runner checks SHA-256 checksums and stops if an applied
migration file has changed. Add a new numbered migration for schema
changes.

### 7.2 Verify database connectivity

The backend startup checks PostgreSQL and Redis before listening for
HTTP requests. If startup fails at this stage, verify:

- Docker Desktop is running.
- `lms-ai-db` and `lms-ai-redis` are healthy/running.
- The root `.env` is in the repository root.
- `POSTGRES_*` / `DATABASE_URL` values match the Compose database.
- The host database port is `5433`, not `5432`, when connecting from
  Windows.

## 8. Install and run the AI service

Open a separate PowerShell terminal:

```powershell
cd E:\lms-ai-platform\ai-service
```

Create a virtual environment:

```powershell
python -m venv .venv
```

Activate it:

```powershell
.\.venv\Scripts\Activate.ps1
```

If PowerShell blocks activation for the current session, use this
session-only policy change and activate again:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\.venv\Scripts\Activate.ps1
```

Install dependencies:

```powershell
python -m pip install --upgrade pip
pip install -r requirements.txt
```

Start FastAPI on port `8001`:

```powershell
uvicorn app.main:app --reload --host 127.0.0.1 --port 8001
```

The AI service Dockerfile uses port `8000` inside its container by
default. The local backend `.env.example` points to
`http://127.0.0.1:8001`, so the local Uvicorn command above
intentionally uses port `8001`.

### 8.1 Verify the AI service

Open:

- Health endpoint: `http://127.0.0.1:8001/health`
- Interactive API docs: `http://127.0.0.1:8001/docs`

The health endpoint should return a healthy status. The internal routes
require the configured `X-Internal-Token`; opening them without that
header is expected to fail authentication.

### 8.2 FFmpeg for lecture transcription

The transcription router invokes the `ffmpeg` executable to extract
audio from video files. Install FFmpeg and ensure it is on the Windows
`PATH` if you intend to use lecture transcription.

Verify:

```powershell
ffmpeg -version
```

Other AI endpoints may run without FFmpeg, but transcription will fail
if the executable is unavailable.

## 9. Run the backend

Open another PowerShell terminal:

```powershell
cd E:\lms-ai-platform\backend
npm run dev
```

The backend development script runs:

```text
tsx watch src/server.ts
```

The backend listens on port `5000` by default and exposes the API under
`/api/v1`.

On startup, the current server initializes/checks:

- PostgreSQL connection
- Redis connection
- Notification worker and queue
- Transcription worker and queue
- Socket.IO server and Redis adapter

The recommendation worker is imported by the server. If a required
dependency or environment setting is unavailable, resolve the startup
error rather than assuming the API is ready.

### 9.1 Verify the backend

Open:

- Health endpoint: `http://localhost:5000/health`

Expected response shape:

```json
{
  "success": true,
  "message": "LMS-AI backend is running"
}
```

The API route prefix is:

```text
http://localhost:5000/api/v1
```

For example, the authentication routes are mounted under:

```text
/api/v1/auth
```

## 10. Run the frontend

Open another PowerShell terminal:

```powershell
cd E:\lms-ai-platform\frontend
npm ci
npm run dev
```

Vite normally serves the frontend at:

```text
http://localhost:5173
```

If Vite prints a different local URL because the default port is
occupied, update `FRONTEND_URL` in the root `.env` to the actual
frontend origin, then restart the backend.

The frontend API client uses `VITE_API_URL` and sends credentialed
requests (`withCredentials: true`). Keep the frontend origin in
`FRONTEND_URL` aligned with the URL used in the browser.

## 11. Start-up order and terminal map

For a normal local development session, use this order:

| Order | Terminal       | Directory       | Command                                                                             |
| ----: | -------------- | --------------- | ----------------------------------------------------------------------------------- |
|     1 | Docker Desktop | —               | Start Docker Desktop                                                                |
|     2 | PowerShell 1   | Repository root | Start `db` and `redis` Compose services                                             |
|     3 | PowerShell 2   | `backend`       | `npm run db:migrate` (first setup / when migrations are pending)                    |
|     4 | PowerShell 3   | `ai-service`    | Activate `.venv`, then `uvicorn app.main:app --reload --host 127.0.0.1 --port 8001` |
|     5 | PowerShell 4   | `backend`       | `npm run dev`                                                                       |
|     6 | PowerShell 5   | `frontend`      | `npm run dev`                                                                       |

The backend depends on PostgreSQL and Redis. AI-backed features
additionally depend on the AI service, its database access, matching
internal token, and valid provider credentials.

## 12. Local service URLs and ports

| Service        | Local URL / port               | Notes                    |
| -------------- | ------------------------------ | ------------------------ |
| Frontend       | `http://localhost:5173`        | Vite development server  |
| Backend health | `http://localhost:5000/health` | Express health endpoint  |
| Backend API    | `http://localhost:5000/api/v1` | REST API base            |
| AI health      | `http://127.0.0.1:8001/health` | FastAPI health endpoint  |
| AI API docs    | `http://127.0.0.1:8001/docs`   | FastAPI Swagger UI       |
| PostgreSQL     | `localhost:5433`               | Host-mapped Compose port |
| Redis          | `localhost:6379`               | Compose port             |

## 13. Useful development commands

### Frontend

Run from `frontend`:

```powershell
npm run dev
npm run build
npm run lint
npm run preview
```

### Backend

Run from `backend`:

```powershell
npm run dev
npm run typecheck
npm run build
npm run db:migrate
npm run db:baseline
```

The current backend `test` script is a placeholder that exits with an
error (`no test specified`). Do not treat `npm test` as a passing
backend test suite.

### AI service

Run from `ai-service` with its virtual environment activated:

```powershell
uvicorn app.main:app --reload --host 127.0.0.1 --port 8001
python -m compileall -q app
```

The repository contains individual AI-service test/helper scripts. Run a
script only after checking its expected environment, data, and side
effects.

## 14. First-run verification checklist

Use this checklist before debugging application-level behavior:

- [ ] Node.js 22 and Python 3.11 are available.
- [ ] Docker Desktop is running.
- [ ] Root `.env` exists and contains valid local values.
- [ ] `ai-service/.env` exists.
- [ ] `AI_SERVICE_INTERNAL_TOKEN` matches in both environment files.
- [ ] Required Backblaze B2 values are present for the current backend
      storage module.
- [ ] PostgreSQL container is running on host port `5433`.
- [ ] Redis container is running on port `6379`.
- [ ] Database migrations completed successfully.
- [ ] AI service starts on port `8001`.
- [ ] `http://127.0.0.1:8001/health` responds successfully.
- [ ] Backend starts on port `5000` without database, Redis, worker, or
      storage configuration errors.
- [ ] `http://localhost:5000/health` responds successfully.
- [ ] Frontend starts and opens at `http://localhost:5173`.
- [ ] Browser requests use the correct `VITE_API_URL`.
- [ ] CORS origin matches `FRONTEND_URL`.

## 15. Troubleshooting

### 15.1 PostgreSQL connection refused

**Symptoms:** Backend or AI service cannot connect to PostgreSQL.

Check:

```powershell
docker compose --env-file .env -f .\infra\docker-compose.yml ps
docker exec lms-ai-db pg_isready -U postgres -d lms_ai_db
```

Confirm that the host port is `5433` and the database name, user, and
password match `.env`.

### 15.2 Redis connection refused

Check:

```powershell
docker exec lms-ai-redis redis-cli ping
```

Expected response: `PONG`. Confirm `REDIS_URL` or
`REDIS_HOST`/`REDIS_PORT` points to the local Redis instance.

### 15.3 Backend exits with Backblaze B2 configuration missing

The current `backend/src/config/storage.ts` requires all of the
following:

- `B2_ENDPOINT`
- `B2_REGION`
- `B2_BUCKET_NAME`
- `B2_APPLICATION_KEY_ID`
- `B2_APPLICATION_KEY`

storage module. Configure valid B2 credentials or deliberately change
the storage implementation as a separate code task.

### 15.4 AI service returns 401 or 503 for internal routes

Check that:

- `AI_SERVICE_INTERNAL_TOKEN` exists in `ai-service/.env`.
- The same token exists in the root `.env`.
- Both values match exactly (no extra spaces or quotes).
- The AI service was restarted after environment changes.
- The backend `AI_SERVICE_URL` points to the running FastAPI instance.

### 15.5 AI service cannot initialize the OpenAI client

The current AI provider module creates an OpenAI client and requires
`OPENAI_API_KEY`. Confirm that `ai-service/.env` contains a valid key
and that Uvicorn was started from the `ai-service` directory.

### 15.6 AI Tutor reports that course material is not indexed

The chat endpoint retrieves chunks from the course-scoped vector store.
A healthy AI server alone does not mean a course has indexed learning
material.

Verify that:

1.  The course exists and is approved.
2.  The student is enrolled in that course.
3.  Lecture transcripts are available.
4.  Course transcript indexing completed successfully.
5.  Relevant rows exist in `document_chunks` for that course.
6.  The backend can reach the AI service and the internal token is
    valid.

The backend maps an AI-service `404` from the chat-answer route to the
course-material-not-indexed condition. Do not troubleshoot this as a
frontend-only problem until the indexing and database state have been
checked.

### 15.7 CORS error in the browser

Set `FRONTEND_URL` to the exact browser origin, for example:

```dotenv
FRONTEND_URL=http://localhost:5173
```

The backend supports a comma-separated list of allowed origins. Restart
the backend after changing it. Do not add a trailing slash unless the
browser origin includes it (browser origins normally do not).

### 15.8 Frontend requests the wrong API URL

Check `frontend/.env`:

```dotenv
VITE_API_URL=http://localhost:5000/api/v1
```

Restart Vite after changing the value. Confirm that the backend is
reachable independently at `/health`.

### 15.9 Backblaze B2 storage does not connect

The backend uses **Backblaze B2** through its S3-compatible API.
Backblaze B2 is an external object-storage service; it is not a local
Docker service.

Verify that the following variables are correctly configured in the
repository root `.env`:

- `B2_ENDPOINT` — the S3-compatible endpoint for your Backblaze region
- `B2_REGION` — the matching Backblaze region
- `B2_BUCKET_NAME` — the exact bucket name
- `B2_APPLICATION_KEY_ID` — the application key ID
- `B2_APPLICATION_KEY` — the application key

Also verify that the bucket exists, the application key is active, and
the key has permission to access the configured bucket. The endpoint
and region must belong to the same Backblaze B2 region.

After changing the credentials, restart the backend and check its
startup logs for storage configuration or authentication errors.

### 15.10 FFmpeg not found

Install FFmpeg, add its `bin` directory to the Windows `PATH`, open a
new PowerShell terminal, and verify `ffmpeg -version`.

## 16. Security and configuration hygiene

- Keep `.env`, `ai-service/.env`, access keys, tokens, and passwords out
  of Git.
- Use separate, high-entropy values for JWT access, JWT refresh, and the
  internal AI-service token.
- Never expose server-side credentials through `VITE_*` variables.
- Use test-mode Stripe credentials for local payment testing.
- Restrict cloud storage credentials to the required bucket and
  operations.
- Do not reuse production database credentials in local development.
- Avoid publishing terminal output or screenshots that contain secrets.
- Back up important local database data before destructive database
  operations.

## 17. Deployment-related configuration boundaries

Local setup and production deployment are different environments.

When deploying:

- Configure backend environment variables in the backend hosting
  provider.
- Configure AI-service environment variables in the AI-service hosting
  provider.
- Configure frontend `VITE_API_URL` at frontend build time.
- Set the backend `FRONTEND_URL` to the deployed frontend origin.
- Set backend `AI_SERVICE_URL` to the deployed AI service’s reachable
  URL.
- Set the same internal token on the backend and AI service.
- Use a managed PostgreSQL instance with pgvector support and a
  reachable Redis service.
- Configure B2 credentials in the backend environment while the current
  backend storage module uses Backblaze B2.
- Use HTTPS for public service endpoints and secure webhook
  configuration.

Do not copy local values such as `localhost`, `127.0.0.1`, local ports,
or local secrets into production settings.

## 18. Implementation notes and known setup caveats

The following repository facts are important when maintaining this
guide:

1.  The frontend uses `VITE_API_URL`.
2.  The backend reads the root `.env` and starts on port `5000` by
    default.
3.  The backend uses PostgreSQL through `pg`, and Redis through
    `ioredis`.
4.  The backend startup waits for PostgreSQL, Redis, notification and
    transcription workers/queues, and Socket.IO initialization.
5.  The AI service uses FastAPI and its local Dockerfile exposes port
    `8000`; this guide’s direct local development command uses `8001` to
    match the root `.env.example`.
6.  The AI service database pool reads PostgreSQL settings from the
    repository root `.env`.
7.  The AI service security module reads `AI_SERVICE_INTERNAL_TOKEN`
    from `ai-service/.env`.
8.  The current AI provider implementation imports the OpenAI SDK and
    requires `OPENAI_API_KEY`.
9.  The current backend storage module requires Backblaze B2 settings,
10. The current CI workflow builds the frontend, type-checks/builds the
    backend, and compiles Python files. It does not establish that every
    application feature has a comprehensive automated test suite.
11. The backend `npm test` script is currently a placeholder.
12. The migration baseline command records existing baseline schema
    history; it does not create the baseline tables.

Review this guide whenever the environment examples, service startup
code, provider integration, storage implementation, Compose file, or
migration runner changes.

---

## 19. Related documentation

- [Project README](../README.md)
- [Architecture](./architecture.md)
- [Database Schema](./database.schema.md)
- [API Reference](./api-reference.md)
- [Socket Events](./socket-events.md)
- [Deployment Guide](./deployment.guides.md)
- [Testing and Performance](./testing-and-performance.md)
- [Known Limitations and
  Retrospective](./known-limitations-and-retrospective.md)

> The related documents above are documentation targets in the project
> documentation set. Confirm that each file exists in the repository
> before linking it from a published documentation index.
 
## Live deployment reference

- Frontend: [Vercel application](https://lms-ai-platform-eight.vercel.app/)
- Backend API: [Render backend](https://lms-ai-backend-6amo.onrender.com)
- AI service: separate FastAPI service on Render (service URL is intentionally not guessed here).
- Redis: Render Redis, consumed by the backend through its configured Redis connection string.
- Database: Neon PostgreSQL with pgvector.

For production setup, configure secrets only in the relevant Vercel/Render/Neon dashboards. The backend-to-AI-service internal key/token must match on both Render services. Do not expose it as a browser build variable or commit it.
