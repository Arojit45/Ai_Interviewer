package com.getsetskilled.mockinterview.session.dto;

import com.getsetskilled.mockinterview.session.entity.DifficultyLevel;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

public record CreateSessionRequest(
        @NotEmpty(message = "At least one topic is required")
        @Size(max = 10, message = "At most 10 topics may be selected")
        List<@NotBlank(message = "Topic must not be blank") @Size(max = 60) String> topics,

        @NotBlank(message = "Target role is required")
        @Size(max = 120, message = "Target role must be at most 120 characters")
        String targetRole,

        @NotNull(message = "Difficulty level is required")
        DifficultyLevel difficulty,

        @NotNull(message = "Question count is required")
        @Min(value = 1, message = "Question count must be at least 1")
        @Max(value = 20, message = "Question count must be at most 20")
        Integer questionCount
) {}
