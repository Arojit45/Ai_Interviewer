package com.getsetskilled.mockinterview.question.dto;

import com.getsetskilled.mockinterview.session.entity.SessionStatus;
import java.time.Instant;
import java.util.UUID;

public record SkipQuestionResponse(
        UUID answerId,
        UUID sessionId,
        UUID questionId,
        SessionStatus sessionStatus,
        int currentQuestionIndex,
        int remainingQuestions,
        Instant skippedAt
) {}
