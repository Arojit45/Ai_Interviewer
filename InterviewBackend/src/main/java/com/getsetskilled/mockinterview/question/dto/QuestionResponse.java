package com.getsetskilled.mockinterview.question.dto;

import com.getsetskilled.mockinterview.question.entity.QuestionCategory;
import com.getsetskilled.mockinterview.session.entity.DifficultyLevel;
import java.util.UUID;

public record QuestionResponse(
        UUID id,
        UUID sessionId,
        String questionText,
        QuestionCategory category,
        String topic,
        DifficultyLevel difficulty,
        int questionOrder,
        String providerName
) {}
