package com.getsetskilled.mockinterview.evaluation.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "evaluation_jobs")
public class EvaluationJob {

    @Id
    @Column(name = "id", nullable = false, updatable = false)
    private UUID id;

    @Column(name = "session_id", nullable = false, updatable = false)
    private UUID sessionId;

    @Column(name = "answer_id", nullable = false, updatable = false, unique = true)
    private UUID answerId;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private EvaluationJobStatus status;

    @Column(name = "attempts", nullable = false)
    private int attempts;

    @Column(name = "max_attempts", nullable = false)
    private int maxAttempts;

    @Column(name = "next_attempt_at", nullable = false)
    private Instant nextAttemptAt;

    @Column(name = "last_error", length = 1000)
    private String lastError;

    @Column(name = "locked_at")
    private Instant lockedAt;

    @Column(name = "locked_by", length = 100)
    private String lockedBy;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Version
    @Column(name = "version", nullable = false)
    private long version;

    protected EvaluationJob() {}

    public EvaluationJob(UUID id, UUID sessionId, UUID answerId, int maxAttempts, Instant nextAttemptAt) {
        this.id = id;
        this.sessionId = sessionId;
        this.answerId = answerId;
        this.status = EvaluationJobStatus.PENDING;
        this.attempts = 0;
        this.maxAttempts = maxAttempts;
        this.nextAttemptAt = nextAttemptAt;
    }

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        this.updatedAt = Instant.now();
    }

    public void markProcessing(String workerId, Instant now) {
        this.status = EvaluationJobStatus.PROCESSING;
        this.attempts += 1;
        this.lockedAt = now;
        this.lockedBy = workerId;
    }

    public void markCompleted() {
        this.status = EvaluationJobStatus.COMPLETED;
        this.lockedAt = null;
        this.lockedBy = null;
        this.lastError = null;
    }

    public void scheduleRetry(String error, Instant nextAttemptAt) {
        this.status = EvaluationJobStatus.PENDING;
        this.lastError = truncate(error);
        this.nextAttemptAt = nextAttemptAt;
        this.lockedAt = null;
        this.lockedBy = null;
    }

    public void markFailed(String error) {
        this.status = EvaluationJobStatus.FAILED;
        this.lastError = truncate(error);
        this.lockedAt = null;
        this.lockedBy = null;
    }

    public void resetForManualRetry(Instant now) {
        this.status = EvaluationJobStatus.PENDING;
        this.attempts = 0;
        this.nextAttemptAt = now;
        this.lastError = null;
        this.lockedAt = null;
        this.lockedBy = null;
    }

    public boolean canRetry() {
        return this.attempts < this.maxAttempts;
    }

    private String truncate(String error) {
        if (error == null) {
            return null;
        }
        return error.length() > 1000 ? error.substring(0, 1000) : error;
    }

    public UUID getId() {
        return id;
    }

    public UUID getSessionId() {
        return sessionId;
    }

    public UUID getAnswerId() {
        return answerId;
    }

    public EvaluationJobStatus getStatus() {
        return status;
    }

    public int getAttempts() {
        return attempts;
    }

    public int getMaxAttempts() {
        return maxAttempts;
    }

    public Instant getNextAttemptAt() {
        return nextAttemptAt;
    }

    public String getLastError() {
        return lastError;
    }

    public Instant getLockedAt() {
        return lockedAt;
    }

    public String getLockedBy() {
        return lockedBy;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public long getVersion() {
        return version;
    }
}
