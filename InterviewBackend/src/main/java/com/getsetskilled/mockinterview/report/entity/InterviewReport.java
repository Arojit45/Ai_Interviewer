package com.getsetskilled.mockinterview.report.entity;

import com.getsetskilled.mockinterview.infrastructure.persistence.StringListJsonConverter;
import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "interview_reports")
public class InterviewReport {

    @Id
    @Column(name = "id", nullable = false, updatable = false)
    private UUID id;

    @Column(name = "session_id", nullable = false, updatable = false, unique = true)
    private UUID sessionId;

    @Column(name = "overall_score", nullable = false)
    private int overallScore;

    @Column(name = "overall_summary", nullable = false, columnDefinition = "TEXT")
    private String overallSummary;

    @Convert(converter = StringListJsonConverter.class)
    @Column(name = "strengths", nullable = false, columnDefinition = "TEXT")
    private List<String> strengths = new ArrayList<>();

    @Convert(converter = StringListJsonConverter.class)
    @Column(name = "improvement_areas", nullable = false, columnDefinition = "TEXT")
    private List<String> improvementAreas = new ArrayList<>();

    @Convert(converter = StringListJsonConverter.class)
    @Column(name = "recommendations", nullable = false, columnDefinition = "TEXT")
    private List<String> recommendations = new ArrayList<>();

    @Column(name = "topic_breakdown", nullable = false, columnDefinition = "TEXT")
    private String topicBreakdownJson;

    @Column(name = "generated_at", nullable = false)
    private Instant generatedAt;

    protected InterviewReport() {}

    public InterviewReport(
            UUID id,
            UUID sessionId,
            int overallScore,
            String overallSummary,
            List<String> strengths,
            List<String> improvementAreas,
            List<String> recommendations,
            String topicBreakdownJson,
            Instant generatedAt
    ) {
        this.id = id;
        this.sessionId = sessionId;
        this.overallScore = overallScore;
        this.overallSummary = overallSummary;
        this.strengths = strengths == null ? List.of() : List.copyOf(strengths);
        this.improvementAreas = improvementAreas == null ? List.of() : List.copyOf(improvementAreas);
        this.recommendations = recommendations == null ? List.of() : List.copyOf(recommendations);
        this.topicBreakdownJson = topicBreakdownJson;
        this.generatedAt = generatedAt;
    }

    public UUID getId() {
        return id;
    }

    public UUID getSessionId() {
        return sessionId;
    }

    public int getOverallScore() {
        return overallScore;
    }

    public String getOverallSummary() {
        return overallSummary;
    }

    public List<String> getStrengths() {
        return List.copyOf(strengths);
    }

    public List<String> getImprovementAreas() {
        return List.copyOf(improvementAreas);
    }

    public List<String> getRecommendations() {
        return List.copyOf(recommendations);
    }

    public String getTopicBreakdownJson() {
        return topicBreakdownJson;
    }

    public Instant getGeneratedAt() {
        return generatedAt;
    }
}
