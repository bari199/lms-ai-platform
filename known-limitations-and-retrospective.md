# Known Limitations and Project Retrospective

> Project: LMS-AI Platform  
> Repository: `bari199/lms-ai-platform`  
> Review basis: repository configuration and implementation inspected for the project documentation  
> Updated: 2 December 2026

## 1. Purpose and scope

This document records implementation limitations, operational risks, and practical follow-up work identified during the documentation review. It is intended to help prioritize fixes before and after deployment.

The deployment target documented for this project is:

- Frontend: Vercel
- Backend API: Render
- AI service: Render
- Redis: Render Redis
- PostgreSQL: Neon, with pgvector enabled
- Object storage: Backblaze B2, according to the backend storage configuration reviewed

This is a code/configuration-based retrospective, not a claim that every production service has been deployed or load-tested. Items below are separated into verified repository observations and recommended actions. A feature not mentioned here should not be assumed to be missing.

---

## 2. Current architecture — strengths

The project has a clear separation of responsibilities:

- The React frontend is maintained separately from the backend API.
- The Express backend owns application APIs, authentication, database access, background jobs, and Socket.IO integration.
- The FastAPI service isolates AI and retrieval-related operations from the main API.
- PostgreSQL is the relational data store, with pgvector used for embedding storage.
- Redis supports background job processing and Socket.IO's Redis adapter.
- Object storage is abstracted through an S3-compatible client, configured for Backblaze B2 in the reviewed backend implementation.

This separation makes it possible to deploy and scale the frontend, API, AI service, database, and Redis independently. It also makes service-to-service configuration and monitoring important: a healthy frontend does not prove that the API, AI service, database, or queue workers are healthy.

---

## 3. Verified limitations and gaps

### 3.1 Automated test coverage

**Observed in repository configuration**

- The backend `test` script is a placeholder that exits with an error; it does not run a real test suite.
- The frontend package scripts provide build and lint commands, but no test script was present in the reviewed package configuration.
- The AI service includes diagnostic Python scripts, but the reviewed requirements/configuration did not establish a conventional pytest test suite.
- The CI workflow runs frontend build, backend typecheck/build, and Python compile checks. It does not run a comprehensive unit, integration, end-to-end, or load-test suite.

**Impact**

Build success and type checking catch useful classes of errors, but they do not verify real API behavior, authorization boundaries, payment webhooks, queue execution, database migrations, AI retrieval quality, or browser workflows.

**Recommended next steps**

1. Add focused backend tests for authentication, authorization, course/enrollment flows, and critical API controllers.
2. Add AI service tests for health, database connectivity, indexing, retrieval, and answer generation.
3. Add frontend tests for critical user flows.
4. Add a small end-to-end smoke suite for login, course access, material indexing, and AI Tutor.
5. Keep load testing separate from normal CI until stable baseline scenarios exist.

Start with high-risk flows rather than trying to test every module at once.

### 3.2 Production and local infrastructure differ

**Observed in repository configuration**

- The local `infra/docker-compose.yml` provisions PostgreSQL, Redis, and MinIO AIStor.
- The documented hosted topology uses Neon for PostgreSQL and Render Redis.
- The reviewed backend storage module configures an S3-compatible client using Backblaze B2 environment variables.
- Therefore, the presence of MinIO in local Compose does not establish that the deployed backend uses MinIO.

**Impact**

A developer can have a working local environment while production fails because the hosted service uses different credentials, networking, TLS, storage endpoints, or provider behavior.

**Recommended next steps**

1. Keep local and production environment-variable documentation separate.
2. Use a dedicated staging environment with Neon/Render/B2-compatible settings before production releases.
3. Test file upload, download, and signed URL behavior against the actual configured storage provider.
4. Clearly label MinIO as local development infrastructure unless the application storage configuration is intentionally changed.

### 3.3 Environment variable ownership needs discipline

**Observed in repository configuration**

- The backend Redis configuration prefers `REDIS_URL` and falls back to `REDIS_HOST`/`REDIS_PORT`.
- The AI service database module reads `DATABASE_URL` when available and otherwise falls back to individual PostgreSQL host/port/database/user/password values.
- The backend storage configuration requires the `B2_*` variables.
- The backend server uses `FRONTEND_URL` for CORS configuration.
- The AI service has its own environment example and internal service token configuration.

**Impact**

A variable being present in the root `.env.example` does not automatically mean every service consumes it. Incorrectly copying all secrets to all providers increases exposure and makes configuration debugging harder.

**Recommended next steps**

- Maintain a variable ownership table for Vercel, Render backend, and Render AI service.
- Keep database, Redis, JWT, storage, payment, and internal service secrets out of frontend build variables.
- Expose only public frontend configuration through `VITE_` variables.
- After changing provider environment variables, redeploy/restart the relevant service and verify the runtime logs.

### 3.4 Database connectivity and migration risk

**Observed in repository configuration**

