package com.getsetskilled.mockinterview.answer.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.UUID;

public record SubmitAnswerRequest(
        @NotNull(message = "questionId is required")
        UUID questionId,

        @NotBlank(message = "transcript must not be blank")
        String transcript,

        @NotNull(message = "answerDurationSeconds is required")
        @Min(value = 0, message = "answerDurationSeconds cannot be negative")
        @Max(value = 3600, message = "answerDurationSeconds cannot exceed 3600 seconds")
        Integer answerDurationSeconds,

        @NotBlank(message = "idempotencyKey is required")
        @Size(max = 128, message = "idempotencyKey must be at most 128 characters")
        String idempotencyKey
) {}
