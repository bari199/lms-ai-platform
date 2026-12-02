# API Reference

> **Project:** LMS-AI Platform  
> **Repository:** `bari199/lms-ai-platform`  
> **Branch reviewed:** `main`  
> **Document status:** Source-derived API inventory

This document describes the HTTP and Socket.IO interfaces registered in the repository's current `main` branch. It is an implementation reference, not a promise that every PRD feature is implemented.

## 1. API overview

The platform exposes two HTTP services:

| Service | Default local address | Purpose |
|---|---|---|
| Node.js / Express backend | `http://localhost:5000` | Authentication, courses, learning activity, administration, payments and real-time discussion access |
| Python / FastAPI AI service | `http://localhost:8001` | Internal AI operations called by the backend |

The backend mounts public application routes under `/api/v1`. The health endpoint is `/health`.

The AI service registers its routers under `/internal`; it also exposes `/health`. These AI routes use the internal-token dependency in the router definitions and are intended for server-to-server calls.

### Base URL configuration

- Frontend HTTP requests use the Axios client configured with `VITE_API_URL`.
- The frontend Axios client sets `withCredentials: true`.
- The backend's allowed browser origins are configured using `FRONTEND_URL`.
- The backend's default port is `5000`; the AI service's local port is configured separately by the AI service environment.

Use the deployed service URLs from the active environment rather than hard-coding local addresses.

## 2. Authentication conventions

### 2.1 Bearer access token

Protected Express routes use `authenticateToken`. It reads the access token from:

```http
Authorization: Bearer <access-token>
```

The middleware verifies the JWT, checks that the user still exists and is active, and attaches the authenticated user ID and roles to the request.

Typical authentication failures emitted by this middleware:

| HTTP status | Message |
|---|---|
| `401` | `Access token required` |
| `401` | `Invalid access token` |
| `401` | `Invalid or expired access token` |
| `403` | `Account is suspended or unavailable` |

Some routes additionally use role middleware. The role requirements are listed with each endpoint below.

### 2.2 Refresh and logout

The frontend API client is configured to send credentials. The authentication controller manages refresh and logout behavior; inspect the current controller implementation for the exact cookie name, lifetime and response payload before implementing a separate client.

### 2.3 Internal AI token

AI service router definitions apply `verify_internal_token` at router level. Internal requests must include the configured internal token header:

```http
X-Internal-Token: <internal-token>
```

Do not expose this token in browser code or public API responses.

## 3. Backend health

| Method | Endpoint | Authentication | Description |
|---|---|---|---|
| `GET` | `/health` | Public | Confirms the Express backend process is responding |

The current handler returns a success flag and a short backend-running message. This is a process health endpoint; it should not be treated as a complete dependency-readiness report.

## 4. Authentication endpoints

Base path: `/api/v1/auth`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/register` | Public | Register a user |
| `POST` | `/login` | Public | Authenticate a user |
| `GET` | `/me` | Bearer token | Return the authenticated user's profile |
| `POST` | `/refresh` | Refresh credential | Refresh the access session |
| `POST` | `/logout` | Refresh/session credential | End the refresh session |

**Implementation note:** Registration, login, refresh and logout are controller-managed. The exact JSON fields and refresh-cookie attributes should be taken from `backend/src/modules/auth/auth.controller.ts` and `auth.service.ts`; do not assume a request schema from this endpoint list alone.

## 5. Courses

Base path: `/api/v1/courses`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/` | Public | List courses |
| `GET` | `/:id` | Authenticated | Get course details |
| `POST` | `/` | Instructor | Create a course; accepts a thumbnail upload |
| `PUT` | `/:id` | Instructor | Update a course |
| `GET` | `/:id/manage` | Instructor | Get instructor management details for a course |
| `GET` | `/instructor/me` | Instructor | List the current instructor's courses |
| `GET` | `/:id/analytics` | Instructor | Get course analytics |
| `GET` | `/recommendations` | Student | Get course recommendations |
| `GET` | `/enrollments/me` | Student | Get the current student's enrollments |
| `POST` | `/:id/enroll` | Student | Enroll in a course |
| `POST` | `/:id/approve` | Admin | Review/approve a course |
| `POST` | `/:id/modules` | Instructor | Create a module in a course |
| `PUT` | `/modules/:id` | Instructor | Update a module |
| `DELETE` | `/modules/:id` | Instructor | Delete a module |
| `POST` | `/modules/:id/lectures` | Instructor | Create a lecture in a module |
| `POST` | `/modules/:id/video` | Instructor | Upload a lecture video (`video` multipart field) |
| `POST` | `/lectures/:id/resources` | Instructor | Upload a lecture resource (`file` multipart field) |
| `GET` | `/lectures/:id/resources/download` | Student | Download a lecture resource |

