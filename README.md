# AI Mock Interview Platform

A full-stack, voice-enabled AI mock interview platform built with **React + Vite + Tailwind CSS** on the frontend and **Spring Boot + PostgreSQL + Flyway + Google Gemini** on the backend.

Candidates configure role- and topic-tailored interviews, hear questions spoken aloud, answer naturally via microphone Speech-to-Text (with full transcript editing and manual typing fallback), undergo asynchronous rubric-based AI evaluation with per-session chat memory, and review detailed performance analytics and reports.

---

## Demo & Screenshots

### Walkthrough Video

<<<<<<< HEAD
Watch the end-to-end demo on YouTube: **[Watch Demo Video](https://youtu.be/Pwz6gx0NShY?si=5acLbNM-qztoM3Tf)**

[![AI Mock Interview Platform Demo Video](https://img.youtube.com/vi/Pwz6gx0NShY/hqdefault.jpg)](https://youtu.be/Pwz6gx0NShY?si=5acLbNM-qztoM3Tf)

### Screenshots

#### Landing Page (`/`)
![AI Mock Interview Landing Page](docs/screenshots/landing-page.jpg)

#### Candidate Dashboard (`/dashboard`)
![AI Mock Interview Candidate Dashboard](docs/screenshots/dashboard.jpg)

#### Interview History (`/history`)
![AI Mock Interview History](docs/screenshots/interview-history.jpg)

#### Performance Analytics (`/performance`)
![AI Mock Interview Performance Analytics](docs/screenshots/performance-analytics.jpg)

#### Additional Screen Placeholders
- `[Insert Screenshot Here — Login (/login) & Sign Up (/signup)]`
- `[Insert Screenshot Here — Voice Interview Room (/interview/:sessionId)]`
- `[Insert Screenshot Here — Evaluation Report (/reports/:sessionId)]`
=======
- **Walkthrough Video**:
  `https://youtu.be/Pwz6gx0NShY?si=5acLbNM-qztoM3Tf`
- **Landing & Authentication**:
  `[Insert Screenshot Here — Landing Page (/)]`
  `[Insert Screenshot Here — Login (/login) & Sign Up (/signup)]`
- **Dashboard & Analytics**:
  `[Insert Screenshot Here — Candidate Dashboard (/dashboard)]`
  `[Insert Screenshot Here — Performance Analytics (/performance)]`
- **Interview Room & Report**:
  `[Insert Screenshot Here — Voice Interview Room (/interview/:sessionId)]`
  `[Insert Screenshot Here — Evaluation Report (/reports/:sessionId)]`
>>>>>>> 6ee40977acb18dbd7951346c1e29b1ee17fb4335

---

## Table of Contents

1. [System Architecture & End-to-End Flow](#1-system-architecture--end-to-end-flow)
2. [Repository Structure](#2-repository-structure)
3. [Frontend Architecture (`Frontend/`)](#3-frontend-architecture-frontend)
4. [Backend Architecture (`InterviewBackend/`)](#4-backend-architecture-interviewbackend)
5. [AI Question Generation, Chat Memory & Prompt Security](#5-ai-question-generation-chat-memory--prompt-security)
6. [REST API Reference](#6-rest-api-reference)
7. [Database Schema & Migrations](#7-database-schema--migrations)
8. [Local Development Setup](#8-local-development-setup)
9. [Docker & Production Deployment](#9-docker--production-deployment)
10. [Testing & Verification](#10-testing--verification)

---

## 1. System Architecture & End-to-End Flow

```text
+-------------------------------------------------------------------+
|                        React SPA (Frontend/)                      |
|  Landing -> Auth (JWT) -> Dashboard -> Setup -> Interview Room    |
|  Web Speech API (TTS reads questions / STT transcribes answers)   |
+---------------------------------+---------------------------------+
                                  | HTTPS + Bearer JWT
                                  v
+-------------------------------------------------------------------+
|                Spring Boot Modular Monolith (InterviewBackend/)   |
|                                                                   |
|  AuthController -> SessionController -> QuestionController        |
|                          |                      |                 |
|                HybridAiQuestionProvider   AnswerController        |
|                (Intro + Bank + Gemini)          |                 |
|                                                 v                 |
|  PostgreSQL (Flyway V1..V3) <--- DatabaseEvaluationJobWorker      |
|  users, sessions, questions,      |  (1 active job/session/tick)  |
|  answers, evaluation_jobs,        v                               |
|  answer_evaluations, reports   GeminiAnswerEvaluator              |
|                                (Interactions API + chat memory)   |
+-------------------------------------------------------------------+
```

### Candidate Journey

1. **Public Landing & Auth**: Visitors land on `/`, inspect features, and register (`/signup`) or log in (`/login`) to receive a stateless JWT token. All app routes beyond `/` require authentication.
2. **Dashboard Overview**: Authenticated candidates view real completion metrics, average & best scores, recent session summary card, interactive score progression chart, topic-wise performance bars, and recurring improvement tips.
3. **Interview Configuration (`/setup`)**: Candidates enter a target role, pick 1–10 topics (`Java`, `Spring Boot`, `React`, `JavaScript`, `SQL`, `Data Structures and Algorithms`, `System Design`, `Behavioral`, `HR`), choose `EASY` / `MEDIUM` / `HARD`, and set question count (`1–20`).
4. **Hybrid Question Generation**: The backend creates the session and generates questions starting with a realistic interviewer introduction ("Introduce yourself"), mixed with curated classic topic questions and dynamic AI-generated questions.
5. **Distraction-Free Interview Room (`/interview/:sessionId`)**:
   - Browser Text-to-Speech reads each question aloud (configurable speed & voice in `/settings`).
   - Browser Speech-to-Text captures spoken responses live while allowing candidates to pause, review, edit transcripts, or type manually if STT is unavailable.
   - Transcript drafts are persisted locally in `localStorage` with an idempotency key so browser refreshes do not lose work or create duplicate submissions.
6. **Durable Asynchronous Evaluation & Chat Memory**:
   - Submitting an answer records the transcript and enqueues a `PENDING` job in `evaluation_jobs`.
   - Background workers evaluate answers sequentially per interview session using Google Gemini's **Interactions API**, persisting `last_interaction_id` so the system prompt is sent only once per interview session.
7. **Report & Analytics (`/reports/:sessionId`, `/performance`)**: Once all answers are evaluated (or skipped), the session auto-finalizes into `COMPLETED` and computes an overall score, topic breakdown, strengths, weaknesses, and actionable recommendations.

---

## 2. Repository Structure

```text
AiInterview/
├── README.md                          # Full-stack documentation (this file)
├── Frontend/                          # React + Vite + Tailwind CSS SPA
│   ├── public/                        # Static icons & favicons
│   ├── src/
│   │   ├── app/                       # App shell, React Query/Auth providers, router
│   │   ├── components/                # Reusable UI primitives, layout sidebar, feedback states
│   │   ├── constants/                 # Topics, difficulties, voice & session status enums
│   │   ├── features/                  # Feature modules (landing, auth, dashboard, setup, session, history, performance, report, settings)
│   │   ├── hooks/                     # TanStack Query hooks & aggregated metrics
│   │   ├── services/                  # Axios HTTP client + API modules + browser TTS/STT services
│   │   ├── store/                     # Auth context, session recovery & draft persistence
│   │   ├── styles/                    # Mandatory light-theme CSS design tokens
│   │   ├── test/                      # Vitest + React Testing Library suites
│   │   └── utils/                     # Date, duration, score formatting & helpers
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
│
└── InterviewBackend/                  # Java 17 + Spring Boot 3.4 Modular Monolith
    ├── Dockerfile                     # Multi-stage Maven build + Temurin JRE 17 runtime
    ├── docker-compose.yml             # Local Postgres + backend compose setup
    ├── pom.xml                        # Dependencies (Web, JPA, Security, Flyway, Actuator, OpenAPI, Testcontainers)
    ├── .env.example
    └── src/
        ├── main/
        │   ├── java/com/getsetskilled/mockinterview/
        │   │   ├── auth/              # Registration, unique-email enforcement, BCrypt, JWT login
        │   │   ├── common/            # ApiResponse, GlobalExceptionHandler, JWT/RateLimit/Correlation filters, Micrometer metrics
        │   │   ├── config/            # AppProperties, SecurityConfig, RestClientConfig, AsyncConfig, OpenApiConfig
        │   │   ├── session/           # InterviewSession lifecycle & state transitions
        │   │   ├── question/          # HybridAiQuestionProvider, MockQuestionProvider, TopicNormalizer
        │   │   ├── answer/            # Idempotent answer submission & answer detail retrieval
        │   │   ├── evaluation/        # Durable evaluation_jobs worker, AnswerEvaluationProcessor, ScoringPolicy
        │   │   ├── integration/gemini/# GeminiAnswerEvaluator, GeminiQuestionGenerator, PromptTemplateLoader, PromptSanitizer
        │   │   └── report/            # InterviewReportService & report persistence
        │   └── resources/
        │       ├── application.yml    # Core configuration & env variable bindings
        │       ├── application-dev.yml
        │       ├── Prompt/            # Externalized .st prompt templates (evaluation & question generation)
        │       └── db/migration/      # Flyway migrations (V1..V3)
        └── test/                      # JUnit 5 + MockMvc + MockRestServiceServer + H2 integration tests
```

---

## 3. Frontend Architecture (`Frontend/`)

### Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | React 19 (JavaScript ES6+, no TypeScript) |
| Build Tool | Vite 8 |
| Styling | Tailwind CSS v4 + CSS custom properties (`src/styles/tokens.css`) |
| Routing | React Router v7 (`BrowserRouter`, lazy-loaded pages, route guards) |
| Server State | TanStack React Query v5 + Axios (`src/services/api/httpClient.js`) |
| Speech | Browser Web Speech API (`window.speechSynthesis` TTS & `SpeechRecognition` STT) |
| Icons | Lucide React |
| Testing & Lint | Vitest + React Testing Library + Oxlint |

### Routes & Access Control (`src/app/router.jsx`)

| Route | Access | Page Component | Purpose |
| --- | --- | --- | --- |
| `/` | Public | `LandingPage` | Marketing overview, how-it-works, benefits, FAQ |
| `/login` | Public-only (`PublicOnlyRoute`) | `LoginPage` | Email & password authentication; redirects if signed in |
| `/signup` | Public-only (`PublicOnlyRoute`) | `SignUpPage` | Account registration (username, email, phone, password) |
| `/dashboard` | Protected (`ProtectedRoute`) | `DashboardPage` | KPI stats, recent interview ring, spline score chart, topic bars, improvement tips |
| `/setup` | Protected (`ProtectedRoute`) | `InterviewSetupPage` | Target role, multi-topic cards, difficulty, question count |
| `/interview/:sessionId` | Protected (`ProtectedRoute`) | `InterviewWorkspacePage` | Distraction-free voice interview room (no sidebar) |
| `/history` | Protected (`ProtectedRoute`) | `InterviewHistoryPage` | Paginated history, status filter, resume or open report |
| `/performance` | Protected (`ProtectedRoute`) | `PerformancePage` | Overall readiness, score chart, topic mastery, evaluated reports list |
| `/reports/:sessionId` | Protected (`ProtectedRoute`) | `ReportPage` | Async progress polling + rubric breakdown + question-by-question feedback |
| `/settings` | Protected (`ProtectedRoute`) | `SettingsPage` | Account info, TTS voice/rate preferences, mic support badges |

### Voice Engine & Recovery (`src/features/voice-agent/`, `src/store/sessionRecovery.js`)

- **Voice State Machine (`voiceStateMachine.js`)**: Explicit transitions (`IDLE` → `SPEAKING` → `LISTENING` → `REVIEWING` → `PROCESSING` → `COMPLETED` / `ERROR`) prevent invalid actions such as submitting while the microphone is still active.
- **Graceful Manual Fallback**: If `SpeechRecognition` is unsupported in the user's browser or microphone permission is denied, the workspace switches cleanly to editable text input without blocking interview completion.
- **Crash/Refresh Safety**: Unsubmitted answer transcripts, duration timers, and generated UUID `idempotencyKey` values are saved per `(sessionId, questionId)` in `localStorage` and cleared only after backend acknowledgement.

### Frontend Environment Variables

| Variable | Default | Description |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `http://localhost:8080/api/v1` | Backend API base URL baked into the bundle at Vite build time (`npm run build`). Must end with `/api/v1`. |

---

## 4. Backend Architecture (`InterviewBackend/`)

### Tech Stack

| Layer | Technology |
| --- | --- |
| Runtime & Framework | Java 17+, Spring Boot 3.4.5 |
| Security | Spring Security (Stateless JWT + BCrypt password hashing + CORS + Rate Limit filter) |
| Persistence | PostgreSQL + Spring Data JPA (Hibernate 6 validate mode) + Flyway migrations |
| AI Integration | Google Gemini Interactions API (`/v1beta/interactions`, default `gemini-3.5-flash-lite`) via `RestClient` |
| Observability | Spring Boot Actuator (`/actuator/health`, liveness/readiness), Micrometer + Prometheus, correlation ID MDC logging |
| API Docs | Springdoc OpenAPI 3 (`/swagger-ui.html`, `/v3/api-docs`) |

### Evaluation Scoring Rubric (`EvaluationScoringPolicy`)

Every submitted answer is evaluated across 5 dimensions (`0–100`) and deterministically normalized into `overallScore` server-side using configured weights:

| Dimension | Default Weight | Config Key |
| --- | --- | --- |
| Technical Accuracy | `30%` | `EVAL_WEIGHT_TECHNICAL_ACCURACY` |
| Depth of Understanding | `20%` | `EVAL_WEIGHT_DEPTH` |
| Relevance | `20%` | `EVAL_WEIGHT_RELEVANCE` |
| Clarity | `15%` | `EVAL_WEIGHT_CLARITY` |
| Communication | `15%` | `EVAL_WEIGHT_COMMUNICATION` |

### Durable Job Queue (`DatabaseEvaluationJobWorker` & `AnswerEvaluationProcessor`)

- Submitting an answer writes `interview_answers` and `evaluation_jobs` (`status = PENDING`) in a single database transaction.
- `DatabaseEvaluationJobWorker` polls on a schedule (`EVAL_WORKER_POLL_INTERVAL_MS`, default `1500ms`), recovers stale locks (`EVAL_WORKER_STALE_LOCK_SECONDS`), and claims at most **one pending job per `sessionId` per tick** using `@Version` optimistic locking.
- Gemini HTTP calls execute **outside** database transactions so connections from HikariCP are never held idle during AI latency.
- Transient failures (HTTP 429, 5xx, timeouts) are retried with bounded exponential backoff; once all questions in a completed session finish evaluating, `InterviewReportService` computes and stores the `interview_reports` snapshot.

---

## 5. AI Question Generation, Chat Memory & Prompt Security

### Hybrid Question Strategy (`HybridAiQuestionProvider`)

1. **Question 1 — Realistic Opening (0 AI tokens)**: Every interview starts with an interviewer welcome greeting tailored to the candidate's `targetRole`, asking them to introduce themselves and highlight a project they are proud of (`MockQuestionProvider.createIntroQuestion`).
2. **Curated Common Bank (0 AI tokens)**: Roughly half of the remaining slots come from an enriched bank of essential, frequently asked questions across all 9 tracks (`MockQuestionProvider`).
3. **Dynamic AI Questions (1 compact batch call)**: Remaining slots are generated in a single schema-enforced batch call by `GeminiQuestionGenerator`, passing short 60-character `avoid` hints so AI questions never duplicate curated ones. Behavioral/HR questions are ordered toward the end of the session.
4. **Offline / Failure Fallback**: If `GEMINI_API_KEY` is blank or Gemini is temporarily unreachable (when `GEMINI_MOCK_FALLBACK_ENABLED=true`), remaining slots are filled smoothly from the curated question bank.

### Per-Session AI Chat Memory (Token Optimization)

- `InterviewSession` persists `last_interaction_id` (`VARCHAR(255)` added by `V3__add_session_ai_chat_memory.sql`).
- On the **first evaluated answer** of a session, `GeminiAnswerEvaluator` calls `POST /v1beta/interactions` with `system_instruction` (including the 5-axis rubric and speech-to-text phonetic tolerance rules) and saves the returned interaction `id`.
- On **questions 2..N** of the same session, `GeminiAnswerEvaluator` sends `previous_interaction_id` and **omits `system_instruction`**, reusing Google's server-side conversation state and cutting repeated system-prompt input tokens.
- If a prior interaction ID expires or returns HTTP `400`/`404`, `GeminiAnswerEvaluator` automatically recovers by starting a fresh interaction with `system_instruction`.
- **STT Phonetic Resilience**: `evaluation-system-prompt.st` instructs the evaluator not to penalize phonetic Speech-to-Text mishearings (e.g., `"traffic"` for `"transaction"`, `"cash"` for `"cache"`, `"sequel"` for `"SQL"`) when context makes the intended term clear, while still forbidding hallucinated credit.

### Externalized Prompt Templates & Injection Defense

All AI prompts live in `InterviewBackend/src/main/resources/Prompt/` as `.st` files:

| Template File | Purpose |
| --- | --- |
| `Prompt/evaluation-system-prompt.st` | Turn-1 evaluator persona, anti-injection rule, STT resilience, weighted rubric, JSON schema contract |
| `Prompt/evaluation-turn-prompt.st` | Per-answer evaluation payload wrapped inside a nonced transcript fence |
| `Prompt/question-gen-system-prompt.st` | Token-efficient interviewer question-generation system instruction & anti-injection directive |
| `Prompt/question-gen-user-prompt.st` | Compact role/topics/avoid payload wrapped inside a nonced user-data fence |

**Security Controls (`PromptTemplateLoader` & `PromptSanitizer`)**:
- `PromptTemplateLoader` renders templates using single-pass regex matching with `Matcher.quoteReplacement(...)`, preventing transcripts containing `$` or `{placeholder}` strings from triggering recursive substitution.
- `PromptSanitizer.sanitizeInline(...)` strips newlines, control/format characters, backticks, and `<` / `>` angle brackets from `targetRole`, `topic`, `evaluationCriteria`, and `avoid` snippets.
- `PromptSanitizer.sanitizeTranscript(...)` normalizes control chars and neutralizes angle-bracket / fence delimiters before wrapping transcripts inside an unpredictable 12-hex-character `SecureRandom` boundary (`[CANDIDATE_TRANSCRIPT_<boundaryId>_START] ... [CANDIDATE_TRANSCRIPT_<boundaryId>_END]`).

---

## 6. REST API Reference

All API routes are prefixed with `/api/v1` and return `ApiResponse<T>` (`{ success, data, timestamp, correlationId }`). Except for auth registration/login, health checks, and OpenAPI docs, all endpoints require `Authorization: Bearer <jwt>`.

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/v1/auth/register` | Register a user (`username`, unique `email`, `phoneNumber`, `password`) and return JWT |
| `POST` | `/api/v1/auth/login` | Authenticate with `email` and `password` and return JWT |
| `GET` | `/api/v1/auth/me` | Fetch authenticated user profile |
| `POST` | `/api/v1/sessions` | Create a new interview session with generated questions |
| `GET` | `/api/v1/sessions` | List user's sessions (`status` filter + Spring `Pageable`) |
| `GET` | `/api/v1/sessions/{sessionId}` | Get session metadata and current status |
| `POST` | `/api/v1/sessions/{sessionId}/start` | Transition `CREATED` → `IN_PROGRESS` |
| `POST` | `/api/v1/sessions/{sessionId}/complete` | Complete `IN_PROGRESS` session or trigger finalization |
| `POST` | `/api/v1/sessions/{sessionId}/cancel` | Cancel an active/unstarted session |
| `GET` | `/api/v1/sessions/{sessionId}/questions` | Paginated list of questions in session |
| `GET` | `/api/v1/sessions/{sessionId}/questions/current` | Fetch current unanswered question |
| `POST` | `/api/v1/sessions/{sessionId}/questions/{questionId}/skip` | Skip current question |
| `POST` | `/api/v1/sessions/{sessionId}/answers` | Submit answer transcript idempotently & enqueue evaluation job |
| `GET` | `/api/v1/sessions/{sessionId}/answers` | List submitted answers for session |
| `GET` | `/api/v1/sessions/{sessionId}/answers/{answerId}` | Get answer transcript + completed evaluation scores/feedback |
| `GET` | `/api/v1/sessions/{sessionId}/evaluation-status` | Poll asynchronous evaluation job counts and `reportReady` flag |
| `POST` | `/api/v1/sessions/{sessionId}/evaluate` | Enqueue missing evaluations or retry failed jobs |
| `GET` | `/api/v1/sessions/{sessionId}/report` | Fetch generated `InterviewReportResponse` |
| `GET` | `/actuator/health` | Health/readiness/liveness probe (`permitAll`) |
| `GET` | `/swagger-ui.html` | Interactive OpenAPI documentation |

---

## 7. Database Schema & Migrations

Flyway manages schema migrations automatically on startup (`ddl-auto: validate`):

- **`V1__init_schema.sql`**: Core tables (`interview_sessions`, `interview_questions`, `interview_answers`, `evaluation_jobs`, `answer_evaluations`, `interview_reports`) with unique constraints (`uq_answers_session_question`, `uq_answers_idempotency`) and worker polling indexes.
- **`V2__add_users_auth.sql`**: Adds `users` table with case-insensitive unique email index and auth credentials.
- **`V3__add_session_ai_chat_memory.sql`**: Adds `last_interaction_id VARCHAR(255)` to `interview_sessions` for Gemini Interactions API conversation chaining.

---

## 8. Local Development Setup

### Prerequisites
- **Java 17+** & **Maven 3.9+**
- **Node.js 20+** & **npm**
- **PostgreSQL 15+** (local or Docker)
- **Google Gemini API key** (optional for local offline testing with mock fallback)

### 1. Start PostgreSQL & Configure Backend

Create `InterviewBackend/.env` from `.env.example`:

```bash
cp InterviewBackend/.env.example InterviewBackend/.env
```

Update at minimum:
- `DB_URL=jdbc:postgresql://localhost:5432/mock_interview`
- `DB_USERNAME=postgres`
- `DB_PASSWORD=postgres`
- `GEMINI_API_KEY=<your-key>`
- `JWT_SECRET=<strong-32-plus-char-secret>`

Or run PostgreSQL via Docker Compose:

```bash
cd InterviewBackend
docker compose up -d postgres
```

Run the Spring Boot backend:

```bash
mvn -f InterviewBackend/pom.xml spring-boot:run -Dspring-boot.run.profiles=dev
```

Backend runs on `http://localhost:8080` (Swagger UI at `http://localhost:8080/swagger-ui.html`).

### 2. Run Frontend

```bash
cd Frontend
npm install
npm run dev
```

Frontend runs on `http://localhost:5173` and connects to `VITE_API_BASE_URL` (default `http://localhost:8080/api/v1`).

---

## 9. Docker & Production Deployment

### Frontend Deployment (Vercel / Netlify / Render Static)

- **Build command**: `npm run build` (root directory: `Frontend`)
- **Output directory**: `dist`
- **Required Env Var**:
  - `VITE_API_BASE_URL=https://<your-backend-domain>/api/v1` *(rebuild/redeploy after setting so Vite bakes it into the bundle)*
- **SPA Routing**: Configure rewrite `/* -> /index.html (200)` on your static host so direct navigation or browser refresh on `/dashboard`, `/setup`, or `/reports/:sessionId` resolves cleanly.
- **HTTPS**: Required in production so the browser Web Speech API grants microphone access.

### Backend Deployment via Docker (`InterviewBackend/Dockerfile`)

Build and run the container from `InterviewBackend/`:

```bash
cd InterviewBackend
docker build -t ai-mock-interview-backend .
docker run -p 8080:8080 --env-file .env ai-mock-interview-backend
```

#### Production Backend Environment Variables

| Variable | Required | Example / Recommended Value | Notes |
| --- | --- | --- | --- |
| `DB_URL` | Yes | `jdbc:postgresql://<host>:5432/<db>?sslmode=require` | Must use `jdbc:postgresql://` prefix (add `?sslmode=require` for cloud Postgres). |
| `DB_USERNAME` | Yes | `<db-user>` | Database user |
| `DB_PASSWORD` | Yes | `<db-password>` | Database password |
| `GEMINI_API_KEY` | Yes | `<gemini-api-key>` | Used for `GeminiQuestionGenerator` & `GeminiAnswerEvaluator` |
| `JWT_SECRET` | Yes | `<random-32+-char-string>` | Must override the dev secret |
| `CORS_ALLOWED_ORIGINS` | Yes | `https://<your-frontend-domain>` | Exact origin without trailing slash (comma-separated if multiple) |
| `SERVER_PORT` | Recommended | `8080` | Matches `Dockerfile` `EXPOSE 8080` and `HEALTHCHECK` |
| `GEMINI_MODEL` | Optional | `gemini-3.5-flash-lite` | Default model configured in `application.yml` |
| `GEMINI_MOCK_FALLBACK_ENABLED` | Optional | `true` / `false` | Set `false` if you want strict AI failure instead of local fallback |
| `ALLOW_DEFAULT_DEMO_CANDIDATE` | Optional | `false` | Keeps JWT auth strictly enforced |
| `DB_POOL_MAX_SIZE` / `DB_POOL_MIN_IDLE` | Recommended (free-tier DB) | `5` / `1` | Prevents exhausting limited managed Postgres connection slots |
| `SPRING_PROFILES_ACTIVE` | Optional | *(leave unset)* | Avoid `dev` in production so `DEBUG` logs stay disabled |

---

## 10. Testing & Verification

### Backend (`InterviewBackend`)

Runs JUnit 5, Spring Boot integration tests (H2 in PostgreSQL compatibility mode + Flyway `V1..V3`), `MockMvc` security/API tests, `MockRestServiceServer` Gemini HTTP contract tests, and prompt injection tests (without calling external APIs):

```bash
mvn -f InterviewBackend/pom.xml test
# Or full test + executable JAR build:
mvn -f InterviewBackend/pom.xml package
```

### Frontend (`Frontend`)

Runs Oxlint static checks, Vitest + React Testing Library component/integration tests, and production Vite bundle verification:

```bash
cd Frontend
npm run lint
npm test
npm run build
```
