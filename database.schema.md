# LMS-AI Platform — Database Schema Documentation

> **Document purpose:** Database reference for the LMS-AI Platform  
> **Repository:** [bari199/lms-ai-platform](https://github.com/bari199/lms-ai-platform)  
> **Schema baseline:** `backend/src/db/migrations/` on repository `main`, inspected 2 December 2026  
> **Database:** PostgreSQL with pgvector  
> **Audience:** Backend developers, AI-service developers, reviewers, and maintainers  
> **Status:** Migration-derived schema documentation

---

## Document control

| Field | Value |
|---|---|
| Project | LMS-AI Platform |
| Document | Database Schema |
| Version | 1.0 |
| Schema source | Numbered SQL migrations `001`–`021` |
| Relational database | PostgreSQL |
| Vector extension | pgvector |
| Database access | Node.js `pg`; Python `asyncpg` |

## 1. Purpose and source of truth

This document describes the database objects declared by the numbered SQL migrations in `backend/src/db/migrations/`. It is derived from the migration SQL, not from an assumed or generic LMS schema.

The migration files are the schema source of truth for this document. If a table, column, constraint, index, or relationship is not declared in the inspected migrations, it is not presented here as a confirmed database object.

### 1.1 Important interpretation notes

- The schema is evolved incrementally by migrations `001` through `021`.
- A later migration may alter a table or column created earlier. This document describes the final result after applying the migrations in numeric order.
- Migration `013` initially creates `document_chunks.embedding` as `VECTOR(1536)`. Migration `019` changes it to `VECTOR(768)` and recreates the vector index. The final declared dimension is therefore **768**.
- Migration `019` has `cloudflare` in its filename, but the SQL shown in that migration only changes the vector column dimension and index. A migration filename alone does not prove which AI provider is currently used at runtime.
- SQL defaults and nullability are documented as declared. Where a migration omits `NOT NULL`, the column is nullable unless another constraint prevents null values.
- This is a structural reference. It does not include production row counts, live database contents, or environment-specific data.

---

## 2. Database platform

| Component | Implementation |
|---|---|
| Database engine | PostgreSQL |
| Vector extension | `vector` (pgvector) |
| Backend driver | `pg` |
| AI-service driver | `asyncpg` |
| Migration location | `backend/src/db/migrations/` |
| Migration runner | `backend/src/db/migrate.ts` |
| Local database container | `pgvector/pgvector:pg16` |
| Local host port | `5433` (container port `5432`) |

The AI service and backend use independent connection pools against the configured PostgreSQL database.

---

## 3. Entity relationship overview

The following diagram summarizes the principal relationships declared by the migration files. It is intentionally focused on the foreign keys explicitly declared in SQL.

```mermaid
erDiagram
    users ||--o{ user_roles : assigned
    roles ||--o{ user_roles : includes
    users ||--o{ refresh_tokens : owns
    users ||--o{ courses : instructs
    courses ||--o{ modules : contains
    modules ||--o{ lectures : contains
    users ||--o{ enrollments : enrolls
    courses ||--o{ enrollments : has
    users ||--o{ lecture_progress : tracks
    lectures ||--o{ lecture_progress : tracked
    users ||--o{ lecture_notes : writes
    lectures ||--o{ lecture_notes : has
    users ||--o{ bookmarks : creates
    lectures ||--o{ bookmarks : bookmarked
    courses ||--o{ assignments : has
    assignments ||--o{ assignment_submissions : receives
    users ||--o{ assignment_submissions : submits
    modules ||--o{ quizzes : contains
    lectures ||--o{ quizzes : source
    quizzes ||--o{ quiz_questions : contains
    quiz_questions ||--o{ quiz_options : offers
    quizzes ||--o{ quiz_attempts : attempted
    users ||--o{ quiz_attempts : takes
    quiz_attempts ||--o{ quiz_answers : records
    users ||--o{ streaks : has
    users ||--o{ user_badges : earns
    badges ||--o{ user_badges : awarded
    users ||--o{ certificates : receives
    courses ||--o{ certificates : certifies
    users ||--o{ module_mastery_scores : earns
    modules ||--o{ module_mastery_scores : measured
    users ||--o{ ai_chat_sessions : opens
    courses ||--o{ ai_chat_sessions : context
    ai_chat_sessions ||--o{ ai_chat_messages : contains
    courses ||--o{ document_chunks : indexed
    lectures ||--o{ document_chunks : sourced
    users ||--o{ payments : makes
    courses ||--o{ payments : purchased
    courses ||--o{ discussions : hosts
    users ||--o{ discussions : authors
    discussions ||--o{ discussions : replies
    users ||--o{ notifications : receives
    users ||--o{ notifications : actor
    courses ||--o{ notifications : related
    courses ||--o{ announcements : publishes
    users ||--o{ announcements : instructor
```

**Relationship caveat:** Some SQL columns are nullable because their migrations do not declare `NOT NULL`. The diagram communicates the intended foreign-key direction and cardinality, not an assertion that every relationship is mandatory.

---

## 4. Table catalogue

The 21 inspected migrations create or alter the following tables.

| Domain | Tables |
|---|---|
| Identity and access | `users`, `roles`, `user_roles`, `refresh_tokens` |
| Course content | `courses`, `modules`, `lectures` |
| Enrollment and learning activity | `enrollments`, `lecture_progress`, `lecture_notes`, `bookmarks` |
| Assignments | `assignments`, `assignment_submissions` |
| Quizzes and assessment | `quizzes`, `quiz_questions`, `quiz_options`, `quiz_attempts`, `quiz_answers` |
| Gamification and mastery | `streaks`, `badges`, `user_badges`, `certificates`, `module_mastery_scores` |
| AI tutor and RAG | `ai_chat_sessions`, `ai_chat_messages`, `document_chunks` |
| Payments | `payments` |
| Discussions and moderation | `discussions` |
| Notifications | `notifications` |
| Course communication | `announcements` |

---

## 5. Identity and access tables

### 5.1 `users`

Stores platform user accounts.

| Column | Type | Rules / default |
|---|---|---|
| `id` | UUID | Primary key; `gen_random_uuid()` |
| `full_name` | VARCHAR(150) | NOT NULL |
| `email` | VARCHAR(180) | UNIQUE, NOT NULL |
| `password_hash` | VARCHAR(255) | NOT NULL |
| `avatar_url` | TEXT | Nullable |
| `is_active` | BOOLEAN | Default `TRUE` |
| `created_at` | TIMESTAMPTZ | Default `now()` |
| `updated_at` | TIMESTAMPTZ | Default `now()` |

### 5.2 `roles`

| Column | Type | Rules / default |
|---|---|---|
| `id` | SERIAL | Primary key |
| `name` | VARCHAR(30) | UNIQUE, NOT NULL |

### 5.3 `user_roles`

Join table between users and roles.

| Column | Type | Rules / default |
|---|---|---|
| `user_id` | UUID | FK → `users.id`, ON DELETE CASCADE |
| `role_id` | INT | FK → `roles.id`, ON DELETE CASCADE |

**Primary key:** (`user_id`, `role_id`).

### 5.4 `refresh_tokens`

Stores hashed refresh-token records.

| Column | Type | Rules / default |
|---|---|---|
| `id` | UUID | Primary key; `gen_random_uuid()` |
| `user_id` | UUID | NOT NULL; FK → `users.id`, ON DELETE CASCADE |
| `token_hash` | VARCHAR(64) | UNIQUE, NOT NULL |
| `expires_at` | TIMESTAMPTZ | NOT NULL |
| `revoked_at` | TIMESTAMPTZ | Nullable |
| `created_at` | TIMESTAMPTZ | Default `now()` |

**Index:** `idx_refresh_tokens_user_id` on (`user_id`).

---

## 6. Course content tables

### 6.1 `courses`

| Column | Type | Rules / default |
|---|---|---|
| `id` | UUID | Primary key; `gen_random_uuid()` |
| `instructor_id` | UUID | FK → `users.id`; nullable |
| `title` | VARCHAR(200) | NOT NULL |
| `description` | TEXT | Nullable |
| `category` | VARCHAR(80) | Nullable |
| `difficulty` | VARCHAR(20) | Nullable |
| `thumbnail_url` | TEXT | Nullable |
| `price` | NUMERIC(10,2) | Default `0` |
| `status` | VARCHAR(20) | Default `'pending'` |
| `created_at` | TIMESTAMPTZ | Default `now()` |

The migration does not declare a check constraint for `status` or `difficulty` in this table.

### 6.2 `modules`

| Column | Type | Rules / default |
|---|---|---|
| `id` | UUID | Primary key; `gen_random_uuid()` |
| `course_id` | UUID | FK → `courses.id`, ON DELETE CASCADE |
| `title` | VARCHAR(200) | NOT NULL |
| `order_index` | INT | NOT NULL |

### 6.3 `lectures`

| Column | Type | Rules / default |
|---|---|---|
| `id` | UUID | Primary key; `gen_random_uuid()` |
| `module_id` | UUID | FK → `modules.id`, ON DELETE CASCADE |
| `title` | VARCHAR(200) | NOT NULL |
| `video_url` | TEXT | Nullable |
| `transcript` | TEXT | Nullable |
| `duration_seconds` | INT | Nullable |
| `order_index` | INT | NOT NULL |
| `resource_urls` | TEXT[] | Nullable |

---

## 7. Enrollment and learning activity

### 7.1 `enrollments`

| Column | Type | Rules / default |
|---|---|---|
| `id` | UUID | Primary key; `gen_random_uuid()` |
| `student_id` | UUID | NOT NULL; FK → `users.id`, ON DELETE CASCADE |
| `course_id` | UUID | NOT NULL; FK → `courses.id`, ON DELETE CASCADE |
| `enrolled_at` | TIMESTAMPTZ | NOT NULL; default `now()` |
| `progress_percentage` | NUMERIC(5,2) | NOT NULL; default `0`; check 0–100 |
| `completed_at` | TIMESTAMPTZ | Nullable |

**Constraints**
- `unique_student_course`: unique (`student_id`, `course_id`).
- `valid_progress_percentage`: value must be between 0 and 100.

**Indexes**
- `idx_enrollments_student_id`
- `idx_enrollments_course_id`

### 7.2 `lecture_progress`

| Column | Type | Rules / default |
|---|---|---|
| `id` | UUID | Primary key; `gen_random_uuid()` |
| `student_id` | UUID | NOT NULL; FK → `users.id`, ON DELETE CASCADE |
| `lecture_id` | UUID | NOT NULL; FK → `lectures.id`, ON DELETE CASCADE |
| `watched_seconds` | INTEGER | NOT NULL; default `0`; check >= 0 |
| `is_completed` | BOOLEAN | NOT NULL; default `FALSE` |
| `updated_at` | TIMESTAMPTZ | NOT NULL; default `now()` |

**Constraints**
- `unique_student_lecture_progress`: unique (`student_id`, `lecture_id`).

**Indexes**
- `idx_lecture_progress_student_id`
- `idx_lecture_progress_lecture_id`

### 7.3 `lecture_notes`

| Column | Type | Rules / default |
|---|---|---|
| `id` | UUID | Primary key; `gen_random_uuid()` |
| `student_id` | UUID | NOT NULL; FK → `users.id`, ON DELETE CASCADE |
| `lecture_id` | UUID | NOT NULL; FK → `lectures.id`, ON DELETE CASCADE |
| `timestamp_seconds` | INTEGER | NOT NULL; default `0`; check >= 0 |
| `content` | TEXT | NOT NULL |
| `created_at` | TIMESTAMPTZ | NOT NULL; default `now()` |
| `updated_at` | TIMESTAMPTZ | NOT NULL; default `now()` |

**Indexes**
- `idx_lecture_notes_student_id`
- `idx_lecture_notes_lecture_id`

### 7.4 `bookmarks`

| Column | Type | Rules / default |
|---|---|---|
| `id` | UUID | Primary key; `gen_random_uuid()` |
| `user_id` | UUID | FK → `users.id`; nullable |
| `lecture_id` | UUID | FK → `lectures.id`; nullable |
| `timestamp_seconds` | INT | Nullable |
| `created_at` | TIMESTAMPTZ | Default `now()` |

**Indexes**
- `idx_bookmarks_user_id`
- `idx_bookmarks_lecture_id`

The migration does not declare a uniqueness constraint for (`user_id`, `lecture_id`).

---

## 8. Assignment tables

### 8.1 `assignments`

| Column | Type | Rules / default |
|---|---|---|
| `id` | UUID | Primary key; `gen_random_uuid()` |
| `course_id` | UUID | FK → `courses.id`; nullable |
| `title` | VARCHAR(200) | Nullable |
| `instructions` | TEXT | Nullable |
| `rubric` | JSONB | Nullable |
| `due_date` | TIMESTAMPTZ | Nullable |

### 8.2 `assignment_submissions`

| Column | Type | Rules / default |
|---|---|---|
| `id` | UUID | Primary key; `gen_random_uuid()` |
| `assignment_id` | UUID | FK → `assignments.id`; nullable |
| `user_id` | UUID | FK → `users.id`; nullable |
| `file_url` | TEXT | Nullable |
| `submitted_at` | TIMESTAMPTZ | Default `now()` |
| `grade` | NUMERIC(5,2) | Added by migration 009; nullable |
| `feedback` | TEXT | Added by migration 009; nullable |

**Constraints**
- Unique (`assignment_id`, `user_id`).

**Indexes**
- `idx_assignment_submissions_assignment_id`
- `idx_assignment_submissions_user_id`

---

## 9. Quiz and assessment tables

### 9.1 `quizzes`

| Column | Type | Rules / default |
|---|---|---|
| `id` | UUID | Primary key; `gen_random_uuid()` |
| `module_id` | UUID | FK → `modules.id`; nullable |
| `title` | VARCHAR(200) | Nullable |
| `is_ai_generated` | BOOLEAN | Default `FALSE` |
| `generated_from_lecture_id` | UUID | FK → `lectures.id`; nullable |
| `approval_status` | VARCHAR(20) | Added by migration 015; NOT NULL; default `'approved'` |
| `is_adaptive_practice` | BOOLEAN | Added by migration 020; NOT NULL; default `FALSE` |
| `created_for_student_id` | UUID | Added by migration 020; FK → `users.id`, ON DELETE CASCADE; nullable |
| `difficulty_level` | VARCHAR(30) | Added by migration 020; nullable |

**Constraints**
- `quizzes_approval_status_check`: `approval_status` must be `pending`, `approved`, or `rejected`.
- `quizzes_adaptive_practice_check`: a non-adaptive quiz must have null `created_for_student_id` and `difficulty_level`; an adaptive practice quiz must have a student ID and one of `beginner`, `intermediate`, `advanced`, or `advanced_challenge` as its difficulty level.

**Index**
- `idx_quizzes_adaptive_student` on `created_for_student_id`, partial where `is_adaptive_practice = TRUE`.

### 9.2 `quiz_questions`

| Column | Type | Rules / default |
|---|---|---|
| `id` | UUID | Primary key; `gen_random_uuid()` |
| `quiz_id` | UUID | FK → `quizzes.id`, ON DELETE CASCADE |
| `question_text` | TEXT | Nullable |
| `question_type` | VARCHAR(20) | Nullable |
| `order_index` | INT | Nullable |

### 9.3 `quiz_options`

| Column | Type | Rules / default |
|---|---|---|
| `id` | UUID | Primary key; `gen_random_uuid()` |
| `question_id` | UUID | FK → `quiz_questions.id`, ON DELETE CASCADE |
| `option_text` | TEXT | Nullable |
| `is_correct` | BOOLEAN | Default `FALSE` |

### 9.4 `quiz_attempts`

| Column | Type | Rules / default |
|---|---|---|
| `id` | UUID | Primary key; `gen_random_uuid()` |
| `quiz_id` | UUID | FK → `quizzes.id`; nullable |
| `user_id` | UUID | FK → `users.id`; nullable |
| `score` | NUMERIC(5,2) | Nullable |
| `started_at` | TIMESTAMPTZ | Default `now()` |
| `submitted_at` | TIMESTAMPTZ | Nullable |

### 9.5 `quiz_answers`

| Column | Type | Rules / default |
|---|---|---|
| `id` | UUID | Primary key; `gen_random_uuid()` |
| `attempt_id` | UUID | FK → `quiz_attempts.id`, ON DELETE CASCADE |
| `question_id` | UUID | FK → `quiz_questions.id`; nullable |
| `selected_option_ids` | UUID[] | Nullable |
| `text_answer` | TEXT | Nullable |
| `is_correct` | BOOLEAN | Nullable |

---

## 10. Gamification and mastery tables

### 10.1 `streaks`

| Column | Type | Rules / default |
|---|---|---|
| `user_id` | UUID | Primary key; FK → `users.id`, ON DELETE CASCADE |
| `current_streak` | INT | NOT NULL; default `0` |
| `longest_streak` | INT | NOT NULL; default `0` |
| `last_active_date` | DATE | Nullable |

### 10.2 `badges`

| Column | Type | Rules / default |
|---|---|---|
| `id` | SERIAL | Primary key |
| `name` | VARCHAR(80) | UNIQUE, NOT NULL |
| `description` | TEXT | Nullable |
| `icon_url` | TEXT | Nullable |

### 10.3 `user_badges`

| Column | Type | Rules / default |
|---|---|---|
| `user_id` | UUID | NOT NULL; FK → `users.id`, ON DELETE CASCADE |
| `badge_id` | INT | NOT NULL; FK → `badges.id`, ON DELETE CASCADE |
| `earned_at` | TIMESTAMPTZ | NOT NULL; default `now()` |

**Primary key:** (`user_id`, `badge_id`).

### 10.4 `certificates`

| Column | Type | Rules / default |
|---|---|---|
| `id` | UUID | Primary key; `gen_random_uuid()` |
| `user_id` | UUID | NOT NULL; FK → `users.id`, ON DELETE CASCADE |
| `course_id` | UUID | NOT NULL; FK → `courses.id`, ON DELETE CASCADE |
| `certificate_url` | TEXT | Nullable |
| `issued_at` | TIMESTAMPTZ | NOT NULL; default `now()` |

**Constraint:** unique (`user_id`, `course_id`).

### 10.5 `module_mastery_scores`

| Column | Type | Rules / default |
|---|---|---|
| `student_id` | UUID | NOT NULL; FK → `users.id`, ON DELETE CASCADE |
| `module_id` | UUID | NOT NULL; FK → `modules.id`, ON DELETE CASCADE |
| `mastery_score` | NUMERIC(5,2) | NOT NULL; check 0–100 |
| `scored_attempts` | INT | NOT NULL; default `0`; check >= 0 |
| `updated_at` | TIMESTAMPTZ | NOT NULL; default `now()` |

**Primary key:** (`student_id`, `module_id`).

**Index:** `idx_module_mastery_scores_module_id`.

---

## 11. AI tutor and RAG tables

### 11.1 `ai_chat_sessions`

| Column | Type | Rules / default |
|---|---|---|
| `id` | UUID | Primary key; `gen_random_uuid()` |
| `user_id` | UUID | NOT NULL; FK → `users.id`, ON DELETE CASCADE |
| `course_id` | UUID | NOT NULL; FK → `courses.id`, ON DELETE CASCADE |
| `mode` | VARCHAR(20) | NOT NULL; default `'intermediate'`; check: beginner/intermediate/advanced |
| `created_at` | TIMESTAMPTZ | NOT NULL; default `now()` |

**Index:** `ai_chat_sessions_user_course_idx` on (`user_id`, `course_id`, `created_at DESC`).

### 11.2 `ai_chat_messages`

| Column | Type | Rules / default |
|---|---|---|
| `id` | UUID | Primary key; `gen_random_uuid()` |
| `session_id` | UUID | NOT NULL; FK → `ai_chat_sessions.id`, ON DELETE CASCADE |
| `sender` | VARCHAR(10) | NOT NULL; check: `user` or `ai` |
| `content` | TEXT | NOT NULL |
| `source_lecture_ids` | UUID[] | NOT NULL; default empty UUID array |
| `created_at` | TIMESTAMPTZ | NOT NULL; default `now()` |

**Index:** `ai_chat_messages_session_created_idx` on (`session_id`, `created_at`).

### 11.3 `document_chunks`

Stores course transcript chunks and their vector embeddings.

| Column | Type | Rules / default |
|---|---|---|
| `id` | UUID | Primary key; `gen_random_uuid()` |
| `course_id` | UUID | NOT NULL; FK → `courses.id`, ON DELETE CASCADE |
| `lecture_id` | UUID | NOT NULL; FK → `lectures.id`, ON DELETE CASCADE |
| `chunk_text` | TEXT | NOT NULL |
| `embedding` | VECTOR(768) | NOT NULL after all migrations |
| `created_at` | TIMESTAMPTZ | NOT NULL; default `now()` |

**Indexes**
- `document_chunks_course_lecture_idx` on (`course_id`, `lecture_id`).
- `document_chunks_embedding_idx`: IVFFlat index using `vector_cosine_ops`, with `lists = 100`.

**Vector dimension history**
- Migration 013: `VECTOR(1536)`.
- Migration 019: alters the column to `VECTOR(768)` and recreates the IVFFlat index.
- Final migration-defined dimension: `768`.

---

## 12. Payments

### 12.1 `payments`

| Column | Type | Rules / default |
|---|---|---|
| `id` | UUID | Primary key; `gen_random_uuid()` |
| `user_id` | UUID | NOT NULL; FK → `users.id`, ON DELETE CASCADE |
| `course_id` | UUID | NOT NULL; FK → `courses.id`, ON DELETE CASCADE |
| `amount` | NUMERIC(10,2) | NOT NULL; check >= 0 |
| `status` | VARCHAR(20) | NOT NULL; default `'pending'`; check: pending/success/failed/refunded |
| `stripe_checkout_session_id` | VARCHAR(255) | UNIQUE; nullable |
| `stripe_payment_intent_id` | VARCHAR(255) | Nullable |
| `created_at` | TIMESTAMPTZ | NOT NULL; default `now()` |

**Indexes**
- `idx_payments_user_id`
- `idx_payments_course_id`

---

## 13. Discussions and moderation

### 13.1 `discussions`

Supports course discussion posts and threaded replies through a self-referencing `parent_id`.

| Column | Type | Rules / default |
|---|---|---|
| `id` | UUID | Primary key; `gen_random_uuid()` |
| `course_id` | UUID | NOT NULL; FK → `courses.id`, ON DELETE CASCADE |
| `author_id` | UUID | NOT NULL; FK → `users.id`, ON DELETE CASCADE |
| `parent_id` | UUID | Nullable; self-FK → `discussions.id`, ON DELETE CASCADE |
| `title` | VARCHAR(200) | Nullable, subject to post-level check |
| `content` | TEXT | NOT NULL |
| `is_pinned` | BOOLEAN | NOT NULL; default `FALSE` |
| `is_deleted` | BOOLEAN | NOT NULL; default `FALSE` |
| `created_at` | TIMESTAMPTZ | NOT NULL; default `now()` |
| `updated_at` | TIMESTAMPTZ | NOT NULL; default `now()` |
| `is_flagged` | BOOLEAN | Added by migration 021; NOT NULL; default `FALSE` |

**Constraints**
- `discussions_parent_fk`: self-reference to `discussions.id`, ON DELETE CASCADE.
- `discussions_no_self_parent`: parent must be null or different from the row's own ID.
- `discussions_title_required_for_posts`: a top-level post (`parent_id IS NULL`) must have a title.

**Indexes**
- `idx_discussions_course_created` on (`course_id`, `created_at DESC`).
- `idx_discussions_author` on (`author_id`).
- `idx_discussions_parent` on (`parent_id`).
- `idx_discussions_pinned`: partial index on (`course_id`, `is_pinned`) where pinned is true.
- `idx_discussions_flagged`: partial index on (`created_at DESC`) where flagged is true.

---

## 14. Notifications

### 14.1 `notifications`

| Column | Type | Rules / default |
|---|---|---|
| `id` | UUID | Primary key; `gen_random_uuid()` |
| `user_id` | UUID | NOT NULL; FK → `users.id`, ON DELETE CASCADE |
| `actor_id` | UUID | Nullable; FK → `users.id`, ON DELETE SET NULL |
| `course_id` | UUID | Nullable; FK → `courses.id`, ON DELETE CASCADE |
| `type` | VARCHAR(50) | NOT NULL |
| `title` | VARCHAR(200) | NOT NULL |
| `message` | TEXT | NOT NULL |
| `data` | JSONB | NOT NULL; default empty JSON object |
| `is_read` | BOOLEAN | NOT NULL; default `FALSE` |
| `read_at` | TIMESTAMPTZ | Nullable |
| `created_at` | TIMESTAMPTZ | NOT NULL; default `now()` |

**Constraint:** `notifications_read_state_check` enforces:
- Unread: `is_read = FALSE` and `read_at IS NULL`.
- Read: `is_read = TRUE` and `read_at IS NOT NULL`.

**Indexes**
- `idx_notifications_user_created` on (`user_id`, `created_at DESC`).
- `idx_notifications_user_unread`: partial index on (`user_id`) where `is_read = FALSE`.
- `idx_notifications_actor`: partial index on (`actor_id`) where actor is not null.

---

## 15. Announcements

### 15.1 `announcements`

| Column | Type | Rules / default |
|---|---|---|
| `id` | UUID | Primary key; `gen_random_uuid()` |
| `course_id` | UUID | NOT NULL; FK → `courses.id`, ON DELETE CASCADE |
| `instructor_id` | UUID | NOT NULL; FK → `users.id`, ON DELETE CASCADE |
| `title` | VARCHAR(200) | NOT NULL |
| `message` | TEXT | NOT NULL |
| `created_at` | TIMESTAMPTZ | NOT NULL; default `now()` |
| `updated_at` | TIMESTAMPTZ | NOT NULL; default `now()` |

**Constraints**
- `announcements_title_check`: trimmed title must not be empty.
- `announcements_message_check`: trimmed message must not be empty.

**Indexes**
- `idx_announcements_course_created` on (`course_id`, `created_at DESC`).
- `idx_announcements_instructor` on (`instructor_id`, `created_at DESC`).

---

## 16. Migration history

| Migration | Schema change |
|---|---|
| `001_create_core_tables.sql` | Creates users, roles, user_roles, courses, modules, lectures |
| `002_create_refresh_tokens.sql` | Creates refresh_tokens and user index |
| `003_create_enrollments.sql` | Creates enrollments, uniqueness/progress checks, indexes |
| `004_create_lecture_progress.sql` | Creates lecture_progress, uniqueness/checks, indexes |
| `005_create_lecture_notes.sql` | Creates lecture_notes and indexes |
| `006_create_bookmarks.sql` | Creates bookmarks and indexes |
| `007_create_assignments.sql` | Creates assignments |
| `008_create_assignment_submissions.sql` | Creates assignment_submissions, uniqueness and indexes |
| `009_add_assignment_grading.sql` | Adds grade and feedback to assignment_submissions |
| `010_create_quizzes.sql` | Creates quizzes, quiz_questions, quiz_options, quiz_attempts, quiz_answers |
| `011_create_gamification.sql` | Creates streaks, badges, user_badges, certificates |
| `012_create_module_mastery_scores.sql` | Creates module_mastery_scores |
| `013_create_ai_tutor.sql` | Enables vector extension; creates AI chat tables and document_chunks with VECTOR(1536) |
| `014_create_payments.sql` | Creates payments |
| `015_add_quiz_approval_status.sql` | Adds quiz approval_status and allowed-value check |
| `016_create_discussions.sql` | Creates threaded discussions and indexes |
| `017_create_notifications.sql` | Creates notifications, read-state check, indexes |
| `018_create_announcements.sql` | Creates announcements, content checks, indexes |
| `019_switch_to_cloudflare_embeddings.sql` | Changes document_chunks embedding dimension to VECTOR(768), recreates vector index |
| `020_add_adaptive_practice_quiz.sql` | Adds adaptive practice fields, check constraint, partial index to quizzes |
| `021_add_discussion_moderation.sql` | Adds discussions.is_flagged and partial index |

---

## 17. Migration execution and safety

The migration runner is located at `backend/src/db/migrate.ts`.

The backend package defines:

```powershell
npm run db:migrate
npm run db:baseline
```

### 17.1 `db:migrate`

Applies pending numbered SQL migrations in the migration directory. The migration runner uses migration tracking, SHA-256 checksums, and a PostgreSQL advisory lock according to the implementation inspected for this project.

### 17.2 `db:baseline`

The baseline command is intended for a database that already contains the original baseline schema. It verifies the required baseline tables and records the first 11 migration checksums; it does not execute those baseline SQL files.

Do not run baseline as a substitute for creating a new empty database. Follow the setup guide and inspect the migration runner's current behavior before running migration commands against an existing or production database.

### 17.3 Migration safety checklist

- Back up important database data before schema changes.
- Confirm the target database and environment before executing commands.
- Do not edit an already-applied migration to change an existing schema.
- Add a new numbered migration for a schema change.
- Review destructive operations such as `DROP`, `DELETE`, type changes, and cascading foreign keys.
- Confirm application code compatibility with the resulting schema.
- Verify migration status and application startup after applying changes.

---

## 18. Constraints and observations from the SQL

The following are observations about the declared migrations, not automatic recommendations to change the schema.

1. Several early tables have nullable foreign-key columns because their migrations do not declare `NOT NULL`.
2. `courses.status`, `courses.difficulty`, `question_type`, and several other text fields do not have enumerated check constraints in the inspected migration set.
3. `bookmarks` does not declare a unique constraint preventing duplicate user/lecture bookmarks.
4. `quiz_answers.selected_option_ids` is a UUID array; the migration does not declare a foreign key for each array element.
5. `document_chunks.embedding` is dimensioned to 768 after migration 019. The embedding provider/model used at runtime must produce vectors compatible with that dimension.
6. The vector index is IVFFlat with `lists = 100`; query performance depends on dataset size, index maintenance, and query configuration.
7. `discussions.parent_id` supports a self-referencing reply hierarchy. The migration prevents a row from being its own direct parent but does not define a maximum nesting depth.
8. `notifications` enforces consistency between `is_read` and `read_at`.
9. The migrations declare cascade behavior on several parent-child relationships. Deleting a parent may therefore delete dependent records.
10. This document does not claim that all PRD entities or workflows have dedicated tables unless they appear in the migration SQL.

---

## 19. Related documentation

- [README](../README.md) — project overview
- [Setup Guide](../setup-guide.md) — local development and database initialization
- [System Architecture](./architecture.md) — service boundaries and data flows
- [API Reference](./api-reference.md) — HTTP endpoints and payload contracts
- [Socket Events](./socket-events.md) — realtime event catalogue
- [Deployment Guide](./deployment.guides.md) — deployment and environment configuration
- [Testing and Performance](./testing-and-performance.md) — validation strategy and measured results
- [Known Limitations and Retrospective](./known-limitations-and-retrospective.md) — implementation gaps and follow-up work

---

## 20. Document maintenance

Update this document whenever a new migration changes:

- A table, column, type, default, or nullability rule
- A primary key, foreign key, unique constraint, or check constraint
- An index or vector dimension
- A deletion/cascade rule
- A domain relationship or persistence responsibility

Before publishing a schema update, inspect the complete migration sequence in numeric order and verify the final schema rather than documenting an isolated migration in isolation.
 
## Deployment database note

The production database provider used for the project is Neon PostgreSQL. Enable pgvector and apply the repository migrations before using vector-backed AI tutor operations. The AI service connects to the same logical database using its own server-side database environment configuration. Never publish the actual connection string.