Course listing is public. Course detail and all listed management or learning actions are protected as indicated by the route middleware. Resource download is restricted to the student role in the route definition.

## 6. Enrollments

Base path: `/api/v1/enrollments`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/me` | Student | List the current student's enrollments |

The same current-user enrollment handler is also mounted at `GET /api/v1/courses/enrollments/me`.

## 7. Lecture learning activity

Base path: `/api/v1/lectures`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/:id/progress` | Student | Get progress for a lecture |
| `POST` | `/:id/progress` | Student | Update lecture progress |
| `GET` | `/:id/notes` | Student | List notes for a lecture |
| `POST` | `/:id/notes` | Student | Create a lecture note |
| `GET` | `/:id/bookmarks` | Student | List bookmarks for a lecture |
| `POST` | `/:id/bookmarks` | Student | Create a lecture bookmark |

These routes are mounted from separate progress, notes and bookmarks routers under the same `/api/v1/lectures` prefix.

## 8. Assignments

Base path: `/api/v1/assignments`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/` | Student | List assignments for enrolled courses |
| `POST` | `/courses/:id` | Instructor | Create an assignment for a course |
| `GET` | `/courses/:id` | Instructor | List assignments for an instructor's course |
| `POST` | `/:id/submit` | Student | Submit an assignment; accepts a `file` multipart upload |
| `GET` | `/:id/submissions` | Instructor | List submissions for an assignment |
| `PATCH` | `/submissions/:id/grade` | Instructor | Grade an assignment submission |
| `GET` | `/results/me` | Student | Get the current student's assignment results |
| `DELETE` | `/:id` | Instructor | Delete an assignment |

The route middleware enforces the role shown above. Ownership and enrollment checks are handled by the corresponding controller/service logic.

## 9. Quizzes

Base path: `/api/v1/quizzes`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/instructor` | Instructor | List quizzes for the instructor |
| `POST` | `/` | Instructor | Create a quiz |
| `PATCH` | `/:id/approval` | Instructor | Update quiz approval status |
| `DELETE` | `/:id` | Instructor | Delete a quiz |
| `GET` | `/courses/:courseId` | Student | List quizzes for a course |
| `GET` | `/:id` | Student | Get a quiz for a student |
| `POST` | `/:id/attempt` | Student | Start a quiz attempt |
| `POST` | `/attempts/:id/submit` | Student | Submit a quiz attempt |
| `GET` | `/attempts/:id/results` | Student | Get a quiz attempt result |

The quiz routes are role-protected. The route file places static paths such as `/instructor` before the dynamic `/:id` route.

## 10. AI learning features

