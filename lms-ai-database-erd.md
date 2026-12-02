# LMS-AI Platform — Database ER Diagram

> Source: `backend/src/db/migrations/001–020` in the repository.
> Format: Mermaid `erDiagram` — paste this file into [Eraser.io](https://eraser.io/) or any Mermaid-compatible Markdown editor.
> Relationship labels show the declared foreign-key direction/cardinality. A few relationships used by the application but not enforced by a database FK are listed separately below.

```mermaid
erDiagram
    USERS {
        uuid id PK
        varchar full_name
        varchar email UK
        varchar password_hash
        text avatar_url
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }

    ROLES {
        int id PK
        varchar name UK
    }

    USER_ROLES {
        uuid user_id PK, FK
        int role_id PK, FK
    }

    REFRESH_TOKENS {
        uuid id PK
        uuid user_id FK
        varchar token_hash UK
        timestamptz expires_at
        timestamptz revoked_at
        timestamptz created_at
    }

    COURSES {
        uuid id PK
        uuid instructor_id FK
        varchar title
        text description
        varchar category
        varchar difficulty
        text thumbnail_url
        numeric price
        varchar status
        timestamptz created_at
    }

    MODULES {
        uuid id PK
        uuid course_id FK
        varchar title
        int order_index
    }

    LECTURES {
        uuid id PK
        uuid module_id FK
        varchar title
        text video_url
        text transcript
        int duration_seconds
        int order_index
        text_array resource_urls
    }

    ENROLLMENTS {
        uuid id PK
        uuid student_id FK
        uuid course_id FK
        timestamptz enrolled_at
        numeric progress_percentage
        timestamptz completed_at
    }

    LECTURE_PROGRESS {
        uuid id PK
        uuid student_id FK
        uuid lecture_id FK
        int watched_seconds
        boolean is_completed
        timestamptz updated_at
    }

    LECTURE_NOTES {
        uuid id PK
        uuid student_id FK
        uuid lecture_id FK
        int timestamp_seconds
        text content
        timestamptz created_at
        timestamptz updated_at
    }

    BOOKMARKS {
        uuid id PK
        uuid user_id FK
        uuid lecture_id FK
        int timestamp_seconds
        timestamptz created_at
    }

    ASSIGNMENTS {
        uuid id PK
        uuid course_id FK
        varchar title
        text instructions
        jsonb rubric
        timestamptz due_date
    }

    ASSIGNMENT_SUBMISSIONS {
        uuid id PK
        uuid assignment_id FK
        uuid user_id FK
        text file_url
        timestamptz submitted_at
        numeric grade
        text feedback
    }

    QUIZZES {
        uuid id PK
        uuid module_id FK
        uuid generated_from_lecture_id FK
        uuid created_for_student_id FK
        varchar title
        boolean is_ai_generated
        varchar approval_status
        boolean is_adaptive_practice
        varchar difficulty_level
    }

    QUIZ_QUESTIONS {
        uuid id PK
        uuid quiz_id FK
        text question_text
        varchar question_type
        int order_index
    }

    QUIZ_OPTIONS {
        uuid id PK
        uuid question_id FK
        text option_text
        boolean is_correct
    }

    QUIZ_ATTEMPTS {
        uuid id PK
        uuid quiz_id FK
        uuid user_id FK
        numeric score
        timestamptz started_at
        timestamptz submitted_at
    }

    QUIZ_ANSWERS {
        uuid id PK
        uuid attempt_id FK
        uuid question_id FK
        uuid_array selected_option_ids
        text text_answer
        boolean is_correct
    }

    STREAKS {
        uuid user_id PK, FK
        int current_streak
        int longest_streak
        date last_active_date
    }

    BADGES {
        int id PK
        varchar name UK
        text description
        text icon_url
    }

    USER_BADGES {
        uuid user_id PK, FK
        int badge_id PK, FK
        timestamptz earned_at
    }

    CERTIFICATES {
        uuid id PK
        uuid user_id FK
        uuid course_id FK
        text certificate_url
        timestamptz issued_at
    }

    MODULE_MASTERY_SCORES {
        uuid student_id PK, FK
        uuid module_id PK, FK
        numeric mastery_score
        int scored_attempts
        timestamptz updated_at
    }

    AI_CHAT_SESSIONS {
        uuid id PK
        uuid user_id FK
        uuid course_id FK
        varchar mode
        timestamptz created_at
    }

    AI_CHAT_MESSAGES {
        uuid id PK
        uuid session_id FK
        varchar sender
        text content
        uuid_array source_lecture_ids
        timestamptz created_at
    }

    DOCUMENT_CHUNKS {
        uuid id PK
        uuid course_id FK
        uuid lecture_id FK
        text chunk_text
        vector_768 embedding
        timestamptz created_at
    }

    PAYMENTS {
        uuid id PK
        uuid user_id FK
        uuid course_id FK
        numeric amount
        varchar status
        varchar stripe_checkout_session_id UK
        varchar stripe_payment_intent_id
        timestamptz created_at
    }

    DISCUSSIONS {
        uuid id PK
        uuid course_id FK
        uuid author_id FK
        uuid parent_id FK
        varchar title
        text content
        boolean is_pinned
        boolean is_deleted
        timestamptz created_at
        timestamptz updated_at
    }

    NOTIFICATIONS {
        uuid id PK
        uuid user_id FK
        uuid actor_id FK
        uuid course_id FK
        varchar type
        varchar title
        text message
        jsonb data
        boolean is_read
        timestamptz read_at
        timestamptz created_at
    }

    ANNOUNCEMENTS {
        uuid id PK
        uuid course_id FK
        uuid instructor_id FK
        varchar title
        text message
        timestamptz created_at
        timestamptz updated_at
    }

    USERS ||--o{ USER_ROLES : has
    ROLES ||--o{ USER_ROLES : assigned_to
    USERS ||--o{ REFRESH_TOKENS : owns

    USERS ||--o{ COURSES : instructs
    COURSES ||--o{ MODULES : contains
    MODULES ||--o{ LECTURES : contains

    USERS ||--o{ ENROLLMENTS : student
    COURSES ||--o{ ENROLLMENTS : has
    USERS ||--o{ LECTURE_PROGRESS : tracks
    LECTURES ||--o{ LECTURE_PROGRESS : progress
    USERS ||--o{ LECTURE_NOTES : writes
    LECTURES ||--o{ LECTURE_NOTES : has
    USERS ||--o{ BOOKMARKS : saves
    LECTURES ||--o{ BOOKMARKS : bookmarked

    COURSES ||--o{ ASSIGNMENTS : includes
    ASSIGNMENTS ||--o{ ASSIGNMENT_SUBMISSIONS : receives
    USERS ||--o{ ASSIGNMENT_SUBMISSIONS : submits

    MODULES ||--o{ QUIZZES : contains
    LECTURES o|--o{ QUIZZES : source_for
    USERS o|--o{ QUIZZES : adaptive_quiz_for
    QUIZZES ||--o{ QUIZ_QUESTIONS : has
    QUIZ_QUESTIONS ||--o{ QUIZ_OPTIONS : offers
    QUIZZES ||--o{ QUIZ_ATTEMPTS : attempted
    USERS ||--o{ QUIZ_ATTEMPTS : takes
    QUIZ_ATTEMPTS ||--o{ QUIZ_ANSWERS : records
    QUIZ_QUESTIONS ||--o{ QUIZ_ANSWERS : answered

    USERS ||--o| STREAKS : has
    USERS ||--o{ USER_BADGES : earns
    BADGES ||--o{ USER_BADGES : awarded_as
    USERS ||--o{ CERTIFICATES : receives
    COURSES ||--o{ CERTIFICATES : certifies

    USERS ||--o{ MODULE_MASTERY_SCORES : mastery
    MODULES ||--o{ MODULE_MASTERY_SCORES : scored_for

    USERS ||--o{ AI_CHAT_SESSIONS : opens
    COURSES ||--o{ AI_CHAT_SESSIONS : course_context
    AI_CHAT_SESSIONS ||--o{ AI_CHAT_MESSAGES : contains
    COURSES ||--o{ DOCUMENT_CHUNKS : indexed_as
    LECTURES ||--o{ DOCUMENT_CHUNKS : chunk_source

    USERS ||--o{ PAYMENTS : makes
    COURSES ||--o{ PAYMENTS : paid_for

    COURSES ||--o{ DISCUSSIONS : has_threads
    USERS ||--o{ DISCUSSIONS : authors
    DISCUSSIONS o|--o{ DISCUSSIONS : replies_to

    USERS ||--o{ NOTIFICATIONS : receives
    USERS o|--o{ NOTIFICATIONS : actor
    COURSES o|--o{ NOTIFICATIONS : related_to

    COURSES ||--o{ ANNOUNCEMENTS : publishes
    USERS ||--o{ ANNOUNCEMENTS : instructor
```

## Relationship notes

### Core learning hierarchy
- `users → courses → modules → lectures`
- `users ↔ courses` enrollment is represented by `enrollments` (unique per student/course).
- Student lecture progress, notes, and bookmarks each connect a user to a lecture.

### Assessment and mastery
- A quiz belongs to a module; it may optionally reference the lecture it was generated from.
- Adaptive practice quizzes may optionally reference the student they were generated for.
- Quiz attempts connect a user to a quiz; answers connect an attempt to a question.
- `module_mastery_scores` stores a student's calculated mastery for a module. The recommendation worker recalculates these values from submitted quiz attempts.

### AI tutor and RAG
- Chat sessions belong to a user and course; messages belong to a session.
- `document_chunks` stores course/lecture transcript chunks and 768-dimensional embeddings.
- RAG retrieval filters chunks by `course_id`, then compares vectors to retrieve relevant lecture excerpts.

### Application-level links not declared as database foreign keys
These are intentionally **not drawn as enforced FK relationships**:
- `quiz_answers.selected_option_ids` is a UUID array, not a foreign key to `quiz_options`.
- `ai_chat_messages.source_lecture_ids` is a UUID array, not a foreign key to `lectures`.
- Enrollment and approved-course checks are performed in application queries; the ERD does not imply a database constraint that enforces enrollment eligibility.
- Redis/BullMQ queues and recommendation jobs are infrastructure, not PostgreSQL tables.

## Source migration map

| Migration | Database area |
|---|---|
| 001 | Users, roles, courses, modules, lectures |
| 002 | Refresh tokens |
| 003–006 | Enrollments, lecture progress, notes, bookmarks |
| 007–009 | Assignments and submissions/grading |
| 010, 015, 020 | Quizzes, approval and adaptive practice |
| 011–012 | Gamification and module mastery |
| 013, 019 | AI tutor, RAG chunks, pgvector dimension update |
| 014 | Payments |
| 016 | Discussions |
| 017 | Notifications |
| 018 | Announcements |
 
## Related database documentation

See [Database Schema Documentation](database.schema.md) for the migration-derived table, column, constraint, and index descriptions. This ERD should be considered alongside the migrations in `backend/src/db/migrations/`, which remain the schema source of truth.
