::: {align="center"}
# LMS-AI Platform

### AI-Powered Learning Management System

A full-stack learning platform combining course management, student
progress tracking, assessments, gamification, and an AI tutor designed
to use course learning materials.

**Frontend:** React · TypeScript · Vite\
**Backend:** Node.js · Express · TypeScript\
**AI Service:** Python · FastAPI\
**Database:** PostgreSQL · pgvector\
**Infrastructure:** Redis · BullMQ · Docker
:::

------------------------------------------------------------------------

## Table of Contents

-   [Overview](#overview)
-   [Screenshots](#screenshots)
-   [Features](#features)
-   [Technology Stack](#technology-stack)
-   [Architecture](#architecture)
-   [Repository Structure](#repository-structure)
-   [Prerequisites](#prerequisites)
-   [Local Setup](#local-setup)
-   [Available Scripts](#available-scripts)
-   [CI Workflow](#ci-workflow)
-   [Deployment](#deployment)
-   [Documentation](#documentation)
-   [Security](#security)

## Overview

LMS-AI is a learning management system intended to make online learning
more interactive and supportive. It brings together courses, lectures,
learning progress, assignments, quizzes, certificates, and AI-assisted
learning capabilities.

The platform has separate workspaces and permissions for students,
instructors, and administrators. Its AI service is designed to use
course learning material to provide course-contextual assistance.

This repository contains the frontend, core backend, AI service,
infrastructure configuration, and project documentation.

## Screenshots

### Home / Landing Page

![LMS-AI Home Landing
Page](https://res.cloudinary.com/dktslqq9e/image/upload/v1796228872/LMS-0_rehiud.png)

### Student Course Page

![LMS-AI Student Course
Page](https://res.cloudinary.com/dktslqq9e/image/upload/v1796228872/LMS-0_rehiud.png)

### Student Course Video Player

![LMS-AI Student Course Video
Player](https://res.cloudinary.com/dktslqq9e/image/upload/v1796228872/LMS-0_rehiud.png)

### Admin Dashboard

![LMS-AI Admin
Dashboard](https://res.cloudinary.com/dktslqq9e/image/upload/v1796228958/LMS-3_fs6ula.png)

> The Home, Student Course, and Student Video Player entries currently
> use the same Cloudinary image URL supplied for this README. Replace
> them when separate screenshots are available.

## Features

Feature availability should be verified against the current
implementation.

### Student workspace

-   Browse the course catalog and view course information.
-   Enroll in courses and access learning materials.
-   Watch lectures and track learning progress.
-   Take quizzes and view assessment results.
-   Use supported learning tools such as notes and bookmarks.
-   Track learning streaks and earned badges.
-   Access certificates when eligible.

### Instructor workspace

-   Create and manage courses and learning content.
-   Organize content into modules and lectures.
-   Manage learning resources and assessments.
-   Review student progress and course activity.

### Admin workspace

-   Access administrative dashboard views.
-   Manage platform users and roles.
-   Review course-related administration workflows.

### AI learning service

-   AI tutor functionality connected to course learning material.
-   Retrieval-Augmented Generation (RAG) workflow for retrieving
    relevant course context.
-   AI learning assistance endpoints supported by the service.

AI responses depend on AI service availability, provider configuration,
database connectivity, and indexed course material.

## Technology Stack

  Layer                     Technologies
  ------------------------- ----------------------------------------------------
  Frontend                  React 19, TypeScript, Vite
  Styling                   Tailwind CSS
  State management          Redux Toolkit
  Backend                   Node.js, Express 5, TypeScript
  AI service                Python, FastAPI
  Database                  PostgreSQL
  Vector search             pgvector
  Cache and job queue       Redis, BullMQ
  Object storage            S3-compatible storage; MinIO for local development
  Real-time communication   Socket.IO
  Containers                Docker, Docker Compose
  CI                        GitHub Actions
  Current hosting           Vercel (frontend), Render (backend)

Exact dependencies are defined in `frontend/package.json`,
`backend/package.json`, and `ai-service/requirements.txt`.

## Architecture

``` text
              Student / Instructor / Admin
                           |
                           v
                  React + Vite Frontend
                           |
                    HTTP / Socket.IO
                           |
                           v
               Node.js + Express Backend
                  |        |        |
                  |        |        +---- Redis / BullMQ
                  |        |
                  |        +------------- AI Service
                  |                          |
                  v                          v
              PostgreSQL                RAG / AI Provider
              + pgvector
                  |
                  v
           S3-compatible storage
            (MinIO in local dev)
```

This is a conceptual overview. Detailed, implementation-verified
architecture and data flows will be documented in
[`docs/architecture.md`](docs/architecture.md).

## Repository Structure

``` text
lms-ai-platform/
├── .github/
│   └── workflows/
│       └── ci.yml
├── ai-service/
│   ├── app/
│   ├── requirements.txt
│   └── Dockerfile
├── backend/
│   ├── src/
│   ├── tests/
│   ├── package.json
│   └── Dockerfile
├── docs/
├── frontend/
│   ├── public/
│   ├── src/
│   └── package.json
├── infra/
│   └── docker-compose.yml
├── scripts/
├── .env.example
└── README.md
```

This tree highlights the main areas; consult the repository for the
complete current structure.

## Prerequisites

-   Git
-   Node.js (CI currently uses Node.js 22)
-   npm
-   Python 3.11
-   Docker Desktop with Docker Compose
-   PostgreSQL with pgvector, if running the database outside Docker
-   Redis, if running queue/cache-dependent features locally

## Local Setup

### 1. Clone the repository

``` bash
git clone https://github.com/bari199/lms-ai-platform.git
cd lms-ai-platform
```

### 2. Configure environment variables

PowerShell:

``` powershell
Copy-Item .env.example .env
```

Configure the values required by the services you intend to run. Use
`.env.example` as the source of truth for variable names. Never commit
`.env` files or real credentials.

### 3. Frontend

``` powershell
cd frontend
npm ci
npm run dev
```

The Vite development server prints its local URL in the terminal.

### 4. Backend

Open a second terminal:

``` powershell
cd backend
npm ci
npm run dev
```

### 5. AI service

Open another terminal:

``` powershell
cd ai-service
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
```

Before starting the API, inspect the current application entry point
under `ai-service/app` and use its matching ASGI module path. Do not
assume a module path or expose provider credentials.

### 6. Infrastructure

Inspect the Compose configuration before starting containers:

``` powershell
Get-Content infra/docker-compose.yml
```

Start and inspect the services defined there:

``` powershell
docker compose -f infra/docker-compose.yml up -d
docker compose -f infra/docker-compose.yml ps
```

Stop them with:

``` powershell
docker compose -f infra/docker-compose.yml down
```

Do not use `down -v` unless you intentionally want to remove the
associated Docker volumes and their data.

## Available Scripts

### Frontend

  Command             Purpose
  ------------------- ----------------------------------
  `npm run dev`       Start Vite development server
  `npm run build`     Type-check and build frontend
  `npm run lint`      Run ESLint
  `npm run preview`   Preview production build locally

### Backend

  Command                 Purpose
  ----------------------- -------------------------------------------
  `npm run dev`           Start backend with `tsx watch`
  `npm run typecheck`     Run TypeScript type checking
  `npm run build`         Compile TypeScript
  `npm run db:baseline`   Run configured baseline migration command
  `npm run db:migrate`    Run pending database migrations

The backend package currently has a placeholder `test` script. Do not
treat `npm test` as a passing automated test suite until a real test
command is configured.

## CI Workflow

The workflow is located at `.github/workflows/ci.yml`. It runs for pull
requests targeting `main` and pushes to `main`.

The workflow currently runs these checks:

- Frontend dependency installation and production build.
- Backend dependency installation, TypeScript type checking, and build.
- AI service dependency installation and Python compilation.

The current workflow does not represent a complete automated test suite
for every service.

## Deployment

### Live production deployment

| Component | Hosting | URL / purpose |
|---|---|---|
| Frontend | Vercel | [https://lms-ai-platform-eight.vercel.app/](https://lms-ai-platform-eight.vercel.app/) |
| Backend API | Render | [https://lms-ai-backend-6amo.onrender.com](https://lms-ai-backend-6amo.onrender.com) |
| AI service | Render | Separate Python / FastAPI service used by the backend |
| Redis | Render Redis | Queue and background-job infrastructure used by BullMQ |
| Database | Neon | Managed PostgreSQL with pgvector |
| Object storage | Backblaze B2 | S3-compatible storage configured by the backend |

The frontend calls the backend using the production API URL configured in
Vercel environment variables. The backend and AI service run as separate
Render services. The backend connects to Render Redis for BullMQ queues
and background processing, and calls the AI service through its configured
service URL.

#### AI service authentication and environment variables

The backend-to-AI-service request is protected with an internal shared
service key/token. The corresponding value must be configured in the
backend Render service and the AI-service Render service using the exact
environment-variable names expected by the application. The AI service
also needs its database connection and AI-provider configuration in its
own Render environment settings.

Keep all service keys, database credentials, Redis URLs, JWT secrets, and
provider API keys in the relevant provider environment-variable dashboards.
Do not place secret values in this README, frontend variables, screenshots,
or Git commits. Only public URLs belong in repository documentation.

### Future deployment

A later infrastructure phase may move the application to AWS or a VPS
with a custom domain. At that stage, a dedicated Continuous Deployment
workflow, container registry, staging deployment, production promotion,
and rollback procedures can be introduced.

A GitHub Actions `deploy.yml` workflow is intentionally deferred. The
current Vercel and Render deployment process should remain unchanged
until the infrastructure migration is planned and tested.

## Documentation

The following documentation files are available or intended to be maintained in the repository. Check the actual `docs/` directory before relying on a path, as documentation coverage may change during development:

  -----------------------------------------------------------------------------------
  Document                                        Description
  ----------------------------------------------- -----------------------------------
  `docs/prd.md`                                   Product requirements and scope

  `docs/architecture.md`                          System architecture and service
                                                  interactions

  `docs/database.schema.md`                       Database tables and relationships

  `docs/api-spec.yaml`                            OpenAPI specification

  `docs/setup-guide.md`                           Detailed local development setup

  `docs/deployment.guides.md`                     Current and future deployment
                                                  instructions

  `docs/testing-and-performance.md`               Testing approach and performance
                                                  notes

  `docs/socket-events.md`                         Socket.IO event reference

  `docs/known-limitations-and-retrospective.md`   Known limitations and project
                                                  retrospective
  -----------------------------------------------------------------------------------

Documents should be marked complete only after their contents have been
checked against the current source code and configuration.

## Security

-   Keep `.env` and `ai-service/.env` out of version control.
-   Use `.env.example` to document variable names without real secret
    values.
-   Never commit API keys, JWT secrets, database credentials, or
    provider tokens.
-   Verify the target environment before running database migrations.
-   Do not remove Docker volumes unless you have confirmed their data
    can be safely deleted.

------------------------------------------------------------------------

::: {align="center"}
**LMS-AI Platform**\
Built as a full-stack learning platform with AI-assisted learning
capabilities.
:::
