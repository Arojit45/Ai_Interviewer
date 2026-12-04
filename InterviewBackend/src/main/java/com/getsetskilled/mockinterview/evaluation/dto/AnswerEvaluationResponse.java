package com.getsetskilled.mockinterview.evaluation.dto;

import com.getsetskilled.mockinterview.evaluation.entity.EvaluationStatus;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record AnswerEvaluationResponse(
        UUID evaluationId,
        UUID answerId,
        int technicalAccuracy,
        int depth,
        int relevance,
        int clarity,
        int communication,
        int overallScore,
        List<String> strengths,
        List<String> weaknesses,
        String feedback,
        List<String> suggestions,
        EvaluationStatus status,
        String evaluatorProvider,
        Instant evaluatedAt
) {}
