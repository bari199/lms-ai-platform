# LMS-AI Platform — System Architecture

> **Document purpose:** Architecture reference for the LMS-AI Platform  
> **Repository:** [bari199/lms-ai-platform](https://github.com/bari199/lms-ai-platform)  
> **Architecture baseline:** Repository `main` branch inspected on 2 December 2026, alongside LMS-AI PRD v1.0  
> **Audience:** Developers, reviewers, technical leads, and maintainers  
> **Status:** Implementation-oriented architecture documentation

---

## Document control

| Field | Value |
|---|---|
| Project | LMS-AI Platform |
| Document | System Architecture |
| Version | 1.0 |
| Baseline | Repository `main` + LMS-AI PRD v1.0 |
| Primary application services | React frontend, Express backend, FastAPI AI service |
| Primary data platform | PostgreSQL with pgvector |
| Cache and job infrastructure | Redis and BullMQ |
| Object storage | Backblaze B2 through the S3-compatible API |

## 1. Purpose and scope

This document describes the system architecture visible in the current repository. It explains the application boundaries, service responsibilities, communication paths, persistence model at a high level, asynchronous processing, AI/RAG workflow, security boundaries, and operational dependencies.

The PRD defines the intended product and its proposed technology choices. The repository defines what is currently implemented. Where they differ, this document identifies the difference rather than presenting a planned capability as an implemented one.

### 1.1 Architecture principles

The current architecture follows these principles:

1. **Clear service boundaries:** browser-facing UI, core LMS APIs, and AI processing are separate application components.
2. **Relational source of truth:** PostgreSQL stores the platform's structured application data.
3. **Vector retrieval within PostgreSQL:** pgvector stores and searches course-material embeddings.
4. **Asynchronous work:** Redis and BullMQ handle background work that should not block the request lifecycle.
5. **Private service-to-service communication:** internal AI endpoints require a shared internal token.
6. **External object storage:** lecture video objects are stored in Backblaze B2 and accessed through the S3-compatible API.
7. **Explicit implementation status:** architecture diagrams and descriptions distinguish current code from PRD targets.

### 1.2 In scope

- Frontend, backend, and AI-service boundaries
- HTTP and Socket.IO communication
- PostgreSQL and pgvector
- Redis and BullMQ workers
- Backblaze B2 object storage integration
- Course transcription, indexing, and retrieval flow
- Authentication and internal service security
- Runtime startup and dependency relationships

### 1.3 Out of scope

This document is not a complete API specification, database ERD, deployment runbook, or threat model. Those subjects belong in their dedicated documents.

---

## 2. System context

The platform serves students, instructors, and administrators through a browser-based application. The frontend communicates with the Express backend over HTTP and Socket.IO. The backend owns the core LMS application workflows and delegates AI-specific processing to the FastAPI service.

The AI service accesses the same PostgreSQL database to read course and lecture data, store/retrieve indexed transcript chunks, and support AI learning workflows. The backend uses Redis for queues and Socket.IO scaling coordination. Lecture video objects are stored in Backblaze B2.

### 2.1 Context diagram

```mermaid
flowchart TB
    Student[Student]
    Instructor[Instructor]
    Admin[Administrator]

    subgraph Platform["LMS-AI Platform"]
        Frontend["React + TypeScript Frontend"]
        Backend["Node.js + Express Backend"]
        AI["Python + FastAPI AI Service"]
        DB[("PostgreSQL + pgvector")]
        Redis[("Redis")]
        B2[("Backblaze B2")]
    end

    Student -->|Browser UI| Frontend
    Instructor -->|Browser UI| Frontend
    Admin -->|Browser UI| Frontend

    Frontend -->|HTTPS REST API| Backend
    Frontend <-->|Socket.IO| Backend

    Backend -->|SQL| DB
    Backend -->|Queue operations| Redis
    Backend -->|Internal HTTP + token| AI
    Backend -->|S3-compatible API| B2

    AI -->|SQL + vector queries| DB
    AI -->|AI provider API| ModelProvider[External AI Provider]
    Backend -->|Signed video URL generation| B2
```

**Diagram interpretation:** The frontend does not connect directly to PostgreSQL, Redis, or the AI provider. The backend is the public application API boundary. The AI service is a separately deployed internal service and is protected by an internal token on its internal routes.

---

## 3. Technology architecture

| Layer | Current repository implementation | Responsibility |
|---|---|---|
| Web client | React 19, TypeScript, Vite | Role-based application interface |
| UI styling | Tailwind CSS | Layout and visual styling |
| Client state | Redux Toolkit | Shared frontend state |
| HTTP client | Axios | REST requests, credentials, access-token refresh flow |
| Realtime client | Socket.IO client | Realtime connection to backend |
| Core API | Node.js, Express 5, TypeScript | LMS business logic and API routes |
| Realtime server | Socket.IO | Authenticated realtime communication |
| Background jobs | BullMQ | Queue and worker processing |
| Cache/queue broker | Redis 7 | Queue coordination and realtime adapter transport |
| Relational database | PostgreSQL | Users, courses, learning records, and platform data |
| Vector extension | pgvector | Course transcript embedding storage and similarity search |
| AI API | Python, FastAPI | AI learning and transcript-processing endpoints |
| AI integration in inspected `main` | OpenAI SDK | Chat generation, embeddings, and transcription |
| Object storage | Backblaze B2, S3-compatible API | Lecture video objects |
| Local infrastructure | Docker Compose | PostgreSQL and Redis development dependencies |
| CI | GitHub Actions | Frontend build, backend checks/build, Python validation |

Dependency versions are maintained in `frontend/package.json`, `backend/package.json`, and `ai-service/requirements.txt`.

### 3.1 PRD versus repository implementation

The PRD proposes React + TypeScript, a Node.js/Express core backend, Python/FastAPI AI service, PostgreSQL + pgvector, Redis/BullMQ, object storage, and an LLM provider. The repository follows the main service split and data-platform direction, with specific implementation choices.

| Area | PRD v1.0 direction | Inspected repository `main` |
|---|---|---|
| Frontend | React + TypeScript + Vite | React 19 + TypeScript + Vite |
| Core backend | Node.js + Express/NestJS + TypeScript | Node.js + Express 5 + TypeScript |
| AI service | Python + FastAPI | Python + FastAPI |
| Database | PostgreSQL | PostgreSQL via `pg` / `asyncpg` |
| Vector search | pgvector | pgvector used by RAG retrieval |
| Queue | Redis + BullMQ / Celery | Redis + BullMQ workers |
| Object storage | AWS S3 or local-development alternative | Backblaze B2 via S3-compatible SDK |
| LLM provider | Anthropic API suggested | OpenAI SDK integration in the inspected `main` source |
| Authentication | JWT + password hashing | JWT-based HTTP and Socket.IO authentication; password hashing dependency |
| Realtime | Not a core stack table item | Socket.IO with Redis adapter |
| CI/CD | GitHub Actions | GitHub Actions CI workflow |

**Provider note:** The inspected `main` source imports `OpenAI` from the OpenAI SDK in `ai-service/app/core/openai.py`. The PRD's Anthropic provider is a suggested technology choice, not evidence of the provider currently used by this source snapshot. If a separate Cloudflare AI implementation exists in an unmerged local branch, it is not represented by the inspected `main` files and should be documented after it is merged or otherwise made part of the agreed architecture baseline.

---

## 4. Application components

### 4.1 Frontend

**Technology:** React, TypeScript, Vite, Redux Toolkit, Axios, Socket.IO client.

The frontend provides the browser interface for the platform's user roles. It calls the backend using the configured `VITE_API_URL`.

Key responsibilities:

- Render application pages and role-specific workflows.
- Maintain shared client state through Redux Toolkit.
- Send REST requests through the Axios client.
- Include credentials on HTTP requests.
- Attach the access token to authenticated requests.
- Attempt access-token refresh after eligible `401` responses.
- Establish an authenticated Socket.IO connection using the access token.

The frontend service client is configured with `withCredentials: true`. The refresh flow uses a separate Axios client to avoid recursively triggering the same response interceptor.

**Relevant source paths**

- `frontend/src/services/api.ts`
- `frontend/src/services/socket.ts`
- `frontend/package.json`

### 4.2 Core backend

**Technology:** Node.js, Express 5, TypeScript, PostgreSQL client, Redis, BullMQ, Socket.IO.

The backend is the core application service and public API boundary.

Key responsibilities:

- Authenticate HTTP requests and enforce role-based access.
- Execute LMS business workflows.
- Read and write relational application data.
- Generate and validate access/refresh authentication flows.
- Coordinate AI operations through the AI service.
- Create and process asynchronous jobs.
- Generate access to lecture video objects in Backblaze B2.
- Serve realtime communication through Socket.IO.
- Validate frontend origins and credentialed requests.

The Express application registers API modules under `/api/v1`. The server also exposes `/health`.

**Relevant source paths**

- `backend/src/server.ts`
- `backend/src/config/db.ts`
- `backend/src/config/redis.ts`
- `backend/src/config/socket.ts`
- `backend/src/config/storage.ts`
- `backend/src/modules/`
- `backend/src/jobs/`

### 4.3 AI service

**Technology:** Python 3.11, FastAPI, asyncpg, Pydantic, AI SDK integration.

The AI service is a separately run application. It exposes internal endpoints for backend-to-AI communication and AI learning operations.

The application lifespan creates an asynchronous PostgreSQL connection pool and closes it during shutdown. The service exposes `/health` and registers routers for internal operations, summarization, quiz generation, flashcards, study plans, and transcription.

Key responsibilities:

- Index approved course lecture transcripts.
- Split transcript text into chunks.
- Generate embeddings.
- Store vectorized chunks in PostgreSQL.
- Retrieve relevant course chunks for student questions.
- Generate AI responses using retrieved course context.
- Provide lecture summarization, quiz, flashcard, study-plan, and transcription routes.

**Relevant source paths**

- `ai-service/app/main.py`
- `ai-service/app/core/database.py`
- `ai-service/app/core/security.py`
- `ai-service/app/routers/`
- `ai-service/app/rag/`

---

## 5. Runtime and communication architecture

### 5.1 HTTP request flow

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant UI as React Frontend
    participant API as Express Backend
    participant DB as PostgreSQL

    User->>UI: Perform application action
    UI->>API: HTTP request + access token
    API->>API: CORS, authentication, role checks
    API->>DB: Execute application query/transaction
    DB-->>API: Query result
    API-->>UI: JSON response
    UI-->>User: Update the interface
```

The exact middleware and controller sequence varies by route. Protected routes use authentication middleware and, where required, role middleware.

### 5.2 Backend to AI service flow

```mermaid
sequenceDiagram
    autonumber
    participant UI as React Frontend
    participant API as Express Backend
    participant AI as FastAPI AI Service
    participant DB as PostgreSQL / pgvector
    participant LLM as Configured AI Provider

    UI->>API: Authenticated AI feature request
    API->>API: Verify user and role
    API->>AI: Internal HTTP request + X-Internal-Token
    AI->>AI: Verify internal token
    AI->>DB: Read course/lecture data or retrieve vectors
    DB-->>AI: Data and relevant chunks
    AI->>LLM: Generation / embedding / transcription request
    LLM-->>AI: Provider response
    AI-->>API: AI result
    API-->>UI: Application response
```

Internal AI requests use the `AI_SERVICE_URL` and `AI_SERVICE_INTERNAL_TOKEN` configuration. The FastAPI internal router applies `verify_internal_token` as a router-level dependency.

### 5.3 Service communication matrix

| Source | Destination | Protocol | Purpose |
|---|---|---|---|
| Browser | Frontend | HTTPS in deployment / HTTP in local development | Load the web application |
| Frontend | Backend | HTTP(S) REST | Application operations |
| Frontend | Backend | Socket.IO | Realtime connection |
| Backend | PostgreSQL | PostgreSQL protocol | Application persistence |
| Backend | Redis | Redis protocol | Queues and Socket.IO adapter |
| Backend | AI service | Internal HTTP(S) | AI and transcript operations |
| AI service | PostgreSQL | PostgreSQL protocol via asyncpg | Transcript data and vector operations |
| AI service | AI provider | HTTPS | Embeddings, generation, transcription |
| Backend | Backblaze B2 | S3-compatible HTTPS API | Object storage and signed access |

---

## 6. Data architecture

### 6.1 PostgreSQL

PostgreSQL is the primary relational database. The backend uses the `pg` package and connection pool. The AI service uses `asyncpg`.

The current configuration supports either `DATABASE_URL` or individual PostgreSQL environment variables. The database is shared by the core backend and AI service, with each service using its own database connection pool.

At a high level, PostgreSQL stores:

- User and role-related records
- Courses, modules, and lectures
- Enrollment and learning progress data
- Assessments and quiz attempts
- AI chat and learning-related records
- Notifications and discussion-related data
- Lecture transcripts
- Course document chunks and vector embeddings

The exact tables, columns, constraints, and relationships must be taken from the numbered SQL migrations in `backend/src/db/migrations/`. See the dedicated database schema document for the complete schema.

### 6.2 pgvector and course knowledge

The AI service stores transcript chunks in `document_chunks`. Each chunk is associated with a course and lecture and includes an embedding vector.

The retrieval query uses pgvector's cosine-distance operator (`<=>`) to order candidate chunks by vector distance and returns a similarity value calculated as `1 - distance`.

### 6.3 Redis

Redis supports background processing and realtime adapter coordination.

The backend creates Redis clients for:

- Application Redis connectivity
- BullMQ worker and queue connections
- Socket.IO Redis adapter publisher/subscriber connections

Redis is a runtime dependency for the backend startup path because the server checks Redis connectivity and initializes workers and Socket.IO.

### 6.4 Backblaze B2 object storage

The backend's storage module creates an AWS SDK `S3Client` configured with Backblaze B2's S3-compatible endpoint and credentials.

The current storage module reads:

| Environment variable | Purpose |
|---|---|
| `B2_ENDPOINT` | Backblaze S3-compatible endpoint |
| `B2_REGION` | Backblaze region |
| `B2_BUCKET_NAME` | Bucket used by the application |
| `B2_APPLICATION_KEY_ID` | Application key identifier |
| `B2_APPLICATION_KEY` | Application key secret |

The configured client uses `forcePathStyle: true`. The backend exports the configured bucket name as `videoBucket`.

Backblaze B2 is an external object-storage dependency. It is not a PostgreSQL or Redis component and is not started as part of the local database/cache startup procedure.

---

## 7. AI and RAG architecture

### 7.1 Course transcript ingestion and indexing

The indexing workflow converts lecture transcripts into searchable course knowledge.

```mermaid
flowchart TD
    A[Instructor requests course indexing] --> B[Backend authenticates instructor]
    B --> C[Backend calls internal AI indexing endpoint]
    C --> D[AI service verifies internal token]
    D --> E[Validate course ID and instructor ownership]
    E --> F{Course approved?}
    F -->|No| X[Reject indexing request]
    F -->|Yes| G[Load non-empty lecture transcripts]
    G --> H[Split transcript text into chunks]
    H --> I[Generate embeddings]
    I --> J{Embedding count valid?}
    J -->|No| Y[Fail indexing operation]
    J -->|Yes| K[Replace course document_chunks transactionally]
    K --> L[Return indexing summary]
```

Implementation details visible in `ai-service/app/rag/indexer.py`:

1. Validate the course and instructor identifiers as UUIDs.
2. Confirm that the instructor owns the course.
3. Require the course status to be `approved`.
4. Load non-empty lecture transcripts in module/lecture order.
5. Split each transcript using the chunking module.
6. Generate embeddings for the chunks.
7. Validate that the number of embeddings matches the number of chunks.
8. Delete existing chunks for the course and insert the newly generated chunks in a database transaction.

If no transcript chunks are available, the indexer returns a `no_transcripts` status rather than inserting empty content.

### 7.2 Retrieval-Augmented Generation (RAG)

```mermaid
flowchart TD
    A[Student submits a course question] --> B[Backend checks student access]
    B --> C[Backend sends question and course ID to AI service]
    C --> D[AI service verifies internal token]
    D --> E[Generate query embedding]
    E --> F[Search document_chunks for the course]
    F --> G[Order by pgvector distance]
    G --> H[Select up to five relevant chunks]
    H --> I{Any chunks found?}
    I -->|No| J[Return course material not indexed]
    I -->|Yes| K[Build grounded prompt with excerpts and history]
    K --> L[Generate AI response]
    L --> M[Return answer and source references]
    M --> N[Backend returns result to frontend]
```

The current internal chat endpoint:

- Accepts a course UUID, question, learning mode, and a bounded chat history.
- Supports `beginner`, `intermediate`, and `advanced` modes.
- Retrieves up to five relevant chunks.
- Builds a prompt using the retrieved excerpts and recent conversation history.
- Instructs the model to answer from supplied course excerpts and cite them using numbered references.
- Returns the generated answer and source metadata, including lecture identifiers, lecture titles, excerpts, and similarity values.
- Returns `COURSE_MATERIAL_NOT_INDEXED` when retrieval returns no chunks.

The retrieval implementation is in `ai-service/app/rag/retriever.py`; the chat endpoint is in `ai-service/app/routers/internal.py`.

### 7.3 Other AI workflows

The FastAPI application registers additional routes for:

| Workflow | Responsibility visible in the service |
|---|---|
| Lecture summarization | Generate a summary from lecture-related content |
| Quiz generation | Generate quiz content |
| Flashcards | Generate learning flashcards |
| Study plan | Use submitted quiz history to produce a seven-day study plan |
| Transcription | Download a lecture video, extract audio segments, and transcribe them |

The exact request/response schemas and backend integration paths belong in the API reference document.

---

## 8. Asynchronous processing architecture

The backend uses BullMQ workers backed by Redis for selected background operations.

### 8.1 Notification processing

The notification worker consumes jobs from the `in-app-notifications` queue.

At a high level:

1. A backend workflow enqueues notification job data.
2. BullMQ delivers the job to the notification worker.
3. The worker validates recipient, actor, course identifiers, type, title, message, and optional JSON data.
4. The worker inserts the notification into PostgreSQL.
5. The worker logs completion or failure.

The inspected worker is configured with concurrency `5`.

### 8.2 Lecture transcription and indexing

The transcription worker consumes jobs from the `lecture-transcription` queue.

```mermaid
sequenceDiagram
    autonumber
    participant API as Express Backend
    participant Q as Redis / BullMQ
    participant W as Transcription Worker
    participant B2 as Backblaze B2
    participant AI as FastAPI AI Service
    participant DB as PostgreSQL

    API->>Q: Enqueue lectureId + videoKey
    Q-->>W: Deliver transcription job
    W->>B2: Generate fresh signed video URL
    B2-->>W: Signed URL
    W->>AI: Request transcription + internal token
    AI->>B2: Download video through signed URL
    AI->>AI: Extract audio and transcribe segments
    AI->>DB: Save transcript
    AI-->>W: Transcript result
    W->>DB: Resolve course and instructor
    W->>AI: Request course transcript indexing through backend service
    AI-->>W: Indexing summary
    W-->>Q: Complete or fail job
```

Implementation details in `backend/src/jobs/transcription.worker.ts`:

- Validates the lecture ID and expected video-key prefix.
- Generates a fresh signed URL for each retry.
- Calls the internal transcription endpoint with `X-Internal-Token`.
- Uses a request timeout of 600,000 milliseconds.
- Verifies the returned lecture ID and non-empty transcript.
- Resolves the associated course and instructor.
- Requests course transcript indexing.
- Uses worker concurrency `1` to reduce concurrent indexing races within this worker.

The AI transcription route downloads HTTPS video content with a 2 GB size limit, extracts mono 16 kHz audio in 10-minute segments through FFmpeg, and submits each audio segment for transcription. Existing non-empty transcripts are returned without repeating transcription.

### 8.3 Worker lifecycle

The backend startup sequence waits for the notification and transcription workers and their queues to become ready before the HTTP server begins listening. The server shutdown handler closes the workers, queues, Socket.IO resources, PostgreSQL pool, and Redis connection.

---

## 9. Realtime architecture

The backend initializes Socket.IO on the same HTTP server used by Express.

### 9.1 Authentication

The Socket.IO middleware:

1. Reads the access token from `socket.handshake.auth.token`.
2. Verifies the token using `JWT_ACCESS_SECRET`.
3. Checks that the token contains a string subject and a string-array `roles` claim.
4. Checks the corresponding user record and active-account status in PostgreSQL.
5. Stores the authenticated user ID and roles in `socket.data.user`.

Connections without a valid token or with an unavailable account are rejected.

### 9.2 Redis adapter

The Socket.IO server uses `@socket.io/redis-adapter` with Redis publisher and subscriber clients. This allows Socket.IO event transport across backend instances that share the configured Redis infrastructure.

### 9.3 Discussion rooms

The inspected Socket.IO configuration handles:

| Event | Direction | Purpose |
|---|---|---|
| `discussion:join` | Client → Server | Request entry to a course discussion room |
| `discussion:leave` | Client → Server | Leave a course discussion room |

For `discussion:join`, the server validates the course UUID and checks access against the user's role and database relationships:

- An instructor must own the course.
- A student must be enrolled in an approved course.

The server acknowledges success or failure through the optional callback. The exact event catalogue should be maintained in `socket-events.md` as the realtime implementation evolves.

---

## 10. Security architecture

Security controls visible in the inspected source include:

| Boundary | Control |
|---|---|
| HTTP API | Authentication middleware on protected routes |
| Role-sensitive operations | Role middleware such as `requireRole` |
| Browser API access | CORS allowlist based on `FRONTEND_URL` |
| Cookie-based flows | Credentialed CORS and cookie parsing |
| Access-token renewal | Frontend refresh interceptor and separate refresh client |
| Socket.IO | JWT verification during connection handshake |
| Socket account status | Active-user check against PostgreSQL |
| Discussion room access | Course ownership/enrollment checks before joining |
| Backend-to-AI calls | `X-Internal-Token` verification |
| Internal token comparison | Constant-time comparison via `secrets.compare_digest` |
| Storage | Backblaze B2 application credentials supplied through environment variables |
| Stripe webhook | Raw request body route registered before JSON parsing |

### 10.1 Secret management

The repository uses environment variables for database credentials, JWT secrets, AI credentials, internal service authentication, payment integration, and Backblaze B2 credentials.

Operational requirements:

- Keep real `.env` files out of source control.
- Use `.env.example` only as a variable-name/configuration reference.
- Use separate, least-privilege credentials for deployed environments.
- Rotate credentials if they are exposed.
- Do not expose AI provider or Backblaze credentials to browser code.
- Keep `AI_SERVICE_INTERNAL_TOKEN` private to the backend and AI service.

This document intentionally does not include real credentials or production secret values.

---

## 11. Deployment topology

The system is composed of three application processes and external infrastructure dependencies.

```mermaid
flowchart TB
    Browser[User Browser]

    subgraph App["Application Runtime"]
        FE["Frontend static web app"]
        BE["Backend service"]
        AI["AI service"]
        WN["Notification worker"]
        WT["Transcription worker"]
    end

    subgraph Data["Data and infrastructure"]
        PG[("PostgreSQL + pgvector")]
        RD[("Redis")]
        B2[("Backblaze B2")]
    end

    Provider["Configured AI provider"]

    Browser --> FE
    Browser <-->|REST / Socket.IO| BE
    BE --> PG
    BE --> RD
    BE --> AI
    BE --> B2
    WN --> RD
    WN --> PG
    WT --> RD
    WT --> AI
    WT --> B2
    AI --> PG
    AI --> Provider
```

### 11.1 Local development

The local Compose configuration is used for PostgreSQL and Redis. The frontend, backend, and AI service are run as separate development processes according to the setup guide.

Backblaze B2 remains an external service and must be configured with valid credentials and bucket settings.

### 11.2 Production considerations

A production deployment should provide:

- A publicly reachable frontend origin.
- A backend URL configured in the frontend build.
- An AI service URL reachable by the backend.
- A PostgreSQL instance with the required schema and pgvector extension.
- A Redis instance reachable by the backend and workers.
- Backblaze B2 credentials and bucket permissions.
- Correct CORS origins and secure transport.
- Separate environment configuration for each service.
- Health checks, logs, backup policies, and operational monitoring.

The exact hosting topology and environment-specific deployment steps should be documented in `deployment.guides.md`.

---

## 12. Startup and dependency order

The backend startup path requires database and Redis connectivity. It also waits for the notification/transcription workers and queues and initializes Socket.IO before listening for HTTP requests.

Recommended local startup order:

1. Start PostgreSQL and Redis.
2. Apply or verify database migrations.
3. Configure Backblaze B2 environment values.
4. Start the AI service with its database and provider configuration.
5. Start the backend with database, Redis, storage, frontend-origin, and AI-service configuration.
6. Start the frontend with the backend API URL.

### 12.1 Runtime dependency table

| Component | Required dependencies |
|---|---|
| Frontend | Backend URL for API and Socket.IO |
| Backend | PostgreSQL, Redis, Backblaze B2 configuration, AI service configuration for AI workflows |
| AI service | PostgreSQL, internal token configuration, configured AI provider |
| Notification worker | Redis and PostgreSQL |
| Transcription worker | Redis, PostgreSQL, AI service, and Backblaze B2 access |

---

## 13. Health checks and observability

The inspected application exposes:

| Service | Endpoint / signal | Purpose |
|---|---|---|
| Backend | `GET /health` | Confirms the Express backend process responds |
| AI service | `GET /health` | Confirms the FastAPI application responds |
| AI internal router | `GET /internal/health` | Confirms internal route and token verification path |
| PostgreSQL | Connection check during backend startup | Confirms database connectivity |
| Redis | `PING` during backend startup | Confirms Redis connectivity |
| BullMQ workers | Worker ready/completed/failed/error events | Operational worker status |

A successful health endpoint response does not prove every external dependency or workflow is healthy. Monitor database, Redis, AI provider, and object-storage connectivity separately.

---

## 14. Architecture constraints and known boundaries

The following points are important when extending or operating the current architecture:

1. **Shared database, separate pools:** backend and AI service connect independently to PostgreSQL.
2. **AI service is not the public LMS API:** backend controllers enforce application authentication and role checks before internal AI operations.
3. **Internal token is service authentication:** it does not replace user authorization in the backend.
4. **RAG depends on indexed content:** an AI course answer requires non-empty transcript chunks for the requested course.
5. **Course indexing is approval- and ownership-aware:** the indexer checks course ownership and approved status.
6. **Background work depends on Redis:** queue-based transcription and notification processing cannot run normally without Redis.
7. **Storage provider is Backblaze B2:** the inspected backend storage module reads `B2_*` variables and configures the S3 SDK for Backblaze.
8. **Provider implementation must match the deployed code:** the inspected `main` source uses the OpenAI SDK; do not assume a different provider unless the corresponding implementation is merged and deployed.
9. **Socket.IO room access is validated:** joining a discussion room requires a valid course identifier and an authorized instructor/student relationship.
10. **Health checks are process-level indicators:** a healthy HTTP response is not a full end-to-end readiness guarantee.

---

## 15. Source map

| Architecture area | Source of truth |
|---|---|
| Backend composition and startup | `backend/src/server.ts` |
| Database connection | `backend/src/config/db.ts` |
| Redis connection | `backend/src/config/redis.ts` |
| Socket.IO authentication and rooms | `backend/src/config/socket.ts` |
| Backblaze B2 client | `backend/src/config/storage.ts` |
| AI service lifecycle | `ai-service/app/main.py` |
| AI database pool | `ai-service/app/core/database.py` |
| Internal AI authentication | `ai-service/app/core/security.py` |
| AI provider integration in inspected `main` | `ai-service/app/core/openai.py` |
| Transcript indexing | `ai-service/app/rag/indexer.py` |
| Vector retrieval | `ai-service/app/rag/retriever.py` |
| Internal chat endpoint | `ai-service/app/routers/internal.py` |
| Transcription endpoint | `ai-service/app/routers/transcribe.py` |
| Notification worker | `backend/src/jobs/notification.worker.ts` |
| Transcription worker | `backend/src/jobs/transcription.worker.ts` |
| Frontend HTTP client | `frontend/src/services/api.ts` |
| Frontend Socket.IO client | `frontend/src/services/socket.ts` |
| Dependency definitions | `frontend/package.json`, `backend/package.json`, `ai-service/requirements.txt` |
| Local PostgreSQL and Redis | `infra/docker-compose.yml` |
| Database migrations | `backend/src/db/migrations/` |
| PRD baseline | LMS-AI PRD v1.0 |

---

## 16. Related documentation

- [README](../README.md) — project overview and quick orientation
- [Setup Guide](../setup-guide.md) — local development setup and first-run verification
- [Database Schema](./database.schema.md) — tables, relationships, indexes, and migration details
- [API Reference](./api-reference.md) — HTTP endpoints, request/response contracts, and authentication
- [Socket Events](./socket-events.md) — realtime event catalogue and payloads
- [Deployment Guide](./deployment.guides.md) — environment-specific deployment procedures
- [Testing and Performance](./testing-and-performance.md) — validation strategy and measured results
- [Known Limitations and Retrospective](./known-limitations-and-retrospective.md) — implementation gaps and follow-up work

---

## 17. Document maintenance

Update this document when a change affects:

- Service boundaries or deployment topology
- Backend-to-AI communication
- Database ownership or vector retrieval flow
- Queue names, workers, or job lifecycle
- Realtime authentication, adapters, or room authorization
- Object-storage provider or credential model
- AI provider integration
- Runtime startup dependencies or health checks

Every architecture update should be checked against the code that is actually merged into the repository baseline. Proposed PRD capabilities should remain clearly labelled as planned until implemented.
 
## Live deployment endpoints

| Layer | Provider | Public endpoint / role |
|---|---|---|
| Web frontend | Vercel | [lms-ai-platform-eight.vercel.app](https://lms-ai-platform-eight.vercel.app/) |
| Core API | Render | [lms-ai-backend-6amo.onrender.com](https://lms-ai-backend-6amo.onrender.com) |
| AI API | Render | Separate FastAPI service; internal backend-to-AI communication |
| Queue/cache | Render Redis | BullMQ and Redis adapter connection |
| Relational/vector DB | Neon | PostgreSQL + pgvector |
| Object storage | Backblaze B2 | S3-compatible backend storage configuration |

The backend invokes the AI service over a private/service URL and authenticates the request with a shared internal token configured separately in each Render service. Secret values are omitted from documentation.
