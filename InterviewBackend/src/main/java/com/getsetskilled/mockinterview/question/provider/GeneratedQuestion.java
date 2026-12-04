package com.getsetskilled.mockinterview.question.provider;

import com.getsetskilled.mockinterview.question.entity.QuestionCategory;
import com.getsetskilled.mockinterview.session.entity.DifficultyLevel;

public record GeneratedQuestion(
        String questionText,
        QuestionCategory category,
        String topic,
        DifficultyLevel difficulty,
        String evaluationCriteria,
        String providerName,
        String providerMetadata
) {}
