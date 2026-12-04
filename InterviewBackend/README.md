# AI Voice Mock Interview Backend

Production-minded Spring Boot modular monolith backend for an AI-powered voice mock interview platform.

Candidates configure technical and behavioral interviews, receive questions sequentially, submit Speech-to-Text answer transcripts idempotently, undergo asynchronous structured evaluation via Google Gemini (with a deterministic local fallback when no API key is configured), and receive an aggregated performance report.

---

## 1. Architecture Overview

The backend is structured as a **feature-oriented modular monolith** built with Java 17+, Spring Boot 3.4, Spring Data JPA, Flyway, PostgreSQL, Spring Security, Actuator, Micrometer, and OpenAPI 3.

Key architectural properties:
- **Stateless API tier**: No session or interview state is held in JVM memory. All state lives in PostgreSQL so horizontal scaling across multiple instances is safe.
- **Strict module isolation**: Controllers delegate exclusively to services; services own transactions and domain invariants; external integrations (`integration/gemini`, `question/provider`) sit behind clean abstractions.
- **Durable asynchronous evaluation**: Submitted answer transcripts are persisted transactionally together with a PostgreSQL-backed `evaluation_jobs` record. A bounded worker pool claims jobs via `@Version` optimistic locking, calls Gemini outside any database transaction, retries transient failures with bounded exponential backoff, and recovers stale locks after restarts.
- **Queue boundary portability**: `EvaluationJobDispatcher` decouples answer submission from the `DatabaseEvaluationJobWorker`, allowing RabbitMQ or another broker to be introduced later without altering `AnswerEvaluationProcessor`.

---

## 2. Package Structure

```text
InterviewBackend/
├── Dockerfile
├── docker-compose.yml
├── pom.xml
├── .env.example
├── .gitignore
├── README.md
└── src/
    ├── main/
    │   ├── java/com/getsetskilled/mockinterview/
    │   │   ├── MockInterviewApplication.java      # Entry point, UTC timezone & scheduling
    │   │   ├── config/                            # AppProperties, SecurityConfig, AsyncConfig, OpenAPI, RestClient
    │   │   ├── common/
    │   │   │   ├── exception/                     # Domain exceptions & GlobalExceptionHandler
    │   │   │   ├── observability/                 # Micrometer InterviewMetrics
    │   │   │   ├── response/                      # ApiResponse, PagedResponse, ApiErrorResponse
    │   │   │   ├── security/                      # CorrelationIdFilter, CandidateAuthFilter, RateLimitFilter
    │   │   │   └── util/                          # LogSanitizer (prevents leaking secrets/transcripts)
    │   │   ├── infrastructure/persistence/        # JPA AttributeConverters
    │   │   ├── session/                           # Session lifecycle, state machine, CRUD & ownership
    │   │   ├── question/                          # Question retrieval, skipping & QuestionProvider adapters
    │   │   ├── answer/                            # Idempotent transcript persistence & answer queries
    │   │   ├── evaluation/                        # Scoring policy, durable job queue & worker
    │   │   ├── integration/gemini/                # Gemini REST client, prompt, JSON validation & mock fallback
    │   │   └── report/                            # Aggregated performance report generation
    │   └── resources/
    │       ├── application.yml                    # Production-safe defaults (PostgreSQL + Flyway)
    │       ├── application-dev.yml                # Dev overrides
    │       ├── application-local.yml              # Zero-dependency H2 PostgreSQL-mode profile
    │       └── db/migration/
    │           └── V1__init_schema.sql            # Normalized PostgreSQL DDL
    └── test/
        ├── java/com/getsetskilled/mockinterview/  # Unit, concurrency, MockMvc, Flyway & Testcontainers tests
        └── resources/application-test.yml
```

---

## 3. Database ER Diagram

