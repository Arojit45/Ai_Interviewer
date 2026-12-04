package com.getsetskilled.mockinterview.evaluation.service;

import com.getsetskilled.mockinterview.common.exception.ExternalServiceException;
import com.getsetskilled.mockinterview.config.AppProperties;
import com.getsetskilled.mockinterview.evaluation.dto.GeminiEvaluationPayload;
import jakarta.annotation.PostConstruct;
import java.util.List;
import org.springframework.stereotype.Component;

@Component
public class EvaluationScoringPolicy {

    private final AppProperties.Evaluation.Weights weights;

    public EvaluationScoringPolicy(AppProperties appProperties) {
        this.weights = appProperties.evaluation().weights();
    }

    @PostConstruct
    void validateWeights() {
        double sum = weights.technicalAccuracy()
                + weights.depth()
                + weights.relevance()
                + weights.clarity()
                + weights.communication();
        if (Math.abs(sum - 1.0) > 0.001) {
            throw new IllegalStateException(
                    "Evaluation scoring weights must sum to 1.0, but summed to: " + sum);
        }
    }

    public GeminiEvaluationPayload validateAndNormalize(GeminiEvaluationPayload raw) {
        if (raw == null) {
            throw new ExternalServiceException("AI evaluation payload is null", false);
        }
        int technicalAccuracy = requireScore("technicalAccuracy", raw.technicalAccuracy());
        int depth = requireScore("depth", raw.depth());
        int relevance = requireScore("relevance", raw.relevance());
        int clarity = requireScore("clarity", raw.clarity());
        int communication = requireScore("communication", raw.communication());

        if (raw.feedback() == null || raw.feedback().isBlank()) {
            throw new ExternalServiceException("AI evaluation payload missing feedback", false);
        }

        int computedOverall = computeWeightedOverall(
                technicalAccuracy, depth, relevance, clarity, communication);

        return new GeminiEvaluationPayload(
                technicalAccuracy,
                depth,
                relevance,
                clarity,
                communication,
                computedOverall,
                sanitizeList(raw.strengths()),
                sanitizeList(raw.weaknesses()),
                raw.feedback().trim(),
                sanitizeList(raw.suggestions())
        );
    }

    public int computeWeightedOverall(
            int technicalAccuracy,
            int depth,
            int relevance,
            int clarity,
            int communication
    ) {
        double weighted = technicalAccuracy * weights.technicalAccuracy()
                + depth * weights.depth()
                + relevance * weights.relevance()
                + clarity * weights.clarity()
                + communication * weights.communication();
        return Math.max(0, Math.min(100, (int) Math.round(weighted)));
    }

    private int requireScore(String fieldName, Integer score) {
        if (score == null || score < 0 || score > 100) {
            throw new ExternalServiceException(
                    "AI evaluation score out of range [0..100] for field: " + fieldName, false);
        }
        return score;
    }

    private List<String> sanitizeList(List<String> items) {
        if (items == null) {
            return List.of();
        }
        return items.stream()
                .filter(item -> item != null && !item.isBlank())
                .map(String::trim)
                .toList();
    }
}
