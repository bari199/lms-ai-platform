# Socket.IO Events Reference

> **Project:** LMS-AI Platform  
> **Repository:** `bari199/lms-ai-platform`  
> **Branch reviewed:** `main`  
> **Transport:** Socket.IO  
> **Purpose:** Authenticated real-time course discussion updates

This document describes the Socket.IO connection, authentication, room access and event names implemented in the current repository source. It intentionally does not document hypothetical events or features that are not present in the inspected code.

## 1. Overview

The Express backend attaches Socket.IO to the same Node.js HTTP server that serves the REST API. Redis is used through the Socket.IO Redis adapter so room broadcasts can be shared across backend instances that use the same adapter infrastructure.

The currently implemented real-time use case is course discussions:
- Authorized users can join a course discussion room.
- Authorized users can leave a course discussion room.
- Creating a discussion or reply broadcasts an event to that course room.
- Updating, deleting or pinning a discussion broadcasts the corresponding event to that course room.

The current implementation does not define a separate Socket.IO event for typing indicators, presence, read receipts, playback synchronization, or chat messages.

## 2. Connection details

The frontend obtains the access token from its token storage module and connects to the Socket.IO server URL configured by `VITE_API_URL`.

```javascript
import { connectSocket } from "./services/socket";

const socket = connectSocket();
```

The current frontend helper performs the following:
1. Reads the access token using `getAccessToken()`.
2. Throws an error if no access token is available.
3. Creates one Socket.IO client instance when needed.
4. Sets the token in `socket.auth`.
5. Connects if the socket is not already connected.
6. Returns the shared socket instance.

### 2.1 Connection configuration

Equivalent connection configuration:

```javascript
import { io } from "socket.io-client";

const socket = io(import.meta.env.VITE_API_URL, {
  autoConnect: false,
  withCredentials: true,
  auth: {
    token: accessToken
  }
});
```

`autoConnect: false` is used by the frontend helper so it can set the latest token before explicitly connecting.

### 2.2 Disconnect

Use the exported frontend helper:

```javascript
import { disconnectSocket } from "./services/socket";

disconnectSocket();
```

`disconnectSocket()` disconnects the current client and resets the module-level socket reference to `null`.

### 2.3 Get current socket

```javascript
import { getSocket } from "./services/socket";

const socket = getSocket();
```

`getSocket()` returns the current socket instance or `null` when no instance has been created.

## 3. Authentication

The backend Socket.IO middleware expects the access token in the handshake authentication object:

```javascript
auth: {
  token: accessToken
}
```

The server:
1. Reads `socket.handshake.auth.token`.
2. Verifies the JWT using `JWT_ACCESS_SECRET`.
3. Checks that the token contains a string subject (`sub`) and a string-array `roles` claim.
4. Queries PostgreSQL to verify that the user exists and is active.
5. Stores the user ID and roles in `socket.data.user`.
6. Allows the connection to continue.

### 3.1 Authentication rejection cases

The middleware rejects a connection when:
- The token or JWT secret is missing.
- The token payload is invalid.
- The token is expired or cannot be verified.
- The user is not found or is inactive.

Current connection error messages include:

| Condition | Error message |
|---|---|
| Missing token or secret | `Authentication required` |
| Invalid token payload | `Invalid access token` |
| User missing or inactive | `Account unavailable` |
| JWT verification failure | `Invalid or expired access token` |

These are Socket.IO connection errors, not ordinary Express JSON responses.

## 4. Discussion room model

### 4.1 Room naming

Each course has a room with this exact name:

```text
discussion:<courseId>
```

Example:

```text
discussion:2f1a8b3c-4d5e-6789-abcd-0123456789ab
```

The room ID is based on the course UUID.

### 4.2 Who can join?

The `discussion:join` handler validates the course ID and checks the connected user's role and course access against PostgreSQL.

- **Instructor:** must own the course (`courses.instructor_id` matches the authenticated user).
- **Student:** must be enrolled in the course, and the course must have `approved` status.

If the access check fails, the server does not join the room and acknowledges the request with `Course access denied`.

### 4.3 Room membership is not REST authorization

Joining a Socket.IO room does not replace the authorization checks on REST endpoints. Discussion REST routes independently require authentication and apply role and ownership/course-access checks.

## 5. Client-to-server events

These events are registered by the backend inside the Socket.IO connection handler.

### 5.1 `discussion:join`

**Direction:** Client → Server

**Purpose:** Join the authenticated user's authorized course discussion room.

Payload:

```javascript
socket.emit("discussion:join", courseId, (result) => {
  console.log(result);
});
```