```mermaid
erDiagram
    INTERVIEW_SESSIONS ||--o{ INTERVIEW_QUESTIONS : contains
    INTERVIEW_SESSIONS ||--o{ INTERVIEW_ANSWERS : receives
    INTERVIEW_SESSIONS ||--o| INTERVIEW_REPORTS : summarizes
    INTERVIEW_QUESTIONS ||--o| INTERVIEW_ANSWERS : answered_by
    INTERVIEW_ANSWERS ||--o| ANSWER_EVALUATIONS : evaluated_by
    INTERVIEW_ANSWERS ||--o| EVALUATION_JOBS : queued_via

    INTERVIEW_SESSIONS {
        uuid id PK
        varchar candidate_id
        text selected_topics
        varchar target_role
        varchar difficulty
        int total_questions
        int current_question_index
        varchar status
        timestamptz started_at
        timestamptz completed_at
        timestamptz created_at
        timestamptz updated_at
        bigint version
    }

    INTERVIEW_QUESTIONS {
        uuid id PK
        uuid session_id FK
        text question_text
        varchar category
        varchar topic
        varchar difficulty
        int question_order
        text evaluation_criteria
        varchar provider_name
        text provider_metadata
        timestamptz created_at
    }

    INTERVIEW_ANSWERS {
        uuid id PK
        uuid session_id FK
        uuid question_id FK
        text transcript
        int answer_duration_seconds
        timestamptz submitted_at
        varchar status
        varchar idempotency_key
    }

    ANSWER_EVALUATIONS {
        uuid id PK
        uuid answer_id FK
        int technical_accuracy_score
        int depth_score
        int relevance_score
        int clarity_score
        int communication_score
        int overall_score
        text strengths
        text weaknesses
        text feedback
        text suggestions
        varchar status
        varchar evaluator_provider
        timestamptz evaluated_at
    }

    EVALUATION_JOBS {
        uuid id PK
        uuid session_id FK
        uuid answer_id FK
        varchar status
        int attempts
        int max_attempts
        timestamptz next_attempt_at
        varchar last_error
        timestamptz locked_at
        varchar locked_by
        bigint version
    }

    INTERVIEW_REPORTS {
        uuid id PK
        uuid session_id FK
        int overall_score
        text overall_summary
        text strengths
        text improvement_areas
        text recommendations
        text topic_breakdown
        timestamptz generated_at
    }
```

---

## 4. Session State Machine

```mermaid
stateDiagram-v2
    [*] --> CREATED: Create Session
    CREATED --> IN_PROGRESS: POST /start
    CREATED --> CANCELLED: POST /cancel
    CREATED --> FAILED: Initialization Error

    IN_PROGRESS --> EVALUATION_PENDING: Last question answered or /complete with open jobs
    IN_PROGRESS --> COMPLETED: Last question skipped / /complete with all jobs finished
    IN_PROGRESS --> CANCELLED: POST /cancel
    IN_PROGRESS --> FAILED: All submitted evaluations permanently failed

    EVALUATION_PENDING --> COMPLETED: All evaluation jobs finished (Report generated)
    EVALUATION_PENDING --> CANCELLED: POST /cancel
    EVALUATION_PENDING --> FAILED: All evaluation jobs permanently failed

    FAILED --> EVALUATION_PENDING: POST /evaluate (Retry failed jobs)

    COMPLETED --> [*]
    CANCELLED --> [*]
```

Business invariants enforced in the service layer:
- A session cannot be started twice.
- A `COMPLETED` or `CANCELLED` session is terminal and cannot accept answers, skips, or resumption.
- Questions must be answered or skipped strictly in sequence (`questionOrder == currentQuestionIndex + 1`).
- Duplicate answer submissions using the same `(sessionId, idempotencyKey)` return the original record idempotently (`200 OK`).
- Attempting to answer an already-answered or skipped question with a different key returns `409 Conflict`.
- Every `/api/v1/sessions/**` request verifies candidate ownership (`403 Forbidden` if owned by another candidate).

---

## 5. API Documentation

Interactive Swagger UI is served at `/swagger-ui.html` and OpenAPI JSON at `/v3/api-docs`.

### Identity & Common Headers
- `X-Candidate-Id`: Candidate identifier header required on `/api/v1/**` (in `dev` or `local` profiles, `allow-default-demo-candidate=true` falls back to `demo-candidate` if omitted; in default/production mode, missing header returns `401 Unauthorized`).
- `X-Correlation-Id`: Optional request correlation ID echoed back and included in logs & error payloads.

### Endpoints

