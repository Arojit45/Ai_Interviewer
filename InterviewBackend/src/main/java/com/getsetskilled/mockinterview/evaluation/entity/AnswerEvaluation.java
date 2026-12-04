package com.getsetskilled.mockinterview.evaluation.entity;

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
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "answer_evaluations")
public class AnswerEvaluation {

    @Id
    @Column(name = "id", nullable = false, updatable = false)
    private UUID id;

    @Column(name = "answer_id", nullable = false, updatable = false, unique = true)
    private UUID answerId;

    @Column(name = "technical_accuracy_score", nullable = false)
    private int technicalAccuracyScore;

    @Column(name = "depth_score", nullable = false)
    private int depthScore;

    @Column(name = "relevance_score", nullable = false)
    private int relevanceScore;

    @Column(name = "clarity_score", nullable = false)
    private int clarityScore;

    @Column(name = "communication_score", nullable = false)
    private int communicationScore;

    @Column(name = "overall_score", nullable = false)
    private int overallScore;

    @Convert(converter = StringListJsonConverter.class)
    @Column(name = "strengths", nullable = false, columnDefinition = "TEXT")
    private List<String> strengths = new ArrayList<>();

    @Convert(converter = StringListJsonConverter.class)
    @Column(name = "weaknesses", nullable = false, columnDefinition = "TEXT")
    private List<String> weaknesses = new ArrayList<>();

    @Column(name = "feedback", nullable = false, columnDefinition = "TEXT")
    private String feedback;

    @Convert(converter = StringListJsonConverter.class)
    @Column(name = "suggestions", nullable = false, columnDefinition = "TEXT")
    private List<String> suggestions = new ArrayList<>();

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private EvaluationStatus status;

    @Column(name = "evaluator_provider", nullable = false, length = 60)
    private String evaluatorProvider;

    @Column(name = "evaluated_at")
    private Instant evaluatedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected AnswerEvaluation() {}

    public AnswerEvaluation(
            UUID id,
            UUID answerId,
            int technicalAccuracyScore,
            int depthScore,
            int relevanceScore,
            int clarityScore,
            int communicationScore,
            int overallScore,
            List<String> strengths,
            List<String> weaknesses,
            String feedback,
            List<String> suggestions,
            EvaluationStatus status,
            String evaluatorProvider,
            Instant evaluatedAt
    ) {
        this.id = id;
        this.answerId = answerId;
        this.technicalAccuracyScore = technicalAccuracyScore;
        this.depthScore = depthScore;
        this.relevanceScore = relevanceScore;
        this.clarityScore = clarityScore;
        this.communicationScore = communicationScore;
        this.overallScore = overallScore;
        this.strengths = strengths == null ? List.of() : List.copyOf(strengths);
        this.weaknesses = weaknesses == null ? List.of() : List.copyOf(weaknesses);
        this.feedback = feedback;
        this.suggestions = suggestions == null ? List.of() : List.copyOf(suggestions);
        this.status = status;
        this.evaluatorProvider = evaluatorProvider;
        this.evaluatedAt = evaluatedAt;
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

    public UUID getId() {
        return id;
    }

    public UUID getAnswerId() {
        return answerId;
    }

    public int getTechnicalAccuracyScore() {
        return technicalAccuracyScore;
    }

    public int getDepthScore() {
        return depthScore;
    }

    public int getRelevanceScore() {
        return relevanceScore;
    }

    public int getClarityScore() {
        return clarityScore;
    }

    public int getCommunicationScore() {
        return communicationScore;
    }

    public int getOverallScore() {
        return overallScore;
    }

    public List<String> getStrengths() {
        return List.copyOf(strengths);
    }

    public List<String> getWeaknesses() {
        return List.copyOf(weaknesses);
    }

    public String getFeedback() {
        return feedback;
    }

    public List<String> getSuggestions() {
        return List.copyOf(suggestions);
    }

    public EvaluationStatus getStatus() {
        return status;
    }

    public String getEvaluatorProvider() {
        return evaluatorProvider;
    }

    public Instant getEvaluatedAt() {
        return evaluatedAt;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
