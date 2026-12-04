package com.getsetskilled.mockinterview.answer.dto;

import com.getsetskilled.mockinterview.answer.entity.AnswerStatus;
import com.getsetskilled.mockinterview.evaluation.dto.AnswerEvaluationResponse;
import com.getsetskilled.mockinterview.evaluation.entity.EvaluationJobStatus;
import java.time.Instant;
import java.util.UUID;

public record AnswerDetailResponse(
        UUID id,
        UUID sessionId,
        UUID questionId,
        String questionText,
        String topic,
        int questionOrder,
        String transcript,
        Integer answerDurationSeconds,
        AnswerStatus status,
        String idempotencyKey,
        Instant submittedAt,
        EvaluationJobStatus evaluationJobStatus,
        AnswerEvaluationResponse evaluation
) {}