| Group | Method | Path | Description | Status |
|---|---|---|---|---|
| Session | `POST` | `/api/v1/sessions` | Create interview session & generate questions | `201` |
| Session | `GET` | `/api/v1/sessions/{sessionId}` | Get session details | `200` |
| Session | `GET` | `/api/v1/sessions` | List candidate sessions (paginated, optional `status`) | `200` |
| Session | `POST` | `/api/v1/sessions/{sessionId}/start` | Transition `CREATED` -> `IN_PROGRESS` | `200` |
| Session | `POST` | `/api/v1/sessions/{sessionId}/complete` | Complete session / transition to `EVALUATION_PENDING` | `200` |
| Session | `POST` | `/api/v1/sessions/{sessionId}/cancel` | Cancel session | `200` |
| Question | `GET` | `/api/v1/sessions/{sessionId}/questions` | List session questions (paginated) | `200` |
| Question | `GET` | `/api/v1/sessions/{sessionId}/questions/current` | Get current unanswered question | `200` |
| Question | `POST` | `/api/v1/sessions/{sessionId}/questions/{questionId}/skip` | Skip current question (`SKIPPED`) | `200` |
| Answer | `POST` | `/api/v1/sessions/{sessionId}/answers` | Submit transcript idempotently & enqueue evaluation | `201` / `200` |
| Answer | `GET` | `/api/v1/sessions/{sessionId}/answers` | List answers (paginated) | `200` |
| Answer | `GET` | `/api/v1/sessions/{sessionId}/answers/{answerId}` | Get answer detail + evaluation if completed | `200` |
| Evaluation | `GET` | `/api/v1/sessions/{sessionId}/evaluation-status` | Poll job counts & per-job status | `200` |
| Evaluation | `POST` | `/api/v1/sessions/{sessionId}/evaluate` | Queue missing or retry failed jobs | `202` |
| Report | `GET` | `/api/v1/sessions/{sessionId}/report` | Retrieve structured report once `COMPLETED` | `200` |
| Health | `GET` | `/actuator/health` | Overall health status | `200` |
| Health | `GET` | `/actuator/health/readiness` | Database + readiness probe | `200` |
| Health | `GET` | `/actuator/health/liveness` | Liveness probe | `200` |

### Scoring Weights (Centralized & Configurable)
`overallScore` is recomputed server-side from Gemini's dimension scores (0–100):
- Technical Accuracy: `30%`
- Depth of Understanding: `20%`
- Relevance: `20%`
- Clarity: `15%`
- Communication: `15%`

---

## 6. Environment Variables

Copy `.env.example` to `.env` (never commit `.env`):

| Variable | Default | Description |
|---|---|---|
| `SERVER_PORT` | `8080` | HTTP port |
| `SPRING_PROFILES_ACTIVE` | `dev` | Active Spring profile (`dev`, `local`, or default prod) |
| `DB_URL` | `jdbc:postgresql://localhost:5432/mock_interview` | PostgreSQL JDBC URL |
| `DB_USERNAME` | `postgres` | Database username |
| `DB_PASSWORD` | `postgres` | Database password |
| `DB_POOL_MAX_SIZE` | `20` | HikariCP max pool size |
| `DB_POOL_MIN_IDLE` | `5` | HikariCP min idle connections |
| `GEMINI_API_KEY` | *(empty)* | Google Gemini API key (backend-only) |
| `GEMINI_MODEL` | `gemini-2.0-flash` | Gemini model ID |
| `GEMINI_TIMEOUT_SECONDS` | `20` | HTTP read timeout for Gemini requests |
| `GEMINI_MOCK_FALLBACK_ENABLED` | `true` | Enables `MockAnswerEvaluator` when `GEMINI_API_KEY` is blank |
| `GEMINI_MAX_CONCURRENT_REQUESTS` | `4` | Semaphore limit for concurrent Gemini API calls |
| `MARGDARSHAK_ENABLED` | `false` | Keeps `MargdarshakQuestionProvider` disabled (no public API) |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173,http://localhost:3000` | Allowed frontend origins |
| `ALLOW_DEFAULT_DEMO_CANDIDATE` | `false` (`true` in `dev`/`local`) | Allows requests without `X-Candidate-Id` using `DEFAULT_DEMO_CANDIDATE_ID` |
| `RATE_LIMIT_ENABLED` | `true` | Enables per-candidate/IP API rate limiter |
| `RATE_LIMIT_RPM` | `120` | Max `/api/**` requests per minute |
| `EVAL_WORKER_ENABLED` | `true` | Enables background evaluation poller |
| `EVAL_WORKER_CONCURRENCY` | `4` | Worker thread pool size |

