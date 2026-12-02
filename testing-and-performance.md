# Testing and Performance Guide

> Repository: `bari199/lms-ai-platform`  
> Branch reviewed: `main`  
> Purpose: document the testing commands and verification practices visible in the current repository.

---

## 1. Scope and accuracy

This guide distinguishes between:

- **Configured checks**: commands and CI steps that are present in the repository.
- **Manual/integration checks**: scripts that call a running service or inspect a live database.
- **Recommended future work**: useful tests that are not currently configured.

This document does not claim that the complete application has passed a test suite or load test. A command being present in a script is not evidence that it has been executed successfully.

## 2. Current testing overview

| Area | What exists on `main` | Current limitation |
|---|---|---|
| Frontend | TypeScript/Vite production build and ESLint | No `test` script is defined in `frontend/package.json` |
| Backend | TypeScript type-check and compile/build | `backend/package.json` has a placeholder `test` script that exits with an error |
| AI service | Python diagnostic/integration scripts and CI Python compile check | No pytest command or pytest dependency is configured in `requirements.txt` |
| CI | GitHub Actions workflow for frontend build, backend type-check/build, and AI Python compilation | CI does not currently run a full automated unit/integration test suite |
| Performance | Application infrastructure includes PostgreSQL, Redis/BullMQ and external AI/storage integrations | No benchmark or load-test command is configured in the reviewed package scripts/workflow |

## 3. Prerequisites

Before running integration checks, ensure the relevant services are available:

- Node.js 22 for the GitHub Actions Node jobs. Use the project-compatible Node version locally.
- Python 3.11 for the AI-service CI job.
- Dependencies installed separately in `frontend`, `backend`, and `ai-service`.
- PostgreSQL with the project's required extensions/schema for database-backed checks.
- Redis when exercising queue-backed backend flows.
- AI-service environment configuration and credentials for tests that call embeddings or model APIs.
- Backend and AI service running for scripts that send HTTP requests to `127.0.0.1`.

Do not put real credentials in source control. Use local environment files and keep them out of commits.

## 4. Frontend checks

Run from the `frontend` directory:

```powershell
cd frontend
npm ci
npm run lint
npm run build
```

### What these commands verify

- `npm run lint` runs ESLint against the frontend project.
- `npm run build` runs the TypeScript project build (`tsc -b`) followed by the Vite production build.

### Current limitation

The current `frontend/package.json` does not define `npm test`, nor does it declare a frontend unit-test runner. Do not use `npm test` as a project test command unless a test script is added.

### Manual frontend smoke checks

After starting the frontend and required APIs, verify the user flows that apply to the current deployment:

- Sign in and sign out.
- Refresh/reload an authenticated page and confirm the session behavior.
- Open course listings and course details.
- Enroll in a course and verify the resulting enrollment state.
- Open a lecture and confirm its content/transcript state.
- Exercise assignments and quizzes using valid and invalid inputs.
- Open the AI Tutor for a course with approved, indexed course material.
- Verify discussion creation/replies and live updates across two browser sessions.
- Check notifications and role-based navigation for student, instructor, and admin accounts.

These are manual verification suggestions, not claims of automated coverage.

## 5. Backend checks

Run from the `backend` directory:

```powershell
cd backend
npm ci
npm run typecheck
npm run build
```

### Available scripts

| Script | Command | Purpose |
|---|---|---|
| `dev` | `tsx watch src/server.ts` | Start the backend in development mode |
| `typecheck` | `tsc --noEmit` | Type-check without emitting build output |
| `build` | `tsc` | Compile TypeScript |
| `db:baseline` | `tsx src/db/migrate.ts baseline` | Mark the existing database as baselined, as implemented by the migration script |
| `db:migrate` | `tsx src/db/migrate.ts up` | Apply pending migrations |
| `stripe:listen` | Stripe CLI listener | Forward `checkout.session.completed` to the local payment webhook |

### Current limitation

`backend/package.json` currently defines:

```json
"test": "echo \"Error: no test specified\" && exit 1"
```

Therefore `npm test` is intentionally not a working test suite at this point. The reliable configured checks are `npm run typecheck` and `npm run build`.

### Backend integration smoke checks

Use a non-production database and test accounts. Verify:

1. Authentication: valid login, invalid credentials, expired/invalid access token, refresh and logout.
2. Authorization: a student cannot access instructor/admin-only operations; an instructor cannot manage another instructor's course.
3. Course lifecycle: create/update course, submit for approval, approve/reject, and verify visibility rules.
4. Enrollment: create enrollment and verify duplicate/unauthorized requests are handled.
5. Learning content: module/lecture access and progress updates.
6. Assessments: assignment submission and quiz attempt/answer validation.
7. Payments: use Stripe test mode and verify webhook signature handling; never test with live payment credentials.
8. Background work: verify BullMQ jobs are enqueued, processed, retried/failed as configured, and do not silently disappear.
9. Discussions: create/reply/update/delete and verify Socket.IO room authorization and event delivery.
10. Storage: upload/download using a test bucket and verify generated object access URLs.

