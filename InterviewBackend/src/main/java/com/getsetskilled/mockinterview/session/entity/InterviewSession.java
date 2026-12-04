package com.getsetskilled.mockinterview.session.entity;

import com.getsetskilled.mockinterview.infrastructure.persistence.StringListJsonConverter;
import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "interview_sessions")
public class InterviewSession {

    @Id
    @Column(name = "id", nullable = false, updatable = false)
    private UUID id;

    @Column(name = "candidate_id", nullable = false, length = 100)
    private String candidateId;

    @Convert(converter = StringListJsonConverter.class)
    @Column(name = "selected_topics", nullable = false, columnDefinition = "TEXT")
    private List<String> selectedTopics = new ArrayList<>();

    @Column(name = "target_role", nullable = false, length = 120)
    private String targetRole;

    @Enumerated(EnumType.STRING)
    @Column(name = "difficulty", nullable = false, length = 20)
    private DifficultyLevel difficulty;

    @Column(name = "total_questions", nullable = false)
    private int totalQuestions;

    @Column(name = "current_question_index", nullable = false)
    private int currentQuestionIndex;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 32)
    private SessionStatus status;

    @Column(name = "started_at")
    private Instant startedAt;

    @Column(name = "completed_at")
    private Instant completedAt;

    @Column(name = "last_interaction_id", length = 255)
    private String lastInteractionId;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Version
    @Column(name = "version", nullable = false)
    private long version;

    protected InterviewSession() {}

    public InterviewSession(
            UUID id,
            String candidateId,
            List<String> selectedTopics,
            String targetRole,
            DifficultyLevel difficulty,
            int totalQuestions
    ) {
        this.id = id;
        this.candidateId = candidateId;
        this.selectedTopics = selectedTopics == null ? new ArrayList<>() : new ArrayList<>(selectedTopics);
        this.targetRole = targetRole;
        this.difficulty = difficulty;
        this.totalQuestions = totalQuestions;
        this.currentQuestionIndex = 0;
        this.status = SessionStatus.CREATED;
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

    public void start(Instant now) {
        SessionStateMachine.assertTransition(this.status, SessionStatus.IN_PROGRESS);
        this.status = SessionStatus.IN_PROGRESS;
        this.startedAt = now;
    }

    public void markEvaluationPending() {
        SessionStateMachine.assertTransition(this.status, SessionStatus.EVALUATION_PENDING);
        this.status = SessionStatus.EVALUATION_PENDING;
    }

    public void complete(Instant now) {
        SessionStateMachine.assertTransition(this.status, SessionStatus.COMPLETED);
        this.status = SessionStatus.COMPLETED;
        this.completedAt = now;
    }

    public void cancel() {
        SessionStateMachine.assertTransition(this.status, SessionStatus.CANCELLED);
        this.status = SessionStatus.CANCELLED;
    }

    public void fail() {
        SessionStateMachine.assertTransition(this.status, SessionStatus.FAILED);
        this.status = SessionStatus.FAILED;
    }

    public void advanceQuestionIndex() {
        this.currentQuestionIndex += 1;
    }

    public boolean hasRemainingQuestions() {
        return this.currentQuestionIndex < this.totalQuestions;
    }

    public UUID getId() {
        return id;
    }

    public String getCandidateId() {
        return candidateId;
    }

    public List<String> getSelectedTopics() {
        return List.copyOf(selectedTopics);
    }

    public String getTargetRole() {
        return targetRole;
    }

    public DifficultyLevel getDifficulty() {
        return difficulty;
    }

    public int getTotalQuestions() {
        return totalQuestions;
    }

    public int getCurrentQuestionIndex() {
        return currentQuestionIndex;
    }

    public SessionStatus getStatus() {
        return status;
    }

    public Instant getStartedAt() {
        return startedAt;
    }

    public Instant getCompletedAt() {
        return completedAt;
    }

    public String getLastInteractionId() {
        return lastInteractionId;
    }

    public void updateLastInteractionId(String lastInteractionId) {
        this.lastInteractionId = lastInteractionId;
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