- `courseId` must be a string containing a valid UUID.
- The server checks instructor ownership or student enrollment in an approved course.
- The acknowledgement callback is optional.

Successful acknowledgement:

```json
{
  "success": true
}
```

Possible failure acknowledgements:

```json
{
  "success": false,
  "message": "Invalid course ID"
}
```

```json
{
  "success": false,
  "message": "Course access denied"
}
```

```json
{
  "success": false,
  "message": "Unable to join discussion room"
}
```

### 5.2 `discussion:leave`

**Direction:** Client → Server

**Purpose:** Leave a course discussion room.

Payload:

```javascript
socket.emit("discussion:leave", courseId, (result) => {
  console.log(result);
});
```

- `courseId` must be a string containing a valid UUID.
- The server leaves `discussion:<courseId>`.
- The acknowledgement callback is optional.

Successful acknowledgement:

```json
{
  "success": true
}
```

Possible failure acknowledgements:

```json
{
  "success": false,
  "message": "Invalid course ID"
}
```

```json
{
  "success": false,
  "message": "Unable to leave discussion room"
}
```

## 6. Server-to-client discussion events

The discussion REST controllers emit these events after the corresponding database operation succeeds.

All events are emitted to:

```text
discussion:<courseId>
```

### 6.1 `discussion:created`

**Direction:** Server → Clients in the course room

**Trigger:** A new top-level discussion is created successfully.

The server emits the created discussion record:

```typescript
io.to(`discussion:${courseId}`).emit(
  "discussion:created",
  discussion
);
```

Client listener:

```javascript
socket.on("discussion:created", (discussion) => {
  // Add the new discussion to the course discussion view.
});
```

### 6.2 `discussion:replied`

**Direction:** Server → Clients in the course room

**Trigger:** A reply is created successfully.

The server emits the created reply record:

```typescript
io.to(`discussion:${courseId}`).emit(
  "discussion:replied",
  discussion
);
```

Client listener:

```javascript
socket.on("discussion:replied", (reply) => {
  // Add the reply to its parent discussion.
});
```

### 6.3 `discussion:updated`

**Direction:** Server → Clients in the course room

**Trigger:** A discussion or reply is updated successfully.

The server emits the updated discussion record:

```typescript
io.to(`discussion:${discussion.course_id}`).emit(
  "discussion:updated",
  discussion
);
```

Client listener:

```javascript
socket.on("discussion:updated", (discussion) => {
  // Replace the matching discussion/reply in the view.
});
```

### 6.4 `discussion:deleted`

**Direction:** Server → Clients in the course room

**Trigger:** A discussion is successfully soft-deleted.

Payload:

```json
{
  "id": "discussion-uuid"
}
```

Server emission:

```typescript
io.to(`discussion:${deleted.course_id}`).emit(
  "discussion:deleted",
  { id: discussionId }
);
```

Client listener:

```javascript
socket.on("discussion:deleted", ({ id }) => {
  // Remove or mark the matching discussion in the view.
});
```

The service uses a recursive database operation to soft-delete the selected discussion and its descendant replies.

### 6.5 `discussion:pinned`

**Direction:** Server → Clients in the course room

**Trigger:** An instructor successfully pins or unpins a top-level discussion.

The server emits the updated discussion record:

```typescript
io.to(`discussion:${discussion.course_id}`).emit(
  "discussion:pinned",
  discussion
);
```

Client listener:

```javascript
socket.on("discussion:pinned", (discussion) => {
  // Update the pinned state in the view.
});
```

The REST controller expects `isPinned` to be a boolean. The service verifies that the requester owns the course and that the target is a top-level discussion.

## 7. Event catalogue

| Event | Direction | Payload | Current behavior |
|---|---|---|---|
| `discussion:join` | Client → Server | `courseId`, optional acknowledgement | Validate access and join course room |
| `discussion:leave` | Client → Server | `courseId`, optional acknowledgement | Leave course room |
| `discussion:created` | Server → Room | Discussion record | Broadcast new top-level discussion |
| `discussion:replied` | Server → Room | Reply record | Broadcast new reply |
| `discussion:updated` | Server → Room | Updated discussion record | Broadcast edit |
| `discussion:deleted` | Server → Room | `{ id }` | Broadcast soft deletion |
| `discussion:pinned` | Server → Room | Updated discussion record | Broadcast pin state change |
| `disconnect` | Socket lifecycle | No application payload | Log client disconnection |

## 8. Example frontend integration