- The backend and AI service both use PostgreSQL.
- The AI service uses `asyncpg` and creates a connection pool from `DATABASE_URL` when provided.
- The database schema includes vector-related migrations; the final embedding column dimension is `VECTOR(768)` in the reviewed migration sequence.

**Impact**

The hosted Neon database must have the required extension and schema before AI indexing or retrieval can work. A migration mismatch or incompatible connection string can cause startup or runtime failures.

**Recommended next steps**

1. Enable and verify `vector` in Neon before running vector-dependent migrations.
2. Confirm both Node.js PostgreSQL access and Python `asyncpg` access to Neon.
3. Use a controlled migration step before deploying code that depends on new schema.
4. Keep a restore point/backup before production schema changes.
5. Verify the final schema after migrations rather than relying only on a successful deploy.

### 3.5 AI service dependency and availability

**Observed in repository configuration**

- The AI service initializes its PostgreSQL connection pool during FastAPI startup.
- The reviewed AI service dependency configuration includes the OpenAI SDK and provider configuration.
- The AI service therefore depends on database connectivity and a valid external AI provider configuration for its relevant operations.

**Impact**

AI functionality can fail even when the main backend is available. A database startup issue, provider credential problem, model availability change, or service-to-service authentication mismatch can interrupt indexing or AI Tutor responses.

**Recommended next steps**

- Monitor the AI service independently from the backend.
- Check its `/health` endpoint and runtime logs.
- Validate `AI_SERVICE_URL` and the shared `AI_SERVICE_INTERNAL_TOKEN` on both services.
- Add bounded timeouts and clear error handling around internal AI requests.
- Record provider/model configuration in deployment documentation and verify availability before changing models.

**Provider note:** Cloudflare AI experiments mentioned in project discussions should not be treated as the deployed `main` implementation unless the relevant changes have been merged and verified on `main`. The reviewed main-branch AI configuration was OpenAI-oriented.

### 3.6 Redis and background worker operations

**Observed in repository configuration**

- The backend uses `ioredis`.
- The backend Redis configuration supports `REDIS_URL`.
- BullMQ is included in backend dependencies and the server startup flow initializes queue/worker-related infrastructure.
- Socket.IO uses a Redis adapter.

**Impact**

Redis is an operational dependency for queue and cross-instance event behavior. If Redis is unreachable or incorrectly configured, background processing and real-time behavior may be affected; backend startup checks may also fail.

**Recommended next steps**

- Use the Render Redis private/internal URL from the backend when available.
- Monitor Redis connection failures and queue job failures.
- Add operational visibility for waiting, active, completed, and failed jobs.
- Define a safe retry/backoff policy per job type.
- Avoid exposing Redis directly to the public internet.

### 3.7 Real-time feature scope

**Observed in the reviewed Socket.IO implementation**

- Socket authentication uses an access token supplied in the handshake.
- Discussion rooms use the `discussion:<courseId>` naming convention.
- The reviewed handlers include discussion room join/leave behavior and discussion-related server events.
- The reviewed implementation did not show typing/presence or synchronized media-playback events.

**Impact**

The documented real-time behavior should not be interpreted as a general-purpose presence or live playback synchronization system.

**Recommended next steps**

- Keep the Socket.IO event reference aligned with implemented handlers.
- Add new real-time event types only when the corresponding product requirement is confirmed.
- For every new room event, implement and test authorization, payload validation, acknowledgements, and disconnect behavior.
- Test multi-instance event delivery with the configured Redis adapter.

### 3.8 Deployment configuration requires provider-specific verification

**Observed in repository configuration**

- The backend Dockerfile uses Node.js 22 and starts the compiled server.
- The AI service Dockerfile uses Python 3.11 and Uvicorn.
- The frontend contains a Vercel rewrite configuration for client-side routing.
- The local Compose file contains a Windows-specific MinIO license mount.
- Local/example port values should not be assumed to be the public Render service URLs or runtime ports.

**Impact**

A Docker build succeeding locally does not guarantee that Render root-directory settings, Dockerfile paths, runtime port binding, health checks, or environment variables are correct.

**Recommended next steps**

- Confirm each Render service's root directory and Dockerfile path in its dashboard.
- Bind web services to the platform-provided `PORT`.
- Configure `/health` checks for backend and AI service.
- Verify Vercel's root directory, build command, output directory, and `VITE_API_URL`.
- Keep provider-specific setup steps in `deployment.guides.md`.

---

## 4. Risks to address before production

