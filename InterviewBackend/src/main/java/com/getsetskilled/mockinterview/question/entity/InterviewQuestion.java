package com.getsetskilled.mockinterview.question.entity;

import com.getsetskilled.mockinterview.session.entity.DifficultyLevel;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "interview_questions")
public class InterviewQuestion {

    @Id
    @Column(name = "id", nullable = false, updatable = false)
    private UUID id;

    @Column(name = "session_id", nullable = false, updatable = false)
    private UUID sessionId;

    @Column(name = "question_text", nullable = false, columnDefinition = "TEXT")
    private String questionText;

    @Enumerated(EnumType.STRING)
    @Column(name = "category", nullable = false, length = 40)
    private QuestionCategory category;

    @Column(name = "topic", nullable = false, length = 80)
    private String topic;

    @Enumerated(EnumType.STRING)
    @Column(name = "difficulty", nullable = false, length = 20)
    private DifficultyLevel difficulty;

    @Column(name = "question_order", nullable = false)
    private int questionOrder;

    @Column(name = "evaluation_criteria", columnDefinition = "TEXT")
    private String evaluationCriteria;

    @Column(name = "provider_name", nullable = false, length = 60)
    private String providerName;

    @Column(name = "provider_metadata", columnDefinition = "TEXT")
    private String providerMetadata;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected InterviewQuestion() {}

    public InterviewQuestion(
            UUID id,
            UUID sessionId,
            String questionText,
            QuestionCategory category,
            String topic,
            DifficultyLevel difficulty,
            int questionOrder,
            String evaluationCriteria,
            String providerName,
            String providerMetadata
    ) {
        this.id = id;
        this.sessionId = sessionId;
        this.questionText = questionText;
        this.category = category;
        this.topic = topic;
        this.difficulty = difficulty;
        this.questionOrder = questionOrder;
        this.evaluationCriteria = evaluationCriteria;
        this.providerName = providerName;
        this.providerMetadata = providerMetadata;
    }

    @PrePersist
    void onCreate() {
        this.createdAt = Instant.now();
    }

    public UUID getId() {
        return id;
    }

    public UUID getSessionId() {
        return sessionId;
    }

    public String getQuestionText() {
        return questionText;
    }

    public QuestionCategory getCategory() {
        return category;
    }

    public String getTopic() {
        return topic;
    }

    public DifficultyLevel getDifficulty() {
        return difficulty;
    }

    public int getQuestionOrder() {
        return questionOrder;
    }

    public String getEvaluationCriteria() {
        return evaluationCriteria;
    }

    public String getProviderName() {
        return providerName;
    }

    public String getProviderMetadata() {
        return providerMetadata;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