Base path: `/api/v1/ai`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/courses/:id/index` | Instructor | Request indexing of course transcripts |
| `POST` | `/chat/sessions` | Student | Create an AI chat session |
| `POST` | `/chat/sessions/:id/messages` | Student | Send a message in an AI chat session |
| `PUT` | `/chat/sessions/:id/mode` | Student | Update the AI chat learning mode |
| `POST` | `/lectures/:id/summarize` | Student | Request a lecture summary |
| `POST` | `/lectures/:id/generate-quiz` | Instructor | Generate a quiz from a lecture |
| `GET` | `/mastery` | Student | Get student mastery information |
| `POST` | `/modules/:moduleId/practice-quiz` | Student | Generate an adaptive practice quiz |
| `POST` | `/modules/:moduleId/flashcards` | Student | Generate module flashcards |
| `POST` | `/study-plan` | Student | Generate a study plan |

The Express backend acts as the authenticated application-facing API. It calls the AI service for AI processing. Do not call the internal AI service directly from the browser.

### 10.1 AI service internal endpoints

The AI service router code currently registers these internal endpoints:

| Method | Endpoint | Authentication | Description |
|---|---|---|---|
| `GET` | `/health` | Public | AI service health |
| `GET` | `/internal/health` | Internal token | Internal service health/authentication check |
| `POST` | `/internal/chat/answer` | Internal token | Retrieve course excerpts and generate a grounded tutor answer |
| `POST` | `/internal/courses/{course_id}/index` | Internal token | Index course lecture transcripts |
| `POST` | `/internal/lectures/{lecture_id}/summarize` | Internal token | Summarize a lecture transcript |
| `POST` | `/internal/lectures/{lecture_id}/generate-quiz` | Internal token | Generate a lecture quiz |
| `POST` | `/internal/modules/{module_id}/generate-practice-quiz` | Internal token | Generate a module practice quiz |
| `POST` | `/internal/modules/{module_id}/flashcards` | Internal token | Generate module flashcards |
| `POST` | `/internal/study-plan` | Internal token | Generate a personalized study plan |
| `POST` | `/internal/lectures/{lecture_id}/transcribe` | Internal token | Transcribe lecture video audio |

All AI router modules shown in `ai-service/app/main.py` use the `/internal` prefix and `verify_internal_token` dependency, except the top-level `/health` handler.

### 10.2 AI chat request shape

The internal chat request schema is defined by `ChatAnswerRequest`:

```json
{
  "course_id": "UUID",
  "question": "A question about the course material",
  "mode": "beginner",
  "history": [
    {
      "sender": "user",
      "content": "Previous user message"
    },
    {
      "sender": "ai",
      "content": "Previous assistant response"
    }
  ]
}
```

Validation in the current service:
- `course_id` must be a UUID.
- `question` must contain 1–4000 characters.
- `mode` must be `beginner`, `intermediate` or `advanced`.
- `history` defaults to an empty array and accepts at most 10 items.
- Each history item has sender `user` or `ai`; content length is 1–4000 characters.
- Retrieval is limited to five course chunks.
- If no relevant indexed chunks are found, the service returns HTTP `404` with `COURSE_MATERIAL_NOT_INDEXED`.

Successful internal chat responses contain an `answer` and a `sources` array. Each source includes a citation marker, lecture ID/title, excerpt and similarity value.

### 10.3 Transcript indexing request

`POST /internal/courses/{course_id}/index` accepts `instructor_id` as a query parameter in the current FastAPI handler. Both identifiers are UUIDs. The indexer verifies instructor/course access and transcript eligibility in its service logic.

### 10.4 Lecture transcription request

`POST /internal/lectures/{lecture_id}/transcribe` accepts:

```json
{
  "video_url": "https://example.com/lecture-video"
}
```

The service requires an HTTPS video URL. The current implementation enforces a 2 GB maximum video size, extracts audio into 10-minute segments using FFmpeg, transcribes the segments, and saves the transcript if one is not already present.

## 11. Gamification

Base path: `/api/v1/gamification`

The router is mounted by the Express server. For the exact methods, paths and role requirements, refer to `backend/src/modules/gamification/gamification.routes.ts`. This inventory does not infer endpoint names from database tables or UI labels.

## 12. Discussions

Base path: `/api/v1/discussions`

All discussion routes require an access token.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/courses/:courseId` | Student or instructor | List discussions for a course |
| `POST` | `/` | Student or instructor | Create a discussion post or reply |
| `PATCH` | `/:id` | Student or instructor | Update an authored discussion/reply |
| `DELETE` | `/:id` | Student or instructor | Delete a discussion/reply subject to ownership/course rules |
| `PATCH` | `/:id/pin` | Instructor | Pin or unpin a discussion |

The route file documents author and course-instructor permissions in comments; actual ownership checks are enforced in the controller/service.

## 13. Notifications

Base path: `/api/v1/notifications`

All notification routes require authentication.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/` | Authenticated user | List the current user's notifications |
| `GET` | `/unread-count` | Authenticated user | Get unread notification count |
| `PATCH` | `/read-all` | Authenticated user | Mark all notifications as read |
| `PATCH` | `/:id/read` | Authenticated user | Mark one notification as read |

## 14. Announcements

Base path: `/api/v1/courses/:courseId/announcements`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/` | Instructor | Create a course announcement |
| `GET` | `/` | Student | List course announcements |

The router uses `mergeParams: true` to receive the parent `courseId` route parameter.

## 15. Payments and Stripe webhook

Base path: `/api/v1/payments`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/checkout-session` | Student | Create a Stripe checkout session |
| `GET` | `/checkout-session/:sessionId/status` | Student | Retrieve checkout session status |
| `POST` | `/webhook` | Stripe signature | Receive Stripe webhook events |

The webhook is registered directly in `server.ts` before `express.json()` and uses `express.raw({ type: "application/json" })`. This ordering is required for Stripe signature verification. The webhook is not an ordinary Bearer-token endpoint; it must be validated using the Stripe webhook signature configuration.

## 16. Admin endpoints

Base path: `/api/v1/admin`

The admin router applies both `authenticateToken` and `requireRole("admin")` to all routes.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/users` | Admin | List users |
| `PUT` | `/users/:id/role` | Admin | Update a user's role |
| `PUT` | `/users/:id/suspend` | Admin | Suspend or update suspension state for a user |
| `GET` | `/courses/pending` | Admin | List courses pending review |
| `GET` | `/analytics/overview` | Admin | Get admin analytics overview |
| `GET` | `/moderation/flagged-posts` | Admin | List flagged discussion posts |

## 17. Socket.IO real-time interface

Socket.IO is initialized on the same HTTP server as Express and uses a Redis adapter.

### 17.1 Connection authentication

The client supplies the access token in the Socket.IO authentication payload:

```javascript
const socket = io(API_URL, {
  auth: {
    token: accessToken
  },
  withCredentials: true
});
```