---

## 7. Local Setup & Running the Application

### Prerequisites
- Java 17+ (verified with JDK 23.0.1)
- Maven 3.9+
- PostgreSQL 16 (or Docker, or use the `local` H2 PostgreSQL-mode profile)

### Option A: Run with PostgreSQL (`dev` profile)
```powershell
cd InterviewBackend
$env:DB_URL="jdbc:postgresql://localhost:5432/mock_interview"
$env:DB_USERNAME="postgres"
$env:DB_PASSWORD="postgres"
$env:GEMINI_API_KEY="your-real-key"
mvn spring-boot:run "-Dspring-boot.run.profiles=dev"
```

### Option B: Run locally without PostgreSQL (`local` H2 PostgreSQL-mode profile)
```powershell
cd InterviewBackend
mvn spring-boot:run "-Dspring-boot.run.profiles=local"
```

---

## 8. Docker Deployment

```powershell
cd InterviewBackend
cp .env.example .env
# Edit .env with your GEMINI_API_KEY and DB credentials
docker compose up --build -d
```

Check health:
```powershell
curl http://localhost:8080/actuator/health/readiness
```

Production deployment notes:
- Always run with `ALLOW_DEFAULT_DEMO_CANDIDATE=false` and `GEMINI_MOCK_FALLBACK_ENABLED=false` when deploying with real Gemini keys and an upstream API gateway/JWT authorizer injecting `X-Candidate-Id`.
- Graceful shutdown is enabled (`server.shutdown=graceful`, `30s` phase timeout) and the evaluation executor waits for in-flight jobs to drain.

---

## 9. Testing Instructions

All automated tests run deterministically without making real Gemini API calls:
```powershell
cd InterviewBackend
mvn test
```

Test coverage includes:
- `SessionStateMachineTest`: valid and invalid state transitions
- `MockQuestionProviderTest`: all 9 topics, deduplication, validation
- `EvaluationScoringPolicyTest`: centralized weighted scoring and boundary checks
- `GeminiAnswerEvaluatorTest`: `MockRestServiceServer` tests for valid JSON, markdown-fenced JSON, malformed JSON, invalid score ranges, HTTP 429/503 transient classification, and HTTP 401 permanent classification
- `AnswerEvaluationProcessorTest`: happy path, idempotency guard, transient backoff retry, permanent failure, and report generation
- `SessionLifecycleAndConcurrencyTest`: lifecycle transitions, duplicate/idempotent submission, question skipping, ownership checks, and multi-threaded concurrent submission race test
- `InterviewApiIntegrationTest`: full MockMvc REST flow, validation errors, `401`/`403` security checks, pagination, Actuator probes, and OpenAPI schema verification
- `RateLimitTest`: `429 Too Many Requests` enforcement
- `RepositoryIntegrationTest`: Flyway schema + DB unique constraints + stale job recovery
- `PostgresTestcontainersIntegrationTest`: real PostgreSQL container test (`@Testcontainers(disabledWithoutDocker = true)`)

---

## 10. Known Limitations

1. **MargdarshakAI Integration**: No publicly documented external API exists for MargdarshakAI question generation. `MockQuestionProvider` supplies a curated 43-question bank across all 9 required topics, while `MargdarshakQuestionProvider` remains an isolated, disabled-by-default stub.
2. **Gemini Fallback in Local Dev**: When `GEMINI_API_KEY` is omitted and `GEMINI_MOCK_FALLBACK_ENABLED=true`, `MockAnswerEvaluator` produces heuristic scores clearly tagged with `[Mock Evaluator - GEMINI_API_KEY not configured]` so local testing works without an API key.
3. **Demo Identity Strategy**: Uses `X-Candidate-Id` header behind `CandidateIdentityResolver` as a clean, replaceable authorization boundary rather than full OAuth2/JWT user management.
4. **Single-Node Rate Limiter**: `RateLimitFilter` uses an in-memory per-instance window counter; multi-instance horizontal deployments should enforce global rate limits at an API gateway or distributed store.
