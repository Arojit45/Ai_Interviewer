package com.getsetskilled.mockinterview.integration.gemini;

import com.getsetskilled.mockinterview.evaluation.dto.GeminiEvaluationPayload;

public record AnswerEvaluationResult(
        GeminiEvaluationPayload payload,
        String providerName,
        String interactionId
) {
    public AnswerEvaluationResult(GeminiEvaluationPayload payload, String providerName) {
        this(payload, providerName, null);
    }
}