| Priority | Risk | Why it matters | Suggested action |
|---|---|---|---|
| High | No comprehensive automated tests | Regressions may reach production unnoticed | Add tests for authentication, authorization, and critical flows |
| High | Neon migration/pgvector mismatch | AI indexing or database operations may fail | Verify extension, migrations, and both service connections |
| High | Secret/configuration mismatch across services | Backend-to-AI calls, auth, or storage can fail | Use a per-service environment checklist |
| High | Redis unavailable | Queues and real-time adapter behavior may break | Verify private URL, connectivity, and worker startup |
| Medium | Local MinIO vs hosted B2 difference | Upload behavior may differ between environments | Test against the production storage provider |
| Medium | Limited end-to-end validation | Cross-service workflows may fail despite successful builds | Add a repeatable smoke-test checklist |
| Medium | AI provider/model changes | AI calls can fail after provider/model changes | Verify model availability and test representative prompts |
| Medium | Limited queue observability | Failed background jobs may be difficult to diagnose | Add job failure logging and operational inspection |

Priorities are recommendations based on operational impact, not a measured incident ranking.

---

## 5. Recommended improvement roadmap

### Phase 1 — Deployment reliability

1. Verify Vercel frontend environment and production domain.
2. Verify Render backend and AI service health checks.
3. Verify Neon connectivity from both backend and AI service.
4. Verify pgvector extension and migrations.
5. Verify Render Redis connectivity and worker initialization.
6. Verify B2 upload/download and Stripe webhook behavior.

**Completion condition:** A repeatable production smoke test passes for all core dependencies.

### Phase 2 — Critical automated tests

1. Backend authentication and token refresh tests.
2. Course and enrollment authorization tests.
3. Database migration validation.
4. AI indexing and retrieval tests.
5. AI Tutor service-to-service integration test.
6. Socket.IO discussion authorization and event tests.

**Completion condition:** Critical flows can be tested automatically before merging changes.

### Phase 3 — Monitoring and operational visibility

1. Standardize structured logs across backend and AI service.
2. Include request IDs or correlation IDs for cross-service requests.
3. Track queue failures and retries.
4. Track AI request latency and provider errors.
5. Monitor database connection failures and Redis connectivity.
6. Avoid logging credentials, tokens, or sensitive user content.

**Completion condition:** A production issue can be traced to the responsible service using logs and health checks.

### Phase 4 — Performance and cost tuning

1. Measure actual API and AI response times before optimizing.
2. Review Neon connection pooling and service pool sizes.
3. Review Render instance/resource usage.
4. Set sensible limits and retention policies for background jobs and stored files.
5. Track AI provider usage and set budget alerts where available.

**Completion condition:** Changes are based on observed usage and costs rather than premature optimization.

---

## 6. Retrospective

### What is working well architecturally

- Frontend, backend, and AI responsibilities are separated.
- PostgreSQL provides a shared relational data layer for application and AI-service workflows.
- pgvector enables embedding storage and retrieval within the database layer.
- Redis and BullMQ provide infrastructure for asynchronous processing.
- Socket.IO provides a foundation for real-time discussion interactions.
- S3-compatible storage integration keeps uploaded assets outside the application server filesystem.
- Vercel and Render allow each application service to be deployed independently.

### What needs more engineering attention

- Automated tests need to move beyond build/typecheck validation.
- Production and local infrastructure differences must be tested deliberately.
- Database migrations and vector extension setup need a controlled release process.
- AI service health, provider errors, and internal authentication need independent verification.
- Queue failures and cross-service request failures need better operational visibility.
- Documentation must remain synchronized with the actual `main` branch and provider dashboard configuration.

### Practical lesson

A successful frontend build or backend deployment is not the same as a fully working LMS. The complete user journey crosses several independent systems:

1. Browser loads the Vercel frontend.
2. Frontend calls the Render backend.
3. Backend authenticates the user and reads/writes Neon PostgreSQL.
4. Backend uses Render Redis for queue/real-time infrastructure.
5. Backend calls the Render AI service when AI functionality is needed.
6. AI service accesses Neon and the configured AI provider.
7. Uploaded files are stored through the configured object-storage provider.

Each boundary should be tested independently and then as part of an end-to-end workflow.

---

## 7. Documentation maintenance

Update this file whenever any of the following changes:

- Hosting provider or service topology.
- Database provider, schema, or migration process.
- AI provider, embedding model, or vector dimensions.
- Redis/queue architecture.
- Object-storage provider.
- Authentication or Socket.IO behavior.
- CI test/build coverage.

Before describing a capability as implemented, verify it in the current `main` branch. Keep planned work, experiments, and merged implementation clearly separated.

---

## 8. Final status

This retrospective identifies engineering and operational gaps from the reviewed repository configuration. It does not certify production readiness, security compliance, uptime, performance, or successful deployment. Those require live provider checks, representative tests, and operational monitoring.
 
## Live deployment references

The project owner supplied these public deployment addresses:

- Frontend: [Vercel](https://lms-ai-platform-eight.vercel.app/)
- Backend: [Render](https://lms-ai-backend-6amo.onrender.com)
- AI service: separate Render FastAPI service; exact public URL not included here.
- Redis: Render Redis, private service connection.

The backend-to-AI-service internal token and all database/Redis/provider credentials must remain private. Deployment availability and end-to-end feature behavior should be independently checked; this documentation update is not a production test report.