The server verifies the JWT, checks the user's active status in PostgreSQL and stores the authenticated user ID and roles in socket data. Missing, invalid or expired tokens are rejected.

### 17.2 Discussion room events

| Event | Direction | Payload | Purpose |
|---|---|---|---|
| `discussion:join` | Client → server | `courseId` UUID, optional acknowledgement callback | Join an authorized course discussion room |
| `discussion:leave` | Client → server | `courseId` UUID, optional acknowledgement callback | Leave a course discussion room |
| `disconnect` | Server lifecycle | — | Socket disconnection |

Room name format:

```text
discussion:<courseId>
```

Joining is checked against course access:
- An instructor must own the course.
- A student must be enrolled in an approved course.

The join/leave acknowledgement returns a success flag and may include an error message. The currently inspected Socket.IO implementation does not define a server-side discussion broadcast event in this file; do not assume an event name for new discussion messages without checking the current controller/service integration.

## 18. Common request conventions

- Send JSON with `Content-Type: application/json` for JSON request bodies.
- Send a Bearer access token for routes protected by `authenticateToken`.
- Use multipart form data for upload endpoints; the route table identifies the expected upload field names where they are explicit.
- Keep refresh/session credentials in the cookie mechanism managed by the auth controller.
- Use the Stripe webhook's raw request body and signature validation; do not send it through ordinary JSON parsing.
- Use UUID values for route parameters representing database IDs where the corresponding controller/service expects UUIDs.

## 19. Error handling and troubleshooting

### 19.1 Authentication errors

If a protected API responds with `Access token required`, verify that the request includes:

```http
Authorization: Bearer <access-token>
```

If refresh fails, inspect the refresh cookie/session handling in the auth controller and the browser's credential settings. Do not assume that enabling `withCredentials` alone proves a valid refresh cookie was stored.

### 19.2 AI tutor: course material not indexed

The internal chat endpoint returns `404 COURSE_MATERIAL_NOT_INDEXED` when retrieval finds no relevant chunks. Check:
1. The course has eligible lecture transcripts.
2. The instructor indexing action completed successfully.
3. The AI service can access the same PostgreSQL database and vector extension.
4. The backend can reach the AI service and sends the internal token.
5. The indexed chunks belong to the requested course.

A successful HTTP response from `/health` does not prove that a course has been indexed.

### 19.3 AI service provider failures

The internal chat handler maps unexpected provider failures to `502 AI_CHAT_PROVIDER_FAILED`. Check the AI service logs and provider configuration without exposing API keys.

### 19.4 CORS and cookies

- Ensure the frontend origin is included in `FRONTEND_URL`.
- The backend CORS configuration enables credentials.
- The frontend Axios client uses `withCredentials: true`.
- For production, verify cookie `Secure`, `SameSite`, domain and HTTPS behavior against the actual auth controller settings and deployment topology.

### 19.5 Stripe webhook failures

Ensure Stripe sends the event to `/api/v1/payments/webhook`, the webhook secret matches the configured endpoint, and the request body reaches the handler as raw bytes.

## 20. Source files used for this reference

The route inventory is derived primarily from:

- `backend/src/server.ts`
- `backend/src/modules/auth/auth.routes.ts`
- `backend/src/modules/admin/admin.routes.ts`
- `backend/src/modules/courses/courses.routes.ts`
- `backend/src/modules/courses/enrollment.routes.ts`
- `backend/src/modules/courses/progress.routes.ts`
- `backend/src/modules/courses/notes.routes.ts`
- `backend/src/modules/courses/bookmarks.routes.ts`
- `backend/src/modules/courses/assignments.routes.ts`
- `backend/src/modules/courses/quizzes.routes.ts`
- `backend/src/modules/ai/ai.routes.ts`
- `backend/src/modules/discussions/discussions.routes.ts`
- `backend/src/modules/notifications/notifications.routes.ts`
- `backend/src/modules/announcements/announcements.routes.ts`
- `backend/src/modules/payments/payments.routes.ts`
- `backend/src/config/socket.ts`
- `backend/src/middleware/auth.middleware.ts`
- `ai-service/app/main.py`
- `ai-service/app/routers/*.py`

For request and response details beyond the schemas explicitly documented here, use the matching controller, service and Pydantic model as the source of truth. Update this document whenever a route is added, removed or changed.
 
## Production service URLs

- Frontend origin: [https://lms-ai-platform-eight.vercel.app/](https://lms-ai-platform-eight.vercel.app/)
- Backend API base: [https://lms-ai-backend-6amo.onrender.com](https://lms-ai-backend-6amo.onrender.com)
- Backend API route prefix: `/api/v1`
- Backend health: `/health`
- AI service: separately hosted on Render; internal routes are not intended as public browser APIs.

The frontend production API base URL and backend CORS allowlist must match the deployed domains. Internal AI service credentials remain server-side only.