The following is a minimal integration example using the project's existing socket helper. It demonstrates the currently implemented discussion room and broadcast event names.

```javascript
import {
  connectSocket,
  disconnectSocket
} from "../services/socket";

export function subscribeToCourseDiscussion(courseId, handlers = {}) {
  const socket = connectSocket();

  socket.emit("discussion:join", courseId, (result) => {
    if (!result?.success) {
      console.error("Unable to join discussion room:", result?.message);
    }
  });

  const eventNames = [
    "discussion:created",
    "discussion:replied",
    "discussion:updated",
    "discussion:deleted",
    "discussion:pinned"
  ];

  for (const eventName of eventNames) {
    socket.on(eventName, (payload) => {
      handlers[eventName]?.(payload);
    });
  }

  return () => {
    for (const eventName of eventNames) {
      socket.off(eventName);
    }

    socket.emit("discussion:leave", courseId);
  };
}
```

This example is illustrative. In a React component, call the subscription from an effect and invoke the returned cleanup function when the component unmounts or the course changes. Ensure listeners are removed without accidentally removing listeners owned by another component; use stable handler references when sharing a socket instance.

To close the socket entirely, call `disconnectSocket()` when the application session ends. Leaving a room and disconnecting the entire socket are different operations.

## 9. REST and Socket.IO responsibilities

Socket.IO is used for real-time updates, while REST remains responsible for fetching and mutating discussion data.

| Operation | Interface |
|---|---|
| Load course discussions | `GET /api/v1/discussions/courses/:courseId` |
| Create a discussion or reply | `POST /api/v1/discussions` |
| Update a discussion | `PATCH /api/v1/discussions/:id` |
| Delete a discussion | `DELETE /api/v1/discussions/:id` |
| Pin/unpin a discussion | `PATCH /api/v1/discussions/:id/pin` |
| Receive changes made by users | Socket.IO room events |

The REST controller performs the write operation and emits a Socket.IO event after the service returns a successful result. Clients should not treat a Socket.IO event as proof that their own REST mutation request succeeded; inspect the REST response for that request.

## 10. Redis adapter and multi-instance behavior

The backend creates a Redis publisher connection and a duplicate subscriber connection. It waits for both connections to respond to `PING`, then configures the Socket.IO Redis adapter.

This allows room broadcasts to be propagated through Redis when multiple backend instances share the adapter infrastructure.

Redis availability is therefore required for Socket.IO initialization in the current backend startup flow.

## 11. Disconnect and shutdown behavior

- The server logs a `disconnect` lifecycle event when a socket disconnects.
- Socket.IO automatically removes disconnected sockets from their rooms.
- `shutdownSocket()` disconnects all sockets and closes the Redis publisher/subscriber clients.
- The backend invokes `shutdownSocket()` as part of graceful shutdown.

## 12. Current implementation boundaries

The following boundaries are important when building frontend behavior:

1. The inspected backend defines discussion room events only.
2. No server event for typing status is registered in `backend/src/config/socket.ts` or emitted by the inspected discussion controller.
3. No presence/online-user event is defined in the inspected files.
4. No Socket.IO event is defined for playback synchronization, quiz updates, or AI tutor streaming.
5. Discussion mutations are performed through REST endpoints; Socket.IO distributes successful changes to room members.
6. The current frontend socket service creates and manages a shared socket instance, but the inspected service does not register discussion event listeners itself. Components or a dedicated event layer must register listeners.
7. Event payloads are the discussion records returned by the service, except `discussion:deleted`, which sends only an object containing the deleted ID.

Do not add client listeners for event names that the backend does not emit.

## 13. Source files

This reference is based on the current `main` branch implementation in:

- `frontend/src/services/socket.ts`
- `backend/src/config/socket.ts`
- `backend/src/modules/discussions/discussions.routes.ts`
- `backend/src/modules/discussions/discussions.controller.ts`
- `backend/src/modules/discussions/discussions.service.ts`
- `backend/src/server.ts`

When changing event names, payload shapes, room authorization or connection authentication, update this document and the corresponding frontend listeners together.
 
## Production connection

The browser connects to the Render backend Socket.IO server using the configured production socket URL. The deployed frontend origin is [https://lms-ai-platform-eight.vercel.app/](https://lms-ai-platform-eight.vercel.app/) and the backend origin is [https://lms-ai-backend-6amo.onrender.com](https://lms-ai-backend-6amo.onrender.com). Keep the backend CORS/origin allowlist aligned with the deployed frontend. Redis is hosted through Render Redis and is used by the backend Socket.IO Redis adapter/BullMQ configuration as implemented.
