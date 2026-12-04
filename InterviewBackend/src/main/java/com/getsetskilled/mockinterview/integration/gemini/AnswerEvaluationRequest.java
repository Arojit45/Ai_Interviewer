package com.getsetskilled.mockinterview.integration.gemini;

import com.getsetskilled.mockinterview.session.entity.DifficultyLevel;
import java.util.UUID;

public record AnswerEvaluationRequest(
        UUID sessionId,
        UUID questionId,
        String targetRole,
        String topic,
        DifficultyLevel difficulty,
        String questionText,
        String evaluationCriteria,
        String transcript,
        String previousInteractionId
) {}