The exact endpoint contracts are documented separately in `api-reference.md`; event names and room behavior are documented in `socket-events.md`.

## 6. AI service checks

The AI service includes standalone Python scripts in `ai-service`. These are not all conventional unit tests: several are operational diagnostics or integration scripts that require a running service, database, or external AI credentials.

### Install dependencies

From the repository root:

```powershell
cd ai-service
python -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
```

The current `requirements.txt` lists FastAPI, HTTPX, python-dotenv, asyncpg, and the OpenAI SDK. It does not list `pytest`.

### Scripts present in the repository

| File | What it checks | Requirements |
|---|---|---|
| `test_database.py` | Creates a PostgreSQL pool and checks database connectivity | Reachable PostgreSQL and valid environment |
| `test_db_pool.py` | Checks DB connectivity and reads indexed chunk/lecture information | Reachable DB and the referenced course record |
| `test_indexer.py` | Exercises an unauthorized instructor indexing attempt and expects `PermissionError` | DB access and existing course data |
| `test_index_endpoint.py` | Calls the internal course-index endpoint | AI service running on port `8001`, internal token and valid IDs |
| `test_quiz_generation.py` | Calls the internal lecture quiz-generation endpoint | AI service running, internal token, lecture data and model credentials |
| `test_quiz_parser.py` | Runs a sample quiz response through `parse_quiz_response` | Python imports/dependencies |
| `test_rag_embeddings.py` | Calls embedding generation and prints count/dimension validation | Model API credentials/network access |
| `test_chat_endpoint.py` | Contains the course transcript indexing function and its database/authorization logic | Treat as implementation code unless it is invoked by a test runner; it is not a standard test case by itself |

### Run individual scripts

Run commands from `ai-service` so imports and local paths resolve:

```powershell
python test_database.py
python test_db_pool.py
python test_indexer.py
python test_quiz_parser.py
python test_rag_embeddings.py
```

For endpoint integration scripts, first start the AI service in another terminal, then run:

```powershell
python test_index_endpoint.py
python test_quiz_generation.py
```

The endpoint scripts load `ai-service/.env` and use fixed example UUIDs in the current source. Confirm those records exist in your local test database before running them. Replace test IDs deliberately when using a separate fixture database; do not point these scripts at production data.

### Important environment note

`test_index_endpoint.py` and `test_quiz_generation.py` explicitly load `.env` from the `ai-service` directory with `override=True`. Ensure the required `AI_SERVICE_INTERNAL_TOKEN` and other AI/database settings are present in that file for those scripts. The other scripts use the application's normal configuration loading path; check the relevant configuration module if a variable is not detected.

### Current limitation

The current repository does not configure a formal Python test runner in `requirements.txt` or the CI workflow. The scripts above should be described as diagnostic/integration scripts, not as a complete automated unit-test suite.

## 7. GitHub Actions CI

Workflow: `.github/workflows/ci.yml`

It runs on:

- Pull requests targeting `main`.
- Pushes to `main`.

The workflow defines three jobs:

| Job | Environment | Steps |
|---|---|---|
| Frontend Build | Ubuntu, Node.js 22 | `npm ci`, `npm run build` |
| Backend Type Check & Build | Ubuntu, Node.js 22 | `npm ci`, `npm run typecheck`, `npm run build` |
| AI Service Python Compile | Ubuntu, Python 3.11 | Install `requirements.txt`, then `python -m compileall -q app` |

### What CI does not currently do

- It does not run frontend unit/component tests.
- It does not run a backend automated test suite.
- It does not run the AI service diagnostic scripts.
- It does not start PostgreSQL/Redis or run database integration tests.
- It does not run browser end-to-end tests.
- It does not run load, stress, or performance benchmarks.

A green CI run therefore confirms the configured build/type/compile checks only.

## 8. Recommended regression test matrix

The following cases are recommended additions for a future test suite. They are not represented as existing automated tests.

| Component | Regression scenario | Expected result |
|---|---|---|
| Auth | Missing/invalid access token | Protected API rejects request |
| Auth | Valid refresh token rotation | New access/refresh credentials follow the implemented lifecycle |
| Course access | Student requests unapproved course | Access is denied according to course visibility rules |
| Enrollment | Duplicate enrollment request | No duplicate active enrollment is created |
| RAG indexing | Course is not approved | Indexing is rejected |
| RAG indexing | Instructor does not own course | Indexing is rejected |
| RAG retrieval | No indexed chunks for course | Tutor returns a clear no-material/no-context response |
| RAG retrieval | Query has relevant chunks | Relevant course chunks are supplied to answer generation |
| Quiz generation | Model returns malformed JSON | Parser/endpoint handles invalid output safely |
| Socket.IO | Non-enrolled user joins discussion room | Join is rejected |
| Socket.IO | Authorized user joins room | User receives discussion events for that room |
| Queue | Worker encounters retryable failure | Job follows configured retry behavior |
| Payments | Invalid webhook signature | Webhook is rejected |
| Storage | Upload exceeds configured constraints | Request fails safely and does not leave invalid metadata |

