-- Initial normalized schema for AI Voice Mock Interview Backend
-- Designed for PostgreSQL (UTC timestamps, UUID primary keys, optimistic locking, durable evaluation jobs)

CREATE TABLE interview_sessions (
    id UUID PRIMARY KEY,
    candidate_id VARCHAR(100) NOT NULL,
    selected_topics TEXT NOT NULL,
    target_role VARCHAR(120) NOT NULL,
    difficulty VARCHAR(20) NOT NULL,
    total_questions INTEGER NOT NULL,
    current_question_index INTEGER NOT NULL DEFAULT 0,
    status VARCHAR(32) NOT NULL,
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    version BIGINT NOT NULL DEFAULT 0
);

CREATE INDEX idx_sessions_candidate_created ON interview_sessions (candidate_id, created_at);
CREATE INDEX idx_sessions_candidate_status ON interview_sessions (candidate_id, status);
CREATE INDEX idx_sessions_status ON interview_sessions (status);

CREATE TABLE interview_questions (
    id UUID PRIMARY KEY,
    session_id UUID NOT NULL REFERENCES interview_sessions (id) ON DELETE CASCADE,
    question_text TEXT NOT NULL,
    category VARCHAR(40) NOT NULL,
    topic VARCHAR(80) NOT NULL,
    difficulty VARCHAR(20) NOT NULL,
    question_order INTEGER NOT NULL,
    evaluation_criteria TEXT,
    provider_name VARCHAR(60) NOT NULL,
    provider_metadata TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_questions_session_order UNIQUE (session_id, question_order)
);

CREATE INDEX idx_questions_session_order ON interview_questions (session_id, question_order);

CREATE TABLE interview_answers (
    id UUID PRIMARY KEY,
    session_id UUID NOT NULL REFERENCES interview_sessions (id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES interview_questions (id) ON DELETE CASCADE,
    transcript TEXT,
    answer_duration_seconds INTEGER,
    submitted_at TIMESTAMP WITH TIME ZONE NOT NULL,
    status VARCHAR(20) NOT NULL,
    idempotency_key VARCHAR(128) NOT NULL,
    CONSTRAINT uq_answers_session_question UNIQUE (session_id, question_id),
    CONSTRAINT uq_answers_session_idempotency UNIQUE (session_id, idempotency_key)
);

CREATE INDEX idx_answers_session_submitted ON interview_answers (session_id, submitted_at);
CREATE INDEX idx_answers_question_id ON interview_answers (question_id);

CREATE TABLE answer_evaluations (
    id UUID PRIMARY KEY,
    answer_id UUID NOT NULL REFERENCES interview_answers (id) ON DELETE CASCADE,
    technical_accuracy_score INTEGER NOT NULL,
    depth_score INTEGER NOT NULL,
    relevance_score INTEGER NOT NULL,
    clarity_score INTEGER NOT NULL,
    communication_score INTEGER NOT NULL,
    overall_score INTEGER NOT NULL,
    strengths TEXT NOT NULL,
    weaknesses TEXT NOT NULL,
    feedback TEXT NOT NULL,
    suggestions TEXT NOT NULL,
    status VARCHAR(20) NOT NULL,
    evaluator_provider VARCHAR(60) NOT NULL,
    evaluated_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_evaluations_answer UNIQUE (answer_id)
);

CREATE INDEX idx_evaluations_status ON answer_evaluations (status);

CREATE TABLE interview_reports (
    id UUID PRIMARY KEY,
    session_id UUID NOT NULL REFERENCES interview_sessions (id) ON DELETE CASCADE,
    overall_score INTEGER NOT NULL,
    overall_summary TEXT NOT NULL,
    strengths TEXT NOT NULL,
    improvement_areas TEXT NOT NULL,
    recommendations TEXT NOT NULL,
    topic_breakdown TEXT NOT NULL,
    generated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_reports_session UNIQUE (session_id)
);

CREATE INDEX idx_reports_session_id ON interview_reports (session_id);

CREATE TABLE evaluation_jobs (
    id UUID PRIMARY KEY,
    session_id UUID NOT NULL REFERENCES interview_sessions (id) ON DELETE CASCADE,
    answer_id UUID NOT NULL REFERENCES interview_answers (id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    max_attempts INTEGER NOT NULL DEFAULT 3,
    next_attempt_at TIMESTAMP WITH TIME ZONE NOT NULL,
    last_error VARCHAR(1000),
    locked_at TIMESTAMP WITH TIME ZONE,
    locked_by VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    version BIGINT NOT NULL DEFAULT 0,
    CONSTRAINT uq_eval_jobs_answer UNIQUE (answer_id)
);

CREATE INDEX idx_eval_jobs_status_next_attempt ON evaluation_jobs (status, next_attempt_at);
CREATE INDEX idx_eval_jobs_session_status ON evaluation_jobs (session_id, status);
