package com.getsetskilled.mockinterview.evaluation.dto;

import java.util.List;

public record GeminiEvaluationPayload(
        Integer technicalAccuracy,
        Integer depth,
        Integer relevance,
        Integer clarity,
        Integer communication,
        Integer overallScore,
        List<String> strengths,
        List<String> weaknesses,
        String feedback,
        List<String> suggestions
) {}