## 9. Performance verification

### Current state

The repository uses infrastructure that affects performance:

- PostgreSQL and pgvector for relational data and vector retrieval.
- Redis and BullMQ for asynchronous background processing.
- Socket.IO with a Redis adapter for cross-process event delivery.
- External embedding/chat API calls in the AI service.
- Object storage for uploaded learning assets.

The reviewed package scripts and CI workflow do not define a load-testing or benchmark command. No throughput, latency, concurrency, or response-time target should be inferred from the presence of these components.

### Practical measurements to collect

When evaluating a deployment, record the following under a repeatable test workload:

| Area | Measurements |
|---|---|
| API | Request rate, p50/p95/p99 latency, error rate, timeout count |
| PostgreSQL | Active connections, slow queries, query plans, lock waits |
| Redis/BullMQ | Queue waiting count, active jobs, failed jobs, job duration |
| AI | Embedding latency, generation latency, token usage/cost, provider errors |
| RAG | Retrieval duration, number of candidate chunks, context size |
| Socket.IO | Connected clients, event delivery latency, reconnect rate |
| Storage | Upload/download duration, failed operations, object size |
| Frontend | Build output, route load time, browser errors, Core Web Vitals |

Do not publish a performance claim without recording the environment, dataset size, concurrency, duration, and measurement method.

### Low-cost performance workflow

1. Establish a baseline using a small, repeatable test dataset.
2. Measure the slowest API and database queries before changing architecture.
3. Check indexes and query plans before adding caching.
4. Keep expensive AI work asynchronous where the existing application flow supports it.
5. Track queue failures and job duration before increasing worker concurrency.
6. Test one change at a time and compare the same measurements.

Avoid adding a paid monitoring or load-testing service until basic logs and reproducible measurements show a need.

## 10. Manual release checklist

Before deploying a release:

- [ ] Frontend `npm run lint` passes.
- [ ] Frontend `npm run build` passes.
- [ ] Backend `npm run typecheck` passes.
- [ ] Backend `npm run build` passes.
- [ ] AI service `python -m compileall -q app` passes.
- [ ] Database migrations are reviewed and applied to the intended environment.
- [ ] Authentication and role permissions are smoke-tested.
- [ ] Course enrollment and lecture access are checked.
- [ ] AI indexing and AI Tutor are tested with a course that has approved material.
- [ ] Discussion events are checked with two authorized sessions.
- [ ] Payment webhook is tested in Stripe test mode when payment code changes.
- [ ] Storage upload/download is tested with non-production assets.
- [ ] CI is green for the intended commit.
- [ ] No secrets, local `.env` files, or production data are included in the commit.

## 11. Known testing gaps

Based on the current `main` branch files reviewed for this guide:

1. Backend `npm test` is a placeholder that exits with an error.
2. Frontend has lint/build scripts but no configured test script.
3. Python diagnostic scripts exist, but a formal pytest suite is not configured.
4. CI checks compilation/building but does not run full integration tests.
5. No browser-based end-to-end test suite is configured in the reviewed workflow.
6. No load/performance benchmark is configured in the reviewed package scripts or workflow.
7. Some AI integration scripts rely on fixed sample IDs and local service/environment configuration.

These are documentation findings, not a claim that the application is unusable. They identify where automated verification can be added incrementally.

## 12. Source files reviewed

- `frontend/package.json`
- `backend/package.json`
- `ai-service/requirements.txt`
- `.github/workflows/ci.yml`
- `ai-service/test_chat_endpoint.py`
- `ai-service/test_database.py`
- `ai-service/test_db_pool.py`
- `ai-service/test_index_endpoint.py`
- `ai-service/test_indexer.py`
- `ai-service/test_quiz_generation.py`
- `ai-service/test_quiz_parser.py`
- `ai-service/test_rag_embeddings.py`

For API and real-time behavior, also consult:

- `api-reference.md`
- `socket-events.md`
- `architecture.md`
- `database.schema.md`

---

**Maintenance note:** Update this document whenever test scripts, CI jobs, service dependencies, or performance tooling change. Keep actual configured checks separate from proposed tests.
 
## Production smoke-test targets

- Frontend: [https://lms-ai-platform-eight.vercel.app/](https://lms-ai-platform-eight.vercel.app/)
- Backend health endpoint: [https://lms-ai-backend-6amo.onrender.com/health](https://lms-ai-backend-6amo.onrender.com/health)
- Backend API prefix: `https://lms-ai-backend-6amo.onrender.com/api/v1`

A reachable health endpoint does not by itself prove that login, database migrations, Redis queues, file storage, or AI chat work end-to-end. Execute the relevant Bruno/Postman collection and browser workflows against production before recording a successful release check. This documentation update does not claim that these checks were run.
