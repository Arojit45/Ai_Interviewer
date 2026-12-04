package com.getsetskilled.mockinterview.answer.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "interview_answers")
public class InterviewAnswer {

    @Id
    @Column(name = "id", nullable = false, updatable = false)
    private UUID id;

    @Column(name = "session_id", nullable = false, updatable = false)
    private UUID sessionId;

    @Column(name = "question_id", nullable = false, updatable = false)
    private UUID questionId;

    @Column(name = "transcript", columnDefinition = "TEXT")
    private String transcript;

    @Column(name = "answer_duration_seconds")
    private Integer answerDurationSeconds;

    @Column(name = "submitted_at", nullable = false, updatable = false)
    private Instant submittedAt;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private AnswerStatus status;

    @Column(name = "idempotency_key", nullable = false, length = 128, updatable = false)
    private String idempotencyKey;

    protected InterviewAnswer() {}

    public static InterviewAnswer submitted(
            UUID id,
            UUID sessionId,
            UUID questionId,
            String transcript,
            Integer answerDurationSeconds,
            Instant submittedAt,
            String idempotencyKey
    ) {
        InterviewAnswer answer = new InterviewAnswer();
        answer.id = id;
        answer.sessionId = sessionId;
        answer.questionId = questionId;
        answer.transcript = transcript;
        answer.answerDurationSeconds = answerDurationSeconds;
        answer.submittedAt = submittedAt;
        answer.status = AnswerStatus.SUBMITTED;
        answer.idempotencyKey = idempotencyKey;
        return answer;
    }

    public static InterviewAnswer skipped(
            UUID id,
            UUID sessionId,
            UUID questionId,
            Instant submittedAt,
            String idempotencyKey
    ) {
        InterviewAnswer answer = new InterviewAnswer();
        answer.id = id;
        answer.sessionId = sessionId;
        answer.questionId = questionId;
        answer.transcript = null;
        answer.answerDurationSeconds = 0;
        answer.submittedAt = submittedAt;
        answer.status = AnswerStatus.SKIPPED;
        answer.idempotencyKey = idempotencyKey;
        return answer;
    }

    public UUID getId() {
        return id;
    }

    public UUID getSessionId() {
        return sessionId;
    }

    public UUID getQuestionId() {
        return questionId;
    }

    public String getTranscript() {
        return transcript;
    }

    public Integer getAnswerDurationSeconds() {
        return answerDurationSeconds;
    }

    public Instant getSubmittedAt() {
        return submittedAt;
    }

    public AnswerStatus getStatus() {
        return status;
    }

    public String getIdempotencyKey() {
        return idempotencyKey;
    }
}
