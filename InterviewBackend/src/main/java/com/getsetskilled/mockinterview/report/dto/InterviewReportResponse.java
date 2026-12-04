package com.getsetskilled.mockinterview.report.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record InterviewReportResponse(
        UUID reportId,
        UUID sessionId,
        String targetRole,
        String difficulty,
        int totalQuestions,
        int answeredCount,
        int skippedCount,
        int overallScore,
        String overallSummary,
        List<String> strengths,
        List<String> improvementAreas,
        List<String> recommendations,
        List<TopicBreakdownDto> topicBreakdown,
        Instant generatedAt
) {}
