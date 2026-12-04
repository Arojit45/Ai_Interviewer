package com.getsetskilled.mockinterview.answer.dto;

import com.getsetskilled.mockinterview.answer.entity.AnswerStatus;
import com.getsetskilled.mockinterview.evaluation.entity.EvaluationJobStatus;
import java.time.Instant;
import java.util.UUID;

public record AnswerResponse(
        UUID id,
        UUID sessionId,
        UUID questionId,
        String transcript,
        Integer answerDurationSeconds,
        AnswerStatus status,
        String idempotencyKey,
        Instant submittedAt,
        EvaluationJobStatus evaluationJobStatus
) {}
