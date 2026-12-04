package com.getsetskilled.mockinterview.question.provider;

import com.getsetskilled.mockinterview.session.entity.DifficultyLevel;
import java.util.List;

public record QuestionGenerationRequest(
        List<String> topics,
        String targetRole,
        DifficultyLevel difficulty,
        int questionCount
) {}
