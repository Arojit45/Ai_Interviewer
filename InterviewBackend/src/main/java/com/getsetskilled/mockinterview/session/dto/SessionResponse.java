package com.getsetskilled.mockinterview.session.dto;

import com.getsetskilled.mockinterview.session.entity.DifficultyLevel;
import com.getsetskilled.mockinterview.session.entity.SessionStatus;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record SessionResponse(
        UUID id,
        String candidateId,
        List<String> selectedTopics,
        String targetRole,
        DifficultyLevel difficulty,
        int totalQuestions,
        int currentQuestionIndex,
        SessionStatus status,
        Instant startedAt,
        Instant completedAt,
        Instant createdAt,
        Instant updatedAt,
        long version
) {}
